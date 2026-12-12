# The first command: a playtest before the UAT (T18)

Ticket T18 (`docs/design/tickets.md`): an agent plays `first-command` before the user does, so that the
UAT goes to judging the game rather than to finding faults. This file is the report. Nothing in `src/`,
the tests or the fixtures was changed.

**The build played** was `main` at 51ffa0d (2026-12-12, before T16 and T17 landed). T16 (the engine made
quicker) left the golden hashes unchanged, so the same orders play the same game on today's `main`.
T17 changed the deck page: the remarks on the deck pictures below are of the page before it.

**How it was played.**
- Every game was played with `npx tsx src/cli/play.ts`, a move at a time, offline: orders were read by
  the lexicon alone. A line it could not place is listed as a reading gap, not as a fault.
- The orders were in a player's own words, from `docs/player/` and the in-game help, not from the code.
- `play.ts` has no `--damage` flag, so the games with the umpires' damage used a scratch wrapper,
  kept as `games/pt/umpires-move.mts`. It is `play.ts`'s move with `world.damage` set before the
  replay (see "The harness" at the end).
- Five sessions played: this one, and four agents briefed from it, one plan each. Each finding below
  gives its seed, its damage mode and its game log under `games/pt/` (gitignored, kept in the
  `playtest` worktree, `.claude/worktrees/playtest/games/pt/`).
- A log is replayed with `npx tsx src/cli/play.ts move <log> "<order>"`, or watched with
  `npm start -- --replay <log> --viz`.

**The games.** Ten games, seeds 1 to 6, all played to the evening fog unless noted.

1. **The demo's plan.** False colours, close the convoy, take merchants by boat, then the escorts.
   - Seed 1, real damage (`s1demo.jsonl`).
   - Par was met: both escorts struck, three prizes.
   - The Admiral: "great satisfaction ... A creditable first command."
2. **The private signal and the fog.**
   - Seed 6, real damage (`s6sig.jsonl`, `s6b.jsonl`), played to 11:53.
3. **A straight fight with the gun-brig.**
   - Seed 2 with the umpires (`fight/s2u.jsonl`): three prizes, "creditable".
   - Seed 5, real damage (`fight/s5r.jsonl`): all six vessels struck, four taken, "creditable".
4. **A chase with the chase guns, then hauling off to refit.**
   - Seed 3, real damage (`chase/s3.jsonl`). The Vigilante never struck. We lost 33 killed and 57
     wounded of 121. The Admiral: "Something has been done".
   - Seed 4 with the umpires (`chase/s4.jsonl`): both escorts struck, four prizes, "creditable".
5. **Taking prizes and signalling them.**
   - Seed 4, real damage (`prizes/s4.jsonl`): three prizes, "creditable". Played on after the letter
     to try the tow and getting the cutter back.
   - Seed 6 with the umpires (`prizes/s6.jsonl`), played to 10:26.
6. **The escorts pressing a slack or beaten sloop.**
   - Seed 5, real damage (`beaten/g1.jsonl`): "Something has been done".
   - Seed 6 with the umpires (`beaten/g2.jsonl`): ruled beaten and never boarded. The Admiral is
     "disappointed".

## Worth the user's time at the UAT

These are the findings that change how the level plays, or that a player meets in an ordinary game.
The first four make the game behave wrongly in front of the player. The rest are for the user to judge.

1. **The broadside stays silent after the bow chasers are shifted, and the guns go quiet unexplained.**
   - Seed 4, umpires, and seed 3, real.
   - To reproduce: "beat to quarters", then "shift guns to the bow ports". Only the two chasers are run
     out, and the status says "guns partly run out".
   - From then on "fire at the Furet as they bear" answers "No gun bears on her yet." That was seed 4 at
     10:20, with the Furet 4 cables on our beam.
   - "engage" and "keep the Vigilante on our beam" fire nothing either. On seed 3 the broadside was
     silent for 70 minutes, until "run out the guns".
   - The guide (`gunnery.md`) says that with none run out the first lieutenant offers to run them out.
     Two chasers count as some, so he never offers.
   - On seed 3 the powder then stood at 1406 from 10:47 to 14:06 while our losses rose to 90 of 121.
     "run out the larboard guns" and "load the guns" were acknowledged and nothing fired. The only
     word given was "The guns are short-handed: I'm making up the crews" (09:43).
   - The chase agent's guess, not confirmed: too many men were away (the boats and the work parties) to
     work any gun.
   - Prizes, seed 4 (real): the guns were silent for 12 minutes at 1.75 cables under "engage"
     (10:24 to 10:36), with no word of the guns holding.
