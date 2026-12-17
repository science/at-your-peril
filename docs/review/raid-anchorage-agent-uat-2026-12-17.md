# The raid and the anchorage: agent UAT, 2026-12-17 (T90)

An agent played the levels built tonight through the play harness, offline (the lexicon alone reads the orders; nothing
paid was called):
- `raid` and `raid-night`, Erquy's battery taken from the land side (`batteries.md`, `docs/player/batteries.md`);
- `anchorage`, anchoring in a rising gale (`anchoring.md`, `docs/player/anchoring.md`).

It started each game with `npx tsx src/cli/play.ts new <level> --seed N`, then played it with `move` and `look`. It
talked to the officers in plain speech, as the user would, and read the god-view, deck and chart pictures the harness
saves with each move. The games' command logs are kept in `docs/review/uat-games/raid-*.jsonl` and
`anchorage-*.jsonl`. To watch one again, run `npm start -- --replay <file> --viz`.

Times below are the ship's clock. The games were played on main at 174f0ae. The anchorage games were replayed on
097b56d, after T89's anchoring mends landed. Faults marked **mended** were mended test-first on this branch and landed
(see "Mended" at the end). Faults marked **sent** went to the session that owns the code; "Sent to owners" lists them.

## What was played

- **Game 1, `raid-cove-aground-1.jsonl`, seed 1, by day.**
  - The plan: the cove after dark (18:45), forty men under the second lieutenant.
  - Standing in from the north, the ship ran onto the rocks of the plateau north of the cape at 17:16. The master had
    warned of them three times, and was told to say no more.
  - She was laid out a stream anchor astern and hove on it. The stream came home; she floated on the flood at 21:00,
    and struck again at 21:06.
  - The party went in by the cutter at 18:45, four kilometres. It was seen, carried the battery by 20:04 and came down
    to the beach.
  - The cutter, on her way back to the ship, ran onto the rock of the cape's south-west face and bilged at about 20:49,
    without a word. The party was left on the beach under the troops' fire for the rest of the night. The level never
    ended.
- **Game 2, `raid-guns-under-fire-2.jsonl`, seed 2, by day.**
  - The plan: fight the gun on the point with the ship's guns, then stand in under the battery on the cape.
  - She stood in under French colours, beat to quarters and hoisted her own colours. All three batteries opened at
    13:53.
  - No order to fire at a battery could be given. She lay under their fire for two hours (23 men out of action), then
    stood out. The level ended at 17:22 with the letter.
