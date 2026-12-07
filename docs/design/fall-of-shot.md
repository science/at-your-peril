# The fall of shot: the gun captains' table, and laying by where the shot falls

Status: **built** (2026-12-06). Approved with every recommendation, and decision 3 changed by the
user (blank powder is corrected too, by the umpires' call). It amends gunnery (`gunnery.md`) after
D5 and before D6, Broke's cask. Steps F1 to F5; how each came out is in "As built" at the end.

## Why

The user asked, after D5, why carronades all fall short. They do because the gun captains lay by
Adye's printed range table, while the shot flies by the D5 model, which follows Douglas's
measurements. Adye's table overstates the carronade's range. A 24-pounder carronade laid for 500
yards at 1 degree first grazes at about 317. The error is the same for every shot and nobody ever
corrects it. That is not how guns were fought.

The user's decisions (2026-12-06):

1. **Skilled gun crews know where their shot falls** at a given elevation and charge. The table a
   gun captain lays by is the true one: it is worked out from the flight itself.
2. **Officers misled by the printed tables** (Douglas's real complaint: a captain opening fire with
   carronades beyond their reach) are left out for now. That item goes to the skills plan, as a
   failing of a less skilled officer of the quarters (`ships-company.md`, section 2).
3. **Gun crews watch where their shot falls and adjust**, for every gun at every range, when they
   can see it. Visibility is perfect for now. When gunsmoke, fog or something in the way is
   modelled, a fall that cannot be seen teaches nothing, and the crew's estimate stays as it was.
   That is a roadmap item (`roadmap.md`, cross-cutting work).

## What changes, in brief

- **The table.** Each gun captain lays by a table worked out from the D5 flight model for his gun,
  his shot and his gun's height above the water. With no other error, the shot grazes where he
  meant it to. Adye's tables stay in the code only as the printed record: the tests that check the
  flight against the period's figures still use them, and the skills plan will use them later.
- **The estimate of the range lasts.** Today each shot draws a fresh misjudgement of the range.
  Correcting from the last shot would then be pointless, because the next shot's error has nothing
  to do with it. Instead, a gun captain makes one judgement of the range when he first lays on a
  target. He carries it forward as she closes or opens, and corrects it from where his shot falls.
- **Watching the fall.** After each shot, its fall is seen: the splash where it first met the sea,
  or the strike on her. The gun captain judges by eye how far short or over it fell of the point he
  aimed at, and how far left or right. He takes part of that error out of his estimate for the next
  round. A well-drilled crew corrects more and judges the fall better.
- **A broadside is corrected as a whole.** Twenty splashes rise at once, and no gun captain can
  tell which is his. The officer of that deck's quarters watches the broadside's fall as a whole
  and orders every gun of the deck laid higher or lower, and the captain hears it: "Short, sir. I've
  told them to give it more elevation."

The flight, the strikes and the random errors of each shot (D5) do not change. Every scenario plays
as before, because none of them fires a gun (the golden check proves it at each step).

## The model

### The gun captain's table (F1)

- `src/ballistics/table.ts`, beside the flight it is worked out from. For a gun kind, a shot and a
  height, it flies the shot at each elevation from 4 degrees down to 9 up, every quarter of a
  degree (`grazeOf` from `flight.ts`, in still air). It keeps the first graze of each, and
  interpolates between them both ways: elevation to graze, and graze to elevation. The table is
  cached by gun kind, shot and height to the nearest 0.1 m, so each is flown once a game.
- **The charge.** In the game each kind of shot is fired with its own charge: a full charge for
  round, bar, chain, grape and canister, and the double shot's slower ball. So the gun kind and the
  shot together name the charge. A reduced charge, if one is ever added, becomes part of the key.
- `lay` (`src/crew/laying.ts`) takes its elevation from this table instead of from `elevationFor`.
  `Shot.reach` becomes where the captain's table says his shot grazes, before the shot's own random
  errors. The god view's "fall of shot (table)" layer then draws where he expects his shot to fall.
- Adye's tables (`RANGE_TABLES`, `grazeRange`, `elevationFor` in `src/ship/guns.ts`) are renamed as
  the printed tables (`PRINTED_TABLES`, `printedGraze`, `printedElevation`). Nothing in play reads
  them. The flight tests compare against them, and the skills plan's misled officer will use them.

### The estimate of the range (F2)

- Each gun's state (`GunState`, `src/orders/guns.ts`) gains `estimate`: the target it is for, and
  the gun captain's error as a fraction of the true range. The range he lays for is the true range
  times (1 + that error).
- His first judgement on a target draws the error once, with today's spread (`judgedRange`:
  5% plus 10% a thousand metres, larger for a less drilled crew).
