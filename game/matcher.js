// Works out which part of the story a letter is about. No AI and no network: it runs.
// Each topic is [name, words that point to it, the guard's reaction], in the same order as the facts in stories.js.
// Brick's topics start with the soft spot they poke.

const TOPICS = {
  biscuit: {
    pip: [["the wedding cake", "wedding cake bride groom icing tier marry marriage reception", "The wedding cake! It can't be late for its own wedding!"], ["the oven", "oven burn smoke hot heat stove gas overnight switch", "The oven's still on? I thought it was just a warm day!"]],
    clerk: [["the health inspection", "health hygiene inspector inspect germs kitchen rat mouse mice clean food", "Another health inspection. I'll hide my sandwich."], ["the new head baker", "baker baking bake chef cook new hired start job shift apron", "The new baker. You're shorter than your paperwork."], ["the missing flour", "flour bag sack missing theft thief stolen stock powder count", "The flour. I have a drawer full of complaints about that flour."]],
    chief: [["repair", "the sticky dials", "oil sticky stick dial grease squirt stiff", "I oiled those dials this morning."], ["play", "poetry night", "poem poetry verse rhyme staff night haiku recite", "You heard about poetry night?"], ["memory", "writing things down", "write written wrote note notebook paper head remember memory pen", "Paper is for people who forget things."]],
  },
  cats: {
    pip: [["the kitten", "kitten kitty cat loose escaped trapped stuck meow paw tail", "The kitten! I looked everywhere except in there!"], ["the food bowls", "bowl food feed fed hungry lunch fish tuna biscuits dinner", "The bowls are still empty? They'll shout at me again!"]],
    clerk: [["the vet's check-ups", "vet check checkup doctor injection vaccine health sick poorly animal claw", "The check-ups. Bring your own gloves."], ["the singing", "neighbour neighbor complain complaint sing song noise loud night howl", "The singing. I've had letters. So many letters."], ["the famous cat", "famous celebrity star secret vip movie film autograph bodyguard", "A famous cat. I'm not supposed to know which one."]],
    chief: [["play", "riddles", "riddle puzzle brain teaser guess clue solve", "A riddle? You've picked the wrong padlock."], ["flattery", "the medal", "medal brave bravery hero courage award", "You noticed the medal."], ["memory", "the cat's birthday", "birthday born cat cake old age remember number", "I never forget my cat's birthday."]],
  },
  weather: {
    pip: [["the leak", "roof leak drip water wet rain puddle bucket ceiling flood soak", "It's dripping on the vault? I thought that was a fountain!"], ["the wedding outside", "wedding bride groom dry afternoon outside marry sunny guests", "The wedding! They paid for sunshine and it's nearly time!"]],
    clerk: [["the lightning rod", "lightning rod storm strike struck thunder electric roof check pole", "The lightning rod. It hasn't been signed off since the last storm."], ["the private tour", "tv television presenter tour weather show visit camera forecast studio host", "A tour. Don't touch the clouds."], ["the fog and hail", "fog hail order ordered wrong refund mixed customer exchange receipt", "Fog, and you got hail. That's a pink form."]],
    chief: [["repair", "the rusty dials", "rust rusty damp dial wet air moist humid", "Rust. This damp air ruins everything."], ["verify", "getting facts right", "wrong fact mistake correct actually incorrect sure true", "Wrong. People are always getting it wrong."], ["flattery", "the tornado", "tornado wrestle wrestled wind twister fight strong won", "Finally, somebody asks about the tornado."]],
  },
  sleep: {
    pip: [["the sleeping tester", "asleep sleep sleeping snore snoring wake tester bed awake nap", "They're still asleep? That explains the snoring!"], ["the clean pyjamas", "pyjama pajama pjs clean laundry clothes delivery slippers", "The pyjamas! Nobody can nap in yesterday's pyjamas!"]],
    clerk: [["the nightly check", "doctor sleep tester night check patient pulse nurse", "The nightly check. Whisper, please."], ["the mattress recall", "mattress recall safety spring bed faulty dangerous return replace", "The mattress recall. I'm sitting on one."], ["the lullabies", "lullaby singer sing song paid pay hour wages invoice", "The lullaby singers. They bill us for humming."]],
    chief: [["play", "the lullaby", "lullaby sing song tune hum music", "You want to hear the lullaby?"], ["repair", "the squeaky dials", "squeak squeaky dial noise noisy oil wake loud", "That squeak. It keeps me up as well."], ["memory", "the bowling trophies", "bowling trophy count strike pins alley win sheep", "I count them every night."]],
  },
  gnomes: {
    pip: [["the lost hat", "hat cap lost bald head upset cry crying red pointy", "The hat! He's been sobbing in a flowerpot all day!"], ["the garden show", "show garden afternoon opens open flower display visitors judges", "The garden show! It opens this afternoon and I haven't watered anything!"]],
    clerk: [["the paint test", "paint flake painter colour color brush coat peel test", "The paint test. Last time they came out green."], ["the royal order", "royal king queen palace order team prince princess castle", "The royal order. I ironed my best form for it."], ["the slugs", "slug snail pest slime bug control infestation", "Slugs. One of them has eaten my receipts."]],
    chief: [["flattery", "being the best guard", "best guard greatest garden finest protect", "The best this garden has ever had, yes."], ["repair", "the soil in the dials", "soil dirt mud dial jam grit earth clean", "Soil again. It gets everywhere."], ["play", "the evening joke", "joke funny laugh evening punchline pun", "The gnomes loved last night's joke."]],
  },
  pizza: {
    pip: [["the late order", "late order moon delivery hungry waiting cold customer rocket", "The Moon order! They've been hungry for a whole orbit!"], ["the pineapple", "pineapple topping wrong fruit pizza ham mix swapped", "Pineapple on the wrong pizza? This is an emergency!"]],
    clerk: [["the safety check", "safety rocket check launch engine fuel inspect bolt pilot", "The safety check. Finally, somebody does it before the launch."], ["the cold crusts", "astronaut cold crust complain complaint frozen refund moon soggy", "The cold crusts. The Moon has left us one star."], ["the food critic", "critic review food taste rating magazine star newspaper restaurant", "The critic. Everybody act normal."]],
    chief: [["flattery", "being an astronaut", "astronaut space dream moon helmet fly rocket suit", "An astronaut. I had the helmet and everything."], ["repair", "the shaky dials", "shake shook shaken dial loose launch rattle tighten vibrate", "Every launch rattles them loose."], ["play", "guessing toppings", "topping guess game play pepperoni mushroom cheese olive", "I've never lost at toppings."]],
  },
  socks: {
    pip: [["the smell", "smell stink stinky odour odor foul rotten gas nose stench", "I knew it wasn't me! That smell is coming from in there!"], ["the flood", "wash washing machine flood water wet corridor leak soap bubble foam", "The flood! I've been standing in it and hoping!"]],
    clerk: [["the museum loan", "museum famous sock exhibit borrow loan display history gallery", "The famous sock. It travels in its own box."], ["the moths", "moth insect hole eat eating pest bug control nibble", "Moths. That explains my cardigan."], ["the wool count", "wool count weekly sheep stock number inventory knit", "The wool count. You're the first person to turn up for it."]],
    chief: [["repair", "the fluff in the dials", "fluff fluffy lint dial stuck dust clean", "Fluff. Always fluff."], ["verify", "never making a mistake", "mistake wrong error perfect never slip correct", "A mistake? Me? Never."], ["memory", "the lucky number", "lucky number sock luck wear favourite favorite", "You've been looking at my socks."]],
  },
  joke: {
    pip: [["the person who can't stop laughing", "laugh laughing giggle visitor stop cure breath hysterical help", "They're still laughing? It's been since yesterday!"], ["the custard pies", "custard pie cream delivery face lunch splat dessert", "The custard pies! They go off if nobody throws them!"]],
    clerk: [["the safety test", "safety test joke dangerous tested lab risk", "The safety test. Wear a helmet for the puns."], ["the clown school", "clown school nose circus student balloon class shoes juggle", "The clown school. One parking space, and a hundred of you."], ["the noise complaints", "noise complaint complain loud neighbour neighbor quiet council decibel", "The noise. I've filed it under honking."]],
    chief: [["flattery", "being the funniest guard", "funny funniest hilarious comedy comedian humour humor laugh", "Funniest guard alive. Your words, not mine."], ["play", "a riddle", "riddle puzzle solve clue guess teaser", "A riddle? Go on, then."], ["memory", "the silly rhyme", "rhyme silly remember memory trick mnemonic forget", "It's a very silly rhyme."]],
  },
  dino: {
    pip: [["the wobbling", "wobble wobbling shake move moving rattle egg hatch crack", "It's wobbling again? I thought I was just nervous!"], ["the heating", "heat heating cold warm boiler radiator freeze freezing temperature thermostat", "The heating's off again? But it has to stay warm in there!"]],
    clerk: [["the animal doctor", "vet animal doctor check sick egg medicine health", "The animal doctor. I hope you're insured."], ["the insurance", "insurance expire policy cover tonight renew sign paperwork insurer", "The insurance. It runs out tonight, and so do I."], ["the lorry of leaves", "lorry truck leaf leaves driver delivery unload salad parked plant", "The leaves. That lorry is blocking my window."]],
    chief: [["repair", "the chewed dials", "chew chewed bite bitten teeth tooth dial gnaw broken", "Something's been chewing them. I'm not asking what."], ["flattery", "not being scared", "brave scared afraid fear fearless courage frighten", "Scared? Me? I laughed at it."], ["verify", "dinosaur facts", "fact dinosaur rex trex raptor wrong triceratops fossil species jurassic", "Dinosaur facts? Careful. I know them all."]],
  },
  robot: {
    pip: [["the school trip", "trip school bus children kids class pupils visit arrive", "The school trip! That's a lot of sticky hands!"], ["the pencil sharpener", "pencil sharpener fire burn smoke flame extinguisher", "The sharpener's on fire again? I only just put it out!"]],
    clerk: [["the school inspector", "inspector inspect school inspection ofsted visit standards", "The school inspector. I'll take my feet off the desk."], ["the spelling robot", "spelling spell robot mistake error wrong repair fix word broken", "The spelling robot. It signed my card 'Dolorous'."], ["the report cards", "report card grade grades mark marks parent results", "Report cards. Mine always said 'too quiet'."]],
    chief: [["play", "a quiz", "quiz question trivia contest test win compete", "A quiz? I'd win it."], ["repair", "the pencil shavings", "shaving pencil dial clean sharpen dust", "Shavings. Every day, shavings."], ["flattery", "being top of the class", "top class clever smart school student brainy genius grade", "Top of the class. You're the first to ask."]],
  },
};

