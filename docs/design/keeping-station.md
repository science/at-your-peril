# Keeping Station: Match Her Speed, Close Her, Separate From Her

Status: **built 2026-12-06** (K0 to K8; as built in `decisions.md`). The defaults the plan
recommends, below the user's decisions, are built as recommended and await the user's word. The
user asked for it after playing the hoy; the decisions below are theirs. It takes over the master's station keeping planned as C5c in
`the-boat-ahead.md`: C5c now wires the cutter in as a vessel to keep station on. Research:
`docs/references/station-keeping.md`, `docs/references/boarding-under-way.md` (section 3).

## The problem

Playing the hoy (`journal/2026-12-06T07-10-19-hoy.jsonl`), the user steered by hand and spent ten
minutes of game time on sail: "set topsails", "take sails in", "belay", "reduce sail" three times,
"set close reefed topsails", "set topsails" again. Two orders that named the hoy went astray:
"set course to the hoy" ended in "I see no mark hereabouts", and "lay alonside the hoy" (a typo)
was read as "bring to". The captain had no order for what was wanted: keep pace with that vessel,
close her slowly, or open the distance. So the canvas was worked by hand, like a topman's work.

The master already matches a vessel's speed, but only while laying her aboard
(`src/crew/alongside.ts`: a ladder of shivered topsails, one more each time she is too fast). A
line of battle, the cutter ahead and the hoy all need the same thing as an order of its own.

## The user's decisions (2026-12-06)

1. **"Match speed with the hoy" keeps her bearing.** The master matches her speed and takes out
   any slow drift ahead or astern, so a vessel abeam stays abeam. The captain keeps the helm.
2. **Stations are in the engine:** "keep station two cables astern of her", "on her lee beam",
   "on her quarter". The master steers and works the sails.
3. **Close and separate are in the same engine.** "Close on the hoy at 1 knot" sets the rate at
   which the distance falls along the line of bearing. "Separate from the hoy at 1 knot" opens
   it at that rate. "Close on the hoy at 1 knot until we are 1 cable distant" closes, then
   matches speed there; "separate from the hoy at 1 knot until we are 3 cables off" does the
   reverse.
4. **The interpreters understand many phrasings** of these orders: the lexicon, Jev and the
   language model are all taught them, and the fixture holds many formulations.
5. **Shivering and filling take the time to brace the yards round.** A sail spilled stops drawing
   as its yard comes to the wind, not at the instant of the order. The hoy's par is re-measured.

Defaults the plan recommends (the user may amend them):

- **Close on her with no rate:** as fast as the sail the master judges safe allows, easing to half
  a knot over the last cable (as built: up to four knots, easing over the last three cables, so
  that a frigate carrying her way does not overshoot). **With no distance:** stop at one cable.
- **Separate with no distance:** go on until another order.
- **Close, separate and stations are conned by the master,** so a helm order from the captain
  belays them, as it does "lay her aboard". **Match speed** is a sail order: the captain steers.
- **"Make for the hoy" and "chase the hoy"**, when the object is a vessel under way, mean close on
  her with the defaults, instead of steering for where she is now.

## Demo script (the acceptance test, `test/cli/station-demo.test.ts`)

1. `npm start hoy`. Topsails set, she crosses the start line; the hoy slips her buoy and stands
   away. The first lieutenant asks to beat to quarters: yes.
2. "Chase the hoy until two cables off." The master steers to cut her off and carries the sail he
   judges safe. Once he has her speed: "I have her at four knots, sir." Then: "Two cables off her,
   sir, on her larboard quarter."
3. "Keep station on her lee beam, half a cable off." He ranges up on her lee side, spilling the
   main topsail, then backing the mizzen topsail, to hold her pace: "On station, sir."
4. "Close on her at half a knot until a quarter of a cable." Then "lay her aboard" and "grapple
   her", as in the hoy demo.
5. "Cast off." Then "separate from the hoy at a knot until three cables off".
6. "Steer west; match speed with the hoy." The captain steers; the master keeps her where she is
   fore and aft.
7. The wind rises to force 7. He shortens sail rather than shiver canvas that would split.

## The models

### 1. The orders

Four orders, each naming a vessel.

