# Sharing the game: how others can play it

Status: **a study for the user's decision, 2026-12-30.** Nothing has been published, no account made, and no paid service called. The trial build is on the local branch
`spike-game-in-the-browser` and is not on `main`.

The user, 2026-12-30: "Should I run a server somewhere? Could the whole thing be run in a browser using localstorage (front and backend all on the browser...)? What's the way to make this playable for others. Note that indefinitely this game is not a commercial
product: I'm making a game that should be fun to play and free to play in the literal sense".

## The answer, on one page

**Run the whole game in the player's browser, from a host that serves plain files. Do not run a game server.**

It was tried, and it works. The game's own program, unchanged, ran in a browser with nothing behind it. A trial was sailed on the deck page in Chromium, Firefox and WebKit (the engine inside Safari). In Chromium the career was begun, the browser shut, and the career was there when it was
opened again. The chart of the bay opened on its own page and the game went on behind it. The picture is at the end.

- **What the player does:** opens a link. Nothing is installed.
- **What it costs you:** nothing for the files, at ten players or at a thousand, on Cloudflare's free plan. A domain name, if you want one, is some ten to fifteen dollars a year (from memory, not looked up).
- **Orders in free words:** the browser version reads orders with the lexicon alone, because your key can never be in a page. In your own journals that leaves about one line in nine unread. A small relay that holds the key would mend it, at about 4 cents a player each month, with a ceiling
  that you set.

*(Mended 2026-12-31, T296: see "Where the numbers differ".)* **One fault must be mended first.** The same seed does not give exactly the same game in every browser. Browsers work out sines, exponentials and the like with different last digits. With one fixed set of those functions put under the game, Node and all three browsers gave the same
game to the last bit, and no slower. Without that, a tester's game may not replay truly on your machine.

**Two things to know before anything is shared:**

1. **This repository is public already.** GitHub reports it so today. The question is not what would be shown if it were opened, but what is being shown now. No key was found in it. See "What the repository shows".
2. **The career stops after mission 2,** and no human stranger has yet played it. The newcomers so far were agents.

**The first three steps.** The sizes are for a Claude worker, and are guesses from the trial, which took under an hour of work and 340 lines.

1. **The fixed maths functions.** About 300 lines, or a small package. Every sail table is then made again, and the tests that lean on one roll of the dice are looked at. An evening, most of it the machine's time.
2. **The browser build made properly.** The trial tidied and tested in three browsers; a day at sea kept when the page is closed; saves taken out to a file and put back; one game open at a time. About 800 lines with their tests. One or two evenings.
3. **The strangers' edition.** A short menu with the career first, a page of credits, the testing options out of sight, and a button that hands over the record of a game. About 400 lines. An evening. Then you make the account and put it up, at an address told only to your friends.

The relay comes after those, and is about 150 lines.

## Questions for you

1. **The browser alone, with no game server?** Recommended: yes.
2. **Is the repository meant to be public?** Recommended: if not, make it private now, since that can be undone and publishing cannot. If so, give it a licence, because without one nobody may use the code. Either way the game is put out from a separate place that holds only built files.
3. **Cloudflare as the host?** Recommended: yes. It is the only one looked at whose free plan sets no limit on what is downloaded. You would make the account.
4. **The relay for free words: before your friends play, or after?** Recommended: after. Ten friends on the lexicon will show which words it lacks. Build the relay before the world comes, with a ceiling of $10 a month.
5. **What do strangers get?** Recommended: the career (missions 1 and 2) first, then the sea trials. No prototypes, no god view. This needs your word on which landing mission 2 has, the old one or the pilot's channel.
6. **How does a tester's record come back?** Recommended: for friends, a button that saves a file, which they send you themselves. No record leaves a player's machine without his pressing something.

## The ways compared

### (a) Everything in the browser

The game runs in a *web worker*, a second thread of the browser that draws nothing. The page talks to it as it talks to the Node program now.

