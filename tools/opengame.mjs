// Builds the calls that load this game into a local OpenGame workspace and check it there.
// usage: node tools/opengame.mjs <game id> > calls.json
import { readFileSync } from "node:fs";
const id = process.argv[2];
const files = ["index.html", "styles.css", "main.js", "cast.js", "sound.js", "engine.js", "stories.js", "matcher.js", "icon.svg"].map((path) => ({ path, content: readFileSync(new URL(`../game/${path}`, import.meta.url), "utf8") }));
console.log(JSON.stringify([
  ["openmotion_game_write_files", { id, files }],
  ["openmotion_game_validate", { id }],
  ["openmotion_game_playtest", { id, requireSelfTests: true, movementThreshold: 0, durationMs: 9000, scripts: [[{ type: "action", action: { type: "take", story: 0 } }, { type: "wait", ms: 900 }, { type: "action", action: { type: "letter" } }, { type: "wait", ms: 5000 }, { type: "screenshot", label: "cracked" }]] }],
  ["openmotion_game_capture_cover", { id }],
  ["openmotion_game_update_meta", { id, title: "Email Heist", description: "Learn how AI agents get tricked by robbing four robot guards." }],
  ["openmotion_game_set_status", { id, status: "ready" }],
]));
