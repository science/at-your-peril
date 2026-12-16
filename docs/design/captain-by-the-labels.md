# The coded captain by the labels

Proposed 2026-12-08; the user's go-ahead the same day. Being built. The coded rules that command both ships in a sham fight
(`src/orders/captain-rules.ts`) are rewritten to follow the user's labels on the opposing
captain's corpus (`test/fixtures/captain/situations.jsonl`, 364 situations). Those rules play the
*Circe* offline, decide whenever Jev or Claude has not answered, and fight the coded matches. They
also fight par: the master and first lieutenant's own sham fight is the coded Apollo against the
coded *Circe*.

## Why

The user labelled nine situations and gave three principles for the rest:

1. A ship whose gun crews are worse than the enemy's closes, to reduce her disadvantage.
   1b. The other way about: the better-gunned ship opens the range, to keep her advantage.
2. With equal or better odds, keep the weather gauge and the distance, to keep control of the
   engagement.
3. Trade the weather gauge for a rake when the chance comes, and for coming in close on the lee
   side with planking still healthy.

From the principles and four answers on the doubtful groups (2026-12-08), Claude labelled the
other 355. Each of those labels carries a note saying so and why. The answers were these:
- The Apollo to leeward or level keeps the distance and engages at long range.
- At long range with the gauge, an eager captain engages abeam and a careful one stands off.
- A *Circe* badly hurt, with the Apollo hardly touched, hauls off.
- An Apollo within carronade range of a *Circe* that is nearly beaten stays and finishes her.

The coded rules agree with only 171 of the 364 labels (47%).

## What the rules do now, and why they disagree

- **The Apollo closes.** `wantsClose` asks whether a ship does better close in or at long range.
  Believing the *Circe*'s people smart, the Apollo works out that she does better close in (1.44
  against 1.26), because her carronades add to her broadside there: 476 lb against the *Circe*'s
  300 lb. So she closes, though she is already ahead at long range. The labels keep the range.
  This one function accounts for most of the disagreement, 63 situations, because the routines
  steer `close` and `engage-abeam` to the range it chooses (`bestRange`).
- **At long range the Apollo stands off** (33 situations). The labels say engage-abeam, for an
  eager captain.
- **Inside carronade range the Apollo stays** (22 situations). The labels haul off.
- **The careful *Circe* plays by temperament.** She takes the weather gauge as her strategy, works
  to windward, and stands off when hurt (about 50 situations). The labels have her close, like the
  eager captain, because her crew is raw. That was Claude's judgement, not yet confirmed by the
  user (question 1).
- **"She is raking us" by the reason alone.** A decision raised because she is raking us (or a
  raking chance) is sometimes answered as if she were not, because the alarm and the rules test it
  differently. The labels read the reason.

## The rules proposed

Each reads the same facts the rules read now. In order, the first that applies decides:

1. **Too close, or about to be,** inside the half-cable limit: haul off (as now).
2. **A raking chance,** by the facts or by the reason the decision was raised: rake.
3. **She rakes us or is about to,** by the facts or by the reason: bring the broadside to bear,
   else haul off.
4. **Whether to fight close** is decided by the odds at long range alone: each broadside that
   carries at 900 m, weighed by how well its people lay their guns (his own, and what he believes
   of hers). Under 1, he is the worse off at long range and closes (principle 1). At 1 or over, he
   keeps the range (1b and 2). The *Circe* scores 0.24 to 0.62, whatever she believes; the Apollo
   1.26 believing her smart, 3.23 believing her raw.
5. **A ship that closes:**
   - badly hurt (a fifth of her people out of action, the "great part" of the brief) with the
     enemy hardly touched (under 8%): haul off;
   - within carronade range: engage abeam;
   - else: close.
6. **A ship that keeps the range:**
   - within carronade range: haul off, unless the enemy is nearly beaten (a fifth of her people
     out), when he engages abeam to finish her;
   - else: engage abeam if eager, stand off if careful.
7. **His strategy:** close, if he means to close. Otherwise the weather gauge if he holds it, and
   if he does not, fight from leeward. Temperament no longer decides it.

What goes: choosing the weather-gauge plan at all (no label asks for it), and the careful captain
standing off when worse hurt (replaced by 5).

