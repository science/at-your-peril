# Bow and stern chasers, laid on the pitch

**Status:** built 2026-12-11 (see "As built" at the end). The user's go-ahead in the evening run of 2026-12-10 ("bow/stern chasers are important
for the long term play so we need those to work eventually ... try to keep it simple"). The roadmap's
entry "Bow and stern chasers, laid on the pitch" is the brief; the pitch is built (`pitch.md`).
Questions for the user: `docs/review/evening-questions.md`, "Chasers".

## Today

Every gun is a broadside gun: it bears within 25° of its beam (`bears` in `src/orders/firing.ts`)
and is laid on the roll (`windowIn`). No ship can fire ahead or astern. The brig-sloop's two long
6-pounders, listed as "bow chasers", stand in the foremost broadside ports and fire on the beam.

## The model (simple on purpose)

1. **Which guns.** Each class lists the guns it may shift to a chase port and which port
   (`ShipClass.chasers`): the gun's id and `"bow"` or `"stern"`. Long guns only: a carronade on its
   slide was not shifted. The figures are in `docs/references/chase-guns.md` (period practice,
   ESTIMATES where no source gives them):
   - the Apollo: her two forecastle long 9s to the bow ports, her two quarterdeck long 9s to the stern;
   - the Thames: her foremost pair of long 12s to the bow, her aftermost pair to the stern;
   - the Albatross brig-sloop: her two long 6s to the bow;
   - the lugger, the chasse-marée and the gun-brig: none (a question).
2. **Shifting takes time.** "Shift the guns to the bow ports" moves the listed guns: each run in if
   out, then hauled forward or aft by its crew with tackles, then loaded and run out at the chase
   port. The time is the gun's weight at 8 s a hundredweight (ESTIMATE: about 3½ minutes for a long
   9, 2¼ for a long 6), shortened by the gun crews' training like the rest of the drill. It needs
   the ship cleared for action. "Return the chasers" takes them back the same way.
3. **Where a chase gun stands and what it bears on.** A bow port is a metre abaft the stem at
   waterline length, a little to its side of the stem; a stern port half a metre inside the stern,
   at the counter. It bears within its carriage's training (25°) of right ahead or right astern.
   Its sill is its deck's.
4. **Laid on the pitch.** Pointing along the ship, it rises and falls with her pitch (`pitchAt`),
   not her roll; the heel tilts it sideways and is left out. The gun captain fires as the bow (or
   stern) passes level, for the hull, or as it passes level rising, for the rigging, the moment
   found in the step the same way the roll's is. His error in the moment carries the pitch's rate
   into the elevation, as the roll's does.
5. **Fired at will only.** Under "fire as they bear" a chase gun fires when ready and bearing and
   within reach, as a broadside gun at will does. A broadside never includes a chaser, nor does a
   side's run-out or housing count it. The shot in flight, the rulings and the raking need nothing
   new (`raking-fire.md`): a shot fired ahead enters the chase's stern and rakes her.
6. **Not in the sham fight.** The Port Admiral's orders forbid chase guns (the guide says so
   today): in an exercise the first lieutenant refuses, "The Port Admiral's orders are that we fight
   with our broadsides, sir."
