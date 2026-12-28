# Mission 2 joined: the particular service in the career

The user's direction (2026-12-17, interview item F, through the coordinator): join mission 2's pieces
into one mission in the career now, then grow the week inside it. The levels stay in the menu for
practice.

**Joining anything more to it:** first `all-on-the-page.md` (T242). What is joined must be playable from the deck page with no terminal.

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

## J7: what the mission costs, and how it ends (J6's UAT, 2026-12-18)

The agent's UAT (`docs/review/mission-2-agent-uat-2026-12-18.md`) found every part playable, mostly because nothing
costs anything. These are the defaults, for the coordinator to put to the user; every figure is an ESTIMATE.

1. **Stranded at the night's end** (the landing or the pickup). The level's result says how she lies when the boat
   is back: afloat, or aground with the bottom she lies on, and whether the next high water floats her.
   - On sand, mud or gravel, and the flood will float her: she comes off on it. If that is after first light she
     is seen from the shore: the cove's district is raised as by a day seen. The service's admiral (Captain
     d'Auvergne) thinks one less of him, and his seamanship standing goes down by one.
   - On rock, and the flood will float her: the same, and she is holed: the week's first day is spent with the
     carpenter in the offing (no choice offered), and d'Auvergne thinks two less of him rather than one.
   - The flood will not float her, or she has bilged: the night is offered again, as a wreck at the anchorage is.
   - The next morning's report says what happened; the closing letter names it.
2. **Men lost ashore** (the raid; 4b's `RaidPlayed.lost` gives who: officers by role and fate, marines and seamen
   killed, wounded and taken).
   - An officer killed or taken is gone: from the week, whose reports the next officer gives (the master for the
     first lieutenant), and from the career's people (`Person.fate`). Wounded, he is on the surgeon's list for
     three days and leads no party.
   - A party the officers lead later in the week, without the first lieutenant, is led by the master's mate: its
     chance is the officers' less a fifth.
   - The men killed and taken leave her short for the rest of the week: the morning report says so ("Twenty-two
     short since Erquy, sir"), never "All well aboard" while any are lost or on the list; and the officers' parties
     are weaker by the share of her company that is gone.
   - Lent marines lost: the admiral who lent them thinks one less of him for every six lost, at most two
     (since T214's E5 judged when the service is over, as a promise kept or broken: `src/exercise/promises.ts`). Ten or
     more killed or taken in the week lower the company's spirits by one.
3. **The mission's close.** After the pickup, a closing scene, never the Gazette ("nothing of this goes in the
   Gazette"): Captain d'Auvergne's private letter, warm, plain or cold by the outcome and by his regard, naming the
   batteries, the prizes, a stranding and the men lost by name; then "There is no more of the career yet." The
   outcomes are distinguished, approved (par) and empty; "gazetted" is not used for this mission.
4. **The master's reckoning hove to.** Hove to, the log is hove for her drift through the water (the wake's angle,
   the slick to windward), and his reckoning drifts her by it; the stream he cannot know grows his doubt. His
   warnings of setting down and of shoal water come from his reckoning and the lead, not from where she truly is.
5. **Waiting for eight.** "Call me at eight" (or "wait until eight") is a night order: the clock runs to it, below
   or on deck, and the reminders are quiet until then. The anchorage after its blow is 75's: the day closes once
   the gale has blown out (agreed with 75, 2026-12-18).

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

- **J7 4, the master's reckoning hove to** (2026-12-18, ce, `reckoning-adrift`; approved by the coordinator with
  "the first option in each choice, the drift table, the stream at every speed on a coast with sailing directions,
  and the warnings from the reckoning and the lead", and two additions: margins widened by his doubt, and the
  effect measured). In `src/orders/dead-reckoning.ts` unless named:
  - *Drift.* Under a knot of way the log line streams abeam and `heave()` reads her drift through the water (rate
    to a tenth of a knot, angle to a quarter point); it is read again each quarter hour, on a point's swing, or a
    knot's change. `keepReckoning` moves her by it.
  - *The stream.* On a coast with sailing directions, `streamByDirections` (`src/coast/streams.ts`): the nearest
    zone's flood direction to a point and its spring rate to the half knot, scaled by the tide's rise; no turn,
    no lag, no slackening in shoal water.
  - *At anchor or aground* the reckoning holds still and his doubt does not grow (`Doubt.held`); coming to lie
    fast with charted marks in sight he fixes her by them (the deck worker's point 1).
  - *His warnings from his reckoning.* `shoalAhead`, `believedDepth`, the deeper side and less-than-chart read the
    chart where he reckons her and each cast where he reckoned it taken (`Cast.reckoned`); a point given
    (`look.from`, 75's lee room) is a chart point already.
  - *The lead shoaling fast* (`shoalingFast` in `pilotage.ts`, finding `shoaling-fast`): inside ten fathoms,
    four casts no deeper than the one before and three fathoms less in all, with way on her. He asks to stand
    back the way the casts came, on the nearest course to it she can lie (`standBackHeading`), and says nothing
    while she already stands that way. `shoalWater` holds its tongue while he is getting her under way or she is
    tacking or wearing (the ping-pong that stranded the pickup at seed 1).
  - *Margins widened by his doubt* (`doubtMargin`: half his doubt, at most a mile). Added to the room his routes
    keep off a shoal (`shoal-route.ts`, whose leg check is now local), to 75's lee room before heaving to at a
    place in the orders (`leeRoomPoint`), and to the sweeps of the setting-down stand-off. Not to the lead's own
    stop: the lead is not in doubt.
  - *A line of soundings* (`lineOfSoundings`, found by the measure: the landing and the pickup open with his
    reckoning 1.9 to 3.7 km out, by design, and with the chart read where he reckons her he could not find the
    cove). Every two minutes while his doubt is over nine cables, five casts a cable apart within half an hour are
    laid on the chart shifted every way within his doubt (two-cable grid), by depth at datum and bottom; if they
    disagree at his reckoning (mean over three fathoms) he moves her to the middle of the places that agree (mean
    under a fathom and a half) and allows their spread and three cables, if that halves his doubt. Said: "The
    soundings put her eighteen cables south of where I reckoned her, sir: I've moved her on the chart, and would
    put her within half a mile now." (`ReckonedByLead`). The master puts a man in the chains when the chart gives
    under ten fathoms anywhere within his doubt of where he reckons her (`leastWithinDoubt` in `lead.ts`; it was
    the chart at her true place).
  - *Under way to go about with no way* (`src/crew/under-way.ts`): filled on her own tack to gather way for a tack
    that does not come in three minutes (`ABOUT_WAIT`), he box-hauls her round rather than sail on toward what she
    stands off from (the landing at seed 7).
  - *Distances in words* (the deck worker's point 2, `rangeWords` in `src/core/distance.ts`): yards under a third
    of a cable, half a cable, a cable, half cables to five, whole cables below two miles, then half miles to five
    and whole miles, all in words.
  - *Measured* (the coordinator's addition; `measure.mts` in the session's scratchpad: seeds 1 to 8, the landing and
    the pickup, by hand, where the captain steers by the master's bearing of the cove and heaves to a mile off by
    his reckoning, and by the master's own pilotage, "make for the cove", his offers all taken; a near miss is water
    shoaler than her draught within a cable). Main at cbfcef7, then this branch at its landing:
    - *The landing by the master:* main 2 stranded (seeds 1, 2), 2 near misses, 5 of 8 landed (median 21:13); this
      branch none stranded, no near miss, 8 of 8 landed (median about 21:30, the latest 00:23).
    - *The pickup by the master:* main 2 stranded (seeds 2, 3), 3 near misses, 6 of 8 taken off (median about
      21:20); this branch none stranded, no near miss, 7 of 8 taken off (median 22:40; seed 6 not by the measure's
      end, afloat). Slower by an hour: he finds the cove by the lead, not by knowing where she is.
    - *The landing by hand:* main 3 stranded (2, 3, 5), 5 near misses, 4 landed; this branch none stranded, 2 near
      misses, 4 landed (later: the captain's mile off is by a reckoning the lead has moved).
    - *The pickup by hand:* main 3 stranded (2, 6, 8), 4 near misses, 6 taken off; this branch 1 stranded (seed 2),
      2 near misses, 4 taken off. The hand plan is the crudest captain: one course by the master's bearing and a
      heave-to a mile off by his reckoning, every offer taken.

## Decided here (for the user to overrule)

1. The raid on Erquy and the blow ridden out at anchor (J4) are the days played as levels; the week's other
   choices stay with the officers' dice.
2. A spiked battery stands for the week: its guns are drilled out and served again within the day.
3. The pickup is the same cove and the same four, on the seventh night; the wrong signal, a fifth person and
   troops waiting (act 3) are not built (a prototype by name, `the-pickup-watched.md`, 2026-12-26: found dull, then unfair, and not joined).
4. Mission 2's outcome: one battery destroyed is par; two, or one with a prize, distinguished; none passes as
   empty.
5. The week's blow is a westerly gale along the coast in about half the weeks that have one, and the anchorage is
   offered only then: the cove faces north, so in a northerly it is a trap, not a shelter. The northerly lee-shore
   blow stays for the other half (the user's "a gale: she must beat off the lee shore"). Sent to the coordinator
   as a question, 2026-12-17.
6. A wreck at the anchorage is not a day's end the week can go on from: the day is offered again.
7. "Call me at eight" (J7 5) is a time control, typed beside `next` and `wait` (`call me at <time>`, `wait until
   <time>`), not an order through the parser: the game's own controls stay typed commands. It runs on past the
   first lieutenant's reminders and the wind's reports; trouble, an officer's question and the night orders' calls
   still stop it (`QUIET_WHILE_CALLED` in `src/cli/session.ts`). A call at first light, by the sun, is not built.
8. The pickup from the career is the career's day (J6; batteries worktree, 2026-12-18, agreed with ce): the
   seventh night is the evening after the week's last morning, and the week draws no weather for a seventh day, so
   its wind is that morning's (`pickupOptionsFor` in `src/cli/career-day.ts`). The sea is the night's own swell, or
   what that wind raises if it is more. Its seed is the career's for the level (`careerLevelSeed`, j6-more's rule for every level the career
   hands over; only a raid taken from the week's morning keeps the week's, `careerDaySeed`). The wind is kept in the
   command log's header (`pickup`). Away from the career it keeps its light westerly.
9. The prudent margin (J7 4, the coordinator: "say half of it, capped at a mile; your call") is half his doubt, at
   most a mile: his doubt is a bound he would swear to, not his likeliest error, and with a mile's cap a reckoning
   long without a fix does not keep her from every landing. It widens his routes, the lee room before heaving to and
   the stand-off's sweeps; the lead's own stop is not widened.
10. The stream by the sailing directions (J7 4) has no turn across the flood, no lag and no slackening in shoal
   water: what printed directions gave. Off Erquy his reckoning is still about a kilometre out after a tide.
11. The lead shoaling fast is four casts none deeper than the last, three fathoms less in all, inside ten fathoms
   (the raid by day was turned back out of the bay at twelve and a half). It is answered by standing back the way
   the casts came on a course she can lie, not by heaving to: hove to she lost the way to turn and set ashore.
12. The line of soundings (J7 4, found by the measure and not asked for): five casts a cable apart, matched by depth
   and bottom within his doubt, moving her to the middle of the places that agree only when that halves his doubt.
   Without it the landing and the pickup, which open two miles out by design, cannot be found by the chart read from
   his reckoning, and the master's own pilotage stranded at three seeds of eight. The pilot water in which he puts a
   man in the chains is judged within his doubt of where he reckons her.
13. The demo captains of the raid decline the chart's warnings (ahead or as she drifts) unless the lead has found
   under ten fathoms, and heave to for the cutter: the reckoning after a run in is a cable or two out, and the
   chart's warnings come as false alarms over deep water.
14. Filled to go about with no tacking way, he box-hauls her round after three minutes (an ESTIMATE).
15. **The close, as the user changed it (T110, 2026-12-18).** Two scenes follow the pickup: `service-close`, Gorey
   and Mont Orgueil (the passengers go ashore, then d'Auvergne hears the week), and `carrow-answer`, Admiral Sir
   Edmund Carrow's answer with the copy of d'Auvergne's letter to him. A career saved waiting at `service-close`
   alone gains `carrow-answer` when it is loaded.
16. **The passengers' parting** (ESTIMATE): each says goodbye by his regard and by the week. The count thanks him
   (regard 1 or more), is civil (0), or is coldly correct (below 0), and remembers where he was berthed. The
   chevalier holds him to his promise of a fight, or has forgiven the refusal if his uncle stands well with him.
   The abbé says he will pray for the men lost, by number, and for the officers by name. Mademoiselle Corlay asks
   after the boat's crew, and if she was ever aground, says so. Renouf, if he was shipped, wants his money and a
   glass. The choice: see them up to the castle yourself (the count and Mademoiselle Corlay +1), see them over the
   side and stay with the ship (the first lieutenant +1), or ask Mademoiselle Corlay whether she will cross again
   (she +1, and she owes him: "you carried her over and brought her off"). Each passenger keeps a note of how he
   last saw them (`Acquaintance.last`), shown in the papers, so that a later mission can meet them again.
17. **D'Auvergne at Mont Orgueil** (ESTIMATE): his words by the outcome. "What do you tell him of the week?" All
   of it, the ground and the men lost with the batteries (+1), what was done and no more (0), or ask him to ask
   for the ship again (+1 if he stands at 1 or more, else -1: a presumption). His letter is written after it, so
   it reads his regard as the scene left it.
18. **His letter to Carrow, and Carrow's answer.** (Changed by the user, 2026-12-25, T233: the captain never sees d'Auvergne's letter; Sir Edmund tells him of it in his own.) The letter is warm, plain or cold by the outcome and by his
   regard (2 or more warm, below 0 cold, as before). It names the batteries destroyed, the prizes, a stranding, and
   the men lost: the count, and the officers lost by name. Carrow sends a copy with his answer, which is warm, plain
   or cold by the outcome and by his own regard. "What do you do with them?": keep both with your papers; answer
   Sir Edmund at once with your thanks (his regard +1 when the outcome was approved or better, else 0); or burn
   the copy, as d'Auvergne would wish (d'Auvergne +1; only Carrow's answer is kept). The two letters go into the
   papers.
19. **Esteem in the service in place of the Gazette** (ESTIMATE): mission 2's outcome moves Carrow's regard
   (distinguished +2, approved +1, empty 0; the lent marines' cost is apart) and the seamanship standing (+2, +1,
   0), as the first command's distinguished and gazetted move them; d'Auvergne's regard moves as before (+2, +1,
   -1), and the company's spirits +1 when distinguished. An approved or distinguished service is written in the
   papers beside the Gazette ("Spoken of in the service: a particular service on the Breton coast, 1796";
   `Career.esteem`). Then "There is no more of the career yet."
