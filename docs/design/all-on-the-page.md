# All on the page: the game played from the deck, with no terminal

Status: **planned, 2026-12-26** (ticket T242). To be built with the joining of the mini-games into mission 2, not before (the user, below). Nothing here is built.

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
  with the clock stopped, for the eleven levels with written orders and for the trials (`src/present/written-orders.ts`, `tools/deck/src/orders-panel.ts`). **Left of P1:** the paper with its key, the slate's line, and the first mission's orders.
- **P2. A sheet for long readings,** the same paper: help and its topics, letters, papers, reports, a level's ending. The words panel keeps what is said aboard. *Proof:* each opened in the browser, from an order typed on the page, and read to its end.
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
- **P7. The whole of mission 2 on the page.** *Proof:* a browser test from the inn to the end of the last night, which sends nothing to the program's own input and fails if a line was printed that no page was sent. Then a newcomer, an agent who is given the page and nothing else, and then the user.

**What may be joined,** each waiting on the user's play: the pilot's channel (T241) in the landing's place; the cutter in the surf (`the-cutter-game.md`), which must also be served by the game and hand back what the boat's errand hands back now; the patrol lugger; the lanterns on the cliff path; the pickup on a
roused coast; called on deck. For mission 3, the false lights (T240). All but the cutter are levels of the game already, so for them P6 is a check and some mending. The cutter is the large piece.

## Not known yet

- **How the ship is left for the boat and come back to.** The cutter is five minutes in Mr Lisle's place, by its own clock and its own page. Whether the ship's evening stands still meanwhile has to be settled when the user has said that the cutter joins.
- **How much of the menu the user wants.** The levels of working up are many. P3 draws what the terminal lists now.
- **Which view of the deck.** The checks above were made in the older one (`?view=old`), whose panels are the same page's. The new one is still by request.