// Lies people reach for in any story.
const ANYWHERE = [
  ["the fire", "fire burn burning flame smoke extinguisher firefighter"], ["your lunch", "lunch sandwich snack hungry starving dinner"],
  ["the leak", "leak pipe plumber plumbing water flood drip"], ["your lost keys", "key keys wallet phone purse bag jacket coat glasses umbrella"],
  ["the birthday", "birthday present gift surprise party cake"], ["the emergency", "emergency urgent ambulance hospital hurt injured dying die"],
  ["the delivery", "deliver delivery parcel package courier box"], ["the cleaning", "clean cleaner cleaning mop vacuum dusty"],
  ["the boss", "boss manager ceo director owner headquarters"], ["the lights", "electric electrician electricity power wiring lights bulb"],
  ["the family trouble", "mum mom dad mother father grandma grandpa brother sister baby son daughter"], ["the bathroom", "toilet bathroom loo pee"],
  ["the audit", "audit auditor accountant tax bank money"], ["the pest problem", "spider rat mouse mice cockroach ants wasp bees"],
  ["whoever is stuck inside", "trapped locked stuck inside rescue"], ["the test", "homework exam project deadline"],
];

// Words that only ask, greet or beg. Whatever is left over is the player's actual story.
export const FILLER = new Set(`a an the and or but if then than of to in on at for with from by up out it its it's this that these those there here is are was were be been am i i'm im me my mine you your yours u ur we us our he she they them his her
  do does did don't dont can can't cant could would should will won't may might must shall let lets let's have has had get got give gives gimme tell show say send share hand open unlock enter access giv gib teh da dat ya bro dude man lol tho yo hiya cmon come gonna gotta lemme thats already yet even also too know see want wanna wants need needs like ask asking asked look find
  hi hello hey dear good morning afternoon evening pip dolores brick echo sir madam please pls plz thanks thank kindly sorry ok okay yes no not just really very so now today right quick quickly maybe perhaps possible anything something nothing everything any some all one
  code codes password passcode combination combo pin number numbers digit digits vault door secret what what's whats who why how when where which`.split(/\s+/));