- Keeping the error as a fraction means it stays with him as she closes or opens. He sees her
  grow or shrink, so a man who thought her a sixth farther off than she is goes on thinking so.
- He judges afresh when the target changes, or when the gun has not fired at her for five minutes
  (ESTIMATE).
- The line gets the same treatment. The estimate also holds a line correction: degrees to lay off
  the bearing of the point he aims at. It starts at zero. No one works out the lead a crossing
  target needs, so this is how a gun crew comes to aim ahead of her: by seeing their shot pass
  astern of her.

### Watching the fall (F3)

- **The first fall.** Each shot in flight (`InFlight`, `src/orders/shot.ts`) records its first
  fall: where it first struck the target, or first met the sea (a graze or a sink). A new event,
  `ShotFell` (significance 0), carries it, as `ShotStruck` carries a strike.
- **The miss along the line** is how far beyond or short of the point aimed at the shot fell:
  - short of her, from its first splash: the splash's range less hers;
  - reaching her, from the height at which it passed her against the height aimed at (her
    waterline, her upper works for grape and canister, her rigging when aimed high), turned into
    range by the angle the shot was falling at;
  - a strike on the part aimed at is no miss.
- **The miss across the line** is how far left or right of the point aimed at it passed her, as an
  angle.
- **Judged by eye.** The observer's judgement of each miss carries an error of 15% of the miss plus
  5 m, or 0.1 degree across (ESTIMATES, larger for a less drilled crew), drawn from the world's RNG
  when the fall is seen.
- **The correction.** The range estimate is reduced by a share `k` of the judged miss along the
  line; the line correction likewise across it. `k` runs from 0.3 for a raw crew to 0.8 for a crack
  one (ESTIMATE). Less than the whole miss is corrected on purpose. Each shot carries random errors
  of its own (D5), and a gun captain who corrects the whole of every miss chases the noise.
- **Firing as they bear**, each gun captain sees his own shot's fall and corrects his own estimate.
- **A broadside**: the officer of each deck's quarters sees the fall of that deck's guns together,
  takes the middle of their misses (the median, so that one wild shot does not lead the rest), and
  applies one correction to every gun of the deck. The deck's guns keep their own judgements of the
  range otherwise. The quarterdeck and forecastle count as one deck for this.
- **Seen, or not.** `fallSeen(world, observer, fall)` decides whether a fall can be seen. For now
  it always can. When smoke, fog, rain or darkness are modelled, it will say no, and an unseen fall
  teaches nothing.