- **Game 3, `raid-stove-3.jsonl`, seed 3.**
  - The cutter was hoisted out while the ship had way on and was stove (the player's mistake).
  - The raid could then not be sent in the jolly boat.
- **Game 4, `raid-cove-covered-4.jsonl`, seed 4, by day: the plain way, won.**
  - Under French colours she stood round to the west of the cape and hove to off the cove, about 900 m from it.
  - Thirty men under the first lieutenant went in at once. They carried the battery at 15:08 and spiked its guns.
  - They were back aboard at 16:00 with eight killed and wounded, and the letter followed.
- **Game 4b, `raid-recall-4.jsonl`.** Game 4 to the moment the party went down into the boat, then "recall the party".
  The recall was ignored, and they carried the battery all the same.
- **Game 5, `raid-night-strand-5.jsonl`, seed 5, by night.**
  - Darkened. Forty men under the second lieutenant went to the strand to destroy the guns, the ship hove to off the
    cape's west side.
  - They carried the battery and spiked its guns, and the troops came up before they could burst them.
  - The cutter, coming back from the strand, bilged on the same rock at 21:11, without a word. The party was again left
    on the beach.
- **Anchorage game 1, `anchorage-plain-1.jsonl`, seed 1.**
  - Bent the cables when asked. Stood in with the lead going and came to an anchor at the master's shoal warning, in
    five fathoms of sand.
  - Rode out the gale: veered to the long service, let go the small bower, was driving and brought up again.
  - The stranger was sighted at 13:20. She was not slipped for, and went out of sight.
  - Put a spring on the cable, hove on it, weighed both anchors and got under way at 17:00.
- **Anchorage game 2, `anchorage-aground-2.jsonl`, seed 2.**
  - Refused the cables and refused the shoal warning, and ran her up the sand at 08:19.
  - Got the kedge ready, carried it out astern at the first lieutenant's offer, and hove in.
  - The kedge came home, as the guide says it often does in sand. She lay aground with the wind rising to a gale.

## What worked

- **The council** is the best thing in the raid.
  - Five items, each changed by number. The officers' doubts follow each change: the daylight, the moon, the long climb
    with the troops near, the boats under the guns, the ship short at the guns with the first lieutenant away.
  - "After dark" is held in `raidDue` until the hour comes, and the party goes then.
- **The raid's beats are told well, in the period's words:**
  - "Musket shots on the heights, sir! They've been seen."
  - "Firing at the battery on the cape, sir! They're going in."
  - "The colours are coming down" by day, "A rocket from the battery" by night.
  - "Musketry by the beach, sir: the troops are up!"
  - The leader's report and the letter to the admiral read like the Gazette. Game 4's letter is right in every
    particular.
- **The batteries' fire** is felt. They open together when our own colours go up within reach, and hold their fire
  under French colours. They fire slowly, they hit, and the furnace's smoke is reported.
- **The master's pilotage on the real bay.**
  - He warned of the plateau north of the cape and of the shoals off the cove, each with a proposal.
  - Refused, she struck where he said she would.
- **Anchoring, from the moment the cables are bent** (anchorage game 1):
  - "She's riding hard, sir. Shall I veer to the long service?";
  - "She's driving, sir: the best bower has come home", then "She's brought up again";
  - the small bower let go and veered;
  - "how is she riding?" answered in full, in words;
  - the spring rigged and hove on;
  - "get her under way" weighs first, then the master boxes her off.
  - On current main, the bower bites and "Brought up in five fathoms, sir, sand, with twenty-five fathoms veered"
    comes eight minutes after letting go, in words. T89's mends of 097b56d are working.
- **Kedging.** Aground, with the kedge's hawser bent, the first lieutenant offered "Shall I carry out the kedge astern,
  the way she came on?". The cutter laid it out a cable astern and the capstan hove in to it. "In sand the kedge often
  comes home" happened as the guide says.
- **The night is drawn in the deck view** (night-and-boats' NB10): dark sky, dim deck, the sails pale.

## Faults

Each with its game and time.

### The raid: finding the battery, and the views

1. **Nothing tells the player where the batteries, the cape or the landing places lie.**
   - "how does the battery bear?", "where is the battery?", "how far is the cape?", "how does the gun on the point
     bear?", "what's the bearing of the battery?", "what do you see ashore?" and "stand in toward the cape" are not
     understood (`raid-cove-aground-1` 13:00 to 17:05; `raid-guns-under-fire-2` 13:43).
   - "make for the battery" answers "I see no battery hereabouts, sir. Which mark?".
   - The chart below has no coast, no depths and no batteries. It ends at 48°39′N, so the cape (48°38.6′N) is off it
     (`raid-cove-aground-1` 17:14, the `.chart.png`).
   - The god view draws no land and no batteries (BA9c and BA9d are not built), and the deck view draws no land.
   - The first sign of a battery is the master's "That one has no works round it", about one the player has never been
     told of (**mended**: he names it).
   - To play games 4 and 5 at all, the agent printed the coast's depth grid from the code. The user cannot.
   - The same fault as the landing's (T87 fault 3, T89 item 1); queued below.
   - Since landed: T77 NB12 has the master answer "where is the cove?" from his reckoning and the watch report the
     land, and T85 BA9d (in hand as this is written) makes the batteries marks. Neither was in the games played.
2. **"what would you advise?"** before the raid answers "She's doing very well as she is, sir."
   (`raid-cove-aground-1` 13:00). Aground in a rising gale it says the same (`anchorage-aground-2` 10:11). Queued below.

### The raid: the council and its orders

3. **"help" and "status" were answered "Beg pardon" while the council sat.** The harness's own run-on and status did
   the same, so each move printed a stray "Beg pardon, sir: a number to change the plan..." (every council).
   **Mended.**
4. **The choice list said "after dark, about 13:00"** at one in the afternoon. Chosen, the plan said 18:45
   (`raid-cove-aground-1` 13:00). **Mended.**
5. **The council has no item for the boats, and the raid goes only in the first cutter.** With the cutter stove and the
   jolly boat alongside, "carry on" says "The cutter's not on the boat rope, sir: she must be hoisted out first". While
   the council sits nothing else can be ordered, so "belay" is the only way out (`raid-stove-3` 13:06). Forty men go in
   one brig's cutter. **Sent** (4b).
6. **"recall the party" while they are still in the cutter alongside** is answered "They're not ashore yet, sir:
   they'll stay in the boat and come back". The boat then goes in, and they land and carry the battery
   (`raid-recall-4` 14:28 to 15:08). **Sent.**
7. **When the party goes at the hour set, nothing is said** (`raid-cove-aground-1` 18:45). Asked "what of the party?"
   while they are in the boat, the first lieutenant answers "There's no work in hand, sir" (18:59). **Sent.**

### The raid: the fight with the batteries

8. **The ship cannot fire at a battery.**
   - "fire at the gun on the point", "fire at the gun on the point as they bear" and "engage the battery" are not
     understood.
   - "fire as they bear" and "fire the starboard broadside" answer "There's nothing to fire at, sir."
   - All three batteries were firing on her at the time (`raid-guns-under-fire-2` 13:52 to 13:54).
   - The engine can lay on a battery (`targetOf`), but batteries are not among the parser's marks.
   - The plan's "fighting the battery with the ship's guns" cannot be played. **Sent** (4b's model 9).
9. **The raid level fights under the umpires.** "Umpire: Two of our people ruled out of action, sir, marked with red
   lead and sent below", "Her shot ruled raking us from astern", from a French battery (`raid-guns-under-fire-2` 14:14
   to 16:13). The first command sets real damage; the raid does not. **Sent.**
10. **"Their height gives them the advantage of us" was said three times in the same second**, once for each battery
    (`raid-guns-under-fire-2` 13:51). **Mended:** once for all of them.
11. **At quarters under three batteries, the first lieutenant asks "There's nothing to engage, sir. Shall I beat the
    retreat?"** (`raid-guns-under-fire-2` 13:46; `raid-cove-covered-4` 14:30). **Mended:** not while a battery that
    can fire is within its reach.
12. **The letter after two hours under fire**, with 23 men out of action and no landing, says only "I did not judge it
    prudent to attempt them, and stood out again" (`raid-guns-under-fire-2` 17:22). **Sent.**
13. **"load with grape" at quarters** is answered "the guns will be loaded with grape as she clears for action". The
    status then says "loaded with round shot" (`raid-cove-covered-4` 14:28 to 14:38). Not mended: the guns were loaded
    at sea before the order, and whether "load with grape" should draw and reload is a gunnery question. Queued below.

### The raid: the party and the boat

14. **The cutter coming back from the beach ran onto the rock of the cape's south-west face and bilged, without a
    word.**
    - It happened in both games where the ship had moved while the party was ashore (`raid-cove-aground-1` about
      20:49; `raid-night-strand-5` 21:11).
    - Her errand still said the water to the ship was clear.
    - The status said "The cutter is returning." for five hours.
    - The party was left on the beach under the troops' fire, and the level could never end.
    - This is T89 item 6 (a boat lost on her way back reported), and her path as well. **Sent** (night-and-boats).
    - Since landed: T85 BA9c has the raid's boat lie off the beach and bring the party off (NB11), so she no longer
      goes back to the ship in between. That should remove this loss in the raid; it was not replayed here.
15. **The raid's losses have no ceiling.** Left on the beach, the party lost 191 of 40 (`raid-cove-aground-1`, by
    02:12) and 78 of 40 (`raid-night-strand-5`). **Sent.**
