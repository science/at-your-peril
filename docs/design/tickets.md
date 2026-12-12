# Tickets

The user's decisions from the interviews, kept as work to hand out (begun 2026-12-11). The user
answers questions in an interview with the main session in place of the questions files under
`docs/review/`, which had fallen behind. Answers become tickets here. A ticket is handed to a session
only between the user's UATs: the work underway finishes, the user plays it, and meanwhile the next
tickets go out. So nothing here is being built unless it is under "Underway". How the interview
is run and the tickets handed out is in [`the-consultant.md`](the-consultant.md).

Each ticket says what the user decided (their words where they matter), what to build, where it lives,
and which questions file it settles. When a ticket is handed out it moves to "Underway" with the
session's name; when it lands, its summary goes to the handoff log and it is deleted here.

New orders in any ticket go to the lexicon and the fixture, with their Jev verb and model kind queued
in `docs/review/rerecord-queue.md`. **One paid re-record runs after the new-order work is built**
(the user, 2026-12-11), on the user's approval of the spend.

## Underway (handed out 2026-12-11)

Each session sends the main session a note when its list is done, and stops there for the UAT.

### first-command (worktree `first-command`)

1. Powder: every ship holds powder for 80 rounds a gun, shot of every kind untracked; the working-up
   exercises keep the Port Admiral's allowances. *Landed.*
2. S6, the crew sized for the brig: the speed keeper and the hands' times. *Landed.*
3. The master's close work: against an armed enemy he closes on her quarter, out of her raking arc;
   against anything else he brings her on the beam (Q8). A sail order during a close or chase keeps
   it (Q9). She astern and coming on: he lets her come when he holds the gauge, turns toward her when
   he does not (Q6). *Q8 landed; Q6 and Q9 landing.*
4. Keeping station on a ship lost in fog: "I've lost her in the fog, sir", steering for her reckoned
   place by the ship's book.
5. Intercept: a remark when the meeting point is dead to windward, then beat up; "She's drawing ahead
   of us, sir" when no meeting point remains, keeping the chase.
6. New orders: "take the weather gauge", "keep her on our beam", "cross her stern and rake her".
7. The rudder's drag, with a stall near 35°, and the helmsman's dampener: small corrections within a
   band move slowly, a large change of demand swings fast. With it, pitch shakes the wind out of her
   sails in a head sea, and pitch follows the encounter period. The sail tables regenerated once for
   all of it (agreed with balance).

8. Handed out 2026-12-11 while the user is away, after the list above: T6 (engage closes to gun
   range on her quarter) and T8 (separate stops at signal range; a helm order belays every master's
   order).

### convoy-orders (worktree `convoy-orders`, plan `the-convoy-orders.md`)

1. Firing under no colours asks first, as under false ones; the letter treats it the same. *Landed.*
2. A second ruse that fails keeps the time the first bought, and is told. *Landed.*
3. The bell named only when struck. *Landed.*
4. Lay a struck merchant aboard from the sloop (she is hailed to get under way first). *Landed.*
5. The jolly boat: the cutter's class with a drag along her keel, drawn at 16 ft, five men and a prize
   crew of three. *Landed.*
6. A gun to leeward (friendship) or to windward (a challenge), a ruse against the private signal.
   *Landed.*
