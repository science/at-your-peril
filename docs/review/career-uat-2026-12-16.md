# The career: an agent's UAT, 2026-12-16 (T78)

An agent played three careers from the command line with the career harness built for T78
(`npx tsx src/cli/play.ts career new|say|move|look|papers|inspect <name>`, `src/cli/play-career.ts`): one for
each birth, each with different choices in the first command and in the scenes, offline and under the default
damage. The faults below each name the game that shows them and the game time to look at.

## How to replay what is described here

Each day at sea is a command log, kept in `docs/review/uat-games/`. Watch one again with
`npm start -- --replay docs/review/uat-games/career-parson-1.jsonl --viz`, or print what was said with
`npx tsx src/cli/play.ts look <copy of the file>`. The three careers' saves, as they stood at the end, are
beside them (`career-<birth>.career.json`): copy one into `saves/` and read its hidden numbers with
`npx tsx src/cli/career.ts show --save <name>`.

- `career-parson-1.jsonl`: career 1's day (seed 3).
- `career-peer-1.jsonl` and `career-peer-2.jsonl`: career 2's two attempts (seed 5 both times).
- `career-merchant-1.jsonl`, `-2` and `-3`: career 3's three days (seed 7): the empty day, the day fired under
  false colours, and the reload quit after ten minutes.

## First, a fault in the harness itself (mended and landed)

**A game played a move at a time was not the game its log replays.** The play harness keeps the game beside its
log after each move (`<game>.snap`, T31), and the next move starts from that copy. The master's speed keeper asked
whether its ladder of spilled sails was the stock one by object identity (`k.ladder === STATION_LADDER`,
`src/crew/speed-keeper.ts`), to swap in her class's own at his next step. In a copy nothing is the stock ladder by
identity, so the brig-sloop kept the frigate's ladder, filtered to her sails, and from her first station order the
game departed from its log.

How it showed: career 3's first day, as played, had the Vigilante firing into an inert sloop for three hours without
boarding her. When a change to the source forced the next move to replay from the log, the career recorded the true
game, in which the Vigilante had boarded and taken her at 10:31. Career 1's first day had been played to a
gazetted victory; its log replays to the sloop taken. All three careers were played again after the fix, and every
log now replays to what was seen. The findings below are from those games.

- **Mended:** the keeper carries `stock: boolean` (data, so a copy keeps it). Live play never copies the game, so
  the game itself is unchanged. `test/cli/play-harness.test.ts` now compares the whole world after a kept move, not
  only the god view's frame, and plays the first command at seed 7 closing the Vigilante (red before the fix).
- **The other agent's first-command UAT of today** (`first-command-agent-uat-2026-12-16.md`) used the harness
  before the fix. Its games 1 to 3 replay to the outcomes it reports. **Game 4 does not:** the report has the sloop
  boarded and taken at 10:14, and `uat-14.jsonl` replays to 10:35 with the day still going, two merchants struck and
  not boarded. Its findings about the fight after about 09:30 describe a game that cannot be replayed.

## The careers

### Career 1: a parson's son, the ruse, a loss (seed 3, `career-parson-1.jsonl`)

Edward Lysaght. French colours, quarters, "close the Marie-Jeanne". The convoy gave the alarm at 08:29; the
Marie-Jeanne struck when our guns were run out at 08:50 and the Deux Frères two minutes later. The cutter took
possession of the Marie-Jeanne; the order to take the Deux Frères as well was lost (fault 5). The Furet came down
at 09:33 and was fought from a hove-to sloop; she struck at 10:23. The Vigilante then fought the sloop, short of men
at the guns, until she laid her aboard and took her at 11:45, a minute after the boarders were seen mustering
(fault 9). Letter from a French prison, an honourable acquittal, the *Pelican* retaken and given back.

Scenes: an advance of £100 from the prize agent (when nothing of his could be condemned: C1), the launch, the beef
let pass, marines asked for and refused. Standing at the end: social 0, seamanship -1, spirits 0; the Admiral -2;
most officers -2.

### Career 2: a peer's younger son, the prize-hunter, two attempts and the skip (seed 5, `career-peer-1.jsonl`, `-2`)

