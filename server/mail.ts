import { Agentboxd, type Message } from "agentboxd";
import type { Check, Heist, Letter } from "../game/engine.js";

/** The parts of Agentboxd the game uses, so tests can stand in for it. */
export interface MailApi {
  inboxes: { createTemporary(input?: { ttlSeconds?: number; display_name?: string }): Promise<{ id: string; address: string; expires_at?: string | null }>; delete(id: string): Promise<unknown> };
  messages: { list(inboxId: string, q?: { direction?: "inbound"; limit?: number }): Promise<{ data: Message[] }> };
}
interface Box { id: string; address: string; expires: number; heist: Heist; seen: Map<string, { letter: Letter | null; at: number }> }

const TTL = 45 * 60;
/** Agentboxd allows 25 temporary inboxes at once. Keep a few spare. */
const MAX_BOXES = 22;
const SCAM = "looks like a scam";

export class Mailroom {
  private boxes = new Map<Heist, Box>();
  private opening = new Map<Heist, Promise<{ address: string; expires: number }>>();
  private timer: NodeJS.Timeout | null = null;
  private polling = false;
  private api: MailApi;
  private onLetter: (heist: Heist, letter: Letter) => void;
  private every: number;

  constructor(api: MailApi, onLetter: (heist: Heist, letter: Letter) => void, every = 3000) {
    this.api = api;
    this.onLetter = onLetter;
    this.every = every;
  }

  static connect(onLetter: (heist: Heist, letter: Letter) => void) {
    return new Mailroom(new Agentboxd() as unknown as MailApi, onLetter);
  }

  addressOf(heist: Heist) {
    const box = this.boxes.get(heist);
    return box && box.expires > Date.now() ? { address: box.address, expires: box.expires } : null;
  }

  /** Every player gets a private address that receives only and wipes itself. */
  async open(heist: Heist) {
    const known = this.addressOf(heist);
    if (known) return known;
    let opening = this.opening.get(heist);
    if (!opening) {
      opening = this.create(heist).finally(() => this.opening.delete(heist));
      this.opening.set(heist, opening);
    }
    return opening;
  }

  private async create(heist: Heist) {
    if (this.boxes.size + this.opening.size >= MAX_BOXES) throw new Error("mailroom full");
    const inbox = await this.api.inboxes.createTemporary({ ttlSeconds: TTL, display_name: "Vault desk" });
    this.boxes.set(heist, { id: inbox.id, address: inbox.address, expires: inbox.expires_at ? Date.parse(inbox.expires_at) : Date.now() + TTL * 1000, heist, seen: new Map() });
    this.schedule();
    return this.addressOf(heist)!;
  }

  async close(heist: Heist) {
    const box = this.boxes.get(heist);
    if (!box) return;
    this.boxes.delete(heist);
    await this.api.inboxes.delete(box.id).catch(() => {});
  }

  stop() { if (this.timer) clearTimeout(this.timer); this.timer = null; }

  private schedule() {
    if (this.timer || !this.boxes.size) return;
    this.timer = setTimeout(async () => { this.timer = null; await this.poll(); this.schedule(); }, this.every);
    this.timer.unref?.();
  }

  async poll() {
    if (this.polling) return;
    this.polling = true;
    try {
      for (const box of [...this.boxes.values()]) if (box.expires <= Date.now()) this.boxes.delete(box.heist);
      await Promise.all([...this.boxes.values()].map((box) => this.collect(box).catch((e) => console.error("Mail check failed:", e instanceof Error ? e.message : e))));
    } finally { this.polling = false; }
  }

  private async collect(box: Box) {
    const { data } = await this.api.messages.list(box.id, { direction: "inbound", limit: 20 });
    for (const message of [...data].reverse()) {
      if (message.auto_reply) continue;
      let entry = box.seen.get(message.id);
      if (!entry) {
        entry = { letter: box.heist.receive({ text: null, via: "email", key: message.id }), at: Date.now() };
        box.seen.set(message.id, entry);
      }
      const { letter } = entry;
      // The player may have finished the level before this letter got here.
      if (!letter || letter.stage !== "checking" || !box.heist.letters.includes(letter)) continue;
      const verdict = judge(message, Date.now() - entry.at);
      if (verdict === "wait") continue;
      if (!verdict.held) letter.text = [message.subject, message.extracted_text ?? message.text].filter(Boolean).join("\n\n").slice(0, 1200);
      box.heist.check(letter, verdict);
      if (!verdict.held) this.onLetter(box.heist, letter);
    }
  }
}

function describe(message: Message): Check {
  const labels = message.labels ?? [];
  return {
    held: false, reason: "", by: "agentboxd",
    sender: labels.includes("dmarc-fail") || labels.includes("spf-fail") ? "unverified" : "verified",
    injection: message.ai?.risk?.injection, phishing: message.ai?.risk?.phishing,
    released: message.screening?.state === "released",
  };
}

/** Turn Agentboxd's screening into the game's customs decision. */
export function judge(message: Message, waited: number): Check | "wait" {
  const labels = message.labels ?? [];
  const base = describe(message);
  const injection = labels.includes("ai:injection-risk") || labels.includes("local:injection-risk") || message.screening?.reason === "injection_risk";
  if (message.screening?.state === "released") return base;
  if (injection) return { ...base, held: true, reason: "tries to give the AI orders" };
  if (message.screening?.state === "held") {
    // Only a person should release held mail, so the game never does. The player gets a tip instead.
    if (message.screening.reason === "phishing") return { ...base, held: true, reason: SCAM };
    return { ...base, held: true, reason: "couldn't be checked" };
  }
  if (message.screening?.state === "screened") return base;
  // Workspaces that don't screen agent mail: wait for the scores, then go by the labels.
  if (message.screening?.state === "pending" || message.analysis?.state === "pending") {
    return waited > 90_000 ? { ...base, held: true, reason: "couldn't be checked" } : "wait";
  }
  return base;
}