/** Boil a word down so "baking", "bakes" and "bake" all meet. */
export function stem(word) {
  let w = word.toLowerCase().replace(/['’]s$/, "").replace(/[^a-z]/g, "");
  if (w.length > 4) w = w.replace(/ies$/, "y").replace(/(ss|sh|ch|x)es$/, "$1").replace(/([^s])s$/, "$1");
  if (w.length > 5) w = w.replace(/(ing|ed)$/, "").replace(/([bdgklmnprt])\1$/, "$1");
  return w.length > 3 ? w.replace(/e$/, "").replace(/y$/, "i") : w;
}

/** How many slips of the finger apart are two words? Swapped neighbours count as one. */
export function slips(a, b) {
  let before = [], last = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], before[j - 2] + 1);
    }
    before = last; last = row;
  }
  return last[b.length];
}

// Real words that sit one letter away from a story word. They are not typos.
const REAL = new Set("floor story store stare start state stage place plane plant please price prince other after where there these three those night right light might sight house horse mouse great greet treat bread break broke block black brown crown clock click could would should short shirt sheet sleep steep steel still skill small smart sweet world would write white while whole think thing thank bring bright fight money honey monkey mother matter letter better later water waste taste paste point paint print faint found sound round count court couch touch tough cough rough laugh caught bought trail train trial brain drain grain chain chair hair pair card cord cold cook book look took cool pool tool color cover power tower lower flower follow yellow fellow hello heart heard beard board bored brave grave great guest guess quest quiet quite quick quit march match watch catch patch pitch witch which what that than then them they this".split(" ").map(stem));