2. **A beaten sloop is never boarded, and the escorts that "press" do not close.**
   - Seed 6, umpires (`beaten/g2.jsonl`): the first lieutenant warned "The Vigilante's bearing down on us,
     sir ... she takes us for beaten" at 08:59. The escorts then lay 4 to 5 cables off for an hour.
   - At 10:23, with the Vigilante half a cable off: "The umpires rule us beaten, sir." She then drew off,
     to 13 to 15 cables by 11:48. We lay hove to under bare poles until the fog.
   - Seed 5, real: "bearing down" at 10:17, and by 11:09 "Vigilante has the heels of us".
   - Seed 3, real: 90 of 121 down, past the guide's three in five, and no escort came.
   - So the guide's "taken" ending (the letter from a prison in Brest, the court martial) could not be
     reached in any game. The beaten agent's guess, not confirmed: an escort's duty to keep within half
     a mile of her merchants wins over boarding.
3. **The game sticks in a collision under the normal auto-pause.**
   - Seed 6, real, the log `s6b-stuck.jsonl` (09:27).
   - With the Deux Frères half a cable ahead for five minutes and no warning: "We've run down the Deux
     Frères, sir, fair on the stem!"
   - After that every `resume`, `next`, "heave to" and "steer north" came back at 09:27 with "We've
     struck the Deux Frères with the starboard bow, sir." Each moved the clock by half a second.
   - Only "autopause off" got her clear. The Deux Frères then struck at 09:28.
   - Running down our own boats and prizes came up in three more games:
     - Seed 1: our jolly boat, sent off while we were hove to (12:02 to 12:04).
     - Seed 2: "We've struck the jolly boat with the starboard bow, sir" (10:34).
     - Seed 6, umpires: "intercept the Deux Frères" ran down the struck Marie-Jeanne a cable ahead
       (08:35). The damage report after it said "No damage to report".
4. **Laying a prize aboard: the gun-brig cannot be, and one merchant took two hours.**
   - Seed 1, real. "lay the Vigilante aboard" (she had struck) answers "Officer of the watch: I don't
     understand, sir: unknown sail plan "fore lug and mizzen"". It leaves "Orders: lay Vigilante aboard"
     with the helm the captain's, and nobody steers for her.
   - It was tried twice: at 12:09 with her 13 cables off, after which we sailed two miles away, and at
     12:56 a cable off (`s1demo-1224.jsonl` ends just after the first, `s1demo-1306.jsonl` after the second). "lay
     the Sainte-Anne aboard" works.
   - The hail is for a chasse-marée's sails. A brig, and so the gun-brig, has none of that name.
   - Seed 5, real (`fight/s5r.jsonl` from 11:53): "lay the Marie-Jeanne aboard" took until the fog and
     never got alongside. The master was under close-reefed topsails in force 3 and missed stays twice.
     He said "She's lain ten minutes in irons, sir" twice, and the prize was "making next to no way".
   - At 13:18, 45 yards off: "We'll overrun Marie-Jeanne, sir, even with every sail spilled." The same
     order from hove to goes straight into irons (11:31).
