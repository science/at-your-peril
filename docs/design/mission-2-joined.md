# Mission 2 joined: the particular service in the career

The user's direction (2026-12-17, interview item F, through the coordinator): join mission 2's pieces
into one mission in the career now, then grow the week inside it. The levels stay in the menu for
practice.

## What the career plays, in order

1. **Jersey's scenes** (T84, built): Jersey, the passengers, the council. Already on the path before
   the mission.
2. **The landing night** (`landing`, built): played as a level, with the career (its night drawn by
   `serviceNight`). Its end is written to the career: landed unseen, landed and seen, or not landed
   by daylight.
3. **The week** (`the-week`, built as WK2 to WK9): six days, a choice each morning, reported day by
   day. Mission 2 carries the week's state in the career save between days, so the week can be left
   and taken up again.
   - **The raid** is one of the morning's choices (by day, or by night): chosen, the `raid` or
     `raid-night` level is played, and its result goes back into the week (the battery destroyed or
     not, the men lost, the coast roused).
   - **The anchorage**: when the master foresees a blow for the next day, the morning offers riding it
     out at anchor in a cove: chosen, the `anchorage` level is played, and its result goes back into
     the week. Left to the officers, the week's own dice report it.
4. **The pickup** (to build): the last night, the party taken off the beach at the cove. A variant of
   the landing level: the party ashore, their light shown, the boat sent with `take off the party`. Its
   end ends the mission.

## The mission's outcome

From the landing, the week and the pickup together: the passengers landed and the party taken off
unseen is par; a battery destroyed or a prize taken on the way, with the passengers safe, is
distinguished; the party left ashore is a failure, played again or skipped as the first command is.
The letter from Captain d'Auvergne names what was done.

## How it is built

- `MISSIONS["a-particular-service"]` gets a level-like entry handled by the career flow: a stage
  `service` that knows which part is next (landing, a day of the week, a level chosen in the week, the
  pickup) and hands the terminal the level to play, or the week's next morning.
- `Career.service` keeps the mission's own state between parts: the part, the week (as `Week` is
  plain data), the results of the levels played.
- Each part's end is written by an observer on the session, as `keepCareer` does for the first
  command: the landing's `world.service` result, the raid's and the anchorage's own ends.
- The raid's and the anchorage's places: agreed with their sessions (4b, 75): a level built with a
  `Career` reads the week's state (the coast roused, the day's weather) and writes its end in one
  shape: `{ outcome, killed, wounded, seen }`.

## Steps

- J1: `Career.service` and the flow's `service` stage; the landing played from the career, its end
  written; the week opened from it. Test: a career played through the landing's demo script to the
  week's first morning.
- J2: the week's days in the career: each morning from the flow, saved between days.
- J3: the raid from the week's morning: the level played, its end back in the week (with 4b).
- J4: the anchorage when a blow comes (with 75).
- J5: the pickup night, and the mission's outcome and letter.
- J6: an agent's UAT through `play.ts career` (the career's harness): the coordinator told when ready.

## As built

- **J1 and J2** (2026-12-17): `MISSIONS["a-particular-service"].level` is `landing`. The career flow begins
  mission 2 by handing the terminal `{ level: "landing", service: true }`; `startLevel`'s `service` option reads
  the night chosen at Jersey from the career and keeps a watch (`keepService`, saves.ts) that writes the night's
  end with `landingEnded` (`src/exercise/service.ts`): landed, `Career.service` gains `part: "week"`, `landed`
  and a fresh `week` drawn from the night's seed; not landed by daylight, an honest attempt, and the career stays
  at the night. The week is a stage of the career flow (`kind: "week"`, run by `weekLine`), saved after every
  line, taken up at the same morning (`weekLines`). At the sixth evening `serviceDone` writes the outcome
  `gazetted` (par) and the path moves on. The landing's night travels as `ScenarioOptions.night` and the command
  log header's `night`, so a replay, and the career's harness (`play.ts career`), play the same night.