16. **When the first lieutenant leads the party, he still speaks on deck.** "Beat to quarters, aye aye", "Cleared for
    action, sir" and "The cutter's back, sir" all came while he was at the battery (`raid-cove-covered-4` 14:28 to
    15:16). **Sent.**
17. **"Mr Lisle reports the raiding party taken off, all thirty"** after eight killed and wounded. It came after the
    letter to the admiral (`raid-cove-covered-4` 16:00). **Sent.**
18. **At night, with the cutter "lost in the dark" four kilometres off, the officer of the watch still reports "The
    party's down on the beach, sir"** (`raid-cove-aground-1` 20:14). **Sent.**
19. **While the cutter is on the beach landing the party, the status says "The cutter is away, standing on her
    course."** (`raid-cove-covered-4` 14:38 to 14:53). **Sent** (night-and-boats).

### The master, the lead and the officer of the watch (both levels)

20. **"No, steer south-west" and "no, heave to" were not understood** when answering the master
    (`raid-cove-aground-1` 17:13; `raid-guns-under-fire-2` 14:51). **Mended:** a refusal before an order is the order.
21. **The leadsman calls every 45 seconds while she lies hove to or aground for hours.** In `raid-cove-aground-1`,
    14:57 to 17:04, he made 160 calls between thirteen and fifteen fathoms, most of them the same. Aground in
    `anchorage-aground-2` (08:20 to 08:24) he called the same depth seven times. Queued below.
