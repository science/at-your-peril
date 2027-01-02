# Learning the ropes: how a new player comes into the game

Status: **being built, the night of 2026-12-30** (the user's charge, below, is in `decisions.md`). What is built and what is not is at the end, "As built".

The user: "Also as of right now there's no on-boarding and player training process [...] Try to figure out how to bring someone up to speed. And also, let them skip forward easily from one thing to another, to learn, master and move on, rather than being
stuck with slogging through things you already understand. It's only at first-command where the "realism pain" kicks in and you have to know what you are doing more, or the game gets hard or unplayable."

## Who comes

1. **He knows nothing of ships.** He does not know that a ship cannot sail straight at the wind, nor that he may write "speed up" and be understood. He will give it two minutes. What loses him is a page of text, a word he does not know with no way round it, and a silence after he has typed something.
2. **He has read the novels.** He knows that one tacks and beats to quarters, and wants to say so within the first minute. What loses him is to be taught "left".
3. **He has sailed.** He knows the wind and not the ship: that she lies six points off, that a tack takes minutes and can fail, and that he does not steer. What loses him is a lesson on what close-hauled means.
4. **He plays simulations.** He looks for the keys, the speed of time, the chart and its tools. What loses him is not being told where they are.

One path serves the first, and the other three are served by leaving it: every lesson may be passed over, and all of them say on the menu what they are about.

## What has to be known before the first command

In the order in which each thing is wanted. The order is a suggestion, and nothing is locked.

1. **Your officers understand plain English, and will tell you what to do.** All else follows from it.
2. **Time**: it stands until you speak; you make it run fast, and it stops when you are wanted.
3. **To go to a thing you can see.**
4. **Sail**: more of it is faster, too much of it breaks things.
5. **The wind**: where it is, that she cannot go straight at it, and the zigzag that gets her there.
6. **To stop her**, and to stop her beside something.
7. **To find out what a thing is**: the glass, and your officers' eyes.
8. **The chart**: below; a place marked on it, and an order that names it.
9. **To come alongside a vessel and take her.**
10. **The guns**: quarters, run out, fire.
11. **A fight**, with blank powder. The sham fight is that already, and no lesson is made for it.

## The lessons

Each is a small piece of sea, two to eight minutes long by the player's own clock, with one new thing in it, a thing to do, a plain end and a reason. They are all in HMS *Pelican*, the brig-sloop of the first command, so that what he learns of her is of use there, and her people are the people he will have.

- **1. A word to your officers** (`talk`). She lies stopped off Plymouth with a good breeze going by. Ask what to do; get her moving; and say yes when the master offers more sail.
- **2. A mile to the buoy** (`buoy`). The dockyard has laid a buoy and wants to know whether it has dragged. Go to it, and make the time go by. The clock is the new thing.
- **3. More sail, and less** (`sail`). A dockyard hoy, a barge with a mast in her, is going by you with a load of beer. Set sail and leave her; then it comes on to blow, and the sail must come in before a spar goes.
- **4. Up the wind** (`tack`). The boat with your letters lies a mile off, exactly where the wind comes from.
- **5. Stop her there** (`stop`). Take the way off her, make her go on, and then stop her within call of the mark boat.
- **6. A strange sail** (`sail-ho`). Somebody is coming up over the horizon. Find out who before she finds you out.
- **7. The chart table** (`chart`). Go below, mark a place where there is nothing to see, come up and send her there.
- **8. Alongside** (`alongside`). The hoy again, and this time she is to be caught and boarded.
- **9. The guns** (`guns`). Quarters, a side run out, and a cask to fire at.

Then the trials, which are there already, from *Out and back* to the *Sham fight*; the book lies in them too.

**One new thing in each,** and it is said in the lesson's one line on the menu. What the player has done is marked with a tick there. There is no grade, no time and no count.

**"I know this"** is in the book in every lesson. It marks the lesson and goes on to the next. From the menu any may be begun; in a lesson, "Another lesson" goes back there.

**What a lesson is, in the code.** A world, a few *aims*, a *book* and an ending. An aim is a thing seen to be done in the state of the world, or in what he has typed, however he came to do it. So a player who does it all in one line has done it all.

## The advisor

**It is a book.** On the page a small printed book lies open at the left, under the slate: "By the book". It is not one of the officers, for this reason: the officers know only what they see, warn once and obey, and are to be trusted for that and no more. An officer who knew the truth in the lessons and lost it in the career would be a liar in one or the other. A
book cannot be hurt when it is shut, has no opinion of you, and is plainly not there when you go to sea with your commission. And "by the book" is what the user asked for.

Its voice: a manual of the time, addressed to a young officer, dry, short, sure of itself. It gives the landsman's word with the sea's beside it. It says *you*. It does not joke at his cost.

**Shut,** it is a tab with what is to be done ("Get her moving"), and not how. **Open,** it says:

- *what went amiss*, if something has, and what would have served;
- *what is best done now*, and why, in a sentence;
- *the words for it*, in a box: a press puts them in the order line, and he presses Enter himself. (He learns the line by seeing it there. A button that gave the order would teach him to press a button.);
- *more*, when he asks again: the reason behind it, and the page of the help.

**It fades.** It lies open in the first lesson. After that it is a tab, and stays as he last left it within a lesson.

**It works from the state of the world, by rules, and not from a script.** Each time it is read the lesson's rule looks at the ship, the wind, the thing she is to come to, the orders in hand and the officers' questions, and says what the master would do. If the player has gone the wrong way for ten minutes it says how to come back from there. Behind all the lessons stands a
common part: an officer's open question is answered first; an order that is being carried out is waited for; sails left spilled are filled.

**In the trials** it says what the master would do in his own run of them, which the officers' advice there already holds (`src/present/trial-advice.ts`, whose steps are par's), with the words for it.

