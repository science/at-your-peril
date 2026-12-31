# The public site

The game played by anybody who opens https://science.github.io/at-your-peril/ , with nothing to install and nobody's machine behind it. The user's word for it, 2026-12-30, is in `decisions.md`. The study it comes from is `sharing-the-game.md`.

## To publish it

```
gh workflow run site.yml
```

That starts `.github/workflows/site.yml` on GitHub: it takes `main` as it is there, builds the site and puts it up, in two or three minutes. `gh run watch` follows it. Nothing else publishes: a landing does not, since `main` moves all day and a player's game should not change under him by accident. Built files are never in git.

To see it first at home: `npm run site:build`, then `npx tsx test/site/serve.ts`, which serves it at http://127.0.0.1:5650/at-your-peril/ as GitHub would. To test it in a browser: `./scripts/test.sh site` (Chromium; `SITE_BROWSER=firefox` or `webkit`; `SITE_URL=<address>` for the one that is up). Staging does not run it.

## How it works

- **The program is the program.** `src/cli/main.ts`, the one that `npm start` runs, is run whole in a web worker, which is a second thread that a page may have. Nothing in the game knows of it. What it asks of Node (files, a server, the terminal) is given by small stand-ins in `tools/site/shims`.
- **The page round it** (`tools/site/play`, `src/shell.ts`) starts the worker and shows the game's own pages, the deck and the scenes, in a frame. Where one of them would call the server, `pages/page.js`, which the build puts first in each, passes the call to the worker instead.
- **Any address is reckoned from where the page is,** by `onSite` in `src/present/place.ts`, so the same pages work at the root of `npm start` and in a folder of a host.
- **The deck and scene pages say "terminal" at home and something else here:** `wordsFor` in `tools/deck/src/site.ts`.
- **What can be opened** is a fixed list (`LEVELS` in `src/asked.ts`): the menu, or `play/?level=out-and-back` and its like. The program is always started with `--players --offline --keep-day`. No key is in it, and it asks nothing of any other host.
- **`--players`** is the menu, the help and the words for somebody who has only the pages (`src/cli/players.ts`).

## What goes out

`tools/site/gather.ts` holds a list of the files that may be in the site, by name and pattern. The build fails, and writes nothing, if there is a file that is not on it, or if any file holds a machine's path, an email address (but that of a font's maker, in its licence) or anything shaped like a key. There are no source maps, journals, saves, papers or god view. To let something new out, add it to the list.

## What is kept

- **In the player's browser alone,** in an IndexedDB store named `at-your-peril:game`. Every page at science.github.io shares one origin, so all our names begin `at-your-peril:`, no store is ever cleared whole, and a page of another project there could read a save. Those are the same maker's. There is no service worker.
- **A day at sea** is kept as the orders given since the level began, with the saves as they were then (`src/cli/kept-day.ts`). On the next opening they are given again, which brings the same day back exactly, because the game plays the same from the same orders. His own lines on the chart, which are no order, are kept in the same file and come back with it (`KeptDay.legs`); another day or level begins with none. A station pointer half set, and how far the sheet was moved, are not kept. It takes some seconds after a long day, and the page says so. It comes back the same in whatever browser the save is carried to (T296). **When the site has been published anew since he left,** the day is taken up all the same: his orders are given again in the new game, and he is told that the game has been mended and that some things may have fallen out otherwise. The day knows which build it was played in (`KeptDay.build`). Only if the orders cannot be given again at all is he told that the day is lost, and that the career stands where it stood that morning.
- **One game is open at a time,** by a lock that the browser keeps. A second tab says so, and offers to take the game.
- **A new career** may be begun at the menu, and the one that stands is put by as another file among the saves (`CareerShelf`, `src/cli/saves.ts`), never deleted; the browser's store and the file of saves take it as they take any other. So `readdirSync` in `shims/fs.ts` lists a folder.
- **Saves** puts everything in a file and takes it back. **Give this game to its maker** puts the record of one game (the lines typed and what was made of them) in a file, once he has read what is in it. Nothing is sent by either. The record's first line names the build that wrote it (`build`, the commit; since 2026-12-31), and `journal.ts replay` says it: at that commit the record plays here as it played there, from any browser.