Francis Harland. **Attempt 1:** French colours, "make for the Deux Frères". Up with her at 08:26 and, through my
own slowness, no action until the private signal at 09:01. A ruse bought time; our colours up and a warning shot
refused (she lay astern). Station on her beam at 09:24; the warning shot refused again though she lay on our beam
(fault 4); she struck when the guns were run out (09:42). Hove to for the cutter; a "yes" to the master's turn from
a rake left the sloop steering away under my helm for an hour, and the cutter was left four to six miles astern
(fault 3). The cutter took the Deux Frères, and the Furet retook her at 09:59 (the prize crew prisoners). The
Sainte-Anne struck at 10:03, after fourteen minutes of "the shot has not brought her to" (fault 7); the signal to the cutter to take her went
unread at four miles. Quit at 11:24: counted, not done.

**Attempt 2** ("Play it again" begins again at the commission's pages: C2): French colours, quarters, the Deux
Frères on the beam at 08:30 but passing on opposite courses. Our colours, guns run out; she ran for the Vigilante.
The chase to 09:28 at four cables: the warning shot refused three times until the bow chasers were shifted; it did
not bring her to, and she reached the fog at 10:17 with the rest of the convoy. Fought the Furet to 11:06. Quit:
"tried 2 times" (C3). **Skipped:** par's letter, gazetted.

Scenes: the money left with Pratt, the second cutter, the beef surveyed, nothing asked of the Admiral. Standing:
social 2, seamanship 0, spirits +1; the Admiral +2, Lord Hatherleigh +2, Thorpe -2 (the family grudge), Brockwell
-2, the yard -1; officers +1 to +2.

### Career 3: a merchant's son, the empty day, supersession, the reload and the skip (seed 7, `career-merchant-1.jsonl` to `-3`)

James Darrow (the default name). **Day 1, empty:** "steer west", auto-pause off, waited to the evening fog. No
officer said a word about sailing away from a scattered convoy for six hours (fault 11); the wind reports ran on.
The letter and the Admiral's disappointment read well. The career: "tried once, and not yet done" (the gate: C4).

**Day 2, superseded:** French colours, quarters, "close the Marie-Jeanne"; at 08:36 "fire at the Marie-Jeanne",
and "no" to the first lieutenant's question whether to hoist our own first. A gun fired at 08:50 under French
colours ("It will be known; there's no undoing it"), she struck, our colours went up. She then lay struck a cable off
for five hours, never boarded, with no officer saying so (fault 11). The escorts fought the sloop on and off; after
the fog had ended the day at 14:00 they went on firing into her until 15:02 (fault 10). The Admiral superseded him
("The career ends here; a new one may be begun": C5).

**The reload:** the ended career offered the day again, the skip, a new career or the levels. "Play the day again"
began day 3; quit after ten minutes, it was not counted, and the career was open again with no stain. **Skipped:**
par's letter.

Scenes: the people paid their share from his own purse (£60; C11), the launch, the beef surveyed, marines asked for
and lent. Standing: social -1, seamanship 0, spirits +1, money £540.

## Faults, for tickets

New here; those already in T79 to T82 are listed after.

1. **The level's opening shows the developer's note to the player:** "The first command (a first playable form;
   docs/review/first-command-overnight.md says what is stood in)." Every career. The career should open the day
   with its own words.
2. **The master's answer to a raking warning names the wrong vessel.** He takes the turn "for the minute, and then
   close Furet again" when the order in hand is to close the Marie-Jeanne (`career-parson-1` 09:55); "then close
   Vigilante again" under "close the Sainte-Anne" (`career-peer-1` 10:52); "then close Furet again" under "close
   the Deux Frères" (`career-peer-2` 10:04 and 10:28). He names the raking ship, not the order he goes back to.
   Check also that he goes back to the order in hand.
3. **A turn from a rake taken while hove to, with no order in hand, never ends.** "Aye aye, sir." then "Steady,
   sir: ENE", and the sloop sails that course under the captain's helm with no further word, leaving her boat
   behind (`career-peer-1`, 09:43 to 10:42: the cutter four to six miles astern). After the minute she should
   heave to again, as she was.
4. **The warning shot is refused with the vessel on our beam.** On station half a cable on the Deux Frères'
   starboard beam since 09:24, at 09:41 "No gun of ours will bear ahead of her, sir. Put her on our beam, and a
   gun will bear." (`career-peer-1`).
5. **An order to take possession of a second struck vessel, given while the boat is being hoisted out for the
   first, is lost.** "Take possession of the Deux Frères" answered "The hands are at the tackles, sir." and nothing
   more; the cutter lay by the first prize for an hour (`career-parson-1` 08:52 to 09:55). The design has a second
   prize taken by signal; it should be queued and said so.