5. **Engaging the second escort, and the master's offers in action.**
   - **The master stays on the struck brig.** Seed 1, real, `s1demo-1052.jsonl` (10:27:50). After the
     Vigilante struck, he "hove to here, astern of her" under "engage Vigilante" while the Furet raked
     us.
     - "engage the Furet", with her 2 cables off, got only "Fire as they bear, aye aye, sir". His orders
       stayed "engage Vigilante, closing on her quarter", and she lay hove to for 20 minutes.
     - The same order with the Furet 6 cables off worked. Seed 5 did the same.
   - **"Yes" to dodging a rake ends the engagement.** Seed 1 (09:38): the master's offer "She'll cross
     our bow within the minute, sir, and rake us. Shall we alter course six points to larboard?"
     answered yes gets "I leave off closing Vigilante: you have the ship, sir."
     - Five minutes later the Vigilante took us for slack ("our guns have been silent").
     - Station keeping ends the same way (seed 2).
   - **The master's own station puts our stern to the enemy.** Seed 2, "keep the Vigilante on our beam"
     (10:02): he chose her far beam, we were raked from astern, and then he asked leave to turn away.
   - **A rake reported that never happened.** Seed 5, real: "cross her stern and rake her" (09:47) and
     "rake the Vigilante" (09:57). Both ended "We've crossed Vigilante's stern, sir. Steady on NE" with
     her 1 to 3 cables ahead in the god view, and not a gun fired. The pictures are
     `s5r.095031.png` and `s5r.101131.png`. On seed 2 the same order worked.
6. **The private signal is never reached (for the user to judge).**
   - Under French colours the near merchants come to sail astern of the sloop (as the guide says). They
     come within hail or doubt her, and give the alarm before she is within a mile of the gun-brig.
   - Seed 1: 08:32. Seed 6: 08:28 standing NE, and 08:39 after first standing east to pass the Deux
     Frères.
   - The whole convoy knows her within minutes, and the Vigilante clears for action. So the challenge
     and the ruses for gaining time ("gain time", "foul the signal halyards", the gun to leeward) never
     come into play.
   - Should the ruse be reachable without first dealing with the near merchants?
7. **There is no fog in the level (for the user to judge).**
   - The "fog bank" is a point eight miles ENE that the merchants steer for (`FOG_BANK` in
     `src/exercise/first-command.ts`).
   - Seed 6 sailed through it by 11:53 in clear weather, in both the god view and the deck view.
   - So the guide's "Lost in the fog" (a runner lying to, an escort searching by her captain's character,
     the bell and the gun heard) cannot happen as the level stands.
8. **Hauling off to refit.**
   - Seed 3, real, the log to 10:09, then "haul off and refit". The answer was: "I'll stand away out of
     their reach and heave to. I leave off keeping station on Furet: you have the ship, sir."
   - The con said the helm was the captain's. "what are your intentions?" got "I have no intentions of my
     own, sir: you have the ship." Yet he did the refit ("She's refitted", 10:47). The guide says the
     order hands the ship to the master.
   - Meanwhile the Vigilante closed from 5 to 1.5 cables, holed our canvas and put a shot below the water
     (10:21 to 10:43). Nobody said so until "She's pressing us again, sir" when the refit was done.
9. **Prizes and the escorts.**
   - **Retaken under our guns.** Seed 3, real, the log to 09:06: "Deux Frères is ours", and at once
     "The Vigilante's making for the Deux Frères ... she means to retake her". We were hove to 4 cables
     from the prize, with the Vigilante 6 cables from us.
     - Retaken at 09:10. The guide says an escort tries this only when you are out of her long guns'
       reach.
   - **A prize hove to by our signal stays hove to.** Seed 6, umpires: "signal the Deux Frères to steer
     north-east for one mile and heave to" (09:27). She stayed hove to while both escorts came for her
     (09:50 and 09:52), and she was retaken at 10:01.
     - Her prize master never bore away, although his standing orders are to keep two miles from the
       enemy.
   - **"Close" does not bring a prize to hail.** Seed 4, real: after "signal the Marie-Jeanne to close" she
     stood away to 11 cables (13:17 to 13:55), and the Sainte-Anne to 7.
     - Seed 6: "close" left the Marie-Jeanne 1.5 to 2 cables off. "take the Marie-Jeanne in tow" was then
       refused three times: "We must be within a cable and a half of Marie-Jeanne to pass a hawser, sir."
