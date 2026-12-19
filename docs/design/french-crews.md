# French crews, not perfect

**Status:** plan, 2026-12-18 (batteries worktree, ticket T98). Direction: the user, passed on by the coordinator
(define-captain-chart-design): "Crews, not perfect. Misjudged tactics a bit but not suicidal. I think poor seamanship
execution, not poor captain's tactics is the fault that I've read in historical accounts of the English beating the
French time and again." The ticket: French gun crews in 1796 slower to load and less accurate than ours, slower and
less sure in sail handling, tacks and wears, each by the ship's drawn character (ESTIMATES, sourced in a research note
where the period gives figures); their captains' tactics stay sound, with a small chance of a poorer choice and never
a suicidal one; their awareness left as it is.

## What is there now

- **Every French escort has an average crew,** the same as the Pelican's (`AVERAGE_CREW`, 0.5 in each figure): the
  first command's `createFirstCommand` gives them none of their own.
- **The crew's figures already drive the work** (`CrewSkill` in `src/ship/types.ts`):
  - `gunnery` (else `training`): the round's time (`drillPace`, 160 s for a long 18 at 0, 120 at 0.5, 70 at 1), the
    spread of each shot (`shotSpread`), how far the gun captain misjudges the range (`estimateFor`), and how the
    coded captain weighs his own guns against ours (`captain-rules.ts`, `BELIEVED_GUNNERY`).
  - `training`: the pace of every sail job, bracing in a tack and wear (`handling` in `src/sailing/modifiers.ts`),
    the helmsman's wander, how long casting loose and bending a sail take, the boatswain's rig work.
  - `seamanship`: how close to the wind her square sails stand. `master`: the trim of her sails.
- **The imperfect captain** (`the-imperfect-captain.md`) gave the French captains errors of judgement by their drawn
  character (the range by eye, slowness to act) and the occasional missed stay: one tack in seven mishandled for every
  French captain alike (`STAYS_MISHANDLED`), "not by his character" (its decision 5).
- **His tactics** are already sound with a small spread: with a character he takes the rules' choice three times in
  four and otherwise one of the sound plans (`weighedAnswer`, `soundPlans` in `captain-rules.ts`), never a plan the
  rules bar. Left as it is.

## What is built

1. **The research note** (`docs/references/french-crews.md`): what the period says of French crews in the 1790s
   at the guns and the sails, quoted with pages, and which figures are ESTIMATES for want of a number.
2. **Each French escort's crew drawn** (`drawFrenchCrew(rng)`, `FRENCH_CREW_BOUNDS` in `src/ship/crews.ts`),
   evenly within bounds, from dice of its own (`seedFor(world.rng, "<id>:crew")`), so no other draw in the game
   moves. ESTIMATES, to be set against the note:
   - `gunnery` 0.05 to 0.35: a long 18's round in about 155 to 130 s against our 120, the shot spread and the range
     misjudged more in proportion.
   - `training` 0.2 to 0.5: sail jobs and the bracing in stays at 0.76 to 1 of our pace; the helm wanders more (the
     period judges French sail handling both ways: the note).
   - `seamanship` 0.45 to 0.65 and `master` 0.4 to 0.6: her officers know their work (the user: the fault was the
     execution, not the captain).
   Everything that reads the figures follows with no new code. The merchants' crews are left as they are (their
   masters have their own model, `the-merchant-masters.md`).
3. **Tacks mishandled by the crew:** the share of tacks mishandled (the spanker left, as built) goes by her
   `training` (`staysMishandled(training)`): a quarter at 0.1, one in seven at 0.3 (today's figure, so the middle of
   the draw is as now), one in twenty at 0.5 (ESTIMATES). Our own ship and every captain without a drawn crew are as
   before.
4. **The god view shows each crew:** the vessel's panel gives its four figures and its round's time, so a UAT can
   see why the Vigilante's fire is slow.
5. **Tests, then the measures:** the tests whose seeds move are moved, each with its history; the fair fight is
   measured over 20 seeds, ruse and straight, in real damage (T97's step 6), alone and with T97's changes.

## Tests (test-first)

- The drawn crew lies within its bounds, the same at the same seed, and differs between the Vigilante and the Furet.
- At a seed, the Vigilante's long 6-pounders are served slower than they would be by an average crew, and each shot's
  spread is wider.
- The share of tacks mishandled: a quarter at 0.1, a seventh at 0.3, a twentieth at 0.5; over many drawn tacks of a
  crew at 0.1 more are mishandled than of one at 0.45.
- Golden check: every scenario but the first command and its pieces plays unchanged.

## Decided here (for the user to overrule)

1. The bounds above: ESTIMATES. The model's slowest crew (`gunnery` 0) fires a round in 160 s, a third slower than an
   average one. The popular claim of two or three British rounds to one French (the First of June, Trafalgar) is not
   traced to a period source (`docs/references/gunnery.md` 4.1) and is for fleets, not a coastal escort; the drill
   table is not extended below it.
2. Only the French escorts are drawn. The sham fight's *Circe* keeps her raw crew (`RAW_CREW`), and our own ship her
   average one.
3. Their tactics and their awareness are left as they are (the ticket's item 2).