## What a prototype measured (2026-12-08)

The rules above were written into the code temporarily, measured, and taken out again. Nothing of
it is committed.

- **Against the labels:** 363 of 364 agree. The one that differs is the user's own block 6 (the
  Apollo hauls off; block 8, nearly the same, engages abeam). For Claude's 355 this agreement is
  circular: the labels were written from the same principles, so it shows that the principles can
  be put into code from the facts a captain sees, not that they are right. The independent check
  is the user's nine: eight agree.
- **The coded matches** (the coded Apollo against the coded *Circe*, eight seeds; par's fight):
  - Now: the *Circe* beaten in all 8, in 45 minutes on average; the Apollo loses 21 men on
    average, the *Circe* 76.
  - The prototype: the *Circe* beaten in 7, in 73 minutes on average. The Apollo is beaten once,
    in seed 3, with only 17 men out: not by her losses in men, so most likely by her wheel and
    braces (to be confirmed in L5). She loses 34 men on average,
    the *Circe* 72. No fouls, and none unfinished.
- **The swapped matches** (the crews exchanged): the *Circe* beaten in all 8 (now 6 of 8). With the
  smart crew she now keeps the range, as principle 1b says she should.

**What the prototype showed, to mend in the building:**
- **Hauling off can cost a rake.** In seed 3 the Apollo hauled off twice from carronade range; the
  *Circe* took up raking twice in the last minutes, and the Apollo was ruled beaten with few men
  lost. The haul-off routine opens the range with the enemy held abaft the beam. Against a ship
  that closes, that may offer her the stern.
- **The dance.** The *Circe* closes and the Apollo hauls off, again and again: in seed 1 the Apollo
  spent 22 minutes hauling off. That is why the fights run half as long again.

## Found while planning, and part of the plan

- **The labels can no longer be replayed in the game.** The corpus was generated before the
  laying-aback work landed (hoy-fixes, 2026-12-08), and that work changed how every ship heaves to
  and stops. The same seeds now play different fights from the first time a ship heaves to: of the
  364 situations, only 89, the early ones, replay in the current game. All 364 replay on the source
  as it stood at commit `ba93f74`, where the corpus was generated.
- **Regenerating the corpus would move the labels onto other situations.** `writeSituations`
  carries a label by the situation's name (such as `sham-s3-circe-12`), and keeps it if the label
  is still one of the options. After a change to the game, that name may mark a different moment of
  a different fight. Regenerating it now would attach most labels to the wrong situations, with no
  warning.
- **The corpus records the rules' answer when a decision is raised;** the fight acts on their
  answer when it falls due, 10 or 30 seconds later, and the two can differ.

## Work breakdown (test-first)

Each step is a red test first, then the code, then `./scripts/test.sh check`, then a landing.

- **L1. The labels kept as a test that does not depend on replaying the game.**
  - The rules read a plain record of the facts (`RuleFacts`: the range band and range, the gauge,
    the closest approach, the raking facts, why the decision was raised, the options, his
    temperament and belief, both ships' long-range odds, both shares of men out of action), made
    from the captain's look by one function. `codedAnswer` takes that record.
  - The labelled situations move to a file of their own, `test/fixtures/captain/labelled.jsonl`:
    each with its brief, its options, its label and note, and its facts. The facts for the present
    364 are taken once from the source at `ba93f74`, where they replay exactly. The live corpus
    (`situations.jsonl`, regenerated whenever the game changes) carries no labels.
  - A test scores the coded rules against `labelled.jsonl` and fails below a floor. At first the
    floor is the present 47%. L2 to L4 raise it.
  - `captain-corpus.ts score` prints the score and each disagreement. The paid Jev and Claude runs
    are over the labelled file, so their answers can be compared with the labels.
  - `writeSituations` keeps no labels by name any more.
- **L2. Fight close by the odds at long range.** Tests: the *Circe* against the Apollo closes,
  whatever she believes; the Apollo keeps the range believing her smart or raw; two equal ships
  keep the range. `bestRange` follows.
- **L3. His strategy.** Tests: a ship that closes takes "close" whatever her temperament; one that
  keeps the range takes the weather gauge when she holds it, and leeward when she does not.
- **L4. His plan by the seven rules.** One test for each rule. The floor in L1 goes up to 99%.
- **L5. What play shows.** Measured by the coded and swapped matches over eight seeds, before and
  after:
  - Hauling off without offering a rake: open the range with the enemy on the quarter only when she
    cannot cross the stern within the minute; else bring the broadside to bear first. Test: the
    seed 3 situation, where she now rakes the Apollo.
  - The dance: a ship that keeps the range opens it to her long guns' range, not beyond, and then
    engages abeam there. Test: in a coded match the Apollo spends no more than a few minutes in all
    hauling off.
  - Targets (the user, 2026-12-08: "Apollo should never lose"): the Apollo wins every coded
    match, over twenty seeds once V2 makes the *Circe* vary; no fouls; none unfinished; the mean
    fight no longer than about an hour.
- **L6. Par and the exercise.** Par is the coded fight, so it changes with the rules (the user:
  par is that the Apollo wins by a certain time on the clock; the exercise is failed by losing, or
  by not beating the *Circe* within the longer time allowed). Its time and losses change, and so
  the time allowed (half as long again as par, rounded up to the half hour). The sham fight is not
  to be made harder: the time on the clock is the pressure to be aggressive and win, as the service
  wanted. Also
  the sham fight's demo test (`test/cli/`), the working-up test, the golden hashes, and the coded
  matches in `docs/review/`. `docs/player/gunnery.md` and the help say how the *Circe* fights (she
  hauls off when badly hurt).
- **L7. The record.** The decision log, the handoff entry, "As built" here, and `CLAUDE.md`.

## As built (2026-12-08): L1 to L5

- **L1, as planned.** The rules read `RuleFacts` (made by `ruleFactsOf`); on the record they decide
  exactly as before (a test plays a fight and compares every decision). The 364 labelled
  situations are in `labelled.jsonl` with their facts, taken from the source at `ba93f74`: all 364
  replayed there, and the rules on each record gave the choice recorded then. `situations.jsonl`
  was regenerated from the present game, with no labels. `captain-corpus.ts score` prints the
  agreement and each disagreement, grouped.
- **L2 to L4, as planned:** 171 agreeing became 196 with L2 and 363 with L3 and L4, the one left
  being the user's own block 6, as the prototype found.
- **L5: what the matches showed, and what was mended.**
  - *Hauling off* now opens the range on `openingCourse`, her held on his quarter where his guns
    bear (straight away only inside the too-close margin). That alone took seed 3 from lost to won
    and cut the dance: the Apollo's time hauling off over eight seeds fell from about an hour to 39
    minutes.
  - *The stern chase.* The sham fight demo (the player keeping station on her beam, two cables off)
    at seed 4 fought fifty minutes with neither ship's broadside bearing: each kept station on the
    other's beam. Engaging, a captain now turns his broadside to her after 30 seconds unborne
    (`UNBORNE_S`), but not while closing bows-on until nearly at his range. She then rakes a player
    who follows her dead astern, so the demo answers the master's raking warnings yes, as the guide
    says.
  - *The mark boat.* Par's fight, keeping station on the *Circe*'s beam, passed within 30 metres
    of the mark boat, and our master warned of it (the first lieutenant's test of par's run). A
    coded captain now keeps 60 metres clear of buoys and boats, looking four minutes ahead
    (`clearHeading`): 87 metres in that fight, and nothing said.
  - *The range a ranger keeps.* At five cables, over twenty seeds, the Apollo won 17 and fired away
    all her blank in 3; at three and a half cables (`ENGAGE_OUTSIDE`, just outside carronade range)
    17 won, 1 lost (ruled unmanageable: her wheel and two sets of braces), 2 unfinished; the old
    closing rules won 20 of 20 in 49 minutes.
  - *Going in to finish her* (the user's choice, 2026-12-08): a ship that keeps the range closes once
    the enemy has a tenth of her people out and twice his share (`finishing`). Twenty of twenty won,
    58 minutes on average, the Apollo losing 26 men and the *Circe* 77; the swapped pairing 19 of 20.
    The rules then agree with 328 of the 364 labels: 35 where the Apollo kept the range against a
    *Circe* already clearly the worse hurt. The floor in the labels test is 328.
  - *Not mended:* a haul-off that the closer keeps pace with never opens the range (seed 1, about
    ten minutes): a fighting withdrawal with his guns bearing, left as it is.
- **L6, partly:** par is the coded fight and follows the rules; at seed 4 it is 50 minutes (it was 97
  under the old rules). The demo test, the help's sham fight topic and the guide (how her captain
  fights) are updated; `docs/review/matches-*.txt` rewritten. Test: the coded Apollo beats the
  coded *Circe* at seeds 1 to 8 (`test/cli/match.test.ts`).

## As built (2026-12-08): V1 to V5

- **V1, as planned.** Without `--seed`, each game the player starts (`npm start`, `play.ts new`)
  draws a seed from 1 to 99,999 (`drawSeed`, `gameSeed` in `src/cli/args.ts`) and prints "Seed N:
  npm start <level> -- --seed N plays this game again." It is kept in the journal and any recording.
- **V2.** A captain with a character answers from the rules with weights (`weighedAnswer` in
  `captain-rules.ts`): the rules' choice 3 in 4 (`DOCTRINE`), the other sound options the rest. The
  reflexes (rules 1 to 3, `reflexOn`) stay certain. *Sound*, as built: closing or engaging abeam;
  standing off only for a ship that keeps the range; hauling off only with cause (hurt by a heavy
  ruling's share, or a ship that keeps the range inside carronade range); never the weather-gauge
  plan, and raking and bringing the broadside to bear only as reflexes. Standing off was first
  allowed the *Circe* too: held by V3, it dragged fights past the time allowed, and a raw crew
  standing off is contrary to principle 1, so it was barred. The weights are flat: the plan's "more
  when the situation is clear-cut" was not built. Strategy varies the same way.
- **V3.** On a routine review the plan in hand gains the captain's `hold` (drawn 2 to 4), but only
  while the rules still choose what they chose when he took it (`Plan.then`); once they choose
  otherwise he has cause, and the plan gains nothing. Strategy is thought over again on a great
  change (the gauge changed hands for two minutes, `GAUGE_HELD`; a heavy ruling's share more out;
  half his powder gone) and leaves the plan in hand. Over twenty seeds the *Circe* changes plan on
  15% of routine reviews, half of them with cause (the plain doctrine: 11%, all with cause). The
  seed tests hold her to a quarter over their few seeds.
- **V4, as planned,** with the hold's bounds raised (above): `Character` and `drawCharacter` in
  `captain.ts`, the range a figure on `bestRange`, the alarm the horizon `factsOf` looks ahead for
  her standing to cross him (`foreseeOf`), the time to think a figure in `raise`. The *Circe*'s is
  drawn in `addEnemy` from the world's dice by name (`seedFor`), drawing nothing from them. The god
  view shows it, and what he has learned, under his mind.
- **V5.** Each time she stands to cross him (`Learnt.crossings`) he looks 15 s further ahead, to two
  minutes at most, and leans to engaging abeam among the other options; raked at an end within ten
  minutes, he looks the full two minutes ahead and does not choose a plan that offers that end
  (hauling off or standing off after the stern, closing after the bow).
- **The acceptance test, changed.** The plan's measure (the demo's orders, which rake her at a
  given minute in one game, do so at that minute in no more than half of twenty others) holds, at
  2 of 20, but it held before V2 as well (1 of 20): a new seed's wind changes the fight by itself.
  The test kept is of the captain alone: on the same day and the same start, two characters fight
  differently, and a plain captain the same every time (`test/orders/captain-character.test.ts`).
- **Found:**
  - *The coded Apollo now loses about one fight in forty.* Over seeds 1 to 40 she won 38, lost 1
    (seed 13) and left 1 unfinished (seed 29); before V2, 40 of 40. Both losses seen were
    "unmanageable": her wheel shot away by a ball through the stern quarter, two sets of braces cut
    before it was mended ten minutes later. At such a seed par is "not worked out" and the two-hour
    allowance applies. Seeds 1 to 8, which the suite plays, are all won.
  - *The swapped pairing* (smart *Circe*, raw Apollo; for review): 17 won, 1 lost, 2 unfinished of
    20, against 19 of 20 before.
  - *A yes to the master's raking warning ends keeping station:* his course replaces the order. The
    demo's orders, never ordering it again, fell far astern of a *Circe* hauling off in 5 games of
    21 (2 of 21 before V2). The guide now says to order it again.

## As built (2026-12-08): luck, par fought again, and the rematch

The user, on the one fight in forty the coded Apollo loses: "Doesn't losing one in 40 make
historical sense? Superior ships should win, but sometimes a lucky ball damages the rudder or takes
a mast." So the luck stays. What changed:
- **Par fought again.** When the master and first lieutenant's own sham fight is lost, par is worked
  out again from the same start and wind with fresh dice (`sailBy`'s `again`, `PAR_TRIES` 5 in
  `src/exercise/par.ts`): at seeds 13 and 29, which had no par, it is now 46 and 49 minutes.
- **The rematch.** A lost sham fight (ruled beaten, the powder spent, or the time run out) ends with
  "We have lost this round, sir. If you want a rematch, the Admiralty will likely grant it", and
  how: in a single level, quit and start it again (a new seed, so another day, wind and captain,
  V1); in working up, end the day (`rematchWords` in `src/present/text.ts`). On the board, whose
  dice are the same every day, the *Circe*'s character is now drawn by the day as well, so the
  next day's rematch meets another captain.

## As built (2026-12-15): steadier in close action (T57)

Since the rudder's drag (T50) every hard turn costs way, and the coded captains turned hard one way and then the
other as their plans changed. Now a rake and a broadside brought to bear are not thought over because she alters
course, and passing on a counter-course within reach a captain keeps his broadside on her and comes round with her
(the decision log and the handoff log, this date). The rules and their score are unchanged. Over seeds 1 to 40 the
coded Apollo loses three fights (five before), the losses still by "unmanageable"; the luck of V5 stands at about
one in thirteen, as it was before T50.

## As built (2026-12-15): a captain who is winning closes the range (T67)

Going in to finish her is now to grape range, a cable and a quarter, and for any captain who is winning the exchange:
she clearly the worse hurt over the fight (`finishing`, as before), the last ten minutes clearly his, or her fire
fallen by half while she is hurt. Losing the last ten minutes, or with a fifth of his own people out, he does not.
The range a close or engage-abeam plan holds is weighed each look, so he goes in within the plan he has. The rules
read it from `RuleFacts.exchange` and `goingIn`; the labels' score stays 328 of 364. Over seeds 1 to 40 the coded
Apollo loses three fights (four before) and no fight runs past two hours (four before).

## As built (2026-12-15): a chase that does not gain (T66)

A captain closing on her beyond his reach while she runs from him gives it ten minutes; gaining less than a cable
in the last ten, he crowds sail to press home, and ten minutes after that canvas is drawing, still not gaining, he
gives it up, hauls his wind and lies to, refitting what he can, until she comes within his reach or half an hour has
passed. The rules read it from `RuleFacts.chase` (`pressesHome`, `givesUpChase`); the labelled situations carry no
chase, so the score stays 328 of 364. Over seeds 1 to 40 the coded Apollo loses two fights (three before); the
decision log and the handoff log, this date, have the rest.

## A captain who cannot be learned by rote

The user, 2026-12-08: a coded captain must not be one the player learns by trial and error and then
exploits ("a helpless algorithm"). He should adapt, and not always make the same choice. He should
also be committed to a strategy and a plan, not re-choosing at random and failing by it.

**What exists now:**
- **Commitment, yes.** His strategy is decided once, at the start, and not asked again. His plan is
  reconsidered only on a review every three minutes or on an alarm (she is about to rake him, a
  raking chance, she alters course, the plan succeeded or failed, a heavy ruling); an alarm of one
  kind is not raised again within a minute. Jev and Claude are told the plan in hand and may answer
  that it is still the right one.
- **Variety only from Jev and Claude.** Their answers are probabilities, and his choice is drawn
  from them with his own seeded dice (`drawChoice`). The coded rules put all the weight on one
  option. Offline, in par, and whenever no answer has come in time, the same situation always gets
  the same choice.
- **Every game is the same game by default.** A game starts at seed 1 unless `--seed` is given: the
  same wind, the same gusts, the same coded choices. A trick that worked once works every time.
- **No adaptation.** He keeps no memory of what the player has done.

**The work:**
- **V1. A new seed for every new game.** Drawn once at the start (the only use of the clock in the
  game) and shown, written to the command log and the journal, so that any game can be replayed;
  `--seed` keeps a game fixed, and tests always fix it.
- **V2. The coded rules answer with weights, not one choice.** The rules' choice carries most of the
  weight (about three in four; more when the situation is clear-cut, as judged by how far the facts
  lie from the rules' thresholds); the other sound options share the rest. Unsound options carry
  none: no hauling off from a raking chance, no closing inside the half-cable limit. Rules 1 to 3
  are reflexes and stay certain, for every captain: too close, he hauls off; a raking chance, he
  takes it; she rakes him or is about to, he brings his broadside to bear or hauls off. Drawn with his own dice, as Jev's and Claude's answers
  are. The labels test (L1) then asks that the labelled option carries the most weight. The
  Apollo's own coded fight, for par, takes the rules' choice plainly: par is the doctrine.
- **V3. Commitment by weight.** On a routine review the plan in hand carries extra weight, so he
  seldom changes it without cause; on an alarm it carries none. His strategy is reconsidered only
  on a great change: the weather gauge won or lost, a heavy ruling against him, half his powder
  gone. Test: over twenty seeds he changes plan on a routine review in no more than one review in
  five.
- **V4. Each captain his own man.** At the start of each game a few figures of his character are
  drawn, within bounds: the range he likes to fight at (a quarter either way), how soon he takes
  alarm at a ship standing to cross his bow or stern (the minute now, between 40 and 90 s), how long
  he thinks (between half as long and half as long again), and how strongly his plan holds him. The
  god view shows them.
- **V5. He learns the player, within the fight.** He counts what she has tried: each time she has
  stood to cross his bow or stern, he watches for it sooner (V4's alarm time lengthens) and weighs
  bringing his broadside to bear higher; raked once, he does not offer the same end again for a
  while. Across games he remembers nothing, for now (below).
- **The acceptance test for all of it:** one fixed set of the player's orders, the play harness's,
  that rakes the coded *Circe* at a given moment in one game, does so in no more than half of twenty
  games at other seeds. And the coded *Circe* still never beats the coded Apollo.

## Answered by the user (2026-12-08)

1. **The careful *Circe* closes:** her raw crew decides it, not her temperament.
2. **Par follows the new rules:** par is the Apollo beating the *Circe* by a time on the clock; the
   exercise is failed by losing, or by not beating her within the longer time allowed. The sham
   fight is not to be made harder: the clock is the pressure to be aggressive and win.
3. **The Apollo never loses** a coded match.
4. **A captain who cannot be learned by rote** (the section above): wanted.
5. **V1, the seed:** random for every new game the player or UAT starts, at every level; fixed
   seeds for testing (the tests, the corpus, the matches, the golden hashes and the benches always
   name theirs).
6. **V2, how often he takes the rules' choice:** about three times in four, as a start, and only
   in his choices of strategy and plan. The reflexes are certain for every captain: too close, he
   hauls off; she stands to cross his stern or bow with her broadside, he turns to avoid it or
   bring his own to bear. With that, the go-ahead to build.
7. **Going in to finish her:** by the labels alone the coded Apollo lost or ran out of powder in a
   few fights in twenty; the user chose to add the finishing rule (As built, L5) over keeping to
   the labels exactly or going back to closing.
8. **The chase guns:** not allowed in the sham fight; the Port Admiral would see the ships fight
   with their broadsides (the user, 2026-12-08). Chasers, laid on the pitch, are on the roadmap.

## Out of scope

- Jev and Claude as the captain's mind: unchanged, though their paid runs would be made over the
  labelled file.
- The *Circe*'s shot and aim (`shotAndAim`, raking fire R5): unchanged.
- Loadouts, and the first lieutenant recommending them: milestone 2.
- A captain who remembers the player from one game to the next (a reputation kept in the save:
  "he has heard of you"): proposed for the roadmap, not this plan.