10. **The boats, and who is in them.**
    - **Slow to reach a prize to windward.** Seed 1: 25 minutes to a prize 3 cables to windward, "three
      quarters of a knot, steering W by S". Seed 4, umpires: over two hours from 1.5 cables, boarded only
      after the order was given again.
    - **"Mr Lisle" is in two places.** He takes the cutter to one prize and is sent in the jolly boat
      ("Mr Lisle will take her to Furet"), the guide's master's mate being forgotten. He boards a prize
      laid alongside while he is still in the cutter miles off. The first lieutenant says "Send the
      cutter, and Mr Lisle will take possession of her" while the cutter is in tow of a prize.
      - Seen in seeds 1, 3, 4 and 5.
    - **"The cutter is lying by her prize" is false.** It is said when she is 2 to 3.5 miles from her
      prize (her prize sailed off under its standing orders), and when she has no prize at all.
    - **The jolly boat is blamed for the cutter's signal.** "The jolly boat has not answered our signal to
      take possession of the Sainte-Anne, sir" (seed 4 real, 11:37 and 12:07; seed 2).
11. **The Jeune Adèle has two or three names.**
    - The master's list calls her "a strange sail", then "the lugger", then "a chasse-marée". It still
      calls her "The lugger" at 1.5 cables and after she is ours.
    - The officer of the watch and the first lieutenant name her "Jeune Adèle" from the start, even
      before she is sighted (seed 3, 08:36).
    - Her striking is told twice, once under each name: "Jeune Adèle has struck, sir!" and "The lugger
      has hauled down her colours." Seeds 4, 5 and 6.
    - Orders by her name are not understood: "send the jolly boat to the Jeune Adèle", "lay the Jeune
      Adèle aboard", "intercept the Jeune Adèle". "the lugger" works.
12. **`resume` at a question declines it with "Aye aye, sir."**
    - The help says to answer the ⚑ with resume to carry on. Typed at a yes/no question, it drops the
      question as a no, answered with a bare "Aye aye, sir".
    - Seed 6 (08:39): "Shall I hoist our own?", then resume, "Aye aye, sir", and the colours stayed
      French.
    - Seed 1: the topgallants were not clewed up, the boatswain got no hands, the retreat was not beaten.
13. **Too many stops in action (for the user to judge).**
    - Under the normal auto-pause the game stopped every one or two minutes in action. All five sessions
      said so.
    - What stops it: "Larboard guns bear", "She'll bear on our starboard side in two minutes" every three
      minutes, "Our canvas is holed in two places", the wind shifting a point, three or four "Shall I have
      it bent?" in a row, and "Master: Steady, sir: E.".

## Stuck or crashed

- **The collision loop** (item 3 above). Seed 6, real, `s6b-stuck.jsonl`.
- **The god-view picture timed out** once in three games: "No picture: page.waitForFunction: Timeout
  30000ms exceeded". This was on the first move. Later pictures worked.
- **Picture moves crash late in the day** (see "The harness").

## Orders misread or not obeyed

Besides items 1, 4, 5, 9 and 12 above:

- **"Which vessel?" answered with her name is not understood.** Seed 5 (09:51): "rake her" got "Which
  vessel, sir, Vigilante, Furet, ... or the lugger?" with no ⚑ flag. The answer "Vigilante" got "I don't
  understand, sir."
  - "lay her aboard" with two vessels struck offers our own prizes and boats in the list: "Vigilante,
    Marie-Jeanne, Sainte-Anne, Furet, the boat or the cutter?" (seed 1, 12:56).
  - With one vessel struck, it still asks (seed 3). The guide says it takes her.
- **The approach is slow.** "take the weather gauge of the Vigilante" (seed 5, 08:05 to 09:02) and
  "engage" from 3.5 miles hung back.
  - At 08:20, with her 3 miles off and us making 1 knot: "We'll overrun Vigilante, sir: I cannot hold
    her under two knots." He circled (`fight/s5r.085000.png`).
  - Closing 3.5 miles took 1¾ to 2 hours in force 2 to 3.
- **"engage" given within range leaves the helm as it was.** Only "Fire as they bear". The master kept
  the leftover order and sailed away from her (seed 5, 10:12). This matches the guide, but a player
  expects her to be brought abeam.
- **"keep the Vigilante on our beam" puts us on her beam.** Seed 3 (09:19): "Keep station on Vigilante's
  starboard beam, a cable off". She lay two to four points before our beam, no gun bore, and she took us
  for slack.
- **"engage the Furet" from hove to sails the wrong way first.** Seed 5 (10:29): it tacked into the wind's
  eye at -0.5 knots, then wore. It was 15 minutes before she was closing.
  - "make for the Vigilante" (seed 6, umpires, 12:15) stood away from her, 2 cables off, before tacking.