1. **Match her speed** ("match speed with the hoy", "keep pace with her", "keep company with
   her"). A standing sail order, like "make all sail she can carry": it runs alongside any helm
   order. The master holds her distance ahead or astern of us, measured along our own heading, at
   what it was when the order was given. He makes our speed along our heading equal to hers along
   it, and corrects the drift. Abeam, she stays abeam; in our wake, the distance holds; if the
   captain steers toward her she keeps her bearing as the range falls, and we come up alongside.
   "Close up a cable" and "drop back half a cable" move the distance he holds.
2. **Keep station** on a point fixed in her frame: so far ahead or astern of her, so far to one
   side. "Astern" means on her track: the point follows her wake, so the frigate turns where she
   turned. "On her beam" and "on her quarter" are fixed offsets: abeam, or 45° abaft the beam.
3. **Close on her.** The station starts where we are, seen from her, and slides in along that line
   at the rate given until the distance given; then he holds it and reports once.
4. **Separate from her.** The same, outward.

### 2. What the master solves

He works from his estimate of her velocity (section 3) and the station point.

- **Conned** (stations, close, separate): the ground velocity he wants is hers, plus a capped
  correction toward the station point, plus the rate along the line of bearing while closing or
  separating. He steers along it and asks the sails for its speed. If it points closer to the wind
  than she will lie, he steers close-hauled and reports that he cannot hold the station on that
  side.
- **Sails only** (match her speed): the speed he wants is her velocity along our heading, plus a
  correction for the drift.
- Every mode ends in one call: the speed keeper (section 4) is told the speed wanted.

### 3. His estimate of her

- He takes her bearing and range by eye, as the captain does (`byEye` in `src/present/view.ts`),
  and smooths them over about a minute into a course and speed.
- His figure lags a turn or a change of speed. Until he has a first figure (about 60 s), he holds
  the sail as it is.
- Nothing draws from the random stream. The error is rounding and lag, so every existing game and
  par run is unchanged until a station order is given.
- How good the estimate is becomes a skill later (`ships-company.md`); now it is one constant.

### 4. The speed keeper

Two levels of control, each with real time costs.

- **Fine: spilling and backing.** A ladder of sails spilled: topsails shivered one at a time, then
  the spanker, and last the mizzen topsail aback (Totten ¶671: a fast ship "will sometimes keep
  her station for hours, with her mizzen topsail aback"). Each change takes the time to brace the
  yard round (section 5). After each he waits for the ship to answer before the next; the hull's
  own physics decides how quickly she actually slows or gathers way.
- **He never shivers canvas past its limit** (`src/sailing/canvas.ts`). In strong winds he backs a
  sail or shortens sail instead, so he never sets off his own warning of flogging canvas.
- **Coarse: the sail plan.** When the fine ladder has been at one end for a couple of minutes and
  she is still off the speed he wants, he takes a step along the class's sail ladder
  (`nextPlan` in `src/ship/plans.ts`): shorten sail or make more. That is real sail handling, with
  its real times (a reef in the topsails is about four minutes). He does not step again until the
  last change has been answered. The most he sets is what he judges she can carry
  (`recommendSail`).
- **When he cannot:** "She has the heels of us, sir" when she is faster than the sail he judges
  safe; "We'll overrun her, sir" when she is slower than the least sail he will carry with every
  sail spilled. Each is said once until the matter changes.

### 5. Bracing in time

Until now a shivered sail stopped drawing at once. Now shivering means bracing its yard round
until the sail lifts: the yard turns toward the wind at the rig's brace rate (3° a second on the
Apollo), and the sail's drive falls away as its angle of attack does. It flogs, with flogging's
drag and strain, only once its yard is within a few degrees of the wind. Filling is the same,
back the other way. A topsail is spilled in about ten seconds.

### 6. Officers and reports

- Acknowledgements: "Match the hoy's speed, aye aye, sir." "Close the hoy at one knot to a cable,
  aye aye, sir."
- Reports, once each: his figure for her speed; "On station, sir"; "Two cables off her, sir"; the
  two reports that he cannot.
- A vessel we keep station on, close or separate from is meant to be close (`meantVessels` in
  `src/orders/world.ts`). The officer of the watch still cries when the closest approach puts the
  hulls touching.
- While a station order holds the sails, the master's judgement of sail stays silent, as it does
  while he carries sail by his own judgement.
- `status` names the station, the rate and the distance.

### 7. Laying aboard

Laying her aboard keeps its own steering (up her quarter, then edging in). Its speed half is
replaced by the speed keeper. The hoy demo stays green; its par is re-measured.

### 8. The words

- The parse context gains the vessels in sight: the marks that move.
- "Her" means the quarry of the boarding in hand, else the vessel of the station in hand, else the
  only vessel in sight; otherwise "Which vessel, sir?"
- Rates ("at a knot", "half a knot", "1.5 knots") and distances ("a cable", "two cables", "200
  yards", "half a cable", "within hail", "pistol shot", "half musket shot", from the research),
  "until we are ... off", "to ...", and stations (astern, ahead, abeam, on her beam, on her
  quarter, lee or weather, starboard or larboard) are read by code.
- The lexicon's frames read the whole clause. Jev gets one verb, `keep_station`; the model one
  kind, `keep-station`. Both are re-recorded live.

### 9. The god view

The station point drawn moving with her and a line to it; the master's estimate of her course and
speed beside the truth; the speed wanted against the speed made; the spill ladder and any change
of sail in hand. A line in the officers panel.

## Work breakdown (test-first, in order)

Each step follows the red/green cycle, ends with a green suite, lands on `main` with
`coord land`, and brings its god-view part, help topic and player-guide page where it is player
facing.

1. **K0, research.** `docs/references/station-keeping.md`: period station keeping, the distance
   words in metres, how fast yards are braced and a ship answers.
2. **K1, bracing in time.** Shivering as a brace target. The hoy's par and the golden replays.
3. **K2, targets and the master's estimate.**
4. **K3, the speed keeper** (`src/crew/speed-keeper.ts`).
5. **K4, the station task** (`src/crew/station.ts`), and laying aboard on the speed keeper.
6. **K5, orders and the world:** the order `keep-station`, its events, reports and `status`.
7. **K6, the words:** context, slots, lexicon, Jev, the model, the fixture, a live re-record.
8. **K7, the god view.**
9. **K8, the demo,** the help topic `station` and the player page.

## Out of scope

Heaving to or yawing about to lose ground when overrunning; several ships in one line; signals
for station; station keeping at night or in haze; the skill figures themselves (only the hooks).

## Decided here: closing a vessel with no headway (2026-12-18, the user's UAT)

The fault: in the first command (seed 27205), "close with the Vigilante" with her two kilometres
to leeward, in irons and drifting stern first at a knot, her head paying off through half the
compass in six minutes. The master steered at her for four minutes, then turned away until she
lay a hundred degrees off the bow. The user's guess, an intercept point thrown out toward infinity
by her lack of way, was not the cause. There were two causes.

1. Her frame changed and the close's end did not. The line from her to us was held in her frame:
   her course while she made more than half a knot, and her heading while she lay still. Going
   astern, her course is the reverse of her head. The order found her nearly still, so the close's
   end, her quarter on our side, was set in her heading's frame. A step later her sternway passed
   half a knot. The line was taken again in her course's frame, but the end was kept from the
   old frame. So the line swung 315 degrees the long way round her. Inside ten cables, where the
   swing begins, going round that fast throttled the close to half a knot. In action the master
   keeps three knots of way (T80), so he sheered off along her drift.
2. Held by her course, the line went round with that course. Her course is the direction of her
   drift, and it turned through 80 degrees as her head went round. The station, two kilometres
   off her, turned with it.

What a close means now, for a vessel making no headway (lying still, or going astern):

- The line is held on the true bearing. It no longer turns with her head or her drift: far off,
  he closes her straight.
- The close's end is still her quarter, or her beam for a vessel not an armed enemy, reckoned
  from her head as it is at each moment. The line goes to it the short way round.
- The swing to the end is made over the last three cables, not ten. She is going nowhere, so
  he need not lead her; and a quarter on a head going round is no place to aim at from far off.
- When she gathers headway, the line is taken again in her course's frame, and so is the end.
  The same happens whenever the frame changes.

A vessel making headway is closed exactly as before. No golden hash moved. The test is in
`test/crew/station.test.ts`, "closing an enemy that makes sternway".

Found with it: `journal.ts replay` played every journal with the level's own damage, and with
each escort fighting alone. So a first command played under real damage, with the escorts
together, went another way from the first shot. The replay now reads both from the journal's
start record, and says so in its first line.
