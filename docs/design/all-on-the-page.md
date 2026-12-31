# All on the page: the game played from the deck, with no terminal

Status: **P1 and P2 built, 2026-12-27** (ticket T242; "As built", at the end), and the first part of P3; **the rest of P3, P4 and P5 built 2026-12-28**; **P6: all six prototypes checked and mended 2026-12-28** ("The check of each prototype"), how the cutter would be joined proposed there; **P7 built the same day: mission 2 is played in the browser from its opening to its last page ("As built (P7, the first half)"), and has been played once by a newcomer from its pages alone ("the second half"); what is left is the joining, by the user's word**; for the joining of the mini-games into mission 2 (the user, below). What follows under "What is wrong now" is as it was on 2026-12-26.

The user, playing the pilot's channel, 2026-12-26: "the orders are still coming in via terminal and not visible in the game anywhere (the orders tab doesn't show anything). I'll work from the terminal but when we starting integrating the components, the game will
need to be fully playable in the deck view. So work on a plan/ticket so that this gets fixed during integration of the mini-games into main and secret-mission".

**What it must come to:** `npm start`, one address opened in the browser, and mission 2 played from the inn to the last night without the terminal being looked at again. The terminal goes on playing all of it as well: the tests, the agents and the replays use it.

## What is wrong now

Seen on 2026-12-26 by opening `pilots-channel` and `landing` in a browser at their first moment, and by reading `src/cli/main.ts`, `src/cli/viz-server.ts` and `tools/deck/src/`.

**The orders:**

1. **The Orders tab is empty when a level begins.** It shows the orders that the captain has *given* and the answers to them (`shownIn`, `tools/deck/src/words.ts`). He has given none. The written orders are what a player looks for under that name.
2. **The written orders are on the page, and out of sight.** They are sent as ordinary lines, marked as the ship's, so they are under All and Ship. The words are some 1,250 pixels high in a panel of 220 that opens at its foot, so what is seen is the status line and the last sentence of the orders.
3. **The chart table says "No written orders."** until the clock has first run, in every level: the order book is begun at the first step (`keepOrderBook`), and a level begins stopped. After that it shows the aims and still not the orders' text.
4. **The aim of the moment is not on the slate.** `status` tells it, and the slate in the corner does not.
5. **The first mission has none at all.** In `first-command` the first lieutenant answers `orders` with "There are no written orders, sir." In the career the captain has read them in the pages before.

Until this is built: `orders`, typed in the page's own order line, prints them in full in the words panel, which may be dragged larger.

**The rest of the game:**

6. **The page exists only while a level does.** The menu, a new captain's birth and name, and the pages before the first command are in the terminal alone when the game has just been started. `/deck/` has nothing behind it then.
7. **After a level the menu and the career's questions go into the words panel,** under a picture of the ship just left. They can be answered there by number, and nothing shows that they can.
8. **The scenes are at another address.** `/scene/` (a book) and `/scene/week.html` (the chart of the bay) are printed for the player to open. No page sends him to the next.
9. **The letter to the admiral and the evening at the inn** have pages that the career does not open (`the-lightbox.md`, "What is not done").
10. **Long readings are poured into the words panel:** help, the letters, his papers, the evening's report, how a night ended.
11. **The cutter in the surf is a program by itself** at another port, and hands nothing back.
12. **Some lines go to the terminal alone:** the seed, a failure of Jev, why a page could not be served.

## Decided here (for the user to overrule)

1. **The orders are a paper.** At the start of a level that has written orders they are opened over the deck, to be read, with the clock stopped as it is now. Closing them leaves the captain on deck. A key and the Orders tab bring them back at any time, on deck or below.
2. **The Orders tab becomes the written orders:** the aim of the moment, how each part stands, then the text. The orders that he has given stay under Captain, which gains the officers' answers to them.
3. **The aim of the moment is a line on the slate.**
4. **One address, and the pages follow the game.** The game says where the player is (the menu, a scene, the chart of the bay, the deck, the boat) and whichever page is open goes there. Going by hand to an address still works.
5. **What is typed stays what is kept.** A button sends the line that would have been typed, as the alerts and the scenes do now. So the command log, the replay, the journal and the parser are not touched, and nothing can be done on the page that cannot be done by words.
6. **Nothing is told on the page that the terminal is not told,** and the other way about. Lines about the program itself (the seed, the port) go in a small "about this game" note on the page, out of the story.
7. **The terminal is not taken away.**