6. **The first lieutenant offers hands he has not got.** "The boatswain asks for hands... Shall I give him six
   from the after guns' crews?"; "yes" gets "There's nobody left to take, sir", and he asks again each minute
   (`career-parson-1` 11:33 to 11:37). Offer only what can be given.
7. **"Sainte-Anne stands on, sir: the shot has not brought her to"** nine times from 09:49 to 10:02, while the
   only order to the guns was to fire at the Vigilante (`career-peer-1`). Find which gun was firing at the
   Sainte-Anne and why; say the result of a warning shot once.
8. **"Our guns have been silent, and she takes us for beaten"** while "fire as they bear at the Vigilante" stood
   and no gun bore (`career-peer-1` 10:59). The escort's reading may be right; the first lieutenant's words should
   say why: "no gun has borne on her these five minutes". (In `career-parson-1` 10:35 and `career-merchant-2` 13:40
   no order to fire at her stood, and the words were fair; there the first lieutenant might ask whether to engage
   her.)
9. **The boarders muster and board in a minute.** "The Vigilante's coming to lay us aboard, sir: her boarders are
   mustering in her waist" at 11:44, the sloop taken at 11:45, within one move (`career-parson-1`). With T82's
   "repel boarders", give the captain the minutes to order it.
10. **After the fog has ended the day, the escorts go on firing into the sloop** for an hour (`career-merchant-2`
    14:00 to 15:02: "The foremast is hit again, sir: five shots in it now"). T79 covers the sim running on after the
    sloop is taken; the fog's end is the same fault.
11. **The officers are silent about the day's object.** Sailing away from the convoy for six hours
    (`career-merchant-1`) and a struck merchant lying unboarded a cable off for five hours (`career-merchant-2`
    08:50 to 14:00): no word from the first lieutenant, whose watch on the objectives (`lieutenant.ts`) speaks in
    the trials. One reminder each, at the least: "The Marie-Jeanne has struck, sir, and lies a cable off: shall I
    send the cutter?"
12. **Text:** the master says "Deux Frères has the heels of us, sir, under all the sail she'll bear" at 09:08 and
    makes all sail only at 09:21 (`career-peer-1`); the struck Deux Frères is said to be making 3¼ knots, steering
    E by N, a minute after striking (`career-parson-1` 08:52; a question, Q6).

The career's own faults:

- **C1. The prize agent after a loss offers what is not there.** "Nothing of yours was condemned, sir, the sloop
  being taken", and then "Leave the money in his hands until the court pays" and "Ask him for an advance of £100
  against it"; the advance is booked "against prize money not yet condemned", which will never come
  (`career-parson`). After a loss, the choices should be his offer of credit, or declining it.
- **C2. "Play it again" goes through every intro page again,** from the birth's background and the commission. A
  retry should go to sea, with the pages in the papers.
- **C3. "tried 2 times"** should read "tried twice" (and "three times").
- **C4. An empty day does not say why it does not count.** "Tried once, and not yet done" is all the page says.
  Say it: "The Admiral will not let a day stand in which nothing was struck or taken. Play it again, or skip it."
- **C5. The superseding letter ends "(The career ends here; a new one may be begun.)",** and the page that follows
  offers the day again and the skip. Say what is offered.
- **C6. The birth line reads badly:** "A parson's son: the son of a Somerset rector: no money, no interest...",
  in the menu and the papers. Two colons in a row.
- **C7. The papers' copy of the sloop's letter begins with the game's framing line,** "Your letter to Admiral Sir
  Edmund Carrow, written from a French prison:", as if part of the letter.
- **C8. `career inspect` prints "skipped, skipped"** for a mission skipped after an ended career (a developer's
  tool).
- **C9. The Admiral calls Mr Penhallow "a master who knows the coast of Brittany"** (the flagship scene, every
  career), against the intro and the user's decision on T74 that he does not know the Breton rocks.

Seen only in the games played before the harness was mended (no replay file reproduces them, but the engine said
them):
- The officer of the watch said "I can't make out what has alarmed her" when our colours, just hoisted, were the
  cause.
- "Several men down at the guns" and "The guns are short-handed" with the sloop not at quarters.
- "Shall I take them in and leave her under all sail?" answered "yes", then "All hands to make sail".
- The chase of a merchant went on three hours after she was lost in the fog, with no word.
- After the Vigilante struck, the master took up a station on the Furet that was never ordered.
- The letter said a prize "is in company" with her three miles off.