**It is never there in the career,** nor in anything else that is not a lesson or a trial. The user's rule stands there: officers never give away the clever way, warn once and obey.

**It must never be wrong.** A test sails every lesson by the book's words alone to its end, from its beginning and from spoilt positions (gone the wrong way, all sail off her, hove to, on the other tack, past the mark, an officer's question left standing), over several seeds; and the same for the trials from their beginning.

**The officers still answer.** "What do I do now?" is asked of them in the first minute, so in a lesson they answer it too, with the same next step in their own words.

## The first five minutes

From the site's "Play" to the menu: three ways on, side by side. The first lesson stands out. One press, and he is on the quarterdeck with the clock stopped, the book open beside him and the order line waiting. The book's first words are that he may ask. No birth, no name, no commission: those belong to "Take command", which is there from the first screen.

## The edition for players

`npm start -- --players`, and what the site runs. The menu above in place of the levels. Nothing is offered that is a prototype or for testing. `dev on`, `record` and the god view are off. The help is the same help with the terminal's sentences left out of it (`players-help.ts`), so that it is written once. A new career has the pilot's channel in its second mission. Where the story
stops it says so, and thanks him.

## Decided here (for the user to overrule)

1. **The lessons are in the *Pelican*,** though the trials are in the frigate *Apollo*.
2. **A lesson is ended by a paper,** short, with the next lesson on it; and he may stay and sail on.
3. **The book's words are put into the order line and not sent.**
4. **"I know this" marks a lesson like the doing of it.** Only the player is deceived by it, and he knows.
5. **The working-up board is not on the players' menu:** the same trials are, one by one.
6. **Nothing is asked before the first lesson,** not even which kind of player he is.

## The tenth lesson: boarding (T315, built 2027-01-01)

The user: "We do need to make sure that boarding is something a captain knows they can do: so roadmap item to have a boarding training mission that uses the new boarding mechanics". In level 3 the clever way is guns first, and then to board when Mr Ashby says that she is ready. `npm start learn-boarding`; `src/learn/boarding.ts`.

**The situation, and why.** A real enemy and no exercise. When she is ready to be boarded is judged by the people she has lost and by their nerve. With nobody hurt no crew breaks and no captain strikes, so a sham fight with our own people would teach a thing that is not so. She is the *Fauvette*, an invented privateer of Saint-Malo, a brig of the class of level 3's corvette with as many men, 130. What is learned of her is true there.

**Only the opening is kind.** Nothing in the fight is altered. When he comes on deck it has gone on for half an hour:

- She has 27 men down, both topmasts and her wheel gone, and lies half a cable off on our starboard beam. She hardly moves, so the master can lay her aboard in five minutes and not in twenty.
- We have six down. Seven of our nine guns on that side have torn their bolts out with their own firing. This is the reason to board: two guns would take all day. It happened to HMS *Epervier*, a sloop like ours, in 1814 (`docs/references/morale-in-action.md`).
- Her captain has tried twice to board us and will not again, so that the lesson is his to board and not to be boarded. Her people stand by him well. Mr Ashby counts right.

