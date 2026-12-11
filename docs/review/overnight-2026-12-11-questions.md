# Questions for the user: the overnight of 2026-12-11

Collected through the night while building (first-command worktree). Each says what was done meanwhile,
so nothing waits on an answer unless it says so.

What the night built, briefly (detail in `docs/design/handoff.md`, the entry "The overnight of 2026-12-11"):
- Signalling the prizes (`signalling-prizes.md`), with your answers: a prize master in each prize,
  standing orders to keep two miles from the enemy, and flag signals he answers.
- The cutter got back from tow: lay the sloop within a cable of the prize with the way off both, then
  "recall the cutter" (or "collect", "get back", "pick up", "hoist in" the cutter).
- The journal now records the game, not only the lines typed: a start row, every event with its words,
  and each game minute every vessel's state. `npx tsx src/cli/journal.ts` reports the major events and
  how the day ended.
- Real damage, steps 5 and 6: the enemy's harm as our officers see it, and the French captains striking
  by their own decision from what their officers have told them.
- An automated playtest of the first command: ten games played offline through `src/cli/play.ts` with
  different plans (the ruse, a straight fight, warning shots and successive prizes, a passive captain,
  a damage drill, the private signal and its ruses, cutter recovery, prize signals, a novice in modern
  words). It found 26 faults and about 80 phrasings the lexicon could not place. The faults mended and
  the phrasings now read are listed in the handoff entry; those that need you are below.

## Signalling the prizes

1. **Port bearings.** The level has no latitude and longitude, so a prize bound for port steers a fixed
   bearing from the western Channel off Brittany: Plymouth 355°, Falmouth 330°, Portsmouth 045° (my
   estimates from the chart). She counts as "sent in" once six miles from the sloop. Good enough, or
   should the level be given a position and the ports their true places?
2. **The keep-distance signal's number.** The 1796 signal book has no such signal, so it is written into
   the prize master's orders as a private number (120), the vessel named by her pendant if she is ours or
   by the compass-quarter flag of her bearing if not. Right period feel, or should the prize master be
   told such things only by hail?
3. **The 32 points' pendants.** A course is hoisted as the book's quarter flag. The coloured pendant over
   or under it, which picks out the exact point, is not drawn in the god view (the signal midshipman names
   the point aloud). Worth drawing?
4. **A slow prize chased.** "Keep two miles from the enemy" bears away from the nearest armed enemy. A
   chasse-marée with five men cannot outsail the gun-brig if the brig chases her, and since recapture is
   not modelled (on your direction, far down the roadmap), nothing happens if the brig catches her. Should
   the escorts ignore prizes until recapture is built, as today?

## Repairs and work parties (shared with the balance worktree)

5. **One engine for men taken off their stations.** Agreed with the balance session:
   `src/orders/parties.ts` holds the men drawn off their stations for any work: the pumps now, and the
   balance session's sail bending. Plugging shot holes and knotting cut rigging still run on their own
   timers, with the carpenter's and the boatswain's own crews. Should they also draw men from the guns at
   quarters (slowing the guns while they work), or stay free as now?

## The master's close work (found by the playtest, not mended)

These are in the master's close and keep-station code, which the con worktree and the hoy's eleven
attempts have shown is easy to make worse. I left them for your choice of approach.

6. **"Close her" when she is astern and coming on.** The master steers an intercept course roughly
   parallel to hers and ahead of her, and the distance does not change for 45 minutes (seeds 2, 5 and 7).
   Expected: turn toward her, or heave to and let her come. Fix it in the master's close (my proposal:
   when she is abaft our beam and closing, he heaves to or turns toward her), or leave it for the work on
   the master in milestone 2?
7. **"I must make sail to keep pace", then "I must shorten sail not to overrun her", in the same minute,
   with her miles off.** The speed keeper matches her speed when he should be closing the distance. The
   same question as 6.
8. **The raking question every minute.** His close steers bow-on to an armed enemy, then he asks whether
   to turn away from being raked; "no" brings the same question a minute later; "yes" ends the close.
   In your own journal you answered no twice, switched auto-pause off and steered the fight by hand
   (about 60 course orders in an hour). Mended tonight: one matter for the one ship, whichever end
   and whether coming or now, and after a "no" he waits five minutes, then longer. Still open: his
   close should come up on her quarter or put her on the beam, not on her bow. Approve that change to
   the close?
9. **A sail order ends the close.** "Crack on", "make all sail" and "make more sail" each end a close,
   chase or get-under-way order ("I leave off closing X: you have the ship"), as the guide documents:
   the captain who handles the sails takes the ship. A player who says "chase her, and crack on" means
   both. Should a sail order given during a close or chase change the master's sail and keep his order
   (he would then keep that sail and steer for her), or stay as documented?

## Rules of the fight

10. **Powder.** The Pelican's allowance is 144 rounds for 18 guns, eight a gun, and at seed 2 it was all
    gone by 12:39 with the Furet still fighting. A sloop of 1796 carried far more: a brig-sloop's magazine
    held roughly 40 to 60 rounds a gun. Raise the allowance to about 50 a gun (my proposal), or keep the
    scarcity as a deliberate limit of the level?
