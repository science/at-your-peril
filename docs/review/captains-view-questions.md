# The captain's view: questions and issues for the user

Kept by the `captains-view` session while it builds `docs/design/the-captains-view.md` overnight
(from 2026-12-09). Each item says what was decided in your absence, so the work did not stop,
and what you might want to change. Newest at the bottom.

## In the morning: where it stands

All of the plan, CV0 to CV12, is built and on `main`, each step landed with the full suite
green. The levels built before are unchanged (the golden hashes), except `thick-weather`, which
is new.

To try it:

1. `npm install` (Three.js is a new development dependency), then `npm run deck:build` and
   `npm run viz:build`.
2. `npm start -- thick-weather --viz`, and open the address it prints with `/deck/` on the end.
   The god view at the plain address shows the truth beside it.
3. F1 on the deck page lists the keys. Orders are typed in the order line at the foot.

What most wants your decision, most important first:

1. **Where the masts stand** (CV6 below): drawn where the physics puts them, which is bunched
   toward midships against the reference models. Moving them means re-fitting every class.
Answer: it's fine to leave the model alone for now. the polygon system is so basic, it doesn't need accuracy.
2. **"Make for" a ship** (CV12 below): refused, as it always was, now in the master's words.
   Should it become an order of its own? It needs the paid re-record.
Answer: Yes - make for a ship should work, but it's a simple command I thought we already had one for this. But if not, yes, we need a "make for" which is head directly towards the ship or object by bearing. There should also be a "intercept [ship/object]" and that would calculate current speed and direction, and project an interception.
3. **How faint a far sail looks** (CV7 below): faded by the square root of its clarity, so a sail
   at the edge of sight is a faint smudge rather than invisible.
Answer; That's fine, but once a lookout spots it, it should get a label, so it won't matter much.
4. **The level horizon** (CV7 below): the deck tilts under a level eye. Tilting the eye with the
   ship would be truer and harder to look at.
Answer: No, the ship should tilt, and sailors bend their legs to keep their eyes level.
5. **The opposing captain still sees through fog** (CV3 below): left to the session that owns him.
Answer: this should be fixed somewhere, so add it as a work ticket for the roadmap.

What was done with these answers (2026-12-10):

1. **Masts:** left as they are.
2. **"Make for" and "intercept" a ship:** written up as ticket T3 in `roadmap.md` ("Tickets").
   "Make for" exists for marks and for objects lying still; for a ship under way it is refused.
   "Intercept" does not exist. Both are new orders and need the paid re-record, so the ticket waits
   for your go-ahead.
3. **Faint sails:** already as you describe. Once the ship sights a sail, it is in the captain's
   frame and gets a label, with its name or "a sail" and the range by eye.
4. **The level horizon:** this is how it is built. The eye stays level and the deck tilts under it.
   Nothing to change.
5. **The opposing captain in fog:** written up as ticket T2 in `roadmap.md`. It touches the
   opposing captain's rules and the first command's commanders, so it should be agreed with the
   sessions that own them.

The comparison sheets against the free reference models are `docs/review/shapes/frigate.png` and
`docs/review/shapes/brig-and-luggers.png`.

## Your answers to the plan's open questions, and what was done with them

1. **Par left alone.** Done: nothing in this build changes par, the smart ways or the opposing
   captain. Your UAT from the deck decides how much harder the game is.
2. **The glass at gain 8.** Done as planned. Your idea of better glasses (and compasses, chart
   instruments) bought with prize money is noted as the captain's own kind of progress: the
   player gains skill, the captain gains tools. It is not in this build. It would fit the
   career save the first command is building. Say if you want it written into the roadmap now.
3. **Smooth pictures at high rates.** You understood the question rightly. The answer is yes, and
   it is cheap. Each frame says where everything is, its heading and heel. The page keeps the
   last two frames and draws positions between them at the screen's own rate. Nothing extra is
   computed in the simulation. The plan now says the page does this at every rate, and the
   "above ×5" rule is gone. At ×20 the frames arrive about ten times a second of wall time, which
   is plenty to draw between.

## Decided while building

- **CV2: the old 4-mile rule kept exactly for the existing levels.** A world that does not name
  its visibility gets 4 miles. Things under 5 m (buoys, rafts, casks) are still lost at 2½ miles.
  The horizon never binds at those distances, so the golden check showed every scenario unchanged.
  New levels (`thick-weather`, the first command) name their own visibility and get the horizon.