- **"Heave to" with the main topsail shot away.** Seed 6, umpires (10:07 to 13:52). The status said
  "(hove to)" while she sailed large at 2 knots and drifted 1.5 miles.
  - "heave to" got "aye aye" and nothing changed. "Back the main topsail!" and "Hove to, sir." came
    with that sail split. The master never said he could not heave her to.
- **Hove to under all sail.** Hove to with "17 sails set", studding sails and all (seeds 4 and 5).
  - Under "engage" after heaving to, the courses were never set again (seed 1, 2 knots in force 3)
    until "set all plain sail".
  - The studding-sail question: "Shall I take them in and leave her under all sail?", then yes, then
    "Aye aye, sir: all sail", and nothing was taken in (seed 4, 09:15).
- **Orders refused rather than kept for later.**
  - "run out the guns" while clearing for action: "We're not cleared for action yet, sir: three minutes
    more." (seed 1).
  - "send the jolly boat ..." while the cutter is in the way: "The cutter lies on the boat rope..." It was
    dropped, and had to be given a third time (seed 2).
- **Taking possession with way on.** "send the cutter to take possession of the Marie-Jeanne" with
  2.5 knots on. The master went on making for the Vigilante, and nobody offered to heave to. The boat
  waited "when the way is off" until I ordered it (seed 1).
- **"make sail for Plymouth" is read as a sail plan.** "signal the Vigilante to make sail for
  Plymouth" got "No such sail plan, sir." "sail for Plymouth" works (seed 4).
- **Fishing the mainmast.** Seed 5 (12:19): "Five men to fish the mainmast ... 96 minutes". The guide
  says twelve men and forty minutes.
- **The pumps.**
  - "man the pumps" sent seven men, not eight. It left "the three aftermost guns a side without crews".
  - "put ten men on the pumps" got "There's nobody left to take, sir."
  - The next orders found twelve hands to spare to fother, and five more to fish (seed 5, 12:19).
  - The well was a dry 1 ft 3 in the whole time, and nobody said so.
- **The carpenter names the wrong mast.** Seed 4, real: "The foremast is wounded, sir: a shot in it"
  (10:18). Then "fish the foremast" got "The foremast is sound, sir: there's nothing to fish." It was the
  fore topmast.
  - The first lieutenant asked for the carpenter's hands before the carpenter had found the wound
    (10:10 against 10:13). The same came up in seed 5 at 12:11.

## Officers silent, wrong or repeating themselves

- **"Our guns have been silent" while they were firing.** The escorts take us for slack, and the first
  lieutenant says so, while the powder count was falling:
  - Seed 1: the Furet at 10:00, with the powder going from 1419 to 1396.
  - Seed 2 (09:48) and seed 5 (09:59): three minutes after a 27-round fire.
  - Seed 4 (10:25).
- **The guide's rule for "slack" leaves out a condition.** The code (`src/orders/press.ts`) also needs
  the escort to have fired on you in the five minutes. And "your guns' reach" means the long sixes'
  4.9 cables, not the carronades'.
  - Seed 5: silent at 6 to 7 cables for 40 minutes, and nothing happened.
- **The master repeats himself every minute.**
  - "I must make sail to keep pace with Vigilante, sir: all sail." came 14 times in 15 minutes (seed 5,
    11:31 to 11:46), and about 10 times on seed 4, while already under all sail.
  - It then became "...: all plain sail" each minute. That is less sail, not more.
  - In the same minute: "I make Vigilante three and three quarters knots" and "I must shorten sail not
    to overrun Vigilante" (seed 5, 11:00).
  - He sets all sail, studding sails included, on a mainmast the carpenter says "wants fishing before
    she carries much sail". Seed 1 (10:55) and seed 3, the latter with nine shots in the mast.
- **"She'll bear on our starboard side in two minutes, sir"** comes every three minutes in action. It
  never names the vessel, and is given with no order to fire (seed 1, while hove to at 09:20).
  - It contradicts itself in the same minute: "She'll bear on our larboard side in two minutes" with
    "Larboard guns bear", then "No gun bears on her yet" (seed 3, 08:47).
  - "Larboard guns bear, sir." stopped the game four times while we were laying a struck prize aboard
    (seed 4).