7. **The order** is one order on deck, `chasers` (`DeckIntent`), with `port: "bow" | "stern" |
   "back"`, read by the lexicon ("shift guns to the bow ports", "man the bow chasers", "run out the
   stern chasers", "return the chasers"). Its Jev verb and model kind wait for the paid re-record.
   The first lieutenant answers, and says when the guns are run out at their new ports.
8. **Other ships** may shift theirs by the same function; the coded captain does not use them yet.

## Steps, test-first

1. The research note and the class lists (`test/ship/chasers.test.ts`: every listed gun exists, is
   a long gun, and each port's guns pair across the deck).
2. Shifting (`test/orders/chasers.test.ts`): the guns run in, shift, load and run out at the port
   after their time; refused not cleared, in an exercise, or with none listed; returned.
3. Where they stand and bear: a chase gun at the bow bears on a ship right ahead and not on the
   beam; its broadside fellow does the reverse.
4. Laid on the pitch and fired: under "fire as they bear", a ship right ahead is fired at by the bow
   chasers only, at moments when the bow passes level; in a smooth sea at once; its shots fly ahead.
5. The words, the help and the guide; the queue for the re-record.

## As built (2026-12-11)

All five steps are built, test-first (`test/ship/chasers.test.ts`, `test/orders/chasers.test.ts`).
What differs from the plan, and what was found:

- **Where it lives:** `src/orders/chasers.ts` (`chasersFor`, `chasePortAt`, `chaseBears`,
  `pitchRaised`, `shiftChasers`, `stepChasers`); `GunState.chase` and `GunState.shifting`;
  `ShipClass.chasers` (`ChaseMount`), left out of the sail table's fingerprint so no table goes
  stale. `stepGuns` calls `stepChasers` first and skips a gun being shifted; a chase gun's port is
  never awash and no wreck masks it (both questions).
- **Firing** (`firing.ts`): `portAt` and `bears` read the chase port; `ready` waits for a shift;
  broadsides and the side loop leave chase guns out; a new loop under "fire as they bear" fires each
  port's guns at the moment found by `pitchWindowIn`, the roll's search applied to the pitch. In
  `fire`, a chase gun's sill is its deck's, its tilt is 0 (the heel left out), and its moment error
  is read from the pitch. Each chase gun's shot is recorded as its own `ShotsFired`, with its side.
- **Refusals:** in any exercise (the sham fight and the rest of working up), not at quarters, not
  yet cleared, no guns listed for that port, and the guns there already. "None" is checked before
  quarters, so a ship with no stern chasers says so whatever her state.
- **Measured:** the Apollo's long 9s are 26 hundredweight, so 208 seconds (3½ minutes) to shift at
  an average crew's pace, scaled by the gun drill's pace; the tests then allow two minutes for
  loading and running out, which was enough (not timed closer). In a sea of 3 metres every chase
  shot in the test was fired within 0.3° of the bow passing level.
- **The god view:** a chase gun is drawn at the bow or the stern, its muzzle along the ship, with
  a ring while it is being shifted (`GunFrame.chase`, `GunFrame.shifting`).
- **Not built then (2026-12-10):** the coded captain did not shift or use chasers; beating the retreat
  left a shifted gun at its chase port; "fire the bow chasers" was not an order of its own; the
  lugger, chasse-marée and gun-brig had none.

### As built, the second pass (2026-12-11, the-convoy-orders.md step 11)

- **The research** (`docs/references/chase-guns.md`, "A sourced pass"): bow chasers stood on an open
  deck in sloops, brigs and a frigate's forecastle, firing through ports in the bulwark by the head.
  Bridle ports, the "main-deck chase-ports", belonged to covered gun decks: every ship of the line's,
  and a frigate's main deck under the forecastle. Lower ports were shut in a heavy sea.
- **Where they stood** (`ChaseMount.under`): the Thames's bow guns stand at bridle ports (`under:
  true`). Every other bow chaser stands on an open deck.
- **The arcs** (`chaseBears`): a bridle port's gun bears within its training of right ahead. An open
  deck's gun bears about a line 20° to its own side, so from 5° across the stem to 45° on its own bow.
  Stern ports bear about right astern, as before.
- **The sea** (`chaseHindered`): an open deck's bow chaser cannot be worked in a sea of 2.5 m or more
  coming from within 60° of the bow. A bridle port is shut in a sea of 2 m or more from any quarter
  (ESTIMATES). They do not fire. Ours, the first lieutenant says so once, until the sea eases:
  "The sea's coming green over the bow, sir: the bow chasers can't be worked." Stern chasers are not
  hindered.
- **The gun-brig** has her foremost larboard long 6 listed for the bow. The lugger and the
  chasse-marée have none. Her sail table is unchanged, as chasers are left out of the fingerprint.
- **The retreat** (`returnChasers`, called by `beatRetreat`): every shifted gun is hauled back to its
  broadside port in the time a shift takes, then secured. This holds for ours and for a coded
  captain. Ours is answered "Beat the retreat, aye aye, sir. The chase guns go back to their ports:
  N minutes."
- **The coded captains** (`chaseWanted`, `workChasers` in `routines.ts`): only in a chase, with both
  ships running the same way (headings within 60°), she between three cables and his long guns'
  reach. With her within 30° of his bow, he shifts to the bow; within 30° of his stern, to the stern.
  He keeps a port until she draws 75° off its line or turns that far across his course, then shifts
  back. While a port is in use his guns are laid on her rigging. Never in an exercise, so the sham
  fight and working up are unchanged (golden unchanged).
- **Found:** the first version shifted the chasers in a close fight whenever she lay within 30° of
  the bow. That took a gun out of the broadside for minutes. A chase is now required, both ships
  running the same way. Over twelve seeds of the first command's straight fight in real damage,
  closing the gun-brig bow-on, the sloop is taken in about ten with the chaser and without it. The
  chaser changes which seeds are lost, not how many. That plan seldom brings our guns to bear while
  she rakes us. It is a question for the user ("Questions for the user" in the-convoy-orders.md).
- **"Fire the bow chasers"** as an order of its own is ticket T14.
- **The re-record:** the `chasers` intent's Jev verb and model kind are queued in
  `docs/review/rerecord-queue.md`.

## As built, ticket T14 (2026-12-11, convoy-orders worktree)

"Fire the bow chasers" is its own order: `{ kind: "fire"; how: "chasers"; port?; target? }`.
- `fireChasers` sets `GunsState.fire = "chasers"` and `chasePort`. Only the chase guns at that port, or at
  every chase port, fire as they bear; the broadside guns hold, loaded.
- It is refused when no gun is shifted to that port: "No guns are shifted to the bow ports, sir."
- Under false colours the first lieutenant asks first, as for any fire.
- The status line says "firing the bow chasers at ...".
- Queued for the re-record. Tests in `test/orders/fire-chasers.test.ts`.

## As built, the lugger's stern guns (T171, 2026-12-21, cheer-doubt)

- **The lugger** has her aftermost pair of French long 6s listed for the stern (`docs/references/chase-guns.md`, "Luggers
  firing astern": thin evidence, one direct account). About 2½ minutes to shift at an average crew's pace, and they are then
  off her broadside, one from each side.
- **A captain who is running** (`Captain.windward`, `chaseWanted`'s `running`) wants them there whenever his enemy lies within
  30 degrees of right astern, at any range and whatever her heading, and keeps them until she draws 75 degrees off it. The
  least range of three cables is for a captain who may yet fight his broadside; she has no such fight.
- The same guns now serve a lugger's captain in any chase by the older rule (the second pass, above).