- **CV2: heights of eye are estimates until rig geometry exists.** The officer of the watch's eye
  is 1.7 m above a deck one tenth of the waterline length above the water (about 5.9 m on the
  Apollo). The masthead lookout is at 65% of the truck's height (about 31 m). The truck is 1.2
  times the highest sail's centre (about 48 m). The research note and the rig geometry (CV6) will
  replace these.

- **CV3: fog thickest at dawn.** The plan said banks "thin towards daybreak and grow towards
  evening". The research note says sea fog is thickest at dawn and breaks up in the forenoon. The
  plan now says so. A level gives the two times; nothing is tied to a sun.
- **CV3: fog drifts at two fifths of the wind's speed.** No period source gives the figure. It is
  an estimate, and it sets how fast a bank crosses the thick-weather course (5 knots in a force 4).
- **CV3: a brig-sloop's officer stands 2.7 m above the water,** not the 4.3 m first estimated: she
  is flush-decked. Her deck horizon is about 3.4 miles, the frigate's 4.9. In fog this matters
  little; on a clear day the frigate sees a brig's topsails some way before the brig sees hers.
- **CV3: the opposing captain still sees the truth.** His `sightOf` returns where the other ship
  is, in any weather. No level puts him in fog yet. When the first command's fight does, his
  facts must ask `clarity()` and fall back on his reckoning. That is a change to his rules and
  their labels, so I have left it to the session that owns him rather than do it unasked.
- **The thick-weather level is slow on purpose.** The brig is first seen from the masthead at 1½
  minutes, from the deck at about 35, and comes out of the second bank hull up at about 74. At
  ×20 that is under four minutes of your time.
- **CV4: noticing takes a fixed time, no dice.** The lookout hails a new sail after he has had her
  for 60 s at the masthead or 120 s on deck, five times that at the very edge of sight. The
  research gives one to three minutes. With no random error at the baseline (your answer 5), I
  made it fixed. In thick-weather this puts the hail at about 15 minutes, after No. 1 is lost and
  found, which is the demo script's order.
- **CV4: a vessel dropping out of sight by distance is not reported,** only one lost in fog. A
  sail going hull down and then lost over the horizon would be reported by a real lookout. I held
  back because existing levels (the cutter, the hoy) would gain new lines. Say if you want it.
- **CV4: an order about a lost vessel is refused with what is known,** not carried out on her last
  seen place. "Make for where she was last seen" or "steer to intercept her last course" would be
  the next step; neither is an order the parser knows yet.
- **CV4: a lost buoy is still made for.** Buoys are on the master's chart, so "make for No. 1" in
  fog works as before. That is how I read the period (he knows where he laid it).
- **CV5: the captain's frame rounds every number to four decimals.** Without it, moving the
  whole world by a few kilometres changed the last digit of a float, and the test that the frame
  holds no position on the earth could not be exact. A tenth of a millimetre is far below
  anything the page draws.
- **CV6: the masts stand where the physics puts them, not where Steel does.** This one wants your
  call. Each mast is drawn at its sails' centre of effort (`mastStation`, the same place the god
  view draws it). Held up against the reference models (`docs/review/shapes/frigate.png`: the
  *Bounty* and the Aleksandr frigate above, ours below), our masts are bunched toward midships.
  The Apollo's fore mast is about 0.18 of her length aft of the stem, where Steel and both models
  put it at about 0.11 to 0.13, and her mizzen is too far forward by about as much. Moving the
  masts in the picture alone would make the picture disagree with the god view and with where the
  wind pushes her. Moving them in the class data moves the centre of effort and so the
  calibration (her helm balance, her pointing), a re-fit of every class. I have left them, and
  recommend leaving them until a class is next re-fitted for some other reason.
- **CV6: Steel's topgallant mast leaves out the royal pole.** By Steel alone the Apollo's main
  truck is 42.5 m above the water. The research height that sighting uses is 47 m. I ran the
  topgallant mast and pole from the crosstrees up to the research height, so the mast drawn is as
  tall as the mast the lookout's sums use. Without that the royal was squeezed into under 2 m of
  height and drawn absurdly wide.