22. **The master asks "Shall we heave to?" again a minute after he was told no, three times**
    (`raid-cove-aground-1` 17:14 to 17:15). Picking his way out between shoals he asks for a point at a time, six
    questions in eight minutes (`raid-guns-under-fire-2` 16:20 to 16:28). Queued below (the coast).
23. **"She'll not lie N by W, sir: that's inside the wind. Full and by on the larboard tack, N by W, is as near as
    she'll go."** The course refused is the course offered (`raid-guns-under-fire-2` 16:28). Queued below.
24. **"Back the topsails" on the brig: "Back the main and mizzen topsails, aye aye, sir"** (`raid-cove-aground-1`
    17:21). T87 mended this for "lay all aback" only. **Mended.**
25. **"Clew up the courses!" when heaving to under topsails alone**, every time (`raid-cove-aground-1` 17:14;
    `anchorage-plain-1` 08:16). Not mended (minor).
26. **Aground, "Master: Full and by, sir: SW by W." and "I'm afraid of the jib-boom, sir. She's over-pressed."**
    (`raid-cove-aground-1` 17:16; `anchorage-aground-2` 10:09). The status for the call for orders still says "resume
    to stay the course". Not mended (minor; aground is not yet a state the officers' words know of).
27. **"She floats, sir." and "She's struck, sir!" in the same second** (`raid-cove-aground-1` 02:12). Also, "We'll
    lose the water here before long" was said while she lay on the rock (01:54). These are T89's coast items, still
    seen.
28. **"Bilged on the rock, sir: her bottom's stove in"** was said at 22:28 and again at 00:28. The ship did not sink,
    and floated at 02:12 (`raid-cove-aground-1`). Queued below (the coast).
29. **"where is the cutter?"** answered "last seen ... 396 minutes ago ... about 16 miles off now", reckoning a boat on
    for six and a half hours (`raid-cove-aground-1` 02:12). Not mended (minor; "six and a half hours ago" and no
    reckoning past an hour would serve).
30. **"are we aground?", "when will she float?", "what is the moon?", "what time is moonrise?", "what is the bottom
    here?", "where is the first lieutenant?", "are we hit?"** are not understood. Queued below as asks for the next
    re-record.
31. **"hoist out the launch"** is answered "Only the cutter and the jolly boat are in use, sir", though the first
    lieutenant sends "the launch" to lay out the stream anchor (`raid-cove-aground-1` 13:00, 17:44). Not mended
    (minor).

### The anchorage

32. **"bend the stream anchor", "bend the kedge", "bend the kedge's hawser", "heave in", "heave her off", "man the
    capstan and heave in", "heave in on the stream anchor"** were not understood (`raid-cove-aground-1` 17:39 to
    18:37; `anchorage-aground-2` 08:24 to 09:30). **Mended.**
33. **"carry out the kedge astern" with its hawser not bent** is answered "it wants five minutes", and nothing is done
    (`anchorage-aground-2` 08:24; `raid-cove-aground-1` 17:21). **Sent** (75).
