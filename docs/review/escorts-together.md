# The escorts together: what the exploration found (T71)

Ticket T71 (`docs/design/tickets.md`); the plan is `docs/design/the-escorts-together.md`, the research
`docs/references/escorts-together.md`. Everything here is behind `--escorts coordinated`. The game as played
(`as-now`, the default) is unchanged: every scenario's golden hash is the same, and the labels stay at 328 of 364.

Measured 2026-12-16 on main at 70837e4, with `./scripts/test.sh escorts` (`scripts/escorts.ts`). The raw runs are not
kept; the command gives the same games again.

## What was built

- **The switch:** `npm start first-command -- --escorts coordinated` and `play.ts new first-command --escorts
  coordinated`, kept in the game's header, so a replay fights the same way.
- **The commodore's orders,** held in each captain's own mind (`Captain.consort`, `src/orders/consort.ts`):
  - the brig holds the sloop's broadside at long shot, about four cables, outside her carronades;
  - the lugger takes station on the sloop's quarter, on the side away from the brig, outside the broadside's arc,
    and fires as her guns bear;
  - the lugger hauls off when the sloop's broadside bears on her within four and a half cables, and the brig
    closes to two cables to draw it back;
  - the lugger leaves the convoy's guard to the brig, keeping within two miles of him.
- **In the labelled rules' terms:** `RuleFacts.consort`, read by `rangeFor` and `planOn` (`captain-rules.ts`).
  The reflexes come first, as for every captain: too close, a raking chance, being raked.
- **The brig's flag signals to the lugger:**
  - "close the commodore", after two minutes of the sloop's broadside on her;
  - "take your station", after five minutes clear of it, or close under his guns.
  - She reads them as our prize masters read ours: noticed, read with the glass when legible, answered.
- **The god view:** each escort's part and the brig's signal, in words under her.
- **The harness:** the sloop's three scripted plans, both modes of escorts, both kinds of damage, seeds 1 to 20.