Already in tickets: the unnamed raking warning (T81.3); "the lugger" for the Jeune Adèle (T81.4); "We'll not
repair the damage" for declining the sailmaker's or the boatswain's hands (T81.10); "Beat to quarters and shift
the bow chasers" said at quarters (T81.6); offers repeated every minute: the master's rake question five times in
seven minutes in `career-parson-1` 10:14 to 10:21, and eight times in `career-peer-1` 10:44 to 11:19 (T81.11); the wind reported
changing every few minutes (T81.1); "repel boarders" (T82); the sim running on after the sloop is taken (T79).

## Standing that moves the wrong way, or not at all

- **S1. A gazetted day leaves seamanship stature at 0.** Par and the skip move only the Admiral's regard (+1,
  `FIRST_COMMAND_STANDING` in `src/exercise/standing.ts`, marked an estimate to tune in UAT). The papers then say
  the service "has not yet made up its mind about you as a seaman" with his action in the Gazette. Question S1.
- **S2. Paying the people their share from his own purse moves the people's regard but not the company's
  spirits,** though "it is talked of on the lower deck for a week". Career 3 (survey and pay) ends with the same
  spirits, +1, as career 2 (survey only). Question S2.
- **S3. After the sloop is lost** (22 killed, 55 wounded, the people prisoners) and the beef let pass, the papers say
  "Your people are as content as seamen ever are" (spirits 0, `career-parson`). T77.1 (landing tonight) has the
  beef lower spirits; a loss probably should too. Question S3.
- **S4. After the skip, the Admiral says "Your letter did you credit",** and the prize agent speaks of head money
  for vessels that struck, though no letter was written. Acceptable: the skip writes par's letter and says that it
  stands for the day.

## Confusing or dull

- The fight's questions: the master's "Shall we alter course N points?" comes every one to two minutes in any fight
  with an escort close; "Larboard guns bear, sir" and "The Vigilante will bear on our larboard side in two minutes"
  alternate for an hour. Over half the moves in a fight are these. (T81.11's default would help.)
- In career 1 the guns were left short-handed after the first lieutenant had taken men for the leak, the mast and
  the rigging; the officers said so clearly, which was good, but nothing offers to bring them back to the guns.
- The good: the opening under French colours (the merchants coming down "like ducklings to the old duck"), the
  ruse against the private signal, the first lieutenant's warning before firing under French colours, the letters,
  the court martial and the *Pelican* bought back, and the scenes' replies (the beef condemned "goes over the side
  in the Sound"; "A man who asks for nothing is remembered") all read well.

## Questions for the user's interview (recommended answers taken here, to overrule)

- **S1. Should a gazetted day (par, or the skip) raise seamanship stature?** Recommended: yes, +1 for gazetted and
  the skip, +2 for distinguished. Not built here: the table is T73's, and the skip's tests and the career demo
  name the numbers; a ticket.
- **S2. Should paying the people from his own purse raise the company's spirits as well as their regard?**
  Recommended: yes, +1.
- **S3. Should losing the sloop lower the company's spirits?** Recommended: yes, -1, and the papers' line follow.
- **Q4. Penhallow and the coast: settled, a fault (C9).** The intro says he "has never taken a ship in among the
  Breton rocks"; the Admiral names him as "a master who knows the coast of Brittany". The user has already
  decided (decisions.md, 2026-12-16, T74) that Mr Penhallow "knows his charts and the coasting trade, not the
  Breton rocks", so the Admiral's line is wrong: "and a master who knows his charts", or the Admiral says it and
  Penhallow corrects him later.
- **Q5. A boat abandoned, and its prize crew taken.** The letter and the career do not mention the cutter left
  six miles off with no crew, nor the prize crew taken when the Furet retook the Deux Frères. Recommended: the
  letter says so, and the sloop goes to the next mission without the boat (a fitting lost).
- **Q6. A merchant that has struck:** does she heave to, or may she sail on under her own crew until boarded?
  Recommended: she heaves to, and making off afterwards is a fresh decision of her master's.
- **Q7. `resume` at an officer's yes-or-no question** answers "no" without saying so ("Aye aye, sir. We'll not
  ..."). Confirmed in a fresh game at seed 3: "resume" with the spare topsails question open gets "We'll not get the spare topsails up into the tops". Recommended: `resume` at a question asks it again,
  and only "no" declines.
- **Q8. The boarding's warning.** Recommended: two to three minutes from "her boarders are mustering" to the
  boarding, with the first lieutenant asking "Shall I call the boarders and pikemen to the side?" (with T82).
