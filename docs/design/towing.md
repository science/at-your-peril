# Towing: a sketch of a plan

**Status:** a sketch, not a plan (2026-12-08). On the roadmap, not scheduled, no go-ahead. It
records what the user asked for and what a plan would have to settle. Nothing here is built.

**The history below is from memory and is not yet sourced.** The first step of a real plan is a
research note in `docs/references/` (as `ships-boats.md` is for the boats), and every figure here
is to be replaced from it.

## What it is for

The game has one way to get a boat back: heave to, bring her under the lee, hoist her in
(`recovering-the-boat.md`). The period had another, used all the time: take her in tow astern and
keep sailing. And towing was not only for boats. Ships towed ships: a prize, a consort dismasted
in action, a ship becalmed (by her own boats), a ship to be got off a lee shore.

The user's direction (2026-12-08):

- **Small boats and full-sized ships can both be put in tow, with highly variable effects and
  challenges.** One model should cover both, with the difficulty coming out of the sizes, the
  weather and the state of the vessel towed.
- **A ship that can still steer, or still set some sail, is easier to tow than a disabled hulk.**
  Both were done in the period, and often.
- **The officers offer the tow where it is an answer.** When the boat is recalled with way on the
  ship, the master asks: "Shall I heave to, sir, or will you have the first lieutenant put a tow
  on her?" When she is ordered hoisted in with way on, the first lieutenant may offer the same:
  to take her in tow instead of hoisting her in.

## What was done in the period (to be sourced)

- **Boats towed astern.** Routine. A boat likely to be wanted again was veered astern on a
  painter (her own bow rope) or a longer tow rope, not hoisted in. Before action the boats on
  the booms were often got out and towed, because a boat on the booms is splinters waiting for a
  shot; and in a chase or in heavy weather boats in tow were cut adrift or lost
  (`ships-boats.md`, section 5, has two sourced cases: Steel 1794, and the *Shannon* cutting her
  boats adrift in the chase of July 1812).
- **Boats towing ships.** Routine in a calm: all the boats ahead on one tow line, the men at
  the oars, to move a ship a mile or two, turn her head, or bring her broadside to bear. Steel
  has disabled ships towed out of the line by the boats of the fleet (`ships-boats.md`).
- **Ships towing ships.** Routine after an action. After Trafalgar frigates and the less damaged
  ships of the line took the dismasted ones and the prizes in tow (from memory: the *Naiad* the
  *Belleisle*, the *Neptune* the *Victory* to Gibraltar, the *Euryalus* the *Royal Sovereign*).
  The signal books carried signals for taking a ship in tow and for casting her off. So the
  user's belief is right: both a ship under command and a hulk were towed as a matter of course.
- **And it failed, in weather.** In the gale after Trafalgar tows parted again and again, some
  prizes were cast off and lost, and ships towing were themselves endangered. A plan should make
  that the hard end of one scale, not a special case.

How it was done, in outline (each point needs a source):

- **The tow rope** was a hawser or one of the ship's cables, led from the stern of the towing
  ship (out of a stern or gunroom port, made fast to the mainmast or the bitts) to the bows of
  the tow (in at a hawse hole, bent to her own cable or made fast to her bitts or foremast).
  Long, so that its weight hangs in a curve and takes up the jerks.
- **Passing it** was the dangerous part: by boat; by ranging close to windward of the tow and
  heaving a line; or by veering a line astern on a buoy or cask for her to pick up.
- **A tow that can steer follows.** One that cannot, yaws (swings her head from side to side),
  sheers out on the quarter and brings the rope up with a jerk. A tow with sail to set can take
  much of her own weight.
- **The ship towing is hampered:** slower, slow to answer her helm, and she will hardly tack with
  a tow; she wears instead, in a wide circle, and must keep the rope out of her own rudder.
- **A boat in tow** is the easy case, with its own dangers: towed too fast or in a sea she
  swamps or surges up under the counter (the overhang of the stern); she wants a hand in her to
  steer, or a long enough rope to ride clear.

## What the game would model