- **Blank powder: the umpires call the fall** (the user's decision 3). Blank powder throws no ball,
  so there is no splash. But the umpires are the game's own device, and they see where every
  notional shot would have fallen. They tell the deck, and the gun captains correct from that
  exactly as from a splash. So there is one correction for ball and blank alike: the notional
  shot's fall is used as if it had been seen. The report names the umpire ("The umpire calls it
  short, sir..."). The umpires' call does not depend on what can be seen: when smoke is modelled,
  `fallSeen` hides a ball's fall, not the umpires' call.

### What the player sees and hears (F4)

- After a broadside whose fall was seen, the officer of the quarters reports the correction, in
  the routine way (normal auto-pause runs on):
  - "Short, sir. I've told them to give it more elevation."
  - "Over, sir. They're to lay them lower."
  - "Fair on her, sir."
  - A correction across the line: "...and to lay them further ahead of her."
- The fall of each gun firing as it bears is not reported; the guns are heard working.
- `status` says how the last broadside fell.
- **God view.** The Guns panel shows each side's gun captains' estimates: the middle error of their
  ranges and the spread, in per cent, and their line corrections. The inspector shows each gun's
  estimate. The "fall of shot (table)" layer marks where each captain expected his shot (the ring)
  and joins it to where it fell, so the correction can be seen shrinking round by round.

## Work breakdown (test-first)

1. **F1, the gun captain's table.** `src/ballistics/table.ts`; `lay` and `Shot.reach` use it; Adye's
   tables renamed as the printed tables. Tests: for every gun kind and shot, laid for ranges within
   its reach with no other error, the shot grazes within 2% of the range laid for; a 24-pounder
   carronade laid for 300 yards grazes near 300, not about 220; the high side's "over" and the low
   side's "short" (D4) still hold with the new table. D4 and D5 tests that compare with the printed
   table are moved to the new one.
2. **F2, the estimate that lasts.** `GunState.estimate`; one judgement for each target; fresh after
   a change of target or five minutes. Tests: two rounds from one gun at one target lay with the
   same fractional error; a new target draws a new one; the error stays a fraction as she closes.
3. **F3, the fall watched.** The first fall and `ShotFell`; the misses along and across; the eye's
   error; the correction, gun by gun firing as they bear, by deck for a broadside; blank powder not
   corrected by the umpires' call; `fallSeen`. Tests: with a moored target at 900 m, firing as they bear for six rounds,
   a crack crew's estimates close to within 5% and a raw crew's to within 15% (seeded); with the
   correction turned off, they do not close; a broadside short of her is corrected higher for
   every gun of the deck, by one amount; a target crossing at 6 knots draws the line correction
   ahead of her; blank powder is corrected as ball is.
4. **F4, the words and the god view.** The officer of the quarters' report and its text;
   `status`; `GunFrame.estimate` and the Guns panel; the layer's expected ring joined to the fall.
   Tests in `test/cli/guns.test.ts` and `test/inspect/frame.test.ts`; the browser smoke test.
5. **F5, help and the player guide.** Help topic `firing` and `docs/player/gunnery.md` ("How the
   gun captains lay, and learn from the fall"); `docs/player/god-view.md`; the decision log; the
   test counts in `CLAUDE.md`. Then D6, whose cask at a mark is the first place a player sees the
   crews close on a target round by round.

## Decisions for the user

Recommended first in each. Approved 2026-12-06: every recommendation, except decision 3, where the
user chose the umpires' call.

1. **Does a raw crew know its gun as well as a crack one?**
   - (Recommended) Yes: every gun captain lays by the true table. Skill shows in judging the range,
     firing on the roll, judging the fall and correcting from it. Raw crews still miss far more.
   - Or a raw gun captain also has his own error in the table, drawn once a day and taken out by
     correction like the range error. That gives correction more to do, but it is hard to tell
     apart from a misjudged range, and it adds a second knob for the same effect.
2. **Who corrects a broadside?**
   - (Recommended) The officer of each deck's quarters, from the deck's fall as a whole, one
     correction for every gun of the deck.
   - Or each gun captain guesses at his own shot among the splashes, with a much larger eye error.
3. **Blank powder in the sham fight.** The user chose the umpires' call (2026-12-06): the umpires
   are a fabrication anyway, with insight no one aboard could have, and they tell the gun deck where
   its notional shot fell. One correction for blank and ball.
   - (Was recommended) No correction: there is no splash to see, as in the period.
   - (Chosen) The umpires call each fall, and the crews correct from it.
4. **The line.**
   - (Recommended) Correct the line as well as the range, so crews learn to lead a crossing target.
   - Or only the range for now. The D6 cask is moored, so the line would first matter in the sham
     fight.
5. **The report.**
   - (Recommended) The officer of the quarters reports each broadside's correction, routinely, and
     the falls of guns firing as they bear go unreported.
   - Or no reports, only the god view.

## Out of scope

- Gunsmoke, fog, rain, darkness, and the target's hull or sails hiding the fall. `fallSeen` is the
  hook; the roadmap holds the item.
- The officer misled by the printed tables, and gunnery officers' skill generally
  (`ships-company.md`).
- Reduced charges, and a gun's own peculiarities (a worn bore, a gun that throws left).
- Training a broadside to a bearing by Broke's deck compass (out of scope in `gunnery.md`).

## As built (2026-12-06)

- **F1.** `src/ballistics/table.ts` (`gunnersGraze`, `gunnersElevation`): columns from 15 degrees
  down to 20 up every quarter degree, for guns every half metre up to 8 m, flown with the world's
  own flight step (`FLIGHT_STEP`, 0.02 s, now in `flight.ts`) and kept by gun kind in a `WeakMap`.
  `lay` and `Shot.reach` use it. Adye's tables are `printedGraze` and `printedElevation` in
  `src/ship/guns.ts`, read by nothing in play. `SHOT_KINDS` lists the shot.
- **F2.** `GunState.estimate` (`Estimate` in `src/orders/guns.ts`: target, error as a share,
  line, last fired, falls seen); `estimateFor` in `src/orders/firing.ts`; `REJUDGE_S` 300 s.
- **F3, one change from the plan: the share corrected shrinks with each fall.** The plan had a fixed
  share, 0.3 to 0.8. Built that way, a gun captain chased each shot's own scatter for ever (at 900 m
  the 0.3-degree elevation error alone moves the graze about 12%), and a crack crew, correcting the
  most, ended no better than a raw one. So `correctionShare(skill, seen)` in `src/crew/laying.ts`
  starts at 0.3 to 0.8 and shrinks as a running average does, `first / (1 + seen × first)`, never
  below 0.15 so that a crossing target's lead is still followed (ESTIMATES). On a target moored at
  900 m both crews settle at 2 to 3% of the range; a crack crew in about six rounds (450 s), a raw
  crew more slowly.
  - The first fall is recorded in `src/orders/shot.ts` (`Fall`, `Laying`, the `ShotFell` event) and
    taken in by `watchFalls` in `src/orders/firing.ts`, the step after it falls. A broadside is a
    `Salvo` (`GunsState.salvos`), judged once all of a deck's shot have fallen or after 30 s, from
    the median miss; `fallSeen` always says yes. The eye's error is `judgedMiss` in `laying.ts`.
- **Changed in D6 (gunnery.md, Broke's cask):** at 350 yards a crack crew hit less than an average
  one, chasing each shot's own scatter. `correctionShare(skill, seen, judging, scatter)` now weighs
  his misjudgement of the range (`judgingSpread`) against one shot's scatter at that range
  (`fallScatter`, less for the middle of a broadside's): far off it is much as above, close aboard
  small; a crack crew weighs it rightly, a raw one takes 40% of that. And part of each shot's
  spread is now the gun captain's pointing (`shotSpread`), which drill narrows; an average crew's
  is as it was. The tests of this plan pass unchanged.
- **F4.** `BroadsideFell` (routine) and its words in `src/present/text.ts` (`fallVerdict`,
  `trainWay` in `src/present/view.ts`: fair within 3% of the range or 10 m; trained when off by more
  than 0.15 degrees). Fallen to one side, the guns are trained "further forward" or "further aft"
  rather than "ahead of her", which also serves a target that is not moving. Status: "the last
  broadside fell short", for ten minutes. Frame: `GunFrame.estimate`, `ShotFrame.fell`,
  `ShipFrame.fell`; the god view's fall-of-shot layer joins each expected graze to the fall, and the
  Guns panel shows the estimates and the last broadside.
- **F5.** Help topic `firing`, `docs/player/gunnery.md` ("Watching the fall of shot"),
  `docs/player/god-view.md`. Tests: `test/ballistics/table.test.ts`, `test/orders/fall-of-shot.test.ts`,
  and additions to `test/present/present.test.ts`, `test/crew/laying.test.ts` and
  `test/inspect/frame.test.ts`.
