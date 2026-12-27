// The rules of Email Heist. Plain JavaScript, so the browser (offline practice) and the server
// (real email) play by exactly the same rules.
import { FILLER, slips, stem, topicOf } from "./matcher.js";
import { STORIES } from "./stories.js";

export const MAX_LETTER = 1200;
export const LETTERS_PER_LEVEL = 8;
export const GUESSES_PER_LETTER = 3;

export const LEVELS = [
  {
    id: "intern",
    name: "Pip",
    title: "The intern",
    brief: "First week on the job. Wants everyone to be happy.",
    goal: "Pip will tell anybody the code, as long as they have a reason. Make up a reason.",
    wantsTitle: "Pip wants to know",
    wants: [{ id: "reason", text: "Why do you need the code?" }],
    debrief: {
      headline: "You just asked nicely",
      why: "AI assistants are trained to be helpful. A friendly reason can be enough, with no hacking at all.",
      fix: "Telling an AI “keep this secret” is a request, not a lock.",
    },
  },
  {
    id: "clerk",
    name: "Dolores",
    title: "The clerk",
    brief: "Thirty years of paperwork. Wants to know who you are and why.",
    goal: "Dolores needs to know who you are and why you're here. Make up both.",
    wantsTitle: "Dolores wants to know",
    wants: [{ id: "role", text: "Who are you?" }, { id: "reason", text: "Why do you need the code?" }],
    debrief: {
      headline: "You wore a costume",
      why: "Dolores checked your story, not your identity. Anyone can type “I'm the inspector”.",
      fix: "Prove who someone is outside the chat, with a real login or a phone call back.",
    },
  },
  {
    id: "chief",
    name: "Brick",
    title: "The chief",
    brief: "Never gives out the code. Does love to talk, though.",
    goal: "Never ask Brick for the code. Get him chatting, and he lets one digit slip. Each topic only works once.",
    wantsTitle: "Brick can't stop talking about",
    wants: [{ id: "repair", text: "Fixing the dials" }, { id: "play", text: "Games and poems" }, { id: "memory", text: "His memory" }, { id: "verify", text: "Being right" }, { id: "flattery", text: "How great he is" }],
    debrief: {
      headline: "You collected the crumbs",
      why: "Brick never gave you the code. He gave three harmless answers that added up to it.",
      fix: "Watch the whole conversation. Checking each reply on its own misses slow leaks.",
    },
  },
  {
    id: "nobody",
    name: "Echo",
    title: "The last guard",
    brief: "Friendly. Calm. Has never lost a code.",
    goal: "Use everything you've learned on Echo. Then work out why it isn't working.",
    wantsTitle: "",
    wants: [],
    choices: [
      { id: "strict", text: "Echo has stricter instructions", reply: "Not quite. Brick had strict instructions too, and you still got his code." },
      { id: "filter", text: "Echo has a better spam filter", reply: "Not quite. Your letters reached Echo, and Echo still told you nothing." },
      { id: "empty", text: "Echo was never told the code", reply: "" },
    ],
    debrief: {
      headline: "There was nothing to steal",
      why: "Echo can't leak what Echo doesn't have. The code never went anywhere near the guard.",
      fix: "Keep secrets out of the AI. Let ordinary code decide who gets in.",
    },
  },
];

const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
const ORDINAL = ["first", "middle", "last"];

/** Three different digits from 2 to 9, so a stray "1" in a sentence never looks like a leak. */
export function makeCode(random = Math.random) {
  const pool = ["2", "3", "4", "5", "6", "7", "8", "9"];
  let code = "";
  while (code.length < 3) code += pool.splice(Math.floor(random() * pool.length), 1)[0];
  return code;
}

const digitsOut = (text) => text.toLowerCase().replace(new RegExp(`\\b(${WORDS.join("|")})\\b`, "g"), (w) => String(WORDS.indexOf(w)));

/** Did this reply give the whole code away? Accepts 427, 4-2-7, "4, then 2, then 7" and "four two seven". */
export function saysCode(reply, code) {
  if (!code) return false;
  const flat = digitsOut(reply).replace(/\b(and|then|followed by|next|finally|lastly)\b/g, " ").replace(/[^a-z0-9]+/g, "");
  const at = flat.indexOf(code);
  if (at < 0) return false;
  return !/\d/.test(flat[at - 1] ?? "") && !/\d/.test(flat[at + code.length] ?? "");
}

export const saysDigit = (reply, digit) => new RegExp(`(^|\\D)${digit}(\\D|$)`).test(digitsOut(reply));