## A machine with no graphics card

There the computer's own processor draws. The deck opens in its older view and says why (`tools/deck/src/which-view.ts`). The inn's room at Plymouth, with the harbour alive in its window, took 31 s to open, 24 of them with the page answering nothing, and stood still for some seconds at each answer.

- **It is found out before the room is begun** (`tools/scene/src/able.ts`): by the name of what draws, and, since Safari and Firefox do not give the true one, by a small picture that is all reckoning, timed. A card takes one to some four milliseconds over it, a processor 14 to over 30; the line is at 9.
- **Then the talk is told in its paintings alone,** which are the whole of it but for the harbour seen through the landlord's glass. The page opens in a second or two. The title says so, with a link that draws the room all the same (`?whole`), and "In words" is there as before. Whoever takes up the glass is told what is to be seen with it.
- **The paintings are drawn smaller,** and at the last do not move, where even they are too much (`Easel`). That holds for the letter and the scenes too. On two cores, in a window of 1920 by 1080, they go at 12 pictures a second or better.
- **A card that is too weak for the harbour** has the glass put down for it after three seconds of stumbling, with a line saying so.

With a card nothing is seen to change. The room is no longer drawn unseen under two paintings that dissolve into one another.

To see it: Playwright's Chromium with no arguments draws by the processor. Its Firefox and WebKit use the card, where there is one.

## Looked at

2026-12-31, in Chromium, Firefox and WebKit: the way in, the menu, the deck, the orders on paper and the chart, at 1280 by 720, 1440 by 900 and 1920 by 1080; the career's first pages in all three at 1440 by 900; the letter and the inn in Chromium at the smallest size, WebKit at the middle one and Firefox at the largest. Mended: the menu's empty third column while there are no lessons, and its empty foot; the longitudes under the chart, which the order line covered in Firefox and Safari; the chart's bar, which ran under the clock in Safari; "Officers and crew" cut short; the order line's hint, too faint in Safari; a buoy's name written across the course.

## Credits

`pages/credits/index.html` has the attributions in words, and the build puts every notice in whole below them: those of the deck and the scenes (`public/NOTICES.txt` of each), the harbour's sources, the fonts' licence, and that of each package in the program, found as it is built. A new package's licence therefore comes in by itself. A new source of data or pictures does not, and must be written there.

## Tried, 2026-12-30, from the live address

- **`test/site/e2e.test.ts` in Chromium 160, Firefox 162 and WebKit 27.2** (Playwright's, and WebKit is Safari's engine and not Safari): all six tests pass in each. Nothing is written to the browser's console as an error, and nothing is asked of any other host.
- **As a stranger, in each:** the way in, a trial begun, the career's first pages, and the first mission sailed by what the officers advise. It then goes on past the letters to the castle in Jersey. On the same build at home, a career put in from a file went from the flagship to the end of the channel's night and the first morning of the week.
- **How long:** on a fast line the menu is there a second after Play. Through a line held to 5 megabits with a sixth of a second each way it is there in 6.6 seconds, with a bar and the words "Fetching the game" meanwhile. The first trial begins a second or two after it is chosen.
- **How much:** the way in is 0.6 MB, the game and the deck 3 MB more. Mission 2's scenes fetch their pictures as they come, about 20 MB in all. The whole site is 125 MB, and nobody fetches it whole.
- **With no graphics card** the deck opens in its older view and says so. The inn at Plymouth, which is drawn in depth, then moves too slowly to be borne, though it has "In words" at its head. The new view was seen to draw on the site. How fast it is on a player's own card was not tried here.

## Left

See the end of the handoff entry. The sums that differed between browsers are done (T296); `test/site/same-game.test.ts` plays two games in Chromium, Firefox and WebKit and compares every frame with Node's, as part of `./scripts/test.sh site`.