34. **Aground, the anchor watch speaks as if riding.** "Brought up, sir: the stream is holding", "She's driving, sir:
    the stream has come home", "Hove in to 7 fathoms" with no word that she will not come (`raid-cove-aground-1`
    18:21 to 20:58; `anchorage-aground-2` 08:44, 10:11). **Sent.**
35. **"An enemy's in sight, sir, and we're riding at anchor. Shall I slip?"** at the first "Sail ho!", while the master
    calls her "the strange sail" (`anchorage-plain-1` 13:20). **Sent.**
36. **A boat sent to run a spring in a force 8 gale** (`anchorage-plain-1` 13:44). **Sent.**
37. **"weigh anchor" with both bowers down** promised the best bower in thirty-one minutes, and then nothing was
    reported. "get her under way" weighed both an hour later. The spring was never said to be cast off
    (`anchorage-plain-1` 15:17 to 16:58). **Sent.**
38. **At anchor, the status says "in the wind's eye | bare poles"**, and every fifteen minutes "no way on her, in the
    wind's eye"; nowhere "at anchor" (`anchorage-plain-1`). **Sent.**
39. **"what water have we?" at anchor** is answered "We've had no cast this while, sir: I'll have one got", just after
    "how is she riding?" gave seven fathoms (`anchorage-plain-1` 12:14). **Sent.**
40. **The god view frames the stranger, forty miles off, from 08:00.** The anchorage is drawn at the 10-mile scale all
    game, and the anchors and the cove cannot be seen (`anchorage-plain-1`, every picture). **Sent.**
41. **The stranger does nothing.** She is sighted at 13:20, three and a half miles off, and out of sight by 13:40. The
    level's question, "decide what to do when the stranger comes", never has to be answered. Queued below.
42. Seen in the first play and **mended by T89 at 097b56d before this report** (replayed to check):
    - the bower took 52 minutes to bite;
    - "Brought up in 5 fathoms" was said in figures;
    - "come to an anchor" left "Shall we heave to?" standing, and answering it "yes" cleared the order.

## Is each level fun, and is it clear?

**The raid, by day: fun once you know where things are; not yet clear.**
- The council is a good scene: real choices, with the officers' doubts in their own voices.
- Game 4 shows the level at its best: an hour and a half from four miles out to a battery spiked and a letter written.
  Standing in under French colours, the party going in, the beats told one after another, the report.
- But the player is blind.
  - No view shows the coast or the batteries. No officer will say where they lie. The chart below is blank and does
    not reach the cape.
  - The bay north of the cape is a field of shoals, and the obvious course, steering south for the cape, runs onto
    them. In game 1 that, not any choice, decided the game.
- Of the plan's choices:
  - "Fight the battery with the ship's guns" cannot be played at all, as no order fires at a battery.
  - "Withdraw early" is ignored.
  - "Cover the beach" was never offered by an officer, and the agent could not tell from the deck whether the guns
    bore.
- The day raid is also easy once found: unseen at three in the afternoon, under the town battery's gun.

**The raid by night: the right mood, and lost by a fault.** The dark deck, "We have lost the cutter in the dark", the
rocket from the battery: that is a scene. Both night games were lost because the returning cutter ran onto the cape
without a word and the party was left on the beach to be shot at for ever. With fault 14 mended it would be the
better of the two.

**The anchorage: clear and sound, but not much of a game.**
- Every part of anchoring works and is told well: the shoal warning, coming to, riding hard, driving, the second
  anchor, veering, the spring, weighing.
- The gale is felt only as words. The officers manage it well with a "yes" or two, and nothing goes badly unless the
  player refuses them.
- The stranger passes without consequence.
- Grounded on purpose, kedging works and fails as the guide says. Then she simply waits, with no one advising.
- Riding out the gale well and the stranger together could make it a small level worth playing: the cove must be held,
  and getting out past a stranger means slipping or fighting at anchor. At present it is a demonstration that anchoring
  works, and as that it is good.

## Decided here (recorded under T90 in `docs/design/tickets.md`)

1. **A refusal said before an order is the order:** "No, heave to" and "No, sir, steer south-west" are read as "heave to"
   and "steer south-west". The comma is needed, so that "no more sail" is not touched, and a word must follow, so that
   a buoy named "No. 1" keeps its name.