One relation between two vessels, `tow`, with these parts. Sizes run from a 25 ft cutter behind
a frigate to a frigate behind a frigate.

1. **The rope:** its length, its strength for its size, and the strain on it. A coded strain
   from the two vessels' speeds and the tow's resistance; it parts over its strength, more
   easily when jerked (the tow yawing, a sea running). It can be cast off from either end.
2. **The drag on the ship towing:** the tow's resistance at the speed towed, taken off the
   ship's drive in the sailing step. Nothing for a cutter behind a frigate; a third or a half of
   her speed for a frigate towing a frigate.
3. **The helm of the ship towing:** a force at the stern from the rope's direction. It steadies
   her on a straight course and opposes a turn. Tacking with a ship in tow is likely to miss
   stays; the master says so before he tries, as he does now for any tack he doubts
   (`out-of-irons.md`).
4. **What the tow can do for herself,** by her state:
   - a boat with a hand at the tiller: follows;
   - a ship with her helm manned: follows, and yaws little;
   - a ship with sail she can set: carries part of her own weight (her own drive is hers);
   - a hulk (no helm, no sail): yaws, sheers, and jerks the rope.
   This is where "a ship with con control or sail control is easier" comes out of the model
   and is not a rule on top of it.
5. **Getting the rope across,** as a piece of work with stages and a chance of failure, like
   hoisting a boat: by boat, by heaving line from close to windward, or veered astern on a buoy.
   Each wants the ships near each other and slow, and the sea decides how often it fails.
6. **The limits:** a boat in tow swamps over a speed that falls as the sea rises; a rope parts;
   in action a boat in tow may be hit or cut adrift.

## The orders, and what the officers ask

Every order goes through the parser (`command-system.md`), so each of these needs its intent,
lexicon frame, fixture lines, Jev verb and model kind, and a paid live re-record:

- "take the cutter in tow", "veer the cutter astern", "tow the cutter";
- "take the [vessel] in tow", "pass her a tow", "send a hawser across";
- "cast off the tow", "cut her adrift";
- "hoist in the cutter" from the tow: she is hauled up under the lee first.

The officers' questions change, as the user asked:

- **The master, at the recall with way on:** "She'll not come alongside with this way on, sir.
  Shall I heave to, or will you have the first lieutenant put a tow on her?" This is a question
  with two proposals. The officers' questions today take yes or no to one proposal
  (`Inquiry.proposal` in `src/orders/officers.ts`); the plan must add a question that offers
  two, each named in the reply ("heave to" / "the tow"), with yes meaning the first.
- **The first lieutenant, at "hoist in" with way on:** "Shall I wait until the way is off her,
  sir, or veer her astern in tow?"
- **A boat can take a tow from a ship with more way on than she can be hoisted at:** she comes
  up on the lee quarter at the ship's own speed and takes the line there. The plan must set that
  limit (a first guess: four knots), which becomes the third figure beside the two knots for
  coming alongside and the knot and a half for hooking on.

## What a plan must settle first

1. **The research note,** with sources: Boyd, Brady, Luce and Totten for the seamanship (all
   already used for the boats), the Trafalgar logs and dispatches for ships towing ships, the
   signal books for the signals, and figures for hawser sizes and strengths.
2. **Whether the boat comes first.** Recommended: yes. Step 1, the cutter in tow (rope, limits,
   the two questions above), needs no physics beyond a vessel held at a point astern, as a boat
   on her boat rope is held now (`holdBoat` in `src/orders/boats.ts`). Ships towing ships need
   items 2 to 5 above and belong with or after milestone 2, when there is a second ship that can
   be disabled or taken.
3. **How far the rope is physics.** A spring between two bodies stepped at half a second can
   ring or blow up. A coded strain (item 1) is the safe first version; the plan should say what
   a fuller one would buy.
4. **Who commands the tow.** A prize has a prize crew and an officer (a commander, in
   `people-aboard.md`'s terms); a hulk may have nobody. The officers' voices and the fog of war
   follow from that.
5. **What it is for in play:** bringing a prize home, saving a consort, the boats towing in a
   calm, a boat kept in the water before action. Each is a scenario to write and a par to set.