Two things were decided in the building, for the user to overrule (the plan's "Decided here"):
- **The lugger presses only a beaten sloop,** not one that is merely slack. As now, an escort that has fired on the
  sloop five minutes without answer takes her for beaten and closes. A sloop closing the brig bows-on cannot answer,
  so both escorts pressed her before the first broadside and the orders never came into play.
- **The recall ends** when the lugger has lain clear five minutes, or close under the brig's guns. Without the
  second, a lugger recalled beside an engaged brig stayed recalled all day.

## The plans

Each plays the first command through the REPL, a minute at a time, to both escorts beaten, the sloop beaten or
taken, or six hours:
- **ruse:** the demo script: French colours, the *Marie-Jeanne* taken, then the brig and the lugger, each from
  half a cable off her larboard beam, firing as the guns bear.
- **straight:** our own colours, then the brig and the lugger, in the same way.
- **lugger-first:** the same, the lugger first: the counter of beating them one at a time.

## The figures (seeds 1 to 20)

"On the quarter" is the minutes the lugger lay abaft the sloop's broadside arc and within her own guns' reach, while
both escorts fought. "Raking" is the minutes she lay in a raking place. "Fights" are the won games' length, from the
first gun to the second escort beaten.

### Real damage (the level's own)

- **ruse:**
  - as now: won 15, lost 5 (seeds 4, 6, 10, 13, 15), unfinished 0; our men out 44.2 on average; fights median 90
    minutes; par 11; the lugger on the quarter 6.5 minutes, raking 8.4.
  - together: won 13, lost 5 (1, 5, 6, 7, 17), unfinished 2; our men out 47.2; fights median 99 minutes; par 11;
    on the quarter 6.2, raking 6.0.
- **straight:**
  - as now: won 15, lost 5 (2, 3, 11, 12, 16); our men out 37.1; fights median 66 minutes; on the quarter 10.6,
    raking 12.1.
  - together: won 14, lost 6 (2, 5, 7, 12, 14, 16); our men out 37.1; fights median 91 minutes; on the quarter 6.5,
    raking 8.6.
- **lugger-first:**
  - as now: won 9, lost 11; our men out 51.5; fights median 83 minutes; on the quarter 0.3, raking 7.5.
  - together: won 10, lost 10; our men out 55.4; fights median 75 minutes; on the quarter 0.1, raking 7.5.

### Umpires' damage

- **ruse:**
  - as now: won 14, lost 6 (4, 6, 10, 13, 14, 15), unfinished 0; our men out 27.7; fights median 65 minutes; par 10;
    on the quarter 3.3, raking 5.3.
  - together: won 9, lost 10 (1, 2, 3, 5, 6, 7, 10, 13, 17, 19), unfinished 1; our men out 33.5; fights median 52
    minutes; par 7; on the quarter 4.0, raking 3.1.
- **straight:**
  - as now: won 12, lost 8; our men out 30.7; fights median 65 minutes; on the quarter 5.7, raking 7.4.
  - together: won 14, lost 6; our men out 29.7; fights median 75 minutes; on the quarter 4.2, raking 6.3.
- **lugger-first:**
  - as now: won 6, lost 14; our men out 33.6; fights median 79 minutes; on the quarter 0.5, raking 7.5.
  - together: won 11, lost 9; our men out 36.5; fights median 96 minutes; on the quarter 0.1, raking 7.5.

### The brig's signals

In 37 of the 60 coordinated games in each kind of damage the brig signalled the lugger: 100 signals in all, read
and answered in 48 seconds at the median (29 seconds to seven and a half minutes), five in each kind of damage
never answered (not read before the lugger was beaten or the day ended).

### Par

Par (both escorts beaten and one merchant taken) is still reachable: the ruse met it in 11 of 20 games together in
real damage, as as now, and 7 of 20 in umpires' damage, against 10. The other plans take no merchant.

## What it comes to

- **The lugger does not get behind the sloop.** On the quarter four to six minutes in a fight, no more than as now.
  She is slow (her mainmast sprung, two to three knots in the morning's light airs), her station on the far quarter
  moves with the sloop, and her guns reach only 900 m. She spends the fight working round, and her rakes are the
  reflex's: a raking chance taken as the sloop turns, as now.
- **What changes the fight is the brig holding long shot.** As now, an eager brig that is the worse off at long range
  closes to under two cables, into the carronades. Holding four cables, she outsails the sloop in light airs ("she
  has the heels of us") and rakes her across the bow each time the sloop comes down on her bows-on. In umpires'
  damage at seed 1 of the ruse the sloop was ruled beaten in 33 minutes, having lodged two shot in her.
- **In real damage, the level's own, it is nearly even:** wins 37 of 60 together against 39 as now, and the fights
  longer (median 91 against 66 minutes in the straight fight). In umpires' damage it is harder for the ruse (9 wins
  against 14) and easier for the other two (25 against 18).
- **The counter is kept, and works better:** taking the lugger first wins as often or more (10 and 11 of 20 against
  9 and 6), because the lugger leaves the brig's side for the sloop's quarter and is caught alone.

## The lugger with her mainmast whole (an experiment)

`./scripts/test.sh escorts straight ruse --seeds 1-10 --damage real --escorts coordinated --lugger-whole`: the same
games with the Furet's main lug and topsail set, against the same seeds with her mast sprung.
- **straight:** won 5, lost 5 (2, 6, 7, 8, 9), against 7 and 3 sprung (and 8 and 2 as now); our men out 56.8 on
  average against 33.5; on the quarter 18 minutes against 10, raking 16 against 9.5; fights median 119 minutes.
- **ruse:** won 5, lost 5 (1, 3, 7, 8, 10), against 5, 4 and one unfinished sprung; our men out 54.0 against 53.2;
  on the quarter 9 minutes against 8.9, raking 9.9 against 7.7; par 2 against 4.

Whole, she does what the user pictured in the straight fight: twice as long on the quarter, and the sloop's loss
half as much again. In the ruse, where the sloop is already close aboard the brig when the fight begins, she changes
little.

## Played by hand (`play.ts`, real damage)

- **Seed 3, the lugger first.** Under French colours we closed the Furet; the alarm came at two and a half miles,
  and we hoisted our own colours and fired as the guns bore. The brig raked us across the bow three times as we
  closed the lugger. The Furet struck after about 35 minutes under our guns; we turned on the brig and she struck 24
  minutes later. Ten killed and seventeen wounded.
- **Seed 4, the ruse, then the brig.** The *Marie-Jeanne* struck when we hoisted our colours alongside her, and was
  taken. Closing the brig, she held off at long shot and had the heels of us; the master warned of a rake across the
  bow five times in fifty minutes. The lugger came to three cables on our beam rather than our quarter; we turned on
  her and she struck at 11:30. The brig was not beaten by the evening fog: the day ended with one escort struck.

## What a player must do to beat them

- **Do not chase the brig bows-on in light airs.** She keeps four cables and rakes your bow as you come. Take the
  master's alteration to bring the broadside to bear, and close on a slant, firing as you come.
- **Take the lugger first when she comes out to you.** Under the orders she leaves the brig's side; slow, she
  cannot get away from your carronades.
- **Get close to the brig before she knows you.** The ruse that brings you within three cables under French colours
  takes away the long shot she wants.
- **Keep firing.** A sloop whose guns are silent five minutes while the brig fires on her is taken for beaten, and
  the brig presses her.

## For the user to decide

- Whether the escorts together become the game. As built, the lugger's part adds little; the brig's long shot is
  what a player feels, and it makes the demo's way (keep station half a cable off her beam) a poor one in light airs.
- Whether the lugger should sail whole when she fights with the brig. Whole, her part tells in the straight fight
  (the experiment above); sprung, it hardly does. The other way to the same end is the brig holding a little nearer.
- Whether the officers should read the brig's signals aloud ("the brig is signalling the lugger, sir").