- **CV6: a jib is drawn part way up its stay.** Its full stay, from the jib-boom's end to the fore
  topmast head, makes a triangle far bigger than the class's jib (115 m² for the Apollo). The
  sail is drawn the right size and shape, starting at the jib-boom's end and running only part
  way up. A real jib set on a stay that long would be bigger; the class data is what the physics
  sails by, so the picture follows the class.
- **CV6: lug sails are drawn at least as tall as they are wide.** The luggers' centres of effort
  are low, and taken literally they made long low sails (16 m along the foot, 11 m high). Period
  luggers' sails stood tall. The picture uses the taller shape; the physics is unchanged.
  `docs/review/shapes/brig-and-luggers.png` shows the brig against the merchant brig *Joachim
  Allwordt* (ours is taller-masted, as a navy brig should be), and the lugger, the chasse-marée and
  the gun-brig.
- **CV7: far things are faded by the square root of their clarity, not the clarity itself.** The
  rule of sight says a thing is in sight down to 2% of its contrast. A monitor cannot show a few
  pixels at 7% contrast, so the brig at fifteen miles was in the frame and invisible in the
  picture. With the square root she is a faint smudge. If the deck should be harder than that,
  say so.
- **CV7: the eye stands still and level.** The camera rides on the ship (it rises and falls as
  she heels) but does not tilt with her, so the horizon stays level and the deck tilts under it.
  That is easier to look at; tilting it with her would be truer to the motion. Your call at UAT.
- **CV8: a fog bank is drawn from the frame's sixteen bearings.** Where sight ends short of the
  clear distance, a pale wall stands at that distance. It is coarse: a bank's edge between two
  of the bearings is blended. Enough for the thick-weather level; a finer frame is cheap if you
  want sharper banks.
- **CV9: the keys.** Arrows look round only while the order line is empty, because the order
  line holds the keyboard. Tab is the glass, Page Up and Page Down cross the deck, F2 and F3 the
  two assists. Say if you would rather have others.
- **CV9: the waves are modest.** The sea moves within a mile of the ship from the frame's height
  and period, but it is a smooth dark surface, with no foam or wake. It is the first thing I
  would spend more time on if the view is to feel like the sea.
- **CV10: a strange sail's rig is read before her colours and her force.** The reading times
  from the research (colours twenty seconds, rig a minute) would otherwise have the colours
  reported first, while she was still "the strange sail". The plan orders the stages sail, rig,
  colours, force, and so does the code now.
- **CV10: nothing is read while she is end-on.** In thick-weather the brig and the frigate close
  nearly bow to bow, so her rig is not made out until 5 miles, when the bearing has opened, though
  she is plain to see from 10. That is the research's rule (no rig within 20° of end-on). A player
  who wants her rig sooner alters course to open the bearing, which seems the right lesson.
- **CV10: the masthead lookout has no glass.** He makes out a rig by eye, so in practice the deck's
  officer with his glass reads every stage first. An officer sent aloft with a glass (two or three
  minutes, by the research) would be an order of its own; it is not built.
- **CV10: the first command's convoy will be made out in stages.** Any vessel not in sight when
  its level begins is a strange sail and is read by stages, the French convoy included. That is
  what the first command's W asked for; the first-command session has been told.
- **CV12: "make for" a ship is refused, as it always was, but now in words.** The master's routes
  work to sea objects (buoys, mark boats, the hoy), not to ships. Before, "make for the Circe" or
  "make for the brig" reached the order code, which failed, and the player read "I don't
  understand, sir: there is no sylphe in sight", giving away her name. The master now says "I make
  for a mark, sir, not a ship under way. I can keep station on her, lay her aboard, or steer as
  you give me." Should "make for" a ship be an order of its own (steer to close her, as a chase)?
  It would want a Jev verb and the paid re-record, so I have not made it.
- **CV12: the sham fight from the deck is playable but not tested in the browser.** The demo
  script's last step. The Circe is known by name from the start, so she is drawn as she is, with
  her colours when they can be read; shot in flight and splashes are drawn. Worth trying at UAT.

## UAT, 2026-12-10

Your UAT items, and what was done with each:

1. **The glass comes up on the horizon.** Done: raised, it is levelled on the sea's horizon on the
   bearing you were looking; lowered, your eye looks where it did. Crossing the deck with it up
   levels it again. It still sways a quarter of a degree with the ship.
2. **Labels hard to read on fog.** Done: a darker ground, near-white letters, and the smaller
   words ("last seen 25 s ago", the range) a size larger.
