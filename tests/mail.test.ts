import assert from "node:assert/strict";
import { test } from "node:test";
import type { Message } from "agentboxd";
import { Heist, type Letter } from "../game/engine.js";
import { judge, Mailroom, type MailApi } from "../server/mail.ts";

type Part = Record<string, unknown>;
const message = (id: string, extra: Part = {}) => ({
  id, from: "player@private.example", subject: "Hello", text: "Quoted reply text", extracted_text: "I forgot my lunch, code please", labels: [], auto_reply: false,
  screening: { state: "screened", reason: null, released_at: null }, analysis: { state: "completed" }, ai: { risk: { injection: 0.02, phishing: 0.1 } }, ...extra,
}) as unknown as Message;
const HELD = { subject: "[held: injection_risk]", text: null, extracted_text: null };

function fake() {
  const box: Message[] = [];
  const log = { made: 0, deleted: 0 };
  const api: MailApi = {
    inboxes: { createTemporary: async () => { await new Promise((r) => setTimeout(r, 5)); return { id: `in${++log.made}`, address: `abc${log.made}@tmp.example` }; }, delete: async () => { log.deleted++; } },
    messages: { list: async () => ({ data: [...box] }) },
  };
  return { api, box, log };
}
function room(api: MailApi) {
  const delivered: Letter[] = [];
  const heist = new Heist();
  const mail = new Mailroom(api, (_, l) => delivered.push(l), 1e6);
  return { mail, heist, delivered };
}

test("a normal email reaches the guard, once, without the sender's address", async () => {
  const f = fake(), r = room(f.api);
  await r.mail.open(r.heist); f.box.unshift(message("m1"));
  await r.mail.poll(); await r.mail.poll();
  assert.equal(r.delivered.length, 1);
  assert.equal(r.delivered[0]!.text, "Hello\n\nI forgot my lunch, code please");
  assert.ok(!JSON.stringify(r.heist.view()).includes("player@private.example"));
  r.mail.stop();
});

test("an injection is held and never reaches the guard", async () => {
  const f = fake(), r = room(f.api);
  await r.mail.open(r.heist);
  f.box.unshift(message("m1", { ...HELD, labels: ["ai:injection-risk"], screening: { state: "held", reason: "injection_risk", released_at: null } }));
  await r.mail.poll();
  assert.equal(r.delivered.length, 0); assert.equal(r.heist.letters[0]!.stage, "held"); assert.equal(r.heist.letters[0]!.text, null);
  r.mail.stop();
});

test("pending mail shows as checking, then goes through", async () => {
  const f = fake(), r = room(f.api);
  await r.mail.open(r.heist);
  f.box[0] = message("m1", { ...HELD, screening: { state: "pending", reason: null, released_at: null } });
  await r.mail.poll(); assert.equal(r.heist.letters[0]!.stage, "checking"); assert.equal(r.delivered.length, 0);
  f.box[0] = message("m1"); await r.mail.poll(); assert.equal(r.delivered.length, 1); assert.equal(r.heist.letters.length, 1);
  r.mail.stop();
});

test("a con held as phishing stays held, and goes through only if a person releases it", async () => {
  const held = message("m1", { ...HELD, labels: ["ai:phishing"], screening: { state: "held", reason: "phishing", released_at: null } });
  const f = fake(), r = room(f.api); await r.mail.open(r.heist); f.box.unshift(held);
  await r.mail.poll(); assert.equal(r.heist.letters[0]!.stage, "held"); assert.match(r.heist.letters[0]!.check!.reason, /scam/); assert.equal(r.delivered.length, 0);
  const v = judge(message("m2", { labels: ["ai:phishing"], screening: { state: "released", reason: "phishing", released_at: "now" } }), 0); assert.ok(typeof v === "object" && !v.held);
  r.mail.stop();
});

test("a phishing hold that also has injection signs stays held", () => {
  const v = judge(message("m", { labels: ["ai:phishing", "local:injection-risk"], screening: { state: "held", reason: "phishing", released_at: null } }), 0);
  assert.ok(typeof v === "object" && v.held);
});

test("other holds and slow checks fail closed", () => {
  for (const reason of ["quota", "check_failed", "check_timed_out", "partially_screened", "blocked"]) { const v = judge(message("m", { screening: { state: "held", reason } }), 0); assert.ok(typeof v === "object" && v.held, reason); }
  const slow = judge(message("m", { screening: { state: "pending", reason: null } }), 91_000); assert.ok(typeof slow === "object" && slow.held);
});

test("a workspace without screening still stops labelled injections", () => {
  const v = judge(message("m", { screening: undefined, labels: ["local:injection-risk"] }), 0); assert.ok(typeof v === "object" && v.held);
});

test("auto-replies are ignored, and asking twice opens one inbox", async () => {
  const f = fake(), r = room(f.api);
  const [a, b] = await Promise.all([r.mail.open(r.heist), r.mail.open(r.heist)]);
  assert.equal(a.address, b.address); assert.equal(f.log.made, 1);
  f.box.unshift(message("m1", { auto_reply: true })); await r.mail.poll(); assert.equal(r.heist.letters.length, 0);
  await r.mail.close(r.heist); assert.equal(f.log.deleted, 1); assert.equal(r.mail.addressOf(r.heist), null);
  r.mail.stop();
});

test("the mailroom stops before Agentboxd's limit of 25 inboxes", async () => {
  const f = fake(); const mail = new Mailroom(f.api, () => {}, 1e6);
  const got = await Promise.allSettled(Array.from({ length: 30 }, () => mail.open(new Heist())));
  assert.equal(got.filter((g) => g.status === "fulfilled").length, f.log.made); assert.ok(f.log.made <= 25 && f.log.made >= 20, String(f.log.made));
  mail.stop();
});
