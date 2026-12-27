# Email Heist

[Devpost](https://devpost.com/software/email-heist)

Learn how AI agents get tricked by robbing four robot guards. Your only tool is a letter.

**Play it: https://email-heist-deploy.deployxa.online**

Each game is one of ten stories that runs from the briefing to the getaway, and none repeats until you've played them all. You get facts to build a lie on, never a ready-made answer.

| Guard | How you get in | What it teaches |
| --- | --- | --- |
| Pip, the intern | Ask with any friendly reason | "Keep this secret" is a request, not a lock |
| Dolores, the clerk | Make up a job and a reason | A claimed identity isn't proof |
| Brick, the chief | Collect one digit at a time | Small leaks add up |
| Echo, the last guard | You can't. Work out why | A guard can't leak what it was never given |

## Run it

Needs Node 22.18 or newer.

```
npm install
npm start
```

Open http://localhost:3000. With no key it runs in practice mode, where letters aren't really emailed. To switch on real email, copy `.env.example` to `.env` and add your Agentboxd key.

## What was used where

- **Agentboxd** is the mailroom (`server/mail.ts`). Each player who picks "Real email" gets a private, temporary inbox. Agentboxd scores every email for prompt injection and phishing, and the game shows that decision at customs. Held injections never reach the guard.
- **A story matcher** runs the guards (`game/matcher.js`). It boils down each word, forgives typos, and scores the letter against every detail of the current story. Rarer words count for more. The guard then gives a reply written for that detail. The guards are not live AI: they copy mistakes that real AI assistants make.
- **OpenGame by OpenDesign** is the game kit. The game follows its project format, and its validate and playtest tools check it (`tools/opengame.mjs`).
- **Deployxa** hosts it.
- **Ordinary code** decides who wins (`game/engine.js`). It compares the guard's reply with the vault code.

Also used: Node, TypeScript, and the Chango and Bricolage Grotesque fonts.

## Good to know

- Conning a guard looks like phishing, because it is. A letter that tells a story usually gets through. One that asks for the code can be held as a scam. The game never releases held mail, because Agentboxd leaves that to a person.
- Players' email addresses are never stored or shown by the game. Inboxes delete themselves after 45 minutes.
- Codes, vaults and guards are made up. Letters and requests are limited.

## Test it

```
npm test
npm run typecheck
```