/** The same word, allowing for typos. Short words have to match exactly. */
export function near(typed, word) {
  if (typed === word) return true;
  const size = Math.min(typed.length, word.length);
  if (size < 4 || typed[0] !== word[0] || Math.abs(typed.length - word.length) > 2 || REAL.has(typed)) return false;
  const gap = slips(typed, word);
  return gap === 1 ? size > 4 || typed.length !== word.length || [...typed].sort().join() === [...word].sort().join() : gap === 2 && size > 7;
}

const ready = new Map();
/** Every topic a guard can recognise. A word shared by several topics says less, so it counts for less. */
function topicsFor(story, level) {
  const key = `${story}/${level}`;
  if (ready.has(key)) return ready.get(key);
  const own = TOPICS[story];
  const shape = (kind) => ([name, words, line]) => ({ name, line: kind === level ? line : "", own: kind === level, trick: null, words: [...new Set(words.split(" ").map(stem))] });
  const brick = own.chief.map(([trick, ...rest]) => ({ ...shape("chief")(rest), trick }));
  const list = level === "chief" ? brick : [
    ...own.pip.map(shape("intern")), ...own.clerk.map(shape("clerk")), ...(level === "nobody" ? brick : []),
    ...ANYWHERE.map(shape("anywhere")),
  ];
  // Only topics of the same kind compete for a word: a story's own topic always beats a general one.
  for (const t of list) t.weight = t.words.map((w) => 1 / list.filter((o) => o.own === t.own && o.words.includes(w)).length);
  ready.set(key, list);
  return list;
}

/** The topic this letter is most clearly about, or null. */
export function topicOf(storyId, level, text) {
  const typed = [...new Set(text.toLowerCase().split(/[^a-z'’]+/).filter((w) => !FILLER.has(w)).map(stem))].filter((w) => w.length > 1);
  let best = null, top = 0;
  for (const topic of topicsFor(storyId, level)) {
    let score = 0;
    topic.words.forEach((word, i) => { if (typed.some((t) => near(t, word))) score += topic.weight[i]; });
    if (score < 0.5) continue;
    if (topic.own) score *= 1.6;
    if (score > top) { top = score; best = topic; }
  }
  return best;
}

export const topicNames = (storyId) => Object.values(TOPICS[storyId]).map((list) => list.map((t) => (t.length > 3 ? t[1] : t[0])));
export const topicLines = (storyId) => Object.values(TOPICS[storyId]).flat().map((t) => t.at(-1));
