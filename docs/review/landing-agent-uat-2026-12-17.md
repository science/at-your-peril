# The landing level: agent UAT, 2026-12-17 (T87)

An agent played `npm start landing` (T77 NB8) through the play harness, `npx tsx src/cli/play.ts new landing
--seed N`, then `move` and `look`, offline (the lexicon reads the orders; nothing paid was called). It talked to the
officers in plain speech, as the user would, and read the god view and the deck pictures the harness saves with
each move. This file says what was played, what worked, each fault with its game and time, and a judgement of the
level. The games' command logs are kept in `docs/review/uat-games/landing-*.jsonl`; replay one with
`npm start -- --replay <file> --viz`.

Times below are the ship's clock. The games were played on main at ccd24dc and 25328e6 (after NB9, the god view's
night layer, landed during the session). Faults marked **mended** were mended test-first on this branch and landed;
see "Mended" at the end.

## What was played

- **Game 1, seed 1, the plain way, answered late** (`landing-plain-1.jsonl`). Bent the cables when the master asked,
  darkened ship, waited hove to until 19:00, stood in south and hove to about six cables off, let the light flash
  three times before answering it at 20:30, hoisted out the cutter and sent her with the passengers. She landed them,
  but on the way back she was wrecked on the east point, and the ship, hove to for three more hours, drifted onto the
  rocks east of the cove and struck at 22:24. The level never ended.
- **Game 2, seed 2, standing in too close** (`landing-plain-2.jsonl`). Darkened at 16:00 and stood in at once, in
  daylight, refusing the master's "Shall we heave to?" twice, and ran her up the beach at high water at 17:08. Backed
  the topsails, she floated on the rising tide at 17:33, filled, and went on the ground again turning out.
- **Game 3, seed 3, anchored off the cove** (`landing-plain-3.jsonl`). Waited hove to until 19:00, stood in south,
  ordered "come to an anchor" at the master's shoal warning. She had drifted a kilometre east while hove to, so
  "south" took her not to the cove but onto the rocks east of its east point, where she anchored on rock that dries at
  low water. The cutter, sent from there, "landed" the passengers on those rocks, a kilometre from the cove.
- **Game 4, seed 4, the light never answered** (`landing-noanswer-4.jsonl`). Stood in south by west to correct for
  the drift, reached the cove's beach, hove to there at the master's word, and never answered the light. The ship
  was left dry on the falling tide at 20:16, the cutter landed the passengers alongside her on the beach and was left
  dry beside her, and both lay there until the flood floated them at 04:24.

The surf was not met: the level's sea is 0.3 m whatever the seed, so the boat always runs straight in. The boat left
dry was met only as above (the ship and boat both on the beach); the boat on her errand never waited long enough on
the sand to dry out, since four passengers go over the bows in under two minutes.

## What worked

- **The night itself.** The light goes at 16:43 ("The light's going, sir"), the lantern is reported at 20:00 with its
  bearing and its count ("A light on the shore, sir, a point on the larboard bow. Three flashes."), and again every
  ten minutes until answered. "Answer the light" and "answer the signal" are both read as the lantern while it waits.
- **The orders of the night read as said:** "darken ship", "answer the light", "hoist out the cutter", "land the
  passengers", "send the cutter to land the passengers", "keep the lead going", "lay in the leadsman", "what water
  have we?", "where are we?", "come to an anchor", "back the main topsail", "lay all aback", "say no more of it".
- **The lead and the master's pilotage.** Standing in, the leadsman's calls come down from twenty fathoms in the
  period's words, and the master warns of shoal water about two minutes ahead, with a proposal ("Shall we heave
  to?"). Refused twice, she ran up the beach exactly where he said she would. Hove to near the beach on a falling
  tide, he warned "We'll lose the water here before long" with a falling count of minutes, and was right.
- **Grounding and getting off.** "She's taken the ground, sir, forward on sand", held fast by the friction, floated
  by the rising tide ("She floats, sir"); struck on rock, "She's struck, sir! On rock, forward!".
- **The cutter's errand at the cove** (game 4, and the demo script): pulled in under muffled oars, the four over the
  bows in under two minutes, and nothing told until she was back, as designed.
- **The god view's night layer** (NB9, landed during the session): the band with the light, the moon and the tide in
  words, the water's edge and the surf line on the beach, the boat's errand beside her.

## Faults

Each with the game and the time. **Mended** ones were mended on this branch (see the end).

### The level's opening