11. **Firing under no colours.** No colours hoisted, then "fire at the Vigilante": the guns fired without
    a word. The rule of war required true colours before firing. Should the first lieutenant ask before
    firing under no colours, as he does under false ones, and should the Admiral treat it the same?
12. **A passive captain cannot lose.** Steering away and never going to quarters ends the day with
    "nothing" and a disappointed Admiral, and the escorts never press an attack that sinks or takes the
    sloop. Should the escorts, finding the sloop beaten or passive, try to take her (a defeat the player
    can suffer), or is a disappointed letter enough for this level?
13. **Lay aboard a convoy vessel.** "Lay her aboard" works for the hoy and our own cutter only. Players
    try to board a struck merchant from the sloop instead of by boat, and the gun-brig instead of
    shooting it out. Build boarding from the sloop for a struck vessel now (possession without the
    cutter), and leave boarding an armed enemy for milestone 2?
14. **A second boat.** Only the cutter can carry a prize crew; "send the jolly boat" is refused. A
    brig-sloop of the period carried a cutter and a jolly boat. Add the jolly boat as a second, smaller
    boat (four oars, a prize crew of three)?

## The private signal

15. **A failed second ruse undoes time already bought.** "Stall her" alone made the Vigilante wait until
    08:38:30; "stall her" and then "gain time" three minutes later (seen through, with no word) gave
    08:37. Should a second ruse that fails keep the time the first bought, and should the signal
    midshipman say she has seen through it?

## Pumps

16. **The pumps' numbers.** Mended tonight: "put ten men on the pumps" means ten in all (it used to add
    ten), "send the waisters to the pumps" with full crews there says so, and secured outside quarters
    the men go back to their work. Is "ten men on the pumps" meaning ten in all what you would expect?

## Orders players try that have no order yet

17. **Repairs by order.** "Plug the shot holes", "fother the leak", "repair the rigging", "fish the
    mainmast". The carpenter and the boatswain already do this of themselves. My proposal: one deck order,
    "repair", answered by whoever's work it is with what he is doing ("I'm plugging them as I find them,
    sir: three plugged, one I can't come at"), and fishing a wounded mast as a real job that takes men and
    time out of action. Build it?
18. **The weather gauge and the beam.** "Keep her on our beam", "take the weather gauge", "cross her
    stern and rake her". The master's raking warnings tell players that raking matters, but give them no
    order to do it. These would be new orders for the master's close work (question 6). Wanted now, or
    with milestone 2?
19. **A gun to leeward.** "Fire a gun to leeward" (the period's sign of friendship) and "to windward"
    (a challenge). As a ruse with French colours it might buy time against the private signal. Wanted?
20. **Questions about everything in sight.** Built (say if unwanted): "what vessels are in sight?" and
    "where are the merchants?" are answered by the master, one clause per vessel (bearing, distance, struck
    or ours), then those lost to sight and escaped; "how many prizes have we?" by the first lieutenant.
    Not built: "what's our position?" (the chart's reckoning; it belongs with the captain's view).

## The bell

21. **The bell in the progress reports.** "08:15, eight bells in the morning watch": the bell named is
    the last struck, at 08:00. Correct by the ship's clock, but it reads as wrong. Say "08:15, a quarter
    past eight bells", say only the bell when it is struck, or leave it?

## Small things decided my way (say if wrong)

- The letter: struck vessels not boarded "could not be boarded before the fog came down"; an escort that
  neither struck nor fled is named as lost in the fog; "we exchanged fire with the escort" when the sloop
  was in action but nothing struck; the Admiral speaks of "its escort crippled" only when one struck.
- "Carry on", "very good", "continue" and "make it so" resume the clock after a report; "report",
  "status report" and "sitrep" give the status.
- A boat recalled more than a mile off with way on the ship says "she's coming back, sir, but she'll not
  come up with us while we have this way on", not "standing by under our lee".
- "Haul down the colours" with our own flying and an enemy in sight is refused (to the French it is to
  strike); out of sight of any enemy they are taken in. "Hoist false colours" means French ones.
- "What do you make of her?" with nothing else meant asks about the sail most lately sighted, or the
  nearest vessel in sight at the game's first moment.
- In a flush-decked vessel (the brig-sloop) the first lieutenant says what the lieutenant of the main
  deck says in a frigate: "Larboard guns bear, sir."
- Under fire and not at quarters, the first lieutenant asks at once to beat to quarters, once for each
  spell of fire.
- Damage reports: holed canvas at most every five minutes, all together; a wounded mast hit again says
  how many shots are in it ("She wants fishing before she carries much sail"); a steady well with every
  hole plugged is reported only at the half hour.
- A warning shot that cannot be fired from the broadside, with the merchant ahead, names the bow chasers.
  A warning shot given up because the gun stopped bearing is now told.
- "Engage the Vigilante", "attack the Vigilante", "fire at will" all mean fire as they bear (on her, if
  named). They do not also close her: say if "engage" should also order the master to close.