**What he learns, in order:** to ask whether she can be boarded, and be told not yet; to wait until Mr Ashby says so; to have her laid aboard, grape loaded and the boarders told off; that the ships are then held; to clear her rail, send the men over, keep the ships fast and back them up. What it cost is told once, on the last page.

**Measured** (2027-01-01, twenty seeds, with the gunnery of that day). By the book's words alone she is taken at every one. It takes 8 to 21 minutes of the ship's time and 2 to 7 of the player's, without his reading. Twelve killed and hurt in all, on average, the first six among them; 28 at the worst. In 13 of the 20 our people cross. In 5 she strikes to the grape while she is held, and in 2 to the guns before anybody has touched her: the last page says so then, and offers it again. Her captain holds out as long as any captain in the game does, and this was not bent.

A captain who runs in at once, sends his people as soon as they are told off and uses no grape loses 43 on average, and loses the ship at 6 of the 20.

**Left out:** repelling boarders, soldiers, muskets in the tops, rallying a beaten party, and going himself. The help has them (`help boarders`).

## As built (2026-12-30)

**Nine lessons,** in this order: `talk`, `buoy`, `sail`, `tack`, `stop`, `chart`, `strange` (the strange sail), `guns`, `alongside` (and since 2027-01-01 a tenth, `boarding`, above). `alongside` was added on 2026-12-31, after a stranger's visit: *Board the hoy* is the same thing as a trial, but it is half an hour long and comes to a person who has not been told that the thing exists. In the lesson the people are at quarters already, there is no line to cross, and it takes about a minute and a half at twenty times.

What came out differently, and what was found:

- **The clock stops when the book newly wants something of him.** A slow reader at twenty times the pace of a watch had sailed past the cask while he read about it. In a lesson, from ×5 upward, the clock now stops at each new thing to be done, and says so. An officer's question that cannot wait stops it anyway; one that can stops it here too, once for each (T315: it lapsed in a second or two, and the book's "yes" with it).
- **A lesson is not ended on the instant.** A few seconds pass after the last aim, so that he sees what he did before he is told that he did it.
- **The book in the sham fight asks the coded captain,** who is put in command of a copy of the game for one look. The first rule, written by hand, lost the fight. His words won ten fights of ten.
- **A course ordered while she lay stopped with her sails spilled** left them spilled, and she did not move. That was a fault in the game and not in the lesson, and is mended for everybody (`filledFor` in `src/orders/orders.ts`).
- **The strange sail is a friend.** A lesson in which she was not would be a fight, and he has not come to the guns yet.
- **What people who know the thing would say** and the game could not read was found by trying a hundred lines of it: a yachtsman's, a novel-reader's and a gamer's. The lexicon reads them now. A point of sail ("a beam reach") is answered with a question, since the officer of the watch steers by the compass.

**Played from the page, as four people** (2026-12-30, in Chromium with software drawing, which is slower than any player's machine). The times are from the opening of the page or the press on the menu:

- *One who knows nothing of ships,* pressing the book's words and nothing else: from the menu to the first lesson's deck about 16 seconds; then *A word to your officers* 140 s, *A mile to the buoy* 100, *More sail, and less* 166, *Up the wind* 159, *Stop her there* 178, *The great guns* 240. He stumbled once: he read about the cask while it went by. The clock stops for him now.
- *One who has read the novels,* in the new view, in his own words: "lay her close hauled on the starboard tack" and "steer for the waypoint" were not read, and are now. His play was stopped before its end, when his browser was found to be taking six of the machine's cores.
- *One who has sailed:* the strange sail found and answered in about six minutes. "Where away?", "can you make her out" and "set a course to intercept her" were not read, and are now. And "chase her" was answered with the lugger's name, which nobody aboard could have known. That was a fault in every level, the career's too, and is mended (`called` in `src/orders/compile.ts`).
- *One who plays simulations:* *Out and back* by the book in under four minutes; then his commission, from the menu to the deck of the first command in half a minute of pressing through its questions and four pages.

These are plays by the agent that built it, who knew what to look for. **Played since by an agent as a stranger,** from the pages alone (2026-12-31, `docs/review/lessons-stranger.md`): stuck for good in the strange sail, which is mended, and with three proposals for the user.

**Left:** "hail her" of a stranger, and "look at the buoy" typed and not pressed, are not read. The book in *Out and back* gives the whole of it to the master in three words ("sail the course"), which gets the player round and teaches him little.