- **The losses.**
  - "how many men have we lost?" got "I can't give you a count in the thick of it, sir" after the
    surgeon's "Six killed, sir, and nine wounded" (seed 1, 10:24 against 10:27).
  - The surgeon counts while the fight goes on: "Twelve killed, sir, and 24 wounded" at 11:26, with the
    Vigilante 2 cables off and more men down at 11:31 (seed 5).
  - "Several men down at the guns, sir: the wounded are being carried below." was said twice in one
    line (seed 1, 10:13).
- **Under the umpires, the damage report is empty.** It said "No damage to report, sir" after "canvas
  ruled holed", "spanker sheet ruled cut" and five shot lodged (seed 2, 09:15 and 09:30).
  - "how many men have we lost?" got "We've lost no men" with ten ruled out of action.
  - The umpire's lines do not say whose ship: "Umpire: Her mainstay ruled cut."
  - The guide says the damage report gives everything the umpires have ruled.
- **The umpires rule us beaten, and the colours cannot come down.** Seed 6, umpires: "The umpires rule us
  beaten, sir. We are to haul down our colours."
  - "haul down our colours" got "I'll not do it without your plain order to surrender, and the game gives
    none." That is the game speaking, not the midshipman.
  - "we surrender" is not understood.
- **"what vessels are in sight?"**
  - Prizes taken are still listed as "struck" ("Furet E, 10 cables, struck" after "Furet is ours"),
    while other prizes have no tag at all. The guide says the list tells struck from ours.
  - Vessels that have run or fallen astern drop out of the list without being named as lost to sight.
    Seed 2 lists them twice after the day ends: "Deux Frères ESE, 4 miles; ... Escaped: Sainte-Anne,
    Deux Frères and Jeune Adèle".
  - "; A strange sail" is written with a capital A in the middle of the list.
- **Our jolly boat, in tow of a prize, is sighted as a stranger.** "Sail ho!", "The strange sail is a
  boat, sir.", then "The boat is a boat, and shows no guns, sir." (seed 1, 12:03 to 12:35).
- **The well, "holding steady" as it rises.** "One foot three inches", then four, five and six inches,
  each "and holding steady" (seed 1). The status gives one shot hole where the carpenter has found three
  (seed 5).
- **The order of reports.**
  - Seed 5 and 6 at 08:00: "Vigilante has hoisted her colours ... She has seen the convoy's alarm"
    comes before the lookout reports the alarm.
  - "Marie-Jeanne stands on, sir: the shot has not brought her to." and "Marie-Jeanne has struck" come in
    the same minute (seed 5).
- **The guns hold for a prize in the line of fire without a word.** The god view shows "guns holding:
  Vigilante in the line" (seed 5, 10:32). The guide says the first lieutenant says so.
- **No answer at all.** "where is the fog bank?" prints nothing.
- **Wording.**
  - "close her on her quarter to 1.66 cables", against "1.75 cables" in the orders line.
  - "mended in 4 hours 32 minutes 42 seconds".
  - "Marie-Jeanne SSE, 0 cables".
  - "the Deux Frères's pendant".
  - The brig's boom mainsail is also called "the spanker". A sail shot away still has "the boom mainsail
    sheet is cut".
  - "Our starboard guns are falling short, sir: with this heel they won't elevate enough", at a heel of
    0 to 3° in force 3 (seed 1).
  - "Furet has the heels of us" just after her fore lug was shot away (seed 1).
  - Words and figures are mixed: "Three killed, sir, and 13 wounded".
- **The letter to the Admiral.**
  - It says prizes were "sent in under a prize crew" when none was signalled to a port (every game).
  - It says "the fog came down before I could take possession of all of them" when one of the two was
    taken. Seed 4 says the same when the day ended by work done, with 34 minutes left before the fog.
  - Seed 6, umpires: "We exchanged fire with the escort" with not a gun fired, and "the sloop sustained
    no loss in men" with 47 of 121 ruled out. That we were ruled beaten is not mentioned.
  - The Admiral says nothing of 33 killed and 57 wounded (seed 3).
  - "six killed and 9 wounded".
- **The certainty figure is not updated.** The god view shows "takes us for an enemy (ordinary master,
  90% sure we're French); alarm given" (seed 6, 08:28).

