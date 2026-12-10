# The first command: overnight notes, 2026-12-09 to 10

The user's direction (2026-12-09, evening): "go ahead with the gun-brig. And I'm going afk for the
night, so try to work through as much of this scenario-level as you can overnight, accumulating
notes, questions and issues to discuss in a file that I can review with you tomorrow. Maybe you'll
have something playable by tomorrow!"

This file is that record. Newest work at the bottom of "What was done"; questions and issues are
gathered at the end, each with what was done meanwhile so nothing waits on them.

## What was done

### 1. The gun-brig (phase 1, step 6)

`GUN_BRIG` (`src/ship/classes/gun-brig.ts`), in service with her sail table.

- **Whom she is built on.** The one gun vessel of the Breton coast whose figures the research found:
  the gunboat no. 93, taken by HMS *Scylla* off Morlaix in 1811 while escorting grain vessels from
  Perros to Brest. She was 24.7 m on the waterline, carried ten 4-pounders and 50 to 77 men, and was
  called "crank and over-rigged".
- **Her guns: twelve French long 6-pounders.** The plan asks for "10 to 14 guns and about 80 men",
  and for an escort whose long guns tell at a range where the sloop's carronades do not. French
  carronades were not a navy gun until 1804, so for 1796 long guns are right. (Question 1 below.)
- **Her rig** is the brig-sloop's, with its sail names and plans, so the crew and every sail order
  already know her.
- **"Over-rigged", read twice.** First I read it as more canvas for her size. That made her quicker
  than the sloop in light airs close-hauled, which is the level's weather and contradicts "a slow
  sailer". The period meaning is masts too tall and too much weight aloft. So she now carries the
  sloop's canvas for her displacement, on masts as tall as the sloop's. She heels hard (16° in
  force 5 against the sloop's 13°) but has no extra drive.
- **Her targets** are the sloop's, scaled to her length by Froude's law and a tenth slower for "a
  slow sailer". Running is not taken the tenth slower: a crank vessel loses speed on a wind, where she
  heels and must shorten sail, not before it. Every target is met.
- **The sloop outsails her on every point** (68°, 90°, 135°, 170°) in 5, 8.5 and 13.5 knots, each
  under the same plan. This is tested, because the plan needs it.
- **Her balance** is tested across her plans in 8.5 and 19 knots, and she stays when tacked in 8.5
  and 13.5 knots (`test/crew/brig-stays.test.ts`).
- **Fit at its bounds:** her induced drag is held at the sloop's figure or more (left free it fell
  to its floor and she outpointed the sloop); wave-making, crossflow and windage sit at bounds.

### 2. Colours as ship state (phase 1, step 9)

- Each vessel has a nation (British unless set) and the colours she shows (none until she hoists
  any). So no existing level changes.
- The orders: `hoist French colours` (or `show French colours`, `hoist the tricolour`), `hoist our
  colours` (or `hoist the ensign`), `haul down the French colours`. The signal midshipman answers.
  The status line says "Colours: French." The god view writes "French colours (false)" under a
  vessel's name.
- **Hauling down our own colours is surrender,** so "strike our colours" is deliberately not read as
  an order about colours. The game has no surrender yet.
- **The paid re-record.** The lexicon reads the orders now. Their Jev verb and model kind are
  written in `docs/review/rerecord-queue.md`, beside the gunnery session's queued question, to be
  added just before the next paid run. To let that happen for a new *kind* of order (the gunnery
  session's was a question, an existing kind), the parser's coverage test now has a list of kinds
  waiting for the run, each checked against the queue.

## Questions for the user

1. **The gun-brig's guns.** Twelve French long 6-pounders (what is built), or no. 93's own ten
   4-pounders? The 4-pounders make her weaker at range, and the "harder fight" of the dilemma (the
   escorts keeping their distance and using their long guns) weaker with it. The 6s keep it a real
   threat. The lugger's eight long 6s are unchanged.

## Issues found

- **An O'Brian name in the parser fixtures:** the `ask-guns` group (added by the gunnery session)
  has the line "Mr Pullings, which guns have a round in them?". Pullings is one of O'Brian's
  characters; the originality rule says not to use them. Not mine to change in their file; worth a
  word to that session.