- **To build:** steps 1 to 3 above.
- **Cost a month** at ten, a hundred and a thousand players: nothing, nothing, nothing. With the relay, about $0.40, $4 and $40.
- **To start:** open a link.
- **Saves:** in the browser's own store (IndexedDB; `localStorage` cannot be used from a worker). They stay when the game is updated, because the saves already carry a version and are brought up to date when read. They belong to one browser on one machine.
- **Offline:** once a level has loaded it needs no connection. Pictures are fetched as they are come to. The whole could be kept for offline play, at about 115 MB.
- **What breaks:**
  - The browser may throw saves away, Safari above all: it has had a rule of deleting them after seven days of use without a visit ([2020 account](https://groups.google.com/g/tiddlywiki/c/-SX3TiRPVaY/m/Bd39oeP7AgAJ)), and its [storage policy](https://webkit.org/blog/14403/updates-to-storage-policy/) still speaks of clearing sites
    not used "for some time". So saves must be able to go out to a file.
  - A page closed or loaded again in the middle of a day at sea loses that day. With Node the server goes on. The cure is to keep the list of orders and play it again on return: the longest night, over twelve hours of game time, took 15 seconds.
  - An update in the middle of a day would change the game under that list. The old version's files must be left in place for a while.
  - Two tabs would write over each other's saves. The browser has a lock for this.
  - A player can read the spoilers in the files. That cannot be prevented.

### (b) One small server, with a game for each player

- **To build:** players told apart, a process or a session for each, saves in a database, limits, restarts, watching, and mending at night. `main.ts` holds one game for each process, and its server listens only to its own machine. Perhaps 1,000 to 1,500 lines, and then the keeping of it for ever.
- **Cost a month,** reckoned and not tried: one game took 320 MB in Node. If one, five and thirty play at once, then at [Fly's prices](https://docs.fly.io/about/pricing) ($6.70 for 1 GB, room for about three games) it is about $7, $13 and $67. The pictures' downloads are $0.02 a GB more.
- **To start:** open a link. An account or a private link is needed to come back to a save.
- **Saves:** safe on your server, which makes you the keeper of other people's data.
- **Offline:** nothing.
- **What breaks:** everyone's game at once, when the server stops or is updated. For: your key is safe there, and every game runs on the same maths.

### (c) A download

- **To build:** the program and Node wrapped as one file for Windows, Mac and Linux. Perhaps 300 lines, and three builds to try each time.
- **Cost a month:** nothing for the files. Mac and Windows warn against programs that are not signed, and signing costs money each year (not looked up).
- **To start:** download some 200 MB (a guess), pass the warning, run it, open a page.
- **Saves:** files, as now. The safest of the three.
- **Offline:** everything but Jev.
- **What breaks:** each player stays on the version he downloaded.

### The mixture recommended

(a), with the small relay for Jev added when more than friends play. The relay is not a game server: if it stops, the lexicon goes on alone.

## What was tried, and what was measured

**How it is made.** `src/cli/main.ts` was bundled as it stands. What it asks of Node is given by nine small stand-ins: files held in memory, a "server" and "sockets" that are messages between the page and the worker, a SHA-1, and so on. **No file under `src/` was changed.** The Node-only things in the way were:

- *Files* (`node:fs`): the coast, the saves, the journal, and asking whether the pages are built. The coast is fetched and unpacked before the game starts.
- *`node:http` and `ws`:* in `viz-server.ts` and `scene-server.ts`. Stood in for whole.
- *`process`, `node:readline`, `import.meta.dirname`:* the terminal and the paths. A few lines.
- *`node:crypto`:* the seed, and a mark for each room.
- *`node:v8`, `node:child_process`, `node:os`:* only the playtest harness's kept games (`keep.ts`), building stale pages and the measures. Never reached in play.
- *The packages of Jev and Claude:* left out.

**One thing about the pages.** The game goes from the deck to a scene by opening another page, and a worker dies with the page that began it. So an outer page holds the worker and shows the game's pages in a frame inside it. The pages also use addresses that begin at the root (`/deck/`), so the site must have an
address to itself. A GitHub project page, which lives under a folder, will not do without a domain name. On itch.io such addresses [fail](https://itch.io/docs/creators/html5).

**Is it the same game?** Five levels were played by the golden check's orders (`scripts/golden.ts`), each hashed every ten seconds of game time: `demo`, `hoy`, `sham-fight`, `first-command` and `anchorage`.

- The bundle run in Node 24 gave the same hashes as the source. So bundling changes nothing.
- Chromium 160, Firefox 162 and WebKit 27.2, as they come: **every hash differed** from Node's and from each other's. Every printed line was the same, though, in all five levels.
- With one fixed set of maths functions: **all four gave the same hash in all five levels.** `demo` 9b576bac, `hoy` e21ce613, `sham-fight` c1661c9f, `first-command` 6187d88b, `anchorage` df92eac7.

**Where the numbers differ.** Adding, multiplying and square roots are laid down exactly by the standard, and agree everywhere. These are not, and the share of 20,000 trial numbers on which each browser differed from Node 24 was:

- *Chromium:* sin, cos and tan 3%, atan2 18%, exp 9%, log 3%, asin and acos 6 to 7%, tanh 45%.
- *Firefox:* sin and cos 1%, hypot 37%; most others none.
- *WebKit:* about as Chromium, and hypot 35%.
- `pow` and `**` did not differ in these trials. `**` cannot be replaced from outside, so a test should watch it.

The differences are in the last digit of some sixteen. **What it does not break:** play. Each game is sound by its own numbers. **What it can break:** anything that needs the same game twice in different places. That is a tester's record replayed by you, a seed passed between friends, and a kept day played again after the browser has updated itself.
A last digit can tip a close roll: putting in the fixed functions changed how the hoy was grappled, and 56 of 97 printed lines after it. For the same reason step 1 changes the golden hashes once.

**Mended, 2026-12-31 (T296).** `src/core/maths.ts` does these sums in exact steps, by the same methods as Node 24 itself: Sun's fdlibm as V8 has it, V8's own `hypot`, and Arm's `pow`, which is also the one in Linux's C library. Over some twenty million trial numbers every function gave Node's very digits, but `pow` in about one of a million. So nothing of the game changed here: all 41 games of the golden check have the hashes they had, no sail table was made again, and records and saves from before play as they did. In Chromium, Firefox and WebKit the game did change in its last digits, once, to what Node plays. All three now give Node's hash, where before each gave its own. The hoy's changed grapnels, above, came of the trial's own set of functions, which were not Node's.

**Speed.** One run each, on a busy machine, so only the order of size is to be trusted. Node running the same bundle took 2.2 s for the sham fight's 76 game minutes and 2.5 s for the first command's. Chromium took 1.5 and 1.8 s, Firefox 3.6 and 3.6 s, WebKit 3.4 and 3.9 s. With the fixed maths none was slower to speak of.
On the deck page the sham fight held its full ×100.

**Memory.** The tab took 405 MB in the sham fight, with the older view drawn by the processor, and the browser's drawing process 240 MB more.

**Size to download.**

- The engine: 4.6 MB, or 1.3 MB as it is sent, packed.
- Everything before the first level: about 4.3 MB packed.
- The whole site: 125 MB in 538 files, none over 20 MB.

**Not tried:** the newer view of the deck (it wants a graphics card), a real Mac, a phone, a real host, and a whole mission played through in the browser.

## 1. Free text without a key

**On the lexicon alone.** The journals of 56 games were read, and each line that was an order or a question was given to today's lexicon with the level as it stands at its start.

- There were 1,922 such lines. When they were played, 461 had gone to Jev or Claude. The lexicon read the rest, all but some fifteen that nothing read.
- Of those 461, today's lexicon reads 243. **It leaves 218.**
- So it leaves about one line in nine. (Another 61 lines were missed only because the level was at its start and not at the moment of the order.)
- A good part of the 218 are a few habits: "set speed 4 knots", "all the sail she'll bear", questions of tide, depth and distance. They can be taught to the lexicon for nothing, and should be before friends play.

**Taught since, and measured again on 2027-01-01:** of 2,021 such lines in 57 games, the lexicon leaves 73. What it was taught and what it leaves is in `docs/review/plain-wordings.md`.

A stranger will do worse than this, since these are mostly the lines of one player who knows the words. An agent playing as a newcomer, offline, met some forty wordings that were not understood (`docs/review/mission-2-newcomer-2.md`). The game was still played to its end. What is lost is ease: "I don't understand, sir."
At the inn the player chooses from what is offered, and cannot say a thing in his own words. In the letters he may still change the wording, but nobody reads it as Jev does.

**The relay.** A *relay* is a very small program on the host that adds the key and passes the question on.

- *Jev's price* is [$0.042 for a million tokens read](https://docs.typesafe.ai/models.md), and answers are free. A token is about four letters. (Jev 1.16 is at half price until the end of 2026.)
- *One order* is about 9,300 tokens, because every verb is described each time. That is **$0.0004 a line**. The older figure in `command-system.md`, $0.00006, was for a much shorter question.
- *A player* who sends a hundred lines in a month costs 4 cents. Ten players: $0.40. A hundred: $4. A thousand: $40.
- *The host* gives [100,000 requests a day](https://developers.cloudflare.com/workers/platform/pricing/) free.
- *The limits:* so many lines a day for each player, and a count for the month. At the ceiling the relay answers "no", and the game goes on with the lexicon. A ceiling of $10 is about 25,000 lines.
- *The relay makes up the question itself* and takes only the player's words and the names in sight. Otherwise it would be free Jev for anybody.
- *Jev's terms*, as read by a summary of [the agreement](https://typesafe.ai/legal/mca) that should be checked: it may be built into an application for your end users, and may not be offered as a service by itself. You answer for what they do.
- *The player must be told* that what he types is sent to that company.

**A key of the player's own.** Not from the page: Jev's service refused a trial call from another site's page (no key was sent, and nothing was charged). It would have to pass through a relay of yours, which means handling other people's keys; the terms say that a key is shared with nobody, and that its holder is 18. In a download it works as today.

## 2. What the pictures and sounds weigh, and who carries them

- **Sounds: nothing.** They are made in the browser from noise and tones.
- **Pictures now:** 138 stills, 59 MB, some 430 KB each. The older inn and cabin pictures are 51 MB more.
- **When all are painted:** no list says how many that is. A hundred more like these would add 43 MB. Even at three times today's number the whole is under 300 MB.
- **When they are fetched:** each as its scene is come to. A player who only goes to sea fetches none. A thousand players who each saw everything would fetch about 115 GB.

The hosts, with what each says today:

- **Cloudflare Pages, or Workers with static files.** Up to [20,000 files, 25 MB each](https://developers.cloudflare.com/pages/platform/limits/). Requests for files are ["free and unlimited"](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/). The relay can live beside them. **Recommended.**
- **Cloudflare R2,** a store for large files: [10 GB and ten million reads a month free, and no charge for downloads](https://developers.cloudflare.com/r2/pricing/). Not needed unless the pictures outgrow the first.
- **GitHub Pages.** [A site up to 1 GB, and a soft limit of 100 GB a month](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits). Not for businesses, which this is not. Good to several hundred players. It has no relay.
- **S3 with CloudFront** (Amazon). [1 TB a month free, then $0.085 a GB](https://aws.amazon.com/cloudfront/pricing/pay-as-you-go/). More to set up, and past the free part a bill with no ceiling.
- **itch.io,** a site for small games. [500 MB unpacked and 1,000 files](https://itch.io/docs/creators/html5), so it fits. The game runs in a frame on their page, so its addresses must be changed and its saves are less safe. Good later, as a place to be found.
- **Netlify.** [300 credits a month, at 20 for each GB](https://www.netlify.com/pricing/): about 15 GB. Too little.

## 3. What may be given away

This is what the texts say. It is not a lawyer's opinion.

**Clear for a free public game, with the notice kept:**

- *three.js, PixiJS, uPlot, lil-gui, zod:* MIT licence. The notice for three.js is in the build. Those of zod, now part of the engine, and of the god view's packages, if that is ever served, are not.
- *Pieces of shader code* by Hillaire (Epic) and Hoskins: MIT, notices already in the build.
- *Two small formulas that had no licence stated,* a one-line noise function and a filter for pink noise: replaced by our own on 2027-01-01 (`the-naval-view.md`, "Sources and licences").
- *The bodies of the men on deck:* from MakeHuman, released as CC0, which asks for nothing.
- *The fonts:* IM Fell and the EMS pen hands under the SIL Open Font License, and the Hershey fonts under their own. Texts already in the build.
- *Period texts* under `docs/references/sources`: noted there as out of copyright in the United States. They are not in the build, and the game's words quote only a little of them.

**Clear, but wants a credit that is not there yet:**

- *The coast* (`data/coast`): EMODnet and Ifremer under CC BY 4.0; Shom and IGN under the French Licence Ouverte 2.0. Both ask that the source be named. `data/coast/ATTRIBUTION.md` has the words, and nothing in the game's pages shows them.
- *Pictures made with Unreal and MetaHuman.* Epic's licence, as last updated 2026-12-10 and kept locally, frees from royalties a product that has none of its code or content in it ("Linear Products", section 17a). If the game has credits, two notices must stand in them (9a). They are in `NOTICES.txt`, and must go on the credits page. The models, skins and hair may never be given away, and are not in the repository.

**Uncertain:**

- *Epic's online services* used for the faces' rigs and fine skin have terms of their own, which nobody here has read (`tools/scene/unreal/README.md`).
- *MetaHuman renders given to an image model.* The present licence does not forbid it, by the reading in that same file. Reports say that Epic [loosened its rule on AI](https://www.unrealengine.com/ue-devs-can-now-choose-to-train-ai-models-on-their-projects) in October 2026 for those who accept the new terms. The page would not open for me.
- *OpenAI's pictures.* [Its business terms](https://openai.com/policies/services-agreement/) give you what it makes, "to the extent permitted by applicable law". Whether anybody owns copyright in such a picture is unsettled, so others might be free to copy them.
- *Saying that they are made by AI.* European rules in force since August 2026 ask for a notice on lifelike AI pictures, [lighter for works plainly of fiction](https://artificialintelligenceact.eu/transparency-rules-article-50/). Whether they reach a free hobby game is not clear. A line in the credits costs nothing.

## 4. What the repository shows

**It is public now.** What anybody can see:

- *Keys:* none found. The whole history was searched for the shapes of the usual keys, and for files with the names of key files. The credentials folder was never committed. A search by shape cannot prove that there is none.
- *Your play:* the `journal/`, `saves/` and `games/` folders were never committed. Two journals were, as tests, with the lines typed and the time of each.
- *Names:* the author's name and an email address are on every commit. Two papers have paths from your machine, and some twenty files name the machines.
- *Your words:* some eighty papers quote what you said, with dates.
- *The story:* every mission, the ones not built, and what each choice leads to.
- *The pictures and all the code,* with no licence. People may look, and may not use it.

Making it private hides it from then on. It does not call back copies already taken. Rewriting the history to take out an address is possible, but every session's worktree would have to be made again, and it is not advised.

**The safe way to publish:** a separate place that holds only built files, filled by one script that copies a list of named things and fails on anything else. The script should also fail on a map of the source, on a path from your machine, and on anything shaped like a key. This paper is itself public once it lands, so it names nothing private.

## 5. What playtesting needs

- **The record.** The journal has every line typed, the seed, the events and the time, and `journal.ts replay` plays it again. A long game is about 230 KB, or 30 KB packed. In the trial build it is already kept in the browser.
- **How it comes back.** A button, "Give this game to its maker", saves one file and shows what is in it. Later the relay could take it into a store.
- **His agreement,** in words like these: "This file holds what you typed, what happened in your game, and when. It has no name in it but the one you gave your captain. It is used only to mend the game. Nothing is sent unless you send it."
- **Telling us from within.** A line that begins `note`, as in `note the master said this twice`, kept in the journal at that moment. It is not an order, so the parser is not touched.
- **Browsers.** Chrome, Edge, Firefox or Safari of the last year or so, on a computer with a keyboard. Not phones: nothing has been made for them.
- **The graphics card.** The newer view wants a real one, and nobody has measured it on an ordinary laptop. The page falls back to the older view by itself where it finds no card. The graphics bench (`/deck/?bench`) should be run on two or three friends' machines first.
- **The first five minutes, as they are now.** A menu of twenty-one levels, with the career drawn first. Then his birth, his name and four pages to read. Then a deck with the clock stopped, an empty line to type in, and a sea fight as the first thing he does. The hint that his officers will tell him what to do is one line among many.
  That line should be the first thing he is taught.
- **Ten friends before the world.** The simplest is an address that is not guessable and that search engines are told to leave alone. For a real door, Cloudflare's sign-in by email is [free to 50 people](https://www.cloudflare.com/plans/zero-trust-services/). Start with two or three, and sit beside one of them.

## 6. What is not ready for strangers

- **The story stops** after mission 2 with "There is no more of the career yet." That is honest, but it should say thank you, and ask for the record.
- **Which mission 2.** A new career has the old landing. The pilot's channel is only in a save made by a special command, and waits on your play.
- **UAT still open:** the captain's view and the chart are marked as waiting on you in `CLAUDE.md`, and so are several prototypes.
- **Seen in the trial and to be taken out:** the address line can start any level with any option; the opening of a trial names a file and `--no-save`; the help speaks of `npm start` and of the terminal.
- **Prototypes** are in no menu. They start only by name, so they are hidden once the address line is shut.
- **The god view** is simply not put on the site. `dev on`, typed as an order, prints the truth as well, and should be off.
- **Cheats** do no harm in a game for one.
- **Pictures not yet painted** leave a card with words, or nothing.

## The picture

The deck in Chromium with no game behind it but the one in the page: the older view, drawn without a graphics card.

![The deck, played with no server](sharing-the-game/no-server.webp)

## To run the trial again

On the branch `spike-game-in-the-browser`: `npm run deck:build`, `npm run scene:build`, `npx vite build --config tools/browser/vite.config.ts`, then serve `tools/browser/dist` from its root with any server of plain files. `/?old&args=out-and-back` opens a level in the older view, and `/golden.html` holds the golden check for a worker.
The fixed maths functions were built outside the repository from the `@stdlib` packages (15 KB packed), with `hypot` as a plain square root of squares.