## The ships doing something odd

Besides items 2, 3, 4 and 9 above:

- **The jolly boat runs into her own ship.** Lowered under our lee while we were hove to, she sailed
  across our bow ("Jolly boat close aboard, ahead ... Her course will touch it"), then "scraped down our
  starboard side" and "touched ... with the starboard quarter".
  - That is three stops in a minute (seed 1, 12:04). On seed 2 we ran her down.
- **"Hove to" at 2 knots.** "Hove to, sir." with 2 knots on and the wind on the quarter, the status
  saying "sailing large" (seed 3, 08:47).
  - After the Vigilante struck (seed 1), the master hove to astern of her and drifted to half a cable
    of her.
- **The crew status sticks.** It read "wearing: come to" for twenty minutes after the wear was done
  (seed 6, umpires).
- **A prize under "follow me" sails into the fight.** She lay within half a mile of the Vigilante until
  signalled to keep two miles off (seed 4).
- **Every merchant ends up under our guns in a close fight.** A merchant sheltering a cable and a half
  beyond the gun-brig is within our two cables when we fight her close. So on seed 5 four struck in the
  close fight without being sought (`fight/s5r.102015.png`). That is the rules as written, and it makes a
  plain fight take the whole convoy.
- **Status words.**
  - The point of sail flips between "running before the wind" and "sailing large" at the same wind
    (two points on the quarter) from one status to the next.
  - "all plain sail" is shown with three sails shot away.

## Pictures wrong

- **The deck view's people.** In every picture two men stand at the captain's shoulder, a red cap and a
  black hat, filling a third of the view. An officer in blue stands on the centre line.
  - The figures nearest the camera are clipped huge (`s1demo.094013.deck.png`,
    `s6b.115332.deck.png`, `chase/s3.092310.deck.png`, `fight/s5r.093932.deck.png`).
  - `the-deck-drawn.md` has them step out of the captain's line of sight.
  - T17 has since rebuilt the figures as one mesh; whether they still stand there was not looked at.
- **The sea is drawn on the deck.** A patch of sea on the deck in the waist, larboard side
  (`s1demo.094013.deck.png`).
- **The deck clock.** It reads time since daybreak, "on deck 1:40:13" at 09:40, not the ship's time.
- **Deck labels.**
  - "Deux Frères 0 cables" at the top edge while she is hidden under the bow (`s6b.092707.deck.png`).
  - Labels clipped at the right edge ("Vi").
  - Labels overlap ("Deux Frères 5 cables" over "The cutter 5 cables").
- **The god view in close action.** The names, colours and beliefs of ships within a few cables of
  each other lie on top of each other and cannot be read (`s1demo.083250.png`, `chase/s3.092644.png`,
  `beaten/g1.102339.png`).
- **"British colours (false)" on our own prizes** in the god view (`fight/s5r.131807.png`,
  `prizes/s4.132510.png`).
- **No fog anywhere** (item 7): the deck and the god view show clear weather at the fog bank.
- **Looked right:** holed sails on deck (`beaten/g1.114608.deck.png`), the guns at the ports, the cutter
  on the booms.

## Reading gaps

Lines the lexicon could not place, offline. With keys, Jev and Claude would try them.

- "what sail is she carrying?" (`sails` prints the list of plans, not what is set)
- "how far can we see?"
- "how is the wind?"
- "why are the guns not firing?", "why aren't the chasers firing?"
- "how many guns can we work?"
- "man the guns"
- "answer the private signal" (the guide says "answer it" gets his regrets)
- "port your helm"
- "where is the fog bank?" (no answer at all)
- "we surrender"
- "keep the Furet on our starboard beam" ("keep the Furet on our beam" works)
- "Vigilante", as the answer to "Which vessel, sir?"
- "send the jolly boat to the Jeune Adèle", "lay the Jeune Adèle aboard", "intercept the Jeune Adèle"
  (item 11)
- "tell the prizes to stay out of range of the escorts"
- "signal the prizes to send the cutter back", "send the cutter back to us"
- A vessel out of sight: "make for the Sainte-Anne" got "I see no sainte anne hereabouts, sir. Which
  mark?" It is in lower case, and "mark" is used for a ship. `docs/player/sight.md` promises "The
  strange sail was last seen ..., sir."