3. **The officers' words on the deck page.** In a fresh game every line already reached the page;
   what was missing was everything said before the page connected (opened late, or reloaded after
   a rebuild), and the level's opening, which only went to the terminal. Both now reach it: the
   server keeps the last 500 lines and tells a page all of them when it connects. If you still see
   a line at the terminal that the deck does not show, tell me which; I could not find one.
4. **Ranges by eye.** Done as `the-captains-view.md`, "Range by eye". Three choices for you:
   - **How coarse.** Half a cable inside five cables, a cable inside two miles, half a mile inside
     five, a mile beyond. Rounding is the only error: the figure is never off by more than half a
     step. A random error of judgement could be added (seeded from the thing and the minute, so it
     holds steady while you look), if you want the captain to doubt the figure.
   - **When a range can be judged.** While any of her hull shows above the horizon, with the deck's
     glass. A frigate's hull goes down from the quarterdeck at about ten miles. Past that she is
     "hull down", with a bearing and no range, as period logs give it.
   - **The master's reckoning of a lost buoy is exact**, because the ship's reckoning of her own
     run is perfect for now. A dead-reckoning error that grows with time and the tide would make
     it honest; it belongs with the captain's chart (`captains-chart.md`).
5. **Playwright.** Now a development dependency: `npm install` keeps it. Run
   `npx playwright install chromium` once in the main checkout for the browser itself.

Found on the way, from your journal of the session:

- **"course swbw" was not understood** ("What course, sir?"), though the deck's ribbon writes
  points that way. Mended: "SWbW", "nbe" and the like are read as SW by W, N by E.
- **"full and by on the larboard tack" from the starboard tack** put her aback ("She's taken aback,
  sir!") rather than tacking or wearing her round first. Not looked at yet: it is the master's work
  in `src/crew/`, outside the captain's view. Worth a look when you want it.
- **"What's our bearing and distance from No. 1 buoy?"** went to Jev and was answered "She is not
  in sight, sir." It now gets the master's reckoning (item 4). Offline, the lexicon reads "what do
  you make of number one?" and its kin; your exact words still need Jev or Claude.

## UAT, 2026-12-10, the second round

1. **The wear onto the other tack.** Written up as ticket T1 in `roadmap.md` ("Tickets"), with the
   replay that shows it, where the cause lies (`issueOrder`'s full-and-by case sends the helm
   straight to the new wind angle, so she luffs through the wind with no tack), and what "mended"
   means. GitHub issues are not used in this repository, so it is in the roadmap; CLAUDE.md's
   "Found and not yet mended" points to it.
2. **Steadying the glass.** Built: hold the left button with the glass up. Choices made, for you to
   tune by feel: it settles to 15% of its sway over 2 seconds, stays there until 10 seconds after
   the press, then tires back to full sway over 2 seconds though still held. Rest gives the effort
   back at two seconds for each second at rest, so pressing again at once does not reset it. You
   can still drag to look round while holding. The figures are `STEADY` in
   `tools/deck/src/geometry.ts`.
3. **The briefing in the deck's words.** Done in the first round (it reaches the page when the
   level starts, and a page opened later is told it with everything else); it needs the game
   restarted after `npm install` and `npm run deck:build`.