1. **The ship starts with the master's lead going and a false sounding.** The level heaves her to at the world's
   origin, which is the cove's beach, then moves her three miles out. She kept what she had there: the master's man
   in the chains, his last cast ("Four fathoms at the last cast, sir" to "what water have we?" at 16:00, while the
   leadsman called "No bottom with this line!" every 45 seconds for the next hour), the casts near the beach in his
   belief of the depth, and his reckoning, begun on the beach ("By account, sir, 48°36′N", three miles south of the
   truth, game 3 at 20:20). `landing-plain-1.jsonl` 16:00 to 17:00. **Mended.**
2. **The intro said "five in the evening, the sun just set"** while the clock read 16:00. Mended by NB9 (night-and-boats)
   during the session.

### Finding the cove

3. **The player cannot find the cove.** Hove to from 16:00 to 19:00, as the guide says, she drifts about a kilometre
   to the east. The guide's "steer south" then takes her onto the rocks east of the cove's east point, not into the
   cove (game 1: struck at 22:24 after drifting on; game 3: anchored on rock that dries, x = 1145 m). Nothing tells the
   player where the cove lies: "where is the cove?", "how does the cove bear?", "how far off the shore are we?" and
   "what's the bearing of the light?" are not understood, the land is never reported, the god view draws no land, and
   the deck view draws neither the land nor the night. The light at 20:00 is the first bearing the player gets, and
   it comes after the plan says to be hove to off the cove. The guide (`landing.md`, `help landing`) now says she
   drifts east while hove to and to steer south by west, which brought game 4 to the cove. Otherwise not mended:
   needs a decision (below, "For the main session", 1).
4. **The deck view shows broad daylight all night** (every `.deck.png` from 16:00 to 04:24) and no land, no lantern.
   Not mended: the deck page has no night (a build, not a fault of words).