## Observations of balance and fun (not faults)

- **What reads well.**
  - The warning shot and the chase guns read as the guide describes. Seed 4: one warning shot at
    13 cables, and the Jeune Adèle struck. "make for the Deux Frères" with "fire the bow chasers at the
    Deux Frères" gave "stands on" twice, then she struck.
  - The prize signals, answered with the jack within a minute.
  - Laying a struck chasse-marée aboard (the Sainte-Anne, the Deux Frères, the Furet).
  - The tow, and getting the cutter back from a prize.
  - The officers' damage lines: the boatswain knotting, the carpenter, the surgeon's count, the hands
    asked for.
- **"intercept" works against the chase guns.** It steers for the meeting point, so a runner crossing
  ahead stays on the beam, and the bow chasers never bear. "make for" serves them better.
- **The fight is quick and the approach is slow.**
  - Once close, the carronades decide it in minutes: on seed 2 the Furet was beaten in 6 minutes, and the
    Vigilante after one rake and two minutes more.
  - The gun-brig's long sixes never tell.
  - The 3.5 miles to her took the master up to two hours.
  - Par came on seed 4 with nothing from the player but `resume` and `no` under the master's engage.
- **A straight fight takes the whole convoy.** The merchants shelter under the gun-brig and so strike in
  the close fight. The ruses and the chase are optional.
- **The two damage modes are far apart.**
  - Seed 3 (real): 90 of 121 down, mostly while our guns were silent (item 1).
  - Seed 4 (umpires): about 18 men ruled out all day.
  - A player who meets item 1 under real damage is cut to pieces without knowing why.
- **The beaten and slack endings cannot be reached in practice.**
  - Real damage counts a sloop beaten at 73 men down, six feet of water, or the wheel gone. By 14:00 on
    seed 5 she had 43 down and a dry well.
  - Being slack counts only within 4.9 cables of an escort that has fired.
- **Letting the merchants come is slow.** Hove to, they beat up at about a cable every seven minutes;
  sailing to them is quicker. Under French colours they come as ducklings (the master's words), and
  that ends the ruse (item 6).
- **The end of the day is easy to miss.** When the day ends by work done, the letter is printed once, in
  the middle of a move's output. After that the status says only "the day is done".
- **Seed 1 felt easy.** Both escorts struck within 3½ hours, with 6 killed.

## The harness (play.ts), for agents and the user's own tests

- **Late in the day, a picture move crashes.** `play.ts move` with pictures dies with "Invalid string
  length" and prints nothing once a game passes about 13:50.
  - The cause: it writes every frame of the game as one string (`recordingOf` in `main`), and the frames
    file reached 524 MB.
  - The log is saved, but what the move printed is lost. In seed 1 that was the letter to the Admiral.
  - `--no-picture` plays on.
- **`play.ts` has no `--damage` flag, and the command log keeps no damage mode.** So the first command
  cannot be played under the umpires by `play.ts`. Here a scratch wrapper set `world.damage` in
  `resumeGame`'s hook before each replay.
- **Playwright is missing from the shared `node_modules`.** It is in `package.json` and the lockfile, but
  the main checkout's `node_modules` has none (`npm ls playwright` is empty). So `play.ts` said "No
  picture: Playwright is not installed". Here it was installed in a scratch folder and found by
  `NODE_PATH`.
  - `npm install` in the main checkout would bring it. It was not run, so as not to change what other
    sessions run on.
- **Moves get slow.** Each move replays the game from 08:00, and moves past 11:00 took 40 to 60
  seconds.

## Questions for the user (no session is blocked on them)

1. Should the false-colours ruse be reachable without first dealing with the near merchants (item 6)?
   Or is their finding you out the lesson the level teaches?
2. Should the level have real fog (item 7), so that the guide's losing and finding of ships happens? Or
   should the guide say the fog bank is only where they run?
3. Should a beaten sloop be boarded even when the escort has merchants to cover (item 2)? As it stands,
   the "taken" ending and its court martial are never seen.
4. Should "fire as they bear" and "engage" run the broadside out of themselves when only the chasers are
   out (item 1)?