2. **"Heave in", "heave away", "heave her off" and "man the capstan and heave in", with no scope said, are a heave to
   a short stay** on whatever anchor she has down. With an anchor named ("heave in on the kedge") it is that anchor.
3. **While the raid's council sits, "help" and "status" are answered as always**, and leave it sitting. Every other line
   is still an answer to it, "next" included.
4. **The first lieutenant's remark on batteries on a height is made once for all of them.** The master names a low
   battery: "The gun on the point has no works round it, sir."
5. **No offer to beat the retreat while a battery that can still fire is within its reach** (a mile and a half).
6. **On a brig, "back the topsails" backs the main topsail alone. "Back the mizzen topsail" is answered "She has no
   mizzen, sir."**

## Questions for the main session (each with the answer recommended; not built)

1. **Where things lie** (fault 1; with T89 item 1, the landing's cove). Recommended:
   - The master answers "how does the battery bear?", "where is the cove?" and "how far is the cape?" from his chart,
     as a bearing and distance: "The battery on the cape bears south by east, two miles and a half, sir."
   - The chart below draws the coast, the soundings and the batteries the intelligence gives, and is wide enough to
     hold the cape.
   - The god view draws the land and the batteries' arcs (BA9c).
2. **The leadsman's calls** (fault 21). Recommended: with no way on her, hove to, at anchor or aground, he calls only
   when the depth changes by a mark or a deep, or every five minutes, not every cast.
3. **The master's shoal questions** (fault 22). Recommended: once told no, he does not ask the same again for that
   shoal unless she is within a cable of it. Picking a way out, he proposes the whole alteration that clears it, not a
   point at a time.
4. **"Full and by, N by W"** (fault 23). Recommended: when the nearest she will lie rounds to the point ordered, he takes
   it without asking: "Full and by, sir: N by W."
5. **"What would you advise?"** (fault 2). Recommended:
   - With an aim in hand (the raid, the anchorage), he names the next step: "Stand off out of their reach and wait for
     dark, sir"; "Bring her to in five or six fathoms on the sand, sir."
   - Aground: "She's fast on the sand, sir: we'll lay out the kedge and heave her off on the flood, at about two."
6. **"Load with grape" when the guns are already loaded with round** (fault 13). Recommended: he says so: "They're
   loaded with round, sir. Shall I draw it and load with grape?"
7. **The anchorage's stranger** (fault 41). Recommended: she stands in to the cove and anchors or looks into it, so the
   choice to slip, fight at anchor with a spring, or let her be is real.
8. **New asks for the re-record** (fault 30): "are we aground?", "when will she float?", the moon and the tide, "what
   is the bottom here?". Recommended: ask subjects for the master, from his lead and his tables.

## Sent to owners

- **at-your-peril-4b (batteries):** faults 5, 6, 7, 8, 9, 12, 15, 16, 17 and 18. It took them, the coordinator relayed,
  and will add the height remark for a battery our guns are laid on to `batteryChecks` after this branch's mend.
- **at-your-peril-75 (anchoring):** faults 33 to 40. It said 3, 4 and 5 of the first list (now 42) were already mended
  by T89 at 097b56d, and it takes the rest after its A13.
- **at-your-peril-ce (night and boats):** faults 14 and 19.

## Mended

Each was mended test-first and landed on main.

- **Landed on main at 4233f90:**
  - "No, <order>" is read as the order (`src/command/normalise.ts`). A word must follow it, so that the buoy "No. 1"
    keeps its name (the full suite found that one).
  - The lexicon reads "bend the kedge", "bend the stream anchor", "heave in", "heave away", "heave her off", "man the
    capstan and heave in" and "heave in on the kedge" (`readAnchor`). There are new fixture groups for them, queued in
    the re-record queue's anchors entry.
  - "help" and "status" are answered while the council sits (`session.ts`), and the harness runs no time on while it
    sits (`play.ts`).
  - The council's "after dark" gives the hour of the coming dark (`raid-words.ts`).
  - The height remark is made once; the low battery is named; no retreat is offered within a battery's reach
    (`lieutenant.ts`, `text.ts`).
  - A brig's "back the topsails" backs the main topsail alone (`deck.ts`).
