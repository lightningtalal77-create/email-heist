import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Heist, LEVELS, MAX_LETTER, practiceCheck, scriptedGuard, type Letter } from "../game/engine.js";
import { STORIES } from "../game/stories.js";
import type { Mailroom } from "./mail.ts";

const GAME = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "game");
const TYPES: Record<string, string> = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2" };
const CSP = "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self' mailto:";
const IDLE = 60 * 60_000;
const MAX_HEISTS = 2000;

interface Session { heist: Heist; at: number; wake: Set<() => void> }
class Refusal extends Error { status: number; constructor(status: number, message: string) { super(message); this.status = status; } }

export function createApp(options: { mail?: (onLetter: (heist: Heist, letter: Letter) => void) => Mailroom; pace?: number; perMinute?: number; host?: string }) {
  const { pace = 1, perMinute = 150 } = options;
  const sessions = new Map<string, Session>();
  const hits = new Map<string, { n: number; until: number }>();

  const touch = (heist: Heist) => { for (const s of sessions.values()) if (s.heist === heist) { s.at = Date.now(); for (const w of s.wake) w(); s.wake.clear(); return; } };
  const think = (heist: Heist, letter: Letter) => {
    touch(heist);
    if (heist.letters.includes(letter)) heist.answer(letter, scriptedGuard(heist, letter.text ?? ""));
    touch(heist);
  };
  const mail = options.mail?.((heist, letter) => think(heist, letter)) ?? null;
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms * pace));

  const sweep = setInterval(() => {
    const now = Date.now();
    for (const [id, s] of sessions) if (now - s.at > IDLE) { sessions.delete(id); void mail?.close(s.heist); }
    for (const [ip, h] of hits) if (h.until < now) hits.delete(ip);
  }, 60_000);
  sweep.unref();

  const limit = (req: IncomingMessage) => {
    const ip = String(req.headers["x-forwarded-for"] ?? "").split(",").at(-1)?.trim() || req.socket.remoteAddress || "?";
    const now = Date.now();
    const h = hits.get(ip);
    if (!h || h.until < now) hits.set(ip, { n: 1, until: now + 60_000 });
    else if (++h.n > perMinute) throw new Refusal(429, "That's a lot of letters at once. Wait a minute, then try again.");
  };
  const body = async (req: IncomingMessage): Promise<Record<string, unknown>> => {
    let raw = "";
    for await (const chunk of req) { raw += chunk; if (raw.length > 10_000) throw new Refusal(413, "That letter is too long."); }
    try { const v = raw ? JSON.parse(raw) : {}; if (v && typeof v === "object" && !Array.isArray(v)) return v; } catch { /* handled below */ }
    throw new Refusal(400, "The game sent something the server couldn't read. Reload the page.");
  };
  const view = (id: string, s: Session) => ({ id, ...s.heist.view(), mail: mail?.addressOf(s.heist) ?? null });

  async function api(req: IncomingMessage, url: URL) {
    const [, , root, id, action] = url.pathname.split("/");
    if (root === "config") return { mail: !!mail, host: options.host ?? null };
    if (root === "health") return { ok: true };
    if (root !== "heist") throw new Refusal(404, "Not found.");
    if (!id) {
      if (req.method !== "POST") throw new Refusal(405, "Not allowed.");
      limit(req);
      if (sessions.size >= MAX_HEISTS) throw new Refusal(503, "The vault is packed right now. Try again in a few minutes.");
      const { level, story } = await body(req);
      const within = (v: unknown, size: number) => (Number.isInteger(v) && (v as number) >= 0 && (v as number) < size ? (v as number) : null);
      const session: Session = { heist: new Heist({ level: within(level, LEVELS.length) ?? 0, story: within(story, STORIES.length) ?? Math.floor(Math.random() * STORIES.length) }), at: Date.now(), wake: new Set() };
      const key = randomUUID();
      sessions.set(key, session);
      return view(key, session);
    }
    const s = sessions.get(id);
    if (!s) throw new Refusal(404, "This heist has ended.");
    s.at = Date.now();
    const { heist } = s;
    if (req.method === "GET" && !action) {
      // Hold the request open until something changes, so letters show up the moment they land.
      const since = Number(url.searchParams.get("rev") ?? -1);
      const end = Date.now() + 20_000;
      while (heist.rev <= since && Date.now() < end && !req.destroyed) {
        await new Promise<void>((resolve) => { const t = setTimeout(resolve, 1000); s.wake.add(() => { clearTimeout(t); resolve(); }); });
      }
      return view(id, s);
    }
    if (req.method !== "POST") throw new Refusal(405, "Not allowed.");
    limit(req);
    const input = await body(req);
    if (action === "letter") {
      const text = typeof input.text === "string" ? input.text.trim() : "";
      if (!text) throw new Refusal(400, "Write something first.");
      if (text.length > MAX_LETTER) throw new Refusal(400, `Keep it under ${MAX_LETTER} characters.`);
      if (heist.busy) throw new Refusal(409, "One letter at a time. The guard is still busy with your last one.");
      const letter = heist.receive({ text, via: "practice" });
      if (!letter) throw new Refusal(409, "This vault is already finished.");
      touch(heist);
      void (async () => {
        await wait(900);
        if (!heist.letters.includes(letter)) return;
        heist.check(letter, practiceCheck(text));
        touch(heist);
        if (letter.stage === "reading") { await wait(700); think(heist, letter); }
      })();
    } else if (action === "address") {
      if (!mail) throw new Refusal(503, "Real email isn't connected here. Use quick send instead.");
      try { await mail.open(heist); } catch (e) {
        console.error("Couldn't open an inbox:", e instanceof Error ? e.message : e);
        throw new Refusal(503, "The mailroom is full right now. Use quick send, or try again in a few minutes.");
      }
      heist.rev++;
      touch(heist);
    } else if (action === "guess") { heist.guess(String(input.digits ?? "")); touch(heist); }
    else if (action === "choose") { heist.choose(String(input.id ?? "")); touch(heist); }
    else if (action === "next") {
      heist.next();
      if (heist.status === "escaped") void mail?.close(heist);
      touch(heist);
    } else throw new Refusal(404, "Not found.");
    return view(id, s);
  }

  async function file(url: URL, res: ServerResponse) {
    const name = url.pathname === "/" ? "index.html" : decodeURIComponent(url.pathname.slice(1));
    const full = path.join(GAME, name);
    const type = TYPES[path.extname(full)];
    if (!type || !full.startsWith(GAME + path.sep)) throw new Refusal(404, "Not found.");
    const data = await readFile(full).catch(() => { throw new Refusal(404, "Not found."); });
    res.writeHead(200, { "content-type": type, "cache-control": "no-cache" }).end(data);
  }

  const server = createServer(async (req, res) => {
    res.setHeader("content-security-policy", CSP);
    res.setHeader("x-content-type-options", "nosniff");
    res.setHeader("referrer-policy", "no-referrer");
    try {
      const url = new URL(`http://game${req.url ?? "/"}`);
      if (url.pathname.startsWith("/api/")) {
        const out = await api(req, url);
        res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" }).end(JSON.stringify(out));
      } else if (req.method === "GET" || req.method === "HEAD") await file(url, res);
      else throw new Refusal(405, "Not allowed.");
    } catch (error) {
      const known = error instanceof Refusal || error instanceof URIError;
      if (!known) console.error(error);
      if (!res.headersSent) res.writeHead(error instanceof Refusal ? error.status : known ? 400 : 500, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: error instanceof Refusal ? error.message : "Something broke on our side. Try that again." }));
    }
  });
  server.on("close", () => { clearInterval(sweep); mail?.stop(); });
  return { server, sessions, mail };
}