5. **The god view draws no land and no depth** (CS10, the coast's layer, is not built), so the coast the ship strikes is
   invisible in UAT. The NB9 band's text overlaps the top of the info panel (`landing-plain-2` 17:34 picture). Reported
   to the main session; not mended (night-and-boats' and the-coast's pages).

### The cutter's errand

6. **The cutter lands the party wherever she first touches ground, and it counts as the cove.** Sent from east of the
   east point, she pulled straight for the cove, met the rocky shore a kilometre from it, "beached" there, and the
   passengers were recorded ashore at the cove (game 3, 20:23 to 20:37: landed at x = 1028, y = 155; the cove is at 0,
   -600). **Mended**: she goes in and out by the place's seaward line.
7. **Coming back, the cutter sails straight for the ship over the land, and is wrecked without a word.** Game 1: she
   left the beach at about 21:10, sailed for the ship (by then two kilometres east, behind the east point), ran onto
   the point and was bilged at 21:20. Nothing was reported; the status said "The cutter is returning." for the rest
   of the night, and the level could never end. **Mended** (the same mend as 6). A boat wrecked on her way back is
   still not reported (not mended: what her crew would do, and when the ship would learn of it, is a decision).
8. **At daybreak with the passengers ashore and the boat not back, the level would end "not landed"** (`watchService`
   tests only the dark). Found reading the code after game 4. **Mended**: it ends saying the passengers are ashore and
   the boat is not back.
9. **The light goes on flashing all night after the passengers are ashore**, and the officer of the watch reports
   each group: "The light again, sir: three flashes." every ten minutes from 20:00 to 04:24 when never answered (game 4).
   **Mended**: the friends stop showing it once the party is with them.
10. **"Land the passengers" while the cutter is being hoisted out** is answered "The cutter's on the booms, sir: she
   must be hoisted out first." (game 4, 20:15), as if no one had ordered it. Not mended (minor).

### The master and the officer of the watch

11. **"Shall we heave to?" asked again while she is heaving to.** Asked, answered yes (or answered by "come to an
   anchor"), he asked again a few seconds later as she came round, a point of heading being a new matter for him
   (game 3, 19:41; game 4, 19:46, twice). **Mended**: no shoal-water question while she heaves to or comes to an
   anchor.
12. **"No more than a quarter less one fathoms"** (game 2, 17:08). **Mended**: "three quarters of a fathom".
13. **"Lay all aback" on the brig: "Main and mizzen topsails aback"** (game 2, 17:18); the *Pelican* has no mizzen.
   **Mended**, with the answering pendant "at the mizzen", which a brig flies at the main.
14. **"No, stand on" to "Shall we heave to?" is not understood** (game 2, 17:06). **Mended**: "stand on", "hold your
   course" and "keep your course" are replies of no.
15. **"Mr Lisle, take the passengers ashore" and "take the passengers in to the beach" are not understood** (game 3,
   20:23; game 1, 20:34). **Mended**: the lexicon reads "take / carry / row / pull the passengers ashore" and "take them
   in to the cove".
16. **Aground, the status says "hove to" and nothing of the ground** (game 2 from 17:08, game 1 from 22:24, game 4 from
   20:16), and "are we aground?" is not understood. **Mended**: the status says "Aground forward, on sand." (or rock).
17. **Aground, no officer proposes anything** unless the stream anchor or kedge is bent (game 2: two hours fast on the
   sand; game 1: on rock all night). The first lieutenant's offer needs a bent stream or kedge, and "have the cables
   bent" bends only the bowers. Not mended (T75's anchoring, in progress).
18. **Griping, the master asks "Shall I brail up the boom mainsail?", and on yes says "Shiver the boom mainsail, aye
   aye, sir."** (game 2, 16:00). **Mended**: he says "Brail up the boom mainsail, aye aye, sir."
19. **The wind is reported swinging between W and W by N every ten to twenty minutes** all evening ("The wind's come
   aft, sir: W by N now." / "The wind's hauling forward, sir: W now.", six times between 16:53 and 18:56 in game 3).
   Each is a true shift of a point from the last told, by the T81 rule; in a light, steady westerly it is most of what
   the master says. Not mended (a decision: a larger band, or silence while hove to).
20. **"We'll lose the water here before long" four to six times in fifteen minutes** (game 3, 20:21, 20:23, 20:27,
   20:35; game 4, 19:59 to 20:16), the first two with the same words. By the danger rule for re-asking. Not mended.
21. **"She floats, sir." and "She's taken the ground, sir" in the same second** (game 4, 04:24): hove to on the flood,
   the backed topsail drives her up the sand again as soon as she floats. Not mended.
22. **The master asks again and again to make more sail** ("She'll bear more sail than this, sir...") while she stands
   in quietly at night, every fifteen minutes and then thirty, until told to say no more (all games). By the rule for
   opportunities; a decision whether he should hold his tongue at night on a service like this.
23. **"Come to an anchor" leaves the master's question standing** ("Shall we heave to?") although the anchoring heaves
   her to (game 3, 19:41). Deck orders do not close the officers' questions; not mended (which deck orders answer
   which questions is a decision).
24. **The anchoring words**: "Veered to 19 fathoms, sir" at 19:44, then "Brought up in 3 fathoms, sir, rock, with 19
   fathoms veered." at 20:37, 56 minutes after "come to an anchor", with figures where the other officers use words
   (game 3). Reported to T75 (anchoring); not mended.
25. **The harness printed the call for orders twice** ("⚑ Answer the master: ..." twice) when a `wait` in a move ended
   on a question. **Mended** (play.ts).

### What the level does not yet test

26. **The answer to the light changes nothing.** The cutter lands the party whether the light was answered or not
   (game 4). The plan's model 5 has the friends watch for the answer; nothing reads it but the lantern's stopping.
27. **The surf is never met in the level**: the sea is 0.3 m on every seed. The surf's three cases are in the unit
   tests (`test/orders/landing.test.ts`) only.
28. **The boat on her errand is never left dry by the tide in play**: four passengers are landed in under two minutes.
   The case is met only in `test/orders/landing.test.ts`.

## Is it fun, and is it clear?

**The idea is good and the night feels right.** Standing in under topsails in the dark with the leadsman calling
the depth, the master warning of shoal water, then the light on the shore with its three flashes and the
answer over the side: that is a scene with tension in it, told in the period's words. Sending the boat in and
hearing nothing until she is back is the right choice; the wait is part of it.

**It is not yet clear, and in its present form it is more often lost by not knowing where the cove is than by any
choice.** Three of the four games ended up on the rocks or the beach, and none of them because the player took a
risk he knew of:
- Hove to for three hours as the guide says, she drifts a kilometre east, and the guide's "steer south" then leads
  onto the rocks beside the cove. The player has no way to learn where the cove is: the land is not drawn in either
  view, no officer reports it, and no question about it is understood. The first bearing he gets is the light at
  eight, after he should already be lying off.
- Night is not drawn in the captain's view: the deck is sunlit at midnight. The god view now has its night band,
  but no land.
- Once aground, nothing is offered (unless the stream anchor is bent) and, before this session's mend, the status
  said "hove to".

**The choices the level means to test are mostly not yet live.** Answering the light, or not, changes nothing; the
sea is always smooth, so the surf never matters; the boat is never left dry on her errand. What the player does
decide is where to lie and when to send the boat, and those are decided by the drift and the tide more than by him,
because he cannot see either.

**With the mends below, and the master able to say where the cove lies, it would be a fair small level**: a quiet
hour of standing in by the lead, the signal, the boat away and back. To be fun as well, it needs one thing to go
wrong that the player can see coming and answer: the surf rising, the tide leaving the boat, or (the plan's own
question) a patrol.

## For the main session (decisions taken here, and questions)

Taken here as recommended, recorded under T87's "Decided here" in `docs/design/tickets.md`:
1. **The boat goes in and out by the place's seaward line.** Off it, she makes for the nearest point of it she can
   reach by water clear of the ground for her draught (with 0.3 m to spare) as the tide stands, looked for again
   every 15 seconds; on it (within 100 m), in along it as before. Coming off, she stands out along it until the water
   to the ship is clear, then makes sail for the ship. The god view's errand shows "standing out from the shore".
2. **At daybreak with the party ashore and the boat not back,** the level ends with "Day's breaking, sir. The
   passengers are ashore, but the boat is not back." (`ServiceEnded` how "boat-out"), not "still aboard".
3. **The friends' lantern stops once the party is with them** (`Lantern.party`, `Lantern.met`), as it stops once
   answered.
4. **The status says "Aground forward, on sand."** (or aft or amidships, on its bottom) while she is aground.
5. **"Stand on", "hold your course" and "keep your course" are replies of no.**
6. **"Shiver the spanker" is read back "Brail up the spanker"**, as the master says it when he asks for it.
7. **The spoken cables stay in figures** ("1.25 cables" in the master's warnings), as T30 decided for the orders line.
8. **T86: "furl" of a staysail or jib is said "haul down"**, the same as clewing it up, and a "clew up" is answered
   when its own sails hang in their gear, though the hands are still furling others.

Questions for the interview (not mended):
1. **Finding the cove** (fault 3). Recommended: the master answers "where is the cove?" / "how does the cove bear?"
   from his reckoning ("The cove bears south by west, a mile and a half, by account, sir."), a new ask subject queued
   for the re-record; and the land reported when it is first made out ("Land, sir, broad on the larboard bow"), by the
   rule of sight for a coast. The guide's "steer south by west" would then become "ask the master how the cove
   bears, and steer for it".
2. **Night in the captain's view** (fault 4): the deck page drawn by the light, the land, the lantern.
3. **The answer to the light** (fault 26): should landing without answering have a cost (the friends gone from the
   beach, the party landed alone, a longer wait), so that the signal matters?
4. **The surf and the tide in the level** (faults 27, 28): a seed or a night with a sea running, so the surf can be met
   in play.
5. **The master's chatter at night** (faults 19, 20, 22): the wind swinging a point, the water to be lost, more sail
   she could carry. Recommended: the wind told only past a point and a half from what he last said, or not at all
   while she is hove to; "lose the water" said again only when it is twice as near; no offer of more sail while she
   lies darkened on a service.
6. **A boat wrecked on her way back** (fault 7, the part not mended): when does the ship learn of it, and from whom?

For T75 (anchoring): faults 17 (no offer aground without the stream bent), 23 (deck orders leave a question standing)
and 24 (the anchoring words and the 56 minutes to bring up).

## Mended

Each was mended test-first and landed on main.

- **First landing** (bcf5db8): faults 1, 11, 12, 13, 14 and 15. The level's opening carries nothing from the beach;
  no shoal-water question while she heaves to or comes to an anchor; "three quarters of a fathom"; the brig's main
  topsail and pendant at the main; "stand on" is no; "take the passengers ashore" is read.
- **Second landing**: faults 6, 7 (the part about the path), 8, 9, 16, 18 and 25, and T86. The cutter goes in and out
  by the place's seaward line; the daybreak ending with the boat out; the friends' lantern stops once the party is
  with them; the status aground; "Brail up the spanker"; the harness's single call for orders. T86: "clew up" is
  answered when its own sails are in their gear, and "furl" of a staysail or jib is said "haul down". The guide now
  allows for the drift.

Replayed on the mended code, game 3's cutter (sent from the ship anchored on the rocks east of the point) goes round
the east point's reef and is inside the cove at the end of the log, in three metres of water; game 1's cutter lands
the passengers at the cove and comes back alongside, where before she was wrecked on the point.

Seen while replaying, not mended: the ship's `aground.bearing` held 576,566 degrees (game 1 at 04:24), a bearing never
brought back into 0 to 360. Nothing printed reads it in these games.