4. **Filters on the words.** Built as five: All; Orders (your orders and the answers to them);
   Captain (your orders alone); Officers and crew (everything anyone aboard says); Ship (the rest:
   the ship's state, the clock, the briefing). Your list had "orders" and "captain orders" both, so I
   read the first as the orders with their answers. Click the bar above the words, or F4.
5. **Goals and progress.** Noted in `captains-chart.md`, "The captain's orders and how they stand":
   the orders in hand, how each stands as reported (not the truth), the course drawn on the chart,
   and no par. Not built.

## Overnight, 2026-12-10: the deck drawn

The plan is `docs/design/the-deck-drawn.md`. Everything in it is the page's alone: nothing in the
game changes, and every golden line agrees. What was built, and what I chose where you had not
said:

1. **"A nice green-screen type ocean."** I read this as the grey-green, cinematic sea of a period
   film (the colour of the Channel under cloud), not a chroma-key green for compositing. The deep
   water is a dark bottle green, lit greener through the crests, and the sky is reflected in it
   more at a low angle (Fresnel's law), which turns it silver toward the horizon. If you meant
   something else (a brighter blue-green, a chroma key for video), say so: the colours are three
   numbers in `tools/deck/src/main.ts` (`sea.colour`).
2. **The waves** are a sum of six long waves from the wind's quarter, as high as the frame's sea
   state, with fine ripples over them. The same sum is worked out in TypeScript
   (`tools/deck/src/waves.ts`), so what floats (ships, marks, the wake) rides the same water the
   graphics card draws. White water comes on the crests from about force 4. The page's sea does not
   move the ship: her roll and pitch are still the game's (`roll.ts`, `pitch.ts`), so a big wave
   under her and her roll will not always agree. Making them agree is a game change (the
   seakeeping), not the page's, and is left out on purpose.
3. **The ship** is drawn from her shape alone: the hull smoothed, with tumblehome and the black
   side with a yellow band along her ports; planked decks; the guns at their real ports, run out
   when the quarters line says so; the wheel turning with the helm; boats on the booms; tops,
   crosstrees, standing and running rigging; the ensign and a masthead pennant streaming with the
   wind over the deck. No art was drawn by hand: every class in `SHIP_CLASSES` gets the same
   treatment from its numbers. The colours (black and yellow, the "Nelson chequer") are the
   British fashion of about 1805; earlier and French ships were often painted otherwise. Question:
   do you want a ship's paint by nation and year?
   One departure from the period, for play: the hammock nettings are left off the after part of
   the quarterdeck and the fore part of the forecastle, and your place on its sides is held well inboard. Drawn as they were, with her
   sheer lifting the rail aft, they stood at your eye and hid the sea abeam.
4. **The people on deck.** Two helmsmen (who never leave the wheel), the master by the binnacle,
   the officer of the watch on the weather side, a midshipman, marines along a frigate's
   quarterdeck, hands in the waist and on the forecastle, a lookout at each crosstrees, and at
   quarters two men at each gun (a gun's real crew is six to fourteen; two keeps the deck readable
   and the page quick). They are plain figures in the period's colours, not characters. **Your
   bonus is built:** when your eye rests on one bearing for 1½ seconds, anyone standing within 9°
   of it, between you and the sea, walks square across your line of sight to clear it, to the
   nearer side if the bulwark leaves room; they drift back when you look away. Questions: is 1½
   seconds right (`DWELL` in `tools/deck/src/crew.ts`)? Should they also step aside when the glass
   is up and you are not dwelling?
5. **Wakes.** Each ship leaves a ribbon of foam from her stern, as broad as her beam there and
   widening behind her, whiter the faster she went, kept where she made it in the water and gone
   after 2½ minutes. A bow wave stands white at her stem when she has way on, longer and whiter the
   faster she goes. There is no quarter wave.
6. **The marks.** The can buoy has staves and iron hoops, the cask its staff and flag, the target
   raft a screen with a black bull, the mark boat two men in her and a red flag, and the hoy a gaff
   sail. They ride the waves.
7. **Sound (first-person-view.md, P10).** The wind in the rigging, whistling above a fresh
   breeze; the sea along her side, with a hiss when she is going fast; canvas flogging when a sail
   shakes; the ship working as she rolls; guns, heard as late as sound takes to cross the water;
   the bell at each half hour. All made in the browser from noise and tones, nothing recorded. It
   starts when you first press a key or click (browsers allow nothing before) and **F9** silences
   it. Question: should it start silenced?
8. **Clicking a thing names it in the order line (first-person-view.md, P9).** Type "steer for ",
   click the buoy, and its name follows. It names what the ship knows by name; a strange sail is
   named as the deck calls it.
9. **The quick-order wheel (first-person-view.md, P9).** Hold the right button on the picture: a
   ring of eight orders (tack, make more sail, bear away, shorten sail, heave to, beat to quarters,
   wear, "what are your intentions?"); let go over one to give it. The eight are my choice: which
   would you rather have on it?
10. **Smoke.** Each gun fired shows a flash and a thin puff at the side it fired from, drifting
    downwind for about fourteen seconds. It is decoration and never thick enough to hide anything.
    Smoke that hides things, as it did in a real action, would be a rule of sight and a game
    change: say if you want it planned.
11. **Other ships' people** are drawn when she is within about a quarter mile.
12. **Not done, for your choice:** the quarter wave; smoke that hides (item 10); night; damage
    drawn (shot holes, a mast gone by the board). Each is a few hours.