7. Repairs by order, through the work parties: each officer begs for hands, surplus men first, then
   the guns (the first lieutenant says so) or the topmen (the master complains). *Landed* (the
   sailmaker's asking and a god-view list of repairs: T7, landed).
8. Escorts press a beaten or slack sloop; taken, a court martial: acquitted if she fought, the stain
   "lost his ship"; dismissed if not. *Landed.*
9. The convoy judges the sloop by what it sees, in fog too; searching in fog by character. *Landed.*
10. Escorts retake prizes. *Landed.*
11. Coded captains use the chase guns; the gun-brig gets a bow chaser; the retreat returns the chase
    guns; research on where chase guns stood, and bow guns on an open deck unworkable in a heavy head
    sea. *Landed.*
12. The wreck: "save the wreck" and "cut away the wreck" with more hands; pounding alongside in a
    seaway of 2 m or more holes her. *Landed.*
13. Towing: the hulk rule (unmanned, or manned with neither sail nor rudder); the master allowing for
    a tow (agreed with first-command); tow by signal; the cutter in tow; the first lieutenant offering
    a tow. *Landed.*

### balance (worktree `balance`)

1. Storm sails with their own plans for a gale.
2. Spare-sail times by crew quality (crack about 8 minutes a topsail, average about 17).
3. Fewer spares in the lugger and chasse-marée, none in the merchants.
4. The French bend new sails in action by their captain's judgement.
5. "Get the spare topsails up" before action, offered by the first lieutenant.
6. Hauling off to refit, suggested by the first lieutenant; the coded captain does it too.
7. The research's times for knotting rigging, and the saving hove to (agreed with convoy-orders).
8. Fewer dice in the grapnels (the hoy's way on, the-smart-way.md). *Landed*: par's boarding time
   after "Alongside" 110 to 170 s (mean 133, from 148); the intercept still does not beat par at
   every seed, because its long boardings lie more than 4 m off: the close work, not the dice.
9. Par hidden everywhere: used for grades and letters, never shown as a number. *Landed*: the master
   says "Smartly done, sir", "A fair time, sir, though it can be done quicker" or "Slow, sir".

## Queued: to hand out after the next UAT

**Handed out 2026-12-11 while the user is away** (the user: as much as possible finished for a UAT of
the first command), each to follow its session's list above: T6 and T8 to first-command, T7 and T14 to
convoy-orders, T13 and then T12 to balance. They stay here until they land. T9 and T10 are done
(main session); T15 is what T10 left (landed by balance as a fix to the officers' words). T11's
command re-record ran and landed on 2026-12-11; its opposing-captain half is not approved. T12 waits
on first-command's rudder drag (task 5), held until after the UAT.

### T4. A setting to steady the pitch in the deck view (captains-view)

The user (2026-12-11, evening-questions pitch Q3): wanted. The deck view pitches the ship under the
captain's eye as it rolls her; a setting steadies it, as the glass is steadied. The deck page
(`tools/deck`). Hand to the captains-view session.

### T5. "What's our position?" from the master's reckoning (captains-view)

The user (2026-12-11, overnight question 20): the master answers on deck from his dead reckoning
(`src/orders/dead-reckoning.ts`): by account so many miles and a bearing from a known point (the
convoy's first sighting, or Ushant), and the latitude and longitude by account. An ask subject, read
by the lexicon; Jev and the model queued for the re-record. Hand to the captains-view session.

### T6. "Engage" closes to gun range first (first-command, with the close work) *Landed.*

The user (2026-12-11, overnight "small things"): "engage means attack and fire at will, but if outside
of gun range would also mean 'close to gunnery range' then turn to fire. Closing, as per another
conversation, means try to close on her quarters to prevent being raked while approaching." So
"engage the Vigilante" and "attack her": fire as they bear; if she is beyond the guns' reach, the
master closes her by the close order (on her quarter, out of her raking arc) to gun range, then turns
to bring the broadside to bear. "Fire at will" alone stays fire as they bear. The other seven defaults
in that list stay as built (the user, 2026-12-11).

### T7. The sailmaker asks for hands, and the repairs in the god view (convoy-orders) *Landed.*

Left over from the repairs by order: the user asked that "the carpenter or an officer or sailmaker
notices and begs for more crew"; the carpenter and the boatswain do, the sailmaker does not yet. And
a god-view list of the repairs in hand, with the men at each.

### T8. "Separate" with no distance stops where signals can be read (first-command) *Landed.*

The user (2026-12-11, keeping-station.md's defaults): "Separate should be separate to a distance where
signals can still be read by glass." Today "separate from her" with no distance goes on until another
order. With no distance it stops at the farthest range at which her flags can be read by glass in the
weather of the moment (the rule of sight, `clarity()`, and the signal ranges in
`docs/references/`), and keeps station there. Also, his words: "Helm order belays strategies like
'make for' or 'separate' and other commands like that." Check that a helm order belays make for, the
chase, intercept, separate, close and keep station alike, and make it so where it does not. Closing
with no rate stays as built (easing from three cables, station kept at one).

### T15. The first lieutenant's coded rule: a ship nearly in irons under plain sail

From T10 (done 2026-12-11): the one label the coded rules do not agree with is the user's "raise" for a
ship lying in the wind's eye at about a knot under plain sail, forty minutes into windward and leeward
(`wl-master@2400.5` in `test/fixtures/lieutenant/situations.jsonl`; the coded rule finds nothing to
raise). A gap in the coded rule: she should be raised, by the master as a matter of sail if that suits
the roles better (`src/orders/officers.ts`, `lieutenant.ts`). Any session; small.
*Landed 2026-12-11 (balance), as a fault in the description, not in the rule:* at `wl-master@2400.5`
the master was tacking (at "mainsail haul", in stays at a knot, a normal tack), but the situation said
only "In the wind's eye, making about one knot, under plain sail", which reads as a ship stopped head to
wind. A coded rule raising that would have the first lieutenant interrupt every tack. Now a tack or wear
in hand is said with its stage ("Going about, at mainsail haul, in the wind's eye, ...";
`src/present/situation.ts`). The corpus fixture keeps the old words until it is regenerated with the paid
runs (T11): Jev's recorded answers are keyed by the words. **For the user then:** relabel
`wl-master@2400.5` and `triangle-master@1200.5` (also a tack) from the true description. Also found:
regenerating the corpus now would drop four labelled situations (`wl-finish-early@929`, `@1109`,
`bring-to-drift@197.5`, `@377.5`), whose moments other changes have moved.

### T11. The paid runs, together (the user's approval of the spend at the time)

The user (2026-12-11): one paid session after the new orders land.
1. The command re-record: every item in `docs/review/rerecord-queue.md` (13 or more), the Jev verbs
   and model kinds added, `./scripts/test.sh live`, then `./scripts/test.sh command` green offline.
2. The opposing captain's live mind (`the-opposing-captain.md`, P7 and P10), "with the re-record":
   the corpus through Jev both ways (634 requests, a few cents) and Claude where Jev is unsure (a few
   dollars), then the paid matches (a dollar or two a pairing).

### T12. The master balances a sound ship, and lee helm sooner (balance, after the rudder's drag)

The user (2026-12-11, balance Q1 and Q3). Once the rudder's drag has landed (first-command's task 7),
the master's balance rule acts on a sound ship carrying much helm too, not only a damaged one, and is
measured with the drag in place. He acts on lee helm sooner (about 8°) and lets a little weather helm
stand (up to about 15°), as the period preferred. Every level moves a little; the golden hashes and
par change.

### T13. A holed sail shifted by order (balance)

The user (2026-12-11, balance Q12): the captain may order a holed sail shifted for its spare ("shift
the fore topsail"). The master never does it himself: holed sails stay bent until they split, as in
the period. A new reading of the bend order; queued for the re-record if it needs a new intent.
*Landed 2026-12-11 (balance): no new intent; a holed sail named is shifted (`orderBend`).*

### T14. "Fire the bow chasers": the chase guns alone (convoy-orders or whoever has the chasers) *Landed.*

The user (2026-12-11, chasers Q6): its own order. The chase guns fire as they bear while the broadside
holds its fire, loaded, for when she yaws. Today it is read as fire as they bear with every gun. Its
Jev verb and model kind are queued for the re-record (T11).

### Settled with no work (2026-12-11)

- Overnight Q1, the prizes' ports: fixed bearings are good enough.
- Overnight Q2, the keep-distance signal: a private number in the prize master's orders, as built.
- Overnight Q3, the course pendants: not drawn.
- Overnight "small things", seven of eight as built (the eighth is T6).
- Evening towing Q2: the parting line as built.
- Balance Q6: bending hove to stays 0.8 of the time. Balance Q11: the master asks at once in a fight.
- The wreck's drag: as built. The chase guns' shifting time: 3½ minutes for a long 9, as built.
- `docs/review/alongside-wording.txt`: every line kept as built; the file can be deleted. A line that
  jars in play becomes a ticket.
- The hoy's intercept: left as it is (T9 makes the docs say so).