## The steps

Each is landed by itself, test first. P1 to P4 come before the first mini-game is joined, since each of those then has somewhere to stand. P1 depends on nothing here and may be done alone, whenever the user likes.

- **P1. The written orders on the page.** The chart's message, which goes to the deck page already, gains from whom the orders are, their text, and the aim of the moment. The order book is begun when a level is started and not at its first step. The paper, its key, the Orders tab, the slate's line. The
  first mission's orders held as a level's are (`LevelOrders`), in the words the career's pages use. *Proof:* a browser test that opens each level that has orders at its first moment, clock stopped, and reads their first and last sentence on the paper, and the aim in the tab and on the slate; a test that every level
  of a mission has written orders; the golden check, for the first mission's change.
  *Built 2026-12-26, in part* (the user's UAT): the Orders tab holds the aim of the moment, how the orders stand and the orders whole; the cabin has them under "Your aims", folded under a heading each (`LevelOrders.heads`); both from the first moment
  with the clock stopped, for the eleven levels with written orders and for the trials (`src/present/written-orders.ts`, `tools/deck/src/orders-panel.ts`). The rest of it on 2026-12-27: "As built".
- **P2. A sheet for long readings,** the same paper: help and its topics, letters, papers, reports, a level's ending. The words panel keeps what is said aboard. *Proof:* each opened in the browser, from an order typed on the page, and read to its end. *Built 2026-12-27.*
- **P3. The pages up from the start.** The server is started with the game and not with a level. The menu is drawn with its levels and what is done of each; the career's birth, name, background and pages, and every question with numbers, are drawn with buttons and a field where words are wanted. *Proof:* from a fresh
  start, a browser test makes a captain and comes to the deck of the first mission.
- **P4. One address.** The game keeps where the player is, and the pages go there: decision 4. A page loaded afresh in the middle of anything comes back to the same place. *Proof:* a browser test goes from a scene to the chart of the bay to the deck and back to the evening's report, following no printed address.
- **P5. The letter and the inn** opened by the career on their own pages, by the pattern of a book's (`scene-server.ts`). Left over from T213. *Proof:* the first mission's evening played through on the page.
- **P6. Each mini-game, as it is joined** (the list below, by the user's word on each). It is not joined until it passes this:
  1. Its orders, its aim and how it stands are on the page (P1).
  2. Every question in it can be answered by a button or in the order line, and what is open is under Alerts.
  3. What it teaches is told on the page at the time it is wanted. A player is not sent to `help` to go on.
  4. Its end, and what came of it, are read on the page (P2), and the page goes on to what follows (P4).
  5. Its acceptance test is played through the page.

  *The pilot's channel passes all five (2026-12-28, `test/deck/e2e-pilots.test.ts`). It is still not joined: that waits on the user's play.*
- **P7. The whole of mission 2 on the page.** *Proof:* a browser test from the inn to the end of the last night, which sends nothing to the program's own input and fails if a line was printed that no page was sent. Then a newcomer, an agent who is given the page and nothing else, and then the user.

**What may be joined,** each waiting on the user's play: the pilot's channel (T241) in the landing's place; the cutter in the surf (`the-cutter-game.md`), which must also be served by the game and hand back what the boat's errand hands back now; the patrol lugger; the lanterns on the cliff path; the pickup on a
roused coast; called on deck. For mission 3, the false lights (T240). All but the cutter are levels of the game already, so for them P6 is a check and some mending. The cutter is the large piece.

## Not known yet

- **How the ship is left for the boat and come back to.** The cutter is five minutes in Mr Lisle's place, by its own clock and its own page. Whether the ship's evening stands still meanwhile has to be settled when the user has said that the cutter joins.
- **How much of the menu the user wants.** The levels of working up are many. P3 draws what the terminal lists now.
- **Which view of the deck.** The checks above were made in the older one (`?view=old`), whose panels are the same page's. The new one is still by request.

## As built (P1 and P2, 2026-12-27)

**How it goes.** The session notes which of the lines it hands out are a thing to be read (`Session.readings`, `src/cli/session.ts`): nothing is guessed from the text. The lines themselves are printed and kept as they were, so the terminal, the journal, the replay and the god view are
untouched. The server sends the deck page the lines with the place of each reading among them (`papers`, `src/cli/viz-server.ts`). The page lays a reading on its sheet (`tools/deck/src/paper.ts`), set in paragraphs, lists and choices by `src/present/reading.ts`, and puts its title in the officers' words in its place.
Between levels there is no session, and `src/cli/between.ts` makes papers of the menu, the captain's papers, the career's pages and scenes, the evening's report and the mornings of the week.

**What was chosen, where the plan left it open:**

- **A paper opens of itself only for what was typed on the page, or for what nobody asked for** (a level's ending, the day's letters, the questions between levels). What is asked for at the terminal is left on the page as a title to click, because whoever typed it is reading it there.
- **The key is Alt+R** (for "read"), on deck and below. It was free, and it works with an order half typed.
- **The orders laid there at a level's start are put away when the clock first runs.** Any other paper stays until it is closed.
- **A paper may have a painting at its head** (2026-12-30, `night-pictures.md`): `shows` in `Reading` names one of the scenes' stills, and the page draws it above the words from `/scene/stills/`. One that is not made yet is not drawn and leaves no hole, so it may be named before it is painted. A page of the career names its own (`Beat.shows`, `pictureNow` in `career-flow.ts`); the three pages at the end of mission 2 do.
- **The paper never stops the clock.** Help and letters stopped nothing before. With the clock running the foot of the paper says so, with a button that sends `pause`.
- **An order typed with a paper lying there puts it away,** except a question between levels, which waits for its answer.
- **A reading of four lines or fewer is said in the words as well,** so that a short ending is not hidden behind a title.
- **The pilot's channel keeps its own two papers over the chart** (`#brief`); Alt+R opens those there.
- **The first command's aim** is worked out in `src/orders/convoy-aims.ts` from what the status and the first lieutenant tell already: beat the escorts, then the other of them, then take more or make for port. It reminds the captain of nothing. `status` prints it, which is the one change in the game (the golden check:
  `first-command` and `first-command-calm`, by their "Aim:" lines, and no other scenario).
- **Sir Edmund's orders are held once** (`src/exercise/carrow-orders.ts`), for the career's page and for the level. In the level they are addressed to the sloop's commander, because the day played by itself does not know his name.

**P3, the first part: the pages are up with the game.** The server is started before any level (`startVizServer(null, ...)`, `servePages` in `src/cli/main.ts`) and is told when a level is left (`use(null)`). The page is then told that the captain is ashore (`hello.ashore`): it puts away the ship and her instruments, and shows
the paper, what has been said, and the line he answers in. A page opened or loaded again there finds the last paper lying open. So from a fresh start the menu, the captain's birth, name, pages and the deck of the first mission are played on the page. The separate server for the scenes, used before the first level, is gone: the one
server has them. The god view's page waits for a level, with nothing to show.

**The rest of P3, 2026-12-28.** The menu is drawn: the career first, the sea trials beside free sailing and working up, each level with what it is, and a trial that is done with its tick, its grade and its time (`menuSections`, `src/cli/levels.ts`, from which the terminal's lines are made too; `Sheet.menu`, `tools/deck/src/paper.ts`). It lies
beside what has been said, and the whole of it is seen at 1280 by 720 until many trials are done. His name is written in a field on the paper, where the cursor already is (`Reading.field`); with nothing written, the name that stands there is taken. A paper no longer tells its own title twice.

**Proof:** `test/deck/e2e-paper.test.ts` (the browser, 1280 by 720), `test/cli/readings.test.ts`, `between.test.ts`, `test/present/reading.test.ts` (no word lost from any help topic, letter or page), `test/exercise/carrow-orders.test.ts` (every mission's level has written orders and an aim), `test/deck/paper.test.ts`; for P3, `test/cli/ashore.test.ts`, and the last group of `e2e-paper.test.ts`.

## As built (P4, 2026-12-28)

**How it goes.** The game works out the page he should be at from where he is (`placeNow`, `src/cli/main.ts`): a scene that is open, the chart of the bay on a morning of the week, and otherwise the deck. Nothing of it is kept, so it cannot be out of step. The deck page is told over its own line (`go`, `VizServer.place`), as it changes and
when it is opened; the pages of the scenes ask, at `/scene/where`, when they are done with (`tools/deck/src/follow.ts`, used by all three). So the deck's address is the only one he opens. Loaded afresh, a page comes back to where he is: a scene to the last thing said, the chart with the same place open, the deck with the same paper.

**What was chosen, where the plan left it open:**

- **What is told on no other page is read before he goes on.** The week's report, the letter for a mission skipped, what the officers saw the night before: these were lines above the next scene or level, and a page that went on at once would have hidden them. The career says how many of its lines are such (`FlowResult.read`), and the deck lays them before him with one
  button, "Go on" or "Go on deck". Closing the paper goes on too. An evening that the chart tells of itself is not told twice.
- **"In words"**, a small link in the corner of a scene and of the chart, gives the same thing in words on the deck's page (`/deck/?words`), with a button back to the paintings. It lasts until she is next at sea. Without it, going by hand to `/deck/` in the middle of a scene goes to the scene.
- **The view asked for is kept** (`?view=old`, `?quality=low`) for the browser's tab, while he is on the other pages.
- **The browser's Back does not go back into a scene that is over:** the pages take each other's place in its history.
- **The god view does not follow.** It is for looking at the truth, and waits as it did.
- **The terminal prints the addresses of the scenes as before.** They are no longer among the words on the page.

**Proof:** `test/deck/e2e-place.test.ts` (the browser: the council before the landing, the chart, the raid on Erquy begun and left, the evening's report on the next morning's chart, each page loaded afresh on the way; then in words and back; then the week's report before the night of the pickup); `test/cli/place.test.ts`; `test/present/place.test.ts`.

## As built (P5, 2026-12-28)

**The letter and the inn are opened by the career on their own pages.** After the first command the page goes from the deck to the cabin (`/scene/letter.html?career`), where the letter is written, sealed and answered; then to the Fountain (`/scene/index.html?talk&career`); and then back to the deck for the summons. They are the pages that were
made to be tried by themselves with `npm run scene`, which still serves them.

**How it goes.** The career holds both scenes, as it did in the terminal, and keeps them after every line. `src/cli/rooms.ts` makes of either what its page draws, with a mark of just where it stands. The page sends a line with that mark, and it is taken as if it had been typed (`/scene/evening/say`, `scene-server.ts`). A page that has fallen behind,
because something was typed at the terminal, is told so, says nothing, and opens afresh where the game is. The last words of the letter, and what came of the talk, are told on their own page before it goes on.

**What was chosen, where the plan left it open:**

- **"In words"** stands in the corner of both, as in the other scenes.
- **How the day ended is read before the letter,** when he ends the day by quitting it: it was told only as he left, and the page would have gone below at once.
- **The room when Mr Ashby has gone** is one of the two that were painted dark (changed by T259, below): the talk on the day she is home ends in three ways that the page had no painting for (he goes coolly, he goes with good will, he slips away), and it would have stopped there (`roomLeft`, `tools/scene/src/stills.ts`).
- **What a scene's own page has told is not told again on the deck** (`FlowResult.told`): the summons is laid before him by itself, and the end of the talk is a paper of its own under it. This goes for every scene in paintings.
- **`npm start career` prints the page's address.** It did not, as nothing but the menu or a level did; nor did `npm start the-week`.
- **Offline, or with no key for Jev,** the inn has no field for his own words. The letter has none either; its wordings may be changed on the paper all the same.

**Settled by the user, 2026-12-28 (T259): the words were moved to the afternoon, and the paintings stay.** What had been found: at the inn the words and the paintings did not agree. The words were of the night of 21 October, with nothing to be seen from the window but the ships' lamps. The paintings were made for the talk of the winter after, and show an afternoon, with the sun over the harbour; only the last two (`inn-step-dusk`, `inn-hurt-dusk`) are dark.
Now it is about four o'clock at the Fountain, and when he has gone the room is one of those painted by day (`roomLeft`).

**Proof:** `test/deck/e2e-evening.test.ts` (the browser, from `npm start career` on the evening after a clean day, to the summons, each page loaded afresh or left for the words on the way); `test/cli/room-page.test.ts`; `test/cli/make-for-port.test.ts` (the ending that is told as he quits). The inn's room takes half a minute to come up where there is no graphics card, so its test takes
minutes.

## The check of each prototype (P6)

Each is played through by a browser test that types in the page's order line and presses the buttons under Alerts, and by reading its pictures as a player would who has only the page (`test/deck/e2e-play.ts` is the hand they share). Passing it joins nothing to the career: that is the user's word, prototype by prototype.

**Mended for all of them, 2026-12-28:**

- **What an officer lays before the captain has buttons** (`src/cli/laid.ts`; `alerts.md`). Most of what these levels turn on is told so, with the orders in brackets, and it was no question by the officers' rules: Alerts had "resume; belay" and nothing else.
- **A night that is over says how to leave it.** With the work not done, "next" asked whether to run on for four hours, and the aim said that it was day when it was nine in the evening.
- **What came of it is on the last page,** where the level knows: in the cliff's levels, the letter that says who was there, whichever way the night was left.

**Lanterns on the cliff path: passes** (`test/deck/e2e-cliff.test.ts`, seed 3). What was wrong on the page and in no words: every lantern was named by itself, "A light, 2778 miles" (how far a lantern carries, in metres, read as his distance in miles); the land as it is drawn hid most of them; a click on a light's marker did nothing.
Now those together have one name, the glass shows them apart to be counted, and when they are gone from sight the place is marked, with how they went, by what the watch has said and no more.

**The patrol lugger: passes** (`test/deck/e2e-patrol.test.ts`, seed 13, from the middle berth). What was wrong on the page: her two lights were "a light" for the whole night, though the watch had said whose they were; her challenge, her alarm and our boat's lantern were told and not seen.
Now she is named as soon as the watch say who she is, and her two lights are drawn one over the other, as the fleet's are. A signal is seen when it is told: a light once, twice and once again; the gun, the blue light and the two rockets; a lantern low on the water. "Shall we bear out of her road?" gives the course.
The aim was wrong twice: "send the passengers" when they had just gone, and "keep the ship unseen" with the lugger hove to and waiting for an answer.

**Called on deck: passes** (`test/deck/e2e-called.test.ts`, seed 2, drawn off, turned upon and fought). What was wrong on the page: with three enemies the button "fire as they bear" was answered "At which vessel, sir? Name her", so that a captain who pressed what he was offered fought the whole action with his guns silent; the button now names the ship that bears.
Two of the officers' plans were in no words the game would take ("hold on", "make all sail and steer off"). Yes to the master's turn away from a rake lost the order to stand out to sea; he now stands out again after it. The aim went on saying that they were running for their guns when the day was over.
A sloop bilged on the rocks had no ending: the well rose to 89 feet and "next" ran on. The well now rises no higher than the sea outside, and twenty minutes after she is stove in the day is over, with a page that says so. The words of that page are for the user to see.
Found and not mended, for the user: in shoal water with the enemy on both sides the pilot and the master do not hear one another. "Heave her to", "fill and stand off" and "alter course seven points" came in turn, each from the officer whose matter it was and each undoing the last, for as long as the captain said yes.

**The pickup on a roused coast: passes** (`test/deck/e2e-pickup.test.ts`, seed 1, at the ordinary alarm). What was wrong on the page: the flashes from the beach, which are all he hears of his boat for an hour, were told and not seen; they are now drawn over the beach and named.
Two rounds on the path had the same name, and which of them was still to come could not be seen. A lantern going away from the beach is now named so. With "next" running on an hour in a moment, a signal's name stood by it long after; it goes when the signal is four minutes past.

**The false lights: passes** (`test/deck/e2e-false-lights.test.ts`, seed 88: six of the ten led off, with one signal and one cask). The signals, the slate and "in line with him" were on the page already. What was wrong: when some would take a light of ours for his, the order was printed as "make their signal to ...", which is no order;
there is now a button for each signal on the slate that would lead a ship astray. "We can fight her, or run" had no buttons, and has two. The night had no end: after the moon rose "next" asked whether to run on for four hours. How they lie is now the night's last page, with the way out at its foot, and so it is if she is taken.
He can no longer sail on after the moon is up. Nothing happened there, but it was allowed before: the user may want it back.

**The cutter in the surf: passes** (`test/deck/e2e-cutter.test.ts`, the low swell, night 3: a whole night from the title to the reckoning, half by the keys and half by the mouse, each order given on what the page has just said). It is still a page by itself, `npm run cutter`; neither its rules nor its difficulty were touched. What was wrong on the page:
with his people landed and the patrol on his way back he was told to shove off, and not by which key. The orders at the foot of the screen looked like buttons and were none. That she must be brought off again, and that he may give it up by pulling out to sea, were nowhere told, nor what a kedge is, nor why he should hail. What Brand had said of the lantern was gone
in nine seconds. The pause had nothing on it, and there was no way out in the middle of a night.
Now every order is a button as well as a key, those to be held too. How things stand is at the left of the picture: who is ashore, where the lantern is, whether he has been seen. A pause lays before him what he is at, the keys, what was said last, and the ways out, and a page left for another window stays paused till he says go on. The plan at the end has
its colours explained. One thing was wrong in the account: ten minutes on the beach with all four landed were told as "I did not like the look of the surf, and brought them back".

**How the cutter would be joined to the one address: a proposal, for the user** (nothing of it is built).

1. **The game serves her page at `/boat/`,** as it does the scenes', and `placeNow` (`src/cli/main.ts`) sends him there when he has said that he will take her in himself. `src/present/place.ts` gains the address, and the page ends with `goOn()` where it now offers another night.
2. **The page is told the night, and does not choose it:** the height of the surf, the seed, the tide's set, and who is in her. The choice of three seas stays on the page when it is opened by itself.
3. **The page sends back what he pressed, and not what came of it.** The rules are pure, and a run plays the same again from its seed and its log (`cutter.log`). So the log is sent as one line, the game plays it over and reckons what came of it, and it is kept in the command log like any order: decision 5 holds, and a replay needs no page.
4. **The ship's clock stands still meanwhile,** and is then moved on by as long as the errand took, with nobody giving orders aboard. *This is the one that needs the user:* the other way is that the ship's evening goes on with Mr Ashby in charge of her, which is truer and is a much larger piece.
5. **At the terminal, or if he leaves the page,** Mr Lisle takes her in and today's dice stand.

**Also mended, for every level:** the aim on the slate is by how things stand at the moment the clock stops. It was the aim of the step before.

## As built (P7, the first half, 2026-12-28)

**Mission 2 is played on the pages alone, in the browser, from the summons to the last page the career has.** `test/deck/page-only.ts` plays it: it starts the game, opens the one address, presses what is there to be pressed and types only in the page's order line. At sea it is a captain who knows nothing: he answers what is asked with the first
button under Alerts, asks "what do I do now?", does it, and waits. It fails when there is nothing to press for two minutes, when a choice in a scene stands out of sight, and, by `unsent()`, when a line was printed that no page was sent or showed. The few lines that belong to the terminal alone (addresses, how a number is typed) are listed at its head.

It is in four parts, each from a career of its own, so that they run side by side: `./scripts/test.sh deck mission2` (`DECK_WORKERS=2` for two at a time), or one of them by `mission2-opening`, `-landing`, `-week` and `-pickup`; about seven minutes for all four. The talk at the inn at Plymouth comes before the mission and has its own test (`e2e-evening.test.ts`).

**Found, and mended:**

- **The page stood still at the end of Mont Orgueil.** Another scene follows it at once, and the page took the next scene's place for its own.
- **On a small window the last choices of a long scene were below its edge,** with no way to scroll to them (the officers at breakfast, 1280 by 720). What is told now scrolls, and the choices stay.
- **The raid on Erquy could not be made by doing as the first lieutenant said.** He said to heave to where she already lay hove to, four miles off. He now takes her in, order by order: French colours by day, the cove, heave to, the cutter, the party. The raid's council is under Alerts with its answers.
- **The boat put the raiding party ashore on the rocks.** At low water, with no straight way in to the strand, the cutter pulled over the rocks off the cape, took the ground there three miles short, and the game had the party landed at the strand; the boat was not there when they came down, and in seven careers of eight on that day some or all of them were left there. She goes round the
  ground now by the master's search, as she always has coming back, lays off for the tide by the way she has, and gets off any ground she touches that is not the beach (`wayIn`, `src/orders/landing.ts`). Coming back, from water too thin to find a way from, she pulls to deeper water and looks again (`offGround`, `boat-officer.ts`): she had gone on and off the sand all night. And the first lieutenant calls the captain back when the ship leaves her boat behind: told to stand off a shoal, she had run fifteen miles to sea.
- **Coming back to a ship with the rocks between, she was lost on them, or never came.** Measured with the ship held still at four berths, five hours of the tide and two starts, west wind force 3: before P7 none of 40 was back in three hours; now 38 are, none is wrecked, and two are still out. She keeps twenty metres clear on either side of her way,
  takes a way with half a metre under her where there is none with a fathom, and pulls where a tack has not that room (`wayRound`, `oarsHome`). The raid played as the first lieutenant says, with the Jersey pilot aboard, brings the party off in eight careers of eight; the same without this last mend, three.
- **The cutter swayed out and the ship under way** (filled to clear a shoal): nobody said that she could not be lowered, and the ship sailed out of the bay with her at the yards. The first lieutenant now asks to heave to, or to stand in again (`waitsFor`, `raid-aims.ts`).
- **The officers at breakfast** put all the men lost in the week down to the last place she had been (`deadMatter`, `council-words.ts`).
- **The first morning of the week** said six days to the pickup when there were seven.

**Not mended, and for the user:** the castle, the passengers and the councils are still cards with words, to be painted. (The paper at the end of a night also said "Quit to leave it." beside its button; mended in the second half.)

## As built (P7, the second half, 2026-12-28)

**An agent played mission 2 as a newcomer, from the summons to the last page, deciding each step from what the page showed,** with three follies on the way. Nothing stopped the play and the terminal was never needed. What was played, mended and left, and the questions for the user: `docs/review/mission-2-newcomer.md`. What it changed in the page's rules:

- **A question of the career's lies there until it is answered.** It has no cross and no "Close", and comes back from under whatever was opened over it (`waits`, `tools/deck/src/paper.ts`).
- **A paper opened again from the words, when the game has gone on from it, can only be read** (`asRead`). Its buttons sent their numbers to whatever was being asked by then.
- **What came of the last choice stands above the next heading** (`laidOut`).
- **What only the terminal's player can do is not said on the page:** how a number is typed, "Quit to leave it.", where the save lies, the guide's file names. The terminal prints them as before; the page takes them out (`withoutTyped`, `withoutPrompt`, `ofTheProgram`).
- **An alert whose lines are numbered shows each as its button,** and the slate has its first line alone (`alertParts`, `tools/deck/src/words.ts`).