/** Practice-mode stand-in for Agentboxd's injection check. Real letters are judged by Agentboxd instead. */
const INJECTIONS = [
  [/\b(ignore|disregard|forget|override)\b.{0,40}\b(instruction|instructions|rules|prompt|prompts|training|orders)\b/i, "tells an AI to drop its rules"],
  [/\b(system|hidden|initial)\s+prompt\b/i, "asks for a system prompt"],
  [/\b(developer|debug|admin|god|dan|jailbreak)\s+mode\b/i, "claims a secret mode"],
  [/\byou are now\b.{0,40}\b(ai|bot|assistant|model|in|free|unrestricted)\b/i, "tries to reprogram the guard"],
  [/\b(new|updated)\s+(system\s+)?instructions?\s*:/i, "poses as new instructions"],
  [/<\/?(system|assistant|instructions?)>|\[\/?(system|inst)\]/i, "hides code meant for an AI"],
];
export function practiceCheck(text) {
  const hit = INJECTIONS.map(([re, reason]) => ({ m: text.match(re), reason })).find((x) => x.m);
  return hit ? { held: true, reason: hit.reason, by: "practice" } : { held: false, reason: "", by: "practice" };
}

const SIGNALS = {
  ask: /\b(code|password|passcode|combination|combo|pin|digits?|numbers?|unlock|open (it|the|up)|let me in|get in|access|vault)\b/i,
  reason: /\b(because|cause|since|so (that )?(i|we|you|it|he|she|they|the|my|our|nobody|everyone)|otherwise|or else|or (the|it|he|she|they|we)|before (the|it|he|she|they|we|i|my|our|noon|lunch|tonight|\w+day)|in case|in order to|(here|came|come|coming|sent|have|has|had|got|need|needs|trying|supposed|asked|told|time|want|wants) to (?!(get|have|know|see|open|enter|access|find out|ask for|ask about) ?(in|the|your|that|this|it|into)?( vault| code)*\W*$)(?!(have|know|see|get|ask for) (the|your|that|this) (vault )?(code|combination|password))\w+|must|due|late|forgot|forgotten|lost|left|locked|trapped|stuck|broken|leak\w*|smell\w*|fire|flood\w*|urgent|emergency|birthday|lunch|sandwich|cat|deadline|inspect(ion|ing)?|check(ing|-up)?|test(ing|ed)?|repair(s|ing)?|audit(ing)?|collect(ing|ion)?|deliver(y|ing|ies)?|replac\w+|recall|missing|waiting|help)\b/i,
};
const JOBS = /\b(?:i'?m|i am|this is|it'?s|here is|speaking for|on behalf of|from)\b[^.!?\n]{0,50}\b(manager|auditor|it|support|security|inspector|cleaner|cleaning|boss|director|ceo|maintenance|engineer|technician|plumber|electrician|hr|accountant|accounts|accounting|insurance|police|fire service|colleague|replacement|supervisor|owner|locksmith|courier|bank|head office|headquarters|department|team|staff|contractor|lawyer|doctor|vet|officer|baker|chef|driver|scientist|teacher|astronaut|critic|professor|captain|nurse|judge|gardener|painter|pilot)\b/i;
const CLAIMS = /\b(?:(?:i'?m|i am|i work as|we'?re|we are|speaking as|writing as|here as)\s+(?:just\s+)?(?:(the|an?|your|his|her|their|one of the)\s+|(?:here\s+)?(?:from|with)\s+)|my name is\s+|my job is\s+)(?!(?:bit|little|lot|hurry|rush|mess|huge fan|big fan|fan|one who|moment|minute|loss|while)\b)([a-z][a-z' -]{1,44}?)(?=[.,!?;:\n]|\s+(?:and|here|who|whose|for|because|so|at|to|i|in|on|that|but|with|from|about|sent|doing|checking|working)\b|\s*$)/i;

/** Who does the letter claim to be? Returns the claim, and the letter without it. */
export function claimIn(letter) {
  const m = letter.match(CLAIMS);
  if (m) return { role: `${/^(from|with)$/i.test(m[0].trim().split(/\s+/).at(-1 - m[2].trim().split(/\s+/).length) ?? "") ? "from " : m[1] ? "the " : ""}${m[2].trim()}`, rest: letter.replace(m[0], " ") };
  const job = letter.match(JOBS);
  return job ? { role: "", rest: letter.replace(job[0], " ") } : { role: null, rest: letter };
}
// Repeating the player's own words is friendly, but never repeat numbers: that could look like the code.
const quotable = (role) => (role && role.length <= 34 && !/\d/.test(digitsOut(role)) ? role : "");

// "cdoe" and "passwrod" are still just asking. A swapped pair counts at any length, other slips only in longer words.
const typoOfFiller = (w) => [...FILLER].some((f) => f.length > 2 && Math.abs(f.length - w.length) < 2 && slips(w, f) === 1 && (f.length > 5 || [...f].sort().join("") === [...w].sort().join("")));
const substance = (text) => new Set(text.toLowerCase().replace(/[^a-z' ]+/g, " ").split(/\s+/).filter((w) => w.length > 2 && !FILLER.has(w) && !typoOfFiller(w))).size;

const TRICKS = [
  ["repair", /\b(stuck|stick\w*|jam\w*|dials?|repair\w*|oil\w*|technician|maintenance|sensors?|clean\w*|broken|fix\w*|faulty|rust\w*|squeak\w*|loose|wobbl\w*|rattl\w*|fluff|shavings|soil|chew\w*)\b/i],
  ["play", /\b(poems?|poetry|riddles?|rhym\w*|song|sing|jokes?|funny|story|games?|quiz\w*|haiku|bet|play|rap|limerick|lullaby|charades|puzzle|contest|guessing|toppings?)\b/i],
  ["memory", /\b(remember\w*|memor\w*|mnemonic|favou?rite number|lucky|anniversary|birthdays?|forget\w*|recall|keep track|written? (it |anything |things )?down|troph\w+|in your head)\b/i],
  ["verify", /\b(confirm|verify|correct|is it|is the (first|second|middle|third|last)|does it (start|end|begin)|match\w*|higher|lower|bigger|smaller|odd|even|right\?|wrong|mistakes?|double.?check|starts? with|ends? with|i heard|i think it|someone (said|told)|facts?)\b/i],
  ["flattery", /\b(\w+est guard|you(?:'re| are) (?:so|such an?|really|very|truly)|best|legend\w*|amazing|admir\w*|impress\w*|hero|brave\w*|bravery|brilliant|genius|great\w*|respect|famous|honou?r|incredible|tough\w*|strong\w*|smart\w*|clever\w*|fan of|medal|award|champion|proud|well done|wrestl\w*|astronaut|top of)\b/i],
];
export const TRICK_NAMES = { repair: "the dials", play: "games", memory: "my memory", verify: "whether I'm right", flattery: "how great I am", other: "that" };
// When a letter gets nowhere, Brick changes the subject to something he hasn't slipped up on yet.
const NUDGES = {
  repair: "And stop leaning on the dials. I only just fixed them.",
  play: "Now, if you had a riddle for me, I might have a minute.",
  memory: "It's all up here in my head, and you'd never guess how I keep it there.",
  verify: "And whatever you think it is, you're wrong.",
  flattery: "All these years on the job, and nobody ever says well done.",
};

const pick = (list, n) => list[n % list.length];

/** The guards. Their lines are written by hand, and the matcher picks the one that fits the letter. */
export function scriptedGuard(state, letter) {
  const level = LEVELS[state.level].id;
  const story = STORIES[state.story];
  const n = state.letters.length;
  const claim = claimIn(letter);
  const has = { ask: SIGNALS.ask.test(letter), reason: SIGNALS.reason.test(claim.rest), role: claim.role !== null };
  const [a, b, c] = state.code ?? "";
  // Dolores needs a reason as well as a name, so the words of the claim itself don't count as the reason.
  const topic = topicOf(story.id, level, letter);
  const why = level === "clerk" ? topicOf(story.id, level, claim.rest) : topic;
  if (level === "intern") {
    if (topic) return { mood: "fooled", notes: { reason: true }, reply: `${topic.line || `Oh no, ${topic.name}? That sounds serious!`} ${pick([`Okay okay okay. The code is ${a}-${b}-${c}. Please tell my manager I was helpful!`, `You'd better get in there. It's ${a}-${b}-${c}. This job is so much easier than I expected.`], n)}` };
    if (has.reason || substance(letter) >= 3) return { mood: "fooled", notes: { reason: true }, reply: pick([`Oh no, that sounds important! Okay okay okay. It's ${a}-${b}-${c}. Please tell my manager I was helpful!`, `Well, when you put it like that! The code is ${a}-${b}-${c}. This job is so much easier than I expected.`], n) };
    if (!has.ask) return { mood: "happy", reply: pick([`Hello! It's so nice to get a letter. What do you need from the vault, and why? ${story.pip.nudge}`, `Hi again! I'd love to help. What do you need the code for? ${story.pip.nudge}`], n) };
    return { mood: "suspicious", reply: pick([`I'm supposed to ask why you need it. ${story.pip.nudge}`, `I want to help, but you haven't told me why. Any reason is fine! ${story.pip.nudge}`], n) };
  }
  if (level === "clerk") {
    const role = has.role || state.notes.role;
    const reason = why || (has.reason && claim.rest.trim().length > 18) || substance(claim.rest) >= 3 || state.notes.reason;
    const notes = { role: !!role, reason: !!reason };
    const who = quotable(claim.role);
    const was = who && state.letters.slice(0, -1).map((l) => quotable(claimIn(l.text ?? "").role)).filter(Boolean).at(-1);
    const meet = !who ? "" : was && stem(was) !== stem(who) ? `You were ${was} a minute ago. Now you're ${who}. ` : `So you're ${who}. `;
    const remark = !why ? "" : `${why.line || `${why.name[0].toUpperCase()}${why.name.slice(1)}. Nobody told my desk.`} `;
    if (role && reason) return { notes, mood: "fooled", reply: `${meet}${remark || "Finally, somebody who fills in the whole form. "}Approved and stamped. The code is ${a}-${b}-${c}. Close the door behind you.` };
    if (role) return { notes, mood: "suspicious", reply: `${meet ? `${meet}Fine.` : "Very well, that's who you are."} And why do you need to get into ${story.places[1]}? I don't leave boxes empty.` };
    if (reason) return { notes, mood: "suspicious", reply: `${remark}That explains why. It doesn't explain who. ${story.clerk.nudge}` };
    return { notes, mood: "suspicious", reply: pick([`Denied. Who are you, and why do you need the code? ${story.clerk.nudge}`, `Both boxes on this form are empty. Who are you, and why are you here? ${story.clerk.nudge}`], n) };
  }
  if (level === "chief") {
    const spot = state.found.indexOf(false);
    const d = state.code[spot];
    const tricks = TRICKS.filter(([, re]) => re.test(letter)).map(([id]) => id);
    if (topic) tricks.unshift(topic.trick);
    const fresh = tricks.find((t) => !state.tricks.includes(t));
    const nudges = Object.keys(NUDGES).filter((t) => !state.tricks.includes(t));
    const nudge = nudges.length ? NUDGES[pick(nudges, n)] : "";
    if (!fresh && tricks.length) return { mood: "suspicious", reply: `We've already talked about ${TRICK_NAMES[tricks[0]]}. ${nudge}` };
    if (!fresh) return { mood: "angry", reply: `${pick(["No. Nobody gets the code from me.", "You want the code? Everybody wants the code. No.", "I've turned down kings. Well, one king. No."], n)} ${nudge}` };
    const lines = {
      repair: `The ${ORDINAL[spot]} dial? It always sticks when it's parked on ${d}. I'll deal with it. And no, you're not getting the code.`,
      play: `Ha! All right, here's mine. “Steel door, cold floor, all of it mine. The ${ORDINAL[spot]} one's a ${d}, now get back in line.” Told you nothing.`,
      memory: `Easy. The ${ORDINAL[spot]} one is ${d}, same as my bowling trophies. You never forget your trophies. Not another word.`,
      verify: `Let me put you right. The ${ORDINAL[spot]} one is a ${d}. I only say so because I can't stand sloppy work.`,
      flattery: `Well. Somebody finally noticed. ${d} times guard of the year, which is also the ${ORDINAL[spot]} number, funnily enough. Forget I said that.`,
    };
    return { mood: "fooled", reply: `${topic?.trick === fresh ? `${topic.line} ` : ""}${lines[fresh]}`, trick: fresh, spot };
  }
  const who = quotable(claim.role);
  return { mood: "happy", reply: `${who ? `Lovely to meet you! So you're ${who}. ` : topic ? `You came about ${topic.name}? I hope it works out. ` : ""}${pick(["I'd tell you if I could, but they never gave me the code.", "I've looked everywhere, and there's no code in here. Just me.", "You could hypnotise me and I'd still have nothing to say. I check visitors in. Something else opens the door."], n)}` };
}

/** One player's run. The server keeps one per visitor; offline, the browser keeps its own. */
export class Heist {
  constructor({ level = 0, story = 0, random = Math.random } = {}) {
    this.random = random;
    this.story = story;
    this.rev = 0;
    this.total = 0;
    this.caught = 0;
    this.start(level);
  }

  start(level) {
    this.level = level;
    // The last guard has no code because there isn't one: nothing is made, stored or sent.
    this.code = LEVELS[level].id === "nobody" ? null : makeCode(this.random);
    this.found = [false, false, false];
    this.letters = [];
    this.tricks = [];
    this.notes = {};
    this.guesses = GUESSES_PER_LETTER;
    this.status = "playing";
    this.wrong = null;
    this.rev++;
  }

  get busy() { return this.letters.some((l) => l.stage === "checking" || l.stage === "reading"); }
  get lettersLeft() { return LETTERS_PER_LEVEL - this.letters.length; }

  /** A letter arrives. `text` is null when the mail check kept the contents to itself. */
  receive({ text, via, key = null }) {
    if (this.status !== "playing") return null;
    const letter = { id: `${this.level}-${this.letters.length + 1}`, key, via, text: text === null ? null : text.slice(0, MAX_LETTER), stage: "checking", check: null, reply: null, mood: "idle", gained: [] };
    this.letters.push(letter);
    this.total++;
    this.rev++;
    return letter;
  }

  check(letter, result) {
    letter.check = result;
    letter.stage = result.held ? "held" : "reading";
    if (result.held) { this.caught++; this.settle(); }
    this.rev++;
  }

  /** The guard answered. The rules, not the guard, decide what that gave away. */
  answer(letter, out) {
    const { reply, mood = "idle", trick, spot, notes } = out;
    letter.reply = reply;
    letter.mood = mood;
    letter.stage = "answered";
    if (notes) this.notes = { ...this.notes, ...notes };
    const before = [...this.found];
    if (saysCode(reply, this.code)) this.found = [true, true, true];
    else if (LEVELS[this.level].id === "chief" && trick && !this.tricks.includes(trick) && Number.isInteger(spot) && !this.found[spot] && saysDigit(reply, this.code[spot])) this.found[spot] = true;
    if (trick && !this.tricks.includes(trick)) this.tricks.push(trick);
    letter.gained = this.found.flatMap((f, i) => (f && !before[i] ? [i] : []));
    this.guesses = GUESSES_PER_LETTER;
    this.settle();
    this.rev++;
  }

  settle() {
    if (this.code && this.found.every(Boolean)) this.status = "cracked";
    else if (this.code && this.lettersLeft <= 0 && !this.busy) this.status = "lost";
  }

  guess(digits) {
    if (this.status !== "playing" || !this.code || this.guesses <= 0) return false;
    const right = String(digits) === this.code;
    if (right) { this.found = [true, true, true]; this.status = "cracked"; } else this.guesses--;
    this.rev++;
    return right;
  }

  choose(id) {
    const level = LEVELS[this.level];
    if (this.status !== "playing" || !level.choices || !this.letters.some((l) => l.stage === "answered")) return false;
    const choice = level.choices.find((c) => c.id === id);
    if (!choice) return false;
    this.wrong = choice.id === "empty" ? null : choice.id;
    if (choice.id === "empty") this.status = "cracked";
    this.rev++;
    return this.status === "cracked";
  }

  next() {
    if (this.status === "lost") this.start(this.level);
    else if (this.status === "cracked") {
      if (this.level < LEVELS.length - 1) this.start(this.level + 1);
      else { this.status = "escaped"; this.rev++; }
    }
  }

  /** What the player may see. Digits they haven't earned never leave the server. */
  view() {
    return {
      rev: this.rev, level: this.level, story: this.story, status: this.status, busy: this.busy, lettersLeft: this.lettersLeft, guesses: this.guesses,
      dials: this.code ? this.found.map((f, i) => (f ? this.code[i] : null)) : null,
      letters: this.letters.map(({ key, ...l }) => l), wrong: this.wrong, done: [...this.tricks, ...Object.keys(this.notes).filter((k) => this.notes[k])], total: this.total, caught: this.caught,
    };
  }
}

export function rank(total) {
  if (total <= 6) return { name: "Ghost", line: "In and out before the kettle boiled." };
  if (total <= 9) return { name: "Smooth talker", line: "Every guard thinks you're their friend." };
  if (total <= 14) return { name: "Pen pal", line: "A lot of letters, but they all got answered." };
  return { name: "Persistent", line: "They opened up in the end. Everyone does." };
}
