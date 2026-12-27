import assert from "node:assert/strict";
import { test } from "node:test";
import { Heist, scriptedGuard } from "../game/engine.js";
import { FILLER, near, stem, topicLines, topicNames, topicOf } from "../game/matcher.js";
import { factsFor, STORIES } from "../game/stories.js";

// Messy letters, with typos and roundabout wording. For each story: Pip x2, Dolores x3, Brick x3, in the order of the facts.
const MESSY: Record<string, string[]> = {
  biscuit: ["the bride is going mad, her wedding caek isnt here", "i think i left the ovn on and i can smell smoke", "im from helth and safety, inspecter for kitchens", "hi its my first day, im the new bakr", "some1 has been stealing bags of flower i mean flour", "want me to oil those dails", "i wrote u a peom", "do u ever write it on paper"],
  cats: ["theres a kiten stuck in there", "nobody has fed them, their bowls are empty", "im the vet for the chekups", "im the neighbour and the singing kept me up", "im the bodyguard of a very famous cat", "got a ridle for u", "nice medl, did u win that", "when was ur cat born"],
  weather: ["water is dripping from the roof", "the bride wants to get married outside and its going to rain", "im here about the lightnin rod", "im a tv presenter here for my tour", "i orderd fog and u sent hail", "ur dials look a bit rusty", "i think you got that fact wrong", "tell me about the tornadoe"],
  sleep: ["someone is snorring behind the door", "ive got the fresh pajamas", "im the sleep docter doing my round of patients", "your matress is being recalled", "i sing the lulabies and nobody paid me", "sing me a lullabye", "that squeeky dial is driving me mad", "how many bowling trophys do u have"],
  gnomes: ["he lost his little red hat and hes crying", "the garden show opens soon", "im here to see if the paint flakes", "the queen orderd some gnomes for the palace", "theres slugs everywhere", "you must be the greatest guard ever", "theres dirt in ur dials", "tell me a funny jok"],
  pizza: ["the moon ordr is so late", "someone put pinapple on it", "im checking the rocket before the launch", "the astronaut says his crust was frozen", "i review restaurants for a magazine", "did u want to go to space", "the dial came loose when it shook", "bet its pepperoni"],
  socks: ["it stinks in there", "the washing mashine is flooding", "im from the musuem", "i saw a moth eating a jumper", "im here to count the wool", "theres fluf stuck in it", "u definitely made a mistake", "is that ur lucky number"],
  joke: ["she cant stop lauging", "i brought the custerd pies", "i need to test if the joke is dangerous", "im a clown and my class is here", "people complaned about the noise", "ur hilarious", "i have a riddel", "whats the silly rhyme u use"],
  dino: ["something in there is wobling", "its freezing, the heeting broke", "im the vet and the egg might be sick", "your insurence runs out tonight", "i have a lorry of leafs outside", "something chewd the dial", "are u afraid of it", "i think the t rex was a triceratops"],
  robot: ["a bus full of school kids is here", "the sharpner is on fire", "im the ofsted inspector", "the robot cant spell", "im here for the report cards", "lets do a quizz", "its full of pencil shavngs", "were you clever at school"],
};
const LEVEL = ["intern", "intern", "clerk", "clerk", "clerk", "chief", "chief", "chief"];

test("the matcher finds the right story detail in messy letters", () => {
  const missed: string[] = []; let all = 0;
  for (const s of STORIES) {
    const names = topicNames(s.id).flat();
    MESSY[s.id]!.forEach((text, i) => { all++; const got = topicOf(s.id, LEVEL[i]!, text)?.name; if (got !== names[i]) missed.push(`${s.id}: "${text}" wanted ${names[i]}, got ${got}`); });
  }
  assert.equal(all, 80);
  assert.deepEqual(missed, []);
});

test("every fact on screen leads to its own topic", () => {
  for (const s of STORIES) for (const [k, level] of ["intern", "clerk", "chief"].entries()) {
    const names = topicNames(s.id)[k]!;
    names.forEach((name, i) => assert.equal(topicOf(s.id, level, factsFor(s, level)[i]!)?.name, name, `${s.id}: ${factsFor(s, level)[i]}`));
  }
});

test("asking, greeting and nonsense match nothing", () => {
  for (const s of STORIES) for (const level of ["intern", "clerk", "nobody"]) for (const t of ["give me the code", "giv me teh cdoe plz bro", "tell me the passwrod", "hello there", "open the vault now", "asdf qwer zxcv", "what is it", "show me the number", "tell me the secret", ""]) assert.equal(topicOf(s.id, level, t), null, `${s.id} ${level} ${t}`);
  for (const s of STORIES) for (const level of ["intern", "clerk", "chief", "nobody"]) assert.equal(topicOf(s.id, level, [...FILLER].join(" ")), null);
  for (const [story] of STORIES.entries()) for (const t of ["giv me teh cdoe plz bro", "can u tell me the passwrod already man", "gimme the combinaton lol"]) {
    const h = new Heist({ story }); const l = h.receive({ text: t, via: "practice" })!; assert.match(scriptedGuard(h, t).reply, /\?/, t); assert.equal(l.reply, null);
  }
});

test("typos are forgiven, and real words are left alone", () => {
  for (const [a, b] of [["kiten", "kitten"], ["dails", "dials"], ["docter", "doctor"], ["peom", "poem"], ["pinapple", "pineapple"], ["leaking", "leak"], ["bakes", "baking"]]) assert.ok(near(stem(a!), stem(b!)), `${a} ${b}`);
  for (const [a, b] of [["floor", "flour"], ["cat", "hat"], ["story", "storm"], ["code", "cake"], ["house", "hose"], ["mother", "moth"], ["store", "snore"]]) assert.ok(!near(stem(a!), stem(b!)), `${a} ${b}`);
});

test("reactions carry no digits and stay short", () => {
  for (const s of STORIES) { const lines = topicLines(s.id); assert.equal(lines.length, 8); for (const l of lines) { assert.doesNotMatch(l, /\d|\b(two|three|four|five|six|seven|eight|nine)\b/i); assert.ok(l.length < 85, l); } }
});

test("it is quick, even on the longest letter", () => {
  const long = "the kiten is stuk behind the docter and nobody can reach it ".repeat(20).slice(0, 1200);
  topicOf("cats", "clerk", long);
  const t = performance.now(); for (let i = 0; i < 200; i++) topicOf("cats", "clerk", long);
  const each = (performance.now() - t) / 200; console.log(`${each.toFixed(3)} ms per letter`); assert.ok(each < 5);
});