- **J3** (2026-12-17, agreed with 4b): in the career the week's flow is given `inHand` (`playedInHand` in
  `src/exercise/service.ts`): the raid on Erquy's battery is not left to the officers' dice. Chosen, the first
  lieutenant asks by day or by night, the career keeps the choice as `Career.service.pending`, and the terminal is
  handed `{ level: "raid" | "raid-night", service: true }`, with the marines the admiral lent (`raidOptionsFor`;
  `ScenarioOptions.marines` and the log header's `marines`). `keepService` watches `world.raidLevel.ended` and
  writes `raidEnded`: `raidResult` (killed and missing counted as lost) put into the week by `raidPlayed`
  (`week-day.ts`): destroyed, spiked (the guns served again within the day, the battery standing), beaten off or
  withdrawn, the day ended as taken in hand (`endDay`), and the evening's words kept to be shown once when the week
  is taken up again. A raid quit unfinished is offered again. Still to pass when 4b lands them: `roused`, `wind`
  and `waveHeight`, and RaidResult's `seen` (until then the coast is alarmed after every raid). The raid level's
  ship is the Albatross, not the Pelican of the landing and the week: for 4b.
- **J5** (2026-12-17): the pickup level (`pickupLevel` in `src/cli/landing-level.ts`, sharing `coveNight` with
  the landing): the cove on the seventh night after the landing (`PICKUP_AFTER_DAYS`), the passengers ashore
  showing their light from eight, the service `how: "take-off"` ending `taken-off` (aboard, no boat out) or
  `left-ashore` at daybreak; its own swell (seed + 7919), its orders from d'Auvergne and its aims
  (`src/orders/pickup-aims.ts`). The scenario `pickup` is `hidden`: left out of the level menu so that no level's
  number moves, started from the career. In the career the week's sixth evening leads to `part: "pickup"`
  (`weekDone`), and `pickupEnded` ends the mission: one battery destroyed is `gazetted` (par), two or one with a
  prize `distinguished`, none `empty` (it passes; for the user to judge); left ashore, an honest attempt, and the
  night stays ahead. No letter yet: the reckoning (act 4) is to come.
- **J4** (2026-12-17 overnight, with 75's `anchorageResult` and options): in about half the weeks with a blow it
  is a westerly gale along the coast (`WESTERLY_DICE` in `src/exercise/week.ts`, its own dice, so the rest of the
  week is unchanged; chosen so the demo seed 132 keeps its lee shore). That morning the master foresees it, and
  `morningChoices` offers `{ kind: "anchorage" }` (`shelters` in `week-day.ts`). Left to the officers it is the
  day's dice (held, dragged, or an anchor lost). In the career it is played in hand (`InHand` and
  `anchorageOptionsFor` in `src/exercise/service.ts`): the `anchorage` level with the day's wind at the level's
  own gale strength, and `stranger: false`, carried in the command log's header (`blow`, `stranger`) for replays.
  Its end, at midnight by the convoy's clock, is `anchorageResult`, written by `keepService` and by the career's
  harness; `anchoragePlayed` puts it into the week. Wrecked, the day is offered again, with the master's words of
  it as the evening.

## Decided here (for the user to overrule)

1. The raid on Erquy and the blow ridden out at anchor (J4) are the days played as levels; the week's other
   choices stay with the officers' dice.
2. A spiked battery stands for the week: its guns are drilled out and served again within the day.
3. The pickup is the same cove and the same four, on the seventh night; the wrong signal, a fifth person and
   troops waiting (act 3) are not built.
4. Mission 2's outcome: one battery destroyed is par; two, or one with a prize, distinguished; none passes as
   empty.
5. The week's blow is a westerly gale along the coast in about half the weeks that have one, and the anchorage is
   offered only then: the cove faces north, so in a northerly it is a trap, not a shelter. The northerly lee-shore
   blow stays for the other half (the user's "a gale: she must beat off the lee shore"). Sent to the coordinator
   as a question, 2026-12-17.
6. A wreck at the anchorage is not a day's end the week can go on from: the day is offered again.
