# Tickets

The user's decisions from the interviews, kept as work to hand out (begun 2026-12-11). The user
answers questions in an interview with the main session in place of the questions files under
`docs/review/`, which had fallen behind. Answers become tickets here. A ticket is handed to a session
only between the user's UATs: the work underway finishes, the user plays it, and meanwhile the next
tickets go out. So nothing here is being built unless it is under "Underway". How the interview
is run and the tickets handed out is in [`the-consultant.md`](the-consultant.md).

Each ticket says what the user decided (their words where they matter), what to build, where it lives,
and which questions file it settles. When a ticket is handed out it moves to "Underway" with the
session's name; when it lands, its summary goes to the handoff log and it is deleted here.

New orders in any ticket go to the lexicon and the fixture, with their Jev verb and model kind queued
in `docs/review/rerecord-queue.md`. **One paid re-record runs after the new-order work is built**
(the user, 2026-12-11), on the user's approval of the spend.

## Underway (handed out 2026-12-19, during the UAT)


### T303. Setting the game up, before the first page (the user, 2026-12-31) *Open: the words that assume it are built; the setting up itself is not.*

The user, of the card "At the Fountain": "Why are we explaining "Jev" at all? We should assume prior to this, there's a setup phase where the player enters their API keys. Now we are explaining how the game works."

- **Built:** `src/exercise/guidance.ts`: how a ship is commanded, told at the head of the first lesson, `learn-talk`. It stood a while on the card at the inn, until the user saw that the card is between two missions: "I think the explanation I gave should be in the training phase of the game." The card has now one line, on how a talk is carried on; and the line for his own words under the answers is drawn plainly, since the user took it that a talk has none. No prompt of the career, the letter or the inn names Jev, a key, or what is sent where.
- **Not built:** the setting up. A page before the first: the two keys, each optional, what each is for, that what he writes in his own words is sent to the service whose key it is, and that the game plays without either. Today the terminal's game reads keys from the environment or `credentials/`, and the public site has none. **For the user:** is it wanted now, and is a player's key to be kept in his browser on the public site? A key kept there can be read by any script on the page, and calls made from it are paid by him.
- The guide (`docs/player/understanding.md`, `help letter`) still says what is sent and to whom, for whoever wants to know.

### T304. The scenes in paintings, from the user's play of mission 2 (2026-12-31) *Done.*

- "When I ask about "serving in the army" I get a picture of the old man, and vice versa ... maybe there is a slideshow running mistakenly underneath this": there was. `tools/scene/src/lightbox/pictures.ts`, `test/scene/pictures.test.ts` (the four asked in every order).
- "I prefer click to advance, and autoplay could be the other option": a tick at the top right, off to begin with, and kept.
- "At the end of the dialog with pilot and master it says "go on deck" but I go straight to the charts": before the pilot's channel the button is "Lay off your course on the chart", and the last thing told is that he sits down to it.

### T311. A look at a landing tells him something (the user, playing mission 2's week, 2026-12-31) *Being built.*

- "I got to brehat but I don't get any information from looking at the location from far out": he looked at the landing from well out. Mr Ashby said only that the landing places were marked on the chart, and the page went on saying "Bréhat has not been looked into yet".
- **What a look tells:** each thing as far as it can be seen from where she lies, by whoever saw it, and kept in the place's notes (T309). From well out: the beach and the surf on it, whether the boats have a clear way in, the way up and about how long it is, and as much of the battery as shows. From close in: the battery's guns and its land side, and how many soldiers turn out. Then whether the first lieutenant likes the place still.
- **The odds are not touched.** It says what the game already holds true of the place, and no more. What cannot be seen is said to be unseen.
- **"Has not been looked into"** is meant of the harbour, and is to say so. A landing that has been looked at is shown as looked at, with the day and from how far.
- The user's other point, that the page seemed to want the whole week planned at once, is answered in T309's landing: she waits for his orders after each thing done.

### T313. Level 2, four answers of the evening's interview (the user, 2026-12-31) *Handed out.*

- **The hurt refused.** M. de Kergoat refused twice and all of them taken back: d'Auvergne's regard falls further than for a night that failed, and he says why (`ChannelNight.refused`). In his own speech at Jersey, in words (no score).
- **A boat called back by the captain:** with men still on the beach and time for a trip, Mr Ashby asks once, when she has lain idle some minutes, whether to send her in again.
- **The hours of a plan in the week are rubbed out once she has moved.** The notes of T309 kept them, marked as old.
- **The passage to Jersey with nobody brought off:** the moment on the empty lower deck is cut (`straw` in `src/exercise/books/hurt.ts`).

### T321. The council held on the chart (the user, 2027-01-01) *Built 2027-01-01, and seen by the user: "All good with the imagery, and maps/tools/rose." The sketches on their scraps are next.*

- The user: "instead of just portraits centered, we'd see on the chart what each person talks about. I think penciling in key info as it's shared is great. And finding a way to highlight each area - maybe laying a brass ring around it or something".
- **Built:** the breakfast council on the chart of the bay, with a brass reading glass, the speaker's face in the corner, each thing said pencilled when it has been heard, and a place pressed to ask about it (`the-council.md`, "On the chart"). The words of the council did not change.
- **With it, the rose:** "the compass rose on all these charts could be made to look more period". One engraved rose is on every chart now.
- **The sketches** are built and wait for the user's word on the whole set (`the-council.md` says how they are turned on): the speaker sketched in pencil and watercolour on a torn scrap of paper laid on the chart, in the place of the oils (the user: "maybe a torn sheet of parchment laid over the map on which the officer's sketch is placed"); all of them at once.
- **Left:** the other councils (the cutting-out, the batteries, Erquy) held on the chart in the same way.

### T314. The chart book (the user, 2026-12-31) *A plan first.*

- The user: "we're going to need a map that's used for navigation that covers Jersey and Plymouth, so the choice can be seen on a map. This navigation map is needed (not just tactical maps, but now we need longer range maps in the chart room and a way to switch between them (index page, page forward/backward, like a chartbook?)". And: "we need a map big enough to do analyses of each trip and tools to make the comparison."
- **Pages:** the close chart that there is now, and charts of a wider and wider view. Level 1: "several bigger area maps showing the location of the fight in a regional view(s)". Level 2: the cove, the bay, and Jersey to Bréhat. Level 3: the Channel from Ushant to Portsmouth.
- **An index page,** and a page forward and back, by button and by key.
- **Comparing passages with his own tools:** he lays off a passage, tacks and all; it is kept in a list beside the chart with its miles and its hours in the wind there is now; two or three stand side by side. Set and drift are shown and not counted, as the other tools have it. Nobody tells him which to take.
- **A passage for another vessel** that he has seen or asked about, by what his officers reckon she can do: the lugger at Jersey, and the corvette if she is taken.
- The coast must come from a source we may publish (the repository is public).

### T315. A lesson in boarding, in the new mechanics (the user, 2026-12-31) *Built 2027-01-01; the user has still to play it.*

- The user: "We do need to make sure that boarding is something a captain knows they can do: so roadmap item to have a boarding training mission that uses the new boarding mechanics (we had an old one but used simplified boarding mechanics)."
- The hoy of working up is the old one. The new: laying her aboard under fire, grapnels and lashings, sending men over, calling them back (`boarding-while-fighting.md`, `npm start boarders`). In the lessons (`learning-the-ropes.md`), with the book that says what is best done now. Wanted before level 3 is joined to the career.
- Built: `npm start learn-boarding`, the tenth lesson (`learning-the-ropes.md`, "The tenth lesson"). For the user: in the first command an enemy who still fights cannot be boarded at all, with `--boarding` or without it (the option makes the ships solid and lets ropes hold them, and begins no fight on deck), so the lesson teaches what that mission refuses.

### T322. Plain wordings read with no key (2027-01-01) *Done.*

- The lexicon taught the turns of phrase that only Jev read, for the players of the public site. Counts, and what is left: `docs/review/plain-wordings.md`.

### T324. Level 3: the fleet is a real place, and is run down to (the user, 2027-01-02) *Being built.*

The user's words are in `decisions.md`, 2027-01-02. As it was, the fleet was words on a clock: in 31 games of 33 Mr Hext counted seven of the line from wherever the *Pelican* lay, and in 20 of them before the nearer frigate had been seen.

- **The fleet has a place, a course and a speed,** some twelve miles to leeward, and what is seen of it goes by the rule of sight, the height of the eye and the clearness of the air. From where the fight is fought nothing of it is seen, or smoke and a topsail at the most. Nearer: a great number of large ships; nearer again, and from the masthead: ships of the line, and how many.
- **The frigate does not like it,** and stands to cut her off or to chase, by her own captain's judgement. What that comes to is measured and not tuned.
- **The level does not end with the fight.** He may go at once, with or without the prize, or run down for a look and then go. "Head to port" and "head out to sea" end it, as they do everywhere.
- **Mr Ashby suggests it once,** if the captain makes to go to the northward with nothing of the fleet seen; the user's words are the pattern. He does not know what is there, and he does not say so.
- **The corvette's papers,** if she is taken: her orders, in French, with the picket for the fleet a little buried in them, and Mr Lisle's fair copy in English. It is the captain who puts two and two together.
- **What he brings home is what he saw.** The road home and its letters (`level-3-the-news.md`) take a count for granted now. They have to do with less: the papers and a guess; a great number of large ships; seven of the line, steering west.

### T323. The full tests now and then, in the background, and faults before features (the user, 2027-01-01) *Built.*

- The user: "only run the full tests when we are landing a major release"; "It's fine to run them periodically, but where possible, full tests should be pipelined"; "If test are finding faults faster than agents are fixing and developing new ones, then I guess rebalance more workers/cores on fixing until we catch back up."
- Built: what moves `main` (`scripts/quick.ts`), the whole run (`scripts/whole.ts`), the faults it finds and who mends, and whether a commit may be released (`scripts/faults.ts`). The rule is in CLAUDE.md, "Running Tests"; the figures in `docs/review/test-throughput.md`.

### T317. The page for keys (the user, 2027-01-01; with T303) *After T312.*

- A page where the player enters the keys for free wording, in the setting-up before the game.
- The user, of the public site: "Keep it in localstorage by default, with a checkbox to not store it there (don't remember). So default behavior is storage locally; optional untick a box behavior is forget when browser exits."
- A button takes a kept key away. The key goes to its own service and nowhere else, and never into a log, a save, a journal or a report. To be found out first: whether the service may be called from a page at all.
- **Found, 2027-01-01: it may not.** Jev's service refuses a call from another site's page (asked with no key: 400, no leave given), as `sharing-the-game.md` had it already. So a key kept on the public site would have nothing to call. Where the game runs on the player's own machine the game makes the call, and a page for keys would serve. **For the user:** whether to write to TypeSafe for leave; a relay is his own to decide, as it would handle other people's keys.

### T318. The licence, GPLv3 (the user, 2027-01-01) *Done: the user said yes to the draft, 2027-01-01.*

- Everything borrowed allows it: the packages are MIT or Apache 2.0, the coast CC BY 4.0 or the Licence Ouverte 2.0, the fonts SIL OFL and the Hershey fonts' own terms.
- The public site hands out the program, so its page of credits must say where the source is.
- As settled: the program under the GPL, version 3 or later; the pictures and the story's words under CC BY-SA 4.0, since a painting's source holds figures of Epic's that may not be given away; the owner named is Steve Midgley. `LICENSE`, `LICENSE-CC-BY-SA-4.0`, the README's last section, `package.json` and the site's page of credits say it.

### T320. Balls that skip rise too little from the water (found 2027-01-01) *For later; not to be built now.*

- **What is wrong:** a ball in the game leaves the water at a third of the angle it came down at (`meetWater`, `src/ballistics/flight.ts`). That third is an estimate. So it skips too low, and touches again too soon and too often. In the trial of HMS *Excellent* in 1838 a 32-pound ball fired at half a degree skipped once, and was still clear of the water at 1,200 yards. In the game it would have touched again well before that.
- **What it would do is not known.** A ball that rises more passes over what it would have struck low down, and it loses speed less often. The two may work against each other.
- **Before it is changed** it is measured by itself, as the other two were (`docs/review/shot-through-the-side.md`): the first mission's five plans, the sham fight and level 3. The user sees the figures first.
- **Sources:** Sir Howard Douglas, *A Treatise on Naval Gunnery*, edition of 1855, articles 139, 161 and 162.

### T319. Level 3 when M. de Kergoat was left ashore (found 2027-01-01) *When level 3 joins the career.*

- `picket`, `the-news` and `level-three` have him aboard. They are started by name today. Once they follow mission 2, a captain who left him has to play them without him (`test/exercise/kergoat-ashore.test.ts` shows how the week does it).

### T316. Her boats hung at their davits (found 2027-01-01) *For later; not to be built now.*

- The user, of the boats drawn on board (2026-12-31): "let it alone until we dig into that level of detail down the road".
- **What is wrong:** the sloop has three boats, and the deck page does not show them where she carries them. Her class (`src/ship/classes/albatross.ts`) has the launch on the booms amidships, the cutter at the quarter davits and the jolly boat at a stern davit. The new view draws the launch alone. The older view draws two, both on the booms, the cutter inside the launch; the jolly boat is not drawn. No davits are drawn in either.
- **The pictures** (new view, at sea, all three stowed; on the user's machine, not in the repository): `/home/steve/dev/at-your-peril/.claude/day-2027-01-01/boats-stowed/boats-larboard.png` first, then `boats-stern.png` and `boats-launch.png` beside it.
- **Where it is drawn:** `tools/deck/src/ship3d.ts`, "The boats on the booms over the waist", which takes the two longest boats of `ShipShape.boats` whatever their place. `src/ship/shape.ts` hands on each boat's id and length and not her `stowage`, which is the first thing to add.
- **What it needs:** davits at the quarter and the stern; each boat hung outboard of them in both views, and gone when she is lowered (`showStowed`, from `boatsOut`, does that for the booms already); what they hide from the captain on his quarterdeck, and of a mark on the land (`hidden.ts`); and a jolly boat at the stern that the main boom clears.
- **To be settled first:** whether a sloop of 1796 had quarter davits at all. `docs/references/ships-boats.md` gives a model of about 1810 for the pair at the quarters and *Atalante* in 1807 for the one at the stern. On which quarter the one cutter hung is not known. The Apollo's boats are all on her booms.

### T312. The captain goes aloft to look for himself (the user, 2026-12-31) *Built 2027-01-01 (`the-captain-aloft.md`), waiting on the user's play: going aloft in every level, `npm start look-in`, and the harbours of the week in a career. A look at a landing is the officers' still. The officers' look is held to the tide as his is, and things ashore are named by his glass alone (the user, 2027-01-01).*

- "I think this set of missions creates an opportunity for our "crow's nest" idea, where the captain climbs the crow's nest to look in at Brehat (or elsewhere) for himself. Since it's non-combat, it seems reasonable to allow it."
- **First use:** in mission 2's week, a look at a landing or into a harbour may be made by the captain himself. He goes up to the fore or the main crosstrees with a glass, and sees the shore in the deck page's view. He also tried to go on deck from the week's chart, and there is no deck to go to there: this gives him one.
- **What is there already:** the bay's ground, from Bréhat to Saint-Cast, in `data/coast/saint-brieuc.json` (cells of 50 m; Bréhat lies just within its western edge); the land drawn from it (`tools/deck/src/land.ts`); the glass, and marks found by it (T306); rules for what is seen from the masthead (`src/orders/clarity.ts`).
- **What is to be made:** a short level with the ship hove to off the place, at the hour of the look, with the week's weather; the view from the crosstrees, and the climb up and down; what the week needs drawn on shore (the batteries, the lookout posts, the vessels in the harbours; only Erquy's are built); what he found carried back into the week's notes.
- **Why it was left out before:** `the-captains-view.md` leaves going aloft for later, since it would be a free advantage in a fight unless leaving the deck has a cost. There is no fight here, so that does not stand in the way.
- **The word:** a King's ship of 1796 had crosstrees and no crow's nest (`first-person-view.md`). The officers say "the crosstrees" or "aloft"; "go to the crow's nest" is to be understood.
- Builds on T311: what Mr Ashby tells of a look is what the captain can find for himself.

### T310. The captain's course, and the pictures of the way home (the user, playing, 2026-12-31) *Done; four pictures are owed.*

- "He simply wouldn't take the course west despite repeated ordering for it": done (`questionCourse`, `headsUp` in `src/orders/officers.ts`).
- "He won't set a course ... until 'she's up to the line' whatever that means": done (`src/orders/to-the-line.ts`).
- "There's an insert card remaining in the conversation with Mr Lisle after the mission ends", and "in the Rennie and Doctor scene there's a title card remaining": no card is shown now. `wounded-boat`, `sister-cup`, `sister-asleep` and, last, `wounded-wood` are in the game since 2027-01-01.
- "On the return to Jersey the first image passes by too quickly (or it was shown erroneously)": shown in error; done, for every scene (`opening` in `tools/scene/src/lightbox/pictures.ts`).
- "The image with the Pilot pointing out the pool in the cove is misplaced in the war council": moved to the talk before the landing. The council has the officers at the table in its place.

### T308. The three boats in the pool, from the user's play (2026-12-31) *Being built, in one landing with T305's second part.*

The user towed all three boats in through the channel, which is the plan that the mission is meant to reward, and no test had played it. Their words:

- "I'm fighting the automation with the french party again. I think we need to back this off entirely and not auto-load the french. We should get a boat ready and the first LT asks "should we load the french comrades" or whatever once it's ready to go. Answer "no" and then that boat can be sent off without them."
- "I asked to get the cutter ready and the first LT says it is already working, which is wrong b/c it's towing behind the ship now."
- "At anchor it should be possible to pull up boats on both sides of the ship and load them, and likely load two boats on each side at a time without much difficulty."
- "The cutter was towed, then sent to shore, then apparently it came back and was put on a painter to tow again, and I had to order to go back to shore." "Now the jolly boat is in tow! Something is just generally messed up and not tested."

**What was found in the journal:** one place alongside for three boats. The cutter, back with thirteen hurt, was veered astern for the jolly boat; her order to go to and fro was lost; ordered again, she lay in tow behind an idle boat. **The cure:** berths on both sides, two on a side, at anchor; and a test that plays the whole night with all three from tow, with what must hold at every step (no boat veered with people in her, no order needed twice, no man counted twice).

### T306. The glass on the shore (the user, playing, 2026-12-31) *Done.*

- "It's a really nice feature to have to hunt on shore for landmarks with the glass and have them pop up when found." Lost on 2026-12-30, when Alt+M took over the measuring and the naming with it. A mark is found again by two seconds' hold, and only one that is found is offered to be measured (decisions.md, 2026-12-31).
- "Physically it's hard to press alt-m with one hand while moving the mouse": Alt+B.
- "I'm towing all three boats and there's still a boat rendered on board": each boat on the booms is drawn apart from the ship, and is not drawn while the frame says that she is off the deck (`OwnShip.boatsOut`; `showStowed` in `ship3d.ts`). The boats at the davits are not drawn at all yet.
- "The master is repeatedly asking to bring the ship to point to the exit, while the boats are loading soldiers. [...] He should suggest the sweeps when the anchor is weighed": so he does, once, and no sooner (`turn-first.ts`).
- "There's a persistent marker that doesn't make sense to me [...] Masthead: jolly-boat, 172 min ago": the boat had been hoisted in, and the ship's book still had her in sight from aloft. A boat of ours that is out of the water is out of the book, and the mark now says that the lookout sees the thing and when he first saw it (`mastheadMark`).
- "Nice the various application and subagents": the test browsers had left the group of processes that the session is held to, and had eleven cores; `test/support/browser.ts` keeps them in it.

### T298. The pictures of the night of the 28th judged (the user, 2026-12-31) *The good ones in the game; four that were cards still wait for the graphics card.*

Good, and in the game: `wounded-back`, `kergoat-news`, `wounded-deck`, `surgeon-below`, `gorey-landing`, `breakfast-rennie-plain`. Good, and to be given a place: `doctor-sisters`, `breakfast-kergoat-plain`. Good as portraits: the doctor, the eldest sister. The user's words on the rest:

1. **Mr Rennie is young** (`face-rennie`): "Let's make Mr Rennie young - says 28 - and so he's not long established in the Navy as a surgeon. I believe a Naval surgeon who is old would have been fairly incompetent or drunk or both." So he is painted anew in every picture he is in, the two that were good with the rest, and what the game says of him goes by it.
2. `breakfast-rennie-grave`: "He should be more tired and his cuffs, neckerchief, and coat will have dark brown stains of blood. His fingertips and his fingernails would show dark dirt of bloodstains too - be careful not to overdo it making him look like his fingers were in a pot of ink - just flecks and slight stains."
3. **M. de Kergoat** (`face-kergoat`): "He is a little to hale. Potentially dark and more sunken a bit under the eyes. Cheeks sunken a bit more. The image here looks like a healthy farmer." Shaved: "he'll need the sunken and darker areas under his eyes restored a bit, but his cheeks should still be thinner/sunken." And of `kergoat-news`: "This one is good, no changes, and it's a good reference image for the portrait of de Kergoat above in terms of sunken cheeks and being tired."
4. `wounded-sand`: "The man with the lantern should be facing the other way, and maybe you can make the men somewhat more distinct, even though they are soldiers. Maybe their socks aren't perfectly in order, maybe slight tears on one of the jackets. Maybe a forearm is bandaged and stained (not a clean bandage wrap)."
5. `wounded-gunwale`: "The bandaged patient is being held stiff and flat with no obvious board supporting him. I think a more dramatic composition would be being hoisted in with his arms spread eagled into the boat, his upper back above the gunwale side of the boat, and his feet and legs partway into the water as men grip his hips and armpits to lift him in. Since he's facing the camera he's in agony [...] but his agony is stoic".
6. `beach-last`: "I think this one, especially given the composition already in it, could be put into the telescope filter. Seen from the night glass, these are the men left, as the ship pulls away."
7. `wounded-side`: "Excellent except the splint holding the man's leg straight is too long and being held by a sailor. If you move that wooden stick to the inside of his leg and it ends before his foot, I think it will evoke sympathy and suffering for the viewer. The sailor in the bottom right could be holding the man's ankle with both hands, which I think accomplishes more empathy."
8. `kergoat-down`: "The men are all looking at the ship in the same way (reads as AI). It would be better if one of them is looking up at the ship and the others were busying themselves with tasks - putting oars over the side on the left, and one man fending with an oar against the side of the ship, maybe a man in the front tending / tidying the cloth that covers equipment."
9. `gorey-weighing`: "The boy sitting on the capstan doesn't make a ton of sense. [...] The boy could be standing near the capstan potentially overseeing the work of the men (an uncomfortable reality in this era) but he'd need to be in period midshipman uniform."
10. **The four of Mr Lisle:** "If we are showing wide shots, the other characters sitting at the table need to be shown next to him. Otherwise zoom in so only he is seen at the table." And after: "you might be able to fix the images simply by cropping them. Or you can work on regenerating them with his other characters nearby. There's continuity problems also with his position and de Kergoat in terms of both sitting quite close to the stove behind them, so the both can't be in the same position." Cropped (`breakfast-lisle-*.crop.png`): the wall alone behind him, and no stove. They wait to be judged. **Each man at that table has one place, and one thing behind him:** the stove is M. de Kergoat's. Mr Rennie's pictures have it too, and lose it when he is painted anew.

**Judged the same morning (`judge-morning.html`, seventeen pictures).** Good, and in the game: `kergoat-down.d`, `gorey-weighing.c.head`, `beach-last.c.glass` (told now as the captain sees it from the ship), the four of Mr Lisle cropped, the window `cutting-shore.m.glass`, and Mr Penhallow's four and Renouf's three with plain boards painted where the stove's recess was. Again, in the user's words:

- `wounded-side`: "There's some AI rendering problems. The primary one is that the man standing on the left is being skewered by siderail rigging, and he should be standing well in front of the rigging. Related, his position intersects with the gun tackle ropes so his leg is merged with them. Another problem: that man on the left and the man on the right hold the same posture and expression. I'd suggest that the man on the left be moved towards the camera a bit and be turned facing towards the patient and away from the camera, using both his hands to steady the chair (his left hand may not be visible, blocked by his body). The man standing on the left is good as-is, except his left hand could be extended slightly palm up towards the patient, which signifies his inability to help but want to do so. I also think if he is looking up at the face of the patient, while the patient looks down, as he does now, that would help." (The second "man standing on the left" is read as the one on the right.)
- `wounded-sand`: "The "AI" read is still strong her. Every man has their left foot forward, they are all hunched in the same way. There's some weird confusion with the image in the far left with a man's head visible and low, next to two men walking - not clear what's happening there, but should be cleaned up. As with the row boat image boarding de Kergoat above, each character needs to be doing something different, in some distinct pose. Maybe the man in the lantern could be posed walking forward as-now, but looking backward at the group with his hand slightly extended low to gesture them onward. The big thing is to change the positions of all the different people in the image so they aren't in lockstep."

Both were painted again (`wounded-side.e`, `wounded-sand.f`). The rule that came of it is in T286.

**Judged the same afternoon (`judge-t298b.html`, ten pictures).** Of all of them: "getting closer". Good, with no remark: Mr Rennie's portrait (`face-rennie.b`), M. de Kergoat's two (`face-kergoat.b`, `face-kergoat-shaved.b`), `mem-surgeon.b`, `wounded-gunwale.c` and `wounded-sand.f`. The last three are in the game; the portraits are what these men are painted from (`night/cast.json`). Again, in the user's words:

- `breakfast-rennie-plain`: "He looks good but he should be much more tired and haggard, if this is taken on the ship after treating the men." It is. He comes to that table only on a morning when there are men on his list (`council-facts.ts`, `onList`), and the first thing he says there is their number, over `breakfast-rennie-grave`; so he is as tired in the one picture as in the other.
- `breakfast-rennie-grave`: "He is too beaten down - I would say that he should have wider eyes / more open lids, and maybe trying smile a small bit, but it's almost a grimace."
- `surgeon-below`: "Rennie's face is clear while the rest of the image is oil-paint dappled. Otherwise fine"
- `wounded-side`: "The chair has three legs and the sailor on the left is pushing not lifting."

All four were painted again: `breakfast-rennie-plain.d`, `breakfast-rennie-grave.f` and `surgeon-below.e` by painting his head alone, and `wounded-side.j` from a new arrangement (`_wounded_side` in `tools/scene/blender/shots/hurt.py`), photographed small on the processor.

**Judged the same evening (`judge-t298d.html`, those four).** Good, and in the game: `breakfast-rennie-grave.f`, `surgeon-below.e` and `wounded-side.j`. The last had no place, and is shown now on her deck by night, where one sentence tells how the hurt were got in (`books/hurt.ts`, `deck`). Again:

- `breakfast-rennie-plain.d`: "To wrecked - try half way between this and the healthy image. I think the main thing to fix is the red, sagging bags under the eyes - just reduce them by maybe half. His mouth, cheeks, eye expression are all good." Done so, and nothing else of it touched (`breakfast-rennie-plain.e`, `judge-t298e.html`): "All good - that picture works." It is in the game.

**The four that were cards still** (`wounded-boat`, `wounded-wood`, `sister-cup`, `sister-asleep`; the user met them in play, 2026-12-31): none had been painted before. Their places, people and words are written (`tools/scene/night/lists/hurt-four.json`, `python3 tools/scene/night/night.py start <run> --list ... --money 2`), the youngest sister with them, who is a new face. They waited for the card, and then for the user's judgement.

**Judged 2027-01-01.** Good, and in the game: `wounded-boat.e`, `sister-cup.e`, `sister-asleep.b`, and the youngest sister's portrait. Of `sister-asleep.b`: "She's good, but she's not quite asleep by the pose of her right hand - she's tired and winding clean cloth (presumably after it was boiled by the cook) - just a note on what the scene should depict/how it is described. The image is fine." The words of the morning (`MORNING`, `books/hurt.ts`) say so now. Again: `wounded-wood.e`, "The man with the box seems problematic b/c his head seems missing, replaced by the box. Otherwise this scene seems OK." Painted again and good the same day (`wounded-wood.g`), and in the game: no card is left. So is the doctor at the council table (`breakfast-doctor-plain.b`), in a week in which M. de Kergoat was left ashore. Level 3's pictures, judged with them: `night-pictures.md`, "Level 3's road home".

### T307. M. de Kergoat asks the captain's leave (the user, playing, 2026-12-31) *Built 2026-12-31.*

The user: "the conversation with de Kergoat is flawed when he first comes on board. He must (and would know) that he asks permission to send any men onto a Royal Navy vessel. So there should be a conversation tree moment: 'Tell him that we will take healthy men first or no men' which disputes and if enforced a second time says 'then take me to shore and none of us shall leave with you' -- other option 'I'll take your men as you see fit to send them' -- but the captain needs a decision moment here because no one steps onto a Navy ship without the captain's order."

How it goes, and the way back: `the-wounded-first.md`, "The captain's leave". Left: the Jev verb `take_his_men`, in `rerecord-queue.md`.

### T305. Three boats, where two were counted (the user, 2026-12-31) *Built 2026-12-31.*

The user, playing mission 2: "We now have three boats but in the dialog with the pilot and master I get this 'You have settled that both boats are to be in the water before the friends show their light' which is wrong".

Whoever speaks of two of the boats now names them, in the council, at sea, in the help and in the guide. "Both boats" is still understood, and is the cutter and the jolly boat. The master says at the council why it is twenty men from outside the sands: no more come down than those two can carry (`oneLoad`, `ferry.ts`), so the launch adds nobody there. A vessel is cut out with three boats, and the council says three.

**Second part, the same day.** An order that names a boat goes to that boat and no other: with the launch brought out, "send the cutter for the soldiers" had sent the launch. "The boats" are the cutter, the jolly boat, and the launch when she is in the water, unless the captain has said no to her or she is wanted for the anchor. "Send all the boats", bare, is for the soldiers where it can mean that.

**Third part, the same day: the night with all three towed in.** The user: "Something is just generally messed up and not tested. The scenario is that I towed all 3 boats in with the ship through the channel to speed things up"; "we need to back this off entirely and not auto-load the french"; "at anchor it should be possible to pull up boats on both sides of the ship and load them". Built: four places at the side at anchor, each boat with an order of her own, a boat told to go to and fro going until she is told otherwise, an idle boat asked about once, the four in no boat but by the captain's word, and a test that plays the whole night. `berths.md`.

### T297. Men struck twice (found by the boarding work, 2026-12-31) *Built 2026-12-31.*

With gun crews made up from other hands, those hands could be struck where they stood and again where they came from, and the killed and wounded could pass the ship's whole company. It was in every level with real damage, the first command among them. Mended at its root: a man is in one place. The rule, what it moved and what is left: `real-damage.md`, "A man is in one place".

### T309. What the council told him, kept beside each place on the chart (the user, 2026-12-31) *Built 2026-12-31.*

The user, playing mission 2: "it's hard take in all the information from the war council, and it's never presented back or summarized on the chart/planning sheet to make use of it later. That seems wrong - all the info collected from the war council should be available as info for each possible destination." Now each place has notes of what was said of it, in few words, with the man's name; what belongs to no one place has a list of its own; and they last the week, in the save. In the terminal, `notes`. How it is made, and what is left out: `the-council.md`, "The notes".

### T301. A captain knows his own losses (the coordinator, 2026-12-31) *Built 2026-12-31.*

A French captain was told only of three or more men down at one moment, so one worn down by ones and twos fought on with nobody left. Now every man down on his own deck is known to him within two minutes. No threshold of his nerve was changed. **It moves the first command by more than chance:** a little easier by the demo's orders (won 53 and now 55 of 60, the brig striking 3 minutes sooner, 2.5 fewer of ours down), and more so by the coded captain (lost 4 and now none of 40). Figures, and the shares French ships struck at: `real-damage.md`, "A man does one job". **Open, for the user:** they still strike later than the record's middle.

### T300. What is lost in a boat is the ship's loss (the coordinator, 2026-12-31) *Built 2026-12-31.*

A boat of ours fired into kept her own count of men struck, and they came back whole. They are now in the ship's count, the surgeon's and the letter's, once known aboard: she is seen to be hit, or is alongside again.

### T299. A man does one job (the coordinator, 2026-12-31) *Built 2026-12-31.*

Men of the watch at the pumps, in a boat or in a prize before quarters also stood at their guns once at quarters. They are now drawn from their stations as the drum beats, and the first lieutenant says so if the guns are the shorter for it. A raid's party ashore is missed too, since T302.

### T302. A raid's party ashore still stands at the ship's guns (found with T299, 2026-12-31) *Built 2027-01-02.*

Built as below (`batteries.md`, "The party is missed from the ship"). The raid by its demo, by the smart way and from a ship at anchor is the same to the man. A ship that fires while the party is away fires as fast as before with twenty ashore, a quarter slower with thirty, and less than half as fast with forty. **Open, for the user:** whether the week should carry a raid's losses from day to day.

As it was found:

A party landed for a raid is up to forty seamen, of the sloop's 121. They are not missed from the ship: at quarters she fights every gun as if they were aboard, and an enemy's shot finds them at their stations. A boat's own crew is missed from the ship; the party the boat carries is not. The party's killed and wounded are the raid's own figures too, and are not taken out of the ship's company after it.

**To build:** draw the party from the ship's stations as any party is drawn (`drawInOrder`, `src/orders/parties.ts`) from the time it leaves her until it is aboard again, and count its losses out of the ship (`loseFrom`, `src/orders/damage.ts`). The first lieutenant should say, before it goes, which guns it leaves without a crew. The marines the admiral lent and the royalist soldiers are none of her company, and are not drawn.

**What it would move** (not measured): the ship's fire while the party is ashore, so how well she keeps a battery busy, or answers a vessel that comes on her at anchor. It would make a large party cost something, where now forty men leave her no weaker than twenty. After a raid that went ill she would be short of men for the rest of that day. It should not move the assault itself, which is reckoned from the party alone. Measure with `scripts/raid-guns.ts` before and after; the raid's par and its demo may need to be looked at again. The career's week is left as it is unless the user wants the losses carried from day to day.

### T296. The same sums in every browser (from `sharing-the-game.md`, 2026-12-30) *Built 2026-12-31.*

`Math.sin`, `cos`, `atan2`, `exp`, `pow` and their like are left by the language to each browser, and the last digit differs between Chromium, Firefox and Safari. A player's record from Firefox played another game here in Node, and a save carried between browsers in the middle of a day at sea could bring back another day.

Built: `src/core/maths.ts`, our own of each, and everything in `src` calls it (`Maths.sin`; `test/architecture.test.ts` holds it, and allows no power but `** 2`). Its digits are Node 24's own, so the game here did not change: every golden hash is as it was, `ENGINE_VERSION` stays, and no sail table was made again. `test/site/same-game.test.ts` plays the first command and the sham fight in the three browsers and compares each frame's hash with Node's: all differed before, none does now. A player's record now names the build that wrote it. What it costs in speed is in the handoff log.

### T295. What mission 2 is worth, in levels (the user, 2026-12-30) *Built.*

"adequate", "par/good" and "extraordinary" for the men brought off and for the raids, and two weights: d'Auvergne and Sir Edmund three to one by the men, the rest of the service three to one by the raids. The user's words and the rule: `the-night-joined.md`, "The two esteems". Chosen without the user, and told: guns spiked or a prize alone are enough; Sir Edmund's regard falls one step when the result is nothing.

### T294. The pictures of mission 2 judged (the user, 2026-12-30) *51 of 54 accepted and in the game; the window waits to be judged, one dropped.*

The user: "Overall great work - there are a few that confused me probably b/c I don't know the story they are depicting." Settled then by interview:

1. **The harbour by night is seen through the captain's night glass** (`cutting-light`, `-shore`, `-sails`, `-muskets`): "Round view, dark edges, with potentially some visual artifact information signals [...] Just a touch of "I'm looking through an old lens/glass" signal?" A guard boat with a man holding up a lantern; "a man's shadow at the window in front of the lantern behind him"; the prize's deck, with "a midshipman at the side facing us with his arm in the air waving and happy"; a few flashes round the vessel, and nothing burning. The words name the glass. From three miles off the light is not made out, and the picture there is the dark.
2. **`battery-road` is dropped,** and the wall with its lanterns is shown when there are lights on the lane.
3. **The two lanterns stand side by side on the wall,** in the words too.
4. **Asked for again:** Mr Ashby in the evening (kinder, his head level), the master calling to the topmen (pointing, leaning forward, worried), the pilot's chart (no printed title), the boats going (one boat), the men going down into the boats (a gun properly lashed), the battery's flash (one, behind the wall), the battery dark (no telescope, an unlit lantern), and the report at the gangway (men at work, no footprints).
   **All eight accepted the same night and in the game.** After them the lanterns on the wall ("much too big": now a third of the size, "Good") and three of the four seen through the glass, in the look the user chose (`tools/scene/night-glass/`). **One is left, the window** (`cutting-shore`): "Pull the image way back so we see what a telescope could see of this scene, making the image of the man less distinct and visible as he is part of a much bigger scene." Made so, and judged again: "Put the lamp outside the view of the window so it's illuminating without the light source being visible", and "The figures should look similar in size **at similar distances** but the man in the window should be much further back from the quay, so much smaller." Now `cutting-shore.m.glass`, waiting on the user's judgement of `.claude/day-2026-12-30/pictures/judge-window.html`; when it goes in, its card's words in `cards.json` change to the house up in the town.
5. **On the passage to Jersey one of the hurt dies in the night:** "Yes, one, told plainly". The surgeon or the doctor says so in the morning. It happens whatever the captain did, and nobody is blamed.

### T282. The user's evening of 29 December in the pilot's channel: 116 of the 120 *Built 2026-12-29, all eleven; waiting on the user's play of the whole mission.*

Journal `2026-12-30T01-55-54-pilots-channel.jsonl`, seed 48143. The user: "I left only 4 soldiers on the beach, and if I hadn't had to fight with the master about sails and heading, I probably could have gotten them all."

1. Sail ordered again, or "now", is set at once.
2. The boats told to meet her outside while they are away, by two lanterns.
3. The pilot stays aboard; a master's mate takes the lantern.
4. The first lieutenant asks to heave to for the boats only when she is well clear and still has way on; no false sand ahead.
5. A lantern on the white rock, asked for by the captain's own idea and never spoken of.
6. The entry and the pool found by the captain.
7. The jolly boat sent in to wait at the beach, or loaded, before the soldiers are down. She was refused from 16:54 to 17:28, which is about one trip: six men, and four were left.
8. **A boat unloaded and sent in again with way on the ship** ("if I could slow to 2.5 knots while staying on course, is it possible to bring the cutter alongside, unload her, and send her back for more?"). By the log, at two knots from 18:53 the cutter would have been back at the flat's edge about 19:13, and at two and a half about 19:18, which is the last minute for her.
9. The white rock very faint in the glass by night, its top catching a little light now and then. **No bearing of it or of any landmark after dark** (the user, the same night, of the first form, which gave one): "the player can keep the rock and the mill lined up on the way out as a method for staying in the channel - it's tricky but it works".
10. A field gun upon the ship that is caught in the pool by daylight.
11. "I have the sails" understood.

### T277. Why the boats cannot fetch soldiers all night (the user, 2026-12-29) *Built 2026-12-29 (`the-pilots-channel.md`, "The water ends the ferrying").*

The user: "We need a reason why the captain can't just take the ship out into deeper waters and keep ferrying the cutter and jolly boat into the beach to pull off more soldiers all night"; "a reasonably factual answer". And: "The patrol, and the commander of the royalist troops tells the captain this during the on-boarding: soldiers that can[not] be collected by midnight are ordered to disperse and hide. Then the reports come in from the cutter and jolly boat officers that "we can't pick up any more men, the water is too low, and the mud between the coast and the boats is waist deep and the men will drown trying to get to the boats. We'll have to leave them" (in period speech)".

- **The commander says it as he comes aboard:** the French walk the sands at low water, so whoever has not been fetched by midnight is under orders to disperse and hide. It takes the place of "they leave the beach at nine" everywhere it is said or written, and of nine o'clock in the rule.
- **The water ends the ferrying, and not the clock.** The boats go on till there is too little water between the pool and the high-water shore. Then the officer of the boat reports it: too little water, mud to a man's waist, men would drown in it, they must be left. In period speech, once for the night, from whichever boat finds it first. She may have come back with nobody.
- The morning's flood is no second chance: they are gone, by the order above.
- By the game's tide a boat has no water on the bar from about 20:35. Work out the hour for the beach from the same tide, say it in the plan, and measure again how many come off: as told, by the boats sent back as she goes out, and with both from the first. Nothing is tuned.
- Kept: a ship that never went in brings off one boatload; the last load met outside is hinted at by nobody.

### T278. The week for raiding: the feint, no gale, and what a warned coast costs (the user, 2026-12-29) *Built 2026-12-29; waiting on the user's play. The raid at Erquy that the captain plays himself is no harder as a second raid: asked in `uat-2026-12-28.md`.*

- **The feint.** The user: "the best strategy, which can come up in war council, is conduct a surprise raid, then show the ship in on another location but don't raid it, then conduct a second raid in a different location. This scatters the defenses and confuses the defenders. Without that middle showing of the ship, the second raid should be harder." One officer puts it forward in council as his plan, beside the others' different plans.
- **A second raid with no showing between:** half as hard as a warned coast: about one fifth less likely to succeed, and half as many killed and wounded again.
- **No gale in the week,** in half the weeks or any: all three choices are the captain's. Ordinary wind still varies. `anchorage` stays a level by its name.
- **A warned coast at Erquy, played:** the losses come down from four times to twice, the user's own figure. The chance at the cove stays as it is.
- **The first lieutenant proposes the cove** for the landing at Erquy, and says why. The captain may still take the strand.
- **The pickup a little harder after a raid at Erquy or an alarmed coast,** so that the officers' warning is true. It stays the simple pickup by the cutter.
- Left out: batteries firing on the boats ("I thought the idea was to land the raiding force some distance from the forts, so the ship wasn't vulnerable to cannon fire?") and signal posts roused by a raid.

### T279. What mission 2 is judged by; the extra boat cut; the bay on the chart (the user, 2026-12-29) *Built 2026-12-29.*

**As built:** `the-night-joined.md`, "The two esteems" and "Where the bay lies". All three are for a career with the pilot's channel, except the dockyard's boat, which is gone from every career.

- *For the user:* the bay is between Dahouët and Erquy, three miles from the guns there. Should it be at the head of the bay instead, off Saint-Brieuc?
- *For the user:* a hundred men and no battery is "approved" by the Admiralty, and fifty and no battery is "empty". Is that right?

- **Two esteems.** The user: "the raids matter more to the admirality and whatever sponsors like Darrow know about the task. But the french soliders delivered to Jersey Captain is what wins his esteem. That said, the deaths of a few in raiding does not diminish his esteem at all. I would say 75% esteem from soliders for Jersey and 75% esteem for successful raids from admirality (since the raids can be more easily shared in the halls, whereas the soliders might not be known to more than a narrow few)." So d'Auvergne: three quarters the soldiers brought off, one quarter the raids. The Admiralty and Sir Edmund: three quarters the raids, one quarter the soldiers. ("Darrow" is taken to be Sir Edmund Carrow.) No figure is shown to the player.
- **The dockyard's extra boat is cut,** the scene with the master attendant and all: a third cutter or a larger launch. An old save that has one still loads.
- **The pilot's bay is marked on the week's chart on an empty stretch of the same coast,** some miles from Erquy and its batteries, so that chart and castle scene agree.
- The last page (she sails for Plymouth, the soldiers drilling) stays. The pilot is still lost for the week if she stands out to sea without him.

### T280. The bar told in words, drawn if asked; both boats (the user, 2026-12-29) *Built 2026-12-29; waiting on the user's play. The cost in regard is on the roadmap.*

- **The pilot tells where the bar is by where the entry is,** and draws nothing of himself. The user: ""you can enter the channel only from the west, where the sandbar is lower, and by 415pm today you should have enough water to pass over."" "The text instructions are I think an interesting addition."
- **Asked, it is drawn:** "players who want to ask for things to be drawn on the map can have that - so "draw the pool" or "draw the sandbar" can work." The pool is drawn today; the sandbar is to be added.
- **On the roadmap, not now:** asking for it costs the captain some of his officers' regard, and he is told so before it is drawn.
- **"Hoist out both boats"** does what a yes to the first lieutenant's own offer does.

### T285. The night of 29 December on the host: start here (the user, 2026-12-29) *Done in the night of 2026-12-29: the pictures wait for the user to judge, and mission 2 is ready to play.*

The user: "I want to re-run the rendering tonight of the characters we agreed to change. And then build some painted images for reference/review". And: "budgets for costs can increase upward by $10 for the night's work".

**1. The user, on dev-1 and then on the host**
- Close the Claude session on dev-1 when it says that all is put away. One session is never open on both machines, and git is never run in this repository from both at once.
- Shut dev-1 down: `sudo poweroff` inside it. Unreal needs the memory.
- On the host: `~/dev/at-your-peril/.claude/night-2026-12-29/start-on-host.sh`. It checks that dev-1 is stopped, and opens the same session again with this ticket. A new session started in `.claude/worktrees/safe-way` can do it as well: all that it needs is named here.

**2. The session, first thing on the host**
- `hostname` (not dev-1), `free -g`, `nproc`, `df -h ~ /tmp`. `coord status`, `coord staging` (if it speaks of a runner on dev-1, read what it says and delete nothing), `git status`; `coord sync` in safe-way.
- `./scripts/test.sh typecheck` and one small `check`.
- This is the user's own machine. Nothing outside `~/dev/at-your-peril`, `~/.local/opt/unreal` and the session's scratch folder is touched: no system settings, no packages, nothing killed that the session did not start, no `rm -f` and no wildcard deletes. One core is left free. Ports 5173 to 5190 are the user's. No Epic build about 03:15, when the backup runs. The user has not said when they want the machine back: as last night, Unreal and Blender are closed by 8:30.
- `/tmp` is each machine's own. What was worth keeping from dev-1 is in `.claude/night-2026-12-29/` in the main checkout.

**3. The work, in this order**
1. **T283, the pictures.** The first claim on the machine. One helper.
2. **T284, the newcomer's play of mission 2.** One helper beside it, but not while a figure is being built (25 GB) and never two browsers with Unreal open.
3. Whatever T285's last lines, "As left on dev-1", say is still to land.
4. When all of it is on `main`: `scenes-16` brought up to date (EnterWorktree by its path, `coord sync`, `npm run build`), tried once on a port outside 5173 to 5190, and left alone after that. The user is then told that mission 2 is ready to play whole, by a save made with `npx tsx src/cli/career.ts service --save <new name> --channel-night`.

**Money:** pictures $30 in all (`LIMIT` in `paint.ts`), $9.63 of it spent. The user's $10 more is read as being for the pictures. Jev stays at $10 in all, about 48 cents spent; nothing tonight needs it. No other paid service.

**In the morning tell the user,** in this order: the page to look at and which faces to look at first; what was painted and what it cost; whether mission 2 is ready to play; the questions.

**As left on dev-1:** see `.claude/night-2026-12-29/lead/NOTES.md`, written last of all.

### T284. Mission 2 played whole by a newcomer, with the channel's night in it (2026-12-29) *Done 2026-12-30: played whole and in its bad nights, twice over; `docs/review/mission-2-newcomer-2.md`.*

The user is to play mission 2 from the inn to Jersey and back, and should not be the one to find a dead end. An agent plays it first, from the web pages alone, knowing nothing of the code.

- **Where it stands:** `docs/review/mission-2-newcomer-2.md` on the helper's branch (worktree `agent-a3ff855b58e3e24ea`, one commit, not landed), and the driver scripts and saves in `.claude/night-2026-12-29/newcomer/`.
- **Played so far:** the inn, and the summons to the first choice in Sir Edmund's cabin. No fault found, no code changed.
- **What to play:** the rest of the mission, sensibly, to its last page. Then the channel's night badly: early; an officer's advice passed over; the boats sent in early; no to the jolly boat and then a call for her; the cutter unloaded while standing out; shut in by the tide.
- **Not faults,** for the user has ruled so: nobody names the entry or the pool; no bearing of a landmark after dark; the compass strip stays; no officer proposes sending the boats in early or meeting them outside; no hint of any kind about a light on the white rock; no score shown; grounding is never in the log; one night only for the soldiers.
- **Mend** what is plainly wrong, test-first, and land it. Matters of design are written down as questions. `--offline`: no paid calls.
- **Done when** the review is written and landed, and it says plainly what was not played.

### T293. The pictures of the wounded, of Jersey and of the end, and the cards that have none (the user, 2026-12-30) *Being made.*

`night-pictures.md` has the storyboard, the list of twenty-eight and the line for the first night. They are made by the night runner (`how-a-picture-is-made.md`) when the machine is idle, and wait for the user's judgement as every picture does. The paper with a picture at its head, and the scene "From the beach to Jersey", are built (2026-12-30; `the-wounded-first.md`). Their pictures are still to be made, and stand as cards in the scene.

### T292. The boats' guns (the user, 2026-12-30) *Built 2026-12-30 (`boat-guns.md`).*

The user: "yes, you can build the 12 pdr carronade at the bow of the launch and two swivel guns on the launch and the cutter. That can "clear the beach" to make raids safer on retreat." Taken to mean two swivels in each of the two boats. The research is `docs/references/boat-guns.md`: the carronade is sourced for a large sloop's launch; the number of swivels to a boat is not, and is an ESTIMATE.

1. **The carronade is shipped for a raid at the captain's word.** It stays in the bow and never lands. It costs about eight seats, so that 49 land in place of 57 (ESTIMATE). The first lieutenant speaks of it once, as the raid is settled, with its price.
2. **The swivels** cost no seats, or one each (to be settled by what a man needs to serve one). They reach a much shorter way, and fire musket balls.
3. **What they do:** when soldiers come down on the party as it comes off, the boats lying off the beach fire on them, to about 200 yards with grape from the carronade. The party loses fewer in coming off. They do nothing at the battery, and nothing for a party cut off inland. A boat's gun that has fired tells everybody where the boats are.
4. **Both raids:** Erquy's, which is played (`src/orders/raid*.ts`), and the week's (`storming.ts`). Measured before and after. No tuning toward a result.
5. **Not in the pool.** The launch goes for the wounded without her gun, for the seats are wanted. If the captain orders it shipped there, it costs him the seats.
6. Seen in the boat, in both views of the deck; and in the pictures of the raids where a launch is seen, at the next painting.

### T291. The wounded first: the landing night, Jersey and the raids (the user, 2026-12-30) *Being built.*

`the-wounded-first.md` has the user's words, what is settled and what was measured. In the pool: 180 men, the 120 hurt before the 60 sound, a doctor and three nurses, M. de Kergoat's news. Then a night at Jersey, and the raiding week begun from there. The launch's gun waits on `docs/references/boat-guns.md`.

### T290. The week planned on the chart (the user, 2026-12-30) *Built 2026-12-30, WP1 to WP7 (`the-weeks-plan-as-built.md`).*

`the-weeks-plan.md` has the user's words, the answers and the steps. The week goes by hours and not by three choices. The captain lays off legs on the chart: sail, look at the landing, wait for the dark, land, take them off, sail on. The passages and the waits are reckoned for him, and a strip shows the days, the nights and what is left. WP6 (he was at Erquy as a volunteer) is small and is done by the lead. WP7 (the fishing jetty at Saint-Quay) came last. For five louis the jetty is worth no more than the strand, and is left so; for twenty-five it is worth a good deal more.

### T289. All her boats, in the pool and in a raid, by one rule (the user, 2026-12-30) *Built 2026-12-30; as built and measured, `all-her-boats.md`.*

The user: "How can we send 70 men on a raid with two boats, if we could only pull off 20 royalists in one (presumably with 8 sailors on the oars) and 6 in the other"; and then: "If I had four boats available for the pool then why wouldn't I have used all four boats for the pool? It seems like maybe this smaller sloop should only have two boats? Or historically would four have been right ... If there's a smaller launch, we should use it in the pool and it makes the mission easier."

**How it stands.** The *Pelican* has a launch (22 ft), two cutters (21 and 18 ft) and a jolly boat (16 ft). In the pool the first lieutenant speaks of two. The launch goes if she is named, but not beside the cutter: there is one boat rope and one order kept for a boat to land (`landAfter`), so the cutter is left lying at the side. The second cutter is in no use at all. A raid counts seventy men in the four boats besides their crews (`tripCarries`); by the rule of the pool (`holdsOf`) they would hold about fifty.

**What is known of a sloop's boats.** A model of an 18-gun brig of about 1810 has a pair of boats at her quarter davits (RMG, SLR0348); the *Epervier* had a launch in 1814; the *Atalante* a jolly boat at her stern in 1807. Quoted from May's book at second hand: sloops had two boats till 1777 and three after it. So three or four; two is too few.

**Wanted.**
1. All her sound boats used in the pool, together, the first lieutenant offering and counting them all.
2. One rule for what a boat holds, in the pool and in a raid, from May's figures as they really are: `ships-boats.md` has 21 men for a 20 ft cutter, `ferry.ts` says 26.
3. In a raid the twenty of ours are at the oars going in, and land; a few men stay with each boat. The council names the boats, and says why one trip.
**Decided by the user the same day, in place of the four boats above:** "I think we should limit this ship to 3 boats. Launch, cutter, jolly boat." The second cutter goes. "I think the way to win the channel/landing mission would be to hove to and tow all three boats behind the ship well before entering the channel. Then it's fast to pull boats forward, load them, and send them ashore." So all three can be towed at once, each seen or at least named by a label when he looks aft. The first lieutenant offers the launch "as soon as the cutter casts off with to land": "It takes a while to put in the water especially if it wasn't readied in advance, so more competence about the ship yields an easier mission." Nobody tells the captain that towing all three in is the good way. Three boats hold fewer than the raid's seventy: the figures are to be put to the user before the raid is changed.

4. **The raid, answered by interview the same day:** "57 in one trip, but more royalists make up the total group and fewer sailors. The raids are scaled to make them about the same difficulty as now when faced with 57 soldiers." So no second trip. The first lieutenant says why.

**Found after it was built, for the user to judge.** Every boat towed in saves only about six minutes on the launch's first load, and nothing by the end: three boats need three rounds for a hundred and twenty men, towed or not. A captain who only says yes to the first lieutenant now brings off all of them (64 before), by about a quarter past six. What a good captain wins is up to an hour, by sending the boats before the light. Asked of the user, 2026-12-30.

### T288. Our boats seen, and at work in the world (the user, 2026-12-30) *Built 2026-12-30.*

The user, playing the pilot's channel: "we need to develop the system for seeing the jolly boat as an object in the world. The cutter and jolly boat should be rendered as full fledged 3d objects just like ships and we should see them interact with the world (wind, sea, shore). They should have oars/sweeps that can pull them into the wind or turn them quickly, when needed too."

**How it stands.** The cutter is a `Vessel`, sailed or pulled by her officer, and drawn with her oars (T167). The jolly boat is one only while she lies alongside or in tow: sent for the soldiers (`Shuttle`, `ferry.ts`), to the bar with her light (`world.channel.guide`, `channel-lead.ts`) or to make a noise (`cliff.ts`) she is taken out of the world (`removeVessel`) and is a point that goes in a straight line at a set speed. Nothing is drawn of her, and neither wind nor stream moves her.

**Wanted.**
1. The jolly boat a vessel on every errand, as the cutter is, in both views of the deck and the god view: pulling, lying on her oars, at the sand, loading, laden, alongside, in tow.
2. Boats under oars that pull to windward and across a stream at what men can do, and turn short by backing one side; each side's oars drawn at what that side does.
3. Both boats seen at the water's edge: aground by the bow or held off, men getting in and out, lower in the water when laden, moved by the sea.
4. What she carries and how long she takes come from this, and are not fitted to the figures of before. Those are measured, before and after, and the user is told of the difference.

### T287. The boats before the light (the user, 2026-12-30) *Built 2026-12-30.*

From the morning's interview. As built: `the-pilots-channel.md`, "The boats before the light".

- "I think the four should refuse to go until the light is shown: we can't risk the gold and the comte if our friends are not at the shore to meet us. They will agree to get into the cutter early but the game should not allow the cutter to leave the boat until the signal is received from shore. The comte might take control".
- On the order given again he still refuses. "it should be possible to load the cutter and jolly boat with sailors and an officer only via commands that exclude the french shore party from being automatically loaded on board. Perhaps the simplest is for the the 1st officer to ask if the french party should be loaded, when the cutter is put in the water (but it should be possible to order the boat loaded without them and to order them removed from the boat)."
- "send the cutter and the jolly boat to shore before the signal. Then instead of a signal, the 1st LT can report that the cutter's crew has made contact with the group from shore, and are now loading soldiers into the boat(s). This would speed up the operation, and the shore party is returned to shore on the second round".
- A boat with the four that finds mud: "She turns back".

### T286. The first paintings judged: what stands and what is done again (the user, 2026-12-30) *Being done.*

The user looked at `.claude/night-2026-12-29/pictures/look.html`. The words in quotes are the user's. Decisions made here for want of an answer are marked so, and the user has been told of them.

**Three rules for every picture from now on**
- **Warm light is preferred:** "Warm light is always going to look better." Of two tries, the warmer one. Cold light only where the scene is about it.
- **People are caught in the middle of life, and not sitting for a portrait:** in the group pictures they look at each other, talk, work, reach. "That's going to become too much of a trope if that's all men ever do with their arms" (of arms held behind the back).
- **Hands may be tried again.** The rule against them (2026-12-24) came from Blender's bad ones. "It seems worth trying". A hand is looked at closely before it is kept: five fingers, the right thumb, a grip that holds. One that fails is hidden as before.
- **Where there are more than two people (the user's judgement of 2026-12-31, T298):** no two people have the same posture, the same step or the same expression; each has his own task; nobody is cut through by a rail, a rope or a chair; and nobody appears whose body cannot be accounted for. The "AI" read, as the user calls it, comes of men in lockstep: "each character needs to be doing something different, in some distinct pose". The picture is checked against this man by man, at full size, before anybody is shown it.

**Chosen, and to go into the game as they are:** d'Auvergne is `PrinceThree` and the abbé `AbbeTwo`. `dauvergne-chart.b`, `council-renouf.b` (but for the spectacles), `supper-count`, `gangway-corlay.b`. Mr Lisle's face is right. The count's friendly, engaged look at supper is the model for the others' looks there.

**A. By the paint alone (no Unreal; the card and the memory are not needed)** *Done 2026-12-30, $1.94, waiting on the user's judgement of `.claude/day-2026-12-30/pictures/look.html`.*
1. **Renouf's spectacles,** the old abbé's small round steel ones, pushed up on his forehead: portrait, `council-renouf`, and every picture of him still to be painted. "They make him a little silly/studious which seems fun for a smuggler"; "faintly comical". His expression does not change at all. The abbé then wears none, so that they are Renouf's own mark (decided here).
2. **The master's skin more weathered:** "his forehead, nose, and chin/area around mouth could be a little bit harsher". No more red on the cheeks. Features, plumpness and hair as they are.
3. **`castle-room`:** from the second try. "The room is too empty": a painting on the wall, a seascape; bookshelves in place of the dark cupboard at the right; a rug on the floor.
4. **`deck-evening`:** from the second try, the warm sky. A flag flying from the castle, a few gulls near the shore in the distance, and a line of seabirds low over the water. "We don't want it too busy, so use your design/compositional judgment to try to turn that photograph into a composed painting from the era." Decided here: the union flag as it was before 1801, one only and small, because Jersey's red saltire is uncertain for 1796; cormorants in place of pelicans, for no pelican lives in the Channel, and cormorants fly in just that way, in a line close to the water.
5. **`dauvergne-plain`,** the first sight of the man who gives the orders: "somewhat more tense: possibly just a slight bit of compression in his mouth, and tense/ever-so-slight squinting / compression around his eyes - just a suggestion of gravity and authority, as well as stress and seriousness".
6. **`castle-window`:** brighter and whiter than the room. "Use your judgment to keep or modify." Decided here: the view stays bright, for one looks straight out at the day, and the plaster round it takes the warmth of the room.
7. **`deck-morning`:** the thin ropes at the guns that stand up in the shape of an n are taken out; the stout breeching stays. **The carronades' wheels stay as they are** (the user, told that the slide turns on a pivot at the port and its small wheels let the inner end swing: "that's a remarkable historical detail that is good to retain").
8. **The portraits' grounds** are no longer black: the count before the sea and rigging; the chevalier at sea, with the castle and other rigging and sails behind him; Mademoiselle Corlay before the sea and rigging, with a gull. The faces of the two men are not touched ("excellent", "great").
9. **Mademoiselle Corlay's face:** "a more intelligent, focused expression - probably from the eyes and cheeks (her pursed mouth probably works as is)"; her eyes a little less wide, and looking straight at us.
10. **`council-master`:** he "should hold more seriousness for the situation. Otherwise fine."
11. **`mem-master`:** he points into empty air and looks elsewhere. Either he looks and points aft past us, with his face seen, or better he calls up to topmen in sails that are out of the picture, above and behind us: "he is calling up to the topmen, which is the right subject for him".
12. **The charts:** every painted chart gets its real figures back (`chart-back.py`). The compass rose is to be "ornate and period looking". And an easter egg in `breakfast-chart`: Renouf's somewhat chubby hand, its index finger "pointing to exactly where the pool is". The place is worked out from the game's own chart and the finger measured against it. Nothing in the game's words speaks of it.

**B. Photographed again first (Unreal and Blender: the card, and up to 25 GB)** *Done 2026-12-30, with `gangway-count`, `gangway-armand` and `deck-morning` besides, $1.47, judged by the user the same day: five accepted; `supper-table`, `gangway-abbe`, `gangway-armand` and `council-both` done again, `breakfast-table` and Mr Lisle's versions of two made, accepted but for the faces of `gangway-abbe` and `council-both`; those mended and `castle-room` painted again, waiting on the user's judgement of `.claude/day-2026-12-30/pictures/look-again-3.html`.*
1. **`supper-table`: "this doesn't work as an image."** The chevalier and Mademoiselle Corlay are far too large beside the others: the camera is too near and too wide. It goes back, through the bulkhead if it must ("I think you can take liberties with camera position"), with a longer lens, till heads at the near and far sides are nearly of a size. They look at each other and talk, "not jolly but each should be posed in life". Mr Ashby is at the table. The food is what is eaten at sea, in deep dishes and bowls that will not slide, with fiddles on the table if it is right for the time.
2. **`gangway-lantern`:** the light and the people are good; their arms are not all behind their backs. The chevalier wears a sword.
3. **`council-table`:** the master is seated, his hands on the chart and the table, perhaps holding the dividers. "He should be serious and concerned, with just slight squint ... that admits he is always sunny in disposition".
4. **`council-both`:** the master does not stand behind the pilot like a servant. He is pulled forward and to the left of the picture, bent over, a hand on the table, studying the chart over the pilot's shoulder: "he doesn't trust the pilot with **his** ship and he also wants to be sure he knows everything the pilot can tell him."
5. **`gangway-abbe`:** in profile, looking to the right: "it makes him look a little more sneaky or obscure/mysterious - what's he looking at?" More pursed and serious: worry about the eyes, tight lips.
6. **`breakfast-penhallow-plain`:** here alone he is jolly, looking right at us: "open faced and guileless".
7. `breakfast-renouf-remembering` is excellent as it is, but for the spectacles.

**C. Then the rest of the mission's cards,** by the same three rules, and all that is approved into the game (`the-jersey-scenes.md`, step 7). *First half done 2026-12-30, $2.85: the twenty-two cards with a good photograph painted, waiting on the user's judgement of `.claude/day-2026-12-30/pictures/look-rest.html`. `gangway-count` and `gangway-armand` were photographed again and painted in part B.* *Second half, the week's nineteen, painted the same day, $2.99, waiting on the user's judgement of `look-week.html` beside it.* *Judged the same evening: nine mended and the four of the night glass made anew, $1.60; eight of the nine accepted and in the game: T294.*

**D. The nine photographed again, judged by the user (2026-12-30, afternoon; `look-again.html`)**
- **In the game since the same day,** with `dauvergne-chart`, `supper-count` and `gangway-corlay` from the morning: `gangway-lantern` ("works fine"), `gangway-count` ("perfect"), `council-table` ("looks great"), `breakfast-penhallow-plain` ("looks great"), `deck-morning` ("looks great": the new one, in the gold light).
- **`supper-table`, better, and to be pushed further:** "I think it could get a heavier oil painting layer on it. It reads right now as a comic drawing of an oil scene rather than the oil painting itself. The cramped setting is great - the cabin is tiny. Maybe the brightness is too high? Contrast too high? Fall-off light not rounded/fuzzy enough? I'm not sure but I think this could be pushed further into a "historical realism" mode as an oil painting rather than a colored pencil sketch".
- **`gangway-abbe`:** "great but he's scowling and angry rather than pensive and curious/concerned - the squint in his eyes is reading angry as well as his downturned mouth, which could be compressed and flat (pensive) rather than angry. I think his eyebrows are also reading pinched which is "anger"."
- **`gangway-armand`:** "heading in the right direction but he looks like he's on a space station or heavy list of the ship. I'd suggest putting him on one knee (right knee on the deck, left leg bent) looking along the sight line of the cannon with his left eye closed (farther from the sightline of the cannon) and the sword tip pushed behind him."
- **`council-both`:** "looks great except I think here the pilot should be wearing his glasses and not have them pushed up." He wears them on his nose where he reads the chart; elsewhere they stay on his forehead.
- **The money:** $5 more, if it is needed: $35 in all.

**E. The four done again, and three new (the user, 2026-12-30, afternoon; `look-again-2.html`: "anything not mentioned is fine")**
- **In the game:** `supper-table`, `gangway-armand`, `breakfast-table`, and Mr Lisle's `supper-table-lisle` and `gangway-lantern-lisle`. He is seen in them when he has Mr Ashby's place (`cast` in `books/passengers.ts`, `castFor` in `lightbox.ts`). With a stranger in the place, the count alone is seen, for the stranger is not painted.
- **`gangway-abbe`:** "his eyes went from angry/scowl to wide-eyed. I think "normal lids and brow/furrow/eye brows" would be ideal. Notably the photo is fine - so the openai renderer is fouling this image up - maybe needs some context about his desired expression?" To be painted from the photograph's face.
- **`council-both`:** "gives the pilot double eyes. Your photograph doesn't put the glasses down over his eyes, so I think the openai renderer had trouble with this." The spectacles are to be laid over his own eyes, and not left to the paint.
- **`castle-room`** is painted again by the supper's new words (`tools/scene/jersey-oil.py`).

**The money:** $13.58 of $30 is spent. A and B with second tries should come to $5 or $6, and the rest of the cards about $4.

**How Mr Lisle comes in:** the wide pictures are made with Mr Ashby. The second version, for a career in which he has sailed (T281), is made from each when it is approved, by changing the one man.

### T283. The changed faces built, and a first set of paintings for the user to judge (the user, 2026-12-29) *Done 2026-12-30: 35 paintings, $3.95; judged by the user the same morning: T286.*

**Built in the night of 2026-12-29 (handoff log, "T283"); waiting on the user's judgement of `.claude/night-2026-12-29/pictures/look.html`.** Taken without an answer from the user: `PrinceThree` for d'Auvergne and `AbbeTwo` for the abbé, with `PrinceOne` and `AbbeOne` built and painted as the second choices. The 21 pictures were taken again and the first set painted, for review only. **Asked of the user:** which d'Auvergne and which abbé; whether the others may be painted; whether every painted chart gets its own figures back; whether the master's old painting is replaced; Mr Lisle's looks, for `cards.json` has him straw-haired and narrow and `mission-3-sketch.md` with light brown hair and a wide mouth; and Mr Sayle's looks, for which those of `mission-3-sketch.md` are proposed (30, tall and stooping, a smooth careful oval face, fair, a little stout, the best linen aboard, slow to laugh).

It carries out T281, whose rulings on each face stand, and opens the painting that T274 held back. The way of working is in `tools/scene/unreal/README.md` and `the-jersey-scenes.md` ("For the host: paint them"); last night's notes and scripts are in `.claude/night-2026-12-28/pictures/`. **The method is the approved one and no other:** the room rendered, the figure path traced in Unreal, laid in and developed, then finished by `paint.ts`. No free filter, and no hand in any picture.

**A. The faces (about an hour and a half)**
1. The quick sheet, no money: `sheet.py` with `CAST=PrinceOne,PrinceTwo,PrinceThree,AbbeOne,AbbeTwo,Renouf,Penhallow BUILD=1`, and Ashby, Count and Armand beside them. Mend the mixes till nobody is like anybody else, Ashby's nose above all.
2. Show the user the sheet, in one line with the file's path, and ask which d'Auvergne and which abbé. **Do not wait for the answer.** With none, go on with the one of each that best fits their words, build the next best as well, and say in the morning which was taken and why.
3. Each built for film: `born.py`, then `cine.py` (some 3 and 5 minutes each, 25 GB free, no tests beside it). Then the clothes, cut again for the new bodies: d'Auvergne (lap and standing), the abbé, Renouf, the master.
4. The photographs with one of them in it, taken again: the castle; the gangway, the group and the abbé alone; the supper, the table and the abbé alone; the council; the breakfast's pictures of Renouf and the master. Two to four minutes each. Put them side by side: each person is the same person in all of them, and the abbé is the smallest of the four passengers.

**B. The first paintings (about 25, some $2 to $4 with a few done again)**
1. A portrait of each: every d'Auvergne and abbé that was built, Renouf, the master, the count, the chevalier, Mademoiselle Corlay. Look at them before going on: the paint must not redden, smooth, tidy or change a face.
2. Then the scenes, each given its people's portraits beside its photograph so that face and hand stay the same: `castle-room`, `dauvergne-plain`, `dauvergne-chart`, `castle-window`, `gangway-lantern`, `gangway-corlay`, `supper-table`, `supper-count`, `deck-morning`, `deck-evening`, `council-table`, `council-master`, `council-renouf`, `breakfast-chart`.
3. The job is a file like `tools/scene/paintings.json`, with its own `out` (`raw/jersey/painted`) and new names for a second try, so that nothing is painted over. Its words are made from each card's `seen` and its people's looks in `cards.json`. Run `npx tsx tools/scene/paint.ts <job> <names>` from the **main checkout** only: the ledger is there. Three at first, then look, then the others.
4. **For review only.** None goes into `public/` or into the game, and the other forty or so are not painted, till the user has judged these.

**C. If there is time**
- Mr Lisle, from the looks in `cards.json`, for the pictures that have him in Mr Ashby's place (`gangway-lantern`, `supper-table`). Mr Sayle has no looks written: propose some to the user, and do not make him.
- The master's old painting (`mem-master`) once more with his new face.

**The money is enough.** All sixty-seven cards would cost about $7 at last week's prices (7½ cents a picture, about 13 for a wide one), and $20.37 is left.

**Done when** there is one page, `.claude/night-2026-12-29/pictures/look.html`, faces first, each painting beside its photograph, with what was spent, what was not made and what is weak; the scripts and `shots.json` are landed from a coord worktree; the raw pictures are in `tools/scene/raw/jersey`; and Unreal and Blender are closed.

### T281. The faces, judged for the first time (the user, 2026-12-29) *The recipes are ready; to be carried out by T283.*

- **D'Auvergne: neither.** "They resemble Ashby too much. I think the nose. Try to make him more of an aristocratic frenchman." So neither the first nor "Bouillon".
- **The count, the chevalier and Mademoiselle Corlay stand.**
- **Renouf takes the abbé's face:** "the abbe and Renouf are too similar - I would pick the abbe portraits to use for the pilot".
- **The abbé is made anew:** thin, small, sallow and dark as a Spaniard, young-looking, hawklike.
- **The master a little stouter and jollier,** his face red from a life at sea; no beard, and "not that fat".
- **Mr Ashby in the wide pictures: two versions of each,** one with him and one with the officer who has his place. That is two paintings more.
- "I'll review more photos later": the rest of `look.html` is not yet judged, and nothing is painted till it is.
- **Made ready on dev-1, 2026-12-29:** the recipes (`tools/scene/unreal/people.py`: `PrinceOne`, `PrinceTwo`, `PrinceThree`; `AbbeOne`, `AbbeTwo`; `Renouf` and `Penhallow` changed) and their looks in `tools/scene/cards.json`. None of them has been seen yet: they are guesses from the sheet of ready-made faces.

**On the host, in this order**
1. The quick sheet, some minutes and no money: `sheet.py` with `CAST=PrinceOne,PrinceTwo,PrinceThree,AbbeOne,AbbeTwo,Renouf,Penhallow BUILD=1`, with Ashby and Count beside them. Mend the mixes there till nobody is like anybody else, Ashby's nose above all.
2. The user chooses from that sheet, before anything slow is done. The chosen ones take the names `Dauvergne` and `Abbe`.
3. The four built for film (`born.py`, `cine.py`), their coats cut again where the body is another (d'Auvergne's lap and standing coats, the abbé, Renouf, the master), and every picture with one of them taken again: the castle, the gangway, the supper, the council, the breakfast. The abbé is the smallest of the four passengers now.
4. The wide pictures with Mr Ashby (`gangway-lantern`, `supper-table`) once more with his successor. He is Mr Lisle or Mr Sayle, by the captain's choice (`following.ts`). Neither is made, and Mr Sayle has no looks written.

**For the user:** the master's old painting among the memories (`mem-master`) shows a lean man. With the new face it should be painted again, about 5 cents. And when Mr Lisle is moved up, should the second version show him, and a third Mr Sayle?

### T276. The work moved back from the host to dev-1 (the user, 2026-12-29)

The user: "Write up a ticket to transfer the work back to the dev-1 vm and I'll restart there to continue the work."

The night of 28 December was worked on the host, with dev-1 shut down, so that Unreal could have the memory. The night's work is finished and nothing was left half done. Do the steps in order.

**How things stood at 9:00 on 29 December**
- `main` was at faca2c9, with this ticket the only thing to land after it. Staging was empty, no test was running and no helper was at work.
- The user's game folder, `.claude/worktrees/scenes-16`, was at 9e8b377, built and tried. The one landing since then holds picture tools only, so the game there is the newest.
- Unreal and Blender were closed.
- The user had not yet played the narrowed mission, judged the faces or been interviewed.

**What both machines see, and what they do not**
- `~/dev` and `~/.claude` are one folder on both. So the repository, every worktree, the saves, the raw pictures, `credentials/`, the session's transcript and the memory need no copying, and no `git pull`.
- `/tmp` is each machine's own. The scripts and figures worth keeping from the host's were copied to `.claude/night-2026-12-28/` in the main checkout (ignored by git): `pictures/scripts/`, `lead/tools/`, `lead/measures/`.
- Unreal, its project with the built faces (`~/.local/opt/unreal/projects/Portrait`) and the cut coats (`~/.local/opt/unreal/work`) are on the host alone, and are not in the backup. The recipes for them are in the repository (`tools/scene/unreal/`).

**1. The user, on the host**
- Close the Claude session there first. One session must not be open on both machines, and git must not be run in this repository from both at once.
- Start the machine: `~/dev/dev-vm-manager/boot-vm dev-1`.
- On dev-1, the same session again: `cd ~/dev/at-your-peril/.claude/worktrees/safe-way && claude --resume 5d8d8cf1-f98c-4b8d-a0a1-7b3de7bcdac0 "We are on dev-1 now. Do ticket T276."`, with the permission option they want. A new session started in that folder can do the ticket as well: everything it needs is named here.

**2. The session, first thing on dev-1** *Done 2026-12-29: the type check, a small check and a browser file passed there.*
- `hostname` says dev-1; `free -g` and `nproc`. It has 12 GB, against the host's 31, so the gate gives fewer workers: leave a waiting job to wait.
- `coord status` and `coord staging`; `git status` in safe-way is clean; `coord sync`.
- `./scripts/test.sh typecheck`, one small `check`, and one browser file: `./scripts/test.sh deck e2e-patrol`.
- Tell the user in a few lines whether all is well, and go on to step 3.

**3. The work, in this order**
1. **The interview.** Its first part was held 2026-12-29 (T277 to T281, `decisions.md`): questions 1, 3 to 6, 8 to 11, 13, 14, 16 and 17 of `docs/review/uat-2026-12-28.md` are answered. Left there: 2, 7, 12 and 15; and those below.
2. **The user plays mission 2.** How to start it and what to look for is in the same file. What they find goes before everything else.
3. **When they have played it and say so:** the channel's night takes the old landing's place in every new career (`the-night-joined.md`). Until then only a save made with `--channel-night` has it.
4. **When they have judged the faces:** painting, steps 5 to 7 of "For the host: paint them" in `the-jersey-scenes.md`. `paint.ts` costs money ($9.63 of the $20 was spent) and runs only from the main checkout. It does not need Unreal. Taking a photograph again does: the second d'Auvergne needs his castle pictures taken again and a standing coat cut, and that means the host once more, with dev-1 shut down.
5. **Small things left at sea:** done 2026-12-29, with the lines from the user's own logs of 25 to 28 December that were not understood (`handoff.md`).
6. **At the next paid re-record of Jev:** the verb for her heading (`docs/review/rerecord-queue.md`). About 47 cents went on Jev in the night of the 28th.

**Questions for the interview that are not in the play sheet**
- For five minutes a plain "yes" steers the course that the pilot has just given (built; keep it?).
- Going out with both boats still fetching costs nothing at the bar, though no light is left there. Should it be harder?
- The boats want a metre of water, where 0.6 would float them. Right?
- When she lies on the sand all night and the four were not landed, the hundred and twenty are destroyed (built). Right?
- A "yes" typed in the second that a danger displaces a question goes to the danger. Should he ask again?
- In the older career, may Sir Edmund's letter still name the grounding?
- Should the noise at Erquy fade more slowly (recommended: yes)? Should the week say that the road is clear (yes)? Should nights of too much surf be told in a few lines (yes)? Should the wind on the land be told for both days of a choice (leave it out)?
- Are two days to each choice right, and may the choices that change nothing be cut?
- May the master heave to near a bank with only a staysail set, by the helm?
- Does the hour of the council still matter? Should Mr Ashby, left free, have an ending of his own?
- Raking fire: may he ask a second time on a course that is held?
- "Proceed 1 mile" when hove to, and "steer south for ten minutes": what should each do?
- Older ones: `docs/review/overnight-2026-12-27.md`, questions 1 to 3, 19, 21, 22, 26 to 28 and 38; `docs/review/inn-players.md`; "Start here" in `docs/review/overnight-2026-12-25.md`.

**Left alone**
- About forty old worktrees. Most hold nothing that is not on `main`. These branches have commits that git does not find there, some of them only because the work was landed in another form: agent-a20e86664ec6c104e, agent-a2a36a4b87acd3db5, agent-a9fc1198aa799787c, agent-aced817bfb9bd394e, agent-acf8717419e81d5aa, ashby-career, ashby-talk, batteries, ships-by-parts, time-shares, true-windage, unsure-master. Look at each before it is ended, and ask the user about any that holds work of its own.
- `~/dev/at-your-peril-scenes`, until the user says that it may go (T215, step 4). A game of the user's has been running from it on the host, on port 5180.

**Done when** the checks of step 2 have passed on dev-1 and the user has been told. This ticket then stays only as the list of what is left, and is deleted when the interview has been held.

### T256. The royalists as the measure of the landing night (scenes-16) (the user, 2026-12-28) *Go-ahead 2026-12-28; R1 to R3, R6 and R7 built, by the user's rule of the same day; R4 (Erquy) being built. R5, the career, waits for the user's play.*

The user: the number of royalists brought off "is itself a kind of score and also, the more royalists you have the easier the fort-raid missions should be ... less likely to result in marines or sailors injured and killed". `the-royalists.md`, R1 to R7; it takes the place of RB7. Found first: as built, a quick passage in wins no time for the boats.

### T255. The land about the pilot's bay (scenes-16) (the user, 2026-12-28) *Built 2026-12-28; waiting on the user's play.*

Hills, valleys and woods on the abandoned coast, thickest at the cove where the light is shown; no house, smoke or field. A mark's name is written over it only once the captain has found it.
`the-pilots-channel.md`, "The land". **To ask the user:** are the names rightly kept back till a mark is found, or too hard; and are such woods wanted on mission 2's other shores?

### T254. Weighing head to wind: turned first by the sweeps (the user, 2026-12-28) *Built 2026-12-27; waiting on the user's play.*

The user: "I'm ok with sweeps to turn her - that's something the master can notice and suggest when the captain calls to weigh anchor while headed by the wind." In every level: ordered to weigh head to wind, with no room to leeward, in a ship that has sweeps, the master offers to turn her head first.
`anchoring.md`, "Weighing head to wind", has the rule, the ESTIMATES, the measures and what is not done. For the user: whether he should warn, with nothing to offer, in more wind or sea than the sweeps serve in.

### T253. Aground: which side, and sail to press her off (scenes-16) (the user's UAT, 2026-12-28) *Built 2026-12-28; waiting on the user's play.*

The user: "we should have some info if we are touching ... on the larboard or starboard side"; "putting up more sails would pull her off the ground - or help do that"; and that "grounded" and "no water under the keel" be told apart. `the-pilots-channel.md`, "Aground". Also the pilot's call as she comes on to his line.

### T252. The men on the beach (scenes-16) (the user, 2026-12-28) *RB1 to RB6 built 2026-12-28; waiting on the user's play. RB7, the four fetched from the open shore on another night, waits for that play.*

Why the ship and not the cutter: sixty royalist soldiers to be brought off the same night. RB1 to RB7 in `the-pilots-channel.md`, "Why the ship goes in".

### T251. A speed ordered under the sweeps (scenes-16) (the user's UAT, 2026-12-28) *Built 2026-12-28; waiting on the user's play.*

The user: "the sweeps, speed and sail info on the left panel is somewhat chaotic. Once bare poles are ordered and sweeps called for, asking for speed should be about the speed possible from sweeps". Two knots so ordered had set the storm staysails. `setPace`, `paceWords`, `underSweeps` (`src/orders/sweeps.ts`).

**Built as T254:** the master notices when the anchor is ordered up while she lies head to wind, and offers to turn her with the sweeps first (the user: "something the master can notice and suggest when the captain calls to weigh anchor while headed by the wind").

### T250. Names above what they name (scenes-16) (the user's UAT, 2026-12-28) *Built 2026-12-28; waiting on the user's play.*

The user: "the white rock is not visible and the mill really isn't either b/c the labels largely cover them up - probably we need labels that sit higher in the air and point down with thin lines". For every name on the deck view: `flagLabels` (`src/core/labels.ts`).

### T249. The water under her keel, in feet (scenes-16) (the user's UAT, 2026-12-27) *Built 2026-12-27; waiting on the user's play.*

The user: "the draught of the ship is feet but the depth of the water is in fathoms ... it would be helpful when calling depths, to offer when it's getting tight ("only 6 feet of water under the keel ...") even if this breaks period a little bit b/c any modestly competent captain would know all this". In every level.

### T248. The pilot's channel begun at the chart (scenes-16) (the user's idea, 2026-12-27) *Built 2026-12-27; waiting on the user's play.*

She begins to the north and east and comes down full and by to the south-west. Before she sails, the clock stopped: the orders on the page, and the entry, the line in and the pool worked out on the chart, with a new tool that holds the angle between two marks. The pilot and the master keep her to the west side.
`the-pilots-channel.md`, "Begun at the chart".

### T247. Orders as aims: an officer sees a thing done (the user's UAT, 2026-12-27) *A1 to A7 built 2026-12-27; the user's play, and five rulings on A7, wait.*

The user: "It makes me feel like the command system is brittle and algorithmic rather than agentic and goal oriented? Can you assess the overall approach". The assessment, the plan and what was built: `orders-as-aims.md`. An order about a boat or an anchor is kept till it is done, and the officer tries again by louder means unless the order is a quiet one. Left: a short list under A5, one question for the user (guns not run out).

**A7, Jev as judge:** built, off by default (`--officers-by-jev`). `docs/review/officers-judged.md` has the figures and five disagreements for the user to rule on: asked again what he has just refused; another officer speaking just after a no; a lantern under a quiet order; which of two is heard; a boat getting no nearer by night. Found and not mended: the master says a boat miles off is "standing by under our lee".

### T246. The captain's last word to a boat (scenes-16) (the user's UAT, 2026-12-27) *Built; the user's play waits.*

Told to follow us on her way back, and then recalled three times, the cutter kept a cable and a half astern for half an hour: "She's on her way back to us already, sir". The recall looked at her errand (coming back) and not at what she had been told since. Also: a boat hove to by our signal obeyed the recall
and never made sail; by night beyond half a mile she could read no flags, and nobody said so. Now the last order to a boat stands and takes down the older signal; by night the recall is a lantern shown toward her; told to follow on her way back, she comes alongside when the ship heaves to; she is not called
overdue in plain sight; and "hail the cutter to come aboard" is understood. `test/orders/last-word.test.ts`.

### T245. The bar taken for the pool; the anchor's words; two officers at once (scenes-16) (the user's UAT, 2026-12-27) *Built; the user's play waits.*

1. The shore's marks "are confusing and break the game for this level"; "I was supposed to put the spire and the mill at 64 degrees but that seems impossible". `the-pilots-channel.md`, "The bar taken for the pool".
2. "She's driving, sir: the best bower has come home": the user took it to mean that the anchor was up. Said plainly now, the sea words told on asking (`what does come home mean?`), and true when he is asked: he had answered "She holds, sir" eleven seconds after reporting it, for the report came at ten metres and
   the answer went by twenty. Its holding again no longer stops `next`.
3. Weighing to be ready for the cutter, he was asked to heave to, and, hove to, why no course was given. Under bare poles with little way on she is not asked to heave to for a boat; hove to, or with a boat in sight coming off, she is not asked for a course (`lyingToForHer`, `castChecks`, `officers.ts`).
   But the weighing was a real danger, and nobody had said so: with the anchor up, the west wind set her a hundred metres toward the east bank in eight minutes. The pilot says it now as the anchor is ordered up with a boat away (`weighedEarly`, `channel.ts`).
4. "I asked about our anchor and was told we are not at anchor", while it was being hove up. The master says how the work stands and how long it will take, and the slate shows it (`comingUp`, `anchors.ts`); "where is the anchor?" and "is the anchor up yet?" are understood.
5. Found here: the weighing could not be belayed. `belay weighing` stops the capstan while the anchor is on the bottom (`src/orders/belay.ts`).
6. "The ship is on the way out and the master just called that we are at the entry and suggests we make our way back in": he gave the line in whichever way she was going. Standing out, he says that the channel is astern of her (`standingOut`, `waypoints.ts`).

### T244. Waypoints on the chart, and the master's word at them; the pace into the channel (scenes-16) (the user's UAT, 2026-12-26) *Built; the user's play waits.*

The user: "I think waypoints might be an additional feature to add to the chart, and the master can notice when we pass a named waypoint", with a click at any crossing of two lines, and removed only by itself; and "I think the master should suggest reducing speed once we
head down into the channel - 3 knots maybe?" Waypoints: `the-chart-instruments.md`, "Waypoints". The pace: `the-pilots-channel.md`, "How fast to take her in".

### T243. The chart's instruments, and one for working to windward (scenes-16) (the user's UAT, 2026-12-26) *Built, I1 to I4; both questions answered yes.*

The user: "It would be useful with that protractor tool (or a similar one) to be able to calculate the best course made full and by to the wind, so help calculate tacking points. Consider a design system UX for this." Plan: `the-chart-instruments.md`, with eight rules that every
tool on the chart keeps. The user said yes to both questions: the master calls the point to go about, and the terminal answers "how do we beat up to the entry?" (T244).

### T242. All on the page: the game played from the deck, with no terminal (the user's UAT, 2026-12-26) *P1, P2 and the first part of P3 built 2026-12-27; the rest of P3, P4 and P5 built 2026-12-28; P7's first half, mission 2 played on the pages alone by a browser test, the same day; P6, all six prototypes checked from the page, the same day; P7's newcomer's play, and the joining of the mini-games, to come.*

The user: "the orders are still coming in via terminal and not visible in the game anywhere (the orders tab doesn't show anything). I'll work from the terminal but when we starting integrating the components, the game will need to be fully playable in
the deck view." Plan, with what is wrong now and the steps P1 to P7: `all-on-the-page.md`. **P1 to P4 come before the first mini-game is joined** to mission 2: the written orders as a paper, in the Orders tab and on the slate; a sheet for long readings; the menu and the career's
questions on the page; one address that follows the game. P5 is what T213 left (the letter and the inn; built). **P6 is a rule for every mini-game: it is not joined until it can be played from the page alone.** P7 is mission 2 played through in the browser.

### T241. The pilot's channel: the ship herself taken into the cove (scenes-16) (the user, 2026-12-26)

Plan and steps PC1 to PC9: `the-pilots-channel.md`. A level by name, `npm start pilots-channel`; the career untouched. The user, after
the talk over it: yes to the plan with four stages (the entry by two bearings and the sextant, the marks in line through the glass, the sextant for the anchorage, a light ahead and
a light astern to go out), the sextant lent by Captain d'Auvergne. The user is asked to play after PC5 and again after PC8. PC1 to PC8 built 2026-12-26. From the user's first play, the same day: the entry laid off by the captain, the rule's two ends, the protractor, the fixes kept from the right button, and two faults mended (the plan, "The entry laid off").

### T223. Orders given while she rides to an anchor (a subagent of the scenes-16 session) (the user's UAT and interview, 2026-12-25) *Built 2026-12-25.*

In the landing (seed 44253, the night of the 28th) the user let go the main anchor, then ordered "1 knot", "heave to", "full and by"
and "1 knot" again. The first was questioned and the rest obeyed, setting sail against the anchor. Asked what the master should do, the
user: **"Explain and offer to weigh (or buoy). But I was trying to use sail to veer out more cable to bite the cable/anchor and to orient
the ship to reduce jerk when the cable does bite, so a slow speed might be allowed and the master might offer to organize this for me
(teaching the player the command to tell the master what to do)"**. An earlier complaint, that "course w" was refused, was withdrawn: the
dial, which is bow-up, was misread, and is not to be changed.

Built: (1) one answer to any order that would sail her, however often given; (2) "lay her back on her cable", and what eases a cable
that jerks; (3) why the anchor has not bitten, and how long it may be; (4) "go above", "the main anchor", a bare "4 knots", "make fast
the bower cable"; (5) the journal's start record keeps the career's night, for the replay. Details in the handoff log. Left: Jev's
teaching, queued in `docs/review/rerecord-queue.md`.

### T112. One build and one start for both pages, the deck first (at-your-peril-75) (the user, 2026-12-19)

The user: "we're committed to deck-view as the game mode until we prove it's not as fun as a elevated 3d
perspective ... we should just have a single build to rebuild everything, and a single run command that runs god
mode and deck mode." One game with `--viz` already serves both (the god view at `:5174`, the deck at `:5174/deck/`,
lines from either page into the same queue); what is missing is below. The user chose all four:
1. **`npm run build`** builds both pages (`viz:build` and `deck:build`).
2. **`npm start` rebuilds a stale page itself** before serving it, by `pageNote`'s test in `src/cli/page-age.ts` (a
   page older than its source, or not built), in place of the note asking for a build. Say in one line which page is
   being built; a build that fails says so and the game goes on with the old page.
3. **Both pages on by default;** `--no-viz` for the terminal alone. `--viz [port]` still takes a port. Tests and
   `play.ts` do not start `main.ts`; check nothing else does (scripts, the golden check, the journal replay).
4. **The deck first:** "Play: http://localhost:5174/deck/" then "God view (the truth): http://localhost:5174", and
   the `viz` command at the prompt the same.

Help (`help` topics that name `--viz` or the builds), `docs/player/` (how to start), `docs/design/dev-visualizer.md`,
the main README and CLAUDE.md's Commands and "Setting up a new machine" lines say so. No new order words.

**Declined for now (the user, 2026-12-19):** an elevated third-person camera on the deck page, toggled by a key
and drawn only from the captain's frame. "Not yet": the deck view stays the one view until the UAT shows it is not
working. Most games of the kind play in third person; the user knows the game goes against that grain on purpose.

### T113. Belaying the boat (at-your-peril-ce) (the user's UAT, 2026-12-19: "This conversation is broken.")

What the user typed, on main:

```
captain> ready the cutter to go in the water
Mr Ashby (1st Lieut.): Hoist out the cutter, aye aye, sir. She'll be in the water and manned in three minutes. We've two and a half knots of way on, sir: she may be stove against the side as she takes the water.
captain> belay that
Mr Penhallow (Master): Belay which, sir: carrying sail, or the course? (name one; "the last"; or "all")
captain> belay readying the cutter
Officer of the watch: Beg pardon, sir: belay, or clear away the boat?
```

Four faults, all to mend:

1. **A boat being hoisted out cannot be belayed.** `src/orders/belay.ts` leaves it out on purpose ("a boat being
   hoisted, which has no way to stop half way"). Add it as a belayable, `boat`, labelled "hoisting out the cutter"
   (the boat's own name). The coordinator's defaults, by the stage in hand (`crew/boats.ts`): in "clear away" she is
   left cleared away; in "hook on" or "sway up" she goes back into her chocks, cleared away; in "sway out" or "lower"
   she is swayed in again by the hoist-in's stages from where she is; once afloat it is no longer a hoisting, and
   "belay" naming her gets the first lieutenant's "She's in the water, sir: shall I hoist her in?" The first
   lieutenant answers, not the master. A queued hoist-out (`hoistOutNext`) is simply struck off.
2. **"Belay that" right after an order means that order.** Here it was asked about two older orders and not the one
   just given. "That", "the last" and a bare "belay" with several in hand: when the last order given is a thing in
   hand and was given within a short while (say the last order the captain gave, whatever its age, as long as no
   other order came after it), it is the one belayed, and the officer says which. The question "Belay which?" is
   for a bare belay where the last order is not among the things in hand. The officer who asks names the boat among
   the things when it is one.
3. **"Belay readying the cutter" was not read as a belay.** `readBelay` (`src/cli/belay.ts`) found no thing named, so
   the line fell to the parser, which asked "belay, or clear away the boat?". The boat's words go into `WORDS`
   (boat, cutter, launch, jolly, the boats' own names, hoisting, hoist, out, readying, ready, lowering, swaying).
   And a line that begins with "belay" and names nothing belay.ts knows should not reach the parser as a
   clarify between belay and something else: the officer says what he can belay ("Belay which, sir: ...") instead.
4. **"Ready the cutter" means clear her away** (T37), not hoist her out: made ready aboard, the gripes off and the
   tackles up, for hoisting out later. "Ready the cutter to go in the water" is the user's own line and is to read
   as clear away. "Make ready", "prepare" and "get ready" likewise. Lexicon first; the Jev and model lines go into
   `docs/review/rerecord-queue.md` for the next paid re-record (no paid run now).

5. **"Ready the cutter" in full (the user's UAT, 2026-12-19: "Is the idea of getting the cutter ready not a real
   command any more (not launching it, but getting the crew ready and armed, having the officer assigned, and the
   cutter ready to put in)?").** It never was under those words: "ready the cutter" had no fixture line, and Jev read
   it as hoisting out (p 0.91). "Clear away the cutter" (T37) readies the boat alone. So readying a boat is: cleared
   away as T37, and her crew mustered at the side, armed (cutlasses and pistols, a musket for every other man), with
   her officer named in the first lieutenant's answer ("The cutter's cleared away, sir, her crew mustered and armed,
   Mr Lisle to command."). The coordinator's defaults: the boat's crew come off their stations as a party
   (`src/orders/parties.ts`) and the answer says which guns or work lose them; a boat readied is hoisted out from the
   hook on, and the "man the boat" stage takes a quarter of its time (the men are at the side and armed); the officer
   named is the one `boatToSend` would send, and he goes with her when she is sent; "secure the cutter" stands the
   party down and they return to their stations. **The user, 2026-12-19: "Ready the cutter and clear away the cutter seem
   like synonyms to me"; asked which both should do, "the full readying".** So "clear away", "ready", "make ready",
   "prepare", "get ready" and "have ... ready" all do the full readying; the boat alone is no longer an order of its
   own. T37's clearing away, its timings and the boat exercise's smart way stay as the boat's part of it. Lexicon, help (`help boats`) and
   `docs/player/` now; the Jev and model lines into the re-record queue.

Tests: the user's four lines as a REPL test, and each stage of the hoist-out belayed. Help: the `belay` topic and
`docs/player/` say the boat can be belayed and what "belay that" means. When it reaches main, tell the coordinator.

### T114. The merchants come to French colours too soon (at-your-peril-21) (the user's UAT, 2026-12-19)

The user: "Immediately after running up French colours their course change is detected [and] the master is gleeful
about ducklings: this happens too quickly after running up colours."

The cause: `joinsUs` (`src/orders/convoy.ts`, MM3) reads our true colours, `colours(ours(w))`, not what the merchant
has seen of them. So she bears up in the step the flag goes up, at any range within COME_TO, and the master's
`MerchantsComeToUs` ("like ducklings to the old duck") is said in the same step. Line 878, a closer going back to
the brig when our French colours come down, reads the truth the same way.

To mend, the coordinator's defaults:

1. **She must see them.** Each merchant decides by her own book's sight of our colours
   (`knownOf(v, us.id)?.made?.colours`, read within COLOURS_READ as line 824 already does for British colours),
   for coming to us and for going back to the brig.
2. **Her master takes time to decide.** From her first sight of French colours to her bearing up, a few minutes
   drawn by the world's Rng for each master (the coordinator's default: 3 to 8 minutes; he takes up his glass, looks
   at the brig, calls the hands). Sail is made then, not before.
3. **Our master remarks only once he can see her alter course.** `MerchantsComeToUs` waits until her head has
   come round enough to be seen from our deck (by our own sight of her, `known.ts`; a change of a point or two, as
   the watch on vessels judges a change of course), so a minute or more after she bears up. The officer of the
   watch's `MerchantCloses` likewise.
4. The first command's demo to par and the strategy tests will move; widen only what the delay moves, and say in
   the landing what moved. Golden changes for `first-command` are expected.

Help: none (no new words). When it reaches main, tell the coordinator.

**From 21's work (2026-12-19), the coordinator's decisions:**
- The demo scripts hoist our colours once the merchant is on our beam, so that she gives the alarm and strikes under
  our guns; the struck-under-French-colours question keeps its own unit test.
- The same fault in the escorts is mended under this ticket: `convoy.ts` (about line 826) read our true British
  colours for every French vessel within COLOURS_READ (the *Vigilante* made them out in the step they were hoisted,
  at 3.3 km). Each vessel decides by her own book's sight of them, as the merchants now do.

### T115. The clock left stopped after orders (at-your-peril-4b) (the user's UAT, 2026-12-19)

The user: "The ship stayed in pause mode repeatedly despite my recent orders. Figure out why it was pausing so much
(or never started the game clock maybe, despite my giving orders)."

From the user's journal (`journal/2026-12-19T19-46-36-first-command.jsonl`, seed 21311), the clock stopped for
four reasons:

1. **An order on deck never starts the clock.** The game opens stopped and waits for the first order
   (session.ts, `clock.paused = true`). A helm or sail order resumes it ("an order answers the call for orders"),
   but an order on deck (colours, quarters, the boats, the guns, the remedies) returns at
   `if (!others) return deckSaid;` without `resume`. The user's first two orders, French colours and quarters,
   left it stopped; only the third, a course, started it.
2. **It stopped again half a second later,** for the merchants closing (`MerchantCloses`, sig 1, and the master's
   ducklings line). That is T114's fault; with T114 they come minutes later.
3. **A question left unanswered keeps it stopped.** "Belay that" paused the game to ask "Belay which?". The next
   line, "belay readying the cutter", was neither an answer nor an order carried out (the parser asked a question
   of its own), and "go below" is a game command: the clock stood at 19 s of game time for two and a half minutes
   of the user's, until "x1" started it.
4. **Nothing showed it was stopped.** The prompt is "captain>" running or stopped; ⚑ comes only with an event.

The coordinator's defaults:

1. Every order the captain gives starts the clock, an order on deck as much as a helm or sail order, and any order
   of a sequence.
2. A question the game stopped for (belay which, an officer's question, a parser's "Beg pardon"): when the next
   line is not an answer, the question is dropped as now and the clock goes on, unless that line stops it itself
   (pause) or asks a new question.
3. The prompt says when the clock is stopped: `captain (stopped)>`, and `captain>` while it runs. The help's time
   topic and `docs/player/time.md` say so.
4. A REPL test of the user's own opening lines: colours, quarters quietly and a course, then a belay question
   left unanswered, the clock running after each.

**The user's answer (2026-12-19, asked whether the opening rate of ×1 should change):** "It's fine for the game to
start paused. But the first command claims that the clock will start and it didn't or if it didn't it was repaused
repeatedly by interruptions. It just seems wrong the way the game is working. The game should start and not pause
over and over with repeated 'what about this?' unless in aggressive autopause. I've already noticed that I turn off
autopause entirely in combat because it seems overly aggressive (which is what we have the other autopause setting
for)."

So the rate stays ×1, and to the four above:

5. **Normal auto-pause stops far less.** Normal stops only where the captain must decide now or lose something: an
   enemy opening fire on us, danger of collision or grounding, a mast or spar lost, a ship striking or a new sail
   sighted, the captain struck down, and an officer's question that cannot wait (one with a deadline, such as
   whether to fire under false colours). Everything else is told and the game runs on: merchants closing, the
   escorts' signals, reports, officers' offers and remarks. An officer's question that does not stop the clock
   stays open, marked ⚑ in the prompt, until answered or overtaken. Aggressive keeps every stop it has now.
   The coordinator's default for which events stop; list them in the landing for the user.
6. **Measured.** Count the stops in the first command's demo to par and in a sham fight, under normal, before and
   after, and say the figures in the landing.

75's T112 changes `src/cli/main.ts` too (one-start worktree): git merges the two, but say to 75 what you change
there. When it reaches main, tell the coordinator.

### T116. Crossing the deck lowers the glass (at-your-peril-21; was 48) (the user's UAT, 2026-12-19)

The user: "moving to a new ship position while the telescope is on, should disable the telescope view and then move
to the new position."

Now: crossing the deck with the glass up (Alt+W/A/S/D, the number pad, Page Up and Down; `tools/deck/src/main.ts`,
the station keys) keeps the glass up and levels it again on the horizon from the new height of eye (`relevel`,
landed in 06fcf4d). To change: the glass is lowered first, as its own key lowers it (`lowerGlass`, so the eye looks
where it did), and then he goes to the new station; the glass stays down until raised again. `relevel` then has no
use: remove it. A glass study under way (`glassHold`) ends with the lowering, as it does now when the glass comes
down. The browser test (`./scripts/test.sh deck`) for crossing the deck with the glass up says so; `the-captains-view.md`
and the player guide's page on the deck, wherever they say the glass stays up, say it comes down. When it reaches
main, tell the coordinator.

### T117. No study through our own ship (at-your-peril-21, after T116; was 48) (the user's UAT, 2026-12-19)

The user: "I was able to get a fix on the Marie-Jeanne while viewing through her from behind the bowsprit. Maybe
this type of detail is for the future (I think it probably is) but it's a clear bug to fix eventually. If it's easy
to do this geometry now then feel free to farm it out as a ticket; otherwise roadmap item."

It is easy now, and in the page alone: `stepHold` (`tools/deck/src/main.ts`) takes the vessel nearest the middle of
the raised glass (`centred`, study.ts) and holds it 2 s for a study, with no test of what lies between. The page has
our own ship drawn, and `hitAt` already casts a ray against her (`own.root`).

To change, the coordinator's defaults:

1. Before a vessel counts as in the middle, cast rays from the eye to a few points on her (her hull at the
   waterline and amidships, and halfway up her masts). If every ray strikes our own ship nearer than she is, she
   is hidden and is not studied: the hold does not start, or stops as if she had left the middle.
2. What blocks: the hull and bulwarks, the masts, yards, bowsprit and jib-boom. What does not: the sails (amended
   by the user's T119: with the glass up they are see-through), the rigging lines, the flags (already left out with
   the glass up), the people (they step aside, crew.ts).
3. A hidden vessel gets one line under the glass, once per hold, naming the part that blocks her ("(The foremast
   is in the way.)", "the bowsprit", "the bulwark"), so the captain knows to move along the deck.
4. The page alone: the game's own sight (known.ts, what the officers and lookouts see) is untouched. A browser
   test with a vessel dead ahead seen from the quarterdeck behind the foresails, and seen again from the
   forecastle.

When it reaches main, tell the coordinator.

### T118. The glass's plot of her and us (at-your-peril-75, after T112) (the user, 2026-12-19, UAT and interview)

The user: "when viewing a ship through the glass for 2 or 5 seconds, I think it's reasonable to give a quick little
diagram of the relationship between that ship and the captain's ship. Similar to how we have the indication of wind
and direction of sail next to the compass now (what's in the captain's brain b/c he's an expert). I think when the
glass is up, you get a sense of the direction the other ship is traveling and the relative direction your ship is
traveling: like a mini part of the chart view so you can see visualize interception points and other details."

The user's answers (AskUserQuestion, 2026-12-19):
- **What it shows:** both ships with course arrows scaled by speed; the point where they come nearest on present
  courses, with its range and time ("nearest 4 cables in 12 min"); and a dashed line on the course we would steer to
  meet her at our present speed, with the time ("meet her steering N by E in 25 min"), or none if we cannot.
- **Which way up:** our bow up, as the wind dial (`tools/deck/src/wind.ts`): her bearing reads as seen from the deck.
- **How long:** it comes with the study at 2 s and fades with the study's lines (`studyAlpha`, 30 s of real time);
  a later study of her redraws it.

Rules, the coordinator's:
1. **The captain's knowledge only.** Her course and speed are the study's (`StudySeen`, as the glass made them
   out), her bearing and range as the frame has them; ours from the ship's book. Never the truth. A study with her
   "lying still" draws her as a dot.
2. Worked out by the pure helpers in `src/core/relative.ts` (`closestApproach`, `interceptTime`, which the page may
   import as it imports other `src/core` helpers), in a pure module of the page (`tools/deck/src/plot.ts` or the
   like), unit tested as `wind.ts` is.
3. Drawn small, beside the wind dial or under her study lines, in the page's style: our outline in the middle bow
   up, her mark at her bearing at a scale that keeps both her and the closest point inside, the range ring labelled.
   The harm study at 5 s changes nothing in it.
4. A browser picture in the deck test with a ship studied. The player guide's page on the deck and
   `the-captains-view.md` ("Studying a ship through the glass") say so. No new order words.

When it reaches main, tell the coordinator.

### T119. Seeing past our own sails (at-your-peril-ce; was 48, then 21) (the user, 2026-12-19, UAT and interview)

The user: "we can see very little of the sea when under full sail. is that accurate for the captain of a ship like
this? I would imagine in a real ship, the captain can easily move his head and body so he can see more of the sea
than on the ship as currently designed? ... maybe in telescope mode the sails become partially see-through?
Consider what seems like good UX for this problem."

The period: a captain stood at the weather rail or on a gun slide, not well inboard; he leaned out to look under the
foot of the course, went a few ratlines up the weather shrouds, and in action fought with the courses clewed up
("fighting sail"), partly to see. The page puts him 1.8 m inboard (`INBOARD`, stations.ts) at one of four fixed
places, with no way to shift his head, so our own sails hide far more than they would.

The user chose three (AskUserQuestion, 2026-12-19):

1. **With the glass up, our sails are see-through and never block a study.** Our sails inside the glass's round
   field are drawn about 35% opaque. T117 changes with it: only the hull, bulwarks, masts, yards, bowsprit and
   jib-boom block a study; sails do not.
2. **Sails fade where the eye rests.** Without the glass, when the gaze rests about a second on sea hidden by our
   sails, those sails fade to about 40% opaque where they cross the line of sight, as the crew already step out of
   it (`dwellStep`, `crew.ts`); looking away brings them back over half a second or so. The sails' sound and
   motion are unchanged; only the drawing.
3. **A fifth place: the weather shrouds.** A few ratlines up the weather main shrouds (the mizzen in a ship with
   one), about 3 m above the deck, outboard of the rail: under the topsail's foot and over the course. "You go up
   into the weather shrouds." Its own key with the other four (stations.ts: a key chosen by the page's keymap, and
   in the Page Up and Page Down walk), on the weather side as the wind is; a tack or wear brings him down to the
   quarterdeck, the weather side. Not while below.

**For the roadmap, not now (the user):** leaning out over the rail, a key held to put the eye half a metre outboard
of the side, "a possible future UX enhancement for the roadmap, depending on further play testing." Kept in
`roadmap.md` under the captain's view.

Tests: the deck's browser test for each (a vessel hidden by our sails studied through the glass; the fade after a
rest; the view from the shrouds); unit tests for the station's place and the fade's timing. The player guide's page
on the deck, `help` on the deck's keys and `the-captains-view.md` say so. When it reaches main, tell the coordinator.

### T120. Disguise under false colours (at-your-peril-21, after T114) (the user, 2026-12-19, UAT and interview)

The user: "in first-command (or any mission involving deception) I think there might be a command that prevents
recognition as enemy for a bit longer: 'have the crew wave and caper at the enemies' or similar commands."

The game now: a merchant master within DOUBT_RANGE (half a mile) doubts our false colours at 2% a minute
(`seesThrough`, `src/orders/merchant-master.ts`), and within PLAIN_RANGE (a cable and a half) he always sees through
us. The period's commonest giveaway was a man-of-war's crowded deck: a sloop's hundred and twenty men where a
merchantman carries fifteen.

The user chose all four (AskUserQuestion, 2026-12-19), each slowing the doubt of those who see it while it lasts.
The figures are the coordinator's defaults (ESTIMATE), to be measured and said in the landing:

1. **Wave and cheer them** (the user's own): the people line the rail, wave their hats and cheer as a friend would.
   Seen within three cables. Doubt at half its rate for five minutes; kept up past that it looks odd and doubles
   it; not again within fifteen minutes. It brings the people on deck, and so ends "the people below".
2. **Send the people below:** all but a dozen hands below, so she looks thinly manned. Doubt at two fifths of its
   rate at any range where our people can be made out (the stage model's). The cost: the sail parties at a dozen
   men, so sail work takes about three times as long, and no gun is worked. "Up the people" or beating to quarters
   brings them up and ends it; "beat to quarters quietly" while they are below, the first lieutenant asks first.
   With the nerve model (T111), men below in a fight are not men gone below in fear.
3. **Hail her in French:** within hail, Mr Henry Lisle hails her (`PELICAN_PEOPLE`: "he speaks French like a
   Frenchman"). With him it suspends PLAIN_RANGE's certainty for ten minutes and halves the doubt. Another officer
   (in other missions, by his character) with poor French gives us away at once one time in three. With nobody, the
   first lieutenant: "None of us has the French for it, sir." With Mr Lisle away in a boat, likewise.
4. **Look like a slack ship:** the master keeps a merchant's rig and handling, no topgallants or studdingsails,
   sails trimmed carelessly. Doubt at seven tenths of its rate beyond a mile; about a tenth off her speed. "Make all
   sail" or carrying sail ends it, and the master says so.

The escorts: where they doubt us by any rule besides the private signal, the same factors apply; if their only test
is the private signal and our colours, say so in the landing and leave them, and the coordinator asks the user.

**Settled (2026-12-19):** the escorts have no doubt rate (a fixed range, SEEN_THROUGH, and the private signal); asked,
the user chose **merchants only**: the disguise does not touch the escorts. And 21's reading, agreed: the slack ship's
factor applies wherever a merchant's doubt runs (half a mile in to PLAIN_RANGE), not beyond a mile, as no doubt runs
there.

Words: one deck intent, `disguise` (wave | below | hail-french | slack, and its ending: "up the people", "belay
the disguise"), through the parser as every order: lexicon frames, fixture lines, a Jev verb and the model's kind,
the lines into the re-record queue (no paid run now). The first lieutenant answers each, the master the slack
ship. `help disguise` (or under colours), `docs/player/`, and `the-merchant-masters.md` or a short plan of its own.
A first-command test of each: the merchant's doubt slowed and the cost paid. When it reaches main, tell the
coordinator.

### T121. The wind dial: the zone she cannot sail, and the view drawn apart (at-your-peril-75, after T118) (the user's UAT, 2026-12-19)

The user: "showing on the little wind/heading diagram next to the compass: showing the points of sail that the ship
can't go in makes sense. Right now there's some kind of grey area in front of the ship running downwind, which seems
like the opposite indication: with the ship behind us, that grey triangle seems like it should be pointing backwards
towards where the wind is coming from?"

The grey wedge is not a zone of sailing: it is where the captain looks, as wide as the picture or the glass
(`viewWedge`, `tools/deck/src/wind.ts`; drawn in `drawWindDial`, `main.ts`). Looking ahead, it points ahead. It reads
as a no-go zone, and the dial has none.

To change, the coordinator's defaults:

1. **The zone she cannot sail,** drawn on the dial: a wedge centred on where the true wind comes from, each side as
   far off the wind as she will lie close-hauled under the sail now set, by the master's figure (`closestToWind`,
   `crew/helmsman.ts`; the master's knowledge, so the captain's: added to the captain's frame, `captain-frame.ts`,
   as degrees off the true wind). Shaded with a soft red or hatching, unmistakably the wind's side, and moving
   with the wind as the dial turns with her head. In a calm (no way to be had by the wind) it is not drawn.
2. **The view drawn apart:** not a filled wedge but the picture's two edges as thin lines from the centre to the
   rim, with a short arc between them at the rim, in the page's pale ink; with the glass up, its narrow field the
   same way. Nothing filled but the zone.
3. A unit test of the zone's angles (wind.ts is pure), and a browser picture of the dial running before the wind
   (zone astern, the view's lines ahead) and close-hauled (her head at the zone's edge). The player guide's page on
   the deck says what the dial shows.

T118's plot may sit beside the dial: keep the two apart in the drawing. When it reaches main, tell the coordinator.

### T122. Our boat in the water is seen and named (at-your-peril-ce, after T113) (the user's UAT, 2026-12-19)

The user: "when the cutter is dropped in the water (happened just now) I can't see it. Previous plays have shown me
the mast at least over the deck/railing. Is that because the first LT announced prematurely (bug) or because I can no
longer see it at all when lashed? In either case, it seems like the cutter should get a label like any other ship as
soon as it goes in the water."

Not a premature report: the captain's frame leaves out the boat lying on our boat rope
(`src/present/captain-frame.ts`, `sightOf`: `if (v === me || me.boatRope?.vessel === v.id) continue;`, since CV5).
So from the moment she is in the water alongside until she casts off she is not drawn at all, mast included; the
earlier plays showed her once she was away or towing.

To change, the coordinator's defaults:

1. Our boat in the water is in the frame from the moment she is afloat: on the boat rope alongside, towing astern,
   or away. Drawn at her size where she lies (alongside, under our side: her mast and the men in her showing over
   the rail as the eye and the heel allow).
2. She is labelled as any vessel is, "the cutter" (her own name for each boat), with her marker at the edge when out
   of the picture, and clickable to put her name in the order line.
3. Kept from clutter: alongside she is drawn without her wake; the god view is unchanged. The officers' words for
   her are unchanged.
4. A deck browser picture of the cutter on the boat rope with her label, and the captain-frame test of a boat
   alongside. When it reaches main, tell the coordinator.

**The user, 2026-12-19, on the above:** "I think it's fine if she isn't drawn but she should be labeled at minimum
(or both - depending on how hard it is). The idea is that it's not obvious which side she was put on, and that would
be immensely obvious to someone actually on the boat." So the label is what must be built: from the moment she is
afloat, "the cutter" marked where she lies, which side of us plain at a glance (the label on her side of the hull,
and its edge marker on that side when she is out of the picture). Drawing her alongside is wanted too if it comes
easily; if it does not, leave it and say so in the landing.

### T123. Edge markers that keep still (at-your-peril-ce, after T126; was 75) (the user's UAT, 2026-12-19)

The user: "With the labels for off-screen ships, I'm noticing that there's a rapid flashing/toggling of different
labels as they apparently swap position with each other for whatever reason. Try to find an algorithm for which sort
order to present off screen labels, so that new ones, or maybe ones that are at the edge of perception (strange
sail?) are not fighting for the top row or whatever is happening. If it's flashing at the bottom on a row of it's own
that's better, but ideally labels just more slowly appear and disappear - like very 5 seconds, and don't resort very
frequently either?"

Why it flashes (`tools/deck/src/main.ts`, `place` and `drawMarkers`; `edges.ts`, `placeMarkers`): every picture the
markers are sorted afresh by distance, so two ships at like ranges change places whenever their ranges cross; a ship
at the edge of sight goes from seen to "last seen" and back from one frame to the next, and since a ghost's key
(`ghost:id`) and order (1e9 + range) differ from the seen ship's, her marker leaves its place and goes to the end; and
nothing holds a marker for a moment, so a sail flickering in and out of sight blinks.

The algorithm, the coordinator's defaults, in a pure module of the page with unit tests:

1. **One marker per thing,** keyed by its id whether seen or a ghost; going from seen to "last seen" and back
   changes its words, never its place.
2. **Slow to come, slow to go.** A marker appears once its thing has been out of the picture for 1 s, and stays
   at least 5 s once shown; when its thing is gone from the frame altogether it stays 5 s more, its words as last
   known, then fades.
3. **Places that hold.** On each edge the markers stand in the order they came; a new one goes to the end of its
   edge (the bottom of the left and right stacks), so a new or doubtful sail never pushes the others about. The
   stack is put in order by bearing (nearest the picture first) at most once every 5 s, and only when it would
   change the order of markers more than 10° apart.
4. **Edges that hold.** A marker changes edge (left to right behind the eye, or to the top or bottom) only once
   its thing is 10° past the line, not at the line.
5. Unit tests: two ships whose ranges cross every second keep their places; a sail flickering in and out of sight
   at 2 Hz shows one steady marker; a ship crossing astern changes edge once. The deck browser test's edge marker
   checks still pass. The labels in the picture are not part of this.

When it reaches main, tell the coordinator.

### T124. The first lieutenant offers the boat already signalled (at-your-peril-ce, after T113) (the user's UAT, 2026-12-19)

The user: "check out this dialog sequence which is fourth-wall breaking in terms of asking me to do what I just
asked to do."

```
[08:43] Mr Ashby (1st Lieut.): Deux Frères is ours, sir. Mr Lisle has put five men aboard her, and our colours fly over hers. ...
> signal the cutter to take the marie-jeanne
Mr Ashby (1st Lieut.): Signal the cutter to take possession of Marie-Jeanne, aye aye, sir: her pendant over eight-nought, at the main.
> resume
[08:43] Mr Ashby (1st Lieut.): The Marie-Jeanne has struck, sir, and lies a cable off: shall I send the cutter, or will she keep till the Vigilante's dealt with?
```

The cause: `convoyChecks` (`src/orders/lieutenant.ts`) offers the boat for a struck vessel unless a boat is `bound`
for her, and `bound` counts a boat ordered away to her, being hoisted out, or with her as its prize, but not the
signal `possess` hoists to a boat lying by another prize (`boat-officer.ts`: `makeHoist(... { kind: "possess",
indicated: prize })`). So with the signal flying and not yet read, he offers the very boat the captain just sent.

To mend:
1. `bound` counts a possess hoist flying for her (not yet down), and the boat officer on his way to her after it.
2. Any other order or signal that sends a boat to a vessel likewise (look for others of the kind: the prize
   masters' signals, a boat in tow sent on, `hoistOutNext`): one rule, "a boat is bound for her", read by every
   offer of a boat.
3. If the offer is due while the signal is still unread for long (ten minutes), he says so instead of offering:
   "The cutter hasn't answered our signal for the Marie-Jeanne, sir: shall I fire a gun to call her attention?"
   only if such a gun exists in the signals already; else nothing.
4. A test of the user's lines at the same moment (a boat lying by one prize, signalled to another): no offer.

When it reaches main, tell the coordinator.

### T125. Fighting sail: the courses hauled up for action (at-your-peril-4b, after T115) (the user, 2026-12-19, UAT and research)

The user: "I believe that ships of the line fought with 'fighting tops' sails only - courses and maybe other sails
close to the deck we furled? Is that true for ships like the Pelican and the ships she is fighting? If so, it seems
like all the ships should set their sails for fighting, and lowering the other sails for more speed would come with a
risk of catching them on fire ... If furling is practice for all man of war, then when we approach gunnery range, the
first LT or the master should ask to furl the lower sails to protect from fire or other risks. Lowering them again will
be noticed but not argued, with 'lowering the courses for speed, but before firing again, I hope we'll able to furl
them' or something along those lines." And: "We'd also need vocabulary to call for this set of sails: 'set fighting
tops' or similar?"

The research, `docs/references/fighting-sail.md` (2026-12-19, sourced, each claim marked): from the mid-1700s every
man-of-war, ships of the line, frigates, sloops, privateers and Indiamen, British and French alike, normally fought
under topsails, jib and spanker, the courses hauled up in their gear (not furled: they could be let fall again in
minutes), the topgallants and staysails in. A brig-sloop kept her boom mainsail set (without it a brig "is no longer
manageable", James). The reasons in the period source (Mainwaring): fewer men at the sails, the sails kept from shot,
the view clear, and fire kept out of the canvas; James records courses set alight by gunfire (the *Rose* 1795, the
*Astrea*'s mainsail 1811, the *Temeraire*'s foresail at Trafalgar). The courses came up when the captain committed to
fight, often minutes before the first gun, not at the beat to quarters; they went down again to win the weather gauge,
to catch or escape, and in light airs. The captain ordered it, the master carried it out. Luggers, cutters and
gun-brigs: no source (ESTIMATE). The words: "haul up the courses", "clew up the foresail", "shorten sail to her
topsails"; the reverse "let fall the foresail", "haul aboard the tacks", "set the courses". "Fighting sail" is a
1600s term, and "make fighting sail" and "fighting canvas" are not period.

The game already has the plan: fighting sail (`judgement.ts`, T80; the `topsails` preset), which the French captains
fight under and below which the master will not take her in action. What is missing, the coordinator's defaults:

1. **The master offers it.** When she nears gun range of an armed enemy she means to fight (at quarters, an enemy
   within a mile and closing, our courses set), and she is not chasing one who runs or working for the weather gauge,
   and the wind is above light airs: "Shall I haul up the courses and take in the topgallants, sir?" (a brig: the fore
   course; her boom mainsail stays). Yes sets fighting sail for her rig. Asked once a fight; a no is not asked again.
   This is a question with a deadline under T115's normal auto-pause.
2. **Setting them again in action** (an order that sets a course while at quarters with an enemy within gunshot): the
   master obeys and says so, without argument: "Let fall the courses, aye aye, sir. I'll have them up again before we
   fire, if I may."
3. **The risk:** a course set while guns are fired near it, ours or the enemy's within musket shot, may take fire: a
   chance for each broadside fired while it is set (ESTIMATE, to be measured: about one fight in five fought under
   courses at close range sees a course alight). A course alight is a fire aboard in the rigging (`src/orders/fire.ts`
   leaves "the fire in the rigging" for later: this is it, kept small): the sail lost, cut away or burnt out in a few
   minutes, the hands at it taken from the sails; a spreading one may reach the deck as a fire there.
4. **All ships:** the French men-of-war already fight under it. Their coded captains take the same risk if they set
   courses in action. Luggers and chasse-marées keep their lugs (no source; their sails are their way).
5. **The words, through the parser:** the player's own "make fighting sail", "set fighting sail", "fighting tops",
   "battle sails" read as fighting sail, answered in the period's words ("Haul up the courses, aye aye, sir.", as
   T108's landsman words are answered in the sea's); "haul up the courses", "up courses", "clew up the courses",
   "shorten sail to her topsails", "take in the topgallants"; the reverse "let fall the courses", "set the courses",
   "haul aboard the tacks". Lexicon now; fixture lines, a Jev verb or the existing sail verb's values, and the model's
   kind into the re-record queue (no paid run now). `help sails` and `docs/player/sails.md`.
6. A first-command test: the master's offer as she closes the Vigilante; yes sets fighting sail; a course let fall in
   action answered as above; and the fire's chance measured over seeds and said in the landing.

When it reaches main, tell the coordinator.

### T126. Glass studies: asked again while held, and written to the journal (at-your-peril-ce) (the user's UAT, 2026-12-19)

The user: "I'm noticing that for some reason I can't get a heading/ speed reading on the furet via telescope but I can
for vigilante and saint-anne. You may be able to check current logs to figure out why. Or add telemetry to logs so we
can find this problem in the future." And: "I dropped the glass, repointed it in a new direction and then drew it back
to show the furet and still couldn't get a reading, but it was only maybe 15 seconds later. But now I'm trying with
some amount of game clock advanced and it's still happening."

What was found (an agent's replay of the user's game, seed 85595, 2026-12-19): **not reproduced.** Replayed at the
user's orders and game times, a study every 30 s of game time: the Furet was studied 87 times in 89 (twice the captain
was below), every study in the frame at once, 72 still there 40 s later; the Vigilante and the Sainte-Anne the same
or worse. The deck page the user played, run headless and aimed at her, sent "study furet" and showed "steering EbS,
½ kn". No other vessel competes for the glass's middle.

Two faults found, to mend:

1. **A study dropped is never asked again.** `keepStudy` (`src/orders/study.ts`) drops a study when she changes
   course by a point, speed by a knot, or her sails. Between about t=2100 and 2400 of the user's game the Furet
   manoeuvred hard (her heading 151, 110, 113, 156, 228, 265, and plain sail set), so a study then was dropped within
   5 to 20 game seconds, under a second of real time at ×5 to ×20. The page (`GlassHold`, `tools/deck/src/study.ts`)
   sends one study per hold and never again, so the reading flashes or never shows. Mend: while a vessel stays held,
   the page sends "study <id>" again whenever her frame entry has no `study`, at most once per `HOLD_S` (2 s). The
   one-point tolerance in `keepStudy` stays.
2. **No page study reaches the journal.** The journal is written by `submit()` (`src/cli/session.ts`); the deck's
   study lines come through `viz-server.ts` (`msg.type === "study"`), which calls `execute()` directly. Mend: journal
   each study line from the page, with its result (the course and speed shown, or the refusal's reason), and an
   event when `keepStudy` drops a study, with its reason (heading, speed, sails, masts, struck, age). `journal.ts`'s
   report lists them. Then the next time a reading does not come, the journal says why.

48's T117 changes `stepHold` in `tools/deck/src/main.ts` (rays before a vessel counts as held): agree the split with
48. A unit test of the re-send, and a journal test of the study lines. When it reaches main, tell the coordinator,
and say whether the user should look out for anything on their next play.

### T127. Mends from ce's agent UAT of the afternoon (at-your-peril-ce) (the coordinator, 2026-12-19, from `docs/review/agent-uat-2026-12-19-pm.md`)

The user away; these are faults in what was built today, not new design. The coordinator's decisions:

1. **The plot's meeting course at no speed** (T118): hove to at half a knot it says "meet her steering NE in 7 h".
   Under 1½ knots of our own way the dashed course and its words are left out, and the words say "(we have no way
   on to meet her)". The nearest points stay.
2. **The slack ship ended unseen** (T120): the master's own "all sail" for "close the Marie-Jeanne" ended it four
   minutes after it was ordered, and nobody said so. The slack ship is a ceiling on the master's own sail work, as
   fighting sail is a floor: under it he closes or keeps station without topgallants or studding sails. Only the
   captain's own order to set them (or carry sail, or make all sail) ends it, and the master says so then, as now.
3. **The disguise not in the status** (T120): `status` names the people below and the slack ship while they hold.
4. **Wave and cheer under our own colours** (T120): with our own colours flying, or none, the first lieutenant does
   not carry it out: "Wave and cheer them, sir? They can see our own colours." The people below and the slack ship
   are allowed under any colours (they do no harm), but the doubt they slow is only a merchant's under false colours.
5. **Reports said twice** ("will bear in two minutes" twice in a minute; "Larboard guns bear" twice in six minutes):
   find why each was raised again and keep one report until what it reports has changed.

Held for the user (ce's (c)): the master never on station on a merchant under 2½ knots, the known ladder limit (21's
audit, items 5 and 6). When it reaches main, tell the coordinator, and add each to the UAT guide's afternoon section.

### T128. The wear that went the tacking way: stalled under full and by, studding sails close-hauled, and a master who did not see it (at-your-peril-21) (the user's UAT, 2026-12-19 night)

The user ordered "wear ship" and the ship came round the tacking way. The order was understood: the master
answered with the wear and its "Up helm!" both times, and gave no tack order. What went wrong is in the journal
`journal/2026-12-19T19-54-51-first-command.jsonl` (seed 85595, real damage, the escorts together, `--nerve`). The
game was started on main at 9ee9eee7, with the wind steady from 200° at about 7.4 knots:
- 4985: "full and by", heading 301°, 3.9 kn.
- 4696, earlier: the fore braces were cut. 5001: the staysail sheets were cut (`fouled.stay`, those sails can't be
  trimmed). The boatswain's request for hands at 4996 was never answered.
- 4909, 4999 and 5089: studding sails set; at 5089 the plan is "all sail".
- 5040: 257°, 2.6 kn. 5100: 232°, 0.9 kn, which is 32° off the wind, inside the closest she can lie.
- 5101.5 and 5129: "wear ship"; the master puts the helm up each time and nothing more.
- 5160: 192°, -0.8 kn: sternway, her head through the wind. 5220: 138°, 0.4 kn, on the other tack.
- 5231: the master takes in the studding sails "now we've the wind on the quarter", which is backwards.

The journal's replay did not reproduce it, on today's main or at 9ee9eee7: both drift before 5100, still making
2.6 kn. So reproduce each fault in a controlled test (a fixture ship with the damage named, the right wind) before
mending it; proving each red first. Three parts, which may share a cause:

1. **A wear with no way on.** With little or no way, or sternway, the helm can't make her pay off; with sternway
   the helm works the other way, so "Up helm" turns her head toward the wind. The master must see this. He says so
   ("She has no way on her, sir: she won't pay off.") and casts her head the right way as a master would: the head
   yards braced aback and the helm reversed while she goes astern, the spanker brailed. The research is in
   `laying-aback.md` and `out-of-irons.md`; reuse what those built. If her head goes through the wind anyway, he
   says she has come round on the other tack and does not carry on wearing in silence. The same check for "tack".
2. **Stalled under "full and by".** Find why she came up from about 267° to 232° and lost her way: the cut staysail
   sheets, the cut fore braces, the studding sails, the helmsman, or the master's sail work. Whatever the cause,
   full and by should not leave her 32° off the wind; if the damage makes her gripe up and she can't be held, the
   master tells the captain.
3. **Studding sails close-hauled.** Find who set them under full and by (the master's "carry all the sail she will
   bear", or the "all sail" plan) and keep them off when the wind is forward of the beam. Mend the 5231 words: they
   are taken in when the wind comes forward, not when it is on the quarter.

When it reaches main, tell the coordinator, and add it to the UAT guide's afternoon section
(`docs/review/uat-2026-12-19.md`).

### T129. The glass at close range and far off (part 1: at-your-peril-ce; part 2: research, then the user's interview) (the user's UAT, 2026-12-19 night)

The user: "when viewing a ship like vigilante from very close (1 cable-ish) via telescope, it's no longer possible
to obtain damage, course, speed info. Of course at close range those things should be easier to obtain (maybe
instantaneous instead of taking time: maybe the further away the longer it should take?)" And: "when a ship is far
away, no real info is given. But historically I think a competent sailor would know if it's two masted or three and
when hull up, likely if a warship or not ... I think some guessing from the telescope is appropriate at 2-4 miles
away. Also researching to see if I'm right, or what the ranges were."

**Part 1 (ce, now): a study at close range.** The likely cause, which ce must confirm with a failing test first:
the hold counts a vessel as held only when one point of her, her middle at 40% of her height
(`tools/deck/src/main.ts`, the `centred` call), lies within half the glass's clear radius of its centre. The glass
shows 7.5° (FOV 60 / GLASS_GAIN 8); the middle is about 1.4° across its radius. At a cable a brig is about 9° long
and her middle point is well above her hull, so a glass on her hull, bow or stern holds nothing. She also crosses
the glass faster at close range, past the 0.75 s grace. The coordinator's decisions:
1. She is held when any part of her (her hull or masts, as T117's rays use) lies in the middle of the glass, and
   when several do, the one nearest its centre (or nearest us) is held.
2. The hold's time goes by range, as the user asked: close to at once within two cables (about half a second for
   her course and speed, a second for her harm), the present 2 s and 5 s from about a mile, and longer beyond
   (ce's curve, written as an ESTIMATE). The game's errors by range in `src/orders/study.ts` are unchanged.
3. A browser test at a cable and at two miles; the help and deck.md say it.

**Part 2: what the glass tells of a ship far off.** The game already reads her by stages
(`src/orders/stages.ts`, `docs/references/sighting.md`): her rig, her colours, her force, each told by the officer
of the watch. What the captain's own glass study adds far off is for the user to decide after the research: a
research note on how a ship was judged at 2 to 4 miles and beyond (masts and rig, hull up or down, a man-of-war or
a merchant by her sails' cut, her paint and ports, how she is handled, her people; a frigate or a ship of the line;
how sure, at what range, how long), extending `sighting.md` or beside it. Then the design questions go to the
user's interview.

The research for part 2 is `docs/references/identifying-a-ship.md` (2026-12-20): the rig is read from 8 to 12
miles, hull down; "a man-of-war" was supposed early from her rig and sails, firmer hull up at 4 to 7 miles; class
and often her ports counted at 2 to 4. Officers were often wrong (end-on, dusk, haze, expectation, disguise),
mostly making her bigger. Its eleven open questions go to the user's interview.

When part 1 reaches main, tell the coordinator, and add it to the UAT guide's afternoon section.

### T130. Two broadside orders, plainly: broadsides kept up, and a broadside held for the captain's word (at-your-peril-4b) (the user's UAT, 2026-12-19 night)

The user: "the broadside command is a little tricky. It seems that there should be two kinds of broadside orders:
fire in broadsides continually; load for a broadside but hold on captain's orders. There are probably terms for
both, but it seems I'm in 'load and hold for captain's orders' mode and it's unclear if the other mode exists or
how to obtain it."

What the game has: "fire by broadsides" (T107) is meant to be the continual one. Each side holds until every
working gun is loaded and run out, fires together when 75% of it bears within range, and reloads. "Fire a
broadside" is one broadside now. There is no named hold mode, but "cease firing" followed by "fire a broadside"
works as one.

What happened (journal `2026-12-19T19-54-51-first-command.jsonl`, the game on 9ee9eee7):
- 5523: "fire broadsides" was read as by-broadside. The first lieutenant answered "each side holds its fire till
  every gun is loaded and run out, and I'll tell you when a broadside is ready", and at once "Starboard broadside
  ready, sir".
- The Vigilante lay on our larboard side, 115 to 174 m off, from 54° to 85° off the bow (in the arc at 5520 and
  5640). For two minutes no broadside fired, and "larboard broadside ready" was never said.
- 5643.5: "fire guns in broadside" fired the larboard side, seven guns.

So the user read the words as "he waits for my order", and the mode never fired on the engaged side.

The coordinator's decisions:
1. **Find why "fire by broadsides" never fired on the larboard side**, with a failing test first: a fixture with
   an enemy abeam at a cable. Suspects: a larboard gun counted as working but never run out, so `broadsideReady`
   is never true; or `inRangeFor` at that range. Mend it so the engaged side's broadsides are kept up.
2. **The words for the continual order** say that he fires on his own: "Fire by broadsides, aye aye, sir: each side
   together as she bears, and again as soon as they're loaded." "Broadside ready" is said of the side that bears
   or is about to, not of the disengaged side, and only when it is waiting on something (she doesn't bear yet).
3. **A named hold mode**, the user's second kind: the guns loaded and run out, held for the captain's word. Words
   such as "stand by to fire a broadside", "hold your fire till I give the word", "on my word" and "load and hold".
   The first lieutenant answers "Larboard guns ready, sir: on your word", says when they bear, and fires at
   "fire" (or "fire a broadside"). "Fire as they bear" or "fire by broadsides" ends it. Use period terms where the
   research note `docs/references/` or 4b's gunnery sources give them, and mark any guess.
4. **The help** ("help firing") and the player guide give the modes as a list: as they bear, by broadsides (kept
   up), held for your word, one broadside now. The status and "what's the status of the guns" name the mode.
5. A new order needs its intent, lexicon frame, fixture lines in every tier, Jev verb and model kind (CLAUDE.md,
   "Every order goes through the parser"). Hand the words to at-your-peril-75 for the coming re-record, as T125's
   were.

When it reaches main, tell the coordinator, and add it to the UAT guide's afternoon section.

### T131. Men to the pumps from the hands to spare, and asked before the guns are thinned (at-your-peril-75, after T125's words) (the user's UAT and interview, 2026-12-19 night)

The user ordered "put four men at the pumps from the starboard guns". The answer: "Four men to the pumps, aye aye,
sir, from the after guns' crews. That leaves the two aftermost guns a side without crews." The user: "the work
party should have been pulled entirely from starboard guns", and then: "Is there a surplus work crew (idlers) who
could go to the pumps or to the guns?" Also: "man the guns fully" was answered "Every crew is at its own pair of
guns, sir: both sides are worked", which read to the user as the opposite of shared crews.

How it stands. One crew serves each pair of guns, larboard and starboard (the period quarter bill,
`src/crew/quarter-bill.ts`). By default it works both guns of its pair in turn. "Man the larboard guns with every
crew" (T96) puts it on one side. There is no starboard crew to draw from, and the lexicon dropped "starboard"
without a word. The Albatross at quarters has 37 at the guns, 18 marines, 14 officers and idlers, and 52 sail
trimmers. A third of the trimmers (17) are the hands to spare (`surplusLeft`, parties.ts), and the boatswain and the
carpenter draw on them. The pumps (`manPumps`, water.ts) default to the gun crews.

The user's decision ("spare hands, and ask"):
1. Men to the pumps come from the hands to spare first, then the sail trimmers. Only when those are gone does the
   first lieutenant ask before he takes men from the guns, saying how many pairs it would leave without crews:
   "The hands to spare are all at work, sir. Shall I take four from the after guns' crews? That leaves the
   aftermost pair without a crew." "From the guns", said by the captain, takes them from the guns at once, as now.
   The other work parties that draw on the gun crews should follow the same order: say which ones in the landing.
2. A side named ("from the starboard guns"): he does not drop it silently. He says the crews are shared: "The
   starboard guns have no crews of their own, sir: one crew works each pair." Then he goes on as in 1.
3. The words for shared crews say what they mean: "both sides are worked" becomes "each crew works both guns of its
   pair", and "the two aftermost guns a side" becomes "the two aftermost pairs of guns". Help ("help quarters" or
   wherever the pumps and crews are) and the player guide explain the shared crews in a sentence.
5. Later the same night, a bare "man the pumps" got "Four men to the pumps, aye aye, sir, from the after guns' crews.
   That leaves the four aftermost guns a side without crews." Item 1 covers where the men come from. Also: four
   men silencing four pairs means each crew was already thin. The count (`silenced` in `drawParty`) takes in pairs
   already below half before the draw. It should name only the pairs this draw leaves without a crew, and the draw
   should empty the fewest crews it can.
6. If the order gains a side or a "from the spare hands" value, it needs the parser's pieces and the coming
   re-record.

When it reaches main, tell the coordinator, and add it to the UAT guide's afternoon section.

### T132. Ending the first command's day when the escorts have struck: mopping up is optional (at-your-peril-ce, after T129 part 1) (the user's UAT, 2026-12-19 night)

The user: "it's hard to know how to finish the game, and mopping up seems like it should be an optional activity.
So quitting after both warships have struck should not be a failure or incomplete mission."

How it stands. The day ends "all-done" only when both escorts are beaten and every merchant is taken or has
escaped (`stepConvoy`, `src/orders/convoy.ts`), or with the fog at six hours. Par (`parMet`) is both escorts beaten
and one prize, but meeting it ends nothing. "quit" before the day's end leaves it unfinished ("not-counted"): the
career waits at it. In the user's game both escorts had struck and two merchants were taken, and the Sainte-Anne and
the Jeune Adèle were still running.

The coordinator's decisions, from the user's words:
1. **The day can be ended once both escorts have struck.** The verdict and outcome are judged as they stand then
   (`firstCommandVerdict`, `firstCommandOutcome`): par with a prize, "some" or driven-off without. A merchant not
   taken counts as escaped, as at the fog. A struck vessel not yet possessed counts as she does at the fog.
2. **The first lieutenant offers it,** once both escorts have struck and no struck vessel is waiting for a boat:
   "Both escorts have struck, sir, and we have two prizes. Shall we gather them and make for (the admiral, the
   anchorage, whatever the story names), and let the rest go?" Yes ends the day, with the letter and the admiral's
   answer. No, and he offers again later (as T109's "leave the day"), not every minute. It is a question that can
   wait (T115).
3. **An order to end it,** at any time after the escorts have struck: "make for port", "that will do for today",
   "gather the prizes and make sail for home", and the like. Before that he answers why not ("The Vigilante is still
   fighting, sir."). A new order: its intent, lexicon frame, fixture lines in every tier, Jev verb and model kind;
   its words go to at-your-peril-75 for the coming re-record (with T130's and T131's).
4. **"quit" after both escorts have struck ends the day the same way**, not unfinished: the letter is written, the
   career goes on. Before then, quit leaves it unfinished as now, and says so in one line ("The day is left
   unfinished: the career waits at it.").
5. **How to finish is told.** The intro or the orders say how the day ends: the escorts beaten, the convoy taken or
   escaped, or the fog at its hour, and that once the escorts have struck the captain may make for port. `status`
   names it once it is possible. The help (the first command's topic) and the player guide say it.
6. The demo and strategy tests: one that ends the day by the offer and one by quit after the strike, each with the
   letter; the career save records the outcome.

When it reaches main, tell the coordinator, and add it to the UAT guide's afternoon section.

### T133. The glass far off: what the officers make of a strange sail, and how sure (at-your-peril-ce, T129 part 2) (the user's interview, 2026-12-20)

T129 part 2's interview. The research is `docs/references/identifying-a-ship.md`: its "Recommended for the game"
gives what an officer could tell by range band (beyond 6 miles, 4 to 6, 2 to 4, 1 to 2, under 1), how sure, and his
words. The user's answers to its eleven open questions (each the recommended choice):
1. **The officers can be wrong, but always hedged.** A judgement of character, class or nation is drawn against the
   research's "how sure" figures (on the world's Rng, so seeded), and worded as a supposition ("she looks like a
   frigate", "it's guess-work yet") until her ports, her colours under fire or the private signal make it a
   statement. He corrects himself aloud as she closes and the next band's reading differs. Errors lean larger in
   haze, dusk and end-on.
2. **A new stage, "her character"**, between rig and force in `src/orders/stages.ts`: man-of-war, privateer or
   merchantman, and her likely class, read as a supposition from her rig, sails and handling at about 4 to 12
   miles; the force stage (the port count) then makes it a statement.
3. **Disguise of her look** (closed or painted ports, struck topgallants, a neutral's paint): later, as its own
   ticket, not in this one. Read every ship's true look here.
4. **Build is separate from flag.** Each ship has a build nation; the glass reads it at about 2 to 4 miles as an
   opinion ("a Frenchman by the cut of her sails, though she shows English colours"). A prize keeps her build.
5. **Expectation:** later, when a mission has an expected consort or enemy. Note it in the plan; not built.
6. **An officer sent aloft with a glass.** A new order ("Mr Lisle, take a glass to the masthead"): the masthead
   sees with a glass while he is there, and he is away from the deck. Intent, lexicon frame, fixture lines in every
   tier, Jev verb and model kind; the words to at-your-peril-75 for the next re-record.
7. **End-on hides her class too:** no port count, and the class a guess leaning one size up, until she shows her
   side.
8. **Paint in 1796 is described, not evidence:** "yellow sides, a black band along her ports" tells nothing of a
   man-of-war; the ports and her handling do.
9. **Dimensions:** use `ship-shapes.md`'s (the figures the deck page draws by), so what is reported matches what is
   seen; say so in `sighting.md` where it differs.
10. **A pendant is strong evidence** of a man-of-war, read at about 4 miles, but a privateer may wear one falsely
    (drawn rarely), so it stays a supposition until the ports or the signal.
11. **He gives his reasons, briefly:** one short clause of what he saw ("by her royals and the spread of her yards,
    a man-of-war, sir").

Scope: what our officers report, and what the captain's glass study adds (`src/orders/study.ts`, the deck page's
hold). The French books keep reading us as now, but the character stage and build should be shared code so that a
later ticket can give them the same. A plan in `docs/design/` first (short; the research note is its source), then
test-first. The first command's demo and strategy tests will see new reports and may need re-timing: measure, and say
in the landing what moved. The help (`help glass` or the sighting topic) and `docs/player/` say what the officers
can tell at each range.

When it reaches main, tell the coordinator, and add it to the UAT guide.

### T134. A cheer that sets a merchant master's doubt back (at-your-peril-21, first) (the user's interview, 2026-12-20)

T120 measured that waving and cheering at a French merchant master under false colours buys almost nothing: while it
is kept up it only slows his doubt (`WAVE_HELPS` in `src/orders/disguise.ts`), and kept up too long it counts
against us (`WAVE_ODD`). The user chose that **a cheer should set his doubt back**: a wave and cheer seen by him
(within `WAVE_SEEN`) restores some of his belief once, as if he had seen us for some minutes less (the coordinator's
default: 5 to 10 minutes of his doubt undone, by his character), with less each time it is done again in the same
approach, and none past the point where it looks odd. Under our own colours there is still no cheer (T127). Measure
the mean time for an ordinary master at 3 cables to see through us, before and after, as T120 did, and say it in the
landing. The help's disguise topic and the player guide say what a cheer does.

T120's other three questions: the user accepted the defaults as built (2026-12-20):
no midshipman with poor French; "our people made out" read as the rig made out; a cheer ordered with the people below
brings them up first.

When it reaches main, tell the coordinator, and add it to the UAT guide.

### T135. The master's close work and the boat: three of the audit's mends (at-your-peril-21, after T134) (the user's interview, 2026-12-20)

From 21's "Audit of the found-and-not-mended list" (`docs/design/handoff.md`). The user said yes to each, in this
order. Each moves a trial's par (hidden) and the golden hashes: say in each landing what moved, with
`./scripts/test.sh ways` or `stages` before and after.
1. **Audit item 4, the hoy's close work.** The master's close work laying the hoy aboard runs on its own fixed ladder
   of spilled sails (268 to 345 s; she touches the hoy before she is fast at 2 of 8 seeds). Give it the sail table's
   ladder, as his other speed-keeping uses. Run `./scripts/test.sh stages` before and after.
2. **Audit item 3, following the cutter.** Par varies from 37 to 55 minutes over eight seeds, mostly his time out of
   station astern of her. He keeps station on her wake point by the close mode.
3. **The boat recalled with way on.** At seeds 1 and 5 the cutter, recalled with 2.8 and 4.1 kn on, takes 10 to 12
   minutes to come alongside (3.5 to 5 at other seeds), because he heaves to and the ship forereaches. With more than
   about two knots on, he takes the way off by laying her aback (L4's quick stop), then heaves to for the boat, and
   says so.

Update the "Found and not yet mended" line in CLAUDE.md and the audit entry as each is mended. When each reaches
main, tell the coordinator, and add it to the UAT guide.

### T136. The sail tables honest in light airs and close-hauled (item 1 done, the cutter with T172; item 2 is a page, `what-she-can-lie.md`, with two choices for the user) (the user's interview, 2026-12-20)

From 21's audit (`docs/design/handoff.md`, "Audit of the found-and-not-mended list", items 5 and 6); read it first.
The user said yes to both, in this order:
1. **Item 5a, light airs.** The cells read a knot or more high in force 1 and 2, as the generator's five-minute trial
   has not settled. That makes the master's advice and the first lieutenant's reckoning wrong in light airs (bare
   poles was once advised in force 1). Regenerate the force 1 and 2 cells with an hour's trial, every decked class.
   Par may move in the first command's light-air opening: measure and say so.
2. **Items 5b and 6, close-hauled.** In force 5 to 7 close-hauled the ladders' tops read 0.6 to 1.6 kn high (force 7
   at 50 degrees: 5.29 listed against 3.24 in a steady hour), and close-hauled there is no ladder to speak of, so the
   master keeps a speed by eye with up to 35 degrees of helm. Change the generator to spill close-hauled by easing
   sheets and luffing, then regenerate every class's table. Par moves for close-hauled work in a breeze (station
   keeping, the chase): run `./scripts/test.sh keeper` before and after.

Where it stands (2026-12-21): item 1 is on main for every class but the cutter, whose light cells go with T172 items 3
and 4. **Item 2 was misjudged by the audit, and
nothing is changed for it yet.** The "5.29 listed, 3.24 in a steady hour" set a helmsman's run beside one with her head
pinned to the course. Close-hauled in force 5 to 7 under short sail she cannot lie the course: with the wheel hard over
she falls off 5 to 40 degrees, in the game as in the trial, and there the ladder's top is mostly the truer figure. A
mend that took those ladders away was built, made the master worse (the Albatross in 25 knots of wind held a speed to
1.56 knots rms for 1.29) and was taken back. What is wrong is that no table tells him she cannot lie the course under
that sail. `worktrees/recalibrate` writes a design page first, no code, for the user: whether the falling off is true to
life or our balance of short sail is wrong; the table marking it; the master knowing and saying it; and sheets eased as
a way to lose speed. at-your-peril-75 has ended, so `worktrees/recalibrate` does it after T177, in the same
round as T172: one regeneration of every class, and `ENGINE_VERSION` to 2 once. The gate (`scripts/gate.sh`) shares out
the machine now: no SAIL_TABLE_JOBS. Update the
"Found and not yet mended" line in CLAUDE.md and the audit entry. When each reaches main, tell the coordinator, and
add it to the UAT guide.

### T137. Fighting sail: the master hauls up the courses if not answered, and the sails wetted at quarters (at-your-peril-4b) (the user's interview, 2026-12-20)

T125's two open questions:
1. **Q6, the courses hauled up unanswered.** The master asks "Shall I haul up the courses and take in the
   topgallants?" as now. If he has no answer within about two minutes and the enemy is closing inside half a mile, he
   does it and says so ("I've hauled up the courses, sir, as she's closing.").
2. **Q8, the sails wetted.** The user: "it would be done at quarters, and presumably on a well-run ship the sails
   would be re-wetted. (That's standard in the game for now). On a poorly run ship (low morale, low skill, etc),
   re-wetting is something that slips if not re-ordered. So when re-wetting occurs now (say every 30 minutes it's
   announced by the 2nd LT or 1st LT) automatically, and roadmap the idea that it won't always happen on ships with
   bad crews." So:
   - Wetting the sails is part of clearing for action (a few minutes of trimmers' work, buckets hoisted to the
     tops), and cuts the course-fire chance (`COURSE_FIRE_PER_GUN`) while they are wet (the coordinator's default:
     to about a quarter; say the figure as an ESTIMATE).
   - They dry: re-wetted about every 30 minutes at quarters, automatically for now, and announced by the second
     lieutenant, or the first where she has no second ("The sails are wetted again, sir.").
   - An order "wet the sails" does it at once. New order: intent, lexicon frame, fixture lines in every tier, Jev
     verb and model kind; the words to at-your-peril-75 for the next re-record.
   - The French ships wet theirs too at quarters, by their routines.
   - **Roadmap, not built:** on a poorly run ship (low morale or skill) the re-wetting slips unless it is ordered.
     Add it to the ship's company's roadmap (`docs/design/roadmap.md`, by `ships-company.md`) in one line.
   Measure the course fires over the 80 first-command fights again, before and after, and say it in the landing.

When it reaches main, tell the coordinator, and add it to the UAT guide.

### T138. A boat's crew drawn as the period drew it, and the guns filled from the idlers (at-your-peril-75, before T136) (the user's interview, 2026-12-20)

The user, on whether men away in our boats should thin the gun crews: "The prize or cutting out crews thin the crew on
the boat, but not necessarily from the guns - possibly idlers or marines make up part of the boat crew. Probably 1-2
prime seaman from the tops have to go also. The boat loses crew but not all from the guns. And whatever crews are lost
from the guns are replaced by idlers if available."

How it stands: T131 has a boat's crew at quarters take the hands to spare, then the trimmers she can spare, then the
guns, unasked (`drawInOrder`, `src/orders/parties.ts`); away, they are gone from the ship until she returns (T113).
What to build:
1. **A boat's crew is a mix,** by her errand: oarsmen and a cox'n; for cutting out or a prize, marines (by the
   class's marines, `src/crew/quarter-bill.ts`) and one or two prime seamen from the tops (from the sail trimmers);
   the rest by T131's order. The coordinator's default figures are ESTIMATES, from the period where a source says.
2. **The guns are filled from the idlers.** A gun crew thinned by a boat (or by any party drawn from the guns) is made
   up again from the idlers and hands to spare while any are left, and the first lieutenant says so ("The after guns'
   crews are made up from the idlers, sir."); only when none are left does a pair go short.
3. **Roadmap, not built:** a crew made up with idlers works its guns worse. The ship's company design keeps skill by
   group, not by man (`ships-company.md`, "a property of the group, not an average over simulated men"), and the
   groups have a quality (`src/crew/company.ts`, K1). Write in `ships-company.md`, in a few lines, how a group's
   quality would fall by the men put into it (idlers, landsmen) and rise back as they are worked up, and add it to
   the roadmap. The user asked whether a person-by-person record (each man's gun and tops skill) is near; say in the
   same note why groups were chosen and what a person-level record would cost.

Help and the player guide (the boats and quarters topics) say who goes in a boat and how the guns are filled.
When it reaches main, tell the coordinator, and add it to the UAT guide.

### T139. Nerve: the captain's fall, an officer to the threatened guns, recovery out of action, and a crew that ran (ce, 21 and 4b, by part) (the user's interview, 2026-12-20)

The questions left by K2 to K4 (`the-ships-company-plan.md`, `the-remedies.md`, `docs/review/nerve-playtest-2026-12-19.md`).
All of it stays behind `--nerve` until the user turns it on by default.
1. **A crew that ran counts only if she was lost** (21, after T135). The user chose "only if she was lost": when
   the ship is taken or the fight lost, the court or the Admiral's letter names the crews that ran, and it is a stain;
   a won fight forgives it (told, not recorded). Acquitted of it when the captain was struck down or most officers
   fell.
2. **The captain's fall: both levers** (ce, after T133). He is struck less often (the coordinator's default: about
   one first command in ten, from one in five; `CAPTAIN_SHARE`, an ESTIMATE), and when he falls the first lieutenant
   takes the deck visibly ("I have the ship! Stand to your guns!"), which softens the shock to fresh crews: a steady
   crew mostly holds, a poor one may still break. Measure the 20-seed poor-crew games before and after.
3. **An officer to the guns a rake will reach** (ce, after part 2). ce's three proposals, accepted: (a) on the
   master's warning that she will rake us, the first lieutenant offers "She'll rake us from astern, sir. Shall I send
   Mr Lisle to the after guns?"; (b) an officer standing with a crew halves its odds of breaking at a shock; (c) each
   division has its lieutenant in place, so sending one concentrates officers where the rake falls.
4. **The enemy the same, where feasible** (4b, after T137). The user: "the enemy ships should have the same options
   if feasible." The French captains' routines send an officer to the guns a rake will reach, and the French
   captain's fall is softened by his second taking the deck, by the same rules as ours (K4's groups). Say in the
   landing what is not feasible and why.
5. **The defaults built on 12-19 are confirmed** (the remedies slowing the wear and a steadied group holding lower
   with an officer by it; the guard turning back men going below; an enemy striking lifting every group; flagging
   trimmers slowing the braces), with one change (21, after part 1): **nerve recovers when disengaged, not only out
   of action.** The user: "also recovers when disengaged but out of direct action (maybe when no cannons from any
   ship within 5 cables has fired in the last 2 minutes? I'm open to other terms/definitions)." Take the user's
   test as the default; 21 may propose a better one in the landing.

When each part reaches main, tell the coordinator, and add it to the UAT guide's `--nerve` section.

### T140. The ship's company next: K5, the treatment ledger, then K6, the officers' skills (at-your-peril-21, after T139 parts 1 and 5) (the user's interview, 2026-12-20)

K0's open questions answered (`the-ships-company-plan.md`, "Questions for the user"):
1. **K5, then K6.** The ledger next (what happens to the people across missions writes their belief in the
   captain, carried in the career save), then the officers' skills.
2. **Punishment is an order between missions**: a choice in a scene (a man drunk on watch: a dozen lashes, stopped
   grog, or let off), reported in words and never shown, written to the ledger. Mission 4 needs it.
3. **Mutiny and desertion are out for now**: mutiny belongs to mission 4's design; desertion comes later, with liberty
   in port.
4. **A man from the lower deck to the quarterdeck when earned**: no fixed limit, each from a named hand with a deed
   told and an officer's recommendation. The user: "if the captain promotes too many it cuts reputation with
   admirality and other captains so has consequences in future missions." So each promotion beyond the first (the
   coordinator's default) costs regard with the Admiralty and the service (the career's hidden standing), rising
   with each, and it shows in later letters and scenes. This is K8's; write it into K8's step now.

Update the plan's "Questions for the user" with the answers, then build K5 by its step (a plan revision first if the
answers change it). When it reaches main, tell the coordinator, and add it to the UAT guide.

### T141. The Albatross recalibrated, the lugger made weatherly again, and the 24-pounders by honest physics (at-your-peril-4b, after T137; before T136's regeneration) (the user's interview, 2026-12-20)

1. **Take fit 3 of the recalibration** (`docs/review/albatross-recalibration.md`, on worktree-batteries): the
   Albatross to the Cruizer-class trial figures (force 5 close-hauled 5.99 kn, the beam 8.6). Bring it onto a fresh
   branch from main, mend the tests it moves (mission 2's raid and landing, the first command's demo), measure the
   first command over 20 seeds and say what moved. It lands **before** 75 regenerates the sail tables (T136 part 2),
   so the tables are made once: tell 75 when it reaches main. The Albatross's own table is regenerated with it.
2. **Raise the lugger.** Recalibrated, the brig outsails the lugger close-hauled in force 3 and 4, but luggers were
   the more weatherly craft. Refit the lugger's rig toward period figures so she points higher and keeps her edge
   close-hauled; her table regenerated; the escorts measured again.
3. **T99: option A, honest physics.** The 24-pounder choice stays; the 24s make her no faster or stiffer. The officers
   say what they buy (a quicker reload, a quarter less weight of metal) and advise honestly; the 20-seed measure
   on fit 3 decides nothing in code.

When each reaches main, tell the coordinator, and add it to the UAT guide.


**Part 2, the brig's pointing** (the user, 2026-12-20, on 4b's finding):
- **The finding.** The recalibrated Albatross lies 50.6° off the wind close-hauled in force 3, with 3° of leeway. She
  beats the lugger to windward: 1.97 knots made good against 1.62.
- **The research** (`first-command-ships.md`) has a brig at about 6 points (67½°) and a war lugger at 5 to 5½.
- **The user's choice,** asked which should change: the brig.
  - Refit the Albatross to lie about 6 points off the wind. Keep her speeds on the other points of sail as near as
    the fit allows.
  - Raise the lugger within the research, as 4b proposed: lugs sheeted at 18°, a fine keel's grip, 480 m².
  - The lugger should then weather the brig in forces 3 and 4.
- **Measure** the first command's plans before and after, and say what it costs the player in a chase to windward.
- **As found (4b, 2026-12-21).** No fit of her hull or rig brought the Albatross nearer than 62° within her speed
  targets: her boom mainsail and headsails keep driving her where her square sails barely draw. So each brig class
  gets a figure for the closest her crew sail her full and by, six points. Her speeds on the other points of sail are
  unchanged. To windward in force 3 she makes good 1.59 knots (was 1.85), and the raised lugger 1.79.
- **The gun-brig lies six points too** (the user, 2026-12-21, in 4b's window). She makes good 1.34 knots to windward
  in force 3. The user's reason, which shapes the escorts' tactics: the lugger is the weatherly one of the escort.
  Sink the lugger first while the gun-brig is near, and the gun-brig won't run. Take the gun-brig first, and the
  lugger may fight a weatherly battle to windward that the Pelican cannot win, and must break off.

### T142. Gun crews crouch when they hide the enemy from the captain's eye (at-your-peril-75, after T138, while T136 waits on T141) (the user's interview, 2026-12-20)

The deck page's fault 16. At quarters the gun crews stay at their guns (the user, 2026-12-17), so with the enemy a
cable and a half ahead 19 men in the waist and forecastle hid her from the captain's eye. The user chose that crews in
the captain's line of sight crouch by their guns while his eye rests on her (as the officers and idle hands already
step aside), standing again to load and fire. The page's alone (`tools/deck/src/crew.ts`, `figures.ts`); a browser
test with the enemy a cable and a half ahead. When it reaches main, tell the coordinator, and add it to the UAT guide.

### T143. The ruse by distance: a master sees through us at half a mile, runs before our guns, and a cheer buys a cable (at-your-peril-21, after T135 item 2) (the user's interview, 2026-12-20)

As built (T120, T134): a French merchant master starts doubting us within half a mile (`DOUBT_RANGE`), is certain
within 1.5 cables (`PLAIN_RANGE`, `src/orders/merchant-master.ts`), a cheer is seen within 3 cables (`WAVE_SEEN`) and
takes back minutes of his watching, and he strikes within 2 cables of our guns (`STRIKE_RANGE`, `convoy.ts`). The
user: "I'd say the cheer at half a mile works, he spots us as English at 1/2 mile, and strikes at 1/4 mile (or
whatever the rounding numbers work out for cables). The idea that captains typically figure out the ruse and start to
run before they are in range of the guns both makes sense to me historically, and makes the game more fun. When using
cheering as an additional ruse, maybe he spots us 1 cable closer, making the chase less difficult?"
1. **The ordinary master sees through us at about half a mile** as we close, and bears away to run before he is
   within our guns. Keep the masters' characters (stubborn, timid) and the dice as spread about that figure; the other
   disguises (people below, a slack ship, the hail) still move it.
2. **He strikes within a quarter mile (2.5 cables)** of our guns, long guns or carronades alike.
3. **A cheer seen within half a mile works,** by distance alone: he sees through us about a cable closer than he
   would have (repeats worth less, as T134), so the chase that follows is shorter. The first-sight rule matters only
   when he first sees us inside half a mile (fog, thick weather).
Measure as T120 did (where the ordinary master sees through us, by range, with and without each disguise) and the
first command's strategies; say in the landing what moved. The help's disguise topic and the guide follow. When it
reaches main, tell the coordinator, and add it to the UAT guide.

### T144. The first command's ships judged as they close (at-your-peril-ce, after T133) (the user's interview, 2026-12-20)

T133's "what she looks to be" is not heard in the first command, because the French ships are known by name from the
start. The user chose that they be **judged as they close**: the briefing names the escorts and the convoy, but each
sail is a stranger when first seen, and the officers make her out by the glass's stages ("a brig-sloop, by her
handling: the Vigilante, I should think"), the name a supposition until her force or her colours under fire confirm
it. Re-time the demo and strategy tests, measure the first command, and say what moved.

### T145. Alerts: a filter for what is open, and the status panels keeping only what matters (at-your-peril-75, after T142) (the user's interview, 2026-12-20)

The user, on resume past an open question (kept as built): "I think we need a "noticed/alert" filter in the dialog
box - so you can see the active alerts that are out there. And really important ones go into the left hand status
area (which is vastly more important than "Deux Freres is towing the cutter" -- that seems like it doesn't belong in
the left hand info status box?" On the deck page and the god view both:
1. **An alerts filter in the dialogue pane:** a toggle showing only what is open: the questions awaiting the
   captain's answer, the flagged reports (⚑), the dangers, each with its time and a way to answer it.
2. **The left status panel puts the important first:** the open questions that cannot wait and the dangers at the
   top; routine state of other vessels ("Deux Frères is towing the cutter") goes lower, to its vessel's own entry, or
   out of the panel.
A design note first (short: what is an alert, how it ages and is cleared), then build; browser tests on both pages.
When it reaches main, tell the coordinator, and add it to the UAT guide.

### T146. The career's arc: more Pelican missions before post rank, and the followers (at-your-peril-48: research and proposals now; the interview after the user's UAT of missions 1 and 2) (the user's interview, 2026-12-20)

Mission 3 ("The fleet is out") is not to go ahead yet: the user wants to finish the UAT of missions 1 and 2 and to give
more input on its design and plot. Settled now:
- **The invasion's failure is fixed by the weather;** the player's news changes the letters, his captures and his
  career. **The heart of it is the orders against following the fleet** (Colpoys against Ireland, Falmouth between).
- **Taken by a French frigate,** in any mission: the player chooses to replay, or to go into the capture branch
  (prison, exchange, court martial, as scenes).
- **Post rank comes later, after more Pelican missions.** The user: "I think post captain comes later in the game,
  with more Pelican missions first. The challenge with this game relative to history is that no matter what we do,
  like the O'Brian novels, we have a single captain (M&C then post then admiral) who is going to see more action than
  any 20 actual captain's would have in the real navy. O'Brian nods to this with "Lucky Jack Aubrey" and we'll have to
  narratively deal with it too.. But even so, I think we should built the crew and the love of the Pelican in more
  missions, so getting post hurts as it does in the novels b/c the pelican crew is broken up, and only a small core of
  "pelicans" go with the captain to his next ship (and how many he can bring would be an attribute probably related to
  esteem within the admirality as well as with his crew, in terms of how many are willing to leave with him)".
What to write, as proposals with options for the interview (not built): a revision of `the-full-game.md`'s chapter 1
arc (how many Pelican missions and of what kinds, where mission 3 falls in it, when post rank comes); the followers
when he is made post (who may follow, how many by his regard with the Admiralty and the people's belief from K5's
ledger, the named hands among them); and how the story owns his luck (period ways: a "lucky" captain's name, the
service's envy, the Admiralty's choosing him for active stations). Then the mission 3 interview, with Q6 to Q9 of
`the-fleet-is-out.md` still open.

**Written (2026-12-20, session 48):** the research, `docs/references/followers-and-luck.md`; the proposals and their
ten questions, `docs/design/the-pelican-chapter.md`. Waiting on the interview.

### T147. Mends from 48's agent UAT of the afternoon (48, 4b, 21 and ce, by part) (the coordinator, 2026-12-20, from `docs/review/agent-uat-2026-12-20.md`)

48 played the first command and thick-weather on main at seed 1 (offline) through the UAT guide's afternoon section.
Most of it works as the guide says. Its fifteen faults, each with seed, time and words in the report, are mends to
what the user already decided; where a choice was needed the coordinator took the default below, for the user to
overrule in UAT. Fault numbers are the report's.
- **48:**
  - 1: "guns bear" said (and the clock stopped) when the broadside will not go: under fire by broadsides or held, say
    it by the broadside's own rule (`sideBears`); as they bear, by the guns that would fire.
  - 4: questions offering two courses are asked as yes or no: ask one thing, or name the two as answers.
  - 5: lowering a boat with way on, two rules: one rule for readied and not readied (the readied boat quicker, the
    same warning of way).
  - 6: the cutter not seeing our signal for 86 minutes, nothing offered: the first lieutenant offers to close her, to
    send the jolly boat, or to hoist it where she can see it, and asks again after a few minutes.
  - 10, 11: the carpenter's question names the pairs it would leave; "put N men on the pumps" after "more can get at
    the handles" means N more, and the answer says the total.
  - 14, 15: the master's "keep pace" words when he is closing; the wear's call after "she has no way on her"; status
    and `orders` show the course he is holding back from.
  - The offline words for firing, the pumps and "how are the guns manned?" (the report's list), to the lexicon and the
    queue for the next re-record.
- **4b (with T137, the same code):** 2: the master's station keeping undoes fighting sail. Keeping station at
  quarters with the courses hauled up, he keeps pace by the topsails and spills rather than making plain sail or
  studding sails; the offer is once a fight as the guide says; "within a mile" not said inside a cable or so; a brig's
  one course named as one; topgallants "taken in", not "hauled up".
- **21 (with T143):** 3: a cheer is a moment, not a standing order (the coordinator's default): the people cheer for
  about a minute and go back to their work, the first lieutenant saying so; "give them another cheer", "cheer them
  again", "have the people cheer her" read; "give her a cheer" under French colours with a merchant near is the
  disguise's cheer, the rally cheer only under `--nerve` in action.
- **ce (with T144, `first-command.ts` and the glass being yours):**
  - 7: the end-of-day offer is not made once nothing is left to let go; the day ends of itself then. "No" to the
    offer does not end the day.
  - 8: making for port with a struck vessel not yet boarded, the first lieutenant asks first ("The Furet lies under
    our lee, sir, struck and not boarded. Leave her?").
  - 9: the letter says the escorts apart from the convoy's vessels.
  - 12, 13: "what do you make of her?" and the captain's study say what has been made out (her guns, her colours);
    `study the brig` finds the brig-sloop, and `study her` with one vessel in sight studies her.

Each owner says in the landing which faults it mends. When each reaches main, tell the coordinator, and add it to the
UAT guide.

### T148. Orders by Jev alone: four coded mends, then the model behind a flag and frozen (at-your-peril-48) (the user's interview, 2026-12-20)

From 48's offline study, `docs/design/jev-only-orders.md` and `docs/review/jev-only-lines.md`: without the model the
user's journals lose 11 of 1,296 lines and the commands fixture 85 of 2,571, none carried out wrongly. The user chose:
1. **Jev-only by default, with the mends first.** The model's tier goes behind a flag, its code, schema and recordings
   kept, not deleted.
2. **All four mends,** in this order: (b) the leftover words (knots, cables, minutes, yards) read so a sure Jev answer
   is not thrown away; (a) a question back from Jev's top two verbs when unsure; (c) questions answered by code
   through ask_* verbs (our speed, has she struck, are we at quarters, the guns' range; new ask_quarters and
   ask_struck); (d) a confirming question when Jev is sure but a negation or several-orders flag sent it up ("Beg
   pardon, sir: cease firing?"). New Jev verbs go to the Jev re-record queue.
3. **The model tier is frozen ("Never"):** a new order gets no model kind and no model lines. `coverage.test.ts` stops
   requiring them; the existing model recordings stay as they are and are not re-recorded. The paid re-record becomes
   Jev's half alone.
Measure the fixture and the journals again with the mends (16 right first time, 55 as a question back, 14 lost was the
study's estimate) and say it in the landing. Update the rule "Every order goes through the parser" in CLAUDE.md and
`command-system.md`, the re-record queue's instructions, `decisions.md`, the help where it speaks of the model, and the
handoff. The flag's name and how to turn the model on for a playtest go in CLAUDE.md's Commands. When it reaches main,
tell the coordinator, and add it to the UAT guide.

### T149. A level told complete: the first command's success below par, and the offer to end it (at-your-peril-ce, before T145; then every level surveyed) (the user, 2026-12-20)

The user, on ce's finding that two fights ran on to the fog with the Furet fast and slow to strike: "Regarding ending a
game with fog is breaking off contact. I'd say that making off with one or more merchants and defeating one of the two
enemies while the other breaks off should be a below par win (a gazette write up but mediocre accolades/reputation in
admirality). I think we need to look for game ending prompts for all levels, starting with this first-command. So we
tell the player at a certain point (no warships still fighting within say 1/2 mile) that the level is completed with
a positive result unless they want to play for additional accolades. We don't tell them what the result is
(above/below par) -- they have to judge that for themselves, but they can know that the level is completed
successfully if they want to end it at that point."

How it stands: one escort beaten and a merchant taken is the verdict "some", outcome "driven-off" (not gazetted);
par is both escorts beaten and a prize (`firstCommandVerdict`, `firstCommandOutcome`, `src/exercise/first-command.ts`);
T132's make-for-port offer comes only once both escorts have struck.
1. **A success below par.** One escort beaten (struck or taken) and one or more merchants taken, the other escort
   breaking off or not fighting, is a success: the letter goes to the Gazette, the Admiral's answer is lukewarm, and
   regard with the Admiralty rises a little (less than par's). A new outcome between "gazetted" and "driven-off"
   (the coordinator's default name: "gazetted-below"); the fog ending in that state counts the same. The career's
   papers and scenes read it as a modest success.
2. **The level told complete.** Once the day's result is a success (below par, par or better) and no enemy man-of-war
   is still fighting within half a mile (none within half a mile that has not struck, or none firing on us), the
   player is told, once, that the day may be ended with a creditable result, or played on: in character, the first
   lieutenant ("The day's work may be counted a success, sir. Shall we gather the prizes and make for the rendezvous,
   or is there more to be done?"), with a plain game note under it ("(The level is complete. You may end it now, or
   play on for more.)"). Neither says above or below par. It replaces T132's offer in the cases it covers, and T132's
   order and quit still end the day. Asked again after half an hour, then each hour, as T132's.
3. **`status` says so** while it holds ("The day may be ended: make for port, or play on.").
4. **Every level surveyed** (after 1 to 3 land): a short note in `docs/design/` listing each level's (and mission's)
   end conditions today, where a player can be stuck not knowing whether he has finished, and the proposed
   "complete" moment for each, never naming par. Trials that end at the finish line need nothing. The proposals go to
   the user's interview; build none of them yet.
Measure the escorts script (20 seeds, both plans) for how often each outcome comes, before and after, and re-time the
demo and strategy tests. Help (first-command topic), the guide, decisions, handoff. When it reaches main, tell the
coordinator, and add it to the UAT guide.

### T150. Strange sails lettered: a tag for each unnamed sail, the officers in period words (at-your-peril-ce, after T149 and T145) (the user's interview, 2026-12-20)

The user, in UAT: "with the ships now correctly unnamed from a distance, we need a way to refer to them. Research
historical records from around this time and see how it was done. Possibly it will be to cumbersome ("the chasse-marie
nebe from us") and we should have some kind of "ship 1" "ship 2" type label attached to each until they are named by
identity?"

The research, from the sources already in `docs/references/sources/`:
- No stranger was ever numbered. Numbers and pendants belonged to one's own fleet (the signal book's list).
- Strangers were picked out by where they lay ("a strange sail on the lee beam", "that sail on the larboard quarter"),
  or by a word relative to the others. The words were headmost and sternmost, and weathermost and leewardmost (Howe's
  signals; the Nile logs: "the headmost of which struck her colours. At 8, the sternmost of the two also struck"),
  "the largest of them" (Hall), "the chase" for the ship pursued, and "the stranger" (Marryat).
- Those words move as the ships do, so they make poor handles for orders given over an hour.

The user's answers (all four the recommended options):
1. **A letter for each unnamed sail.** Every sail not known by name gets a letter, A, B, C and on, in the order
   she is first sighted. The letter is shown on the deck page's mark, the chart and the god view.
   - The player may use the letter in any order: "make for B", "fire on C", "keep station on A's beam".
   - The officers never say the letter. They answer in period words: "Make for B" is answered "Aye aye, sir: the
     chasse-marée on the lee bow." The words are those `nameOf` gives now.
   - The parser takes the letter as an alias of that sail (`ParseContext`). A lone letter that is also a word in
     orders ("a") must not be read as a tag unless it is in a tag's place: "make for A" is the tag, "a point to
     larboard" is not.
2. **The period superlatives, for both the officers and the parser.** The words are headmost and sternmost, weathermost and
   leewardmost, largest and smallest, "the chase" for the sail we are chasing (set by make for, intercept or chase),
   and "the stranger".
   - The officers use them when picking one sail out of several of a kind, where today they add a bearing.
   - The player may order by them, worked out from what our people can see when the order is given.
   - Headmost and sternmost are reckoned along the group's course; weathermost and leewardmost are reckoned by the wind.
3. **Letters, not numbers**, because numbers collide with those in orders ("two points", "3 cables", "fire 2 guns").
4. **Once she is named, her name replaces the letter** on every display.
   - The letter still works in orders.
   - Letters are never used again in one game, so B is always the same ship.
   - A name later found wrong (a supposed escort's name dropped) brings her letter back.

5. **A kind word that fits more than one sail is asked** (the user, 2026-12-20, on 48's finding: "the chasse-marée"
   meant only a sail not yet known by name, so it went to the unnamed Sainte-Anne 2.4 km off, not the Marie-Jeanne
   the user was looking at). The user's words: "This is less of an issue if ships have labels, which is an active
   solution. So I'd just mention this detail to the agent working on labels, and have the question asked of which
   ship by the period labels the officers would use: "Would that be the chasse-marie cables to the northwest or the
   one 8 cables to the southeast?""
   - A kind word ("the chasse-marée", "the brig") means any sail of that kind in sight, named or not.
   - If there is one, she is meant. If there are several, the officer asks which, by bearing and range, with her name
     if she is known: "Would that be the Marie-Jeanne, three cables to the north-west, or the chasse-marée eight
     cables to the south-east, sir?"
   - The player answers by the bearing, the name or the letter.

New words for the parser: the tag, the superlatives and "the chase". Each needs its lexicon frame and fixture lines,
and Jev's verb or slot, per the parser rule. They go in the next Jev-only re-record (T148: cents, with the user's yes
in the window that runs it).

Help and the player guide: `help` gets a section on the tags and the period words, and so does the first command's
page in `docs/player/`.

### T151. A struck merchant left alone runs again; warships do not (at-your-peril-21) (the user's interview, 2026-12-20)

The user, in UAT: "I'd like the merchants to be more unscruplous and if left without any english vessel within range,
they will run again. Maybe if there's no english vessel within 3/4 of a mile, they will "un-surrender" and try to
run. Consider this and make recommendations for the rule and research also if it's historically accurate. I think
warships will never do this - only merchants (if that is historically accurate)."

The research (the coordinator, 2026-12-20; add it to `docs/references/merchant-masters.md`):
- **Merchants.** INFERENCE, on sound ground. No case of a merchant striking and then making off was found in this
  pass. But in prize law a capture was not complete until the captor took possession, so a struck merchant left
  unboarded had lost nothing yet. The note's own balance (section "Inference, the balance") is that every interest
  (the vessel, the freight, the wages, years in prison) pointed to running while escape was possible.
- **Warships.** SOURCED, rare, and only in fleet actions with their own side at hand. It was held dishonourable.
  - Camperdown, 1797 (`logs-of-the-great-sea-fights-vol2.txt`, the court martial): the Dutch Wassenaar struck, "a
    Dutch brig followed her, fired at her, and she hoisted her colours again; and on the Russell coming alongside of
    her, and firing one or two guns, she hauled them down again".
  - Cape St Vincent, 1797 (same volume): the Orion's and the Egmont's logs both have the Santísima Trinidad
    striking. She was not taken, getting away when Spanish ships came up.
  - The First of June, 1794: the Achille struck, hoisted her colours again to get away, and struck a second time.
  - A lone escort with no friend at hand would not do it.

The user's answers (the recommended options, except question 3):
1. **Warships never, in the first command.** Escorts never un-strike. A roadmap line for the fleet missions: a struck
   warship may hoist her colours again when ships of her own side come close and fire on her captor.
2. **The trigger.**
   - A struck merchant not yet taken possession of (state "struck", not "taken") has had no English vessel within
     3/4 of a mile (7½ cables) for 2 minutes.
   - Then her master rolls once by his kind: about 1 in 4 if timid, 1 in 2 if ordinary, 3 in 4 if stubborn
     (ESTIMATES; the dice are the world's Rng).
   - He rolls again every 10 minutes while that holds.
   - When the roll is a yes, he makes sail and runs as a running merchant does: for the fog or the gun-brig, by his
     existing rules.
3. **What holds him** (the user chose "also our prizes"): any English vessel within 3/4 of a mile. That means the
   sloop, her armed boat, or any vessel with a British prize crew aboard. So prizes gathered together guard each
   other.
4. **The warning and the consequences.**
   - The first lieutenant warns once for each prize, as the sloop leaves an unboarded struck merchant behind. Have
     him say it as she draws out to about 6 cables, before the 3/4 mile: "The Marie-Jeanne is not yet ours, sir; if
     we leave her she may make sail."
   - The lookout reports her making sail: "The Marie-Jeanne is making sail, sir! She has struck and is running."
   - A merchant who has run after striking may be fired on without the first lieutenant's question about firing
     under false colours.
   - She strikes again only when overhauled (within STRIKE_RANGE, with our guns bearing). After that, only boarding
     her makes her ours, and the same rule can let her run a second time.
   - The letter to the admiral says it: "one, having struck, made off while we were engaged with the escort" (or
     however she got away).
   - The god view shows it, and so does the UAT guide.

It follows the rule for possession (the colours shown, the boat, the prize crew) as it stands. It does not change
T149's success: a merchant counts as taken only when possession has been taken, as now.

Tests: a struck merchant left 8 cables off for 2 minutes runs, at a seed where the master's dice say yes; one with a
prize of ours 5 cables off does not; an escort never does; the warning comes once. Measure the first command's plans
before and after (20 seeds each, as for T139), and say what it costs the player.

### T152. The ladder shown: "Walking from the deck to your cabin..." with a countdown (at-your-peril-75, alongside T136's measures) (the user's UAT, 2026-12-20)

The user, in UAT: "when going below, we should give the play indication that it's not just a slow loading, but it
takes time to get below. So some additional info: "Walking from the deck to your cabin..." and then a countdown from 8
(or whatever) seconds"

How it stands: going either way takes the class's cabin time (`cls.cabin.seconds` in `src/orders/cabin.ts`: the
Albatross 9 s, the Apollo 18 s, less on a turn back on the ladder). The captain's frame sends `captain.to` while he is
on the ladder, but not when he gets there. The deck page shows nothing during the walk, so it looks like a slow load.

The coordinator's defaults (the user may overrule them in UAT):
1. **The frame says when he arrives.** `captain` gains `arrives` (game time, s) while he is on the ladder (from
   `CabinState.moving.arrives`). The frame changes, so the tests that build a frame by hand may need it.
2. **The deck page shows the walk** in the middle of the view while `captain.to` is set:
   - going below: "Walking from the deck to your cabin... 8";
   - coming up: "Climbing from your cabin to the deck... 8".

   The number is the whole game seconds left, counting down. It runs faster when time is compressed, and stops
   while the game is paused, because that is how long it takes in the game. It goes when he arrives. A turn back on
   the ladder (F6 again) changes the words and counts the time back from where he was.
3. **The terminal** prints the same first line once, with the time: "Walking from the deck to your cabin (9
   seconds)...". It prints no countdown.
4. **Tests**: one for the frame's `arrives`; one for the page's words and number (a pure function in the page's
   words module, `words.ts`); the browser test, if one already covers F6, also sees the text.
5. Help (`help below` or the deck topic) and the deck's player page say it takes time and shows the count.

### T153. The chart shows her heading, her speed and the wind, north up (at-your-peril-75, with T152) (the user's UAT, 2026-12-20)

The user, in UAT: "in the chart room, the ship's last observed course and speed should be available / visible in the
chart, along with the wind direction and force - all provided with chart "up" / "north up" orientation"

How it stands:
- The chart is drawn north up (`tools/deck/src/chart.ts`).
- The wind is already drawn by the rose, as last had on deck (`drawRoseWind` in `chart-view.ts`, `ChartFrame.wind`).
- `status` below gives the heading by the tell-tale compass and the last log reading (`the-chart-table.md`). The
  chart page draws neither.

The coordinator's defaults (the user may overrule them in UAT):
1. **The heading, by the tell-tale.** It is live, because the tell-tale hangs over the chart table and is read from
   below (`chart-work.md`, "The tell-tale compass": Smyth; an ESTIMATE that a captain of 1796 had one).
   - The chart frame gains `heading` (deg true, to the nearest quarter point, as `status` below reads it).
   - The page draws it as an arrow from the centre of the rose, in ink unlike the wind's pencil, with a line under
     the rose: "Ship's head NE by E (tell-tale)".
   - The arrow is drawn north up, like everything on the chart.
2. **The speed, by the log as last hove** (the user, 2026-12-20, on the default of the speed as last had on deck: "the
   log was heaved and yelled aloud I believe on most ships, so the one midshipman would be running the log, and another
   might be recording it? The captain presumably can hear all that easily from a cabin, even in a frigate? (Maybe not
   with guns going but we can ignore that for now)").
   - The log goes over the stern, directly above the cabin. The mate of the watch cries "turn!" and the glass-holder
     "stop!" (Falconer, Bowditch: `chart-work.md` section 2), and the reading is reported to the officer of the
     watch and chalked on the log-board. So the captain below hears every heave.
   - The chart frame gains `log`: the master's last heave, `world.reckoned.log`, which comes every hour, after a tack
     or a wear, and when her speed changes by a knot (`dead-reckoning.ts`). It gives her speed to a tenth of a knot,
     with its time: "Making 5.4 knots, by the log at 10:42". A heave while drifting reads "Drifting 0.6 knots".
   - Below, each heave is also heard as a routine line in the words, with no pause: "The log, sir: five knots and
     four tenths." On deck nothing new is said.
   - The guns drowning it out are ignored for now (the user).
3. **The wind** stays as it is: as last seen on deck, by the rose, with its time. The three lines are kept together
   as one panel under the rose.
4. **On her reckoned position**, the course line already drawn for her, if there is one, is unchanged.
5. **Tests**:
   - the frame's `heading` and `log`, and that the log is the last heave, not her speed now;
   - the panel's words, as a pure function;
   - the chart's picture in the browser test, if one draws the chart.
6. Help (the chart topic) and the chart's player page.

### T154. A ship that has struck is said to have struck: in every answer about her, and in her label (at-your-peril-48, next) (the user's UAT, 2026-12-20)

The user, in UAT: "it's not longer clear in labels that a ship has struck, and the questions about whether she's struck
that I'm asking aren't properly answered. Any question about the status of a ship should include "surrendered" or
"struck" if that status is true - including just "what do you make of the [name]""

How it stands (the coordinator's reading of main at f5a9cf8):
- "What do you make of her?" (`makeOf` in `src/cli/deck.ts`) gives her bearing, range, course and speed, and her
  force. It never says she has struck.
- "What vessels are in sight?" (`sightAnswer`) already says ", struck" and ", our prize".
- "Has she struck?" (`ask_struck`, `readStruckQuestion`) comes with T148, which is staged and not yet on main. Its
  Jev verb waits on the Jev-only re-record.
- The labels: since strangers were named as our people know them (`strangers-as-they-close.md`), the deck page's,
  the chart's and the god view's labels show no sign of a struck ship. Find where it was lost, if it was ever there,
  and say so in the handoff.

The rule (the user): any answer about a ship's state says "struck" when she has struck. The coordinator's defaults:
1. **Said first.** In any answer about one ship, her state leads:
   - "The Vigilante has struck, sir. She bears..."
   - "The chasse-marée on the lee bow has struck, sir: our boat is on its way to her."
   - "The Marie-Jeanne is our prize, sir: Mr Lisle has her."

   This covers "what do you make of", "where is", "what is she doing", what sail she is under, the watch's course and
   speed, and "has she struck?". "Has she struck?" of one that has not is answered "No, sir: her colours are still
   flying", or "...she shows none" if she shows none.
2. **The states told:**
   - struck: colours down, not yet ours;
   - beaten: the umpires' ruling, in the exercises, said as "ruled beaten";
   - taken: our prize;
   - struck and run again, after T151, with 21: "She struck, sir, and is making sail".

   They are told only when our people would know: by her colours seen hauled down, by the report of her striking,
   or by our boat's word. A ship out of sight is told as last known: "She had struck when last seen, sir."
3. **The words the player may use** for the question: struck, surrendered, given up, hauled down her colours,
   "is she ours?". These need lexicon frames and Jev fixture lines, for the next Jev-only re-record.
4. **Labels.** On the deck page's mark, the chart's vessel mark and the god view's label, a struck ship shows
   "struck", and a prize "prize" ("B · struck", "the Vigilante · struck" with T150's letters). The god view's shows
   it in its own colour, as for the truth.
5. **Tests:** make-of of a struck escort and of a struck merchant; "has she struck?" yes and no; the label's text as
   a pure function in each page's words module; one play test asking about a ship before and after she strikes.
6. Help (the asking topic) and the first command's player page.

### T155. Our cutter ordered by signal or hail: sent a course and distance, sent to lie by a vessel, and on to a second prize (at-your-peril-21, after T151) (the user's UAT, 2026-12-20)

The user, in UAT: "I had the cutter take the deux freres and then made what I think would be a simple order: cutter go
west six cables and got back "not ours to order" which is wrong of course, and there's enough crew to man it, and take
the other merchant. The goal here is to have the cutter near the other merchant before I take it and I think signal
flags should work, but I'm also close enough to hail"

The journal is `journal/2026-12-21T04-28-56-first-command.jsonl` in the main checkout (seed 69910, real damage,
coordinated escorts, `--nerve`). It was played before T148 landed, so the model was still a tier.
- t 3043: "send the cutter to take deux freres" was carried out. At t 3213 she was taken, with five of the cutter's
  ten put aboard by Mr Lisle.
- t 3303.5: "signal the cutter to head w for six cables". Jev read steer_course at 0.49 and passed it to the model.
  The answer was "Officer of the watch: The cutter is not ours to order, sir." That is `answerFor` in
  `src/command/addressee.ts` for a vessel of kind "other", so `ParseContext.ours.boats` did not hold our cutter at
  that moment. It should have answered as for a boat, or better, signalled her.
- Two more lines in the same game for other tickets:
  - t 2905: "hail the deux freres and order her to strike" got "not ours to order". That is item 5 below.
  - t 2937.5: "has the deux freres struck?" was answered as "what do you make of" without her state. That is T154
    (48), already queued: use it as one of its tests.

The coordinator's defaults (the user may overrule them in UAT):
1. **The fault.** Find why our cutter, away with a prize officer's party, was not among our boats in the parse
   context, and mend it. Write a red test from this line, by `npx tsx src/cli/journal.ts replay` at t 3303.5.
2. **A course and a distance for the boat:** "signal the cutter to pull west six cables", "cutter, west six cables",
   "send the cutter six cables to the westward".
   - She pulls that course for that distance, then lies on her oars and waits for the next order.
   - By flags, she uses the boat's book of signals: "steer a course" with a distance, made as the prizes' "course and
     distance" is (`signalling-prizes.md`). The boat answers with her flag, as she does now.
3. **Lie by a vessel:** "send the cutter to lie by the Sainte-Anne", "cutter, close the Sainte-Anne and wait".
   - She pulls to about a cable from that vessel, on the side towards us, and lies on her oars there.
   - She keeps that place as the vessel moves, at the boat's pace, and waits.
   - When the vessel strikes, the boat boards her of herself if she has the men (item 4), and the first lieutenant
     says so. Otherwise she waits for the order.
   - Against a vessel that has not struck she never boards, and keeps out of musket shot of an escort.
4. **A second prize from the same boat** (the user: "there's enough crew to man it, and take the other merchant").
   - The boat may put a second prize crew aboard while she keeps enough men to pull back to the ship. The session
     proposes the numbers from `boats.ts` (T138) and `ships-boats.md`. A small merchant hove to may take a smaller
     crew than five.
   - If there are not enough men, the first lieutenant says so and offers to recall her for more.
5. **By hail when close enough, by flags when not.** Within hail range of the boat (the range `recalling-the-boat.md`
   uses), an order to her is hailed, and the first lieutenant says "Hailing the cutter, sir". Beyond it, it goes by
   flags as now. Anything that can be signalled can be hailed.
   - A hail to a vessel not ours, "hail the Deux Frères and order her to strike", is a summons. Within hail of a
     merchant it works as the warning shot does in `the-merchant-masters.md`: he strikes by his own dice, likelier
     close under our guns. Out of hail, or to an escort, the answer says why, not "not ours to order".
6. **The words** need lexicon frames and Jev fixture lines, for the next Jev-only re-record. Update help (boats and
   signals) and the first command's player page.
7. **Tests**: the replayed line; the course and distance by flags and by hail; lie by and board at the strike; the
   second prize with and without men enough; the summons by hail.

### T156. Her name read on her stern: by the officers' glass when she shows it, and by the captain's own (at-your-peril-ce, after T150) (the user's UAT, 2026-12-20)

The user, in UAT: "viewing ships from the rear from a reasonable distance should always give the name of the ship. So
when a ship shows her rear end, that should provide the name by announcement by 1st LT or someone. And by telescope,
the captain should get it himself."

How it stands: `NAME_READ` (`src/orders/known.ts`, T27) reads her name within 2 cables from the deck, from any
side, with no regard to her stern and no glass. The captain's glass (`study`, `src/orders/study.ts`) gives her course,
speed, sails and harm, but not her name.

The period (the coordinator, 2026-12-20; to add to `docs/references/identifying-a-ship.md`):
- British merchant ships had to show their name and port on the stern from the Registry Act of 1786: SOURCE TO
  CONFIRM; from memory, white or yellow letters at least four inches high on a black ground.
- Whether a French law of the 1790s required the same was not confirmed in this pass. The search reached the
  Convention's navigation act of 21 September 1793, but not its text. The game has assumed a name on the stern
  since T27.
- Men-of-war carried their names in larger carved or painted letters on the stern.

The coordinator's defaults (the user may overrule them in UAT):
1. **Only when she shows her stern.** Her stern faces us within 60° of dead astern of her: her quarter or her
   stern, not her beam or her bow.
2. **The ranges, by glass.** These are ESTIMATES: four-inch letters, the glass's power (`GLASS`, 8), a rolling deck.
   - A merchant or small craft: 3 cables.
   - A man-of-war, whose letters are larger: 5 cables.
   - In thick weather or failing light, the range falls with `clarity()`.
   - At night nobody reads her name unless she is lit and close aboard.
   - The old rule stays for close aboard: within a cable from any side.
3. **The officers read it.** The officer of the watch, or the first lieutenant at quarters, reads it with his glass
   once she shows her stern in range, and says so: "She's showing us her stern, sir: Sainte-Anne, of Saint-Malo."
   The port is told if the game knows it. Each ship is told once. A briefed escort's supposed name (T144) is
   confirmed by it.
4. **The captain reads it himself.** When the captain holds her in the middle of his glass (the study) in range with
   her stern shown:
   - the deck page shows her name in the glass;
   - the game names her at once, without waiting for the officer;
   - the line is "You read her name on her stern: the Sainte-Anne." Then no officer says it.
   - Below, or with no glass, he does not.
5. **Once read,** she is known by name everywhere, as now: her letter (T150) gives way to her name in the labels,
   and the officers use it.
6. **Tests:**
   - read at 3 cables stern-on and not beam-on;
   - not read at 4 cables from a merchant, and read at 4 cables from a man-of-war;
   - the captain's glass reads it before the officer;
   - fog shortens the range;
   - the play test of the first hour still names no French ship before she is known.
7. Help (the glass, and how ships are named) and the first command's player page.

### T157. The edge markers flicker again, a strange sail at the edge of sight (at-your-peril-ce, first, before T145's god-view half) (the user's UAT, 2026-12-20)

The user, in UAT: "I'm seeing a bunch of flickering labels again - so maybe that fix never landed or it was
ineffective, or there's a new bug?" Asked, they said:
- it is the edge markers, the ones for ships out of the picture;
- the text keeps changing, and markers blink on and off;
- "It appears like the strange sail was driving the mess - not totally clear what was happening b/c it was
  flickering rapidly but I think it was maybe strange sail at the edge of range or something? Not sure exactly."

T123's fix (`EdgeHold`, `tools/deck/src/edge-hold.ts`, 549b0874) is on main, and `main.ts` uses it. So either it
does not cover this case or something since has undone it. Candidates for the coordinator to rule out first:
- **A changing key.** A stranger's id, or the key EdgeHold is given, differs between frames: seen against last
  seen, the masthead against the deck, or the frame's id for a sail not known by name (T144, T133's stages). EdgeHold
  then sees two things, one going and one coming.
- **Changing words.** `nameOf` gives a different name from frame to frame for a sail at the edge of sight: "a strange
  sail", her rig, "the chasse-marée on the lee bow" (`quarterOf`, when another sail alike comes and goes). Or the
  words take the "last seen" form whenever `clarity()` dips under the line.
- **Seen and unseen.** A sail at the edge of sight goes in and out of the frame faster than EdgeHold's 1 s and 5 s,
  or comes back under a new key.

The fix:
1. **Reproduce it.** Use the user's game (seed 69910, `--nerve`, real damage; the journal is
   `journal/2026-12-21T04-28-56-first-command.jsonl`, and `--replay` from its command log if one is kept). Otherwise
   use a stranger held at the edge of sight in a test. Record the frames' marker words and keys over 30 s.
2. **Hold the words as well as the place.** A marker's words change at most once every 5 s, unless what changes is
   that she was made out further (a stage gained) or named. A sail whose sight comes and goes keeps one marker, as
   T123 meant.
3. **Tests:**
   - a stranger at the edge of sight for 60 s, sighted and lost at 2 Hz, shows one marker whose words change at most
     once in any 5 s;
   - the key is the same, seen or not;
   - two strangers alike, one coming and going, do not change the other's words faster than that.
4. Tell the coordinator the cause in a few plain lines, for the user.

### T158. Sending an officer to a group of guns: the order, the questions back, and an officer who is away (at-your-peril-48, after the bow chasers' debug) (the user's UAT, 2026-12-20)

The user, in UAT: "look at the recent command log problems with ordering mr lisle forward to steady the gun crews".

The journal is `journal/2026-12-21T04-28-56-first-command.jsonl` (seed 69910, `--nerve`, real damage; played before
T148, so the model was a tier). It took four lines to do it:
1. t 4840.5, "put Mr lisle foward at the guns". Jev read man_guns at 0.58, and the answer was "Beg pardon, sir: send
   men to the guns, or steady the people?". Nothing read "Mr Lisle" or "forward" (with its typo).
2. t 4845, "steady the people", meant as the answer. It was read afresh as rally with no group: "Which, sir? The
   forward guns, the guns in the waist, the after guns, the marines or the sail trimmers?". The question back had
   lost what the first line said: forward, and Mr Lisle.
3. t 4848.5, "forward guns", the answer to the first lieutenant's "Which, sir?". It was not taken as the answer:
   Jev read it afresh as shift_chasers at 0.48, and the answer was "Beg pardon, sir: shift the chase guns, or fire
   the chase guns?".
4. t 4853.5, "steady the forward guns". The lexicon read it, and the answer was "Aye aye, sir: Mr Lisle to the
   forward guns."
5. **And Mr Lisle was not aboard.** At t 3043 he went away in the cutter to take the Deux Frères, and at t 4860 the
   cutter was still away (`parties`: boat 5, prize 5). Yet the first lieutenant offered "Mr Lisle to the forward
   guns" at t 4365.5, and sent him at t 4853.5.

The coordinator's defaults:
1. **The order understood in one line.** These should all be read as "rally, by an officer, to the forward guns",
   with the officer named if one is: "put Mr Lisle forward at the guns", "send Mr Lisle forward", "Mr Lisle to the
   forward guns", "send an officer to steady the forward guns", "have Mr Lisle steady the bow guns". An officer named
   who is the one the first lieutenant would send makes no difference. If he names another officer who can go,
   that one goes. Allow for the common typos ("foward").
2. **A question back keeps what was said.** When a line is answered with a question, the answer to it is read with
   the first line's words. The options are the question's. The slots already read (the group, the officer) carry
   over, so "steady the people" after line 1 is "Mr Lisle to the forward guns".
3. **An answer to an officer's "Which, sir?" is an answer.** While a question with named choices is open, a line
   that names one of its choices ("forward guns", "the waist", "the marines") answers it before anything else
   reads it. This goes for every such question in the game, not only this one: find them all, and test each.
4. **An officer who is away is not sent.** The officer in a boat, in a prize, or wounded below is not offered or sent.
   The first lieutenant sends the next who can go (the master's mate, a midshipman), or says there is none: "Mr
   Lisle is away in the cutter, sir. I'll send Mr Hext." Find whether other orders also use an officer who is away
   (the boat's officer, the prize officer, the officer at the guns), and mend those too.
5. Lexicon frames and Jev fixture lines for the new words, for the next Jev-only re-record. Help: the remedies
   topic.
6. **Tests:** each line above replayed to the right answer; one test for each named-choice question answered by a
   bare choice; and Mr Lisle away not sent.

Two more lines in the same journal, for the coordinator to check after T148 (no work unless they still fail):
- t 3960.5: "yes" to "The chasse-marée ahead has struck, sir! Send the cutter, and Mr Lisle will take possession of
  her." That is not a question, so "yes" went to the model.
- t 4751.5: "wet the sails" was not understood. It was built after that game (T137).

### T159. "Run the guns in" rolls them in; "secure the guns" lashes them (at-your-peril-48, after T158) (the user's UAT, 2026-12-20)

48's bow-chaser debug found that "run the guns in" is read as "secure the guns", the nearest order the game has.
Securing houses the guns and stands the crews down, including the bow chasers. The user: "Run in the guns just means
roll them in. Secure the guns means lash them."

The coordinator's defaults:
1. **"Run the guns in"** (and "run in the starboard guns", "run in the bow chasers") hauls the guns in from their
   ports. They stay cast loose, loaded if they were loaded, with the crews at them, as for loading or closing the
   ports. The answer is "Run in the guns, aye aye, sir", with the report "Guns run in, sir."
2. **"Run out"** brings them back to the ports in the time running out takes now, with no casting loose and no
   loading.
3. **"Secure the guns"** stays as it is: housed and lashed, the crews stood down.
4. **The chasers** at the bow or stern ports run in and out the same way.
5. **Tests:** run in, then run out, is quick and the guns stay loaded; secure, then run out, casts loose first;
   "run the guns in" is no longer read as secure. Lexicon frames and Jev fixture lines (the run_in verb) for the
   re-record. Help (guns).

### T160. A sail plan ordered is the master's to keep: fighting sail and the like leave him the sails (at-your-peril-4b, before T141) (the user's UAT, 2026-12-20)

The user, in UAT: "set fighting sails command or anything similar should not cede sails from the master: he should
continue to adjust based on points of sail etc."

How it stands: "fighting sail" (T125, `landsman.ts`; "up courses", `lexicon.ts`), like any sail plan the captain
names, takes the sails from the master. `conOf` (`src/orders/con.ts`) gives him the sails only under a speed,
station, carry-sail or the other works listed there, so he says "The sails are yours, sir" and stops shifting sail as
the wind and her point of sail change. T137's question at half a mile, and its follow-up, already keep a ceiling of
fighting sail for station keeping (`sailAtAnEnd`, `speed-keeper.ts`).

The coordinator's defaults (the user may overrule them in UAT):
1. **A named sail plan is a ceiling the master works under.** "Fighting sail", "up courses", "topsails",
   "reefed topsails", "plain sail", "all plain sail" and the class's other named plans become the master's sail
   work: carry what serves her point of sail and the wind, up to that plan and no more.
   - He keeps the con of the sails, and says "Fighting sail, aye aye, sir. I have the sails."
   - He trims and braces as she comes round. He sets or takes in staysails, the spanker and the jibs by her point of
     sail, as he does under "all she'll bear".
   - He reefs or takes in below the ceiling if the wind rises.
   - He never sets above it: under fighting sail the courses stay up and the topgallants in unless the captain lets
     them fall.
2. **The speed and station orders** take the ceiling as their own while it stands, as T137 already does for station.
3. **A single sail ordered** ("set the fore course", "take in the jib") is still the captain's hand on that sail. The
   master keeps the rest, and leaves that sail as ordered until the captain names a plan again or gives him the
   sails. The con words say so: "The fore course is yours, sir; I keep the rest."
4. **"Carry on" or "the sails are yours, master"** with no plan gives him "all she'll bear" as now.
5. **Tests:**
   - fighting sail, then a turn from close-hauled to running: he shifts sail, and the courses stay up;
   - topsails in a rising wind: he reefs;
   - a single sail ordered is left alone;
   - the con words;
   - the first command's plans measured before and after (the ruse and straight plans, 20 seeds), and golden.
6. Help (sails, the con) and `docs/player/` sails page; `the-con.md`'s "As built".

### T161. "What do you make of her?" of a man-of-war says what she last fired and at what (at-your-peril-48, with T154's remainder) (the user's UAT, 2026-12-20)

The user, in UAT: ""what do you make of the vigilante" (or warship) should include what shot she has last fired and
where she was aiming."

How it stands: `makeOf` (`src/cli/deck.ts`) gives her bearing, range, course and speed and her force. With T154, her
state comes first (struck, beaten, a prize). It says nothing of her guns.

The coordinator's defaults (the user may overrule them in UAT):
1. **Her last fire, after her state and before her bearing,** for any vessel that has fired in the last ten minutes:
   - "She fired her larboard broadside forty seconds ago, sir: chain, at our rigging."
   - "She's firing her bow chaser at the Marie-Jeanne, sir: round shot, falling short."
   - "She last fired four minutes ago, sir: round shot at our hull."
   - None in ten minutes: "She has not fired these ten minutes, sir."
2. **Only what our people could tell**, as T154's states and `seen.ts` already do:
   - **The shot,** by the sound of it and by what it does. Round shot holes the hull and throws up single splashes.
     Grape and canister throw a spray of small splashes and come only close. Chain and bar shot whirr and cut the
     rigging. A shot nobody saw land is told as "her guns" without the kind.
   - **Her aim,** high or low, from where her shot struck or fell: our rigging, our hull, short, over, or another
     vessel named.
   - **Which side or chaser,** if our people saw the smoke.
   - **Out of sight, or too far to tell:** "She fired a minute ago, sir; I couldn't see at what."
3. **The same words** in "what is she doing?" and "how is she firing?". Also in the study's label if room allows,
   as one short line: "chain, high, 40 s ago".
4. **Tests:** the Vigilante firing chain at our rigging, then round shot at our hull; firing at a merchant of ours;
   not fired for ten minutes; out of sight. Help (asking) and the player page.

### T162. A compass letter alone is a course: "N" is north, never "no" (at-your-peril-48, before T158) (the user's UAT, 2026-12-20)

The user, in UAT: "the single letter "N" was taken by the master maybe as "no" but it should always mean "North"".

The journal is `journal/2026-12-21T04-28-56-first-command.jsonl`. "N" was typed four times:
- At t 4142 and 5001.5 it steered north.
- At t 4515 and 5185.5 a yes-or-no question was open, so it was taken as "no". One was the first lieutenant's "Shall I
  give him six of the hands to spare?". The other was the master's: "No need now, sir: she's clear of it."

"n" is a no in `YES_NO` and `CONFIRM_NO` (`src/cli/session.ts`) and in `replies.ts`. The same trouble waits for
"S": a bare "s" is the status shortcut at sea (`SESSION_COMMANDS`, `help.ts`), so it can never steer south.

The coordinator's defaults (the user may overrule them in UAT):
1. **At sea, a compass letter alone is always a course.** "N", "S", "E" and "W", in either case, steer that way,
   whatever question is open. The question stays open, and is asked again if it would have been.
2. **"n" is no longer a no** at sea. "no", "nay" and "no sir" are. "y" stays a yes, since no course is spelled "y".
3. **"s" is no longer the status shortcut.** "status" and "st" are, and F-key status on the deck page if it has
   one. Help and the player guide say so, and say that a compass letter alone is a course.
4. **Out of the game,** at the prompts after the day where no course can be given (`TOMORROW_WORDS`,
   `SECURE_WORDS`), "n" may stay a no.
5. **Tests:** "N" with a question open steers north and leaves the question open; "S" at sea steers south; "st"
   gives the status; replay the user's two lines.

### T163. The holes drawn in her side and the harm the glass reports agree (at-your-peril-75, after T152 and T153 land) (the user's UAT, 2026-12-20)

The user, in UAT: "I'm using the telescope on the vigilante and can see her hull has been hit but "no harm to be seen"
is indicated. Maybe this is accurate and those balls didn't penetrate?"

Why (the coordinator's reading of main): the page and the study use two different rules.
- **The page draws a hole** (`tools/deck/src/holes.ts`, T17) for every strike on her hull that the frame shows,
  within `HOLE_SEEN`, 1,800 m (about 10 cables). That includes a ball that glanced off (`falls`' kind "strike"
  with any part).
- **The study's harm** (`herHarm` in `src/orders/seen.ts`, read by `study.ts`) counts her hull hit only for a ball
  that went through or lodged ("A glancing ball leaves no hole to be seen"). It counts none at all beyond
  `HOLES_SEEN_RANGE`, 3 cables, glass or no glass.
- So between 3 and 10 cables, or for balls that glanced, the glass shows holes and the words say "no harm to be seen".

The coordinator's defaults (the user may overrule them in UAT):
1. **One rule for what can be seen of her side,** in one place in `src/`, read by both the frame and `herHarm`:
   - by the glass (the study, and the deck page's glass), about 6 cables (ESTIMATE, between the two now);
   - by eye, the first lieutenant's reports without his glass, 3 cables as now.

   The page draws a hole only where the study could see one.
2. **A ball that glanced off** is drawn as a scar, a pale scrape on her paint, not a hole. The study says so: "her
   side scored where shot glanced off". Balls that went through or lodged are holes: "hulled", as now. The user's
   guess is part of the answer: some of those balls did not go in.
3. **The words** read the count as now (hulled, hulled often), adding the glanced line only when no ball went in.
4. **Tests:**
   - a ball through at 5 cables is a hole on the page and "hulled" in the study;
   - one glancing off is a scar and "scored";
   - at 8 cables neither shows;
   - the deck browser test's holes still pass.

   Update the help on the glass (what the study tells).

### T164. The Vigilante lies stalled while we rake her from astern (at-your-peril-21, before T155) (the user's UAT, 2026-12-20)

The user, in UAT: "the vigilante is performing atrociously, show me her fantail and not even trying to turn to avoid
it. This seems bad."

The journal is `journal/2026-12-21T04-28-56-first-command.jsonl` (seed 69910, real damage, coordinated escorts,
`--nerve`). The wind was from 200°, 7.2 to 7.5 knots.
- t 4740 to 4980: the Vigilante steered 297° to 316° at 3.3 to 4.2 knots, with the Pelican on her larboard side
  (-68° to -98°), 800 m closing to 430 m.
- t 5039.5: she raked us across the bow (the master's warning), and signalled her convoy at 5040.5.
- t 5040 to 5340 (five minutes):
  - Her head came to 254° to 258°, about 55° off the wind, and her way fell from 2.6 to 0.7 knots.
  - The Pelican came round onto her quarter and then astern: -117°, -142°, -162°, then 171° off her head, at 266 to
    281 m.
  - We fired into her stern again and again. She never turned.

Find out why, and mend it:
1. **Her state.** Get it from the replay or a test at this seed: her sails and plan, her rigging (braces cut and
   `keepFull`'s holding off, T128), her rudder, her nerve (`--nerve`: groups broken, her captain down, T139 part 4),
   and her captain's plan and rule of the moment.
2. **Why she lay there.** Was she in irons, pinched up by full-and-by with braces cut, waiting on a rule, or unable
   to turn at 0.7 knots? A ship stalled with an enemy on her quarter should wear, back a headsail or box her off to
   bring her broadside round, or at least fall off to gather way. Her captain's coded rules already turn a
   broadside to an enemy unborne for 30 s (`captain-by-the-labels.md`): why did that not happen in five minutes?
3. **Mend** the cause, with a test from this game: the Vigilante with the sloop astern of her within three cables
   turns to bring a broadside to bear, or gathers way to, within a minute, unless she truly cannot (no sail she can
   set, rudder gone), in which case the god view says why.
4. **Measure** the first command's plans before and after (20 seeds each, real damage and nerve), and say what it
   costs the player.
5. Tell the coordinator the cause in a few plain lines, for the user.

### T165. The ribbon shows the course aimed for under full and by and the master's steering, in the master's own colour (at-your-peril-75, with T163) (the user's UAT, 2026-12-20)

The user, in UAT: "full and by command does not show the intended heading as an open triangle at the top. Possibly
when the master is controlling heading the open triangle should be a different color instead of yellow?"

How it stands: the frame's `own.course` (`courseOf` in `src/present/captain-frame.ts`) carries a course only when
the helm is given a compass course and the master is not steering by eye (`BY_EYE`). So the ribbon draws no hollow
caret under full and by, by the wind, keeping station, chasing, intercepting or laying a vessel aboard
(`drawRibbon` in `tools/deck/src/main.ts`).

The coordinator's defaults (the user may overrule them in UAT):
1. **A course mark whenever she is steered for a heading.**
   - A compass course: as now.
   - Full and by, or by the wind: the heading the helm is aiming for now, the wind's direction and the angle she
     lies at. It moves with the wind.
   - The master's own steering (station, a chase, an intercept, alongside, under way, the course held off for cut
     braces): the heading he is steering for at that moment.
   - Hove to, at anchor or in irons: none.
2. **Whose it is, by colour.**
   - The captain's compass course keeps the hollow caret in its present colour.
   - Any heading the master chooses is a hollow caret in a second colour that stands apart from the gold of her
     head: a pale blue, for instance.
   - Full and by counts as the master's, since he chooses the heading.
3. **A word with it.** Under the master's caret, a short word says what he steers by: "full and by", "station",
   "chase", "alongside". The pinned form at the ribbon's end says the same ("◀ master: full and by").
4. **The frame** gains `courseBy: "captain" | "master"` and a short `steering` word beside `course`. Tests that build
   an `OwnShip` by hand may need them.
5. **Tests:** the frame under full and by, a compass course, station and hove to; the ribbon's mark and word as a
   pure function; the browser test's ribbon check. Help (the deck topic).

### T166. The chart pans with the right button in any tool (at-your-peril-75, with T163 and T165) (the user's UAT, 2026-12-20)

The user, in UAT: "In chart mode, right click should also move /pan the map even if in another mode. Move mode means
left click also pans/moves."

How it stands (`tools/deck/src/chart-view.ts`, the constructor's pointer handlers): any button's press goes to the
tool in hand. Under the eraser it rubs out, under the fix it fixes, under the rule it rules, and only under Move does a
drag pan. The browser's menu comes up on a right click.

The fix:
1. **A right-button drag pans the chart in every tool:** Move, Rule, Eraser and Fix. A middle-button drag pans too.
   It never rubs out, rules or fixes. The browser's menu is kept off the chart canvas.
2. **The left button** does the tool's work as now. Under Move it pans, as now.
3. The eraser's hover and cursor are not disturbed by a right drag, and come back when it ends.
4. **Tests:** the pointer logic as a pure function if it can be pulled out (button, tool, giving pan, rule, erase or
   fix); a right drag under the eraser pans in the deck browser test and erases nothing. Help (the chart topic) and
   the chart's player page: "Drag with the right button to move the chart, whatever tool is in hand."

### T167. A boat under oars is drawn with her oars out (at-your-peril-75, after T166) (the user's UAT, 2026-12-20)

The user, in UAT: "Jolly boat shows no sail apparently while at sea - not sure if it's consistent or just right now
(the cutter was showing sails)".

What the journal shows (`journal/2026-12-21T04-28-56-first-command.jsonl`, t 5854 to 6420): the jolly boat was sent
to take possession of the Vigilante, which lay nearly dead to windward. The wind was from 200°, and the boat steered
220° to 224° at 1.5 knots under bare poles. That is right: she was pulling to windward under oars, where no sail would
draw. But nothing on the page says she is pulling, so it looks like a fault. The deck page draws no oars
(`tools/deck/src`).

The coordinator's defaults:
1. **The frame says how a boat goes:** under sail, under oars, or lying on her oars (adrift or waiting). It is read
   from the engine's boat state, as the god view does.
2. **The deck page draws her oars out** while she is pulled, five or six a side for a cutter and fewer for a jolly
   boat. They sweep slowly at the stroke's pace, and lie still when she lies on her oars. Her mast and sail are
   drawn only while she sails. The god view's label says "under oars" or "under sail".
3. **Tests:** the frame's word for a boat pulling, sailing and waiting; the oars in the deck's browser picture for a
   boat pulling. Help (the deck topic): "A boat pulling to windward shows her oars, not her sail."

### T168. Her boat seen coming across: the hail to send her captain shown and reported (at-your-peril-75, after T167) (the user's UAT, 2026-12-20)

The user, in UAT, hailed the struck Furet to send her captain across. They waited about eight minutes with nothing
reported or drawn, until "the Furet is ours". The user: "Ticket it but with some abstraction: we don't actually need
to touch the jolly boat she sends across - she puts it in the water it sails near us, waits 30 seconds and then sails
back, and once across can disappear back onto the boat."

How it stands: her boat is timed, not a vessel (`src/orders/her-boat.ts`, T62). The phases are lowering (`LOWER_S`,
180 s), across at `PULL_MS` (1.2 m/s), changing (`CHANGE_S`, 120 s) and back. Only the last makes an event,
`PrizeBoarded`.

The user's direction, with the coordinator's defaults:
1. **Drawn, not a vessel.** Her boat stays an abstraction: no collision and no orders. It is never ours to touch or
   to signal, and it is not in the parser's vessels.
   - The frame carries her boat while it is in the water: where it is now, worked out from the phase and its timing.
   - The deck page and the god view draw it, a small boat under oars (T167's oars).
2. **The path.** She appears in the water at her side, then pulls across to about 30 m off our lee quarter. She lies
   there 30 seconds (`CHANGE_S` becomes 30), pulls back, and is gone when she reaches her side again.
3. **The reports.** The officer of the watch, routine, no pause:
   - lowering: "The Furet's getting her boat in the water, sir."
   - across: "Her boat's pulling across, sir."
   - alongside: "Her boat's alongside, sir: her captain's coming up the side with his papers."
   - away: "Mr Hext is away to her with five men."
   - Then "The Furet is ours" as now.
4. **`status`** says where it stands while it is under way ("the Furet's boat: alongside").
5. **Tests:** the frame's position along each phase; the events in order; the 30 s alongside; the time in all (about
   3 + 2 + 0.5 + 2 minutes at 120 m). The deck browser test sees the boat. Help (prizes).

### T169. Every written order closes "at your peril" (at-your-peril-48) (the user's UAT, 2026-12-20)

The user, in UAT: "in the mini-game after first-command, the next order is missing "at your peril" directions. I think
every order that would have had these words should have them, because the game is named for them. It seems this
letter for secret service would traditionally carry that instruction?"

What the period did:
- The commission ends with the full formula: "Hereof nor you nor any of you may fail as you will answer the contrary
  at your peril. And for so doing this shall be your Warrant."
- Orders from the Admiralty conventionally ended "For which this shall be your Order".
- Flag officers' and commodores' orders often carried the same warning. For example, Keppel's order to his captains at
  Tetuan Bay, 1749, ends that they must not fail in it "as you will answer the contrary at your peril" (Navy Records
  Society vol. 77). So the words belong in any written order, and the game is named for them.

Where the game has it now:
- It already ends:
  - the commission and the first command's orders (`src/exercise/intro.ts`);
  - the trials' orders (`src/exercise/orders.ts`);
  - the anchorage's orders (`src/cli/anchorage-level.ts`);
  - d'Auvergne's landing and pickup orders (`src/cli/landing-level.ts`).
- It is missing from:
  - the Admiralty's orders to proceed to Jersey on a particular service (`src/exercise/interlude.ts`, the flagship
    scene, "Your orders"; also kept in the papers). This is the one the user saw.
  - the raid's orders, d'Auvergne's or Sir Sidney Smith's (`src/cli/raid-level.ts`).

The coordinator's defaults:
1. **Every written order closes with the warning.** That covers the Admiralty's, an admiral's, a commodore's and
   d'Auvergne's, in a level or in a scene.
   - Orders already in the papers are shown with it too, since they are made from the same text.
   - Letters keep their own close and take no warning: the Secretary's "I am commanded by their Lordships", the Port
     Admiral's, and private letters.
2. **The wording:**
   - An Admiralty or flag order: "Hereof you are not to fail, as you will answer the contrary at your peril. For which
     this shall be your order." (as `intro.ts` has it).
   - A senior officer's order on the spot (d'Auvergne, Sir Sidney Smith): "Hereof nor you nor any of you may fail, as
     you will answer the contrary at your peril." (as the landing's has it).
   - The Jersey order keeps "and to keep the whole of it secret".
3. **A test** gathers every level's written orders and every scene beat titled as orders, and checks that each ends
   with "at your peril" or carries it before its date line. A new level then cannot leave it out. No help change.

### T170. The Jersey service's nights: a landing window at the new moon set by the friends ashore, and the pickup at the half moon (at-your-peril-ce, after T156) (the user's UAT and interview, 2026-12-20)

The user, in UAT: "the Jersey instructions talk about landing on a dark night or a week later at half-moon. This seems
wrong. I think the arrangement would sensibly have been: arrive one day before the new moon, and try to land the
party. Our allies in france will be there for 3 nights or four if they can manage it. You must land in response to
their signal on a night when they are there and able to receive your supernumaries. You'll then pick them up a day
before the half-moon, waiting up to 3 days if they fail to arrive."

**The coordinator's check against the game's own almanac** (`src/core/sky.ts`, Erquy, 1796, UTC):
- New moon is 29 November. On the nights of the 28th to 1 December the moon sets between 16:03 and 17:48, at or soon
  after sunset (16:17), so they are dark all night.
- The half moon is 7 December. The moon sets at 22:45 on the 6th, 23:54 on the 7th, 01:04 on the 8th and 02:16 on the
  9th; dawn is about 07:00. Each pickup night is moonlit until moonset and dark after it.
- Spring tides come at the new moon: a very large range, hard streams off the cape and a quarter mile of sand at low
  water. Neap tides come at the half moon. So the landing faces the hard tides and the pickup the easy ones.
- What the game has now is wrong in one respect. The captain chooses the landing night in his cabin at Gorey
  (`council` in `src/exercise/jersey.ts`, `service.night` "dark" or "half-moon"), but the friends ashore cannot know
  which night he chose. In the user's arrangement their correspondence sets the window and the signal decides the
  night.

**The user's decisions:**
1. **d'Auvergne's arrangement** (`jersey` in `jersey.ts`, rewritten in his voice):
   - Be on the coast, out of sight of the land, by the evening of the 28th, the night before the new moon.
   - Our friends will come down to the cove for three nights, four if they can: the 28th, 29th and 30th, and the 1st
     if they can.
   - Land only on their signal (three flashes, answered by one light, as now), on a night when they are there to
     receive the passengers.
   - Come back for them on the 6th, a day before the half moon, and wait up to three nights more if they are not
     there.
   - The landing orders (`src/cli/landing-level.ts`) and the pickup orders say the same, with dates.
2. **The nights are designed, not drawn,** so the landing cannot fail unless the captain failed to take a fair risk:
   - **The 28th:** the friends signal, but the wind and sea are too rough for the boat. If the captain forces it, the
     boat is likely to capsize in the surf and the gold goes into the sea. The boat's crew and the passengers are got
     out. That is a failure at home, a secret one: the level may be retried, but a career that goes on carries lowered
     standing and whispered consequences (d'Auvergne's regard, Sir Edmund told privately, nothing in the Gazette).
   - **The 29th, the new moon:** feasible but not a flat calm. This is the night to land. If the captain does not
     send the boat, it is on him.
   - **The 30th:** a gale. The ship cannot close the coast at all, and the landing has failed.
   - The design intends the landing on the new moon itself; the 28th and the 30th exist to be refused or to be
     impossible.
3. **The pickup:** the shore party always returns and shows its light, from the 6th, if the ship is there to see it.
   Waiting runs to the 9th, the moon setting later each night, so the boat goes in after moonset.
4. **The week varies with the landing date,** from the landing to the 6th (`the-week.md`, `src/exercise/week*.ts`).
   With the landing on the 29th, the week runs from the 30th to the 6th.
5. **The cabin council's choice of night goes.** In its place the master warns of the spring tides, and the captain
   chooses:
   - the boat in on the flood near high water, safer for the boat but perhaps in the last of the dusk; or
   - in the full dark of the middle watch, whatever the tide.

   This bears on the 29th's landing. "The night" beat of `council` is rewritten; `service.night` becomes the hour
   chosen. Saved careers holding "half-moon" are read as the tide choice.
6. **The words:** the passengers are "supernumeraries" in the ship's books ("borne as supernumeraries for victuals")
   and "the persons embarked with you" in the orders. The master may use the word.
7. **Tests:**
   - each night's weather and what happens to a boat sent (the 28th's capsize likely, not certain, by the world's seed);
   - the 30th's gale keeping her off;
   - the pickup light shown from the 6th to the 9th;
   - the week's length from each landing date;
   - the council's new choice;
   - the old saves read.
   - The career transcript tests are updated.
   - Update help and the player guide where the service is described, and `a-particular-service.md` and
     `night-and-boats.md`, which give the old nights.

### T171. The lugger fights as the weatherly one: she supports the brig, and when the brig strikes she flees or fights a running battle to windward with chain (at-your-peril-21, after T155 and after T141 reaches main) (the user, 2026-12-21)

Since T141 part 2, the escorts' brigs lie six points and the lugger weathers them in forces 3 and 4. The user
explained why that matters: "the lugger should be the weatherly one of the escort, which shapes the tactics." Now the
lugger's captain should fight like it. The user: "when the brig is fighting, the lugger should be trying to support
the brig; if the brig has struck, the lugger should try to flee or fight a running weatherly upwind battle firing
chain."

How it stands:
- Under the commodore's orders (T71, `the-escorts-together.md`, `Consort` in `src/orders/captain.ts`), the brig holds
  the enemy's broadside and the lugger rakes her from her quarter.
- "When one strikes, the other fights on alone by the rules as now." Nothing uses the lugger's weatherliness.

The user's direction, with the coordinator's defaults:
1. **While the brig fights, the lugger supports her.** She keeps her part of raking the sloop's quarter, but her aim is
   the brig's survival.
   - When the sloop closes the brig to rake or board her, the lugger comes down to draw the sloop off: she crosses her
     bows or rakes her stern.
   - She keeps to windward of the fight where she can, so that she always has the choice to come down or haul off.
   - Measure how often the lugger is within supporting range (say 4 cables of the brig) before and after.
2. **When the brig has struck, the lugger runs to windward** (the user, 2026-12-21, by the coordinator; it replaces a
   choice between fleeing and a running battle with chain): "The core principle is keep the physics and tactics as
   realistic as possible. The lugger will run and her best tactic is to run upwind, and fire ball at the chasing ship at
   the rigging and sails, while trying to stay as far away as possible. Because she can beat upwind and hold higher into
   the wind, she can get away upwind, and the sloop would need to fall back out of range of her guns. The best hope would
   be to use the carronades with chain if the sloop were able to engage early, but likely the lugger will escape if she
   is not hunted before the vigilante."
   - She beats away, as far off as she can get, and does not linger at a chosen distance to fight.
   - Round shot laid high at the sloop's rigging and sails while the sloop is within range. Only the guns that truly
     bear fire; a yaw to bring more to bear costs her the ground it really costs.
   - The two-cable rule for chain (T105) stands for every ship.
   - She never runs to leeward of the sloop, unless she is crippled.
   - No tuning toward a wanted escape rate: what comes out is reported.
   - Par stays as it is ("Keep par; measure first"): an escaped lugger is a success below par.
3. **Alone, with the brig still fighting** (separated from him, or under `--escorts as-now`), she uses the wind gauge
   rather than standing to fight broadside to broadside.
4. **Our officers see it:**
   - The first lieutenant: "The lugger's hauling her wind, sir: she means to keep the weather gauge of us."
   - The first lieutenant, when she comes down to draw us off the brig: "The Furet's coming down on us, sir: I take it she
     means to draw us off the Vigilante." Once each time she does it, and not again within half an hour (ESTIMATE; at ten minutes he
     said it nine times in the demo's fight), nor once she comes to board us.
   - The master's warning of a rake covers any enemy able to rake us, not only the ship we fight (the coordinator,
     2026-12-21): named; not one struck, not cleared for action, or with no gun left to serve on the side that bears. From
     her he offers no turn that would lay us open to the ship we fight: he only warns. From the ship we fight he offers the
     turn still, and says what it costs: "Shall we alter course eight points to starboard? But it opens our stern to the
     Furet, sir." The other turn is never the safer: the two are opposite headings, so she would rake us on it too, by the
     other end.
   - Her fire at our rigging, by the first lieutenant as he tells any change of an enemy's shot or aim (T106).
   - The god view shows her plan as it shows the others'.
5. **Measure and tests:**
   - The first command over 20 seeds, both plans, real damage and nerve, before and after. Report wins, par, our men
     out, the lugger escaped or taken, and the time to beat both escorts.
   - Expect sinking the lugger first to come out the better order: the brig, at six points, can't get away from the
     Pelican.
   - Tests: the lugger supporting the brig at the sloop's close approach; her run
     when he strikes; ball laid high as she runs, never chain; never to leeward unless crippled.
   - Re-tune any seeded tests that move, with the seeds recorded. Update help (first-command) and
     `the-escorts-together.md`.

**Built 2026-12-21** (cheer-doubt), and measured on T141's hulls, before T177 and after it
(`docs/review/lugger-first-measure.md`). The brig first, the lugger gets away in 13 to 17 games of 20; the lugger first with
round shot, par at 19 and then 15 of 20. So the demo hunts the lugger first (the coordinator's decision); its seed and par are
as they were.

Decided here (cheer-doubt, 2026-12-21), for the user to overrule:
- **She does not yaw to fire** as she runs. The user has her stay as far off as she can, and a yaw loses ground.
- **She has stern chasers:** her aftermost pair of long 6s, shifted to the stern when she runs with the sloop astern, in
  about 2½ minutes, and then off her broadside (`docs/design/chasers.md`). The evidence is one direct account, James's of
  the *Revanche* in 1798; a museum model of a small lugger shows no stern ports (`docs/references/chase-guns.md`). Between
  the stern guns' arc and the broadside's, about 25 to 45 degrees off her stern, nothing of hers bears.
- **She does not come back** once she runs, look for a sloop lost to sight, or try for a prize, unless the sloop is
  beaten.
- **Alone, "using the wind gauge"** is keeping to windward of the sloop, outside her carronades and within the lugger's
  own long shot, firing as any careful captain does. She does not run while the brig fights: that would desert him.
- **The sloop presses the brig** when she is within a cable and a half of him, or in a raking position within her
  carronades' reach, as the lugger sees them. The lugger then stands to rake her, though the broadside is turned on
  her, until a fifth of her own people are out.
- **Her station is the sloop's weather quarter,** in place of the quarter away from the brig (T71), where one quarter
  lies clearly to windward: from there she can come down or haul off. She may then be on the brig's side, and the sloop's
  one broadside can bear on both.
- **No bold or careful draw:** with one behaviour there is nothing for it to choose.
- **Silent guns do not call her back:** an escort takes a sloop who has not fired for five minutes for beaten, and closes
  to board; the lugger to windward does not.

Found, and waiting for the user (2026-12-21): **the lugger hunted first never considers standing off to windward.** While
the brig is unbeaten and in her sight she counts as supporting him, and the rule for running or keeping the weather gauge
gives nothing (`windwardChoice`); being the one attacked is no exception. What she has instead, at six seeds of the
lugger-first plan (1, 2, 3, 4, 6 and 7), while within 900 m of the sloop:
- She hauls off when the sloop's broadside bears on her within about four cables (T71's rule, which does not aim for the
  weather gauge). In 52 minutes of hauling off the range opened in 18.
- The brig's recall was flying for part of the fight at five of the six.
- At four of the six she was never to windward of the sloop. The sloop comes down on the escorts with the wind, so to
  stand off to windward she would first have to beat past her.

The question: hunted first, should she stand off to windward and leave the brig to come up, or stay by him? Standing off
leaves him alone with the sloop for a while. Nothing is changed for it.

### T172. Four faults found by the performance survey: a profile case that runs out of memory, a deck browser test red on main, and two sail tables out of step with the engine (owners below) (found by at-your-peril-9a's survey, 2026-12-21)

The memory and speed survey (`docs/review/performance-survey.md`, from `worktrees/perf-survey`) found four faults
outside its own work. None of them is a crash in play. Each makes a tool or a check say something untrue.

1. **`./scripts/test.sh profile first-command-real` runs out of memory.** After about 70 s it stops with "JavaScript
   heap out of memory" at 2.2 GB, with or without the profiler. `profile` with no case named runs this case too, so
   it fails the same way.
   - Find what grows. Most likely the profile script keeps every frame or event of a long real-damage game; the game
     itself, played by the tests, does not grow like this.
   - Mend it so the case finishes under 1 GB, and add the case to whatever check runs the profile script's cases.
   - Owner: `worktrees/perf-survey` (at-your-peril-9a), after its phase 1, since it is in the engine's profiling.
2. **The deck's browser test fails on `main`.** `./scripts/test.sh deck` fails 1 of 49 tests at 9352a01, twice, once
   on a quiet machine: "shows the wind dial by the binnacle ..." (`test/deck/e2e.test.ts:138`) expects the ribbon's
   course mark to be the captain's after a compass course, and reads the master's.
   - T165 (the master's own colour for the course mark under full and by and his own steering) is the likely change.
     Either the mark is wrongly given to the master after a plain compass course, which is a fault in the page, or the
     test's order now leaves the master steering, which is a fault in the test. Find which, and say which in the
     landing.
   - The browser tests are outside the suite, so staging cannot catch this. A session that changes `tools/deck` runs
     `./scripts/test.sh deck` before landing.
   - Owner: `worktrees/perf-survey` after item 1, unless the user names another.
3. **The cutter's committed sail table is stale.** Regenerated from `main`, 91 of its ladders in forces 4 to 11 differ
   (18 of them in which sails are spilled), besides the light-airs cells already known to be wrong (T136, "the cutter
   open").
   - `test/trials/sail-table.test.ts` did not notice, because the table's fingerprint covers the class's figures but
     not the engine's code. A change to the step (T50's rudder drag, T136's light-air start) leaves every table
     looking current.
   - Regenerate the cutter's table, and say in the landing what the master's speed keeping in the boat trial does
     differently.
   - Give the fingerprint a version for the engine: a constant in `src/trials/sail-table.ts` that a change to the step
     bumps by hand, named in the handoff entry for the step. A hash of the engine's source is too eager; every
     refactor would make all tables stale. (Moved to T173 part 3, which lands it with the quicker tables before this
     round.)
   - Owner: `worktrees/recalibrate` (at-your-peril-4b), with the sail tables it is regenerating now.
4. **A whole regeneration of the Apollo changes all 550 of her force 1 and 2 ladders,** 344 of them in which sails are
   spilled. T136 part 1 changed the speed her light-air trials start from (0.5 kn) and regenerated the plans' cells,
   but kept the old ladders.
   - So the table on `main` holds force 1 and 2 ladders that the current engine would not make. The master keeping a
     speed in light airs reads them.
   - Regenerate the force 1 and 2 ladders of every class whose plans T136 part 1 regenerated: the Apollo, the Thames,
     the chasse-marée and the gun-brig. Do the Albatross and the lugger with T141. Check whether `--light` regenerates
     the ladders too; if it does not, make it.
   - Run the keeper bench in light airs (`./scripts/test.sh keeper --wind 3`) before and after, and report it.
   - **Items 3 and 4 done 2026-12-22** (handoff log, "T172 items 3 and 4").
   - Owner: `worktrees/recalibrate`, after T141 lands, in the same round as item 3. Both wait for T173 part 3 (fast
     light-air trials, the user's choice) to reach main, so that one regeneration of every class serves all three.

The survey's ranked improvements (one gate for heavy jobs, fight measures in parallel, smaller worker heaps, quicker
sail tables, a second round on the step) wait on the user's interview with at-your-peril-9a, and become tickets from
its answers.

### T173. The machine's work made lighter: one gate for heavy jobs, smaller test workers, quicker sail tables, fight measures in parallel, a quicker step (at-your-peril-9a in `worktrees/perf-survey`, in the order below) (the user's interview with at-your-peril-9a, 2026-12-21)

The performance survey (`docs/review/performance-survey.md`) found that nothing on dev-1 was killed for memory. What
was stopping jobs was Claude Code's own guard: it stops the background commands of a session idle for 30 minutes or
more while the machine reports critical memory pressure. The pressure came from several worktrees running heavy jobs
at once (11.4 of 11.9 GB at the one stop the memory log covers), and the same crowding made the staging suite take up
to 27 minutes, where it takes 6 on a quiet machine. The user chose, in the survey's interview, each as recommended.
The survey's numbered options (1 to 5) have the measures behind each part.

Do the parts in this order, after T172 items 1 and 2. Each lands on its own.

1. **One gate for every heavy job, as a script** (survey option 1; the user: "Script first").
   - A small script in this repository that keeps a machine-wide count of memory and cores, with numbered lock files
     under `/tmp` taken by `flock`. A heavy command asks it for what it needs and waits its turn.
   - Callers: `scripts/test.sh` (the type check, `check`, area runs, `smoke`, `golden`, `deck`, `viz`), the sail
     table script, the fight measures (`scripts/escorts.ts`, `src/cli/match.ts`) and `profile`. The full suite's lock
     (`/tmp/ayp-suite.lock`, held by coord's runner) counts as one more holder of the same budget.
   - Small jobs go through beside large ones: a check step (about 0.8 GB, a few seconds) must not wait behind a sail
     table. Only what does not fit is held back. A job waiting says so in one line, with what it waits for.
   - No change to coord. If it proves itself, it moves into coord as `coord run` later, by the user's word.
   - Measure it: the staging suite's time with two other trees running checks, before and after.
   - Docs: CLAUDE.md's "Several sessions share the machine" paragraph, and `docs/review/test-throughput.md`.
2. **Smaller test workers** (survey option 5). Cap each vitest worker's old heap at 384 MB (1 GB now) and its young
   space at 16 MB, in `vitest.config.ts`. Measured on the smoke set: 15% less memory for the same time. One suite on
   staging proves it.
   - If a test file then runs out of heap, raise the cap for the whole pool rather than special-casing the file, and
     say which file in the landing.
   - Reconsider the per-worker figure (450 MB) the worker count is computed from, and say what it became.
3. **Quicker sail tables** (survey option 3; the user: "Yes, forces 1 and 2").
   - Fast-forward in the light-airs cells only (forces 1 and 2): the table of plans' trials multiply each step's
     change of speed while she settles, as `scripts/sail-table-proto.ts` does. The ladders' trials stay exact, as now.
   - The table of plans shared among the workers, and the number of workers taken from free memory with capped
     heaps, through the gate.
   - Prove it on the cutter and the Apollo: every light cell within 0.1 kn of the exact trial; name each cell that
     moves more than 0.005 kn, and where she has two settled speeds.
   - Add the engine version to the tables' fingerprint here (taken from T172 item 3): a constant in
     `src/trials/sail-table.ts`, bumped by hand when the step changes, so that every table reads stale until it is
     regenerated once, with this. Bump it in this landing.
   - Land it before recalibrate's round after T141 (T172 items 3 and 4), so that one regeneration of every class
     serves both. Tell recalibrate when it is on main.
4. **Fight measures in parallel** (survey option 2). `scripts/escorts.ts` and `src/cli/match.ts` share their seeds
   among processes, the number from free memory and through the gate.
   - A test that the games' lines are the same as when played in turn.
   - Measure a 200-game run before and after.
5. **A quicker world step** (survey option 4; T16's second round). `stepShip`'s own body, the brace search reused
   while the apparent wind has not moved, the spar strain skipped where nobody reads it. Estimated 1.3 to 1.6 times.
   - Every change is checked with `./scripts/test.sh golden save` before and `golden check` after. A change that
     moves a hash is not landed.
   - Report `./scripts/test.sh bench` before and after, on a quiet machine.

**The idle guard's switch** (`CLAUDE_CODE_DISABLE_BG_SHELL_PRESSURE_REAP=1`) is the user's alone to set, at the
terminal. The user's choice: leave the guard on until the gate (part 1) is on main. After that, the user starts the
coordinator's session, and any session holding a long wait, with the switch. No session sets it.

### T174. Prize crews of three for a small merchant, and "follow us" by signal or hail for the cutter and every manned prize (at-your-peril-21, after T155 and before T171) (the user's interview, 2026-12-21)

T155 left two questions, and the user answered both against the recommendation.

1. **A small merchant takes a prize crew of three** (the user: "Three for a small merchant"). So the cutter's ten men
   take two merchants and keep four, enough to pull her home.
   - "Small merchant" means a merchant vessel of the chasse-marée's size or smaller: every merchant in the first
     command. A prize of war (the gun-brig, the lugger) keeps the crew she takes now.
   - Take the crew size from the vessel's class, in one place, so a larger merchant in a later mission can take five.
   - Change every text that says five men: the first lieutenant's offers, help (first-command, prizes), the player
     guide, `signalling-prizes.md` and `the-convoy-and-the-summons.md`.
   - The second prize no longer has to take an empty cutter in tow. With four men left she rows home or follows by
     signal. Keep the tow where the cutter truly has too few men to pull, say fewer than four.
   - Re-measure the first command's plans over the usual seeds and say what moved: prizes taken, and the time to send
     the cutter back for men.
2. **"Follow us" by signal and by hail, for the cutter and for every manned prize** (the user: "Yes add 'follow us'
   signal and hail ... This should apply to cutter and to manned prizes").
   - **The cutter:** "signal the cutter to follow us", "cutter, follow us", "hail the cutter to follow". She makes
     for our wake and keeps a cable or two astern, under oars or sail as the wind serves. She falls behind when we
     outsail her, and the officer of the watch reports it when she is more than half a mile astern ("The cutter is
     dropping astern, sir: she cannot keep up with us."). She keeps following until another signal or the recall.
   - **Manned prizes** already take flag 88, keep in my wake (`signalling-prizes.md`). Add the hail within a cable
     ("hail the Deux Frères to follow us").
3. **The false answers the user saw.** In the journal `journal/2026-12-21T04-28-56-first-command.jsonl`:
   - At t 3669, "signal the cutter to follow us" got "The cutter is not ours to order, sir." That is untrue: she is
     ours. The lexicon placed "the cutter" as a strange vessel. Mend the answer with item 2. Then make sure no order
     naming our own boat can get that line.
   - At t 6490 to 6573, "signal vigilante to follow us" and the same for the Deux Frères and the Marie-Jeanne were
     each acknowledged with flag 88. The user's memory is that an officer said a vessel would follow when she could
     not. Replay that journal (`npx tsx src/cli/journal.ts replay ...`) and check that each of the three really
     followed. Check in particular any of them with no prize crew aboard, or one still struck and unmanned. A vessel
     with no prize crew of ours must not be signalled as if she were ours. The signal midshipman says so instead
     ("The Vigilante has no prize crew in her, sir: there is no one to answer our signal.").
   - Report what the replay showed, which answer was false, and the test that holds it.
4. A new intent or a new frame needs the parser's full set (`command-system.md`, "Every order goes through the
   parser"): lexicon and Jev fixture lines, queued in `docs/review/rerecord-queue.md` for the Jev-only re-record.
   Update help and the guide.

### T175. The capsize on the 28th ends the Jersey mission: without the gold, the service is lost (at-your-peril-21, after T174) (the user's interview, 2026-12-21)

T170 built the 28th's forced landing as a likely capsize (0.7) with the gold lost, the passengers got out, and the
mission going on without the gold. The user chose otherwise: "Capsize ends the mission and the delivery of gold was
vital to the espionage, so there's not much point to rally allies and do the political on shore work if they show up
without the specie. This should be reflected in the failure narrative."

1. **A capsize ends the mission.** The passengers and the boat's crew are got back aboard, as now. The level ends
   there; there is no landing on the 29th without the gold.
   - The 30th's gale (the ship cannot close the coast) and a landing never made also end it, as now.
2. **The failure narrative says why.** The specie was the point of the service: the friends ashore need it to pay
   their people and to buy the help the agents came to rally. Without it, the agents have nothing to work with, and
   landing them would only risk their lives for nothing.
   - Written in the period's voice, from those who would say it. The agents, aboard again, wet and furious or
     resigned by their characters. The first lieutenant, quietly. Then the letter home: d'Auvergne's private
     displeasure, and Sir Edmund told in confidence. Nothing in the Gazette.
   - Make it a scene in the career frame's way (`the-career-frame.md`), so the scenes design (S1 to S10) can later
     show it ashore.
3. **The career afterwards:** a retry of the level is allowed, as now. A career that goes on carries the secret
   failure: lowered standing, d'Auvergne's regard down, and the whispered consequences T170 names. Say in the landing
   what the hidden numbers become.
4. **Tests:** the forced landing on the 28th at a seed that capsizes ends the level, with the narrative's lines. A
   seed that does not capsize (0.3) goes on as now. Update the Jersey level's help, the guide and `the-week.md` or
   `night-and-boats.md` wherever "without the gold" is said.

T160 is confirmed as built (the user, 2026-12-21): a sail plan the captain names is the master's ceiling, and the
master says when it costs the chase ("Furet has the heels of us, sir, under fighting sail, as you ordered. She'd
carry all sail."). He does not raise sail past the order, and he does not ask.

### T176. Six points governs every manoeuvre: mission 2 re-fitted to the Albatross as found, its winds may be moved, its tides kept true (at-your-peril-4b, part of T141's landing) (the user's interview, 2026-12-21)

T141 part 2 holds the Albatross to six points close-hauled. `fullAndBy` sets her `closeHauledTwa`, and tacking
(`goAbout`), heaving to (`startHeaveTo`), beating and keeping station all read it. So she tacks through about 12 points,
lies hove to with her head further off and drifts more, and makes less ground on every beat. In T141's area run that
moved mission 2:
- the pilotage trial's par rose from under an hour to 79 minutes;
- the smart way across the plateau no longer finishes at seeds 2 and 3;
- hove to short of the cove she drifts 834 m in 45 minutes (the test allows 556);
- the landing's boat is back at ten o'clock, not half past ten;
- the anchorage demo's offers come in another order;
- the raid by day does not end;
- the sailing directions' berth lies on fine sand, not gravel;
- the 28th's capsize test finds no capsize.

The escorts and merchants moved too: a merchant gathering at the gun-brig ends 1,036 m off (926 expected), the brig's
recall of the lugger, a chasse-marée beating up to the gun-brig, the sweeps demo.

The user's decision: **"Every manoeuvre; re-fit mission 2, but also you can adjust wind and ocean currents (tide
should be accurate). The mission is presumably vastly easier and faster, with wind parallel to the coast than off
shore breeze."**

1. **Six points governs every manoeuvre,** as built. Nothing goes back to the old figure for tacking or heaving to.
2. **Re-fit mission 2 to the ship as she is.** For each moved test, find whether only the script's timing moved, or
   whether what the player meets changed.
   - Re-time the first kind.
   - For the second kind, keep each level's design promise: the smart way must beat par and finish, the raid by day
     must end, the boat must be back before the hour the orders give, and hove to off the cove she must keep within
     the distance the friends ashore can find her. To keep a promise:
     - **the level's wind may be changed,** in direction and strength. The user's lead: a breeze along the coast
       rather than off the shore, so that she reaches in and out instead of beating. Keep each night's designed
       character from T170 (the 28th too rough for the boat, the 29th feasible, the 30th a gale).
     - **currents other than the tide may be changed.**
     - **the tides stay true:** their times and streams are the almanac's and the coast's (`src/core/sky.ts`,
       `the-coast.md`), not tuned.
   - Par is the master's run as before. It follows the ship; no bound on par is kept for its own sake.
3. **The 28th's capsize test** finds a capsize again, at a seed recorded in the test. Note that T175 (cheer-doubt)
   makes the capsize end the mission; whichever lands second takes the other's test.
4. **The escorts' and merchants' moved tests:** the same rule. Re-time where only timing moved. Where the gun-brig at
   six points can no longer do what the convoy's design needs (gathering the merchants within the distance), say so
   with figures before loosening the test.
5. **Write each change into T141's "As found"** in `docs/design/tickets.md`'s T141 or its review document: each wind
   moved, from what to what, and why; each par before and after; each test re-timed.

### T177. The master holds her slow beside a vessel nearly stopped: he reefs or heaves to when the slowest step of his ladder is too fast (at-your-peril-4b, after T141 lands) (the user's interview, 2026-12-21)

Found in T141's area run. The faster sloop comes up with the Marie-Jeanne just as the wind freshens to force 3, and
the Marie-Jeanne slows to under a knot. In force 3 on that heading the slowest step of the Albatross's ladder is about
2.3 knots, so the master keeping station overruns her and never settles. On `main` the ruse at seed 1 passes only
because he settles a minute before the wind freshens. The weakness is in the speed keeper; T141 exposed it.

The user chose: "Scripts now, keeper later".
1. **For T141:** the test scripts keep station a cable off. No change to the speed keeper in T141.
2. **This ticket, after T141 lands:** when the asked speed is below the slowest step of the ladder, the master takes
   another means.
   - He reefs: topsails to a close reef, the courses hauled up.
   - Or, with the vessel all but stopped, he heaves to on her quarter and lets her draw ahead before filling again.
   - He says what he is doing: "She'll not go slow enough under the least of her canvas, sir: I'll close-reef the
     topsails." or "I'll heave her to, sir, and let the Marie-Jeanne draw ahead."
3. **Tests:** station kept on a vessel at under a knot in force 3, the sloop within a cable of station for five
   minutes. Then the ruse at seed 1 with the scripts' original station, passing whenever the wind freshens.
4. **Measure:** the keeper bench with asked speeds below the ladder's slowest step (`--speeds`), before and after,
   on the Albatross and the Apollo.

**Built 2026-12-21 (recalibrate).** What was built, measured and not met: the handoff log, "T177".

### T178. The landing nights sailed as the user designed them: she stands in from the offing, the officers counsel against the 28th, and on the 29th she anchors with the cable buoyed and waits for her boat; the player meets "next" (part 1 inside T141 by at-your-peril-4b; parts 2 to 4 after T141) (the user's interview, 2026-12-21)

Found in T141's mission 2 re-fit (T176). Hove to at six points the Albatross forereaches 0.8 to 1.5 kn, where on
`main` she lay almost still. The landing and the raid start her hove to on the inshore tack, with the wind along or
onto the coast, so she creeps onto the land. On the 28th she grounds after the light, and on the raid by day she
grounds on the drying bank and the day never ends.

The user's answer was not a choice between the tacks. It was the level as they meant it, and as they last played it
in UAT: "the captain had to sail in, drop anchor and then put the cutter in the water." In full:

> "with the 4 agents, we want the captain to sail in towards shore, and the master and 1st LT both say that it seems
> like the water and wind is too rough for the cutter, and it'll be challenging to get the boat onto shore, should we
> risk it captain? And the right answer is no, let's come back tomorrow. That's the first test for the captain: listen
> to your crew and the environment. Then the next night it's not great, but seems do-able; then the third night, if
> 2nd is skipped, is totally unmanageable - winds back onto land and increase in force, where even beating to the
> drop-off is very difficult. But yes, on the second night, sail in, drop and buoy the anchor and then drop the
> cutter, wait for her return, and leave. This could a point to introduce the "next" command to players, instead of
> simply using fast forward."

1. **Inside T141 (at-your-peril-4b, as the mend of the moved tests).** No level should open with her hove to close
   under the land.
   - The landing opens with her in the offing, far enough off that nothing she does while waiting for the friends'
     light puts her on the coast. The raid by day the same.
     - The coordinator's first wording was "under easy sail". Recalibrate measured both from four o'clock to the light
       at eight, seed 1. Hove to on the offshore tack she lies 7 miles off on the 28th and 5 on the 29th. Standing off
       under topsails she lies 14 and 8, so the captain must turn her round early or lose the light.
     - She therefore opens hove to on the offshore tack, three miles off (the coordinator, 2026-12-21, told to the user,
       who may still choose easy sail). The captain waits for dark, then sails in and anchors, as the user described.
   - The scripts and par sail in, anchor in the depth the landing place gives (10 to 20 fathoms), buoy the cable,
     hoist out the cutter, wait for her, weigh or slip, and stand out. Where a level truly has no anchorage, they
     heave to on the offshore tack, and the level says why.
   - The 28th's capsize test: the boat sent against the officers' counsel, from the ship anchored off.
   - Par and the smart way are measured again; each change goes into T141's "As found".
2. **After T141: the officers' counsel on the 28th.** As she stands in on the 28th, before the boat is called away:
   - The master speaks of the sea: the surf on the beach, the wind onshore and freshening.
   - The first lieutenant speaks of the boat: "It'll be hard work to get the cutter through that surf, sir, and harder
     to get her off again. Shall we risk it, or come back tomorrow?" (T170 had him warn; now they both speak, and he
     asks.)
   - "Come back tomorrow" (or "no", "not tonight") stands her out to sea, and the night is logged as refused, which is
     the right answer. "Risk it" or "yes" sends the boat, with the 0.7 capsize (T175: a capsize ends the mission).
   - On the 29th they say it is not good but can be done. The 30th is as T170 has it: the wind backs onto the land
     and rises, and even beating in to the landing place is very hard.
3. **After T141: anchoring to wait, offered.** Ordered to heave to within a few miles of the coast to wait for a boat,
   the master asks: "Shall I let go the anchor, sir? Twelve fathoms, sand." Where the wind is onshore and the
   anchorage open, the first lieutenant adds: "I'd buoy the cable, sir, so we can slip it if she drags." "Buoy the
   cable" and "slip the cable" go through the parser if they do not already (`anchoring.md`).
4. **After T141: "next" taught here.** While the boat is away, the first time in a career, the first lieutenant or
   the help line says that `next` runs on until something happens (the boat sighted, a light, a change in the
   weather), and that this is how a captain waits. It is shown in the landing's orders or its first hint, in
   `help landing` and the player guide's page for the landing.
5. **All four parts are built:** part 1 in T141, part 2 on `main`, parts 3 and 4 staged 2026-12-22 (at-your-peril-9a).

### T179. A chasse-marée in force 8 cannot cast from head to wind to cut and run (done by at-your-peril-9a, on `main` 2026-12-21) (found by at-your-peril-4b in T141, 2026-12-21)

The stranger at anchor in mission 2 cuts and runs from head to wind. In force 8 her fore lug cannot be set, and she
does not cast. This fails on `main` as well, at seeds 3, 4, 5 and 7. A lugger casting in a gale would show a
close-reefed fore lug or the mizzen and a jib, or back a sail by hand. Find which sails the class may carry in force 8
and give her a way to cast; test at those four seeds.

**The cause, found by at-your-peril-9a (2026-12-21; worktree `chasse-maree-casts`).** Her fore lug was not unset: it had
split before she ever slipped. She hove to under all three lugs to let go her anchor, and they flogged for minutes. Over
seeds 1 to 16 on `main`, the eight that fail to cast (3, 4, 5, 7, 8, 11, 13, 16) are exactly the eight whose fore lug
split. The mend, in `src/orders/coaster.ts`: in force 7 and over she bears away before the wind, lowers her fore and main
lugs there, and rounds to under the mizzen. All sixteen then get away. If she loses her fore lug some other way in a
gale, she still cannot cast.

### T180. A cutter beating to windward under her lugs makes almost no ground (done 2026-12-22 by `worktrees/recalibrate`: the officer's way home, not the cutter; handoff log, "T180") (found by worktrees/recalibrate in T141, 2026-12-21)

Found on the 28th's landing. The cutter, recalled to the ship at anchor a mile and a half to windward, beat for three
hours in winds of 7, 12 and 16 knots and was not home, even with no stream. T141 mends that case only: coming back to
a ship riding to her anchor, within two miles and too near the wind to fetch, her officer lowers the sails and pulls,
and is home in 40 to 89 minutes (`src/orders/boat-officer.ts`, `test/orders/way-home.test.ts`).

A ship's cutter under lugs was a fair sailer to windward, so this looks like a fault. It is not yet known where.

1. **Find the cause first.** Sail the cutter alone to a mark a mile dead to windward, in 7, 12 and 16 knots, with no
   stream. Record her speed and course made good on each tack, her leeway, and the time and ground each tack costs.
   Compare them with what her sail table and her calibration say she should do. The likely places are how close she is
   steered, what she loses in stays, when her pilot chooses to tack, and her hull and rig.
2. **Mend it where it is**, then say whether the rule for pulling home is still wanted, or wanted only in light airs.
3. **Look at what else reads it:** the cutter sent ahead, boats sent to prizes, the recall, and the time the first
   lieutenant gives for a boat's return.

After T172 items 3 and 4, which regenerate the cutter's stale table.

### T181. A lugger's working lugs split as easily as a jib or a royal (built by at-your-peril-9a, staged 2026-12-21) (found by at-your-peril-9a in T179, 2026-12-21)

`canvasWeight` in `src/sailing/canvas.ts` calls every fore-and-aft sail but the spanker light canvas. A lugger's fore and
main lugs are her working sails, but let fly they may split from 22 knots of wind, as a jib or a royal may; a topsail
stands to 28. This bears on the lugger escort, the chasse-marées and our own boats.

1. Count a lugger's working lugs (fore, main and mizzen) as heavy canvas, and her jib and any light sails as light. Look
   for what the period says of the canvas luggers' sails were cut from, and record it.
2. Measure what it changes: the first command over the usual seeds, before and after, as the escorts' sails will last
   longer; and T179's sixteen seeds.
3. See whether T179's way of coming to in a gale is still wanted. It is good seamanship either way.

**As built (at-your-peril-9a, 2026-12-21).** A lugger's fore and main lugs have a topsail's limits; her mizzen had them already;
her jib and topsails stay light. By Steel's grades of canvas, both of our boats' lugs are light (an inference: no source
names a lugger's own). The first command does not change at all: 40 games are the same byte for byte, since its wind is
only force 2 to 3. It matters in a strong breeze or more: the stranger now gets away at all of seeds 1 to 10.

### T182. Scenes in pictures: a prototype of the game's opening and of the first command's close, in rooms rendered by code (a new agent, worktree of its own, overnight 2026-12-21) (the user, 2026-12-21)

The user, on a film Claude Code made in Blender under Ethan Mollick's direction, every object written as a program: "This
makes me feel like you can do something similar to get high quality "more than cut scenes" for this game, adding depth,
richness and flavor to the experience of interacting with our role play system... I'm not saying we should use the
system described here, but the effects were great, and it seems like we should be able to build some kind of amazing
experience for interactions? See how far you can have an agent get working overnight on this while I'm afk. I think the
game start and the end of first-command are good targets for developing prototypes or design concepts (at least one)
that enriches the game substantially."

The transcript of the film's making is on the user's machine and is not to be committed: it is someone else's text, and
this repository is public.

**What the film teaches that we can use:**
1. Every object is a program, and only what the camera sees is built.
2. Block a shot out in boxes to find the camera; only then make the real things.
3. Perfection gives it away. Turn things a degree or two, round the edges, lay dust, wear the varnish where hands go.
4. Light is what makes it real: path-traced, with true reflectances (snow gives back 80%, soot 3%), then a pass that
   treats the picture as a lens and film would.
5. No faces, because computed people go wrong there first. Coats, hands, backs, hats, shadows.
6. One list of events drives picture, light and sound together.
7. Nobody says a thing is done without looking at it, and programs check what stills cannot show.

**Where we differ.** The film is fixed; ours must answer the player. It had two computers for 42 hours at two seconds a
picture; we have one processor, no graphics card, shared with the other sessions. So the aim is not film. It is
**a room the player is in**, few pictures and each very good, brought to life in the browser.

**The coordinator's proposed technique, to be tested first and dropped if something better is found:** plates, rendered
once in Cycles and composited live in the deck page's three.js.
- **A pass for each light** (the candle, the window, the lantern, the fire). The page adds them together with its own
  weights, so a candle flickers, dusk falls, a door opens or lightning strikes, all from one render.
- **A depth pass,** so the view shifts a little with the pointer and near things move against far.
- **A pass of the paper's own coordinates (UV),** so that live text lies on the rendered paper in true perspective and
  light. The player's own name stands on his commission; his letter grows line by line as he composes it.
- **A pass that says which object each point belongs to,** so that things in the room can be pointed at and taken up.
- The alternative to weigh against it: a small real-time room with the light baked into it, which can be looked round
  freely and looks less good.

**The two scenes:**
1. **The game's opening.** Today it is a typed question about birth, a name, and four pages of text
   (`src/exercise/intro.ts`, `src/cli/career-flow.ts`). A half-pay officer's lodging, a wet spring evening in 1796, one
   candle, and a packet with the Admiralty's seal. What stands in the room could say who he was born; he breaks the
   seal and reads his own commission.
2. **The first command's close.** Today it is the clerk's letter and the admiral's answer, printed
   (`firstCommandReport`, `src/exercise/first-command.ts`). The Pelican's cabin that evening. **The room shows how the
   day went,** read from the game: the damage she took, the surgeon's list with its true figures, an enemy's ensign on
   the locker if one struck. He writes his letter to the admiral by choices (the design is
   `scenes-ashore-and-aboard.md`, "The letter to the admiral, composed by choices"). The cabin is worth the most,
   since every mission can come back to it.

**How it must sit with the game** (`scenes-ashore-and-aboard.md`, "Positions the design rests on", which still hold):
the career flow stays the one authority; the page sends back only what a player could type; no hidden number is shown;
nothing the captain could not know; every scene ends in a choice that writes something; real text, readable without the
picture. The captain is never shown. That design's sixteen questions are not yet answered: where the prototype needs an
answer, take its recommended default and list it.

**Bounds for the night:**
- It is a prototype for the user to see and judge. Nothing in the game as played changes: it is reached by an address
  of its own.
- No paid service. Free tools and free sources only, each source's licence written down.
- No rendered pictures or other large files on `main`: they stay on the branch until the user has seen them. The
  repository is public and its history keeps every file for good.
- The machine is shared: renders go through the gate in short jobs, at low priority.

**What is wanted in the morning:** at least one scene that works from beginning to end in the browser, one command to
open it, pictures of it, and a short honest account: what it is, what it cost to make, what a further scene would cost,
what failed, and the choices for the user.

**Before any of T182 comes to `main`** (the scenes agent, 2026-12-22): `tools/scene/src/film.ts`, line 16, is one of David Hoskins's hashes and needs his MIT notice beside it, as
`glsl.ts` has; `pen.ts`, line 74, is mulberry32. Its design page names neither.

### T183. The naval view remade: sea, sky, ships, guns and sound at a modern standard (the scenes agent on the host, once T182 is done) (the user, 2026-12-21)

The user: "examining how the graphics of the naval action, playable game can be greatly improved, along with sounds...
It's OK if this game requires modest GPU hardware to play (targeting a 3070ti even). I like right now that it's
javascript, but if we need to port to a real graphics/game engine, that could be on the table also."

The plan is `the-naval-view-remade.md`: what makes today's view crude, why the browser is the place to go on, the pieces
N0 to N7, and the first night's work (the Pelican's quarterdeck in force 5 with an enemy at two cables). It begins only
when T182's scene works from beginning to end. A prototype at an address of its own; today's view stays the default.

### T184. The orders stay on the wrong ship when the right one is made out, and nobody says so (at-your-peril-9a, after T178) (found in T171's measure, 2026-12-21)

"Close the Furet", given before she is made out, goes to the sail likeliest to be her (T144). When an officer later makes
out the real *Furet*, the orders to close and to fire stay on the first sail, and nobody tells the captain. In the first command
at seed 5 the guns were laid on the *Deux Frères*, a merchant. She struck, we ceased fire, and then lay under the escorts'
guns for an hour and a half with 17 guns loaded and silent. Seed 8 is another.

1. When the ship an order named is made out to be another sail than the one it was given to, the officer who makes her out says so
   at once, by name, and offers to go for the right one: "The sail we took for the Furet is another, sir: that's
   the Furet, two points on the larboard bow. Shall we go for her?" It stops the clock as his other questions do.
2. "Yes" moves every order that named her: the course, the station, the target of the guns. "No" leaves them, and he does not ask
   again about that sail.
3. The rule of sight holds: he speaks only when he could tell, and never from the truth.
4. Find out also why nobody spoke in that hour and a half: guns loaded, an enemy firing on us within reach, and no target.
   The first lieutenant should say it once and offer to engage her, unless he already has words for it which failed here.

Tests first, at seeds 5 and 8 of the first command, and one in which the likeliest sail was the right one and nothing is said.

### T185. When the chase is plainly getting away, the master says so, and the first lieutenant asks whether to go back for the beaten brig (at-your-peril-21, `worktrees/cheer-doubt`, after T171) (found in T171, 2026-12-21)

With T171 the commonest first try, the brig first, ends with the *Furet* running to windward. Played to nightfall, the letter
and the Admiral's answer read well, but on deck two things go unsaid:

1. **That she cannot be caught.** The master says once that she "has the heels of us". He should add, when the watch's own bearings and
   ranges show it, that she lies closer to the wind and is gaining, and that we shall not come up with her.
2. **That the brig lies there beaten.** The *Vigilante* struck at 10:20 and lay until the fog two hours later, and nobody offered to take
   possession of him. The first lieutenant asks whether to give up the chase and go back for him. Find out first why
   no offer was made: the cutter had gone to the *Marie-Jeanne*. If she was away, he says so and what he proposes; if she was
   back, the offer has a fault.

Each is said once, and again only if things change. They go by what can be seen from our deck.

**Built 2026-12-22** (cheer-doubt). As built:
- **Why nobody offered to take the Vigilante, so that nobody hunts it again.** In the game that was read (the demo's plan, seed
  2, real damage) the first lieutenant's question for the carpenter's hands was asked as the brig struck, and the script
  never answered it. While one question is open no officer asks another, so nothing was asked for three and a half
  hours, till the fog. With it answered, the offer of a boat comes ten minutes after he strikes, as it did at seeds 1, 3
  and 4. That an open question holds back the others is left as it is (the coordinator, 2026-12-22): the player sees it at the prompt.
- **Two faults behind it, mended.** The offer named the cutter while she lay by the Marie-Jeanne two miles off, and did not say
  so. And with the brig more than two miles off it never came again.
- **The boat** (`boatToSend(world, vessel)`, `boats.ts`; T24's rule changed, by the coordinator's leave): one with men enough
  for the vessel, then one not on her way to another, then the nearest. The jolly boat, free aboard, carries three men: enough
  for a small merchant, and two short for a man-of-war. For the brig he says that, says where the cutter lies, and
  asks whether to signal her.
- **The master** (`watchLosing`, `chase.ts`): "we shan't come up with her" of an armed enemy we chase or close, once, when she is
  beyond our guns' reach and the range has opened two cables from its least, over a quarter of an hour or more. Never within reach
  (the coordinator: a shot at her rigging might yet bring her to). Gained on by two cables, he judges afresh. The two
  figures are estimates, set from the ranges of the lugger's chases at seven seeds.
- **The first lieutenant** (`give-up-chase`): then, with an escort struck and no boat bound for her, shall we go back? Yes
  closes her, and the boat is offered again within five cables.
- **Played** at seeds 1, 2, 3 and 21, yes to both: he said it 16, 21, 83 and 40 minutes after the brig struck. At seed 1 the
  Vigilante was ours at 51 minutes. At the other three she was not taken by the fog: at seeds 3 and 21 the first
  lieutenant asked again about a recall the cutter had not read. Not looked into.

### T186. Since T177 the plans that take the Marie-Jeanne first do worse, and nobody knows why (at-your-peril-9a, after T184) (found in T171's and T177's measures, 2026-12-22)

T177 (our master heaves to by a vessel nearly stopped; the *Marie-Jeanne* holds her course for us, a point freer than we can lie)
is on `main`. Every plan that opens by taking her has done worse since, at seeds 1 to 20 in real damage:

- the ruse: won 19, then 15; par 12, then 8;
- the demo's old plan, on `main` without T171: won 17, then 12; par 16, then 12;
- the lugger first with round shot, with T171: won 19, then 15; par 19, then 15.

Straight, which does not take her, is identical. The same 20 seeds and the same opening lie behind all three, so they are not three
separate proofs; but it is more than one plan's bad luck, and one clue is known: after the prize is taken she needs a median of 28 minutes to
come within 600 m of the brig, for 18 before (handoff, "T177").

Find what those ten minutes are. Compare game by game from the minute she strikes: way on the ship, the sail set, who has the con, whether the
cutter is waited for, what order the script gives and when it is obeyed, and where the escorts have got to. Then:

1. If the master or an officer wastes the time (still under short sail, still keeping station on a ship that has struck, waiting for a boat
   nobody told him to wait for), it is a fault: mend it, with a failing test first.
2. If it is only the scripts, whose waits were fitted to the old timing, say so. Change no rule, and don't tune the scripts to win.
3. If the seeds alone explain it, 20 fresh seeds (41 to 60) will show it.

### T187. What a player meets on mission 2's nights and nobody answers for (at-your-peril-9a, after T186) (found by playing them, 2026-12-22)

From `docs/review/mission-2-nights-played.md`, whose numbers these are. Items 2 to 8 are the coordinator's defaults, in the spirit of T178
("listen to his crew and the environment"); the user is told and may change them. **Item 1 waits for the user.**

1. **Waits for the user: the dusk plan against the friends' signal.** The master likes best a landing in the last of the dusk on the
   flood, and the orders forbid it before the light, which is shown from eight. Suggested: the friends, who are told the
   plan from Jersey, show their light from about half past five on the flood plan and from eleven on the other.
2. **A landing with no signal seen.** The first lieutenant asks once: "We've not had their light, sir. Shall we wait for it?"
3. **"Stand out to sea"** is an order ("stand off the land", "make an offing"): the master takes her clear of the land. With the
   passengers ashore and the boat aboard it ends the night, and he says so.
4. **"How is the surf?"** and its like are answered in the words of the counsel, or "too far off to tell yet, sir"; "what would you
   advise?" on these nights speaks of the surf as well.
5. **A boat ordered while she has way on** is held at the falls until the way is off, and the officer says so; "lower her now" lowers her.
   Look at `recovering-the-boat.md` first: the rule may be there already for the other direction. When both boats are stove he
   says that there is no landing tonight.
6. **The offer to anchor** comes also when the master heaves to by himself, at the end of "make for the cove".
7. **He heaves to where she cannot lie:** find out why. He stopped her eight cables off, and a minute later she was twelve minutes from the
   shoal. Since T141 a brig hove to goes ahead at up to a knot and a half; if his choice of place does not count that, it
   is the fault.
8. **`next` typed twice** keeps the rule of 2026-12-03. After the second he says that "yes" is what he waits for.

New orders and questions go through the parser, with their lexicon and Jev fixture lines; the lines for the paid re-record go to
`docs/review/rerecord-queue.md`. Also play the boat that is risked on the 28th as far as the surf, which this play did not reach.

### T188. On the deck page shot strikes before the gun that fired it, after any hitch (owner later) (found by the scenes agent in T183, 2026-12-22)

**A fault of the older view only (`/deck/?view=old`), checked 2026-12-23 (T201). It is left there: the older view stays for weaker graphics cards.**

When the deck page has fallen behind the game (a slow moment, a tab left in the background), its picture stays behind, but the strikes and splashes
are shown when their message comes. So a ball is seen and heard to strike before the gun that fired it. The new naval view (T183) mends it for
itself; today's view still has it. Show every event at the same moment of game time as the picture, and let the picture catch up after a hitch.
Wait until the user has judged T183: if the new view takes the old one's place, its mend serves both.

### T189. Ordered to close a ship that turns, the master hunts about her course (at-your-peril-9a, after T187) (found in T186, 2026-12-22)

When a ship alters course after we are ordered to close her, and he is not letting her come to us, the master can swing by some 50 degrees
to one side and the other of the course that would meet her. It is an old fault of the close, not T186's (`docs/review/closing-measure-2026-12-22.md`
and the handoff). He should steer for where she will be, on one heading, and alter it when the gain is worth the helm. "Intercept" has
the reckoning already (`src/orders/chase.ts`, `interceptTime` in `src/core/relative.ts`). A small world test first, then the closing times
measured as in T186. If the mend is not small, write down what it needs and stop.

### T190. In a close fight the deck page draws the smoke of our broadside at the enemy (owner later) (found by the scenes agent in T183, 2026-12-22)

**A fault of the older view only (`/deck/?view=old`), checked 2026-12-23 (T201). It is left there: the older view stays for weaker graphics cards.**

The page is not told who fired a ball. It gives the ball to the ship nearest to where it is first seen (`muzzleOf` in `tools/deck/src/puffs.ts`, called from
`main.ts`). Within about a cable a ball has flown most of the way across by then, so the flash and smoke of our own guns are drawn at her side and none at ours.
In the recorded fight, at 125 m, our seven balls were first seen 79 to 115 m from us. Tell the two apart by the way the ball is going, from two sightings of it, or
have the frame say which ship fired when the captain could see it. The new naval view mends it for itself. Like T188 this waits until the user has judged T183;
if the new view is not taken, mend both together.

### T191. Keeping station on a ship lying to, the master drifts off and never goes back (at-your-peril-9a, after T189) (found in T189, 2026-12-22)

Told to keep station on a ship that is hove to, he may heave to astern of her and then drift: from 390 m to 890 m in 50 minutes, with no move
to go back and no word to the captain. He should see that he is off his station, fill and stand back to it, and heave to again; if he cannot
keep it lying to, he says so. How far off he lets her get before he moves is a judgement: start from the bounds `keeping-station.md` has for
a ship under way. Show it on a small world test first. It must not set him filling and backing every few minutes.

### T192. The scripted games in the tests should wait for what happens, not for the clock (at-your-peril-9a, after T191) (found in T189, 2026-12-22)

T189 made eight scripted games fail, none for a fault in the game: six were moved to another seed. Over seeds 1 to 8 the eight hold in 22 to 26
games of 64, and `first-command-demo`, `prize-signals` and `escorts-together` at one seed of eight each. A test that holds at one seed tests the
luck of that seed, and every change to how a ship sails costs a session an hour of looking for a new one. Let the scripts give each order when
the game shows that the time has come (she stands towards us, the prize is manned, the officer has asked), as the REPL's words and `runUntil`
allow, and keep a time limit only as a guard. Take the three worst first. Each must still prove what it was written to prove: say in the landing what that is
for each, and at how many seeds of eight it holds before and after. Change nothing in the game to suit a test. The demo that the user types at a UAT
gets the same treatment in its written form: what to wait for, and not how many minutes.

### T193. Four small things met by typing both missions through (at-your-peril-9a) (2026-12-22)

Found by playing the two UAT scripts by hand, reading only what the player reads. Each is small; if one is not, write down why and leave it.

1. **An order answers the question it settles.** After "send the cutter", the first lieutenant's own "Shall I send the cutter?" stays open. The order
   should close it. Look whether other offers stay open in the same way when the captain gives the order himself.
2. **"Buoy the cable" before anchoring** is refused, though the first lieutenant has just advised it. Take it as said for the anchor to come:
   "Aye aye, sir, we'll buoy it when we let go."
3. **The depth he has not sounded.** With no bottom on the hand line he offers "Twenty-five fathoms, sand", which is the chart's figure. He should say whose
   figure it is ("the chart gives twenty-five fathoms, sand").
4. **Lying by a prize half a cable off** (T191), he fills and heaves to about every twenty minutes, with every cry printed: some ten times in three and a
   half hours. The first going back is told in full. After it, one line when he goes back and none of the cries of the work, as for any routine of his.

### T194. The new naval view lands on main, by request only (at-your-peril-9a) (the user, 2026-12-22)

The user tried T183's view on the host (the recorded fight, the quarterdeck, the first command played in it): "It all looks good and can go to main."
It comes as one patch from the scenes agent, made against 194e9fb0. The plan is its own `docs/design/the-naval-view-to-main.md`, pieces 1 to 3: the shared
rule for where her people stand, the view at `/deck/?view=new`, and the sound.

- **Today's view stays the default and must look and behave as it does now.** The user has not said when the new one takes its place, or whether today's is kept.
- Read the patch before applying it, the changed files of today's page line by line. The repository is public: nothing goes in that is not needed to
  build, run or test the view, no path of the user's machine, and every binary file named with how it was made. MakeHuman's CC0 and three.js's MIT are noted where the repository keeps such things.
- Run the browser tests of both pages, and the whole suite on staging as always. The new view is slow to draw where there is no graphics card: allow for it in time, not by checking less.
- The player guide and the help say how to open it, and `&quality=low`. `npm start` prints its address beside the other.
- `test/architecture.test.ts` and the rule that the game never depends on the pages hold as before.

### T195. In the new view, smoke hides what is behind it (at-your-peril-9a, after T194) (the user, 2026-12-22)

The user: "gun smoke seems to be transparent either around a ship or the telescope circle ... I think the smoke should not provide this 'cheat'." The cause: a round
window follows each of up to four vessels in sight and thins the smoke before her to about a hundredth (`keep` in `tools/deck/src/main.ts`, `uKeep` in `tools/deck/src/fine/smoke.ts`).
Take it away for smoke, her own included. Ship's parts before the glass stay clear as they are: the user names that one as a trade worth keeping. Shot spray: take
the window away as well unless that looks wrong, and say which. Look at our broadside and at hers, with the glass down and up, and time it on the host if the scenes agent is there: thicker smoke is more to draw.
**The picture only.** Whether smoke also blinds the lookouts, the gunners and the enemy in the game's rules is still a question for the user.

### T196. A mixer for the sounds (owner later; low) (the user, 2026-12-22)

The user: "we need a mixer to adjust/reduce their relative volume levels maybe, but they are all fine for now." Levels for the guns, the sea and wind, the ship's own
noises and the voices, on the page, kept between games. In the new view every sound meets at one gain (`out` in `tools/deck/src/fine/sound.ts`).

### T197. A test of the god view is out of date (at-your-peril-9a, after T195) (found in T194, 2026-12-22)

"shows the officers" in `test/viz/e2e.test.ts` fails on main. It waits for the master to notice studding sails set with the wind forward of the beam; since T160 he
takes them in himself under a plan the captain named. Give it another matter of stale sail that he does only notice, so that it still proves what it was written to prove: his
judgement of sail, and what he has noticed with its grace clock. These browser tests run only in `./scripts/test.sh viz`, so nobody saw it: when a change moves what the
master does of himself, that run belongs with it.

### T198. The new view's sources, named in full (at-your-peril-9a, with T197 or after it) (2026-12-22)

The scenes agent has gone through its shaders again and says which pieces it wrote from knowledge of published work, with nothing pasted. The whole list is in its letter
(`/home/steve/dev/at-your-peril-scenes/mail/to-coordinator/read/`, the newest, "The smoke without its window"). Put it in `docs/design/the-naval-view.md`'s sources, and beside the code where the likeness is close:
`roughened` in `light.ts` is in substance three.js's `perturbNormalArb` (MIT), after Mikkelsen (2010), and the air in `glsl.ts` and `sky.ts` follows Hillaire's own sample code (MIT).
Say plainly in the page that the list may not be whole. Words and comments only.

### T199. The god view's built page carries no licence notices (owner later; before any built page is given out) (found in T198, 2026-12-22)

The build strips comments, and `tools/viz` builds PixiJS, uPlot and lil-gui into its page. Give it a `NOTICES.txt` in its public folder as the deck page has
(`tools/deck/public/NOTICES.txt`), each text copied from the package's own licence file. It matters only when a built page leaves this machine.

### T200. The captain's letter in his own words, read by Jev (W0 the coordinator; W1 and W2 at-your-peril-9a after T201; W3 the host agent) (the user, 2026-12-22)

The plan and the user's answers are `in-your-own-words.md`. In one line: the clerk asks a matter at a time and offers three wordings; the captain takes one,
edits it or writes his own; Jev scores what he wrote; cut scores choose the parts of Sir Edmund's answer and what changes in the world.

- **Work backwards** (the user): the parts of the answer and their effects on the world first, then the scales, then the clerk's wordings.
- **No language model.** Every line the player reads back is written beforehand.
- **W0,** the trial of Jev over sample letters: approved by the user, up to $1, run by the coordinator. W1 waits for its scales and cuts.
- **W1,** the reading as pure code with recorded answers; a wording taken as it stands carries its own reading and asks nothing of Jev.
- **W2,** the answer from the grid, with effects written by `applyEffects`; a test that every part can be reached and every one of the clerk's wordings stands well
  inside its column. Playable in the terminal before any page.
- **The guardrail:** the clerk stops the captain once; if he insists, superseded, with the reload an ended career has.
- Then W3 and W4 (T207), and Mr Ashby's scene (W5, W6), a ticket of its own when the letter is playable.

### T201. The new naval view becomes the default (at-your-peril-9a) (the user, 2026-12-22)

The user: yes, and keep the old one. `/deck/` opens the new view; the old is reached by an address of its own (`?view=old`), and `?view=new` goes on working. The
old view stays for weaker graphics cards, so say how to reach it in the help and the guide, and where the new view cannot start (no WebGL 2) open the old one and
say so. T188 and T190 are faults of the old view only: leave them, and mark both tickets so once it is checked that the new view has neither. Browser tests of both views.

### T202. The balance reef lands (balance-reef) (the user, 2026-12-22)

The user: yes. The branch `worktree-balance-reef` is ready: `coord sync` (it is 62 behind), regenerate the two brigs' sail tables if the sync calls for it, the balance
tests and the smoke set, then land. Measure the first command's fights before and after on the same seeds, and report any change.

### T203. True windage and light winds, one project, measured first (balance-reef, after T202) (the user, 2026-12-22)

The user: yes, as one project, measured first. Every class refitted together: the wind on hull, masts and rigging (`true-windage-plan.md`; the trial and its doubtful
figures in `docs/review/true-windage.md` on `worktree-true-windage`), and speeds in light winds brought to Beaufort's. Two parts:
1. A believable fit for every class. The trial's faults to settle first: the gun-brig's side force, both brigs' stability and multipliers at their ceilings, and the
   Apollo worse under storm staysails.
2. The first command's fights measured on it against `main`, same seeds. **Nothing lands until the user has seen those figures.** If the opening then takes too long in
   light airs, propose laying it out closer and ask.

### T204. Smoke hides ships from everyone, by the game's rules, measured first (cheer-doubt, after T205) (the user, 2026-12-22)

The user: yes, measured first. Today smoke is drawn and hides nothing in the game. It should be a cloud in the world, made by each gun fired, drifting and thinning with
the wind, and read by the one rule of sight (`clarity()`), so that lookouts, gunners, the officers' reports and the enemy's captains all lose what it covers. The page draws
the world's smoke, so that eye and rules agree. A plan first, with what period accounts say of firing into one's own smoke. Watch the cost of the step. The fights measured
before and after, same seeds, and shown to the user before it lands.

### T205. The lugger, hunted, draws the fight to the *Vigilante* (cheer-doubt, after T206) (the user, 2026-12-22)

Asked whether she should stand off to windward when hunted first, the user said no, and why: "Leave as-is, not for play balance, but I'm arguing for realism: she might be
taking it harder, but her superior captain orders her to stay in the fight. But she should try to maneuver so that she is not alone in a running fight - she will want to bring
vigilante into the fight before she is done. In the last UAT I was able to get behind her and a single carronade broadside into her stern caused her to strike which felt very
realistic."

So she stays in the fight and does not run. What is wanted: pressed by us and out of the brig's support, she steers to bring us within the brig's guns, or the brig between us,
rather than fight on alone; and the brig's captain, seeing her pressed, closes. Look first at what she does today and say where it already does this. Raking her stern goes on
making her strike. Measured with the lugger hunted first, 20 seeds before and after. Report the figures; no tuning toward a number.

**What she did already:** stayed; the brig closed from four cables to two when she was threatened, and signalled her to him after two minutes, and she ran to him once she
had read it. **What she did not:** until then she took no heed of where he was, and hauling off with him far away she stood away from him in most minutes. He came up under
his fighting sail only.

**As built (2026-12-23, unsure-master worktree):** she hauls off on the slant that leads to him, and he makes all sail to come up while out of reach
(`the-escorts-together.md`, "The lugger hunted"). Hauling off alone, towards him in 8% of the minutes before and 41% after. She fires as much as before. The sloop won 18 of 20
before and 16 after (`docs/review/lugger-first-measure.md`, "Fourth").
**Decided here:** "out of his support" is more than four cables from us to him, the range he means to hold; she does not turn onto the other slant for less than thirty degrees'
gain. **Left:** our officers do not yet remark on it ("The Furet's running down to the Vigilante, sir"); a question for the user.

### T206. Mission 2: the master unsure of his position asks to sound his way in, and the friends' light at dusk (cheer-doubt, first) (the user, 2026-12-22)

1. **The master asks first.** On the way in, unsure of his position, he says so and proposes to shorten sail and sound. The user: "he asks first, and is should be a game pausing
   event in autopause on (not just aggressive as it's a critical decision)". So it stops the clock at the normal auto-pause as well as the aggressive. Yes: he does it and tells the
   depths. No: the captain's risk, and he does not ask again unless he becomes less sure still. Four of twelve games went aground on the 28th: play the same twelve again, answered
   yes and answered no.
2. **The friends' light** is shown from about half past five on the dusk plan, and from eleven on the other (T187's item 1, which waited on the user: yes).

**As built (2026-12-23, unsure-master worktree).** The question: "I'm not sure of our place, sir: I'd not swear to her within two miles, and we're standing in at eight knots, too
fast for the lead. Shall I shorten sail and sound our way in?" The twelve games on the 28th (dusk seeds 1 to 8, middle watch 1 to 4; made for the cove, no other question
answered but the surf's): before, 4 aground; answered yes, none; answered no, the same 4. He asked once in every game.

**Decided here:** he sounds at five knots with a man in each chains; "unsure" is more than nine cables' doubt, the same as sends him to a line of soundings; he asks only when she is
going too fast for the lead (over six knots); "less sure still" is his doubt grown by half; when the lead makes him stand off, the five knots are over and he may ask again on the
next run in; the question gives way to a nearer danger. The pickup's light stays at eight, as d'Auvergne's words for the 6th had no plan of hours to follow.

### T207. The evening scene in the game (the host agent, then W4 with T200) (the user, 2026-12-22)

The user has seen the cabin scene, likes it, and wants it better by T200. It comes to `main` as the first command's close, for any day's real result.
- **Finished pictures of rooms the user has approved go in the repository,** about 14 MB; raw renders never.
- The two licence notices named under T182 come first.
- The room shows only two days now. Say what it shows for the days between: which pictures serve, and what is told in words.
- W3: the clerk's questions with three wordings, each editable on the sheet. The captain's pen while it is composed; on reading it again, the clerk's fair copy in a
  fine hand (the user). The ink itself stays as it is.
- The terminal goes on playing all of it.

### T208. The inn: a second room, with a live harbour in its windows (the host agent, after T207's editing trial) (the user, 2026-12-22)

The user: "I want to be sure the pub is another location along with the cabin. I think we might just have (for now) a single pub with different exterior scenes (or maybe move a
bit of the furniture around to make it seem different without full re-renders)... looking down on the bay with warships moving about and dockyard activity typical of the period.
Maybe on a loop, where a ship heads out to sea, and then after a while another ship of identical nature returns and docks in the exact spot". Asked, the user chose **Plymouth, above the
dockyard**, and **Mr Ashby's talk in the inn, by the window** (`in-your-own-words.md`, W5 and W6).

**Why not Portsmouth first:** its waterside is a low spit, and Portsdown Hill, the high ground, is miles inland. A Portsmouth window at the water's edge, ships close
to, may come later behind the same room.

**How the window is made** (the coordinator's proposal; the trial decides):
- **Drawn live, not filmed.** The new naval view's sky, sea and ships behind the room's open windows, as the evening scene already puts the sea in the shot hole. A film's light and weather are
  fixed, and it would outweigh every other picture in the repository.
- **On rails, not agents.** A written timetable gives each vessel's place, heading and sail as a function of the time and nothing else, so it can be entered at any moment and tested.
  No game world runs, and nothing draws from the game's chance.
- **The loop is the user's:** a ship casts off her mooring, makes sail and goes out; later one like her comes in to the same mooring. At four knots she makes about 600 m in five
  minutes, so make the round twenty minutes or more, at true speeds, going out on the ebb and coming in on the flood.
- **What moves:** men-of-war at moorings, ships in ordinary (laid up, masts out or housed), a sheer hulk, boats under oars, a hoy, a lighter; smoke from the yard. All from period views.
- **Old window glass,** small panes with a little waviness, hides what the harbour lacks.

**The room:** one room, with separate light for the window, the fire and the candles, so that morning, evening, night and rain need no new render. Two or three things that
can be moved or changed (a table, the settle, a screen, what is on the wall) rendered as patches, so the room is not the same twice.

**The inn is invented,** on the rising ground at Plymouth Dock. Check against period charts and views that from there one sees the moorings in the Hamoaze and the dockyard, and ships
going out by the narrows; if one place cannot see all of it, say which place sees most. `interlude.ts` now has the Fountain on the Barbican, which looks on another harbour: settle the name.

**In steps:**
1. The sight lines and the period views: a page, with a plan drawn to scale.
2. The harbour alone, in the browser, from the inn's height, with one ship going out and one coming in, timed on the card and on the processor.
3. The room blocked out in grey with the harbour in its windows. **The user sees this before the real room is made.**
4. The room finished, and the moved furniture.

No people's faces, as in the cabin: Mr Ashby is a coat, hands, a hat on the table, a figure against the light. He must still seem to be there; try it at step 3.

### T209. The pen writes a letter at a time (minor, for later) (the user, 2026-12-23)

The user, playing the captain's letter: "the writing scratches out a word a time, and I think if it could write out a letter at a time, the experience would be a little nicer."

**What is known** (the host agent): the pen does draw stroke by stroke, but so fast that a whole word seems to land at once. The speeds are `speed` in `tools/scene/src/hands.ts` and
`pace` in `tools/scene/src/edit.ts`, which hurries the pen to catch up.

**To do:** slow the pen until each letter is seen to form, at every place it writes (the clerk's wordings, the captain's own words, the letter read over). A long wording then takes longer, so
a key or a press finishes the line at once, and nobody has to wait for the pen to go on. The scratch of the pen keeps time with it. See how the slideshow (`tools/slides`) writes, and keep the two alike.

### T210. The flagship's offer: Mr Ashby at the inn straight after the convoy (the coordinator) (the user, 2026-12-23)

The user, on the talk already built: "This is a fun "later in the game" episode, but I had ... conceived of this conversation with Ashby as taking place immediately after the convoy action and before getting
the secret agent assignment. So really there are two events: the one you created, which is great, and should take place later in the game. And a similar one in the same or similar pub ... that takes place
immediately after the convoy action." The letter no longer asks for his promotion. Whether it names him decides whether the flagship offers him a place, as her third lieutenant. He goes, and the captain has a friend
near the admiral and a lesser first lieutenant; or he stays, and the ship is the better for it; pressed too hard to stay, he goes and is cooler.

**Changed by the user, 2026-12-24:** he goes to the Mediterranean and is lost sight of, and the talk is on the night she is home, the night before the admiral. **The plan:** `the-flagships-offer.md`, F1 to F7. Answered since: the captain may refuse to spare him; a warm friend writes a friendly letter, a cooler one none. **Built 2026-12-24** (F1, F2, F4, F6): he always comes, and credit given to others does not hurt him (the user, the same day); he asks to be recommended for a flag lieutenant's place in the Mediterranean; pushed to go, he goes; pushed to stay, he says nothing and gets it another way; helped to think it out and left free, he stays (the user, the same evening). Jev tried on it (F3: `docs/review/jev-inn-trial/`). Not built: the inn on its page of paintings from the career (F5). Open: whether he is seen in his chair. **The talk of January 1797 stays as it is, joined to no mission** (it was to come between missions 2 and 3; it does not).

### T211. The narrator's voice (the host agent reads and proposes; the coordinator puts it in) (the user, 2026-12-23)

The user: "some of the language is very "AI sounding" and I'm hoping to excise it. A lot of the language in the letters is fine ... I think it's when you are in descriptive/narrator mode that you are using AI
speak. When you are writing dialog or letters, I think you are in period voice that works much better; and is even poignant and moving at times (so keep that stuff)." What jarred most was the opening in the cabin.

**The voice is settled** (the user, the same day): `docs/references/narrator-style-guide.md`, eight rules with examples from period writers and from Dickens, Stevenson and Conrad. Every scene written from now on is written by it.
What was ours alone was the chopping: ten words to a sentence against their twenty-four and more.

**To do:** the lines in `docs/review/narrator-lines.md` go into `evening.ts`, `letter-words.ts` and `talk-words.ts`. The user has read and settled the opening, the fair copy and the passage before the seal; the others they have not
yet read one by one. With T212 "in two years aboard", "since the first Monday" and the hours want checking against the career. Then the same reading of the other scenes (`interlude.ts`, `jersey.ts`, `service-close.ts`, the intro), which nobody has gone over.
The dialogue and the letters stay.

### T212. The convoy moves to the middle of October 1796 (the user, 2026-12-23)

The user: "Fine to change the first-command mission to attach it better to the second (b/c the second needs weather and moon alignment - but also yes, October seems better for a gale and fog)."

**Built 2026-12-24,** with the order of the scenes that the user gave that day: the inn the night she is home, the admiral the next forenoon, then the yard and Jersey (`calendar.ts`; decisions.md). The hours of light move nothing: the level's day is six hours long.

**What it touches:** the commission (14 April) and the first orders (18 April); the letter, the reply and the *Gazette*; daylight in the first command (sunrise near half past six, sunset near five, so about ten and a half hours); any line that speaks of spring or
summer; "By seven" in the cabin, when it is dark; `interlude.ts`, whose dockyard opens on a summer's cruising and an August refit; the talk of January 1797, which says "last spring's". **Measure before and after:** the hours of light may move par and the
escorts' play, and so may the season's weather if the level draws any. Saves made before it must still open.

### T213. The visit to the admiral, a scene to be played (the coordinator; the picture of the great cabin the host agent) (the user, 2026-12-23)

The user: "if we get to visit the admiral, that's great, I didn't realize. We can leave that scene and the letter just says "you are to call on me at your earliest convenience" ... So you can leave the orders off the letter and let's have an admiral rpg scene."

Sir Edmund's reply ends by sending for the captain, in words that go by the day. The scene is built from "The flagship" (`interlude.ts`), with the talk's engine and about five exchanges: what he thinks of the letter, what kind of officer Mr Ashby is (if
the letter named him), the service at Jersey, what the captain may ask for, and the written orders. The sketch, with the ends of the letter and the orders, is `docs/review/the-admirals-orders.md`. **It wants a plan of its own**, with its grid, before it is built.
A finished picture of the great cabin needs the image model, and new money, which is the user's to give.

**In the career since 2026-12-24** (the user: "That seems fine"): the talk is played in the terminal and on its page together (`the-lightbox.md`, "Played in the career"). The end of the letter sends for him since T212. **Left:** the letter and the inn opened on their pages from the career; the user's reading of the words.

### T214. The career's event log: what happened, who knows of it, and what each made of it (the user, 2026-12-24)

The user: "I don't think it's enough just to additively boost or subtract "reputation" ... I think we need to know what deals were done, what specific slights or compliments given as they relate to the changes in numerics ... a log / audit table that includes the
event ID of what happened, what the choice was in that event, and what the additive effect on the world and relationships that resulted ... This would allow us to later determine that an NPC would be annoyed about something specific b/c it actually happened in the past.
More practically and immediately, that log/audit system would be used by the admiral in terms of figuring out what he knows."

**Why it is worth building: a number in the career mostly cannot say where it came from.** `applyEffects` (`scenes.ts`) adds `{ regard: "carrow", by: -1 }` and forgets why. `recordOutcome` (`standing.ts`), `hazarded` and `lostAshore` (`service.ts`) add to it directly, with
no cause. A cause is kept only where a writer also added a `ledger` line, which is a sentence and not a fact that code can read. The day in the convoy is boiled down to a `LetterDay` for the evening, and is gone when the letter is sent; the letter leaves only its
text and its `reading`. So in January nobody can be annoyed about something particular. **The treatment ledger already does it right** for the people (`treatment.ts`): entries with a cause, a weight and a time, and their spirits worked out from them. This is
that pattern for everybody.

**Three kinds of record, kept apart.** One table of events with their effects is not enough, because the letter is not the events: it is what the captain *says* of them, and he may leave one out or deny it.
1. **An event:** what happened, once. An id, when (the mission or scene, and the time in it), a kind ("escort-got-away", "took-the-credit", "praised-to-his-face", "promised"), who was in it, its facts as data (the *Furet*, fifteen killed), and, if it was a choice, the
   scene, the moment, and which was taken, with his own words if he wrote them.
2. **An account:** who was told of an event, by whom, and how: told, owned, excused, blamed on another, left out, denied. The letter is a set of these addressed to Sir Edmund, and so are Mr Ashby's log, the surgeon's list, the officer in the prize and the *Gazette*. **What Sir Edmund knows
   is the accounts that have reached him,** and what he saw for himself, which is written as an account of his own. Two that disagree are how he finds a captain out. Leaving a thing out is recorded as such, which is not the same as its never having happened.
3. **A consequence:** a number moved, whose, by how much, and **the id of the event that moved it.** Regard is the sum of a person's consequences from where he began.

**The rule that keeps it honest:** nobody is moved by, or speaks of, an event of which no account has reached him. A test checks it over the whole log.

**Not a database.** The log is a list in the career's save, plain JSON, read by a few pure functions (`knownTo(career, "carrow")`, `because(career, "carrow")`). A career writes some hundreds of entries by the look of the scenes so far (a guess, to be counted in E1), which needs no
index and no server. A database beside the save would have to be kept in step with it through the reload (`checkpoint`), the seeded replay and every test that builds a career in memory. In the save, a reload takes the log back with everything else. If it is ever too
big, the functions that read it are the one place to change.

**Steps, each landed by itself:**
- **E1. The log, with nothing changed in the game.** `src/exercise/career-log.ts`; every change of regard goes through one function that takes its event, the direct ones included. Save version 4, an old save's numbers becoming one opening entry each. *Proof:*
  every career test and the golden check as before, and each regard equal to its sum.
- **E2. The day at sea written as events,** from `dayOf` and the outcome: who struck, who got away, the dead, the false colours. **Built 2026-12-24** (`src/exercise/day-log.ts`).
- **E3. The letter as accounts.** Each matter he writes on is an account of the events it speaks of, with how it was told; the surgeon's list goes as another. Sir Edmund's answer reads those in place of `LetterReading`'s cells, word for word as now. **Built 2026-12-24** (`src/exercise/letter-log.ts`).
- **E4. The admiral's scene from what he knows** (**built 2026-12-24**, with T213; the condition is in the book's `known`, not in `When`, so that a book can still be tried and read through without a career)**.** The lightbox's `When` gains `{ knows: "carrow", of: "escort-got-away", how: ["leftout"] }`, and a book's lines may name the facts. Each saying chosen in a book writes its event of itself. This wants the career to
  open the lightbox pages, which it does not yet (T213).
- **E5. Deals.** A promise is an event with who is owed, what, and by when; keeping or breaking it is another that points back at it. First: the sloop promised to Mr Ashby, and the marines Sir Edmund lent.
  **Built 2026-12-27** (`src/exercise/promises.ts`; the handoff log, "T214, E5"). What Mr Ashby is promised in the game as it now is is the captain's word to Sir Edmund for the flag lieutenant's place; a sloop only if the captain speaks of asking for one in his own words. **For the user:** whether six of the twelve marines lost is a promise broken (ESTIMATE).
  **2026-12-28:** marines lost in the raids left to the officers, in the council's raids and in the boats are counted too, and only those who are left land again (`src/exercise/lost-men.ts`).
- **E6. For UAT:** `npx tsx src/cli/career.ts log [--who carrow]`, every entry in order with its consequences, and what that person knows. The numbers stay here, and out of the player's sight.

**E1 and E6 built 2026-12-24** (worktree `scenes-16`; the handoff log, "T214"). A career played through mission 2 writes 19 events, 39 accounts and 40 consequences, about 6 KB: tens and not hundreds, before E2 to E4 add theirs.

E1 and E6 first and together: they change nothing for the player and show at once whether the shape is right. E2 to E4 are the first that he will notice.

**What comes back later** from the log is T217 (`plot-hooks.md`). **Two men in one post** is T216.

**What it takes in:** "What he knows of the captain", "Promises" and "Threads" in `scenes-ashore-and-aboard.md`, section 5, which are proposals still. `ledger` and `treatment` become views of the log once E5 is in, and not before. **What it leaves out:** people who act by
themselves between scenes, gossip that travels by a rule, and any language model. A log is what those would want first.

**For the user, each with a default:**
1. **Do slights and favours fade?** The people's treatment halves with each mission. *Default: a person's regard does not fade, as now; the event is kept whatever is decided.*
2. **How does news travel?** *Default: only by accounts that a scene or a mission writes* (the prize officer reports; the *Phaeton* meets the *Furet*), so that whoever knows a thing can be shown to have been told it.
3. **May the player look back at it?** *Default: yes, in words, in his papers, and only what he would know himself:* what he did and promised, never what another man thinks of it.
4. **After a reload, does anybody remember?** *Default: no.*

### T215. Close the host's scenes folder: land its work, and mend the two faults found on the way (the user, 2026-12-24)

The user: "It seems like this project is ready to merge into the main branch and remove the -scenes folder entirely?" The picture scenes were made on the host in a folder of their own, `/home/steve/dev/at-your-peril-scenes`. The host has no more to do until new
character scenes are wanted, and the work goes on in dev-1. Do the steps in order.

1. **Land scenes-16.** (If you read this in `docs/design/tickets.md` on `main`, it is done.) Its work is in one file, a git bundle, which git can fetch from as if it were a repository. Do not merge the folder's branch `inn`: most of it is on `main` already as patches, and a merge
   conflicts in about 80 files. Start a worktree with `coord start scenes-16 --task "T215: land the host's scenes"`, enter it, and there run, one at a time:
   - `git fetch /home/steve/dev/at-your-peril-scenes/mail/landing/scenes-16/scenes-16.bundle scenes-16`
   - `git cherry-pick 5e928c93..FETCH_HEAD`
   - `./scripts/test.sh smoke`, and then `coord land`.

   It was made on `main` at 5e928c93 and goes on there without a conflict. If `main` has moved and something conflicts, mend it in the worktree. **Tell the user when it has reached `main`,** and not when it is only staged.
2. **`tools/scene/paint.ts` must not start without its ledger.** It buys pictures from OpenAI, and the user's limit is $20 in all ($9.63 spent by 2026-12-24). It adds up what is spent from `raw/stills/spent.jsonl` beside itself, and with no such file it counts from nothing. A coord
   worktree has no `raw/`, so there it would allow another $20. Test first (`test/scene/paint.test.ts`): with no ledger it paints nothing, spends nothing, and says to run it from the main checkout. The test calls no service. Until this is mended, run it only from the main checkout.
3. **`sail-table.ts --out` must not leave a path that works on one machine only.** A table written to a folder for comparing imports its type by the full path of the `sail-table.ts` that made it. Two such tables, the gun-brig's and the Albatross's, were copied into the game (beaa41ec, T136)
   and pointed into a temporary folder on dev-1, so the type check failed anywhere else. The two are mended in scenes-16. What is left is a test that no table in `src/trials/sail-tables/` imports from anywhere but `"../sail-table.ts"`.
4. **Leave the folder itself alone.** The user tells the host session when it may go, and that session stops what it has running there and removes it.

**Steps 1 to 3 done 2026-12-24** (worktree `scenes-16`). 2: `paint.ts` stops before it reads the key or the job when there is no ledger (`paint` in `tools/scene/paint.ts`, `test/scene/paint.test.ts`). 3: `test/trials/sail-table-quick.test.ts`,
"the tables kept in the game", reads what each table imports. Step 4 waits on the user.

Then go on to **T214**, the career's event log, steps E1 and E6 first. Its four questions for the user have defaults.

**What was moved to the main checkout** on 2026-12-24, at the user's word. Git ignores all of it, so it is in no repository and in no worktree, and `git clean` there would destroy it:
- `tools/scene/raw/`: the renders, the unfinished paintings and the ledger (3.5 GB).
- The OpenAI key, a line in `credentials/env.production`.
- `docs/references/local-licenses/`: licences kept for reference and not published. In it is `unreal-license.md`, Epic's licence for the Unreal Engine as the user saved it.

### T216. Who follows Mr Ashby: the captain chooses (goes with T210, F6) (the user, 2026-12-24)

The user: "I think in pelican there is just a 1st and 2nd officer? If so, the captain can promote the 2nd officer and replace with new 2nd or add a new 1st officer above the 2nd. Wherever the new officer is assigned and he's always going to be inferior to Ashby but
can grow and doesn't have to be an enemy. Let's leave this as a choice in the game without deep stats work now, and add that as a future feature in the roadmap".

It is so: the *Pelican* has two lieutenants, Mr Ashby and Mr Lisle. When Mr Ashby goes, the captain chooses:
1. **Move Mr Lisle up,** and a new man comes as second lieutenant.
2. **Keep Mr Lisle where he is,** and a new man comes over him as first.

**The new man is one person, whichever post he is given:** below Mr Ashby in skill (-1, as Mr Lisle is; Mr Ashby is 0), with a regard of his own beginning at 0, and no grudge. No other numbers. The words may say what each choice means; the game does not weigh them yet.

**Built 2026-12-24** (`src/exercise/following.ts`): the choice is made on the day he sails, at the end of the letters scene. The new man is Mr William Sayle (the user agrees to the name, 2026-12-24).

**This settles** the open question of the worktree `ashby-career`, and replaces the three candidates in `scenes-ashore-and-aboard.md` ("The replacement"), of whom Mr Treffry was better than this and soured.

**To do with it:**
- **The log must know men and not posts.** It names the ship's people by role, so a new first lieutenant would inherit Mr Ashby's causes, and Mr Lisle moved up would lose his own. His accounts and consequences go with the man, as `followedBy` on that branch does for the ledger.
- The man who speaks French is looked for by his French and not by his post (mission 2; Mr Lisle's name is also written out in `boats.ts`, `text.ts` and `gold-lost.ts`).
- `ashby-career` is not to be landed as it is: its talk is for later in the game (T210). Its machinery is taken from it.

### T217. Plot hooks: what the captain does that comes back later (the user, 2026-12-24)

The user: "we need some kind of "time bomb" system for things the captain does that set in motion things that will come back into the story later (plot hooks - and not all bombs I guess, the movement of Ashby to a flag LT role is a future hook too)."

**H1 and H2 built 2026-12-24** (`src/exercise/hooks.ts`): the small thing and the escort kept from Sir Edmund come out. **The plan:** `plot-hooks.md`, H1 to H5, its questions answered 2026-12-24: he finds out later; not everything comes out, but some small thing will, early, to teach the player that the game remembers. It stands on T214's log: a hook begins at an event there, and its coming back is another event that points at it. H2 waits for T214's E4. **H3 built 2026-12-27** with T214's E5: he asks for his marines in his letter after the service.

### T218. Mission 2 made playable by a captain who knows nothing of the sea (the user, 2026-12-25)

The user: "I think we're ready to move onto the secret-landing mission and playtest UAT there? Can you verify that this mission is ready for playtesting or if you want to do more automated work to verify that it's playable? Last time I tried it, it was far from playable."

**Built 2026-12-25;** what was tried, what stopped a player and what is left is in `docs/review/landing-words.md`. **Waiting on the user's UAT:** `npm start`, then Your career, which stands in Gorey roads just before the landing.

**The user's budgets, the same day:** $10 in all for Jev, $20 in all for generated pictures; worked within without asking, and reported after.

### T239. "Bring the cutter on board when she arrives" (the user's playtest, 2026-12-25)

**Built 2026-12-25.** "On board" was not read as "aboard", and the order given before she was alongside was refused. The words are read by the lexicon, with their tail ("when she arrives", "once she's alongside"). Ordered while she is on her way back, it is kept
(`BoatsState.hoistWhenIn`, `hoistWaiting` in `src/orders/boats.ts`), and the hands hook on when she lies alongside and her officer has reported. A boat not on her way is still offered the recall. `test/cli/recalling-the-boat.test.ts`, R7.

### T234. Weighed, and lying head to wind: the master offers to cast her (found in T223 and T232, 2026-12-25)

The anchor comes up and she lies head to wind under bare poles. A bare "weigh anchor", or sail ordered alone while she is in irons, brings no offer: she gathers sternway, or lies there, till a course is given. The master is to say that she will not pay off of
herself, and offer to cast her on the better tack, naming it and why (the land, the wind, the course last wanted). A course given does it already (T232). **Built 2026-12-26:** he asks within seconds of her being free of the ground, naming the tack with the deeper water by the chart, or
the way her head is falling (`castChecks`, `Vessel.weighedAt`). Found on the way: with only sail ordered she paid off of herself and ran at five knots into the shoals, nobody conning her; he asks then too.

### T235. At the pickup the surf is judged too soon (found in T224, 2026-12-25)

The officers judge the surf by daylight, more than three hours before the boat could go in. They are to judge it when it matters, and to say what they expect if asked before. **Built 2026-12-26:** until half an hour before the friends' light is due the master says once what he sees, whether a boat could go in as it
is now, how many hours there are for it to change, and that he will look again (`surfForetold`, `tooSoon` in `src/orders/surf-counsel.ts`); then he judges it, and the first lieutenant asks. Remedy 4 of `docs/review/where-the-night-goes.md`.

### T236. Boats in heavy weather, beyond the raids (found in T233, 2026-12-25)

A raid left to chance in force 6 sends nobody, for no boat could land. Cutting out a vessel uses boats too and had no such rule. **Built 2026-12-26:** the same force stops it, nobody sent and nobody hurt, and she lies there still (`reportDay`).

### T237. The scene page in the type check (found in T227, 2026-12-25)

`./scripts/test.sh typecheck` does not read `tools/scene`, which has three older errors of typing. With TypeScript 7 it costs about a second. *Done, 2026-12-25.*

### T240. The false lights, by themselves, to learn whether they are fun (the overnight review's question 2, 2026-12-26)

Step 1 of mission 3 (`mission-3-sketch.md`, beat 6). **Built 2026-12-26 as a prototype,** `npm start false-lights`, in no menu and no career: `the-false-lights.md` has the rules, the measures, six nights played by hand and an honest account. The builder's judgement: fun for the first
hour, flat after about seven o'clock. *Waits on the user's play,* and on the six questions at the end of the note.

### T238. The other batteries of the bay, to be played (the user's playtest, 2026-12-25)

Only Erquy's can be played by hand; Fort-la-Latte, the Roselier, Bréhat and Saint-Quay are left to chance, and the game now says so. Each wants its ground, its battery and a way in. To be weighed after the cutter game is judged, for a landing taken in by hand
would be a part of each. *Waits on the user.*

### T219. The Jersey scenes in paintings, and mission 2's opening written again (the user's playtest, 2026-12-25)

The user, playing it: the introductions tell and do not show; the words break our own rules; what cannot be known yet is declared; the nephew's request is not clear, and the obvious answer to it is missing; the captain should be able
to ask for a pilot, and be thought the better of for it; six-hour tides are no mystery to seamen; and "word goes over the water to their friends" is ridiculous, for the passengers are the word.

- **Built:** three books in the lightbox, with insert cards for the paintings; the friends' light from dusk on every night; rule 9 of `narrator-style-guide.md`. All of it is told in `the-jersey-scenes.md`.
- **For the host tonight:** the 28 paintings, "For the host" in `the-jersey-scenes.md`. *Not started.*
- **Built 2026-12-25, the captain's own words** (the user: "In the key moments"): any scene of the lightbox may hear them (`the-lightbox.md`, "In his own words"), and six moments of these three do. Measured on 208 lines (`docs/review/jev-own-words`).
- **Built 2026-12-25, the scenes a better game:** every choice costs something, and what is learned is used (`the-jersey-scenes.md`, "What each choice costs"); Renouf's twenty guineas.
- **Built 2026-12-25, a storyboard of any scene,** drawn from its book (`tools/scene/storyboard.ts`).
- **Built: what a pilot is worth at sea** (2026-12-25). The user: "we get better data on our charts and he will notice if we off course or too close to land in useful ways". With Renouf aboard the master knows the tide along the shore from the start, her circle on the chart is smaller,
  what the old chart has wrong is pencilled on it, and he speaks of the ground, the tide and the land. The handoff log has the figures.
- **For the user:** the council's answer on who is to be listened to changes the two men's regard and nothing at sea. Should it?

### T233. The end of mission 2: whose letter he reads, and the raids he never made (the user's playtest, 2026-12-25)

- **The letter** (the user): the captain sees no letter of d'Auvergne's, only Sir Edmund's, which tells him of the praise if it was earned and is stony if it was not. To answer Sir Edmund and to burn the letter may both be done. Built; the lost gold's scene the same.
- **The raids:** only Erquy's is played. The others are left to the officers and decided by chance, and the morning did not say so: the user was credited with Fort-la-Latte and did not know why. To be said in the morning's choices at the least; the user has said how (2026-12-25): "we can identify that you can choose to play the raid or leave it to chance of a random roll". Every raid asks which; those whose battery is not yet built say so (with T227 C1's agent). To build after that: the other sites, so that each can be played.
- **Held back in heavy weather** (the user): given up in force 6 or more, the first lieutenant and the people think the better of him, once in the week (`heldBack`, `exercise/service.ts`). Built.

### T232. "Make all sail she will bear for course N" (the user's playtest, 2026-12-25)

Weighed, lying head to wind under bare poles, the order was taken for the sail alone: Jev read "carry_sail" and the course was dropped without a word. The sails filled aback, and nobody boxed her off until the course was given again.
Mended: sail with a course is two orders (`sailForCourse`, `command/interpret.ts`), so he boxes her off at once; and an order for sail read by Jev with a course left over asks about the course (`courseNamed`, `command/decide.ts`).

### T231. Going below with the clock stopped (the user's playtest, 2026-12-25)

"Go below" and "go on deck" were taken with the clock stopped and then hung, the walk being game time. Refused now, with what to do first: resume, or answer the question that stopped it. Built.

### T230. "Proceed 1.8 miles" (the user's playtest, 2026-12-25)

A distance with no course is an order to run on, as she is steering, for so far; the distance alone is the same order (`runOn`, `command/lexicon.ts`). Built.

### T229. The raid that could not be left, and the lost topgallant mast (the user's playtest, 2026-12-25)

The third day, a raid on Erquy in force 6 with no landing to be made. Four faults, mended: "stand out to sea" did not end it; quitting it left the career asking for the same raid for ever; the master under "all the sail she'll bear"
set topgallants in force 6 aft, said he was afraid for the mast and took nothing in ("next" had no part in it: the same comes of waiting); and the sea took no account of the wind's coming off the land.

- **Left:** in the morning's choices, an officer to say that the weather is against landing on that coast (the council, T227).

### T228. The chart table's mouse, rule and pencil (the user's playtest, 2026-12-25)

Handed to the deck session (at-your-peril-e9, worktree deck-faults): the sailing directions stay open until shut, one at a time; a right-drag moves the sheet and brings no menu; a rule from the ship as well as between two points; a
pencil's grain on the lines; any line under the cursor highlighted under every tool, and a right click rubs it out.

### T227. The council in the cabin, and the chart of the whole bay (the user's playtest, 2026-12-25)

Plan and the user's answers: `the-council.md`.

- **Built:** C1 (the chart, the choice by place); C2, C3 and C5 (what each man knows, the council at breakfast in the terminal and on the page, the plan for the week, how each man takes it), 2026-12-25; C4 as twenty cards; the captain's own words at the decision, read by Jev; its storyboard (`docs/review/storyboards/breakfast.html`).
- **Built 2026-12-26, from the diary of a player who knew nothing of the code:** each man of one mind through a breakfast, the second part of a plan only offered, the hours in the evening's report the master's; and a vessel cut out by a plan that the captain settles, seen from the
  deck, with one thing to decide (`the-council.md`, "The cutting-out").
- **Mended 2026-12-26, from a second player's diary** (`the-council.md`, "A second player's diary"): his own order replaced by another man's plan; the passage back to the cove; five things that contradicted themselves.
- **Mended 2026-12-26, from a third player's diary** (`the-council.md`, "A third player's diary"): a number taken from a list he had not been shown; plain orders read at the council without a key; vessels that cannot be cut out answered by an officer; no words outside the story as a settled raid begins; what he did in the night told him afterwards; what a look into a harbour is worth; six contradictions.
- **To do:** the pictures painted on the host (`the-council.md`, "For the host: paint them", about $2, nine of the night with the boats, about $1.20, and ten of a raid, about $1.30); C6, mission 1's morning.
- **Built 2026-12-26:** a raid that cannot be played (every battery but Erquy's) settled and seen in the same way, on a table and in words of its own (`the-council.md`, "The raid left to chance").
- **For the user:** whether a morning with nothing in reach should have one more choice, a boat along the shore at dusk to look into a harbour (recommended: yes, after the pictures).

### T226. "Next" with work in hand, the night's work done, a course given mid-tack, the cutter's marks (the user's playtest, 2026-12-25)

- **Built.** `anchorInHand` and the stops at up and down and a-weigh, the end of the night told (`src/cli/session.ts`); `questionCourse` in the middle of a manoeuvre (`officers.ts`); the boat's marks rubbed out (`boats.ts`); `Known.again`.
- **Found, small, not mended:** ordered to a course a few degrees inside the wind, he says "She'll not lie NW by W: NW by W is as near as she'll go" (300 with the wind north: both round to one point); and ordered in the middle of a tack to a
  course on the tack she is going to, he says he will wear her round, when finishing the tack would bring her there.
- **Built:** the master puts her on the line of one bearing: the friends' light, or a single mark on the shore (`placeByBearing`, `dead-reckoning.ts`; the user: yes).

### T225. The two lights, and the plan of the night told (the user's playtest, 2026-12-25)

- **Built:** `src/orders/night-signal.ts`. He tells the captain the plan of the night once, lying quiet off the cove; two lights put the landing off to tomorrow; he offers them; "can we send the cutter out?" and "can we see the light from here?" are answered.
- **Built, the cost of leaving with no signal** (the user, 2026-12-25: "Patrol, then a death"): the friends waited in the open and a patrol took one of them; the next night's beach is watched; the nephew may be killed covering the
  landing (seeded, about one time in two, ESTIMATE), told by the boat's officer when he is back; Captain d'Auvergne thinks the worse of him. The mission can still succeed. `service.unsignalled` is kept for it. Hold it to the rule on false information.

### T220. The soundings, and how far out her position may be (the user's playtest, 2026-12-25)

- **Built: the soundings on the slate,** beside the log: the last cast and when, and the chart's depth where the master has her (`src/present/soundings.ts`); in `status` too.
- **Built: her position as a circle and not a point,** and the master telling of a fix by the land. The user: "for sailing near shore, the estimated wrongness of our position should be shown, and it should vary from reading to reading, so our position remains uncertain: while giving a plausible
  path through the water (not jumping around on the chart ...)". Hidden in the open sea.

### T228. The chart table's tools (the user's UAT, 2026-12-25)

*Built 2026-12-25 (worktree `deck-faults`), the page's alone; what was found is in the handoff log.* The user: "the 'sailing
directions' on the chart are good but they don't stay open until closed ... If a different one is opened, the formerly opened
should close, and all closed when the open one is manually shut. ... Right drag should not open a context window, but instead
drag the map like 'Move' -- The rule should have two buttons maybe (or two modes) - one is to take a rule from the ship:
distance and bearing locked to the ship. Another is what we have now ... I'd also like a bit of a charcoal pencil effect on the
lines. Also lines should be easier to erase. Moving the cursor over any line should highlight it in all cases and right clicking
while the line is highlighted to delete it."

1. The directions stay open, one set at a time, at the place he was reading, until he shuts them.
2. A drag of the right button moves the sheet from anywhere at the table, and no menu opens.
3. "Rule from the ship": her latest pencilled place to the pointer, no button held; a click pencils the leg. "Rule, two points" as before.
4. The pencilled lines have a pencil's grain. Her track stays in red ink, and the engraved chart as it was.
5. The line or mark under the pointer is lit under every tool, and a right click rubs it out. Ctrl+Z rules again the last of his own
   legs. **Not built:** bringing back a mark of the master's, which is the game's and needs an order of its own (`src/orders/chart.ts`).

### T221. Five drawing faults on the deck page (the user's UAT of the landing, 2026-12-25)

The user, playing the landing on the deck page. The page's drawing only: nothing in the game changes. *Built 2026-12-25
(worktree `deck-faults`); what was found is in the handoff log.*

1. "Shore fog but it overlays in front of the ship - so a clipping problem?" The charted shore's band of doubt. It lies
   behind her hull, rigging and sails and any vessel in sight, and is pencil hatching, not a haze.
2. "Cannon rendered as shiny when I believe cannon would be flat black iron (or blacked)?" Matt blacking.
3. "Weird rectangular object pointing off the side of the ship ... not attached to anything else - there's one in the bow on
   both sides." The catheads: timber, strapped to the rail, the tail on a post on the deck, a knee under it from her side,
   the anchor hung from its head; every class.
4. "The crosshairs for the telescope have disappeared somehow part way through playing this level." The cross was drawn all the
   time, and could not be seen: a pale hairline on a dusk sky, on the sails and on the white band. It has a dark edge now.
5. "She was 10 meters off and I couldn't see her at all, so it seems like she was not being drawn at all." The cutter by night, black
   on black water. A boat or a mark is a dim shape close to, by starlight only, and is gone where the watch lose her.

### T222. The master keeps slow speeds (the user, 2026-12-25)

The user, in the UAT of mission 2 (the *Pelican*, the night of the 28th, wind WNW 16 knots): "I have ordered 4 knots, 3 knots, 2 knots and the speed doesn't seem to go down as expected - am I just being impatient or is there a problem with sailing these speeds?"

**Built 2026-12-25.** There was a problem. In the brig the master slowed her with sets of whole sails spilled, and they took away her balance: her head went from her course with the wheel hard over. He now eases every sail alike, says that it will take a few minutes, and reports when
she is down to it. The cause and what was built are in the handoff log, "T222".

Before and after, the landing level (seed 44253, the 28th), ten minutes at each speed asked, both by one script on 2026-12-25 (rms is how far her speed was from the one asked, in knots, after the first four minutes; "off" is the most her head went from her course; the helm is the most after the first four minutes):

- **NE, before:** 4, 3 and 2 knots: rms 0.44, 3.81, 0.40; 24°, 147°, 4° off; 35°, 35°, 12° of helm; asked for 3 she came to sternway of 2.4 knots.
- **NE, after:** rms 0.34, 0.18, 0.07; 3°, 5°, 5° off; 5°, 7°, 14° of helm; within half a knot in 84, 18 and 50 s.
- **N, before:** rms 0.42, 0.89, 1.20; 52°, 53°, 46° off; 35° of helm.
- **N, after:** rms 0.35, 0.18, 0.16; 10°, 11°, 17° off; 7°, 9°, 19° of helm; 82, 17 and 34 s.
- **SW, the user's, 67° off the wind, before:** rms 0.41, 0.74, 1.37; 47°, 65°, 70° off; 35° of helm; asked for 2 she stopped altogether.
- **SW, after:** rms 0.40, 0.21, 0.17; 3°, 5°, 5° off; 6°, 9°, 10° of helm; 100 s, at once, 28 s.

A first measure, on the morning's `main`, had NE worse still before (rms 2.33, 1.75 and 2.12, sternway at every speed): once her head is lost, how far it goes is chance.

The keeper's bench, before and after, on the code as landed (seeds 1 and 2; how near she was held, rms; the most helm; the mean time to come within a quarter of a knot; steps of speed never come to so near):

- **Albatross, 13 knots of wind:** 0.38 kn, 35°, 86 s, none of 20; now 0.27 kn, 6°, 72 s, none.
- **Albatross, 16 knots, the wind abaft the beam:** 0.91 kn, 35°, 75 s, 2 of 30; now 0.27 kn, 14°, 68 s, none.
- **Albatross, 16 knots, the wind forward of the beam:** 0.88 kn, 35°, 76 s, 2 of 30; now 0.27 kn, 15°, 75 s, none.
- **Apollo, 13 knots:** 0.22 kn, 30°, 150 s, none of 20; now 0.22 kn, 30°, 149 s, **1**.
- **Apollo, 16 knots, the wind forward of the beam:** 0.35 kn, 35°, 134 s, 2 of 30; now 0.29 kn, 35°, 136 s, **3**.
- **Thames, 13 knots:** 0.20 kn, 26°, 111 s; now 0.20 kn, 26°, 115 s; none of 20 either way.

**In fights** (the old keeper on `main` 0606b3f0 against the new, the same seeds, real damage, the escorts under their commodore; `./scripts/test.sh escorts`; 95% intervals in brackets). The new keeper is not shown to be worse in any, nor better:

- **The lugger first, then the gun-brig (the demo's plan), 40 seeds:** both beaten in 31 (62 to 88%), now 38 (83 to 99%); lost 9, now 2. Of the seeds that went differently, 2 were won only before and 9 only now (sign test, p = 0.07). Our men out 41, now 34; guns lost 2.2, now 2.0; on station 22% of the time, now 25%.
- **The gun-brig first, then the lugger, 80 seeds:** both beaten in 12 (9 to 24%), now 7 (4 to 17%); lost 14 (11 to 27%), now 9 (6 to 20%); 9 won only before, 4 only now (p = 0.27). The gun-brig struck in 66, now 71. Our men out 37, now 33; guns lost 2.4, now 2.1; on station 8% of the time, now 6%; station left 2.3 times an hour, now 1.8.
  The first 40 seeds had it 6 to 1 against the new keeper (p = 0.06), so 40 fresh ones were played: 6 and 6. In the five games traced, the win went or stayed with the lugger's being in reach when the brig struck. In the one followed second by second (seed 34, won before and now the lugger got away) our fore and main braces were shot away in that minute, the yards stood fast and she gathered sternway: read from the trace, not tried without the shot.
- **The sham fight, coded captains, 40 seeds:** the *Circe* beaten in 37 (80 to 97%), now 39 (87 to 100%).

The demo's day was changed from seed 4, on which the gun-brig now beats the sloop, to seed 1, the first in order. Of seeds 1 to 16 the script meets par at all but 4, 6 and 9.

**Left:** the Apollo's one step more in each not come to within the quarter knot; the frigates still carry much helm on their ladders; and with either keeper the master lies within half a cable of the station ordered on a fighting escort for only a small part of the time (the figures above).

### T224. A tidal current at the cove (the user's playtest, 2026-12-25)

The user chose: "Realistic (Recommended): Runs along the shore, strongest at mid-tide, slack near high and low water, weaker close in. It swings you at anchor, pushes the cutter sideways, and puts the master's reckoning out. Renouf knows it; without him you find out."

- **Built 2026-12-25:** the stream, the master finding it and allowing for it, his doubt made honest, the boat's officer laying off for it, the search along the shore for a light that is late, his word that she gains nothing beating against it, "how is the tide setting?" (handoff log, "T224").
- **Left for Renouf's session:** what he says of it at sea, and giving the master his knowledge.
- **Found, not mended:** the officers' counsel on the pickup's surf is given when she comes within two miles by daylight, by the surf there is then, three hours and more before the boat could go. In one run (night 8, seed 1, before the mends) that sent a captain home from a night that was fit by eight.

## Overnight 2026-12-18 to 19 (the user: "work all night on both missions, and we can do UAT in the morning. See how far you can get on the roadmap.")

Both missions finished for a UAT of each in the morning, then the roadmap's next plans written for the user's
go-ahead. Who does what:
- **at-your-peril-4b:** land the fight package (T97, T98, T105 items 4 to 6, the yaw; seeds moved, the user's
  yes). Then the Albatross recalibration toward the Cruizer trial (sail tables while the machine is quiet), then
  the 20-seed first-command measure again on the recalibrated sloop, then T99 (the 24-pounder choice).
- **at-your-peril-75:** T110 (mission 2's costs and its close), then T107 part 3 (yaw to fire) once the yaw is on
  main.
- **at-your-peril-ce:** sweeps S5 (shot away) and S7 (the French use), the calm first command as the demo, and
  the 20-seed measure of what sweeps change.
- **at-your-peril-21:** T108 W6 (veer to fire) once the yaw is on main; then **K0, the ship's company plan**
  (`ships-company.md`'s work breakdown), built around nerve in action (`the-full-game.md`, pillar 2;
  `docs/references/morale-in-action.md`): the officers' skills, the treatment ledger, confidence and nerve, the
  first promotions, the research K0 names. A plan for the user's go-ahead, not built.
- **at-your-peril-48:** the paid re-record when the order-bearing landings are on main (the user's approval in its
  own window): **done 2026-12-19 morning**, every queued order taught (`rerecord-queue.md`, "Done"). Then **mission 3's
  plan** (done: `the-fleet-is-out.md`): the Brest fleet sails for Ireland, 15 December 1796, and the sloop scouts
  it in a winter gale and carries the news (`the-full-game.md`, chapter 1). A plan for the user's go-ahead, with
  its research note, written as `a-particular-service.md` was.
- **The coordinator:** relays, keeps this file, and has a morning summary ready: what landed, what each UAT
  should look at, and the questions the plans raise.

Nothing that changes a fight's difficulty is turned before the user's playtest (the levers, the broadside's
shock, nerve in action).

## Interview 2026-12-18, afternoon: the fair fight, the Pelican, mission 2's choices, the pipeline

**Decided in the interview, no work needed:**
- **The difficulty targets are for real damage** (fair fight about 50%, false colours about 75%). Umpires' figures
  are reported but not targeted.
- **False colours is not retuned now.** The user: "None of this may matter if 24lbr guns become the benchmark."
  Re-measure after T97 to T99.
- **Mission 2 keeps the fix by the lead** at the opening (1.9 to 3.7 km of doubt, fixed by a line of soundings).
- **Mission 2's consequences stay as built** (`mission-2-joined.md`, J7: stranding on sand and on rock, men lost
  ashore, the admiral's regard per marines lost, the close's letter). Judged in play.
- **Seed sweeps stay in every staging round.** The user: "Keep in every round, but be conservative about how often to
  run seed sweeps, so that ideally it's infrequent and development work takes up more of the wall clock for each
  worktree." Hence T101.
6. **The mark glides, never jumps** (the user, 2026-12-20: "It's ok for the open triangle to drift as the master
   adjusts for full and by (or any other course) but slow the drift/movement down so it's [not] jumping rapidly -
   have it glide slowly as the course is adjusted, interpolating movement every maybe 2 or 3 seconds (your judgment
   is fine)").
   - The page takes a new aim for the mark at most once every 2.5 s of real time.
   - The drawn mark eases towards it over about 2.5 s, the short way round the compass.
   - This is real time, not game time, so the mark stays calm at ×60.
   - A new order from the captain (a new compass course, or full and by given) moves the mark over half a second, so
     the order is seen to take.
   - The pure function that places the mark takes the time, and is tested:
     - a wandering aim gives a smooth path;
     - a new order arrives within half a second;
     - from 359° to 1° it goes the short way.

### T97. Why the close fight did not pay: carronades at close range, the Pelican's speed, ranging up (at-your-peril-4b) (the user, 2026-12-18)

**The user** on the fair fight being too hard (5 and 7 wins of 20): "I don't want to nerf tactics. But as with
first-command, I don't want the enemy captains to win because they execute tactics perfectly, their crews are
perfect, and they have superior, continuous situational awareness. Playing from the first person is much harder, and
gives a much stronger sense of how hard naval combat is to get right." And: "I want to try to keep period accuracy and
physics. ... carronades are supposed to be much lighter than long guns, though their shot presumably are much heavier.
They also load much faster I think? So the fact that the Vigilante is standing off successfully is peculiar. The idea
of the period was I think 'take a broadside or maybe two on the quarter or nose, and close to cable length and stay
there pounding the enemy.' With the weather gauge this should be do-able, but I wasn't able to do it at all in the last
UAT." The Pelican "does feel like a bit of a slug in first-command".

**Standing on for way stays** (it is a tactic). The investigation comes first, before any retune (the user's choice).
Report to the main session with the fixes proposed; build only what is plainly a fault against period sources.

1. **Carronades at one to two cables.** In the user's fight (`vigilante-fight-analysis.md`) the Pelican fired 67
   rounds at the Vigilante, all but one inside two cables, and killed two of her men. Check our hit rate at 1 to 2
   cables and the harm a 32-pound ball does to a small brig's side, guns and people against period accounts
   (`docs/references/damage-reports.md`, actions of carronade sloops and brigs against gun-brigs and corvettes).
   Check the carronade's rate of fire against the long gun's (`drill` in `src/ship/guns.ts`).
2. **The Pelican's speed, light airs most of all.** Her targets are the Apollo's scaled by Froude's law on length
   (`ALBATROSS_SPEED`, about 81%), at every strength of wind. In light airs speed goes more by sail area against
   wetted surface than by length. Find period sailing reports of the Albatross or Cruizer class (the Admiralty's
   reports of sailing qualities; captains' letters) and propose targets from them; recalibrate if they differ. The
   gun-brig's targets are the Pelican's less a tenth (close-hauled) and about 3% (running): re-derive them from
   the same reasoning.
3. **Ranging up.** From 91 minutes the Pelican was within 1.1 to 2 cables for 36 minutes but on the brig's quarter,
   chasing nearly bow-on, so her broadside seldom bore while his did. Say what a period captain does there (yaw to
   fire and lose ground, crowd sail to range up on his beam, cross his stern to rake) and whether the game lets the
   player do it: the orders, the master's sail work, the time it takes.
4. Then re-measure the fair fight and false colours, 20 seeds, real damage, both plans, and report.

### T98. French crews, not perfect: seamanship over tactics (at-your-peril-4b, after T97) (the user, 2026-12-18)

**The user:** "Crews, not perfect. Misjudged tactics a bit but not suicidal. I think poor seamanship execution, not
poor captain's tactics is the fault that I've read in historical accounts of the English beating the French time and
again."

1. French gun crews in 1796 slower to load and less accurate than ours, and slower and less sure in sail handling,
   tacks and wears, each by the ship's drawn character (ESTIMATES, sourced in a research note where the period gives
   figures). Their captains' tactics stay sound; a small chance of a poorer choice, never a suicidal one.
2. Their awareness by lookouts' reports at intervals, with doubt, was not chosen: leave it as it is.
3. Re-measure as T97's step 4.

### T99. The armament choice: 24-pounder carronades for the 32s (at-your-peril-4b or a new session, after T97 and T98) (the user, 2026-12-18)

**The user:** "between success in first-command and this fight, the captain is given the option to switch out the
32lbrs for 24lbr carronades, and if he doesn't then losing [at] 35% and not using false colours is on the player's
choice and agency. Intuitively a player will think 'why would [I] swap 32's for 24's?' And we should give him some
expert support from the master and the 1st LT that while 'we won't hit harder, we'll be faster and more weatherly, and
in many fights that can make the difference.'" Offered **at fitting out, before the first command, and again at every
refit** (the user's choice: both).

1. **Honest physics, period accuracy** (the user's choice). The guns' and the shot's weight, and their height, go
   into her mass and stability (today `displacement` is fixed and a gun's `weightCwt` is not counted). Sixteen
   32-pounder carronades at 17 cwt against 24-pounders at 13 cwt is about 3¼ tons, with the shot perhaps 5 tons: about
   1½% of her displacement. So the swap makes her a little stiffer in a breeze and gains almost nothing in light airs.
   The officers' advice says what it truly buys, by the model, not a promise the ship will not keep.
2. The scene at fitting out and at refits, in the career frame (`the-career-frame.md`), with the master's and the
   first lieutenant's counsel; the choice kept in the career save.
3. Measure the fair fight with each armament after T97 and T98 and report. If the 24s turn out to matter little,
   say so to the main session before building the scene.

### T100. A lee shore: the master's anchor, let go in time (at-your-peril-75) (the user, 2026-12-18)

**The user:** "Master should offer it, but there's a technique to follow which is to drop anchor before you need it
(away from shore) and pay out cable to secure to the seafloor. So if the master thinks we are too close to shore,
he'll complain/notice that dropping anchor here might not provide enough scope and beating back upwind away from shore
might be the only option."

1. When she is setting down on a lee shore, the master offers to let go an anchor **while there is still room for the
   scope** she needs (`anchoring.md`'s scope rule by depth and weather), far enough off that she brings up before
   the shore. He offers it early, not in extremity.
2. Once she is too close for the scope, he says so: letting go here would not give her the cable to hold, and
   clawing off to windward is the only course. He never lets go of his own accord.
3. Research note first (anchoring in a lee-shore emergency: when, how far off, the scope, backing an anchor), in
   `anchoring.md`'s research or a new section. New order phrasing through the parser, queued for the re-record.

**T101 (the runner waits for a batch) is built** in claude-coord (792fdd0) and switched on here: `.coord.json`'s
`"batch": { "landings": 3, "waitMinutes": 30 }`. **T102 (the replay that never ended) is mended** by ce (b2600d8): the
replay was given a play.ts command log, whose header has no game time. Every session's brief now says: put a time
limit on debugging runs, and stop your own background processes before `coord end`.

**T97's findings (4b, 2026-12-18) and the user's answers.** The close fight did not pay because a rule for wounded masts
(`spareWounded`, T28's fix) held the Pelican to reefed topsails in force 2 from 90 minutes on, at 2 to 3 knots against
the Vigilante's 3 to 4. Her carronades were not at fault (64 rounds struck down 16 of the brig's men, a fifth of her
company), nor her hull's speed in light airs (3.93 knots on the beam in 6 knots of wind, against the gun-brig's 3.77).
Lying on the brig's quarter, she fired 64 rounds where 8 carronades a side could have fired about 200. Decided:
- **Built as plain faults** (the main session's word): a wounded mast spared by its load at the present wind, not by
  a blanket rule; the analysis doc corrected.
- **The carronade's rate:** drill 0.6 of a long 18-pounder (the user chose it over Carron's absolute "twice in three
  minutes", which with Collingwood's sourced long-gun rates would have made carronades slower). A well-drilled
  carronade fires every 60 s, a long 6 every 80 s, a long 18 every 100 s. ESTIMATE, sourced.
- **New words** for fighting from the quarter: "range up on her beam", "shake out the reefs", "crowd sail", "yaw",
  "bear up and rake her", "come up on her weather beam"; queued for the re-record.
- **Sweeps** for brig-sloops, gun-brigs and luggers: yes, after T98, from a plan in the repo.
- **The Albatross recalibrated** toward the 1799 Cruizer trial ("almost seven knots" close-hauled, "very weatherly"):
  yes, later, after T98 and the re-measure.
- Order (4b): the mast rule and the doc; the carronade rate and the words; T98; the re-measure (20 seeds, both
  plans, real damage; the mast rule alone, then all together); sweeps; the recalibration; then T99.

### T104. Sailing directions for the captain (at-your-peril-ce, with 21 on Faden) (the user, 2026-12-18)

**The user,** on reading Faden's *Petit Neptune Français* (1793): "I'm also seeing sailing instructions for arriving
into different areas. That might be relevant for the fort raid (probably the bay doesn't rate instructions - kind of
the point if we are dropping people of secretly). But having those instructions for how to enter different areas
seems really great: we can give those to the captain and make sure the levels allow for using the instructions
successfully."

1. The captain can read the sailing directions for the coast he is on, in the cabin and at the chart table (an
   order or a game control, through the parser if an order). Faden's text verbatim where he gives it (public domain;
   the scan is at `~/dev/sources/at-your-peril/`, outside the repo; page map from the main session to 21).
2. **Where Faden is silent** (Erquy roads, for the raid and the pilotage trial), directions written in his style from
   our coast model, shown as from another source (a Jersey pilot's notes, or the French *Neptune*), and marked in
   the docs as the game's own (the user's choice). The landing cove has none, by design.
3. **The levels let the directions work:** a test sails each set of directions as written (marks, bearings, depths
   at the stated tide) through our coast and comes in safe. Where the coast model and Faden disagree, say which to
   follow before changing either.
4. Faden's soundings are in French fathoms of five French feet (his advertisement, p. 10 of the scan): about 1.62 m,
   not the English 1.83 m. Check what our chart and the master assume.

### T105. Masts and rigging struck too often? (a report-only agent, then 4b) (the user's UAT note, 2026-12-18)

**The user:** "I have noticed that balls are hitting the masts very frequently. Is this period accurate? Or maybe it is
but they are being reported as a problem too often? My sense that masts were hit at all or hit in such a way that
masts were damaged or torn down was relatively lucky and rare in this era. ... Also rigging is being torn very often and
I think the french are firing ball not chain. ... I think I've read of frigate or 3rd rate action where the captain
reports firing for 60 or 90 minutes and taking damage but no masts going over or sails ruined? I'm seeing all of that
in fights with many fewer balls in the air over much shorter time periods."

**Found** (`docs/review/mast-hits-2026-12-18.md`, 48 fights): no lower mast or topmast fell in any fight, which fits
James's actions for the winning ship (1 in 13 lost one). But the Pelican's masts take about 8 strikes a fight, half
under 5% of the mast's strength and a third single grape balls, and the carpenter reports every one; about 13 braces,
sheets and stays are cut (within the period), each announced; both courses split in most fights in force 2 and 3 (too
many: Douglas, "only small holes" in moderate breezes). The French: the gun-brig's balls aimed at the hull fly high (the
roll's timing and our low rail); the lugger, always "careful", lays her whole broadside at our rigging, chain inside 4
cables. Grape is aimed 2.5 m above the water, over the Pelican's rail.

**The user chose, wording (at-your-peril-75, after T106; changes no fight):**
1. A mast reported only for a strike taking 5% or more of its strength, never for grape; the words graded by the
   strength left (struck, wounded, badly wounded, tottering); a ball through the side into a lower mast below decks
   told too.
2. The first lieutenant asks for men to fish a mast only below about 0.8 of its strength.
3. The boatswain's brace and sheet cuts gathered into one report every two or three minutes; a cut stay told at once.

**The user chose, fights (at-your-peril-4b, into the T97/T98 re-measure):**
4. A sail holed by a set area of canvas per hit, divided by the sail's size; holed sails split by the wind's strain
   in the rig-loads model, not at a fixed count.
5. The careful French captain by the French manual: aims at the hull, fires on the rising roll, chain only within 2
   cables. **Not** two guns a side with chain: the user, "If the french can arm a mix of chain and ball, we should be
   able to also: I'd suggest this is an advanced tactic and mentioned further down in the roadmap but not implemented
   for either side now." Every gun of a broadside carries one kind of shot (`the-full-game.md`, pillar 1).
6. Grape aimed at the target's rail less about 0.7 m, or grape passing over a low rail strikes the men on deck.

Mast wounds and the rigging target are not made smaller: no masts are falling.

### T106. The first lieutenant notices what she is firing and at what (at-your-peril-75, after T100) (the user, 2026-12-18)

**The user:** "when the enemy is firing chain or grape, and targeting (so if the other ship is not targeting the hull
with ball, the actual aim point and shot should be noted), that should be noted by the first LT. Since it's hard to
see that in a video game and presumably quite easy to notice that on a real ship (that should go in regardless of the
findings above). The LT would only notice this after the first time the other ship fires with new target or
projectile, not when the decision is made to change shot or aim point."

1. When an enemy's broadside arrives with a shot other than round, or aimed other than at our hull, the first
   lieutenant says so: "She's firing chain at our rigging, sir", "Grape, sir: she's sweeping our deck", "She's firing
   high, at our masts and rigging". Round shot at the hull is the default and is not reported.
2. **Only from what arrives,** never from her decision: the first round of the new shot or aim to reach us (or pass
   close over, for a high aim that misses), and once for each change. A change back to round at the hull is said
   too ("She's back to round shot at our hull, sir"), once.
3. What he can tell: the shot by its sound and what it does (chain and bar howl and cut rigging, grape rattles and
   sweeps the deck); the aim by where it strikes or passes. Where her rounds strike tells the aim; a miss high tells
   it too. The rule reads what struck or passed (`raking-fire.md`'s strike log), never her captain's mind.
4. In the officers' table of findings (`src/orders/findings.ts`), with the auto-pause's normal treatment; the god
   view shows the truth beside it. Help and the player guide updated.
5. **In the sham fight** (blank shot, nothing arrives), he passes on the umpires' word by the same rule, once per
   change after her first ruled broadside: "The umpires rule her firing chain at our rigging, sir" (the user,
   2026-12-18).

**T103 is built** (21; staged): a quarter of the old chart's bottoms wrong (the surveyor armed fewer casts); our casts
inked on it while the master's doubt is under two cables, kept by coast in the career. The user's answers on 21's
questions: the old chart **stays in English fathoms** (French ones only in the quoted directions, which the master
converts); **after the UAT of mission 2**, the old chart's errors vary across the sheet (Faden's own where known: his
St Brieuc about 3 km east and half a mile north, Fréhel about right; a smooth distortion elsewhere), and the bay's
middle prints fewer soundings, as Faden's plate does. **T104 is built** (ce): `directions` below, three sets (La
Fresnaye and Bréhat Faden's own; Erquy road the game's, "from the notes of the Jersey pilots"), each sailed by a
test; the master converts French fathoms and says what La Fresnaye leaves at low water. Sweeps moved to ce (plan
now, built after 4b's measure).

### T107. Firing by broadside, the broadside ready, and yawing to fire as the guns are ready (at-your-peril-75, after T106 and T105's wordings) (the user, 2026-12-18)

**The user:** "It's a good command to veer off and fire, which I was doing in my test fights. But it makes another
point for game play: normally firing as they bear is better all around but holding the guns for a broadside when you
have to veer is necessary tactics when the enemy is ahead. So switching to fire as a broadside is important, and being
notified when all guns are ready to fire is vital ... So a command like 'veer us to fire as the guns are ready' would
allow us to keep on a course to close, and whenever the broadside is ready, we veer off until the guns are fired and
then return to the closing course. If the other ship is out of effective range, the default would be not to veer, and
the first LT would ask 'should we veer to fire while still outside effective range? It might have some effect but not
ideal' (in period language, and edited for accuracy). This wouldn't pause except under aggressive settings."

What exists: "fire as they bear" (a standing order); "fire a broadside" (once: every gun of the side ready at the
next moment in the roll, refused if none bear); "when will the guns be ready?" and "will the guns bear on her?" (T96);
"yaw" (4b, T97: the master turns her till the enemy lies abeam, the guns firing as they bear, and after 90 s comes back
to her course, her station or lying to). Not yet: a standing broadside order, a report that the broadside is ready,
and yawing tied to it.

1. **Fire by broadside, standing:** "fire by broadsides", "hold your fire for a broadside": each side's guns hold until
   every working gun of it is loaded and run out, then fire together when they bear, at the moment in the roll; then
   again when reloaded. "Fire as they bear" switches back. The officers' "how are we firing?" says which.
2. **The broadside ready:** the first lieutenant reports unprompted when a side's broadside is loaded and run out
   while one is held ("Larboard broadside ready, sir"), once each time. Auto-pause: aggressive only.
3. **Yaw to fire as the guns are ready:** "yaw to fire as the broadside is ready" (and the user's "veer us to fire as
   the guns are ready"): she keeps her closing course or station; each time the broadside is ready and the enemy
   within the guns' effective range (the carronade's or long gun's good work, as the good-work warning reads it,
   `withinWill`), the master yaws her till it bears, it is fired, and she comes back to her course. Beyond effective
   range she does not yaw; the first lieutenant asks once, in period words, whether to yaw and fire at this range
   (some effect, but beyond the guns' best work), and yes holds until the range changes band. No pause but under
   aggressive. The yaw and its return are said by the master as he does them.
4. **"Veer":** in the period "veer" is to wear, or to pay out cable; the turn to fire is to "yaw". Read the user's
   "veer to fire" / "veer off and fire" as the yaw (the words "to fire" or "and fire" decide), and leave bare "veer"
   as it is read now. The officers say "yaw".
5. Fixture lines in every tier, the Jev verb and model kind queued for the re-record; help and the player guide.
   The coded Pelican's plans don't use it, so 4b's fight measure is unaffected.

### T108. A landsman's word taken, and answered in the sea's (at-your-peril-21) (the user, 2026-12-18)

**The user:** "I do like the idea of training the captain on period terms, by accepting a modern one, but responding
with the correct one (rather than just refusing it)." And on the yaw: "4b's yaw should turn abeam, wait until the
guns fire and immediately turn back" (4b, with T97's yaw).

1. **A table of landsman's and modern words** with the period word each stands for, where the meaning is plain:
   left and right (larboard and starboard; "port" for the side is later than 1796: check and say so in the research
   note), "veer to fire" or "veer off and fire" (yaw), "speed up" and "go faster" (make sail), "slow down" (shorten
   sail), "stop" (heave to, or bring to), "rope" (the line, the hawser or the cable by its use), "floor" (the deck),
   "kitchen" (the galley), "bedroom" (the cabin), and the like. A research note first, with sources (Falconer,
   Smyth's *Sailor's Word-Book*), saying which modern words a period officer would have understood at all.
2. **The order is carried out** when the word's meaning is plain in context; the officer's acknowledgement names the
   period word ("Yaw her to fire, aye aye, sir"; "Larboard it is, sir"). Once in a game for each word, a gentle word
   of it ("Larboard, sir: we say larboard aboard ship"), not a lecture, and never a refusal.
3. **Where the landsman's word has two sea meanings,** the officer asks which ("Turn her round, sir? Tack or wear?").
4. Through the parser like any order: lexicon frames, fixture lines in every tier, queued for the re-record; the
   journal report (`src/cli/journal.ts`) lists the landsman's words a player used. Help and the player guide gain a
   short "words aboard" page.

### T111. The ship's company, K1 to K3 behind `--nerve` (21 leads; ce, 4b) (the user, 2026-12-18 night)

The user's go-ahead for `docs/design/the-ships-company-plan.md` steps K1 (the company in groups), K2 (our nerve in
action) and K3 (the remedies), built overnight on the plan's defaults, **behind `--nerve`, off by default**: nothing
the user plays in the morning's UAT changes, and golden holds with it off. The morning interview may move the
defaults. The user's answers so far:
- **Our crew can break at par, sometimes** (not the plan's "only with cause"): even an ordinary crew under a fair
  captain may falter in a fair fight, as about one beaten crew in eight to ten did, so the remedies matter in most
  fights. A poor crew, a bad record or a disaster make it likelier.
- **Belief weighs about one band:** a believed-in captain's ordinary crew breaks like a good one; a hated or slack
  captain's like a poor one (the plan's default).
- **The captain struck down:** for now he is effectively immortal, "just like Aubrey in the books": he can be
  wounded and carried below, out of the fight (the first lieutenant fights her, the player's orders going through
  him), but always recovers before the next mission. **Later, on the roadmap, not now:** a mortal wound ends the
  career, with the choice to end the game or take on the new captain appointed to the same ship, as happened in
  reality: the officers' and crew's skill unchanged, their loyalty to the new man lowered, reputation to be won
  back. It would break some RPG scenes, so it waits.
- Still open for the morning: the step order (K0 question 1), punishment (3), mutiny and desertion (5), a man from
  the lower deck (6).

Who builds (agree the split on the board; 21's plan is the reference):
- **at-your-peril-21:** K1, then K2.
- **at-your-peril-ce:** the captain wounded and carried below (behind `--nerve`), then K3 once K2's interfaces
  are on main.
- **at-your-peril-4b** (when it wakes): K4, the enemy's nerve (`strike.ts`), on K1's groups, also behind `--nerve`.

### T110. Mission 2's costs and its close (at-your-peril-75, now; the yaw part of T107 when 4b's yaw lands) (the user, 2026-12-18; J7 1 to 3)

The defaults of `mission-2-joined.md`, J7 1 to 3, approved as written, with the close changed:
1. **Stranded at the night's end:** as J7 1 (the flood floats her off sand or mud: seen from shore after first light,
   d'Auvergne one less, seamanship standing down one; on rock also holed, the week's first day with the carpenter,
   d'Auvergne two less; not floated or bilged: the night offered again).
2. **Men lost ashore:** as J7 2 (officers killed or taken gone from the week and the career's people, wounded three
   days on the list; the master's mate leads at a fifth less; "Twenty-two short since Erquy, sir", never "All well";
   lent marines lost cost Admiral Carrow's regard, one per six, at most two; ten or more lost lower the spirits).
3. **The close, changed by the user:**
   - **A scene at Jersey first**, after the pickup: d'Auvergne at Mont Orgueil, and the passengers (the count, the
     chevalier, the abbé, Mademoiselle Corlay, Renouf) as the week left them: thanks, silence, or a word about the
     men lost. Built as the Jersey scenes are (`src/exercise/jersey.ts`), with a choice or two that move their
     regard. The user: "building the RPG component with building cast of characters": these people should be
     ones the career can meet again.
   - **Then the private letter goes to the admiral who sent him** (Admiral Sir Edmund Carrow), not to the player:
     d'Auvergne's account of the week, warm, plain or cold by the outcome and his regard, naming the batteries,
     the prizes, a stranding and the men lost by name. The player reads Carrow's answer, or a copy sent on to him.
     "Nothing of this goes in the Gazette."
   - **Esteem within the service is the reward** in place of the Gazette: Carrow's regard moves by the letter
     (distinguished +2, approved +1, empty 0, before the marines' cost), and so does the career's hidden standing
     for seamanship. It should be worth as much to the career's path as a gazetted action, by another road.
   - The outcomes are distinguished, approved (par: one battery destroyed) and empty; "gazetted" is not used for
     this mission. Then "There is no more of the career yet."

Words, figures and the scene's choices are the builder's, marked ESTIMATE, in the plan's "Decided here".

### T109. The anchorage ends with its gale (at-your-peril-75, after T107) (the user, 2026-12-18; J6's question 8)

The agent's UAT of mission 2 found the anchorage level outlasting its gale, with idle hours after the wind drops.
The user chose: once the wind is down to force 4 and she has held an hour, the first lieutenant **offers to leave the
rest of the day to the officers**; yes ends the level as a day's end, and the week goes on. No pause beyond the
offer's own. A wreck is still not a day's end (mission-2-joined.md, Decided here 6).

**Also answered in the same round (no work needed):**
- The landing cove's chart keeps its true bottoms (21's choice, T103: the fix by a line of soundings tells the cove's
  sides apart by them); the bay's chart still misleads. Judged in the mission 2 UAT.
- The night orders' "call me if we shoal to ten fathoms" goes by the depth the lead finds, not reduced to low water,
  as built; the captain sets a deeper figure on a high tide.
- Housekeeping: the finished agents' worktrees are removed (all on main), and ce's old `landing-chart` branch is
  discarded (its changes reached main by another route).

**The fight measure and the targets** (the user, 2026-12-18; 4b's report `docs/review/fight-measure-2026-12-18.md`):
- The first command over 20 seeds with T97, T98 and T105's items 4 to 6 in: the coded Pelican wins 18 to 19 of 20,
  about 30 men out. No item moves the result beyond the noise; T98 cuts our losses (44 to 28 men on the ruse).
- The sham fight: item 4 (sails holed by size) is what moved it, to 18 of 20, both losses by the unmanageable rule.
  The careful Circe firing by the manual at our hull does about half the eager captain's harm: not too strong.
- The user: move the match seeds that now lose and land the package. The coded Pelican is a ceiling, kept at 85 to
  95%. **The human target is set by the user's own playtest**; no lever is turned before it. The levers on the shelf,
  strongest first: a stronger escort (a corvette, or a second brig), French gunners at a British average crew's
  figure, prize crews from the guns, the alarm reaching the escorts sooner. A coded player acting only on
  `perceive()` is not built.
- The paid re-record is the last step before each UAT sequence (the user, standing rule): the coordinator asks for it once the order-bearing landings are on main, so the play has Jev and the model knowing every new order. Phrasings the UAT finds missing go into the next pre-UAT run.

**T100 is built** (75; on main): the master's lee-shore offer while the room holds the scope, and the remark when it
does not, judged by the land only while it is in sight, else by his reckoning and the lead.

**Smaller choices, the same interview (defaults kept unless said):**
- The raid's default landing stays **the strand**; the cove by order.
- The raid's party stays in **one stand-in boat** for now; two real boats come later with the landing duties.
- Grape aloft: **five men to a mast** stays (ESTIMATE).
- The deck page: **keep the creak**; **no phosphorescence**.
- **Faden's chart:** fetched by the user (Google's scan, `~/dev/sources/at-your-peril/`), given to 21 with a page map; the old chart's sand
  colours are added (the-coast.md, CB0).

### T103. The old chart misleads more, and the captain's chart learns from his own casts (at-your-peril-21 or ce) (the user, 2026-12-18)

**The user:** "Old chart misleads more. The old chart gets updated from casts that the ship makes if the ship's
location is known (during the day, near a coast, a ship's position is effectively perfect - at night, nonexistent)."

1. The period chart's bottoms and depths are wrong in more places than the dozen on the raid's sheet today: the
   surveyor's bottoms from fewer casts (the-coast.md's bottom plan; ESTIMATES for how sparse).
2. Each cast of the lead, by day near the coast, where the ship's position is known, is written onto the captain's
   chart: the depth and the bottom at that spot, in the chart's period notation, correcting the old survey where they
   differ. At night, or out of sight of land, her position is not known well enough and the cast is not placed (the
   master's line of soundings still fixes her against the chart as now). Between the two, the rule follows the
   master's doubt (`Reckoned.doubt`): a cast is placed only when his doubt is under a set figure (ESTIMATE, a cable or
   two).
3. The captain's chart keeps these corrections through the mission (and the career, for a coast visited again).


## Underway (handed out 2026-12-11)

Each session sends the main session a note when its list is done, and stops there for the UAT.

### first-command (worktree `first-command`)

1. Powder: every ship holds powder for 80 rounds a gun, shot of every kind untracked; the working-up
   exercises keep the Port Admiral's allowances. *Landed.*
2. S6, the crew sized for the brig: the speed keeper and the hands' times. *Landed.*
3. The master's close work: against an armed enemy he closes on her quarter, out of her raking arc;
   against anything else he brings her on the beam (Q8). A sail order during a close or chase keeps
   it (Q9). She astern and coming on: he lets her come when he holds the gauge, turns toward her when
   he does not (Q6). *Q8 landed; Q6 and Q9 landing.*
4. Keeping station on a ship lost in fog: "I've lost her in the fog, sir", steering for her reckoned
   place by the ship's book.
5. Intercept: a remark when the meeting point is dead to windward, then beat up; "She's drawing ahead
   of us, sir" when no meeting point remains, keeping the chase.
6. New orders: "take the weather gauge", "keep her on our beam", "cross her stern and rake her".
7. The rudder's drag, with a stall near 35°, and the helmsman's dampener: small corrections within a
   band move slowly, a large change of demand swings fast. With it, pitch shakes the wind out of her
   sails in a head sea, and pitch follows the encounter period. The sail tables regenerated once for
   all of it (agreed with balance).

8. Handed out 2026-12-11 while the user is away, after the list above: T6 (engage closes to gun
   range on her quarter) and T8 (separate stops at signal range; a helm order belays every master's
   order).

### convoy-orders (worktree `convoy-orders`, plan `the-convoy-orders.md`)

1. Firing under no colours asks first, as under false ones; the letter treats it the same. *Landed.*
2. A second ruse that fails keeps the time the first bought, and is told. *Landed.*
3. The bell named only when struck. *Landed.*
4. Lay a struck merchant aboard from the sloop (she is hailed to get under way first). *Landed.*
5. The jolly boat: the cutter's class with a drag along her keel, drawn at 16 ft, five men and a prize
   crew of three. *Landed.*
6. A gun to leeward (friendship) or to windward (a challenge), a ruse against the private signal.
   *Landed.*
7. Repairs by order, through the work parties: each officer begs for hands, surplus men first, then
   the guns (the first lieutenant says so) or the topmen (the master complains). *Landed* (the
   sailmaker's asking and a god-view list of repairs: T7, landed).
8. Escorts press a beaten or slack sloop; taken, a court martial: acquitted if she fought, the stain
   "lost his ship"; dismissed if not. *Landed.*
9. The convoy judges the sloop by what it sees, in fog too; searching in fog by character. *Landed.*
10. Escorts retake prizes. *Landed.*
11. Coded captains use the chase guns; the gun-brig gets a bow chaser; the retreat returns the chase
    guns; research on where chase guns stood, and bow guns on an open deck unworkable in a heavy head
    sea. *Landed.*
12. The wreck: "save the wreck" and "cut away the wreck" with more hands; pounding alongside in a
    seaway of 2 m or more holes her. *Landed.*
13. Towing: the hulk rule (unmanned, or manned with neither sail nor rudder); the master allowing for
    a tow (agreed with first-command); tow by signal; the cutter in tow; the first lieutenant offering
    a tow. *Landed.*

### balance (worktree `balance`)

1. Storm sails with their own plans for a gale.
2. Spare-sail times by crew quality (crack about 8 minutes a topsail, average about 17).
3. Fewer spares in the lugger and chasse-marée, none in the merchants.
4. The French bend new sails in action by their captain's judgement.
5. "Get the spare topsails up" before action, offered by the first lieutenant.
6. Hauling off to refit, suggested by the first lieutenant; the coded captain does it too.
7. The research's times for knotting rigging, and the saving hove to (agreed with convoy-orders).
8. Fewer dice in the grapnels (the hoy's way on, the-smart-way.md). *Landed*: par's boarding time
   after "Alongside" 110 to 170 s (mean 133, from 148); the intercept still does not beat par at
   every seed, because its long boardings lie more than 4 m off: the close work, not the dice.
9. Par hidden everywhere: used for grades and letters, never shown as a number. *Landed*: the master
   says "Smartly done, sir", "A fair time, sir, though it can be done quicker" or "Slow, sir".

## Underway (handed out 2026-12-14): before the next UAT

The user's interview of 2026-12-14, on the questions left by T32 to T42. The order of work is the
user's: **these fixes land first, then the paid re-record** (prepared on the `rerecord` branch,
waiting in the convoy-orders session), **then the next UAT**. The first command's task 5 (the rudder's
drag and the pitch) also lands **before** the next UAT (T50).

Answers that need no work (kept as built):
- T32: the long third line on the screen stays whole. Only labels off the screen are cut short.
- T35: one boat worked at a time. T37: securing is instant. T36: the tow's drag stays small (0.3%).
- T42: swamping as built (5 minutes bailing, 1 man in 20 lost, from force 6). Goose-winged lugs: a
  ticket after the UAT (T51, queued below).
- Every other default in T32 to T42's sections stands, except those changed by the tickets below.

Each session: `coord sync`, then `coord start <name>`, build test-first, and land. Send the main session
(`define-captain-chart-design`) a note when you land, and stop. Say in the landing summary which golden
hashes and first-command times move, and why.

### T43. Clearing away early is a smart way in "follow the cutter" (captains-view)

The user (2026-12-14), answering T37's question 5: in working up's boat exercise, clearing away the
cutter early should count as a smart way, not as part of the exercise's work. The exercise's clock
starts at the hoist out, not when the clearing away begins (`boatSeen` and the board's `hoistingOut`,
changed by T37 to count the clearing away). Add it to that trial's entry in `SMART_WAYS`
(`src/exercise/ways.ts`), with a test that proves it beats par, as `the-smart-way.md` requires.

*Built 2026-12-14 (clear-smart).* The clock starts at the order to hoist her out (`boatSeen`, the board's
`hoistingOut`), and `begin boat` is allowed with the cutter cleared away. The smart way, "clear the cutter away
before the order to hoist her out", saves 234 s at seeds 1 to 4 (par 40.7 to 50.0 minutes), proved at seeds 1 and
2. Par, the golden hashes and the first-command times do not move: the master never clears her away.

### T44. A boat in a dangerous sea: her officer's judgement (sail-words)

The user (2026-12-14), answering T42's question 4:

"Making for the ship might be equally dangerous. First he would hoist a flag 'vessel in distress' and
then would likely take the less dangerous of two options: run downwind with the weather (safest way to
keep afloat) or make to intercept back to the ship if that's feasible (beating up to the ship would be
more dangerous than running down to the prize ship or just into the weather). There's a judgment call
here about safety and it's a tricky thing for even real professional sailors, so we need some
mechanism to figure this out relatively deterministically, but it could have several different
outcomes depending on the relative danger of the possible routes, with the worst strategic option
being 'run down with the wind' but if all other options are too dangerous, then that's the one he has
to choose. Obviously he'd sail downwind as slow as possible while being safe, to minimize distance and
increase chance of discovery by the ship later."

To build, replacing T42's "makes for the ship at once" (`meetTheSea` in `src/orders/boat-officer.ts`):
1. **The signal of distress.** A boat at risk first hoists the period's signal of distress. Find what a
   ship's boat flew in the 1790s (the ensign union down, a weft, or a gun or musket fired) and write it
   into `docs/references/ships-boats.md` with sources. The ship's lookout and officers report it when
   they see it ("The cutter's flying a signal of distress, sir").
2. **His choice of route, by a coded rule, deterministic for the same situation.** He weighs each route
   by its danger: how long he spends at risk, and his heading to the sea (beating into it is worst,
   running before it is safest), the sea's force, and how far away the shelter is. The routes:
   - back to the ship, if he can reach her without beating into the sea;
   - to the nearer prize or other friendly vessel, to lie in her lee or go aboard;
   - running before the sea, the last choice, taken when every other route is too dangerous.
   The danger figures and the threshold for "too dangerous" are ESTIMATE figures with their reasoning.
   Several outcomes must be possible: a test sets up each, and shows the rule picks it.
3. **Running before the sea, slowly.** He runs under the least sail that keeps her safe (a reefed fore
   lug, or bare poles with a drogue if the period had one), to cover the least distance. He keeps the
   distress signal flying. The ship can find him. He can still be ordered by signal if one can be read.
4. When the sea goes down below the risk, he resumes: back to the ship, or his errand if it still stands
   (default: back to the ship).
5. `status`, the god view and the reports say what he is doing and why ("Running before the sea under a
   reefed fore lug"). Add the signal of distress to `help` and `docs/player/`.

Swamping's figures stay as T42 built them.

Landed 2026-12-14 (balance, worktree `boat-distress`). In `src/orders/boat-officer.ts`, `meetTheSea` now acts in
three steps:
- At risk (force 6, by the mean wind), he hoists the signal of distress, her ensign union down (a new hoist kind
  "distress" and flag "ensign-union-down" in `signals.ts`). The signal midshipman reads it, with the event
  `DistressRead`: "The cutter's flying a signal of distress, sir: her ensign union down." The research is in
  `docs/references/ships-boats.md` section 6.
- He chooses his route by `seaRoute`, a coded rule (ESTIMATE figures, with their reasoning, in the same section):
  - each route's danger is the chance of her swamping on the way;
  - her heading scales the sea's dice (`seaFactor`): 1.5 beating, 1 reaching, 0.5 running;
  - a route that would have her beat into the sea is not taken;
  - the least dangerous of the ship and our prizes is taken, if its danger is not over `TOO_DANGEROUS` (0.3),
    the ship winning a tie;
  - otherwise he runs before the sea.
- He acts on it:
  - the ship: as T42, returning, with signal 71;
  - a prize: the new duty "weathering", making for her lee side, then taken in tow astern of her (his people
    aboard);
  - running: duty "weathering" under the double-reefed fore lug, before the mean wind.
  He obeys our recall and signals throughout. The sea gone below force 6, the distress signal comes down, and a
  weathering boat comes back to the ship.
`status` and the god view say what he is doing: "The cutter is running before the sea under a double-reefed
fore lug, flying a signal of distress". The help, `boats.md` and `signals.md` are updated. Tests:
`test/orders/boat-distress.test.ts` (each outcome of the rule, and each route in the world), with T42's tests in
`boat-sea.test.ts` brought up to date. Golden 15 of 15 unchanged; the first-command demos pass.

Questions, with the default taken:
1. T42 had a boat running before the sea at risk from force 5. The user holds running the safest heading, so
   running no longer lowers the force. Instead her heading scales the chance (beating 1.5, reaching 1,
   running 0.5). Default: as built.
2. The threshold and speeds (0.3, 4 knots reaching, 3 running) make the ship a refuge within about a mile and
   two thirds on a reach, or two and three quarters downwind. Default: as built.
3. He steers for the ship where she is, not for where she will be. Our ship is usually hove to by then.
4. Shelters are our prizes in hand; the game has no other friendly vessels yet.
5. Taken in tow under a prize, she stays there when the sea goes down. The captain recovers her as from any
   tow of a prize: lay us within hail, or signal the prize to close.
6. No drogue: none was found for a ship's boat in the period, and under bare poles she would broach.
7. He chooses once, when the risk begins, and does not change his mind unless his prize is gone (then he
   runs). His errand, if he had one, is not resumed: he comes back to the ship (the ticket's default).
8. The god view draws her ensign union down at her masthead with her other signals, not at a stern staff.

### T45. A boat on her way back obeys our signals (sail-words)

The user (2026-12-14), answering T38's question 2: a returning boat obeys heave to, a course, keep
distance and the annul (refused today: "She's coming back to us, sir"). The annul sends her back to the
ship. The use: heave her to so the ship can pass ahead of her. A boat in tow or on the boat rope still
refuses. A REPL test: a recalled cutter hove to by signal, then annulled, and she comes alongside.

Landed 2026-12-14 (balance, worktree `boat-obey`). `signalBoat` no longer refuses a boat coming back; she
watches for our signals as on her errand (`commandBoat`'s `busy` takes in "returning"), and while a signal
holds her she does not come alongside. The annul sends her on to the ship, finding her way in to the lee side
afresh. `status`: "The cutter is returning, and lying to by our signal". On the boat rope or in tow she still
refuses. Tests: `test/orders/boat-signalled.test.ts` (heave to, a course, keep distance, the annul and
alongside) and `test/cli/boat-signals.test.ts` (the REPL test the ticket asks for). Golden 15 of 15 unchanged.

Questions, with the default taken:
1. While she lies to by our signal, neither the first lieutenant (R8) nor the master (R3) asks to heave to for
   her: we stopped her to pass ahead of her. Default: silent until the annul, then they may ask again.
2. The signal midshipman now reports a signal she cannot read while she is coming back (the recall he still
   leaves alone, as she has no use for it). Default: as built.
3. A swamped boat bailing out (T42) reads no signal until she is bailed. Default: as built.

### T46. The pilot wears where a wear serves (captains-view)

Found in T41 and the user wants it mended (2026-12-14). The course pilot tacks whenever its route turns
through the wind, even where a wear would be quicker or surer: a boat with little way, or a ship in a
light air who may miss stays. A wear is chosen when it is the quicker or the surer turn, and the reason
is stated in the code. Every ship uses the pilot, so check the golden hashes, the trials' par
(`./scripts/test.sh ways`), the keeper bench and the first-command demos, and say what moved and why.

*Built 2026-12-14 (pilot-wear).* The surer wear was there already (`goAbout` judges whether she will stay). The
quicker one is new: lying more than 180 less close-hauled degrees off the wind (about 120: a broad reach or a
run), going onto the other tack is a shorter turn through the stern, so `goAbout` wears. (A rule that also had
`windward` go about at once from off the wind was dropped: within the lane, luffing up on her own tack is the
shorter turn.) What moved: golden hashes none; the keeper bench nothing; `./scripts/test.sh ways` nothing, par
and smart ways the same to the tenth of a minute. The first-command demos: the
Vigilante fight is won or lost on the dice by when it begins (closed 0, 3, 4, 5 or 6 minutes after the prize is
taken it is won, 1 or 2 not), so both scripts wait 4 minutes, and the letter may say the escorts could not be
taken without the fog's words. That fragility is the demo's, and T50 may move it again. The prize-signals test
keeps station on the Marie-Jeanne's lee beam, as "astern" of her left our flags end-on to her.

### T47. A boat cast off turns for her prize once she is clear (captains-view)

Seen in the user's own game, replayed (2026-12-14): cast off on the side away from her prize, the cutter
sheered west, away from the Deux Frères, for about two minutes before she turned east. Once she is clear
of the side, she turns for her prize at once, passing astern of the ship by T39's rule. Use the journal
fixture `test/fixtures/journals/t39-cutter-astern.jsonl`: she is heading for the Deux Frères within
about 30 s of being clear, and T39's and T40's tests still pass.

*Built 2026-12-14 (boat-sheer).* Three faults made the two minutes. She sheered until she was 60 m from the
sloop's centre; she now turns once 20 m of water lies between the hulls (`SIDE_CLEAR`, an ESTIMATE: two of her
lengths). Her sheer was a heading fixed at casting off, and the sloop came round toward her onto it; it now
follows the ship's head. And T39's rule judged which side of the sloop she was on by the sloop's track, which ran
30 degrees off her head as she gathered way with leeway, and sent her round the far side, across the stem, into a
beat to windward; it now goes by the hull. In the journal both boats close the Deux Frères 20 to 22 s after they
are clear (the cutter 62 s after casting off, against 138 s before) and keep at least 20 m from the sloop. The
leading boat of working up keeps the old sheer. Golden hashes unchanged. The first-command demos (umpires and real
damage) take the Marie-Jeanne three and a half minutes sooner, and closing the Vigilante at once then drew a fight
lost on the dice (one to five minutes later it is won every time, and sooner than before): both scripts wait two
minutes after the prize is taken. Found and not mended: after giving way
(T41) under the captain's plain "course 045", the master leaves the helm on the give-way heading (handoff log, T47).

### T48. The spare topsails struck below once things have settled (sail-words)

The user (2026-12-14), changing T33's default: the first lieutenant offers to strike the spares below
later than a minute after the retreat. He waits until things have settled: ten minutes or more after
the retreat, the decks cleared, and the prizes seen to (no boat away on a possession, no merchant
struck and not yet taken). Say what counts as settled, and test it.

Landed 2026-12-14 (balance, worktree `spares-settled`). `unsettled(world)` in `src/orders/officers.ts` says
what counts as settled; the offer (`sparesAloftChecks`) waits until it returns null, then comes at once.
Not settled while:
- "retreat": less than ten minutes since the retreat was beaten (`SPARES_DOWN_AFTER`);
- "guns": the decks not cleared: a gun not yet secured, or a chase gun still being shifted back to its port;
- "possession": a boat of ours being hoisted out to take possession, on her way to a prize (duty possessing),
  or hauled up from tow to be sent to one;
- "prize": a vessel of the convoy struck and not yet taken.
Tests in `test/orders/spares-struck.test.ts`. Golden 15 of 15 unchanged.

Questions, with the default taken:
1. A struck escort waiting to be taken counts as a prize unseen to, as a merchant does. Default: as built.
2. A boat lying by a prize she has taken (duty "lying-by") counts as settled: the possession is done.
3. Once everything has settled he offers at once, with no further grace. Default: as built.

### T49. The officers named in their lines (names) *Landed 2026-12-14.*

The user (2026-12-14): "where available, for the officer's dialog to include their name, so the captain
can start learning NPC names and personalities". The career save names them (`src/exercise/career.ts`:
Mr Robert Ashby, first lieutenant; Mr Josiah Penhallow, master; Mr Henry Lisle, second lieutenant; the
surgeon, the purser, and others). How a line names its speaker:
- The first time each officer speaks in a game: his name and his post in full ("Mr Robert Ashby, first
  lieutenant: The cutter's away, sir.").
- After that: his name with his post shortened as the period wrote it. The user suggested "Mr Ashby (1st
  Lt)" and asked for the period's own form if it can be found. Find it in letters, logs and muster books
  (for example "1st Lieut.", "Lieut.", "Mast.", "Surg.") and write it into `docs/references/` with
  sources. Default: "Mr Ashby (1st Lieut.)".
- The ⚑ call names him: "⚑ Answer Mr Ashby: yes; no; or a new order" (T34's wording, changed).
- The officer of the watch, the signal midshipman, the lookout and others with no name keep their post,
  unless the career gives the officer of the watch a name. Then the officer of the watch is the
  lieutenant whose watch it is. Default: keep "Officer of the watch" if the watch bill is not modelled.
- Levels with no career (working up's Apollo) keep the post alone, unless names exist there too.
- Everything that prints a speaker reads one function: the REPL, the deck page's words panel, the
  journal, the reports and `play.ts`. Tests that expect "First lieutenant:" change. Golden hashes will
  move in every scenario with an officer's line; check that with the names taken out the lines are
  identical. Update `help` and `docs/player/`.

As built (the officer-names worktree): `named()` in `src/present/speaker.ts` names a line's speaker, and
the session calls it where it hands its lines out (`execute`, `submit`, `tick`), so every place that prints a
line reads the same; `play.ts` names its own ⚑ call. The names come from `World.people`, set by the first
command from the career's people; a level without it (working up, the trials) keeps the posts. The short
posts (`docs/references/officers-named.md`): "1st Lieut." from the logs; the master, surgeon and boatswain
in full, as the Gazette of 1797 writes them after a name ("Mr. Thomas Troughton, Master"); no period
"Mast." or "Surg." was found. Golden: with `--no-names` all 15 scenarios hash as before; with names only
`first-command` moves. Questions, each with the default taken:
- The officer of the watch stays unnamed (no watch bill). Default: kept. A watch bill would name the
  lieutenant whose watch it is (Mr Ashby or Mr Lisle) or the master.
- Mr Lisle, the second lieutenant, does not speak as himself: he is named in the first lieutenant's reports
  ("Mr Lisle has put five men aboard her"). Default: kept.
- A saved career's people are not read: the names are the Pelican's own (`PELICAN_PEOPLE`), the same in
  every career today, so a replay and the play harness name them alike. Default: kept until a career can
  change its people.
- The first full naming is per game, not per career: each new day of the first command introduces them
  again. Default: kept.

### T50. The rudder's drag and the hull's pitch, landed before the UAT (root session)

The first command's task 5 (`docs/design/rudder-and-pitch.md`), built on branch `worktree-first-command`
(5 commits ahead of main, about 87 behind) and held for the UAT. The user (2026-12-14): land it **before**
the next UAT. Do not use the `first-command` worktree or its branch: its session is idle and they are
not yours. Make a fresh worktree and cherry-pick the 5 commits (`coord start rudder-pitch`; the memory
note "land part of a branch"), resolve the 87 commits' changes, regenerate any sail table that goes
stale, and land. It changes how every ship handles. Say which golden hashes, par times, keeper-bench
figures and first-command demos move, and why. Tell the main session if the boats' new handling (T42)
or the give-way rule (T41) behave differently with it.

Landed 2026-12-14 (root session, worktree `rudder-pitch`): the five commits cherry-picked cleanly, every
class's tables regenerated (3 workers, one class at a time, for the memory), two mends (the helm he holds kept
under rudder and turn orders; a step given up for its helm not made again from the fixed ladder), and about
thirty tests retuned, each with a "T50:" comment giving its figures. The figures, and what each part of the
change moves (measured by switching one part off at a time), are in `rudder-and-pitch.md`, "Status":
- Every golden hash moves (15 of 15), by small amounts.
- Par: the buoy courses a minute or less longer; the beats and the sham fight up or down by seed.
- Keeper bench: the frigate unchanged; the Albatross a little looser (0.35 kn rms from 0.32).
- The first-command demos (`first-command-demo`, `first-command-real`): their wait after the Marie-Jeanne is
  taken is five minutes (four after T46). With T46, T47 and T50 together, waiting two or three minutes draws a
  fight in which our sloop is beaten and taken; none, one, four, five or six minutes wins. Of the other plans, the
  warning shot moved from seed 3 to 7 and the straight fight in real damage from 4 to 6: the gun-brig strikes
  within three hours at 3 of seeds 1 to 8 (5 on main), a small sample, in line with the longer sham fights.
- The coded sham fights run about 40 percent longer (70.7 minutes against 50.8 over seeds 1 to 20), by the
  rudder's drag: both captains carry hard helm a third to half of close action. The coded Apollo now loses 2 of
  20 (seeds 6 and 12, with T46's wears), each ruled unmanageable within half an hour by braces cut.
- T42's boats: the same tacks, wears up to 1.5 s longer. T41's giving way: the same words and clearance.

Questions, with the default taken:
1. The coded captains carry more than 20 degrees of helm for much of close action, and now pay for it in way.
   Default: left as is; a ticket to look at their close-action steering if the user wants the fights shorter.
   The coded Apollo's losses by "unmanageable" are now about one in ten, where the user kept one in forty as luck
   (`captain-by-the-labels.md`, V5). Default: kept as luck, as decided; the tests play seeds she wins.
2. Three faults found and not mended (handoff log, T50): the pilot's tack close aboard a mark ignores where the
   turn carries her; the speed keeper close-reefs all three topsails at once for a few tenths of a knot; a struck
   escort still clears for action on learning we are the enemy. Default: tickets for after the UAT.

### T52. After giving way to his boat, the master forgets the captain's course (sail-words, after T44) (found by T47, 2026-12-14)

Found by the T47 session and noted in the handoff log under T47. The fault is in T41's `giveWay`
(`src/orders/give-way.ts`). Under a plain captain's order such as "course 045", the helm stays on the
give-way heading once the boat is past. Station keeping, chases and routes go back to their own helm,
but a plain course does not.

The fix: after giving way, the master returns to the course the captain ordered, and says so ("Back
on north-east, sir").

Test: a ship on "course 045" gives way to a boat lying to across her bows. She is back on 045 within
a minute of passing the boat. Say whether the golden hashes move.

Landed 2026-12-14 (balance, worktree `give-way-back`). When he gives way under the captain's own course or wind
(no station, chase or route), `giveWay` (`src/orders/give-way.ts`) keeps that helm order in `CrewState.giveWay.order`.
Once the boat is past he steers it again. The master says so with the event `BackOnCourse`, routine for the
auto-pause: "Back on northeast, sir." ("Back on the wind, sir." for a wind order.) The test is in
`test/orders/give-way.test.ts`. Golden 15 of 15 unchanged.

Questions, with the default taken:
1. "Within a minute": the ticket's test asked that she be back on 045 a minute after passing. She is steering 045 at
   once, and closing on it, but she lost way in the turn and makes two knots. Hard over at that speed a frigate
   turns about a quarter of a degree a second, so the last of 30 degrees takes two to three minutes. The test holds
   the helm to 045 within the minute, and the heading within 5 degrees in three. Default: as built.
2. The words use the game's compass words, "northeast", as every officer's line does, not "north-east".

The user's answers (2026-12-14): the slower return to the heading is acceptable. "I've noticed it
takes a long time to come around to a stable heading generally, which is probably fine as long as all
ships suffer the same limits, proportional to their sailing qualities (smaller ships typically handle
better)." The compass words stay "northeast", as every officer's line has them (T53 makes the "by" points
agree).

### T53. "Northeast by east", not "north-east by east" (sail-words) (the user, 2026-12-14)

`compassWords` (`src/core/angles.ts`) says "northeast" and "north-northeast", but hyphenates the "by"
points: "north-east by east". The user chose "northeast" for every compass word, so the "by" points
read "northeast by east". Change the rule and the tests that expect the hyphen, and say whether the
golden hashes move.

Landed 2026-12-14 (balance, worktree `compass-words`). `compassWords` joins a by point's first half as it does a
quarter point: "northeast by east", "southwest by south". No test expected the hyphen; a new one in
`test/core/angles.test.ts` covers the cardinal, intercardinal, three-letter and by points. Golden 15 of 15
unchanged. No questions.

The user's answers on T50's questions (2026-12-14): the struck escort and the keeper's reefing are mended
before the re-record and the UAT (T54, T55); the tack close aboard a mark and the coded captains'
close-action steering wait until after the UAT (T56, T57, queued below).

### T54. A struck escort does not fight again (captains-view) (found by T50, 2026-12-14)

An escort that has struck, and then learns we are the enemy, still clears for action, fires on us and
can take our beaten sloop: `knowEnemy` in `src/orders/convoy.ts` has no check of her state. A vessel
that has struck stays struck. She does not clear for action, run out or fire, and her commander's
belief that we are the enemy changes only what she would do if she had not struck (for example, she
may still try to slip away if the strike module allows it; say what it does now). Check every other
path that can make a struck vessel fight (the commander's routines, the escort's signals, the opposing
captain's rules). Test: an escort strikes under false colours, then learns we are the enemy, and never
fires. Say what moves in the first-command tests and the golden hashes.

*Built 2026-12-14 (struck-stays).* `hasStruck` (`src/orders/strike.ts`): her convoy state is struck or taken. The
check is by state because our beating the retreat lifts every umpires' ruling, the escort's "beaten" with them
(`liftRulings`), after which her state alone says she struck. Four guards: `beatToQuarters` refuses a struck vessel
(`why: "struck"`), so she never clears for action, runs out or fires; `knowEnemy` changes only her belief, her colours
staying down and no `EscortAlerted`; the commodore struck makes only "every man for himself", never the challenge or
"close on me", and an escort struck counts as beaten for "make for the fog"; her commander struck stands down
(`commandShip`). The escorts' pressing and retaking skipped struck vessels already, and the coded captain's rules run
only while he is fighting. What she does now: she lies to under bare poles until taken; nothing has her slip away.
Tests `test/orders/struck-stays.test.ts`, each proved red. Golden 15 of 15 unchanged; the first-command tests, the
convoy's, the escorts' and the prize signals' all pass unchanged.

### T55. The speed keeper does not close-reef all three topsails for a few tenths of a knot (sail-words) (found by T50, 2026-12-14)

To shed a few tenths of a knot, the speed keeper (`src/crew/speed-keeper.ts`) can close-reef all three
topsails at once. She then makes 2 knots under staysails for the 14 minutes the reefing takes. It
depends on the seed, and happens on main before T50 too (the handoff log's T50 entry has the case).
Shedding a little speed should take a little sail work: a sail spilled, a reef in one topsail, or a
step down his ladder. Reefing all three is for a rising wind, not a small excess. Weigh the time the
change takes, and what she makes while it is in hand, against the gain. Prove the case red first, and
check the keeper bench (`./scripts/test.sh keeper`) before and after.

**Landed 2026-12-14 (sail-words, worktree keeper-reef).** The case was the fixed ladder's last resort in
`sailAtAnEnd`: from topsails, a plan off the Apollo's sail ladder, "the next plan down" is close-reefed
topsails. Now he weighs one reef in one topsail, one in every topsail, and that plan against bearing the
excess, each by the knots off the speed while in hand times its time, plus the knots off after it over a
quarter of an hour (handoff log, T55). Red first: a new test (fresh `Rng(1)`, four knots abeam) fell to 2.0
knots; now he reefs the fore topsail once and holds 3.8 to 4.3. T50's station test is back at four knots (red
on the old keeper too). The keeper bench is identical before and after, and so are all 15 golden hashes: neither
reaches this path. Notes and questions, with the default taken:
1. Whole sails taken in (a jib, the spanker) are not among the choices, because each moves her balance and the
   keeper's helm checks look only at his spilling. Default: reefs and plans only.
2. The weighing uses a rule of thumb for her speed (as the square root of the canvas drawing) and a horizon of
   a quarter of an hour. Default: those; a sail table would do better where he has one.
3. The "half his canvas shaking for three minutes" shift by his table (`k.deep`) can still choose a plan that
   reefs, when no whole-sail plan gives the speed. It costs canvas shaking, not speed, so it is left as it is.
   Default: unchanged; a ticket if the UAT finds it.

## Underway (handed out 2026-12-16, evening): the user away, the work going on

**The user, 2026-12-16, evening:** "I'm going afk for the entire evening ... try to get as much work done as you can
today and tonight, accumulating questions for an interview later, but try to keep the subagent workers busy moving
the project forward. Conduct (or have them conduct) agent-based UAT and trials to see how the project is progressing,
and build out capacity to run tests for this specific project where possible." And: 7-Zip may be installed (done by
the main session, `/usr/bin/7z`).

**How the sessions work tonight:** where a plan would wait on the user's answer, take the recommended answer, write it
in the plan's "Decided here" for the user to overrule, and build on. Send each question to the main session
(`define-captain-chart-design`) as well; it keeps them for the next interview in
`docs/review/interview-queue.md`. Stop and wait only where a wrong guess would throw away a day's work, or for anything
protocol item 11 does not cover (paid runs, credentials, configuration).

### T77. The beef let pass lowers spirits; then phase 2, night and the boats ashore (engine-speed) (the user, 2026-12-16)

1. **The user on T76:** "Spirits down too: they are eating rotten beef or eating less." Letting the beef pass lowers
   the company's spirits as well as the people's regard. And: "Nothing YET settles the grudge, but possibly there are
   ways to make amends down the road in the game roadmap (or more likely the captain is restationed to another port
   and has to start over)." No code for amends now; it is in `the-full-game.md`'s backlog. A yard's favour is already
   kept per yard, so a new port starts fresh.
2. **Phase 2 of mission 2** (`a-particular-service.md`, "Is it too big", phase 2; "What the game needs", 5 and 6): write
   `docs/design/night-and-boats.md` in the milestone format, then build it. Darkness in the rule of sight
   (`clarity()`, `src/orders/clarity.ts`), the moon's phase, rise and set on real 1796 dates (the coast's
   `World.epoch`, from T74's CS3, sets the day), lights seen far and ships seen near, the sloop darkened (no lights
   shown, an order), lantern signals (three flashes answered by one light: `particular-service.md`, section 3),
   the boats pulled through surf onto a beach and off again, people landed and taken off, a boat aground on a falling
   tide. The beach and surf read T74's lookups (`depthAt`, `bottomAt`, `tideHeight`; `test/coast/support.ts` has a
   fixture bay) and agree any new names with at-your-peril-21. Playable at its end: act 1 alone, the landing, on the
   fixture bay until the real bay lands. New orders go through the parser and are queued for the re-record.

### T78. Agent UAT of the career: a harness for it, and a first playthrough (at-your-peril-4b) (the user, 2026-12-16)

The user asks for agent-based UAT and for capacity to run it. The play harness (`src/cli/play.ts`) plays one level a
move at a time; the career (T73, T76: `npm start career`, `src/cli/career-flow.ts`) cannot be played by it.

1. **The harness:** let an agent play the career a step at a time from the command line, as `play.ts` plays a level:
   a new career (birth, name), the intro pages, the first command's moves (by the existing `move`), the scenes'
   choices, the papers, the skip and the reload, kept in files under `games/` so each step starts where the last
   ended. A test plays the career demo's path through it.
2. **A first playthrough by an agent,** as a new player would: three careers, one for each birth, with different
   choices in the first command (the ruse and par; the prize-hunter; a loss or an empty day and the skip) and in the
   scenes. Write what was found in `docs/review/career-uat-2026-12-16.md`: faults (with the files to replay them),
   text that reads wrong, standing that moves the wrong way, anything a player would find confusing or dull. Send
   the main session the faults as a list for tickets, and the questions for the user's interview.

**Built 2026-12-16 (career-uat).** The harness is `play.ts career new|say|move|look|papers|inspect <name>`
(`src/cli/play-career.ts`; handoff log "T78"). The playthrough, three careers, is
`docs/review/career-uat-2026-12-16.md`, with its games in `docs/review/uat-games/career-*`. It found a fault in the
harness itself, mended and landed: a game kept between moves (T31) departed from its log once the master kept station,
because the speed keeper knew its stock ladder by identity (now `SpeedKeeper.stock`); the other agent's
`uat-14.jsonl` was played before the mend and does not replay to the loss its report describes. The report's faults
(1 to 12, C1 to C9) and questions (S1 to S3, Q5 to Q8, each with the recommended answer taken) went to the main
session for tickets and the interview; nothing in them is built here.

### Queued tonight, to the first session free: the agent's UAT of the first command (2026-12-16)

*Taken 2026-12-16 evening by two background agents of the tickets session, each in its own coord worktree: T79 and
T81 in one, T82 and T80 in the other.*

An agent played the first command four times (seeds 2, 5, 11 and 14, real damage, the escorts together, offline):
three won, one lost. The report is `docs/review/first-command-agent-uat-2026-12-16.md`, and its four games are in
`docs/review/uat-games/` (each a command log `play.ts` and `--replay` play again). Its verdict: the escorts together
are clearly smarter and the level is winnable by good play and losable by a bad turn; the opening is the most fun;
the long fight with the brig is blind and stops too often; every win ends badly. The user has not seen this yet:
take the recommended answers, and send questions to the main session.

#### T79. The day waits for the struck escorts to be taken (first command)

In every won game the day ended the instant the last escort struck or the last merchant reached the fog, with three
and a half hours of daylight left and a struck escort a cable or two off, and the letter said "I could not take
possession of them". In seed 11 her boat had already been hailed across. So the player can never take an escort as a
prize unless the other has not yet struck. (The report, "The day ends before struck escorts can be taken";
`uat-2` 10:39, `uat-5` 10:58, `uat-11` 10:26.) T72 found the same end cutting off the surgeon's count.
- The day goes on while a struck vessel is still to be boarded and our boat or hers is on the way, or the captain has
  not yet had the time to send one; it ends when possession is taken, given up, or she makes off (and may then be
  fired on). Default, for the user to overrule: a struck vessel within two miles holds the day open for up to an hour.
- Also from the report: the sim runs on after the sloop is taken (`uat-14` 10:17, a new main course "bent and
  setting"); the day should end there.
- The demo scripts that end at the last strike change; say what each now does.

**Built 2026-12-16** (agent worktree; handoff log "T79 and T81"). `awaitsPossession` in `src/orders/convoy.ts`: the
day's "all done" waits while a struck escort lies within two miles for an hour from her striking (`struckAt`), or
while a boat is on its way to her (our boat's officer with her as his prize, her own boat hailed across, or the sloop
laying her aboard). The fog ends the day as before. The sloop taken ends the level in the session: the letter, then
"(The level is over: the sloop is taken. Quit to leave it.)"; time stands, and any order is answered "The sloop is the
enemy's, sir: we have no more orders to give"; `status`, `sails` and `help` still answer. Demo scripts:
`first-command-demo.test.ts` now hails the Furet to send her boat after she strikes, and its letter has the Furet taken
and "I could not take possession of the Vigilante" (left astern, an hour); `first-command-real.test.ts` runs on to the
hour's end, so the surgeon's count now comes before the letter (T72's finding). Replaying `uat-11` the Furet's hailed
boat makes her a prize at 10:40, and the letter says so. With T83: any end of the day, the fog's too, ends the level the
same way ("(The level is over: the day is done. Quit to leave it.)"); the escorts no longer fire on after it.
- **Decided here:** the ticket's default, two miles and an hour, from her striking, not from the last escort's. Given
  up means more than two miles off or the hour run out: no order "leave her". A struck escort does not make off when
  the hour runs out (none does yet); the day simply ends, the letter saying she could not be taken.

#### T80. The master's work in action: "make for", "close" and keeping station on an escort (first command)

From the report, "The master's helm and sail work":
1. **"Make for the Vigilante" circles among the merchants** that came to us under French colours: 80 degrees off, the
   Marie-Jeanne struck (a collision), two tacks and a circle, half an hour lost, no word why (`uat-2` 08:30 to 09:06).
2. **Keeping an escort on the beam at a cable shortens sail until she is helpless:** close-reefed topsails "not to
   overrun", 1.5 knots, no steerage, raked (`uat-2` 09:51 to 09:55).
3. **"Close the Vigilante" at five cables:** "We'll overrun Vigilante ... I cannot hold her under two knots" with
   her four and a half cables off (`uat-5` 09:52 to 09:57). The order that serves for a struck merchant does not for
   an escort who keeps her distance.
4. **"Make all plain sail" while hove to** shortens sail and leaves the courses up; she then sails seven minutes under
   twelve sails (`uat-11` 08:33 to 08:57).
In action the master should keep steerage way and fighting sail, and never take her below what she needs to steer and
turn; an escort who holds off is closed under the sail it takes.

**Built 2026-12-16** (agent worktree; handoff log "T80, T82 and T83's 3 and 12"). Tests in
`test/cli/master-in-action.test.ts`, each red on the old code.
1. Merchants that took us for a friend keep station a cable astern of us; the master passed them astern, as he passes
   a vessel under way, and so chased them in circles. A vessel keeping station on us is now passed as one lying still
   (`joining` in `src/orders/clear-way.ts`).
2. Keeping station on an armed enemy, or closing her, with our ship at quarters and an enemy in sight, he carries at
   least fighting sail (topsails, or his ceiling if that is less) and keeps at least three knots, or the best his table
   gives if less (`stationLimits`' fourth argument, the vessel kept on; `FIGHTING_SAIL`, `ACTION_WAY_KN`, `inAction` in
   `src/orders/judgement.ts`; `KeepLimits.leastKn`). Rather than slow below it he sheers off her course, up to 80
   degrees (`SHEER_OFF` in `src/crew/station.ts`).
3. Closing the Vigilante from her bow at five cables (the uat-5 scene) is now done under the sail it takes, with no
   "we'll overrun her": item 2's floor and least speed mend it, and the test holds it.
4. A sail plan ordered while hove to is remembered (`ManoeuvreState.sailAfter`) and set in full, courses and all, when a
   helm order fills her away; the master says so as he takes the order.
- **Decided here:** the floor and least speed hold only against an armed enemy, never on a merchant or a prize (she lies
  to with a merchant that lies to), and only for our own ship (the coded captains keep their own rules). Three knots is
  an ESTIMATE of the least way in which a ship of the period would answer her helm briskly enough to turn from a rake.
- **What it changes:** over seeds 1 to 7 of the straight fight in real damage (`first-command-strategies.test.ts`)
  the gun-brig now strikes at 1, 6 and 7 (before: 2 alone with the floor and no least speed); the test moves from seed 2
  to seed 1. In the escorts-together test the lugger now finds our quarter less often (longer than as now at seeds 2
  and 4 of 1 to 8, shorter at 1, 3, 5 and 8): the test's quarter comparison moves to seed 4. Golden hashes unchanged.

#### T81. The officers' words in the fight: order, names and repetition (first command)

From the report, "Officers saying things wrong or out of order", each with its replay:
1. The master reports a change of wind that has not happened, or a wind that disagrees with the status (every game).
2. The first lieutenant asks to fish a mast before the carpenter has reported it wounded (three games); the master
   offers to bend a split sail before reporting it shot away.
3. **The raking warning never names the ship.** Say which: "The Vigilante will cross our bow within the minute, sir".
4. **"The lugger" for the merchant Jeune Adèle,** which a player reads as the Furet escaping. A merchant made out as
   lug-rigged is called by her rig only until she is named, and never "the lugger" while an armed lugger is in the
   game: "the lugger-rigged sail", or her name once known.
5. Vessels listed both "in sight" and "escaped"; "The cutter" and "The lugger" capitalised mid-sentence.
6. A warning shot's result not reported (`uat-11` 08:30); the refusal "Beat to quarters" when at quarters.
7. "The Vigilante's fire is slackening" said twice in a minute by two officers.
8. The reason for shortening sail given wrongly ("She'll not bear more with the wind on the quarter" in force 3, when
   it was the wounded mainmast).
9. Times promised not kept (the chasers "about three minutes" took ten).
10. Declining the boatswain's hands read back as "We'll not repair the damage" while his mates go on knotting.
11. **The fight is blind and stops too often** (a question for the user, the default taken): the first lieutenant says
    how the enemy looks every ten minutes or so of the fight (her sails, her rigging, men seen falling, her fire), from
    what our officers see (`src/orders/seen.ts`); and an offer declined (bend a sail, fish a mast, fother a leak, the
    boatswain's hands) is not made again for the same thing unless it gets worse. The brig's signals to the lugger
    (eight in 26 minutes in `uat-14`) are said at most once in five minutes unless the hoist differs.

**Built 2026-12-16** (agent worktree; handoff log "T79 and T81"), each with a failing test first
(`test/orders/officers-words.test.ts` and the files named):
1. The master's wind report snaps to the nearest point and becomes the watch's wind; the status names the watch's wind,
   so the two always agree (`world.ts`, `view.ts`). A report comes when the true wind is a point from the last.
2. No offer before the report: the master's spare sail and the first lieutenant's hands to fish a mast wait until the
   harm is told (`untold` in `damage.ts`).
3. The raking warning names her: "The Vigilante will cross our bow within the minute, sir, and rake us." With T83 (a):
   the dodge answer names the order he goes back to ("and then close the Marie-Jeanne again"), not the raking ship.
4. A merchant known by her lug rig is "the lug-rigged sail" while an armed lugger is in the game (`rigName` in
   `known.ts`); the lookout says she is "lug-rigged".
5. An escaped vessel is listed only as escaped; no capitals mid-sentence in the lost and escaped lists (`deck.ts`).
6. A warning shot that falls wide is told: "The shot fell wide of Deux Frères, sir: she stands on." At quarters the
   refusal says only "Shift the bow chasers forward". With T83 (b): "stands on" only of shot laid on her.
7. Her fire slackening is told by one officer, not both, within five minutes (`fireToldLately` in `seen.ts`).
8. Shortened for a wounded mast: "Shortening sail to topsails, sir, to spare the wounded mainmast." (`sparedMast` in
   `officers.ts`, judged without the mast against the wind alone; `judgement.ts` untouched).
9. The chasers' time is the whole of it, shift, loading and running out (`chasersReadyIn` in `guns.ts`): "about four
   minutes, before they are loaded and run out", kept within a minute in the test.
10. Hands for the rigging or the sails declined: "The boatswain will have no more hands: his mates go on knotting and
    splicing as they are." (the sailmaker likewise).
11. (a) In the fight, both ships at quarters and real damage, the first lieutenant says how she looks every ten minutes
    ("The Vigilante as she looks, sir: her fore topsail shot away; her fire slackening."), significance 0. (b) Hands and
    spare sails are offered once (`reask: ONCE`); the rigging asked again when three more pieces are cut, the sails when
    one more waits. (c) The commodore's same signal is told once in five minutes.
- **Decided here:** the wind report on a whole point, not finer, so report times in every scenario stay as they were and
  only the status line's wind moves (every golden hash moved for that alone). The look report is real damage only (the
  umpires already tell her harm) and does not stop the game; men are "seen falling" only within two cables. Hands
  declined for a leak or a mast keep their old words ("We'll not fother the leak").

#### T82. Orders the agent typed that the game did not understand (first command; parser)

From the report, "Orders the game did not understand". Each goes to the lexicon, its fixture lines, and, if new, an
intent, Jev's verb and the model's kind, queued in `docs/review/rerecord-queue.md` for the next paid re-record.
- "close the Vigilante to a cable and a half" (the master uses the form himself);
- "steer for the brig", "steer for the gun-brig" (the guide says a vessel may be named after her kind);
- "fire another shot across her bows" (the vessel just named);
- "which ship?" (to a warning just given), "why are we steering north-north-west?";
- "what sail is set?", and "what sail is she carrying?" answered of the cutter rather than our ship;
- "how many guns can we fight?";
- "send the marines to man the guns", "man the guns with the marines", "put the sail trimmers on the guns": the first
  lieutenant offers this himself ("Only men from the sails or the marines would man them"), so the order must exist
  (T19's question 2, now answered by the player's need);
- "prepare to repel boarders", with the enemy's boarders mustering;
- "load the guns with double shot" before quarters: keep it for when she is cleared, and say so.

**Built 2026-12-16** (agent worktree; tests in `test/cli/agent-words.test.ts`, each red first):
- "a cable and a half", "two miles and a half": read as 1.5 cables (`andAHalf` in `src/command/normalise.ts`).
- A vessel named after her kind ("make for the gun-brig", "steer for the brig"): her kind when no other vessel known is
  of that kind or rig, else her rig when it is hers alone (`kindNames` in `src/command/context.ts`). **Decided here:**
  "the lugger" names no vessel in the first command, as the chasse-marées are lugger-rigged too; the master asks which.
- "Fire another shot across her bows": at the vessel last warned (`GunsState.warnedLast`), else the one laid on.
- "Which ship?": the vessel of the question standing, else of the last matter an officer raised about one in five
  minutes (`whichAnswer`); "why are we steering north-north-west?" is "what are your intentions?".
- "What sail is set?" is the master's answer of our own plan (`ourSailAnswer`); "what sail is she carrying?" is hers
  only with a vessel in hand (kept station on, chased, alongside), not the last sighted. Our own boats are no longer
  "the last sail sighted" (`ctx.sighted`).
- "How many guns can we fight?" is the guns question.
- "Load the guns with double shot" before quarters is kept (`GunsState.loadWhenCleared`) and loaded as she clears,
  said so.
- "Send the marines to man the guns", "man the guns with the marines", "put the sail trimmers on the guns": a new order
  (`{ kind: "man-guns", from }`, queued for the re-record), the captain's leave (`GunsState.hands`, `manGunsFrom`) for
  the first lieutenant to make up the crews from them after the hands to spare (`enforce` in `rulings.ts`); men from
  the sails count as gone from them, so she is slower handled, and he says so. **Decided here:** the sail trimmers give
  at most half their number in all, the hands to spare among them (`TRIMMERS_TO_GUNS`, an ESTIMATE); the marines all
  of theirs not struck or in another party; the hands to spare go first, then the marines, then the trimmers; the leave
  ends with the retreat. Tests: `test/orders/making-up-crews.test.ts`, `test/cli/agent-words.test.ts`.

**Repel boarders, built 2026-12-16** (agent worktree, the whole of it on the coordinator's word, so that
at-your-peril-4b could end): "prepare to repel boarders" musters the people at the side (`src/orders/repel.ts`), and
the first lieutenant offers it when her boarders muster ("The Vigilante's boarders are mustering, sir. Shall I call
away the boarders and pikemen to repel them?"). **Decided here:** no boarding fight yet, only a factor on the boarding
rule's time, no chance drawn: three times as long (three minutes in place of one) if mustered a minute or more before
she comes within a cable, twice if later (ESTIMATES). The time bought is time to fill away or for her captain to think
again. Beating the retreat stands them down.

#### T83. The agent's UAT of the career: faults in the first command and the career (at-your-peril-4b)

From `docs/review/career-uat-2026-12-16.md` (three careers played through `play.ts career`, T78; logs in
`docs/review/uat-games/career-*.jsonl`, game times in the report). Items that belong with T79 to T81 went to those
tickets' builders: item 10 (the escorts fire for an hour after the fog ends the day) with T79; items 2, 7, 8 and 11 (the
master naming the raking ship as his order, "the shot has not brought her to" nine times, "she takes us for beaten" with
no gun bearing, officers silent about the day's object) with T81; items 3 and 12 (a rake turn hove to that never ends;
"she has the heels of us" before all sail is made) with T80. The rest, here:

**Items 3 and 12, built 2026-12-16** (with T80, agent worktree). 3: a yes to the master's offer to turn from a rake,
with no station conned, is a turn for the minute (`forS` on the steer order) and then back to what she was doing: hove
to again, the course she was steering, or full and by (`afterDodge` in `src/cli/session.ts`); he says which. Under a
chase or a route it is the captain's helm, as before. 12: the master said "Deux Frères has the heels of us, sir, under
all the sail she'll bear" close-hauled, under all plain sail, and made all sail when she bore away thirteen minutes
later: close-hauled, the studding sails would not draw. When the most his table gives on the course is less than the
most she may carry he now says "on this course, under all the sail that will draw" (`SpeedBeyond.course`). Tests:
`test/cli/dodge-rake.test.ts`, `test/crew/speed-keeper.test.ts`, `test/orders/station.test.ts`.

In the first command:
1. The level's opening shows the developer's note "(a first playable form; docs/review/first-command-overnight.md says
   what is stood in)". Take it out of the player's text.
4. The warning shot refused ("No gun of ours will bear ahead of her ... put her on our beam") with the Deux Frères on our
   beam at half a cable (peer-1 09:41).
5. "Take possession of the Deux Frères", ordered while the cutter is hoisted out for the first prize, is lost ("The hands
   are at the tackles", nothing follows; parson-1 08:52). Keep it and do it next, and say so.
6. The boatswain offered six men from the after guns; "yes" gets "There's nobody left to take, sir", and he asks every
   minute (parson-1 11:33).
9. The boarders muster and she is boarded within one minute (parson-1 11:44 to 11:45). Default (Q8): two to three minutes
   from mustering to boarding, the first lieutenant offering to call the boarders and pikemen ("repel boarders" is
   T82's new order; agree it with T82's builder).

In the career (C1 to C9): the prize agent's choices after a loss with nothing condemned; "play it again" going through
every intro page; "tried 2 times"; an empty day's page not saying why it does not count; the superseding letter
offering what the page does not; the birth line's two colons; the papers' copy of the letter beginning with the game's
framing line; `career inspect` printing "skipped, skipped"; and the Admiral calling Mr Penhallow "a master who knows the
coast of Brittany", against the user's T74 decision.

The report's questions, with the defaults to build meanwhile (in the interview queue for the user):
- S1. A gazetted day or the skip raises seamanship stature by one, distinguished by two.
- S2. Paying the people from his own purse raises the company's spirits by one as well as their regard.
- S3. Losing the sloop lowers spirits by one.
- Q5. An abandoned boat, or a prize crew taken prisoner, is told in the letter, and the boat is lost as a fitting.
- Q6. A struck merchant heaves to; making off later is a fresh decision of her master's.
- Q7. `resume` at an officer's yes-or-no question asks it again; only "no" declines.

Built (career-faults worktree, 2026-12-16), each with a test that plays the fault, red first
(`test/cli/first-command-faults.test.ts`, `test/cli/career-faults.test.ts`):
- **C1 to C9 and S1 to S3** (landed first, main 59e9af4): "play it again" and the ended career's "play the day
  again" go straight to sea; "tried twice"; an empty day's page says why it does not count; the ending letters say
  what may be done next; the birth line's one colon; the papers' letter without the framing line; `career inspect`
  says "skipped" once; the Admiral names Mr Penhallow as a master who knows his charts and the coasting trade. S1:
  seamanship +1 for a gazetted day or the skip, +2 distinguished; S2: the purse raises spirits by one; S3: the sloop
  lost lowers them by one (`FIRST_COMMAND_STANDING`, `OutcomeStanding.spirits`).
- **1.** The level's opening is "The first command." with no developer's note; the help likewise.
- **4.** The warning shot is laid a cable ahead of her, or as much nearer as it takes for a gun to bear, down to
  20 m ahead of her stem (`warningAim`, `WARNING_CLEAR` in `src/orders/firing.ts`, ESTIMATE). On the beam and
  closer than that, the first lieutenant says she is too close aboard to clear her stem.
- **5.** A second prize named while the cutter is hoisted out for the first (`sendTo.then`), or on her way to it
  (`BoatOfficer.next`), is kept and said so; the boat goes on to her when she has put her first prize crew aboard, if
  she has men for two.
- **6.** The first lieutenant offers no hands for the carpenter, boatswain or sailmaker when none are left to give
  (`menToSpare` in `src/orders/parties.ts`, read by `handsChecks` in `lieutenant.ts`).
- **9 and Q8.** The boarders board only MUSTER_S (150 s, ESTIMATE) after "her boarders are mustering", and after a
  minute within a cable as before (`ConvoyVessel.mustered`, `src/orders/press.ts`). The first lieutenant's offer to
  repel boarders and `takenAfter` wait for T82's `src/orders/repel.ts`.
- **Q5.** A boat afloat a mile or more off at the day's end with no prize of ours is abandoned; one in tow of (or
  lying by) a prize that is retaken is taken with her (`boatsLost` in `src/exercise/first-command.ts`). The letter
  says so, and the career keeps her in `Career.lost`, shown in the papers ("Lost in the service, and not yet made
  good: the cutter."). Mission 2 should start without what is in `lost`.
- **Q6.** A struck merchant heaves to (`strike` in `src/orders/convoy.ts`): a chasse-marée is all but stopped in five
  minutes, where under bare poles she kept half a knot after ten.
- **Q7: not built.** It would reverse the user's own decision of 2026-12-12 (`resume` at a question is a no;
  decisions.md, T25), so the main session held it for the user's interview.

#### T84. Mission 2's opening scenes: Jersey, the passengers, the pilot and the night (at-your-peril-4b)

The career now waits after the Admiralty's orders for Jersey (T73). Write the scenes that follow, with T73's scene
engine (`src/exercise/scenes.ts`, content as in `src/exercise/interlude.ts`), as `a-particular-service.md` lays them out
("The interlude before it", items 4 to 7) and the user decided (its "Decided" list):
1. **Jersey: d'Auvergne at Mont Orgueil** (decided 6: d'Auvergne himself, a real officer; `docs/references/particular-service.md`
   section 1 for who he was and what he did; keep him to what the sources support, and his words period-plain). The
   cove, the dates, the moon and tide, the signals (three flashes answered by one light), the fallback nights, what the
   passengers carry (gold and letters; the forged assignats were gone), and that nothing of it may go in the *Gazette*.
   How the first command went (the career's outcome and standing) colours how he receives the captain.
2. **The passengers come aboard at night** (decided 7: a risk, not a traitor): the elderly count too well known on that
   coast, his nephew who wants to see a fight, the priest, the young woman who has made the crossing before. Invented
   people. Small choices aboard with them (where they berth, whether the nephew may watch a raid, how much the captain
   tells his officers) are written to the career for phase 5 to read as the odds ashore.
3. **The choice of help:** a Jersey smuggler as pilot (he knows the cove and the patrols, and he talks), or the master and
   the chart (decided 3 in the coast's answers: Mr Penhallow knows only the chart).
4. **The choice of nights:** the dark of the moon (29 November 1796, spring tides: dark, but wide beaches at low water
   and fast streams) or the half moon (neaps: gentler water, more light). D'Auvergne advises the dark; the master may
   prefer the neaps. The chosen night is written to the career for T77's landing level to read (agree the field with
   at-your-peril-ce, who builds night and boats).
5. Mission 2 stays a placeholder after these scenes ("the run in"), until the phases are built.
6. Played through `play.ts career` in a test; help and `docs/player/career.md` updated.
Take the recommended answers where open, recorded in the ticket's "Built" note, and send questions to the main session.

Built (jersey worktree, 2026-12-17): `src/exercise/jersey.ts`, three scenes after the flagship (`BEFORE_SERVICE` in
`missions.ts`), tested in `test/exercise/jersey.test.ts` and played through the career demo and `play.ts career`.
- **Jersey** (`jersey`): d'Auvergne at Mont Orgueil gives the cove below the cape at Erquy, the lantern signal and its
  answer, the two nights, the fallbacks, the pickup seven nights after, gold and letters (the paper money abolished in
  the spring), and no Gazette. Sir Edmund's letter sets his first regard: +1 after a gazetted or distinguished day (or
  the skip), -1 after the prize-hunter's, 0 else; the greeting has five variants. The captain asks one thing: what if
  no signal comes (+1 with him), whether the second lieutenant may go ashore (no), or nothing.
- **The passengers** (`passengers`): the Comte de Kerhallec, the Chevalier Armand de Kerhallec, the Abbé Le Moal and
  Mademoiselle Jeanne Corlay (invented), met as acquaintances. Three choices, each written to `Career.service`: the
  berth (cabin, gunroom, cable tier), the chevalier's wish to go with the boats (promised, refused, put off), and what
  the first lieutenant is told (all, some, none). Regard moves with each (the count, his nephew, the first lieutenant).
- **The council** (`council`): Jean Renouf of Gorey as pilot (the master's regard -1), or Mr Penhallow and the chart
  (+1); the dark of the moon, 29 November (d'Auvergne's advice, his regard +1), or the half moon, 7 December (the
  master's, +1). Then "the run in", and mission 2's placeholder page.
- **The field for the landing**, agreed with at-your-peril-ce: `Career.service.night`, "dark" or "half-moon", read only
  through `serviceNight(c?)`, which gives "dark" when the scenes were not played. The landing level maps them to 29
  November and 7 December 1796, and of each night and the two beside it takes the one with the tide rising at 20:00.
- **Defaults taken here:** the pilot costs the captain nothing (the King's charge); choosing against d'Auvergne's
  advice costs no regard with him; the half moon's date is the first quarter, 7 December (new moon 29 November, full
  14 December). A career saved waiting at mission 2 before these scenes is given them when loaded (`migrateCareer`,
  no version change).

#### T85. Phase 3 of mission 2: coastal batteries, and the raid on one (at-your-peril-4b, after T84)

`a-particular-service.md`: "What the game needs", 8, and act 2's "Destroying a battery"; the research is
`docs/references/particular-service.md` sections 2 ("Coastal batteries: their guns, men and furnaces") and 4 (Erquy,
17 March 1796, the model raid, and the other raids with their numbers). Decided by the user: shore action as scenes of
beats now, a map of the shore later (decided 3); par needs one battery or post destroyed (decided 10). Write
`docs/design/batteries.md` in the milestone format, then build it, taking the recommended answers tonight.
1. **The battery as a gun platform** on the real bay (T74's `loadCoast`; the fixture bay for tests): its guns (the
   research's calibres, heavier than the sloop's), its arcs over the sea, its height (a battery on a height is hard to
   hit and hits hard; one on low ground can be silenced), its earthwork (round shot hardly harms it), its garrison and
   its commander (coded, like the opposing captain: when it opens fire, on what, whether it is alarmed). It fires with
   the guns and shot already built (`src/ballistics`, `src/orders/firing.ts`).
2. **The furnace and heated shot:** 20 to 75 minutes to heat, so a battery surprised has none and a warned one has some;
   its smoke seen from the sea as a warning; heated shot that lodges sets the ship on fire. Fire aboard is new damage:
   keep it simple (a fire found, fought by a party, put out or spreading), and say what was left for later.
3. **The ship against the battery:** her fire at it (gunners killed or driven off, guns dismounted on low ground, little
   against an earthwork on a height), the officers' advice ("a ship's a fool to fight a fort", in the period's words if
   the research has them).
4. **Taking it from the land side, as a scene of beats** (the cutting-out structure, `ships-company.md` section 7, on
   T73's scene engine): the council (who leads, how many men, which boats, the hour, where to land out of the guns' arc,
   spike or destroy), the officers pointing out the flaws they see, then beats as seeded rolls (the landing, the climb,
   discovery, the assault, the work on the guns, the withdrawal), while the ship's part (covering fire, standing in
   among the rocks, recovering the boats) is played in the simulation. Spiking is quick and does not last (the French
   had an Erquy gun firing again within hours); bursting the guns, burning the carriages and blowing the magazine take
   longer and are dangerous. The boats to the beach are T77's (at-your-peril-ce, night and boats): agree the names.
5. **Playable at the end:** a raid on one battery (Erquy's, after the 1796 raid), by day or by night, with a demo script
   as its acceptance test, a smart way named, and the god view's layer.
New orders through the parser, queued for the re-record. Send questions to the main session.

Plan (batteries worktree, 2026-12-17): `docs/design/batteries.md`, BA1 to BA9, with its defaults under "Decided
here" sent to the main session. BA8 (the raid in the world) waits for T77's NB7 (the land and take-off errands).

#### T86. Small read-backs found by the T81 builder (to the first session free)

- A "clew up" order is acknowledged only once the sail is also furled (`docs/review/uat-games/uat-11.jsonl` 10:16 to
  10:22): say it when the sail is clewed up.
- "Haul down" of a staysail is read back as "furl".

**Built 2026-12-17** with T87 (agent worktree; handoff log "T87 and T86"). The clew-up in UAT 11 was answered late
because the hands were still furling other sails under an earlier order: a sail order is now done when its own sails
are, not when every sail is. "Furl" of a staysail or jib is said "haul down" (T87's "Decided here", 7).

#### T87. Agent UAT of the landing level, and T86 (a background agent, 2026-12-17 night)

Play `landing` (T77 NB8) as a player would, with `npx tsx src/cli/play.ts new landing --seed N` and `move`, at
several seeds and with several plans: the plain way (stand in, see the light, answer it, send the cutter), answering
late or not at all, standing in too close (the coast's grounding, the lead and the master's pilotage, T74), the
surf, and the boat left dry. Playwright is installed again (2026-12-17), so look at the god view and deck pictures
of the night. Write what was found in `docs/review/landing-agent-uat-2026-12-17.md`, the games kept under
`docs/review/uat-games/`. Mend the faults that are plainly faults (words, a report missing or repeated, an order
not understood that the lexicon should read), test-first; queue anything needing a decision for the main session,
and new orders' Jev and model lines for the paid re-record (never run it). Then T86.

**Built 2026-12-17** (agent worktree; the review is `docs/review/landing-agent-uat-2026-12-17.md`, the handoff log's
"T87 and T86"). Decided here, each for the user to overrule:
1. The landing boat goes in and out by the place's seaward line: off it, she makes for the nearest point of the line she
   can reach by water clear of the ground for her draught, with 0.3 m to spare, as the tide stands; coming off, she
   stands out along the line until the water to the ship is clear, then makes for the ship.
2. At daybreak with the party ashore and the boat not back, the level ends saying so ("The passengers are ashore, but
   the boat is not back"), not "still aboard".
3. The friends' lantern stops once the party is ashore with them, as it stops once answered.
4. "Stand on", "hold your course" and "keep your course" answer a question no.
5. The spoken cables stay in figures ("1.25 cables"), as T30 decided, though the UAT met them in the master's warnings.
6. "Shiver the spanker" is read back "Brail up the spanker": a fore-and-aft sail is brailed up, and it is what the
   master says when he asks for it.
7. T86: "furl" of a staysail or jib is said "haul down", the same words as clewing it up, since a headsail is hauled
   down either way.

For the interview (the review's "For the main session"): how the player finds the cove (recommended: the master
answers "where is the cove?" from his reckoning, and the land is reported when first made out); night in the
captain's view; whether answering the light should matter; the surf and the tide in the level; the master's chatter at
night (the wind, the water, more sail); who reports a boat lost on her way back.

#### T88. Phase 4 of mission 2: the week (at-your-peril-ce, after T77)

`a-particular-service.md`, act 2 ("the week, days one to six") and "What the game needs" 9 and 10; the user's
decisions there: day-turns on the chart (decided 5), episodes played in full or reported ("Carry on, Mr Ashby"),
failure that depends on its cause. Write `docs/design/the-week.md` in the milestone format, then build it, taking
the recommended answers tonight and sending the questions to the main session.
1. **The day-turn:** each morning on the chart (the chart table, `the-chart-table.md`), the captain chooses where she
   goes and what she does, or keeps out of sight; the day's weather over a week (a seeded sequence, real November
   1796 if the research has it); the night's watch. An episode is played in full when something happens or the
   captain chooses, else done by his officers and reported.
2. **What the French believe:** a hidden attention by district; a raid draws it, more for a bigger raid and nearer
   the cove; quiet days let it drift back. **The alarm travels** by flags and smoke by day, fire by night, bells and
   riders, as a spreading signal the player can see (smoke on the headlands) and race. The player learns of it as a
   captain would: fishermen, a coaster's master, papers in a prize, troops on the roads.
3. **Patrols afloat:** coast-guard boats, gun-boats, chasse-marées (the classes built: the lugger, the chasse-marée,
   the gun-brig), sent where attention is; and a warship that may come out (avoid unless clearly inferior: the
   user's direction).
4. **Temptations:** coasters in harbour, a gun-boat at her moorings, the targets of the research note's section 6,
   each with its risk.
5. **Playable at the end:** the week from the landing's morning to the pickup's eve, a day at a time, with a demo
   script as its acceptance test, the god view's layer for attention and the alarm, and the career written.
Cuts if it runs long, in the plan's order: the week shortened to three days; the attention reduced to two districts.
Agree with at-your-peril-4b (T85, batteries: the raid's attention and alarm) and at-your-peril-21 (T74, the coast)
before naming shared fields. New orders land under the `directive.ts` claim rule.

#### T89. The landing level's faults from T87's UAT (`docs/review/landing-agent-uat-2026-12-17.md`)

The agent's verdict: atmospheric and told in the right words, but not yet clear. Most games were lost because the
player could not find the cove, not by a choice. Defaults taken tonight (the user may change them at the interview):
- **at-your-peril-ce (night and boats, the level's owner):**
  1. Finding the cove: the master answers "where is the cove?" (and "where away is the land?") from his reckoning,
     as a bearing and distance; the land is reported by the lookout when first made out (by `clarity()`, at night a
     dark shore against the sky, close). The god view draws the coast's land.
  2. Check the captain's view at night against NB10 (the agent played before it landed and saw daylight all night),
     and the god view's night text overlapping the info panel.
  3. Answering the light matters: unanswered, the friends ashore will not come down to the beach, and a party landed
     unannounced is less likely to be met (the passengers' safety for phase 5).
  4. The surf and the tide vary in the level (a seeded swell, so the surf can be too high on some nights; a stay
     long enough for her to be left dry on the ebb), so the level has a risk the player sees coming.
  5. "Land the passengers" while the cutter is being hoisted out is kept and given when she is in the water, as
     possession is (T83).
  6. A boat wrecked on her way back is reported: the lookout loses her light or hears her, and she is overdue at the
     time her officer named.
- **at-your-peril-21 (the coast):** "we'll lose the water here" said four to six times in fifteen minutes (once, then
  again only if worse); "She floats" and "She's taken the ground" in the same second (a hysteresis on the keel's
  lacking); the aground bearing of 576,566 degrees (normalise it).
- **at-your-peril-75 (anchoring):** aground, the first lieutenant proposes nothing unless a stream anchor or kedge is
  bent (offer to bend it and carry it out); "come to an anchor" leaves the master's question standing (answer it);
  anchoring took 56 minutes (check against the period: bending, standing in and letting go should be well under);
  the brought-up report gives fathoms in figures where the other officers use words.
- **The officers at night (to the first session free):** the wind report swinging a point between W and W by N all
  evening (T81's snap to the nearest point needs a hysteresis: report a shift only when it holds past half a point
  beyond the boundary), and more sail offered all night (asked once, again only if things change).
  **Built 2026-12-17** (agent worktree; handoff log "T89: the officers at night"). The wind: `watchFor` in
  `src/orders/world.ts` (`WIND_HELD`, `WIND_TOLD_AT_ONCE`, `Watch.windOffSince`); tests in
  `test/orders/officers-words.test.ts` ("T89"). More sail: `could-carry-more` has `reask: ONCE` (`findings.ts`), and
  its matter is the plan, the reported force and the latest helm or sail order seen (`Officers.ordersSeen`, `checks`
  in `officers.ts`); tests in `test/orders/officers.test.ts` ("T89").
  - **Decided here (the wind):** a shift of a point is told when it has held five minutes, one of two points at once.
    The ticket's "half a point past the boundary" was already the T81 rule: told W, he spoke at 281.25 degrees, half a
    point past the W / W by N boundary. The flicker came from the wind itself, which wanders about its mean with a
    spread of 6 degrees and a time constant of 15 minutes, so a full point either way is common. Simulated over 12
    hours on 40 seeds: about 1.6 reports an hour before, 0.3 to 0.45 after (one every two to three hours); a steady
    shift of four points over half an hour is first told after about 13 minutes instead of 7. A wider band (a point
    and a half) gave 0.3 to 0.7 an hour and jumped two points in one report. The hold reads truest: a master judges a
    shift by whether it stands, and two points at once keeps a sudden shift, the one that takes her aback, prompt.
  - **Decided here (more sail):** "the captain's orders change" is a new helm order or sail order of ours. It is
    remembered after the order is done (a course order is cleared once she is steady on it), and the helm handed
    back when the master's route ends is not a new order. After a new order, or a force more or less, he waits the
    usual five minutes before he asks.

#### T90. Agent UAT of the raid and the anchorage (a background agent, 2026-12-17 night)

Play `raid`, `raid-night` and `anchorage` as a player would, through `play.ts`, at several seeds and with several
plans. Write what was found in `docs/review/raid-anchorage-agent-uat-2026-12-17.md`, with the games under
`docs/review/uat-games/`. Mend the faults that are plainly faults, and send the deep ones to the levels' owners.

**Built 2026-12-17** (agent worktree; the review is `docs/review/raid-anchorage-agent-uat-2026-12-17.md`). Eight games.
- The raid's council and its beats are good. Game 4, by day at the cove, was won cleanly.
- The player cannot find the batteries or the cape: no view draws them, no officer says where they lie, and the chart
  is blank.
- No order fires at a battery.
- Both night games were lost because the returning cutter bilged on the cape without a word.
- The anchorage works and is told well, but its stranger never matters.

Sent to their owners:
- at-your-peril-4b: firing at a battery, the raid's boat, the recall, real damage, the losses' ceiling, the first
  lieutenant ashore, the letter.
- at-your-peril-75: carrying out an anchor not yet bent, the anchor watch aground, slipping for an unknown sail, a
  spring in a gale, weighing two anchors, "at anchor" in the status, the god view's frame.
- at-your-peril-ce: the boat lost on her way back, and her path.

Decided here, each for the user to overrule:
1. A refusal said before an order is the order: "No, heave to" is read as "heave to" (the comma is needed, and a word
   must follow it: "No. 1" is a buoy).
2. "Heave in", "heave away", "heave her off" and "man the capstan and heave in", with no scope said, are a heave to a
   short stay on the anchor she has down. "Heave in on the kedge" names the anchor.
3. While the raid's council sits, "help" and "status" are answered as always. Every other line, "next" included, is
   still an answer to the council.
4. The first lieutenant's remark on batteries on a height is made once for all of them. The master names a low battery
   ("The gun on the point has no works round it").
5. No offer to beat the retreat while a battery that can still fire is within its reach.
6. On a brig, "back the topsails" backs the main topsail alone, and "back the mizzen topsail" is answered "She has no
   mizzen, sir."

For the interview (the review's "Questions", each with an answer recommended):
- where things lie: the master gives the bearing of the battery and the cape (NB12 has since answered the cove), and the
  chart draws the coast;
- the leadsman's calls with no way on her;
- the master's shoal questions after a "no";
- "full and by" when it is the course refused;
- "what would you advise?" with an aim in hand, and aground;
- "load with grape" with the guns already loaded;
- the anchorage's stranger;
- new asks for the re-record.

#### T91. T90's questions, built with their recommended answers (2026-12-17 night)

From `docs/review/raid-anchorage-agent-uat-2026-12-17.md`, "Questions for the main session"; the user may change any
of these at the interview (queue item 30).
- **at-your-peril-21 (the coast):** 2, the leadsman with no way on calls only on a change of a mark or a deep, or every
  five minutes; 3, the master told no about a shoal does not ask again for it unless within a cable, and proposes the
  whole alteration that clears it.
- **at-your-peril-75 (anchoring):** 7, the anchorage's stranger stands in to the cove and anchors or looks into it, so
  slipping, a spring, or letting her be is a real choice.
- **A background agent:** 1 (the master's part only), "how does the battery bear?" and "how far is the cape?" answered
  from his chart beside ce's "where is the cove?" (`src/orders/land-watch.ts`); 4, "full and by" taken without asking
  when the nearest she will lie rounds to the point ordered; 5, "what would you advise?" names the next step with an
  aim in hand (the raid, the anchorage) and aground; 6, "load with grape" over round shot asks to draw and reload;
  8, ask subjects "are we aground?", "when will she float?", the moon, "what is the bottom here?", queued for the
  re-record.
- **Built (the background agent's items, 2026-12-17):** 4 and 6 landed first, then 1, 5 and 8; the handoff log's T91
  entry says where each lives. Golden unchanged.
- **Decided here (the background agent's, for the user to overrule):**
  1. The battery's bearing keeps NB12's form, "..., by account, sir", and the distance as the cove's is said
     ("4 miles"), not "two miles and a half".
  2. "The battery" alone is the one the level's orders are for; a name he does not know is too. "The cape" is the
     nearest Cap on the bay's chart, "the point" the nearest Cap or Pointe; places are named only on that chart.
  3. Full and by is taken unasked only when the course ordered and the nearest she lies are the same compass point;
     on the other tack she goes about for it, and he says so ("Full and by on the starboard tack, sir: NW by W.
     Ready about!").
  4. Drawing a shot takes no time of its own: the load's time, and running out again if the gun was out. Told no, the
     guns keep their shot and take the new one when next loaded, as before. Before she is cleared he asks too, and
     yes draws them as she clears.
  5. The time she floats is from the tide as it is (his tables taken as good); "no tide within thirteen hours"
     says she must be lightened or hove off.
  6. Advice by the raid's dark: "It's dark enough now, sir: we can send the party in"; with the party's hour set,
     "Stand off out of their reach until the party goes". The anchorage's advice is for any level whose aims name an
     anchor, while she is not moored.
  7. The moon is told as the dark of the moon, a crescent, a half moon or gibbous, waxing or waning, with her age in
     days.

#### T92. The deck page's browser tests under load (to the first session free)

Found by at-your-peril-21 (2026-12-17): with the machine's load at 18 to 23, `./scripts/test.sh deck` times out in the
bench, F8-pitch and glass-steadying tests, on the page as last landed too. When the bench fails it leaves its report
panel open over the chart, and the chart-drag test then fails behind it. Make each test close what it opens (in a
`finally` or an `afterEach`), and give the timing-bound tests a wait for the condition rather than a fixed time, or a
longer allowance, so that the deck suite is green on a loaded machine.

#### T93. Mission 2's levels made playable: written orders, framing, and the orders the user's UAT missed (2026-12-17, the user's direction)

The user played `landing` and `anchorage` (journals `journal/2026-12-18T01-28-38-landing.jsonl` and
`2026-12-18T01-39-10-anchorage.jsonl` in the main checkout): "Goals unclear, no coast visible in god mode, no
objectives with clarity at all." The user decided (2026-12-17):
1. **Written orders.** Every mission 2 level opens with the captain's orders in period form, from whoever gives them
   (d'Auvergne for the landing; the commodore or the admiral for the others): the aim, the place with its bearing and
   distance, the times expected (the friends' light from about eight o'clock), the signals (three flashes, answer with
   one light), what ends it (be off the coast before first light). A typed command `orders` (a game control, not an
   order through the parser) prints them again; the status line keeps the aims. When nothing has happened for a while
   the first lieutenant reminds the captain of the next step ("The light's to be looked for from eight, sir").
   Example the user approved:
   > YOUR ORDERS (from Captain d'Auvergne, Jersey). Land the four gentlemen at the cove, which bears S 3½ miles.
   > After dark, from about eight o'clock, their friends will show three flashes from the beach, repeated every ten
   > minutes. Answer with one light. Land them by boat, unseen, and be off the coast before first light.
2. **The god view opens framed** on the ship and the level's place (the cove, the anchorage, the batteries), with the
   place drawn and labelled as a mark, and the land in view. (Seen: the landing opened at the 100-yard scale on the
   ship, the coast 3.5 miles off and out of frame.)
3. **The orders the user typed that failed**, to the lexicon (offline) as well as the live tiers:
   - depth: "take soundings of our depth", "what's the depth of water here?", "take soundings of the water" (all three
     went to the carpenter's well), "what's our draught" (not understood);
   - anchors: "bend our anchors" (read as bending a sail), "prepare our anchors", "drop our best bower" (asked back);
   - the boat: "load the landing party in the cutter", "load the cutter" (asked back as guns);
   - a typo, "where is the cover", went to the model and got "Nothing in sight".
4. **Sailing at anchor.** In the anchorage the user let go, then set topsails and steered E and NE with the anchor down,
   and nobody said a word. A sail or helm order while she rides to an anchor: the master says she is riding to her
   anchor and offers to weigh first (as "get her under way" does, `weighThen`), or to veer and let her drop back if
   the captain wants more cable out.
- **Owners:** at-your-peril-ce the landing (1, 2, and the `orders` command and framing for all levels, agreed with
  the others); at-your-peril-75 the anchorage (1) and 4, and the anchor phrasings in 3; at-your-peril-21 the depth
  phrasings in 3; at-your-peril-4b the raid and raid-night (1). The boat phrasings to ce.

#### T94. The live tiers taught every order since 2026-12-12, then the paid re-record (the user, 2026-12-17)

The user: "these levels will never be playable without a claude command interpreter during UAT". In the user's play
the live tiers were running, but Jev and the model have no verb or kind yet for any order queued since the last
re-record (`test/command/coverage.test.ts` WAITING_FOR_RERECORD: hail-boat, repel-boarders, lights, show-light,
anchor, lead, land, take-off, man-guns, storm, withdraw, and the new ask subjects), so they read such a line as the
nearest order they know (soundings as the pump well). Two halves:
1. **The code half (free, now):** add every queued Jev verb, model kind, ask subject and prompt example from
   `docs/review/rerecord-queue.md` to `src/command/jev.ts`, `model.ts` and `decide.ts`, so that the live tiers can
   understand them in play at once. The recorded answers for the offline tests stay as they are until the paid run.
2. **The paid run** (`./scripts/test.sh live`), only on the user's own approval in a window, with the expected cost
   given first.
Owner: at-your-peril-48 (worktree rerecord-1215, which holds T58, T61 and T62's half already), or a new session.

#### T95. The interview of 2026-12-17, evening: mission 2's direction (the user, 18:00)

The interview's order was `docs/review/interview-queue.md`, "The interview's order". The answers, each sent to its
session the same hour:
1. **The paid re-record (A):** approved, to run once T94's code half is green and landed. The user confirms with one
   "yes" in 48's own window, given the estimated cost (about a dollar or two; more than $5 to be said plainly).
   Owner: at-your-peril-48.
2. **The raid (B):** the captain stays aboard, and the first lieutenant leads the party (`batteries.md` "Decided
   here" 4, now the user's). Spiking is par by night; destroying scores better and stops the battery for good, and the
   odds stay as tuned (0.44 of unseen night raids). Owner: at-your-peril-4b, to record.
3. **The launch (C):** a real boat everywhere (T75 A8b). Laying out an anchor, for kedging or a spring, is the launch
   rowing it out, seen, shot at or swamped, in the first command and the raid as well as the anchorage. Owner:
   at-your-peril-75 (`anchoring.md` "Decided here" 23), after T93 item 1, telling 4b where the raid's boats meet it.
4. **The week (D):** the user: "I'd say we have six days but random events that might come up: sail on the horizon
   (closing it might lead to capturing a merchant but getting in trouble for going off station), a gale that
   requires beating away from shore and returning, other challenges if you think of them. An eventful period of time
   is passed automatically, with information about how much time is left before returning to the pickup site." Read
   (and confirmed with ce) as: quiet stretches pass by themselves, each with how long is left before the pickup, and
   the events are played. More events proposed in period (news from a fisherman, a British cruiser, a deserter's
   boat, a calm with a strong tide, fog). A day left to the officers is told in a paragraph, the first lieutenant's
   own report. The French attention: signs only, never a gauge or a summary in words (the week's report loses
   "Erquy is uneasy"). The corvette: the officers may avoid her on a day left to them, at the cost of the day's aim,
   and she then knows of the sloop. Owner: at-your-peril-ce (`the-week.md`).
5. **The first command's difficulty (E):** the user: "Fighting fair without using false colours should be about
   50/50 - but the captain should get a suggestion of using false colours. While using false colours, I'd say par is
   75% win rate, so the 13 of 20 isn't so far off." Targets: the honest fight about half in both damage modes (the
   umpires' 5 of 20 eased), the ruse about 15 of 20, measured over 20 seeds or more and tuned by the fighting, not the
   dice. An officer suggests closing under French colours once, early, as an offer ("yes" hoists them). Owner:
   at-your-peril-48, after T94.
6. **The anchorage's stranger (E):** as built (a French coaster running for shelter, anchoring three cables off under
   French or no colours, weighing at dusk; perfidy as in the first command). Owner: at-your-peril-75, nothing to
   change.
7. **The landing (E2):** a night too heavy to land: the captain chooses to wait a night (a day's cost to the week)
   or risk the surf at a seeded cost in men, boat and passengers. Finding the cove, the user: "The master should
   have some idea, but it's really navigation and the chart in captain pov mode, which we aren't even really testing
   yet. That's truly difficult as it's dead reckoning. The chart should have data on the sea floor (as was common at
   the time) -- 'pale sand 3 cables from shore at a depth of N, rocky sand with shells beyond that to 1 mile and depth
   of N', and rocks and seaweed beyond' or whatever is period/accurate for this area." So the master's answer is an
   estimate with its drift, and the cove is found at the chart by reckoning, the lead and the bottom. Owners:
   at-your-peril-ce (the landing), at-your-peril-21 (the chart's bottom notations at its soundings in the period's
   abbreviations, the lead's arming bringing up the same bottom, the open bay's "unknown" drawn by hand from period
   sources; shown on the deck's chart and the god view's coast). This settles interview item 3. A UAT of the chart
   in the captain's view follows.
8. **What next (F):** join mission 2's pieces into one mission in the career now (Jersey, a simple day-by-day frame
   from the week on main, the landing, the raid as a day's choice, the anchorage when a blow comes, the pickup), and
   grow the week's events inside it. The levels stay in the menu for practice. Owner: at-your-peril-ce, after T93,
   with 4b and 75; an agent UAT of the career's mission 2 when it is ready.
9. **`resume` at an officer's question:** reversed. It asks the question again; only "no", or an order that
   answers or overrides it, declines (replaces T25's rule of 2026-12-12; interview item 10). Owner:
   at-your-peril-75, before A8b.
10. **Everything else (G):** the defaults as built, interview items 2 to 31, are now the user's decisions.
11. **The god view's missing coast:** a stale page in the user's browser. Guarded since: the page says "page out of
    date: reload", and `npm start --viz` says when a page is older than its source (ce, on main).

#### T96. The user's UAT of the first command from the captain's view (2026-12-17, evening)

The user played the first command from the deck and the chart (journal
`journal/2026-12-18T02-45-04-first-command.jsonl`, seed 27205, real damage, escorts together), and set a design
principle (decisions.md, 2026-12-17): the captain's view gives the information a captain would have, not a
simulation of what his eye sees. Each finding went to a session or agent the same hour:
1. **The deck page** (a background agent, worktree agent-aa31affe7b8a3918f). Landed: markers at the screen's edge
   for vessels out of the picture; the wind dial (ship-relative, a wedge for the view, knots and force; by the rose
   below "as last seen on deck"); the ribbon kept with the glass up, with her head and the course steered marked; the
   words panel resizable and folded (Alt+O); the flogging-canvas sound off (`?sounds=all`). Being built: gun crews
   stay at their guns when the captain looks round; "quit" from the page; going below quick outside quarters with a
   key to toggle (the user's idea for the night levels: "play from the chart"); the glass study (held 2 s: course,
   speed and sails; 5 s: her damage as seen; 30 s or until she changes); calm motion at compressed time; the glass's
   aim mark.
2. **The chart** (at-your-peril-21): the sheet vanished on "erase all" (fixed: the sheet is paper and never
   shrinks); her own track in its own colour and weight; the eraser not working; then the period bottom notations
   (T95.7).
3. **Asks** (21): "what's our speed" from the log; "what is the range of our guns" by kind and shot, from the game's
   ballistics, with one shared definition of close, effective and extreme range.
4. **Gunnery orders** (at-your-peril-48, before the paid run): free fire ("fire as they bear on any enemy") and range
   limits ("only within effective range"); the first lieutenant noticing she is beyond effective range and saying
   how close to go; "when will the guns be ready" as a span of times; all crews to one side; work parties recalled to
   the guns ("send men back to the guns" was read as the pumps); "will the guns bear on her", and if not, the course
   to bring them to bear. After the run: each gun's reload varied (the fire came in clusters); the French captains
   imperfect (the Vigilante held her range too perfectly), starting with an analysis of the user's fight; then the
   difficulty tuning (T95.5).
5. **Gunnery, the shot and the aim** (at-your-peril-4b): the aim follows the shot (chain aloft, grape at the decks),
   a decks aim, "what are we aiming at", warnings on poor matches. The user's answers: chain and bar strike a hull as
   half-weight balls (historical); grape keeps its cut aloft but now hurts the men in the tops ("grape is probably
   very dangerous for topmen, which are prime seamen"); round shot at the rigging is "the French way".
6. **The officers' words** (4b, built): "what do you make of her" gives her rig, ports, look and guns as she
   closes; the struck prize's offer declined is answered sensibly ("She'll keep: I'll have an eye on her"), says
   "or will she keep till the Vigilante's dealt with?" mid-fight, and gives ranges by eye.
7. **Closing a vessel with no way** (a background agent, worktree agent-a7c8eaaf13f2c1508): the master steered
   away from the Vigilante lying in irons (her frame flipped as her sternway passed half a knot). Fixed in
   `src/crew/station.ts`; the journal replay now takes the game's damage and escorts modes; "close with her to 1.5
   cables running parallel" reads as keep-station abeam at that distance.
8. **The raid** (4b): the signal posts on in the raid levels as they are (the user: realism first); by day a raid
   under English colours is seen from the cape.
9. **Overnight** (the user, 20:45): keep improving the first command from the captain's view; make mission 2's
   landing playable from the captain's view, mostly at the chart (ce with 21), ahead of joining mission 2 into the
   career. Landings tonight run one at a time under `flock /tmp/ayp-suite.lock coord land`, since two suites no
   longer fit in the machine's memory.

## Underway (handed out 2026-12-16): the full game, and mission 2's first phases

The user's interview of 2026-12-16 settled the whole game's direction (`the-full-game.md`, "Decided") and
mission 2, a particular service (`a-particular-service.md`, "Decided"): agents landed in the bay of
Saint-Brieuc in late 1796, built next, in phases that each end playable. The user: "take it on next, in
phases". These tickets are phase 0 (the career frame) and the start of phase 1 (the coast and anchoring).
Research behind them: `docs/references/particular-service.md` and `career-and-interest.md`.

For every ticket: a plan first where it says so, its open questions sent to the main session
(`define-captain-chart-design`) for the user's interview rather than written to a questions file, then
built test-first in its own worktree, `coord land` after each green step, and a note to the main session
when it lands.

### T73. The career frame: missions in order, the skip, standing, and scenes between missions (engine-speed) (the user, 2026-12-16)

Phase 0 of mission 2 (`a-particular-service.md`, "Is it too big"), and step 2 of the roadmap by missions
(`the-full-game.md`, "The roadmap, reorganised by missions"). Write `docs/design/the-career-frame.md` in
the milestone plan format (what it builds, the models, a work breakdown, a demo script as its acceptance
test), then build it. Any choice the user has not made goes in a "Decided here" section, for the user to
overrule, as T71's did; send the main session any question that would change the build.

1. **The missions in order.** A mission graph: which mission follows which outcome. The first command's
   outcomes (gazetted, escorts driven off, the prize-hunter's stain, skipped, dismissed, the sloop lost)
   route to mission 2 with different letters and briefing (`a-particular-service.md`, "Where it follows
   from"), or end the career (dismissal). Mission 2 is a placeholder until it is built. Branches fold back:
   state diverges, the missions mostly do not (`the-full-game.md`, section 7).
2. **The skip** (decided 7): any mission may be skipped after one honest attempt, counted as par: the par
   letter, no accolades, nothing better. Define "one honest attempt" (the level started and played to its
   end, or for some time) and say what you chose.
3. **Standing in the career save** (decided 2 and 5; `the-full-game.md`, sections 3, 4 and 6): his name with
   each person who matters (the admiral, patrons, enemies, his officers), money and assets, social status,
   seamanship stature, and a ledger of obligations and grudges with their causes. Hidden values: the god
   view, or an inspect command for UAT, shows them; the player never sees a number. `CAREER_VERSION` goes
   up with a migration test. **The background** chosen at the start (a parson's son, a peer's younger son,
   a merchant's son), setting his first social status, patrons and enemies.
4. **The career page as his papers** (decided 5): letters, accounts, the people he knows with a line each on
   how they stand, never a number.
5. **Scenes between missions, coded** (`the-full-game.md`, section 8; `ships-company.md`, section 7): a scene
   is a situation, the people in it, the captain's choices, and consequences written to the career and the
   ledger. Played in the REPL like the intro pages, offline. The first content: the interlude after the
   first command, the admiral's summons to the flagship, in its variants by outcome, ending with the
   Admiralty's orders to proceed to Jersey; and the dockyard choice at Plymouth (a second boat, or a launch).
   The Jersey briefing with d'Auvergne belongs to mission 2 and comes later.
6. Help and the player guide for the skip, the background and the career page.

**Built 2026-12-16** (career-frame worktree; `the-career-frame.md`, CF1 to CF7; handoff log "T73"). The career
save is version 2, with the background, hidden standing, the people ashore and the ledger. The first command's
outcomes route through the mission graph. The skip comes after one honest attempt. "Your career" in the menu
runs the career flow: the birth, the pages, the scenes (the letters, the dockyard, the flagship) and mission 2's
placeholder. `papers` shows the career page; `npx tsx src/cli/career.ts show` shows the numbers. The choices the
user has not made are in the plan's "Decided here".

**Answered, the user, 2026-12-16:** "Decided here" items 1 to 9 accepted as built, except the dockyard's beef, which
becomes a trade-off (T76).

### T74. The coast: data, the sea floor, the tide's height, and a plan for phase 1 (at-your-peril-21) (the user, 2026-12-16)

Phase 1 of mission 2, the coast (`a-particular-service.md`, "What the game needs", 1 to 4). First a research
note and a plan, then the build after the user's interview on the plan's questions.

The user decided: **the true coast and depths from modern public data, simplified and cleaned of modern
works (harbour walls, breakwaters, dredged channels), and the captain's chart drawn from it with
deliberate period errors**, so the master's local knowledge and the lead matter (decided 2). The place is
the bay of Saint-Brieuc (decided 5): Erquy, Fort-la-Latte, the Pointe du Roselier, Bréhat, Saint-Cast,
Saint-Quay.

1. **A research note,** `docs/references/the-coast.md`: the public sources for the bay's coastline and
   bathymetry (for example EMODnet, GEBCO, SHOM, OpenStreetMap's coastline), their resolution, and above all
   their licences: whether the derived data may be committed to this repository and with what attribution.
   The tide in the bay: its range at springs and neaps (over 10 m in the bay, 12 to 13 at Saint-Malo, the
   research note says), its streams, and the simplest model good enough for the game (harmonic constituents
   for a few ports, or a semi-diurnal curve with a spring-neap cycle by the moon). The kind of bottom (rock,
   sand, mud) where the data has it. How the period sounded (the lead line and its arming, the leadsman's
   calls), and how a ship grounded and got off (`particular-service.md`, section 5, has a start).
2. **A plan,** `docs/design/the-coast.md`, in the milestone format: land as outlines, depth as a grid,
   rocks and shoals, the tide's height over time and where the water is at any hour, grounding (touching,
   running on, stuck, wrecked, getting off on the rising tide or by kedging), the lead and the leadsman's
   calls, the master's pilotage (his knowledge of a coast as a skill, his warnings of shoal water), the
   chart's errors, the god view's layer, and a demo: a pilotage trial taking the sloop into a bay among
   rocks on a falling tide. Keep the processed data small in the repository (a few megabytes at most), with
   the raw downloads gitignored and a script that rebuilds them. Coordinate with T75 (anchoring), which
   needs the bottom's kind for holding ground.
3. Send the plan's questions to the main session for the user's interview. Build after the answers.

**Written (sail-words, 2026-12-16).** The research note `docs/references/the-coast.md` and the plan
`docs/design/the-coast.md`, its work breakdown CS0 to CS12, landed as docs only. Nothing is built.
- **What the research found:**
  - **Licences:** every source the plan uses is under the Licence Ouverte 2.0 (SHOM, IGN, SHOM-IGN) or
    CC BY 4.0 (EMODnet). So a derived grid of the bay may be committed with an attribution file.
  - **OpenStreetMap's coastline** is avoided: committed as a data file, it would fall under its
    share-alike licence.
  - **The tide:** SHOM's own tide predictions and tidal-stream atlases are not open. The plan fits the
    tide's constituents itself from SHOM's open tide-gauge observations at Saint-Malo, and writes the
    streams by hand from published figures.
- **Agreed with T75** (at-your-peril-75, by message): `depthAt`, `chartedDepth`, `tideHeight`,
  `bottomAt` (six kinds: mud, sand, shell, gravel, rock, unknown), `streamAt` and `ShipState.aground`.
  T75 turns the ship's single pull into a list; T74's `heaveOff` sums it against the ground's friction.
- **The plan's ten questions for the user** are at its end, each with a recommended answer. Sent to the
  main session for the interview.

**Answered, the user, 2026-12-16 (the plan's ten questions; build now, CS0 onward):**
1. The pilotage trial at **Erquy**, the 1796 raid's harbour, reused in phase 3.
2. The chart's errors are **the same every game,** chosen by hand.
3. **The master knows only the chart;** a Jersey pilot may be shipped in mission 2, and the trial can be played
   with and without him. Mr Penhallow's character line in `src/exercise/career.ts` ("knows the Breton shore as
   well as his own parish") changes to fit: he knows the chart and the coasting trade, not this bay's rocks.
4. **The tide on real 1796 dates,** fitted from the Saint-Malo gauge.
5. **The sea floor as written:** touching sand costs nothing, held fast on a falling tide costs hours, wrecked
   only on rock in a sea. A grounding costs time; only a bilged hull fails the trial.
6. **The land in the captain's 3D view, simply:** a coarse mesh from the heights, the shore at the tide's
   height, a few landmarks.
7. **The master puts a leadsman in the chains himself** in shoal water, and says so; the captain may order it
   any time.
8. **A few leading marks,** each with its source or marked as inferred.
9. **The whole depth grid now;** modern works removed by hand around Erquy first, the rest of the bay before
   phase 4.
10. **The user will fetch the files that need an account,** and needs instructions: where to go, what to look
    for, what to click, the file names, and where to put them. Write them as a short guide
    (`data/coast/README.md` or the rebuild script's help), and send them to the main session to pass on.

### T75. Anchoring and kedging: research and a plan (playtest, at-your-peril-75) (the user, 2026-12-16)

Decided in mission 2 (decided 9): lying off the cove at night, kedging off a shoal with an anchor carried
out by a boat, slipping the cable in a hurry. Built with the coast in phase 1. The roadmap's notes on
anchors ("Options for later", "Anchors, anchoring and sea anchors") list what is wanted and say it needs a
research note first.

1. **A research note,** `docs/references/anchors.md`, from the period's seamanship books (the local copies
   under `docs/references/sources/`: Steel 1794, Falconer 1780, Luce 1868, Brady 1848 and others): the
   ground tackle of a brig-sloop of about 1796 (the bowers, the stream and the kedge, their weights, the
   hemp cables and their lengths); each evolution with its time and its hands (coming to an anchor, veering
   cable, mooring, weighing at the capstan or windlass, slipping and buoying the cable, kedging and warping,
   a spring on the cable to turn her broadside); the risks (dragging, holding ground by the bottom's kind, a
   cable parting, a foul anchor, a lee shore).
2. **A plan,** `docs/design/anchoring.md`, in the milestone format: the anchor and cable as a model (the
   towing hawser's spring, `src/orders/tow.ts`, may serve), holding by the bottom's kind (from T74's sea
   floor; coordinate with at-your-peril-21), the orders (each through the parser: intent, lexicon, fixtures,
   Jev's verb and the model's kind, queued for the re-record), the officers' part (the master's advice on
   where to anchor, the first lieutenant's on the time to weigh), the god view, and a demo.
3. Send the plan's questions to the main session for the user's interview. Build after the answers and
   after T74's sea floor exists.

**Planned (2026-12-16, the anchoring worktree).** The research note `docs/references/anchors.md` and the
plan `docs/design/anchoring.md` are written; nothing is built. The plan's six questions went to the main
session for the interview. Agreed with at-your-peril-21 (T74): anchoring reads T74's `depthAt`,
`chartedDepth`, `tideHeight`, `bottomAt` (mud, sand, shell, gravel, rock, unknown), `streamAt` and
`ShipState.aground`. T75 makes `ShipState.pulled` a list of pulls, and T74's grounding reads their sum
in one function of its own. Grounding damage and lightening are T74's; holding, dragging, the cable and
the swing are T75's.

**Answered, the user, 2026-12-16 (the plan's six questions; build after T74's sea floor):**
1. **The captain brings her to an anchor.** The user: "It's nice to say 'come to anchor there' but we don't have a
   good mechanism for communicating 'there' to the master right now ... in the meantime, the captain can
   decide." So the captain chooses the spot: "let go the anchor", "anchor here" or "anchor in nine fathoms" (by
   the lead) are his, and the master does the work at that spot. "Come to an anchor there", a place pointed
   at, waits for the chart: an anchorage pencilled on the chart below becoming the order (backlogged in
   `captains-chart.md`, "From the chart to an order", and the roadmap). Drop the master's choice of berth from
   the plan; he may still advise on the ground and the depth.
2. **Real times,** passed with time compression: about half an hour to weigh, hours to kedge off.
3. **Seeded dice, but effectively zero on sand with a long scope.** The risks rise on poor ground, rock, a
   short scope and weather.
4. **A lost anchor is charged only if judged lost by negligence, if that was the period's custom.** Find the
   custom (the boatswain's accounts, a survey of lost stores, an officer's pay checked for them) and say what it
   was. The user: "presumably the person in port ... making the judgment would be aware of a captain's allies
   and enemies when they make the decision." So the judgement reads the career's standing (T73's ledger and
   the people ashore): a friend at the dockyard passes it, an enemy's friend charges it. Noted in the career
   either way, for the letters.
5. **The launch may carry a bower,** in smooth water only.
6. **The player has the cables bent;** the master asks when land is near.
The plan's six "Decided here" defaults stand unless the user says otherwise.

**The custom found (2026-12-16, the anchoring worktree).** The *Regulations and Instructions* of 1731, in
force until 1806 (now in `docs/references/sources/`): the boatswain holds the anchors and cables, and his
wages wait until his accounts, vouched by the captain and master, are passed by the Navy Board; an anchor
slipped or cut of necessity is written off as expended. Stores lost by a man's carelessness are charged to
his wages by the captain; damage by the captain's own neglect is made good from his pay, "as the ... Lords
Commissioners of the Admiralty shall judge proper". So the charge for neglect was the period's custom, and
the judges were the Navy Board and the Admiralty. `anchors.md`, section 3, "A lost anchor: the accounts, and
who paid"; the plan's M9 and step A13 build it.

### T76. The contractor's beef: a trade-off either way (engine-speed) (the user, 2026-12-16)

The user accepted T73's "Decided here" items 1 to 9, except the dockyard's beef, which is to be a real trade-off
with both answers playable. The user: "The bad beef increases dispute on shore but gains credit with sloop's
sailors. So a trade-off: make it a little harder to refit on shore, at least at this port but gain loyalty and
morale on board; vs the opposite. The obvious choice is to prefer the men, but either choice should be playable."

- **Condemn it:** the contractor's grudge, and the dockyard at Plymouth a little harder for him (a refit or a
  request there slower or refused more often while the grudge stands); the people's regard and the company's
  spirits rise.
- **Let it pass:** the dockyard's goodwill (Plymouth easier for him), and the people's regard falls a little,
  for they eat it.
- Both written to the career and the ledger with their causes; the papers say each in words.

**Built 2026-12-16** (career-frame): the save's version 3 with the company's spirits and the yards' favour,
`src/exercise/yards.ts`, the papers' "THE DOCKYARDS", the flagship scene opening with the yard slow or quick.
The plan's "The beef, a trade-off (T76)" has the figures and three small choices for the user.

## Underway (handed out 2026-12-14): the UAT of the first command, second round

The user's findings from playing the first command after the re-record of 2026-12-13, one ticket each.

**The user, 2026-12-15:** every default the sessions took in T58 to T63 is accepted as built. The paid
re-record of the queued lines (T58, T61, T62) is approved, to run now. T51, T56 and T57 are handed out now,
while the UAT goes on.

### T58. "Tow the cutter behind us" hoists her out and tows her astern, without asking (rerecord) (the user's UAT, 2026-12-14)

What the user typed, and what came back:

1. "tow the cutter and jolly boat behind us": the officer of the watch asked "Beg pardon, sir: take her in
   tow, or hoist out the boat?"
2. "tow the cutter behind us": the same question.
3. "put the cutter in the water and tow it behind us": understood, the cutter hoisted out and veered astern.

To tow one of our own boats can mean only one thing: hoist her out (if she is in the ship) and veer her
astern. "Take her in tow" is for another vessel. So when the order names our own boat, read it as
the boat towed astern and do not ask. The question came from `decide.ts` (Jev's top two, `tow` and
`hoist_out_boat`, too close); mend it in the lexicon so the line never reaches Jev, and in `decide.ts` and
the model's reading so that the same pair resolves to the boat towed astern whenever the boat is ours.
Words to read: tow, take in tow, veer astern, "behind us", "astern", with or without "hoist out" or
"put in the water".

Two boats in one order ("the cutter and jolly boat", "both boats") hoist out and tow both, each on her own
painter, one after the other, the first lieutenant's reply naming both. If a boat is already in the water
astern or away, he says so for that boat and does the other.

Add the user's three lines and the two-boat lines to the fixture in every tier. No new Jev verb or model
kind is expected; if one turns out to be needed, queue it in `docs/review/rerecord-queue.md` and say so.
Test red first with the user's lines as typed.

**As built (2026-12-14, tow-boats).** The user's three lines are read by the lexicon and never reach Jev. Jev
torn between `tow` and `hoist_out_boat` with our boat named reads the boat towed astern; a vessel that is not
ours is still asked about. The model's hoist-out of a boat and then her tow is one order. An order naming two
of our boats is split into one for each, for any order to a boat ("send the cutter and the jolly boat away" too).
The second boat waits her turn: "The jolly boat after her, aye aye, sir: she'll be veered astern of the cutter in
seven minutes." `status` adds "; the jolly boat after her, to tow astern". She is towed astern of the cutter,
a painter and a boat's length further aft. A boat in tow already: "The cutter is in tow astern already, sir.",
and the other is hoisted out. No new Jev verb or model kind; the fixture group `boat-tow-both` has one model
line waiting for the next paid run, and no Jev line, since Jev reads one order to a clause.

Questions, each with the default taken:
1. "Both boats" is not read: on the sloop three boats are carried (two in use), on the Apollo six, so "both" is
   not always two. Default: left to Jev and the model; the lexicon reads boats named.
2. One boat waits at most. A third named while one waits is answered "The hands are at the tackles, sir, and
   the jolly boat waits her turn after." Default: so; three in one order is rare in a sloop.
3. The second boat towed lies astern of the first, on her own painter made fast to the first's stern, a painter
   (15 m) and a boat's length further aft. Default: in a string; the other way is the two on painters from
   either quarter.
4. Belaying the boat work, or securing, does not clear the waiting boat yet. Default: left; she is hoisted out
   when the hands are free unless the captain says otherwise in another order.

### T59. The god view's labels of ships out of sight are cut short again (sail-words) (the user's UAT, 2026-12-14)

The user: the long labels of ships that cannot be seen in the god view are back. A ship's label is three
lines: her name, her colours, and what she takes us for ("takes us for a friend (...); ..."). For a ship
not in view, cut each line to at most 17 characters and an ellipsis, as the user wrote it: "takes us for a fr…".
Cutting mid-word is fine, as in that example.

T32 built this (`shortLines`, `offView` and `SHORT` in `tools/viz/src/words.ts`, used by `drawBlocks` in
`render.ts`; the handoff log's T32 entry), and the user's page was built today, so find why it no longer
takes effect. One guess: `offView` tests her centre against the whole canvas, so a ship under a panel, or
one just inside the edge whose label is pushed back in by the layout, counts as in view and keeps her long
lines. Reproduce it first in the browser against a real first-command game (`./scripts/test.sh viz`, or
play.ts's pictures), with a ship out of sight, and say which case it was. Then make "out of sight" mean what
the user sees: not drawn inside the part of the view the panels leave clear. Set the cut to 17 characters
plus the ellipsis. Keep the test in `test/viz`, red first.

**Landed 2026-12-14 (sail-words, worktree viz-labels).** It was the panel case. Against a real
first-command game in Chromium (seed 1), ships off the canvas were cut as T32 built, but the Jeune Adèle
placed under the HUD, and again under the legend, kept her whole third line, which ran out from under the
panel. `offView` now counts a place under the HUD or the legend as out of sight (`Camera.covered`, read
from the panels' rectangles each frame), and `shortLines` cuts at 17 characters, mid-word, then "…". Red
first in `test/viz/words.test.ts`; the probe's pictures after the mend show "takes us for a fr…" under
both panels. Questions, with the default taken:
1. The short block of a ship under a panel is still laid out beside her, so it can sit partly under the
   panel itself. Default: left; the layout could be taught to keep clear of the panels if wanted.
2. `./scripts/test.sh viz` (the browser test) could not run here: the shared `node_modules` has no
   Playwright. The reproduction used the copy in another worktree, read only. No browser test was added
   for the panels. Default: the unit tests and the pictures.

### T60. "Send a boarding party in the cutter to take possession of Marie-Jeanne" names her (sail-words) (the user's UAT, 2026-12-14)

The user's lines, in the first command with more than one vessel struck to us. Each of the first four got
the first lieutenant's "Which of them, sir? Name her, and Mr Lisle will take the cutter to her.", though
each names her:

- "send a boarding party in the cutter to take possession of Marie-jeanne"
- "send a boarding party in the cutter to take possession of the ship Marie-jeanne"
- "send the cutter to take possession of the ship Marie-jeanne"
- "send the cutter to take the ship Marie-jeanne"
- "send the cutter to the marie-jeanne" (read right: he answered that we must show our own colours first.
  That answer is correct and stays.)

So the order was read as possession by the cutter each time, and the vessel's name was lost. The
"Which of them" comes from `possessAnswer` in `src/cli/deck.ts` when the intent has no `vessel` and more
than one vessel has struck. The lexicon's frame is `readPossess` in `src/command/deck-lexicon.ts`; its
`readTarget` on the rest of the line is the first suspect ("marie-jeanne" without "the", and "the ship
marie-jeanne"). The first two lines don't match the frame at all, so find which tier read them and why its
answer carried no vessel (Jev's `take_possession`, the model's "take-possession" mark).

What to build:
1. Every line above reads as the cutter sent to take possession of the Marie-Jeanne, in the lexicon:
   her name with or without "the", after "the ship", "the brig" or her other kinds, in any case.
   "A boarding party", "a party" and "a prize crew" sent "in the cutter" or "in a boat" to a struck vessel
   mean the same order. "Take the ship X", said to a boat, already means possession; keep it.
2. Any tier that reads a possession order with a vessel named keeps her name. If Jev or the model drop it,
   recover it from the line, as decide.ts does for other orders, rather than asking.
3. When he must still ask, he names the choice: "Which of them, sir: the Marie-Jeanne or the Deux
   Frères?" And when the captain named a vessel he does not know, he says so ("I don't know a vessel
   called the X, sir") and names the struck ones, instead of "Name her".

Tests red first: each of the user's lines in the lexicon's tests and in the commands fixture, and a REPL
test in the first command with two vessels struck. New fixture lines for Jev or the model go in
`docs/review/rerecord-queue.md`, not a paid run. Update `help` and `docs/player/` if the phrasing they show
changes.

*Landed* (2026-12-14, possess-name). The cause: Jev read all four lines, sure of `take_possession` (the user's
journal of 2026-12-15T00-46-24). With our cutter in the water she is a mark in the parse context, so the line named
two marks, the cutter and the Marie-Jeanne, and `findMark` gave neither; the watch's names, the fallback, were
compared as "marie-jeanne" with the hyphen and "deux frères" with the accent against a line normalised to
"marie jeanne" and "deux freres", and never matched. So the order went through with no vessel.

What was built:
1. The lexicon (`readPossess`, `readTarget` in `src/command/deck-lexicon.ts`): a boarding party, a party, a
   prize crew, hands or men sent "in" a boat is the boat sent; a vessel's name is found after her kind ("the
   ship", "the brig", "the French lugger", "the prize" and the other kinds). All twelve phrasings in the test
   read in the lexicon, in any case, with or without "the".
2. Jev's reading (`possessedVessel`, `findVesselBesideBoats`): our own boats named beside her are not counted
   as marks, and the watch's names are normalised before they are looked for. The model's: a mark given by her
   name rather than her id is her id, and one left out is read from the line (`possessionNamed` in
   `interpret.ts`).
3. The first lieutenant (`possessAnswer`, `src/cli/deck.ts`): "Which of them, sir: the Sainte-Anne or the Deux
   Frères?"; a vessel named that none answers to: "I don't know a vessel called the Belle Poule, sir. The
   Marie-Jeanne and the Deux Frères have struck to us." The boat intent carries her name as said (`named`).

Tests: `test/command/possess-name.test.ts` (the lexicon, Jev with the cutter in the water, the model) and
`test/cli/possess-name.test.ts` (the REPL, two struck), both red first; four lines in the fixture's
`possess-hoy`. No new Jev or model line, so nothing was queued for the re-record. Golden 15/15 unchanged.

Questions, each with the default taken:
1. The fixture's one context has only the hoy, and adding a named vessel to it would re-key every model
   recording (a paid re-record). Default: the fixture's new lines name the hoy; the lines naming the
   Marie-Jeanne "after her kind" are in the new lexicon and REPL tests instead.
2. A vessel unknown is named back only when possession is said in so many words ("take possession of the
   X", "a prize crew aboard the X"). "Send the cutter to take the X" or "to the X" with X unknown is still left
   to Jev and the model, so that "send the cutter to take soundings" is never "I don't know a vessel called
   the Soundings". Default: so.
3. A slip in her name is put right first ("Marie-Jeane" is the Marie-Jeanne), and only a name that is no slip
   of a known one is answered as unknown. A slip in a word shorter than five letters, which the slips of the pen
   leave alone, is matched by the first lieutenant against the vessels he knows by name, word by word: the
   user's own T39 line "take possession of the duex freres" is the Deux Frères (the suite's first run found
   it, in the T39 and T47 journal tests). Default: so.
4. He names the struck vessels in the convoy's order, not by distance. Default: so; a nearest-first order can
   come with the next convoy ticket if wanted.

### T61. Repairs in hand are told: the damage report, a question about the work, and status (playtest) (the user's UAT, 2026-12-14)

The user's UAT journal `journal/2026-12-15T00-46-24-first-command.jsonl` (main checkout, seed 27491, real
damage). The user could not tell whether the mainmast was being fished or how far the work had got, and
thought the foremast had been fished first by mistake. It had not: the game did what it was told, and
said too little about it.

- 67:17 the first lieutenant offered twelve hands to fish the foremast; the captain said "yes" at 67:21,
  in the middle of the master's warnings of a rake. 72:20, the same offer for the mainmast, was never
  answered. 85:48 "fish the mainmast": "Twelve men ... Forty minutes."
- 104:56 "what's the damage report" and 114:59 "damage report": the carpenter said "The foremast is
  wounded: she wants fishing. The mainmast is wounded, three shots in it: she wants fishing", both times,
  though both were being fished, and the second time after the foremast was fished (107:21).
- 105:27 "is a crew fishing the mainmast now?": Jev 0.44 repair, escalated; the model read it as a
  question about the damage and the whole damage report came back, which did not answer it.
- 115:35 "fish the mainmast": "They're at it already, sir.", with no time left given. The mainmast was
  fished at 125:48.

What to build:
1. The damage report tells each matter as it stands: a mast being fished says who is at it and about how
   long until it's done ("The carpenter's crew is fishing the mainmast, sir: about twenty minutes more"), and a
   fished mast says she's fished and what she'll bear, not that she wants fishing. The same for every other
   repair a party works at: the rigging knotted, shot holes plugged, the pumps, spare sails bent.
2. A question about the work in hand, answered by the first lieutenant: every party at work, its men,
   where they came from, and the time left. "Is a crew fishing the mainmast?", "how is the fishing going?",
   "what work is in hand?", "what are the hands doing?", "how long until the mainmast is fished?". A
   question about one job answers that job first. This is a new `ask` subject, so it needs a lexicon
   frame, fixture lines in every tier, a Jev verb and a model kind (command-system.md, "Every order
   goes through the parser"); queue the Jev verb and the model kind in `docs/review/rerecord-queue.md`, no paid run.
3. "Fish the mainmast" while they are at it: "They're at it already, sir: about ten minutes more."
4. `status` lists the parties at work with their time left, as it lists the boat waiting her turn.

Tests red first, a REPL test in the first command with real damage, and the help and `docs/player/`
pages for the new question.

*Landed* (2026-12-14, repairs-told). The cause: the carpenter's mast line in `damageReport` read only what he had
found ("wounded: she wants fishing") and never the repairs, and "in hand" carried no time. Now one module,
`src/orders/work.ts`, reads every job in hand (the parties of `parties.ts` with their work, and the boatswain's
mates and the sailmaker at their own), and the report, the question, the order again and `status` all read it.
The REPL test `test/cli/work-in-hand.test.ts` plays the journal's case. Choices, each a default:
1. "What repairs are in hand?", "how go the repairs?" and the other repair-worded questions stay the damage
   report, which now tells each repair as it stands; the new question is worded about the work and the hands.
   Default: so; they can be moved to the new question if the user prefers.
2. A fished mast "will carry sail above her topsail again, though she's weaker than she was": fished, the master
   no longer holds back the topgallant and studding sails on it (judgement.ts, `spareWounded`), and it has back
   half the strength it lost. Default: so.
3. The first lieutenant counts the boatswain's mates at the rigging and the sailmaker at his bench as work in
   hand, with or without hands lent them; the carpenter's plugging of shot holes he leaves to the damage report.
   Default: so.
4. The time left is rounded up to whole minutes, "about ten minutes more"; an hour or more in quarter hours.
   Default: so.
The Jev verb `ask_work` and model kind `ask-work` are queued in `docs/review/rerecord-queue.md`, with the code to
add; no paid run was made.

### T62. A struck vessel with no boat of ours to send: hail her to send her boat (sail-words) (the user's UAT, 2026-12-14)

The same journal as T61 (`journal/2026-12-15T00-46-24-first-command.jsonl`, main checkout). The Vigilante
struck at 90:44. By 127:00 the cutter was in tow of the Deux Frères with Mr Lisle as her prize master, and
the jolly boat in tow of the Furet. The launch and the second cutter are on the booms and davits, but the
game cannot send them (they have no `vessel` in `src/ship/classes/albatross.ts`). The captain could not
learn what boat was aboard or take the Vigilante:

- 127:07 "put a boat in the water": "The cutter's in the water already, sir." She was, but in tow of a
  prize, two miles off.
- 127:14 "what boat is on board": the officer of the watch: "You'd best ask that of the officer who keeps
  that reckoning, sir."
- 127:25 "board the vigilante" (Jev): "She's not fast yet, sir."
- 127:33 "bring us alongside the vigilante for boarding": the master laid her aboard as he lays any
  vessel aboard. He hailed her to put the wind on her quarter under her close-reefed topsails and steer NE,
  so that she had way on for him to range up. The user saw her make sail and could not tell whether she
  was fighting on while struck. At 132:53 he was ahead of her, dropping back, and the game ended at 139.

The user's decisions (2026-12-14):
1. **Hail her for her boat.** The period's practice: a vessel that has struck is hailed to send her
   own boat across with her captain and her papers, and our prize crew goes back to her in it. It works
   whenever we are within hail of her. It is an order ("hail the Vigilante to send her boat", "order her
   to send her captain across", "have her send a boat"), read by every tier (a new intent: lexicon frame,
   fixture lines, Jev verb and model kind, queued in `docs/review/rerecord-queue.md`, no paid run).
2. **The first lieutenant notices and offers it.** When a vessel has struck and we have no boat to
   send, he asks in the period's words, for example: "We've no boat to send, sir. Shall we hail the
   Vigilante to send her boat across, with her captain and his papers?" He also offers it when the
   captain orders her laid aboard. The user suggested a remark that it makes the other ship do the work,
   for example: "Let her people do the pulling, sir."
3. **Laying a struck vessel aboard keeps the master's way, and he explains it.** He still hails her to keep
   way on so that he can range up, but he says so plainly when he gives the order: that she is to keep way
   on for us, and is not running or fighting. For example: "I've hailed her to keep way on under her topsails, sir,
   steering NE, so we can range up on her. She's struck, and doing as she's bid." The first lieutenant
   then offers the hail for her boat instead, as in 2.

Defaults (the user may change them):
- The boats: "put a boat in the water" with none aboard to send, and "what boat is on board", "where are our
  boats?", answered by the first lieutenant with where each one is: "The cutter is in tow of the Deux
  Frères with Mr Lisle, and the jolly boat in tow of the Furet. The launch and the second cutter are aboard,
  but not fitted for a prize crew." Then the offer in 2, if a vessel has struck and is not taken.
- "Board the Vigilante", said of a vessel that has struck, means take possession of her: the offer in 2
  if no boat can go, the boat sent if one can. Not "She's not fast yet".
- Her boat takes our prize crew from our own people (the first lieutenant names how many and who
  commands), and her captain comes aboard us as a prisoner, said once in the report of her taken.
- Who is within hail: the same range the recall's hail uses (`recalling-the-boat.md`); further off, he
  says we must close her first, and the master offers to.

**No enemy obeys us** (the user, 2026-12-14): a vessel that has not struck, or has been retaken, honours no
hail, signal or order of ours, and never arranges herself to be boarded as the hoy or a struck vessel does.
Already guarded and tested: "lay her aboard" of a vessel not struck is refused and she is not hailed
(`struckVessel` in `src/orders/board-prize.ts`; `test/orders/board-prize.test.ts`), and a signal to a
vessel that is not our prize is refused (`src/orders/prizes.ts`; `test/orders/prize-signals.test.ts`).
To add:
- The new hail for her boat is refused for a vessel that has not struck, or is retaken (`src/orders/retake.ts`),
  and she sends no boat.
- One test across them all, in the first command: with each escort and merchant free and fighting or running,
  give every order that names a vessel (lay aboard, the hail for her boat, signal-vessel, possession, tow)
  and prove each enemy's orders, sail, course and colours are what they would have been without it.
- The same for an escort struck and then retaken, if the game lets one be retaken.

Tests red first, a REPL test in the first command with every boat away and a vessel struck, and the help and
`docs/player/first-command.md`.

What was built (2026-12-14, her-boat):
1. **The hail.** A new deck intent, `{ kind: "hail-boat"; vessel? }`, carried out by `hailHerBoat` in the new
   `src/orders/her-boat.ts`. Within hail (`HAIL`, a cable, the recall's own range) of a vessel that has struck,
   she lowers her boat (three minutes), pulls across (1.2 m/s), her captain and our prize crew change over
   (two minutes), and the boat pulls back. Then she is ours, as if our cutter had put the crew aboard:
   "Sainte-Anne is ours, sir. Mr Lisle has gone across in her own boat with 5 men, and our colours fly over
   hers. Her master is aboard us with his papers, a prisoner. He has his orders: to keep two miles from the
   enemy." The first lieutenant answers the order (`hailBoatAnswer` in `src/cli/deck.ts`): "Aye aye, sir.
   Sainte-Anne ahoy! Send your boat across, with your master and his papers! A midshipman and five men will go
   back to her in it, sir." He asks which vessel when several have struck, and to hoist our colours first
   under French ones. The lexicon reads "hail the X to send her boat", "order her to send her captain across",
   "have her send a boat", "hail the X for her boat" (`readHailBoat` in `deck-lexicon.ts`). Jev's verb and the
   model's kind are queued (`docs/review/rerecord-queue.md`, beside T61's), and the intent is listed in
   `WAITING_FOR_RERECORD` until the run.
2. **The first lieutenant's offer.** A new finding, `her-boat-offered` (`herBoatChecks` in
   `src/orders/lieutenant.ts`): a vessel struck, under our colours, no boat able to go (`boatToSend`), and she
   not yet hailed. "We've no boat to send, sir, but her people can do the pulling. Shall we hail the Sainte-Anne
   to send her boat across, with her master and his papers?" Yes hails her. He makes the same offer after the
   master's answer to "lay her aboard", to a possession order, to "board the X", to "put a boat in the water",
   and after "where are our boats?".
3. **Laid aboard, explained.** The master says: "I've hailed her to keep way on under her fore lug and mizzen,
   sir, steering N by W, so we can range up on her. She's struck, and doing as she's bid." The way he lays her
   aboard is unchanged.

The defaults, as built:
- "Where are our boats?", "what boat is on board", "have we a boat to send?": a new ask subject, `boats`,
  answered by the first lieutenant boat by boat (`boatsAnswer`, deck.ts): "The cutter is in tow of the
  Marie-Jeanne with Mr Lisle, and the jolly boat in tow of the Deux Frères with the master's mate. The launch
  and the second cutter are aboard, but not fitted for a prize crew." Then the offer. Jev's `ask_boats` and the
  model's `ask-boats` are queued.
- "Put a boat in the water", with the cutter away and no boat to send: the same words and the offer, in place
  of "The cutter's in the water already, sir". "A boat" in a hoist-out order means the cutter.
- "Board the X" of a struck vessel is possession: the boat free to go is sent, or the offer is made. The
  boarders intent carries the vessel named (`target`), read by the lexicon, Jev's `boarders_away` and the
  model's `boarders-away`, so no new verb or kind is needed. Boarding a vessel not struck is as it was.
- A possession order that finds no boat able to go gives its reason as before, then the offer.
- Beyond hail: "She's beyond hail, sir: we must close her first." and the master: "We're N cables from her,
  sir. Shall I close her?" (a new finding, `close-to-hail`). Yes keeps station on her, close, to half a cable.
- The report of a merchant struck with every boat away no longer says "lay her aboard": it says "Every boat
  that could take a prize crew is away.", and the offer follows.
- **No enemy obeys us.** The hail is refused to a vessel not struck, including one retaken (retake.ts sets
  her back to lying to): "Marie-Jeanne has not struck, sir: she'll send no boat at our bidding."
  `test/cli/no-enemy-obeys.test.ts` gives seven orders naming a vessel (lay aboard, two hails, signal-vessel,
  possession, board, tow) about each free escort and merchant, each brought within half a cable of us under
  our colours, and proves her order, sail order, sails, heading, rudder, colours, state, her boat, prize and tow
  unchanged; and the same for the Marie-Jeanne retaken. It fails when the hail's guard is taken out.

Tests: `test/orders/her-boat.test.ts` (the hail, beyond hail, refused, the offer's words, no offer with a boat
free), `test/cli/her-boat.test.ts` (the REPL with both prize boats away: the boats question, "put a boat in
the water", yes and the vessel taken, the outright hail, possession and "board her", laid aboard, beyond hail),
`test/cli/no-enemy-obeys.test.ts`; all red first. Fixture groups `hail-boat-hoy`, `hail-boat`, `ask-boats`,
`board-hoy` and a line in `hoist-out-cutter`. Golden 15/15 unchanged against main's code.

Questions, each with the default taken:
1. Her boat is timed, not a boat on the sea: no vessel in the god view, no swamping, no hazard. It takes about
   eight minutes at half a cable (three to lower, the pull both ways at 1.2 m/s, two to change over). Default:
   timed; a boat drawn on the sea can come with the boats' next ticket if wanted.
2. The prize crew is five under the officer free to go (`shipPrizeOfficer`: Mr Lisle, else the master's mate,
   else a midshipman), the same as a crew sent in our cutter. Default: so.
3. Her captain is "master" for a merchant, "captain" for an escort. He is said to be aboard us a prisoner once,
   in the report of her taken; nothing yet keeps him in the game (no prisoners' count). Default: so.
4. The offer is made once for each vessel (an inquiry matter by her id), and again with each order that wants a
   boat. Default: so.
5. The master closes her to half a cable when he offers to close. Default: so.

### T63. A merchant running for the fog runs until she reaches it (engine-speed) (the user's UAT, 2026-12-14)

The same journal as T61 (`journal/2026-12-15T00-46-24-first-command.jsonl`, main checkout, seed 27491). The
user: the Jeune Adèle lay to rather than running, even after the Vigilante signalled "every man for
himself"; she should have run for the fog.

What the journal shows: she had the alarm at 62:09 ("a gun") and ran, under plain sail at 3 to 4½ knots,
steering about 078 for the fog. Between 88:00 and 91:00 she came to lie to under bare poles, still believing
us an enemy, and lay so, making half a knot, until the game ended at 142. At 90:44 the Vigilante struck, and at
90:50 she made "every man" to her convoy. The cause is most likely the rule in `src/orders/convoy.ts` (the
merchants' look, `case "running"` and the lines before the switch): a running merchant that has lost the sloop
for `LOST_S` stops fleeing and lies to, listening, and runs again only when she sights the sloop again. So
she lost sight of us at about the moment the escort struck, and lay to within reach, short of the fog. Confirm it
with `npx tsx src/cli/journal.ts replay` on this journal before changing anything.

What to build (the user's decision, 2026-12-14: she should have run for the fog):
1. A merchant running for the fog runs on until she reaches it (`MerchantEscaped`), whether she can see the
   sloop or not. Losing sight of the sloop no longer stops her short of it.
2. "Every man for himself" seen by a merchant that is lying to, gathering or in company and not struck sends
   her running for the fog too, with the officer of the watch's line when we see it ("... has made all
   sail and is running, sir").
3. Keep lying to, listening, only for a merchant already in the fog or with no fog in the scenario; say
   which in a comment with the source for it if one is to hand, or mark it as a stand-in.

Defaults (the user may change them): a merchant that lies to in the fog does not come out of it on her
own; the god view's line for her says "running for the fog" or "lying to in the fog" as the case is.

Tests red first (the merchants' tests under `test/orders`), then the first command's demo and strategy tests
(`test/cli/first-command*.test.ts`), which may move: say in the landing which times changed and why.

*Landed 2026-12-14 (merchant-fog).* The replay of the journal confirmed the cause: she lost the sloop at 83:00
and lay to at 88:00, 3.8 km short of the fog; and she never read the "every man" at 90:51, being more than two
miles from the brig. As built:
1. A running merchant that loses the sloop runs on until she reaches the fog. She lies to, listening, only when
   she is in a fog bank herself (`IN_FOG`: a ship made out no further than two cables from her, a stand-in with
   no source). Every convoy has a fog to run for, so the case of none does not arise. In the journal's game she
   now escapes at about 115:00.
2. "Every man for himself", read within two miles of the brig, sends a merchant lying to, gathering or in
   company running for the fog, with the officer of the watch's line when we can see her. No master disobeys
   it (no dice drawn). One lying to in the fog already stays there.
3. The god view says "running for the fog" or "lying to in the fog".
No first-command demo or strategy test moved, and the golden hashes are unchanged.

Questions, with the default taken:
1. "Every man" frees every master who reads it: none stays by the dice, as some do with the other signals.
2. A merchant lying to in the fog does not run when "every man" is made: she is in the fog already.
3. `IN_FOG` is two cables of visible distance.

### T64. The master beats to a gate or a mark by its lay lines (playtest) (found by T56, 2026-12-15; widened by the user's own run, 2026-12-15)

**Widened, the user, 2026-12-15.** The user sailed windward-leeward at seed 5 themselves
(`journal/2026-12-15T23-33-18-windward-leeward.jsonl`, the main checkout) and finished in 1:29:13 with no
touches. The master's own run at seed 5, given the same orders ("make all the sail she will bear", then "sail
the course"), took 1:41:49 plus 15 minutes for touching the left gate buoy. The wind shifted at the same
times in both runs. Leg by leg, from the start line:
- **Start to the windward gate (600 m upwind, 240 m wide):** the user 12:05 with one tack, the master 34:28
  with four tacks, a bear-away and the touch. All of the master's loss is here. The user stood out on
  starboard to about 560 m left of the centre line, tacked once there, and one larboard board carried them
  through the middle of the gate. The master tacked about 400 m left of centre (`LINE_LANE`, 250 m, in
  `src/crew/pilot.ts`'s `windward`). That board could not fetch the gate, so it carried him across below it
  and past the right buoy, over the gate's line outside it. Coming back, a header had him reaching along
  under the line to beyond the left buoy, and he touched it crossing.
- **The gate to No. 1:** the user 62 minutes, the master 52. The user held starboard for 12 minutes in the
  NNE header (minutes 29 to 41) and gained 58 m to windward. The master happened to be on the lifted tack.
  Neither of them played the shift on purpose.
- **No. 1 to the finish:** about 15 minutes each.

The user's decision: the master beats by lay lines, at a gate and at a windward mark alike, in every trial.
Not "gate only", and not "tacking on headers" (left for later).

What to build: working to windward of a target (a gate's middle, or a mark's rounding point with its
clearance), the master holds his board until the target can be fetched on the other tack, then tacks once.
The angle the other tack makes good must be the one she really makes good, leeway and the tack's loss
included, not the table's alone. The lane stays only as a guard on a long leg, so that a shift cannot leave
her far out on one side. It must not force extra tacks on a short leg: 600 m to a gate should take one or
two tacks, not four. He keeps the ends of a line and the mark clear by `lookAhead` as T56 does. Red first:
the master's run at seed 5 tacks more than twice before the gate, or touches a gate buoy. Then prove every
seed from 1 to 16 passes the gate with no touch and no warning from the officer of the watch. Run
`./scripts/test.sh ways` and the golden check before and after. Par will move on every trial that beats to
a mark: say which times moved and by how much in the landing. Session 75's earlier figures are in
`.claude/worktrees/gate-line/scratch-t64-figures/`. The journal is gitignored: read it in the main
checkout's `journal/`.

*Landed 2026-12-15 (session 75, gate-line).* Working up to a line that faces the wind, the master beats to its
middle; working up to a windward mark, to the point a clearance to windward of it. He holds his board until a
look ahead along a tack made now (`lookAhead`, the tack and a minute settling on the new board) shows the track
she then makes good fetching the target with 4° in hand. Seed 5: one tack, the gate at 21 minutes from the
order (the user's: 20 from the same moment), clear of both buoys by 38 m. Seeds 1 to 16: no touch and no
warning of a gate buoy; nearest passes 21 to 50 m; one tack at ten seeds, two or three at six. Seeds 17 to 32,
not used in choosing the figures below: the same. A mark is beaten to by lay lines only while it lies in the dead
angle; a mark she can lie, as the narrows' buoys, is reached as before (with 10° more, the narrows' par took 2 h
40 min). Par moved: windward and leeward, seeds 1 to 3, from 86.6, 101.4 and 118.9 minutes to 86.3, 85.5 and
91.3; the triangle from 95.8, 94.8 and 107.9 to 98.6, 94.5 and 97.5; bring-to from 34.7, 33.3 and 35.6 to 35.4,
33.8 and 35.6. The narrows, out and back with and without the tide, the boat, great guns and the hoy did not
move. Windward and leeward at seed 4 is still slow: 116 minutes.

Defaults chosen (for the user's review). **Answered, the user, 2026-12-15: all accepted.**
- 4° in hand on the last board, against a header. With 3° a header at seed 15 carried her within 14 m of the
  right buoy; with 5° she overstood far enough at seed 15 to cross the gate at 15° and was warned of it. A gate
  square to the wind is crossed at about 20° at best, so its middle clears each buoy by about 40 m.
- A wide line is fetched anywhere within half its length less 120 m of its middle (80 m each way on the 400 m
  start line); a narrow one at its middle.
- He does not tack where the look ahead carries her within 40 m of a line's end.
- Close short of a line, with neither board fetching it and the lay line on this board less than 100 m short
  of it (a shift on the last board), he bears away to 250 m below its middle and comes at it again: some
  minutes lost, rather than a tack beside an end.
- The lane (0.6 mile) only guards a long leg; the 250 m lane for a line stays only for lines that do not face the
  wind.
- Tacking on headers: not built, as the user asked.

Found, not mended: at the start the officer of the watch warns of the mark boat at seed 6 (43 m) and seed 18 (45
m), as on main at seeds 6 and 9: a backing wind puts her starboard approach close inside the boat, and she tacks
or crosses there. The candidate smart way for windward and leeward now beats par at seven of eight seeds
(`the-smart-way.md`).

The original finding, kept for reference: T56 (`src/crew/look-ahead.ts`, `judgeTurn` in `beatRound`) made the master judge a tack close aboard a
mark by where the turn carries her. It found the same fault where he crosses a line between two buoys
rather than rounding one (`navigateTo`, `aimFor`'s line leg in `src/crew/pilot.ts`). Sailing the
windward-leeward course from the start, the master touched the left gate buoy at seed 5. At seeds 6 and 7
the officer of the watch warned that the course would touch the gate buoy or the mark boat. The same
happens on main before T56.

What to build: the pilot judges his approach to a line, and any tack or wear on it, by where it carries
her, as T56 does at a mark. He keeps both ends clear by at least half the clearance, using `lookAhead`,
and crosses the line between them. Reproduce it first at seeds 5 to 7, red, then prove every seed from 1
to 8 clears both ends with no warning from the officer of the watch. Run `./scripts/test.sh ways` and the
golden check before and after, and say in the landing which par times moved.

### T65. A refit at sea takes the time the period's boatswains took (sail-words) (found by T57, 2026-12-15)

Found by T57 (the coded matches over seeds 1 to 40 after the captains were steadied, `npx tsx src/cli/match.ts`; the handoff log's T57 entry has the figures). The user, 2026-12-15: all three of these are good upgrades to the captains. Five of 40 fights now run past two hours, against two before. At seeds 16 and 18 the Apollo
hauled off to refit her cut rigging for 84 and 92 minutes. Check the refit's times against the period's
(`src/orders/rig-work.ts`, `src/orders/refit.ts`, `docs/references/` on rigging repairs; the boatswain's
times of T13): what work a refit takes on, how many hands, and how long knotting, splicing and reeving new
rigging took. Mend what is too slow, with its source, or say why 84 to 92 minutes is right. Run the matches
over seeds 1 to 40 before and after, and say in the landing what happened to the fights' length.

What was built (2026-12-15, refit-time):
- **What the 84 and 92 minutes were.** Neither was the boatswain's times themselves (`RIG_WORK`, the research's
  estimates, are left as they were):
  - at seed 18 the work was done 23 minutes in, but the order ended only once she was clear of the Circe and hove
    to. The Circe kept seven cables off her, so the Apollo ran on for another hour with nothing left to do;
  - at seed 16 the sail trimmers were away bending sails (19 of them in two parties), which put her `hands` at its
    floor of a tenth. The boatswain's work fixes each piece's finish time when it starts, so a stay begun then was
    timed at ten times the work, and kept that time after the men came back. She was pressed again at 84 minutes
    with 110 minutes of it still to go.
- **Mended** (`src/orders/refit.ts`, `rig-work.ts`, `rulings.ts`, `spares.ts`, `src/crew/bending.ts`):
  - hauled off to refit, the whole company turns to the work, the guns' crews with the topmen (*Audacious*, 1794,
    "Lay to all night splicing and knotting the rigging"; *Goliath* at the Nile, "All the seamen employed
    stoppering and repairing", `docs/references/spare-sails.md`). The knotting and the bends ordered for the refit
    go at a full company's pace, however many sail trimmers are away or out of action (`refitting`, `allHands`);
  - a brace, preventer or stay begun short-handed is done no later than the whole of it at the present pace, so it
    comes in when the men return. This applies in or out of a refit (`repair()` in `rulings.ts`);
  - the work left on the rig (`refitSeconds`, which decides whether to haul off, and which the first lieutenant
    quotes) is weighed at the refit's pace;
  - she is refitted when the work is done, wherever she is. If she is not yet clear, the master says "She's
    refitted, sir: the new sails bent and the rigging knotted. Still standing away from her." and the order ends.
- **Against the sources.** The period's breaks to refit took about half an hour for running rigging and an hour for
  knotted shrouds and new topsails, the standing away included (*Constitution*, *Endymion*, *Indefatigable* and
  *Amazon*). The Apollo's refits over seeds 1 to 40 now take 14 to 39 minutes; before, they took 12 to 107. The
  Circe's take 16 to 51 minutes, by her raw crew's bending pace (C1, approved).
- **The fights over seeds 1 to 40**, coded against coded, from when the start is crossed:
  - before: lost 3 (19, 30, 36), unfinished 2 (27, 39), finished fights median 54.5 minutes and mean 70, six over
    two hours (16, 18, 19, 27, 29, 39);
  - after: lost 4 (19, 21, 30, 36), unfinished none, median 60 and mean 73, five over two hours (16, 19, 27, 29,
    39). Seed 18 went from 166 minutes to 113, and 27 and 39 from unfinished to 148. Seed 21, a loss by men out of
    action at 57 minutes, had no refit; work pulled in when the men came back put that fight on another course.
  - The long fights left are the Circe's refits and the chasing (T66): at seed 16 she refits for 51 minutes, and the
    Apollo's own refit is 32.
- Golden: only the sham fight changed (from 09:15); the other 14 are unchanged.
- Tests, red first: `test/orders/refit.test.ts` (refitted short of clear; the refit weighed and done at a full
  company's pace with nine tenths of the trimmers out) and `test/orders/rig-work.test.ts` (a stay begun with the
  trimmers away knotted in its own time once they are back). `docs/player/first-command.md` updated.

Questions, each with the default taken. **Answered, the user, 2026-12-15: all five defaults accepted.**
1. Hauled off to refit, the guns' crews turn to the rig with the topmen, so the work is not slowed by trimmers lost.
   Default: so, while the refit order is in hand; at quarters the trimmers alone do it, as before.
2. Rigging work begun short-handed comes in when the men return, at all times, not only in a refit. It is why seed
   21 came out differently. Default: so.
3. With the work done before she is clear, she stands on away from the enemy and her captain (or ours) chooses
   again; she does not heave to. Default: so.
4. Bends already in hand when the refit begins keep the time they were given. Only those the refit orders go at
   the full company's pace. Default: so; cheap to change.
5. `test/cli/match-seeds-b.test.ts` bounds the Circe's changes of plan on a routine review over seeds 7, 8 and 10.
   With seed 8's fight changed it was 8 of 22 (0.36), over its 0.35. Over seeds 1 to 20 it is 46 of 201 (23%),
   against 43 of 220 (20%) after T57. Default: the bound raised to 0.4, as T57 raised it from 0.3.

### T66. A captain who cannot catch a refitting enemy presses home or gives it up (engine-speed) (found by T57, 2026-12-15)

Found by T57 (the coded matches over seeds 1 to 40 after the captains were steadied, `npx tsx src/cli/match.ts`; the handoff log's T57 entry has the figures). The user, 2026-12-15: all three of these are good upgrades to the captains. At seed 18 the Circe held "close" for 98 minutes at seven cables on a refitting Apollo she never
caught. A coded captain (the Circe, and the convoy's escorts) who has been closing for a long while
without gaining should decide: press home if he can (more sail, a better course to cut her off), or give it
up and refit himself, or haul his wind. Write the rule in the labelled rules' terms (`captain-by-the-labels.md`,
`RuleFacts`) and score it against the labels (`captain-corpus.ts score`; the floor in
`test/cli/captain-labels.test.ts`), then the matches over seeds 1 to 40.

**Built 2026-12-15 (captain-press):** a chase beyond his reach of a ship running from him is pressed home under
crowded sail after ten minutes gaining under a cable in ten, and given up ten minutes after that canvas is drawing if
still not gaining: he hauls his wind and lies to, refitting what he can, until she comes within his reach or half an
hour has passed (`pressesHome`, `givesUpChase`, `RuleFacts.chase`). Labels 328 of 364, unchanged. Seeds 1 to 40: lost
2 (from 3), unfinished 3 (from 2: seed 18 now ends in both ships refitting at once, which is T65's), median finished
fight 57.9 minutes (unchanged), mean 68.8 (from 73.2). The handoff log's T66 entry has the detail.

### T67. A captain who is winning closes the range (engine-speed) (found by T57, 2026-12-15)

Found by T57 (the coded matches over seeds 1 to 40 after the captains were steadied, `npx tsx src/cli/match.ts`; the handoff log's T57 entry has the figures). The user, 2026-12-15: all three of these are good upgrades to the captains. Some fights are now long broadside exchanges at the station's three cables. Before T57, the
turning brought a close mêlée that grape decided quickly (seed 38: 121 minutes now, against 34). A coded
captain who is winning the exchange (the enemy's fire slackening, her harm as his officers see it, his own
guns and men in hand) should close to grape range to finish her. One who is losing should not. Write it in
the labelled rules' terms, score it against the labels, and run the matches over seeds 1 to 40. Say in the
landing what happened to the losses, the unfinished fights and the fights' length. Do T66 first: the two
share the closing.

**Built 2026-12-15 (captain-finish):** a coded captain winning the exchange (she clearly the worse hurt over the fight,
the last ten minutes clearly his, or her fire fallen by half while she is hurt), his own people in hand, goes in to
grape range, a cable and a quarter, within the plan he has; losing the last ten minutes, he does not
(`winning`, `losing`, `RuleFacts.exchange`, `GRAPE_RANGE`). Labels 328 of 364, unchanged. Seeds 1 to 40 on main with
T65: lost 3 (from 4), unfinished none (as before), finished median 60.2 minutes (63.4), mean 61.2 (73.8), none past two
hours (four). The handoff log's T67 entry has the detail.

### T68. The wrong-hand question says when it is only a warning (playtest, after T64) (the user's run, 2026-12-15)

In the user's windward-leeward run at seed 5 (T64), at 1:00:26 and again at 1:03:02, the master asked: "As she
lies, sir, we shall leave No. 1 to starboard, and our orders are to leave it to larboard. Shall we take her
round it, leaving it to larboard, sir?" She was about 780 m from No. 1, still beating, and about to tack.
The user answered no both times and rounded it correctly. The check (`wrongHand` in
`src/orders/lieutenant.ts`, the words in `src/present/text.ts`) projects the heading she has now, not the
tack she will make.

The user's decision: he still asks early, but says what he means. While she is beating to a windward mark
and could still tack and fetch it on the right hand, his words say it is a warning about the board she is
on: something like "If she holds this board past the lay line, sir, we shall leave No. 1 to starboard..."
Once she has overstood the lay line for the right hand, or is close aboard, he asks as he does now. Use the
lay line T64 builds. A test at seed 5 replays the user's journal (`npx tsx src/cli/journal.ts replay`) and
holds the new words at 1:00:26. Update the help and the player guide if they quote the question.

*Landed 2026-12-15 (session 75, gate-line).* When the master's reckoning shows the next mark passed on the wrong
hand while she is beating (within half a point of close-hauled), more than three clearances from it and short of
T64's lay line (the other tack, by the table's made-good angle, would not yet fetch the point a clearance to
windward of it with 4° in hand), he says "If she holds this board past the lay line, sir, we shall leave No. 1 to
starboard, and our orders are to leave it to larboard. Shall we take her round it, leaving it to larboard, sir?"
(`shortOfIt` in `lieutenant.ts`, `shortOfLayLine` in `src/crew/pilot.ts`, the fact `board` in `text.ts`). Past the
lay line or close aboard the matter is a level worse, so he asks again, as she lies, even after a no. In the
user's journal (`test/fixtures/journals/t68-wrong-hand.jsonl`) he warns at 1:00:26 and 1:03:02 and asks as she
lies at 1:04, half a minute before the user tacked there; `test/cli/wrong-hand-warning.test.ts` holds both. The
proposal is unchanged: "Shall we take her round it" hands her to the master, who tacks at the lay line.

### T69. Windward-leeward's slow seed 4, and the start that passes close to the mark boat (sail-words) (found by T64, 2026-12-15)

Two loose ends T64 left, ticketed on the user's word (2026-12-15):
1. **Seed 4 is slow.** After T64, the master's par in windward-leeward is 86.3, 85.5 and 91.3 minutes at seeds 1
   to 3, and 116 at seed 4. Find where seed 4's time goes, leg by leg, against seeds 1 to 3 and against main
   before T64 (4d9501b). Is it the wind's shifts (luck, which stays), or something the master does that a
   good captain would not (a board held into a header, a wide rounding, a slow start)? Mend what is the
   master's, with a test; say in the landing what is luck.
2. **The start passes close to the mark boat.** Sailing the course from the start, the officer of the watch
   warns that her course will touch the mark boat at seeds 6 and 18 (before T64, 6 and 9). The master's
   approach to the start line should keep its ends clear as T64 keeps the gate's: find why it does not here,
   mend it, and prove seeds 1 to 32 start with no warning.

Run `./scripts/test.sh ways` and the golden check before and after, and say in the landing which par times
moved. Session 75 built T64 (`beatTarget`, `laid` and `lookAhead` in `src/crew/pilot.ts` and
`src/crew/look-ahead.ts`; tests `test/exercise/lay-lines*.test.ts`); read its entry above first.

**What was built (sail-words, 2026-12-15).** Two commits in `src/crew/pilot.ts`, with `start: true` on the course's
start leg (`routeFor`, `src/exercise/exercise.ts`).

1. **Seed 4, leg by leg.** On main before this ticket (a5a1271), par at seed 4 was 116.0 minutes. She crossed the start
   7.5 minutes after the begin and passed the gate at 14:51. From the gate she took 82.7 minutes to round No. 1, where
   seed 1 takes 45. The run home was ordinary. The lost time was all within about 700 m of No. 1: four tacks and a
   wear between minutes 71 and 95, each tack about four minutes into sternway under par's sail. Before T64
   (4d9501b), the same leg took 62 minutes.
   - **The master's fault, mended.** At 70.9 minutes a gust of 1.3° left the point a clearance to windward of No. 1
     exactly at the edge of the dead angle. T64's `markBeat` then stopped beating by the lay lines, and the plain
     navigator tacked her by the table's angle, short of the lay line. Now, once he is beating up to a mark
     (`RouteTask.beating`), he goes on judging by the lay lines until that point is `LAY_NEAR` (15°) clear of the
     dead angle. Test: `test/exercise/lay-lines-mark.test.ts` (seed 4: no wear from the gate to No. 1, under 78
     minutes for that leg, par under 110).
   - **Luck, which stays.** Par at seed 4 is now 104.1 minutes. She tacks onto the lay line of No. 1 at 71.7 minutes,
     judged by where she will really go. Then the wind backs from 45° to 37° to 41°, a header that puts her below it.
     She needs two more tacks, at about four minutes each in par's sail plan, to round at 86.8 minutes.
2. **The start.** At seeds 6 and 18 she came at the line on starboard. Her board crossed it between its ends, but
   only 40 to 60 m inside the mark boat. In the gusts, `crossesBetween`'s 50 m margin flickered off about 50 m
   short. `laid()` then had her tack beside the boat, and the officer of the watch warned of her course while she
   was in stays. Now, within `LINE_TIGHT` (120 m) of a start line, a board that crosses between the ends but not
   50 m clear of them with a 4° header allowed for (`crossesBetween`'s new `headed`) has him luff 6°
   (`LINE_LUFF`) closer than close-hauled. He holds the luff until she is across. Seeds 6 and 18 now cross 124 to
   128 m inside the boat. Tests: `test/exercise/start-line.test.ts` and `start-line-b.test.ts` (seeds 1 to 32: no
   warning of the mark boat or the pin buoy, and neither is touched). Both were red before the mend at seeds 6
   and 18 exactly. `startWarnings` is in the shared fixture `test/exercise/masters-run.ts`.
   - Tried and not kept: falling back below the line's middle, T64's way, when close short of a start line. She came
     at the line again and again and never started within the hour. The same luff at the gate, held or not, broke
     seven of T64's and the trial's tests.

**Par before and after**, seeds 1 to 8 (`./scripts/test.sh ways`):
- **windward-leeward:** 86.3, 85.5, 91.3, 116.0, 84.2, 98.4, 88.1, 95.1 became 88.4, 90.3, 92.2, 104.1, 87.4, 92.9,
  88.1, 115.6. Seed 8 is slower: the start crossing moved by some 50 m, and a 5° header 84 m short of the gate then
  sent her on T64's fall-back below its middle. She passed the gate at 52 minutes against 36 on main. That is
  found and not mended (question 1).
- **triangle:** seeds 1, 4, 5, 6 and 8 are 0.4 to 3.6 minutes slower (98.6, 104.0, 87.9, 103.4, 99.0 became 99.3, 106.2,
  89.4, 107.0, 99.4). The triangle's smart way now saves 54 s at seed 3, under a minute. `test/exercise/ways.test.ts`
  still passes.
- **Others:** unchanged. The golden check: all 15 scenarios unchanged.

**Questions for the user, with defaults.** *Answered, the user, 2026-12-16: both defaults accepted.*
1. Seed 8's gate. A header close short of the gate costs a quarter of an hour by T64's fall-back. A luff like the
   start's broke the gate's tests, so mending it is a ticket of its own. *Default: leave it; par is hidden, and the
   master's slow seeds are luck the player can beat.*
2. Luffing 6° costs her way just before the start: she crosses at about 2.3 knots. *Default: keep it; the time
   before the start is her own, and the trial's clock starts at the line.*

### T70. Once the guns open, the merchants run (playtest) (the user's UAT, 2026-12-15)

The user, playing the first command: "once firing starts, the merchants should run away from the English
sloop." Today a merchant who runs makes for cover a cable and a half beyond the gun-brig, on her far side from
the sloop (MM6, `flee`, `coverOpen`, `coverAt` and `covering` in `src/orders/convoy.ts`; the-merchant-masters.md),
and gives that up for the fog only when an escort strikes or the sloop crosses her way.

The user's decision (2026-12-15), changing MM6: once guns open between an escort and the sloop (the first shot
either way, heard within `HEARD` or seen), every merchant not struck runs for the fog, keeping away from the
sloop. Cover under the brig holds only before the fight begins; a merchant under cover when it begins leaves it.
She still weighs striking at each look, and a merchant overhauled under the sloop's guns still strikes. Mark the
change in the-merchant-masters.md's MM6 entry, with the date and the user's words. Red first: at seed 1, the
Sainte-Anne (who takes cover under the brig at 08:43 in the demo) leaves it at the first gun. Then the first
command's demo scripts and `first-command-strategies.test.ts`: say in the landing which changed and why (a
merchant running may now be harder to take: par is both escorts beaten and one merchant taken). The god view's
`doing` and the officers' reports of a merchant running should say so.

*Landed 2026-12-15 (session 75, merchants-flee).* As the ticket says, in `src/orders/convoy.ts`
(`hearTheFight`, `gunsHeard`, `fogHeading`); the world step now hands the convoy the other ships' shots, so an
escort's first gun counts. The officer of the watch: "Sainte-Anne has made all sail and is running, sir. She has
heard the guns."; the god view: "running for the fog, the guns heard". Running, a merchant also keeps away from
the sloop: across her way to the fog, she steers to pass her at four cables. In the demo at seed 1 the Sainte-Anne
takes cover at 08:39 and runs at 09:17, at the look after the Vigilante's first shot. No demo script or strategy
needed a change, and par is still met in both demos (umpires' and real damage). "Or seen" is not built: in the
first command's weather a gun is heard (five miles) further than it is seen.

### T71. The escorts fight together: an exploration behind a switch (engine-speed) (the user's UAT, 2026-12-15)

The user, playing the first command: the Furet keeps far back behind the Vigilante. "Tactically the Furet
should be able to sway the fight if it could work outside of the stronger warship and get behind the English
sloop where its lighter guns do more damage." Today she keeps station two cables astern of the gun-brig
(`keep-station` at bearing 180, `src/orders/captain.ts` near the escorts' duty) and comes into action late, on
the brig's side.

The tactic is sound and was period practice: two against one, one ship holding the enemy's broadside while the
other crosses her stern. The Pelican's carronades bear only on the broadside and she has nothing aft. Both French
ships carry long 6-pounders, which tell at a range where carronades do not. Raking fire (raking-fire.md)
already makes a stern shot sweep her deck. The risk is the lugger's: a carronade broadside at close range wrecks
her, so a sloop that turns on her first can beat them one at a time. That answer must stay open to the player.

The user's decision (2026-12-15): an exploration, behind a switch, so the game as played does not change until
the user decides.
1. **Plan first.** Write `docs/design/the-escorts-together.md`: the research (period accounts of two small
   ships against one: doctrine, signals, what a consort captain was told before an action; sources in
   `docs/references/`), the tactics, and the measures. The coordination is only what the period had: orders
   agreed before the action (her station in the fight, given by the brig's captain as commodore), flag signals
   from the brig, read as the prize masters' signals are, and each captain's own judgement from what his own
   ship sees (`sightOf`). No shared truth between them.
2. **The tactics, in the labelled rules' terms** (`RuleFacts`, `captain-rules.ts`, `routines.ts`): the
   brig engages at long-gun range, outside the carronades' reach, holding the sloop's broadside. The lugger works
   to the sloop's quarter or stern, out of her broadside's arc, and rakes at long-gun range. She hauls off if the
   sloop turns her broadside on her, and the brig closes then to take the sloop's attention back. Anything else
   the research finds that is in the rules (no fire under false colours, the strike rules, the escorts' duty to
   the convoy).
3. **The switch:** `--escorts coordinated` (default `as-now`), in `npm start first-command` and `play.ts new`,
   kept in the game's header so a replay plays the same.
4. **The measures:** a harness over seeds 1 to 20 plays the first command with the escorts as now and
   coordinated, against the coded sloop's plans (`test/cli/first-command-strategies.test.ts`, the demo script) and
   with umpires' and real damage. Report the sloop's wins and losses, her men and harm, the fight's length,
   whether par (both escorts beaten, one merchant taken) is still reachable, and how often the lugger reaches the
   sloop's stern. Then play it yourself a few times with `play.ts` as the user would, and write what a player
   must do to beat it. Keep the report in `docs/review/escorts-together.md`.
5. The labels stay at 328 of 364 or better. Nothing changes for `--escorts as-now`: the golden hashes of every
   scenario are unchanged. Then the user decides whether it becomes the game.

Built 2026-12-16 (escorts-together): all five steps; the report, with the figures and the questions for the user, is
`docs/review/escorts-together.md`. Labels 328 of 364, golden hashes unchanged.

*Answered, the user, 2026-12-16.* The Furet's mast is sound, always. The escorts together become the game. The
officers report the brig's signals as seen, without pausing. ce's two choices are accepted: the lugger presses only
a beaten sloop, not a slack one, and her recall ends after five minutes clear of the broadside or close under the
brig. The work is T72.

### T72. The escorts together become the game, with the Furet sound (engine-speed) (the user, 2026-12-16)

The user's decisions on T71's report (`docs/review/escorts-together.md`), 2026-12-16. The user found the first
command easy to win.
1. **The Furet's mainmast is sound, always.** It was sprung in the gale only because the plan required the
   sloop to be faster than both escorts (the-first-command.md, pushback 2). The user drops that for the lugger:
   a privateer lugger outsails a brig-sloop and is more weatherly, so she may choose the range against the
   Pelican. The gun-brig stays the slow sailer. Mark pushback 2 in the-first-command.md and decisions.md with the
   date and the user's words. Update the intro pages and briefing if they mention the sprung mast.
2. **`--escorts coordinated` becomes the default.** Keep `as-now` behind the switch for comparison. Re-fight the
   demo scripts (`first-command-demo`, `first-command-real`), `first-command-strategies` and `player-words`
   until they pass as a player would win. Say in the landing what each script now has to do differently.
3. **The officers report the brig's signals to the lugger as seen, not read.** French signals cannot be read,
   but a hoist seen can be. The officer of the watch says something like "The brig has made a signal to the
   lugger, sir", when our glass would see the hoist (the same sight rules as the lugger's reading of it). It never
   stops the game, under any auto-pause, aggressive included. Put it in the help and the player guide.
4. Run `./scripts/test.sh escorts` over seeds 1 to 20 with the new default (sound Furet, together) and report the
   wins and losses by the three plans and both damages, the fight's length, and par, against T71's figures. Golden
   hashes change for the first command only; say so.

Built 2026-12-16 (escorts-together): all four. The figures against T71's are in `docs/review/escorts-together.md`,
"T72". Golden hashes changed for the first command only; labels 328 of 364.

## Underway (handed out 2026-12-13): the UAT of the first command

The user is playing `npm start first-command` on `main` and reporting faults as they find them. Each
goes out as a ticket at once, to the session that knows the code, in its own worktree. For every
ticket: a failing test first where the code allows one, then the mend, the tests beside it and
`coord land`. Send the main session (`define-captain-chart-design`) a note when it lands, and stop.

### T32. God view: labels of vessels off the screen (captains-view)

The user (UAT, 2026-12-13): "the god view mode has ship/object labels that are broken. When I zoom
out the labels stay visible, and the notes are so long that they are unusable. Steps to repro: load
first-command. Move the viewport so the Jeune Adele is off the viewport to the left. The label stays
on the screen including the very long third line 'takes us for a friend (stubborn master, 90%...'.
That line should be truncated when a ship is off map so it's about the same length as 'French
colours'."

The cause: T29's `layoutLabels` (`src/core/labels.ts`) clamps every block inside the view, so a
vessel off the screen keeps her whole block pinned to the edge (`drawBlocks`, `tools/viz/src/render.ts`;
her lines from `vesselLines`, `tools/viz/src/words.ts`).

To build:
1. A vessel whose hull is off the screen keeps a short block at the edge on her side: each line cut to
   about the length of "French colours" (14 characters), with an ellipsis, and the thin line or an
   arrow pointing towards her, so she can still be found.
2. On the screen, her block is as it is now.
3. Test the cutting in `test/viz` (pure, beside `words.ts`), and the off-screen case in the browser test
   if it is cheap. `./scripts/test.sh viz` before landing (the main checkout lacks Playwright; your
   worktree has it).

Questions, with your default taken: whether the long third line should also be shortened on the
screen (the user called the notes "so long that they are unusable"; default: leave it whole on the
screen, and say in the note how long it runs at its longest); whether a vessel far off the screen
should lose her label entirely (default: no, keep the short one).

Built (captains-view, 2026-12-13), both defaults taken:
- A vessel whose place is off the screen gets a block at the edge on her side: each line cut at a
  word to at most 16 characters with its ellipsis ("takes us for a…"), the colours of the lines kept
  (green for a friend, red for an enemy), and an arrow before her name pointing toward her
  ("← Jeune Adèle"). The watch's notes off the screen ("watch: Furet…") are cut the same way.
  `shortLines`, `offView` and `towards` in `tools/viz/src/words.ts`, used by `drawBlocks`.
- On the screen the long line is left whole. At its longest it runs to 96 characters: "takes us for
  an enemy (stubborn master, 90% sure we're French); alarm given; running for the fog". If the user
  wants it shorter there too, the master's character and his certainty could go to a fourth line, or
  be shown only when the vessel is hovered.
- Every vessel far off the screen keeps her short block. In close action with the view panned well
  away, the blocks of a whole convoy stack down one edge, about 40 pixels each.
- Not in the browser test: the labels are drawn as Pixi text, which the page does not expose, so
  the cutting is tested in `test/viz/words.test.ts` and was checked by a picture of first-command
  panned east of the Jeune Adèle.
- Found, not changed: the legend along the foot of the view covers a block pushed to the bottom
  edge, because the layout's view runs to 4 pixels from the bottom.

### T33. The spare topsails struck below after action (sail-words)

The user (UAT, 2026-12-13), on the first lieutenant's offer at quarters ("The spare topsails are below
in the sail room, sir. Shall I have them got up into the tops, ready to bend?"): the offer is sensible
and stays. Three things to add:

1. **The first lieutenant notices the spares still in the tops after the retreat is beaten, and offers
   to strike them below.** Every first lieutenant does this, whatever his skill (when the company is
   built, only the offer to get them up will depend on his skill: `ships-company.md`, section 2). A new
   finding (`spares-aloft`, the first lieutenant's, about the rigging), raised once after "beat the
   retreat" while any spare is roused (`ShipState.roused`). Words in the period's manner, for example
   "The spare topsails are still in the tops, sir. Shall I have them struck down into the sail room?"
2. **"Strike the spare topsails below"** (also "send the spare topsails down", "strike the spares down
   into the sail room"): an order the captain can give at any time, offered or not. It goes through the
   parser like every order: Intent, lexicon frame, fixture lines in every tier, the Jev verb and model
   kind queued in `docs/review/rerecord-queue.md` for the next paid re-record. Worked by a party of the
   watch, taking about the rouse time (`src/orders/spares.ts`, `src/crew/bending.ts`); the first
   lieutenant says when the last is below. Not at quarters with an enemy in sight: he says why and asks
   whether to go ahead. `help` and `docs/player/` updated, `npx tsx src/cli/help.ts --write`.
3. **"Get the spare topsails up" without the offer.** The order exists (C5, `balance-and-spares.md`).
   Add a test that it works given before the drum beats and with no enemy in sight, and that the
   first lieutenant does not then offer it at quarters.

Also check, from a first-command log, that the offer to get them up is raised once per beat to quarters.
The user saw it twice: the spoken line and the ⚑ call for orders, which restates the question. That
is the REPL's usual stop and not a second offer, but confirm it.

*Landed 2026-12-13 (balance, worktree `sail-words`).*
- **The offer after the retreat:** a new finding, `spares-aloft` (the first lieutenant's, nature objective, asked
  once each time the retreat is beaten: `sparesAloftChecks` in `src/orders/officers.ts`). A minute after "beat the
  retreat", with any spare topsail in the tops, every first lieutenant says "The spare topsails are still in the
  tops, sir. Shall I have them struck down into the sail room?"; yes is the order. Told no, he does not ask again
  until the next retreat. The table of findings has no "rigging" for what a finding is about, so it is filed with
  `spares-below` under quarters.
- **The order:** "strike the spare topsails below" (`{ kind: "bend", down: true }`; also "send the spare topsails
  down", "strike the spares down into the sail room", "spare topsails below"). A party of the watch, six men a
  topsail (off the sail trimmers at quarters), takes them down in the rouse time, all together
  (`orderStrike` in `src/crew/bending.ts`, `strikeSpares` in `src/orders/spares.ts`). The first lieutenant
  answers with the time and says when the last is below. A spare on its way up when the order comes goes back
  down in the time it has been going up, and the reverse for "get them up" while they go down; a topsail shot
  through while its spare is going down is bent with it brought back up. At quarters with an enemy in sight he
  says "We're at quarters with the Circe in sight, sir, and they'll be wanted aloft if a topsail's shot away.
  Shall I strike them below all the same?" (`askStrikeSpares`). Lexicon frames and fixture group `spares-down`;
  the Jev verb `strike_spares_down` and the model kind `spares-down` are queued in `rerecord-queue.md`.
  `SparesStruck` is a routine report (one word in `ROUTINE_EVENTS`, `src/orders/world.ts`).
- **Got up unasked:** tested (`test/orders/spares-struck.test.ts`). Given before the drum and with no enemy in
  sight, the spares go up; then at quarters with the Circe in sight the first lieutenant does not offer it. This
  already worked: the tests passed on first run.
- **Once per beat to quarters:** confirmed from the UAT journal (`journal/2026-12-13T23-24-09-first-command.jsonl`):
  one `spares-below` Inquiry event, after "beat to quarters, quietly"; the ⚑ line after it is the REPL's call
  for orders restating the question ("Shall I have the spare topsails got up?"), which T34 has since stopped.
  The replayed playtest games show one offer each.
- Golden: 15 of 15 unchanged. Help (`sails`), `docs/player/sails.md`, `commands.md` regenerated.

Questions, each with the default taken:
1. After the retreat he waits a minute before offering, and asks whatever the enemy is doing (she may still be in
   sight). Default: a minute, and no condition on the enemy: the captain has stood the ship down.
2. The god view shows a spare going down as still in its top until it is below. Default: left.

### T34. The ⚑ call for orders does not repeat a question just asked (convoy-orders) *Landed 2026-12-13.*

The user (UAT, 2026-12-13): the first lieutenant's offer of the spare topsails read as given twice: his
spoken line, then the ⚑ call for orders restating it ("⚑ First lieutenant: Shall I have the spare
topsails got up? (yes; no; or a new order)"). The deck page's words panel shows both lines too
(`tools/deck/src/main.ts`, `addWords`), so it is not only the REPL's.

To build (`src/cli/session.ts`, the ⚑ line near `inquiryQuestion`):
1. When the officer's question was spoken in the same lines just printed, the ⚑ line names only whom
   to answer and how, not the question again: for example "⚑ Answer the first lieutenant: yes; no; or a
   new order". The wording is yours; keep it short and in the game's voice.
2. When the question is not among the lines just printed (the stop is shown again after `status`, a
   `look`, a reconnect of the page, or it was asked earlier), the ⚑ line keeps the question in full.
3. The officer of the watch's "Your orders, sir?" is unchanged.
4. Update the examples in `src/cli/help.ts` and `docs/player/` (the ⚑ examples near lines 47 and 278),
   `npx tsx src/cli/help.ts --write`, and the demo tests that expect the old line. The golden hashes
   will move (printed lines change): say so in the landing summary. `lineKinds` in
   `src/cli/viz-server.ts` must still class the new line as the officer's.

As built: `interruptPrompt` (`src/cli/session.ts`) gives "⚑ Answer the master: yes; no; or a new order"
when the question is new since lines were last handed to the captain (`Session.heard`, the standing
question's `inquiryKey`, set by every drain) and a line of that officer's is among the lines printed with
the call. Otherwise it puts the question in full, as before. `play.ts move` does the same for a question
its orders raised, and puts in full one standing from an earlier move. `lineKinds` classes the new line as
the officer's (`answering`, `src/present/speaker.ts`). The golden script answers no to either form, so
the fixed play is unchanged: with the ⚑ lines taken out, all fifteen scenarios print the same lines.

Questions, each with the default taken:
1. The wording: "⚑ Answer the master: yes; no; or a new order", the officer by his office in lower
   case ("the first lieutenant", "the signal midshipman"). *Default: as written.*
2. `status` and `play.ts look` print no ⚑ line at all, before or now, so there is nothing to put in full
   there. The deck page reconnecting is sent the last lines as they were said, the officer's question and
   then the short call, so it reads right. *Default: left so.*
3. A stop for the same question again (the captain types `wait 5` with it standing) puts it in full,
   since it was not spoken in those lines. *Default: as the ticket's item 2.*

### T35, T36 and T37: the boats got into the water faster (the user, UAT, 2026-12-13)

The user: taking possession waits about 8 minutes for the cutter to be hoisted out; a warship could
prepare and do it faster. The research (`docs/references/ships-boats.md`, sections 4 and 5) supports
three changes, and the user wants all three. Every one of them changes game times, so the golden hashes
and the first command's par and demo tests may move: say which and why in the landing summary. T35 and
T37 are one session's (they share `src/crew/boats.ts`); T36 is another's, working at the same time.
Both touch `src/orders/boats.ts`, the lexicon, the fixture and `docs/review/rerecord-queue.md`: sync
often. Each sends the main session (`define-captain-chart-design`) a note when it lands, and stops.

#### T35. Boats at davits lowered as davit boats (convoy-orders) *Landed 2026-12-13.*

Every boat is hoisted out by the frigate's sequence from the booms (`HOIST_OUT` in `src/crew/boats.ts`:
clear away 180 s, hook on, sway up, sway out, lower, man the boat; about 8 minutes). The Albatross's own
estimate (`src/ship/classes/albatross.ts`, from `first-command-ships.md` 1.6) puts her two cutters at the
quarter davits, and her jolly boat probably at a stern davit (the reference says; decide and note it). From
davits the research gives: lower 75 s (smart 45; poor 180), hoist in 150 s (90; 300), 10 to 12 men
(ships-boats.md section 6), then manning the boat and making sail as now. About 3 minutes in all.
- Each boat in a class says where she is stowed (`ShipClass.boats`: booms, quarter davits, stern davit),
  and its stages are that stowage's. The Apollo's boats stay on the booms; every class in
  `SHIP_CLASSES` is given its stowage from its reference note, the booms where nothing is known.
- `status`, the god view and the reports name the davit stages ("lowering the first cutter").
- The sea factors and the chance of a stove boat apply as now.

As built: `BoatSpec.stowage` ("booms", "quarter-davits", "stern-davit"; left out, the booms) and
`BoatState.stowage`; `stagesOf(kind, stowage)` in `src/crew/boats.ts` gives `LOWER_FROM_DAVITS` (lower 75 s,
man the boat 120 s: 195 s) and `HOIST_TO_DAVITS` (hook on 45, hoist up 60, secure at the davits 45: 150 s) for
a davit boat. The Albatross's cutters are at the quarter davits and her jolly boat at a stern davit; every other
class keeps the booms. `status` says "Lowering the cutter: lowering, three minutes more" and "Hoisting up the
cutter: ..."; the god view shows the stage as it is. The first `BoatStage` of an evolution carries `begins`,
which the working-up board (`src/orders/world.ts`, one line) and `boatSeen` now read instead of the first
stage's name. What moved: in the first command, the cutter and the jolly boat are manned about five minutes
sooner ("manned in three minutes"); the demos still pass and the golden hashes do not move (no fixed order
there hoists out a sloop's boat). `test/orders/possession.test.ts`'s prize is now named by her rig when
taken, since she is reached sooner.

Questions, each with the default taken:
1. The jolly boat at a stern davit: the sloop *Atalante*'s was in 1807 (Hall, ships-boats.md section 1).
   *Default: stern davit, worked as the quarter davits.*
2. Still one boat worked at a time, though the davits want ten or a dozen men and the booms forty. *Default:
   one at a time, as before.*
3. The first lieutenant repeats the order as given ("Hoist out the cutter, aye aye, sir") for a boat he will
   lower. *Default: so; `status` says "Lowering".*
4. The hoist-in to davits split (45, 60, 45 s) is ours; the research gives 150 s in all. *ESTIMATE.*
5. The Apollo keeps all six boats on the booms, though the research allows a jolly boat at the quarter davits
   by 1800 to 1805; the Thames and the gun-brig have nothing known and keep the booms. *Default: as the ticket.*

#### T36. The cutter towed astern, hauled up, manned and sent (names) *Landed 2026-12-13.*

Period practice: boats were hoisted out before an action and towed astern, out of the way of shot
(Steel 1794, "should always be hoisted out from each ship before the engagement begins"; the Nile, where
the boats left on the booms were shot through; ships-boats.md section 5). The game has "take the cutter in
tow" (`veerAstern`, `src/orders/boat-officer.ts`), but only for a boat already afloat, and a boat in tow
astern of us is never sent to take possession (`boatToSend` in `src/orders/boats.ts` leaves out every
`in-tow` boat). To build, as one evolution the crew works:
1. **"Hoist out the cutter and tow her astern"** (and "take the cutter in tow" said of a boat still
   stowed): hoisted out, then veered astern on her painter, without a crew in her, without the order
   having to be given twice.
2. **Sent from tow:** "send the cutter to take possession of the X", "take possession of her", or
   sending her anywhere, with the cutter in tow astern of us: she is hauled up alongside on her boat
   rope, her crew and the prize crew go down the side, and she is cast off and makes sail. Estimate
   about 1½ to 2 minutes (the hauling 30 to 60 s, the manning and making sail as now); write the
   figures and their reasoning into ships-boats.md section 6 as ESTIMATE. Hauling up needs little way
   on (the existing `TOO_MUCH_WAY`, 2 knots, or a reasoned figure): with more, the first lieutenant asks
   to shorten sail or heave to, as he does for the recall (recalling-the-boat.md).
3. **"Haul the cutter up alongside"** and **"cast off the cutter"**, if the parser does not already read
   them: each its own order through the parser, queued for the re-record.
4. **Costs of the tow,** each a question with your default: a small drag on our speed while she tows
   (default: an estimate from her wetted hull at our speed, written into towing.md); in force 5 or more
   a chance her painter parts or she swamps (default: as the hoisting's sea dice); a boat lying
   alongside on the side whose guns are to fire is in the way (default: the first lieutenant says so
   before firing on that side).
5. `help` and `docs/player/` (the boats' page), `npx tsx src/cli/help.ts --write`; a REPL test in the
   first command: towed before the escorts are engaged, a merchant strikes, possession is taken in about
   2 minutes from the order rather than about 8.

As built (the boat-tow worktree): "hoist out the cutter and tow her astern" (also "take the cutter in tow",
"tow the cutter astern", "veer the cutter astern") is the hoist intent with `tow: true`; on the booms or at
her davits she is hoisted out, lowered only with the way off the ship, and veered astern once rigged ("The
cutter's in the water, sir, and veered astern: she tows on her painter, rigged and ready"). Sent from tow
(possession, away, "cast off the cutter") she is led to her lee quarter and hauled up the side, manned, and
makes sail: about 1½ minutes in a light breeze (35 s hauled up, 30 s manned, 25 s making sail). In the first
command at seed 1 she is away two minutes after the order; lowered from her davits (T35 landed meanwhile)
the same takes four. With more than two knots on, the order waits for the way to come off and the master
offers to heave to. "Recall the cutter", "haul the cutter up alongside" or "haul up the cutter" hauls her
up to lie alongside. The costs: drag at our stern (about 0.3 percent of our speed at three knots in force 2);
in force 5 or more the sea's dice each half hour, swamped and cut adrift; a boat alongside on the side to
fire holds the guns abreast her (they already treated our boats as friends in the line), and the first
lieutenant says so with the order. No new intent: the haul up and cast off were already read as the recall
and away orders; the `tow` flag is queued for the re-record. Golden: unchanged, as no scenario tows a boat.

Questions, each with the default taken:
1. **Manning from tow, 30 seconds** for an average crew in smooth water, lengthened by the sea and a poor
   crew as the hoisting is. Her masts were stepped and rudder shipped before she was veered astern (the
   hoisting's "man the boat" stage does it), so only the men go down the side. *Default: 30 s, ESTIMATE in
   ships-boats.md section 6.*
2. **The drag of a boat in tow:** about 200 N at five knots for the cutter, a drag area of 0.06 m², by
   length squared for another boat. It costs the sloop about 0.3 percent of her speed in force 2, less than
   the ticket's guess of "a little". *Default: as estimated; raise it if the tow should be felt.*
3. **The sea's dice:** in force 5 or more, once each half hour in tow, the chance the sea gives of a boat
   stove in hoisting her (one in ten in force 5, one in three in force 6), with the boat's own dice. Only
   for a boat in tow astern of us: a boat towed by a prize is left as it was. *Default: as built.*
4. **A boat alongside on the firing side:** the guns abreast her already held their fire for her (our
   boats are friends in the line, `friendsOf` in firing.ts). The first lieutenant now says so with the order
   to fire on her side. *Default: he says so, and the guns hold as they did.*
5. **Who asks to heave to** when she cannot be hauled up for the way on: the master, as he does for the
   recall (`way-on-for-boat`), not the first lieutenant. "Shorten sail" is not offered, only heaving to.
   *Default: as for the recall.*
6. **The tow order with way on:** the cutter is hoisted out but lowered only when the way is off, as for
   a boat sent for a prize; the ticket's REPL scene gives the order after "keep station on her beam", and
   she is lowered when the ship slows beside the merchant. *Default: as built.*

Found, not mended: a boat leaving our side under oars for a prize to windward (T24's pull) scrapes down
our side ("The cutter has scraped down our starboard side, sir") at seed 1 in the first command, from the
davits as from tow. Her pull goes straight for the prize without the sheer off; `roundVessels` does not
keep her clear of the ship she has just left.

#### T37. "Clear away the cutter": a boat made ready to hoist out (convoy-orders, after T35) *Landed 2026-12-13.*

A real order of the period: gripes and cover off, the purchases rigged, the boat's crew told off, so that
the hoisting out, when ordered, starts from the hook on (from the booms, about 3 of the 8 minutes saved; at
davits, little, as texture). A new order: "clear away the cutter" (also "prepare to hoist out the cutter",
"get the cutter ready for lowering"), Intent, lexicon frame, fixture lines in every tier, Jev verb and
model kind queued in `docs/review/rerecord-queue.md`. The boat keeps a stage "cleared away" (`status`
says so) and "hoist out the cutter" starts after it. "Secure the cutter" (or "stand down the cutter")
returns her to stowed. Questions with your default: does a boat cleared away on the booms hamper the
yards (default: no); does the readiness lapse (default: no, until secured or hoisted out); does the first
lieutenant offer it when quarters are beaten with a vessel likely to strike in sight (default: no, the
captain's own foresight, like the spare topsails unasked).

As built: a third evolution, `clear-away` (`startClearAway`, `src/crew/boats.ts`): from the booms HOIST_OUT's
own "clear away" stage, 180 s; at davits `DAVIT_CLEAR`, 30 s (ESTIMATE, as texture). It leaves the boat
"cleared away", still aboard (`aboard()`). Hoisting out from there starts at the hook on (from the booms, 305 s
in place of 485) or 30 s into the lowering (at davits, 165 s in place of 195); ordered while the clearing is in
hand, the hoisting goes on from where it has got to. `secureBoat` stows her again at once, or stops the
clearing. The order is the `hoist` intent's new ways `clear` and `secure` (`CLEAR_AWAY_FRAMES` and
`SECURE_BOAT_FRAMES` in the lexicon; "clear away the cutter" used to be read as hoisting out); the Jev verbs
and model kinds are queued in `docs/review/rerecord-queue.md`. The first lieutenant answers ("Clear away the
cutter, aye aye, sir. She'll be ready to hoist out in three minutes.") and reports "The cutter's cleared away,
sir: ready to hoist out." `status` says "The cutter is cleared away, ready to hoist out", or "Clearing away the
cutter, two minutes more"; the god view shows a boat being cleared away. "Send the cutter to take possession"
takes a cleared-away cutter as from the booms, the shorter by the clearing. What moved: nothing in a game that
does not give the order (the golden hashes do not move).

Questions, each with the default taken:
1. Does a boat cleared away on the booms hamper the yards? *Default: no, as the ticket.*
2. Does the readiness lapse? *Default: no, until secured or hoisted out.*
3. Does the first lieutenant offer it at quarters with a vessel likely to strike in sight? *Default: no, the
   captain's own foresight.*
4. Securing is at once, with no time for passing the gripes again. *Default: at once.*
5. In the exercise of following the cutter, clearing her away starts the clock, as hoisting her out does
   (`boatSeen`, and the working-up board's start at the mark boat), so that it buys nothing off the time.
   Begun by "begin boat", the cutter must still be stowed, not cleared away. *Default: so; say if the
   captain's foresight should count there as a smart way instead.*
6. Clearing away takes the hoisting's hands, so no other boat is worked meanwhile. *Default: so.*

### T38 and T39: the cutter could not be signalled, and ran along beside the sloop (the user, UAT, 2026-12-13)

What the user did (journal `journal/2026-12-13T23-24-09-first-command.jsonl` in the main checkout,
seed 90556, gitignored: copy what a test needs). The wind was from 200°, about 6 knots. The *Pelican*
was hove to on 255° with the cutter manned and lying alongside under her lee. The Deux Frères had
struck, about 550 m to the east, nearly dead astern of us. At 2224 s the user ordered "send the cutter
to take possession of the Deux Frères". Then came "full and by", "make all sail she can bear" and
"course 045": the sloop wore round through north onto 045. At 2632 s the officer of the watch called
"Cutter close aboard, ahead, sir! Her course will touch it." The user paused and tried three orders:
"signal the cutter to heave to", "signal the cutter to head course 000" and "hail the cutter and tell
them to set course 000". The parser read all three correctly as `signal-vessel` to `first-cutter`. All
three were answered "We have no prizes to signal, sir."

What the replay shows (`npx tsx src/cli/journal.ts replay <file> --from 2200`, with the cutter's
officer printed by `observe`):
- At 2249 s she cast off, duty `possessing`, and sheered to 294°. That is 35° off the ship's heading
  on the side she lay on, which is away from her prize (`o.sheer` in `commandBoat`,
  `src/orders/boat-officer.ts`).
- At 2370 s she was 60 m clear and began `goToPrize`. Her turn toward the prize (about 100°) went
  through north, a wear, which is right with the wind from 200°.
- The sloop, wearing onto 045° at the same time, came between the cutter and the Deux Frères.
  `roundVessels` (`src/orders/clear-way.ts`) then gave the cutter a point to pass the ship by. That
  point is where the ship will be at the closest approach, plus a sideways offset. It moves with the
  ship. The ship ran on 045° at 2½ to 3 knots, about the cutter's own speed. So the cutter chased a
  point that kept pace with her. For four minutes she held 045° to 050°, 50 m off the ship, closing
  slowly to 29 m. She was never going to get past.
- She was still `possessing` the Deux Frères throughout. Nothing she did was a decision to follow us.

#### T38. Signals and hails to our own boats (sail-words)

`signal-vessel` goes only to prize masters (`signalPrizes`, `src/orders/prizes.ts`). The deck's answer
(`prizeSignalAnswer`, `src/cli/deck.ts`) says "We have no prizes to signal" for a boat of ours. Today
the only signals a boat of ours reads from the ship are the recall, "take possession of the vessel
indicated" and the interrogative.

Build: a boat of ours away from the ship (leading, lying to, possessing, lying by, and returning where
it makes sense) reads the same signals as a prize master: heave to, close, course, keep distance from
a vessel, and annul. She sees and reads them as she does the recall: noticed some seconds after they
fly, then read through the glass when they are legible.
- **Heave to** is "lie to" for a boat: sails down, her crew holding her with the oars, as `lying-to`
  does now. The user's "drop sails" is this.
- **Course:** she steers the course given.
- **Close:** the recall.
- **Keep distance from us:** she keeps clear of the ship by the distance given.
- **Annul:** she resumes the errand she was on.
- **Within hail** (the recall's hail distance, a cable): the captain hails, and she obeys at once, with
  no flags and no reading. "Hail the cutter and tell them..." is read as `signal-vessel` today. Within
  hail the officer of the watch hails. Out of hail the signal midshipman hoists the signal, and says so.
- The signal midshipman's words name the boat's pendant, as the possession signal does.
- `status` and the god view show what she was told.
- `help` and `docs/player/` (the boats' page and the signals page), and `npx tsx src/cli/help.ts --write`.
- If a step needs a new frame or Jev verb, queue it in `docs/review/rerecord-queue.md`. The three lines
  above already parse.

Questions, each with your default:
- After heave to or a course, does she resume her errand by herself? Default: no. She keeps the last
  signal until another comes or the annul, then resumes.
- A boat in tow or on the boat rope: default, the signal is refused in words ("She's in tow astern,
  sir").
- A signal to a boat out of sight or too far to read: default, as for a prize. The midshipman says
  she has not answered, and it keeps flying.

Tests: a REPL test in the first command, the cutter sent to a prize and then signalled to heave to, to
steer north, and the annul, each obeyed. A hail within a cable is obeyed at once.

*Landed 2026-12-13 (balance, worktree `boat-signals`).*
- **The boat's side** (`src/orders/boat-officer.ts`): `signalBoat` beside `recallBoat`. Within a cable (the
  recall's `HAIL`) she is hailed and does it at once. Beyond, our hoist is a "prize" hoist with `boat` set:
  the cutter's pendant over the steps' flags. `watchSignal` sees and reads it as the recall is (noticed,
  then read with the glass), she answers with her pendant ("The cutter answers our signal, sir."), and
  `carryOutSignal` sets `BoatOfficer.signalled`: heave to (sails down, the oars holding her, as `lying-to`),
  a course (steered as near as she will lie), or keep distance (she stands away, then lies to once clear by a
  tenth of a mile more). Close is the recall. The annul clears it: going to a prize or on her course she makes
  sail and goes on; lying by or lying to she lies to again.
- **What changed in `commandBoat`:** a boat away (leading, possessing, lying to, lying by) watches for our
  signal each step; while `signalled` is set she does it in place of her errand (the leading, possessing and
  sheering-off branches are skipped; the lying-by branch still reads the possession signal, which clears
  `signalled` as a new errand). Hove to by signal, the plan is not re-set and the oars hold her. The recall
  clears `signalled`. With no signal flying to her, nothing changes: golden 15 of 15 unchanged.
- **The deck** (`boatSignalAnswer` in `src/cli/deck.ts`): the officer of the watch's hail ("“Cutter ahoy!
  Heave to!” She answers the hail, sir."), or the signal midshipman naming her pendant ("Aye aye, sir: the
  cutter's pendant, and ninety-two, heave to."). Refused in words: not away, alongside, coming back, in tow,
  and steps a boat cannot do (follow, port, tow).
- **The parser:** the lexicon no longer leaves our own boat out of a signal to a vessel, reads "hail the
  cutter and tell them (her) to ...", and "drop sails" as lie to. The addressee guard passes signals to our
  boats. The user's three lines parse offline (`test/command/addressee.test.ts`). No new Jev verb or model
  kind: `signal-vessel` already has both.
- **Status and god view:** "The cutter is lying to by our signal", "steering north by our signal", "keeping a
  mile from us by our signal", and "; our signal to her is flying" until she answers. The god view's boat
  line adds the same (`BoatOfficerFrame.told`). Unread, the signal midshipman says "The cutter has not
  answered our signal, sir: ..." after a minute and a half, as for the recall.
- **Found and mended:** a distance under a whole mile ("keep five cables from us", to a prize or a boat) made
  a numeral flag that does not exist, and the god view's snapshot threw. The flags now show whole miles, at
  least one; the vessel keeps the distance said.
- `compassWords` moved from `present/text.ts` to `core/angles.ts` (the status says "steering north").
- Tests: `test/cli/boat-signals.test.ts` (the REPL test asked for: heave to, north, the annul and the prize
  taken; the hail), `test/orders/boat-signalled.test.ts` (keep distance, close, refusals, unread).
- Help (`prize-signals`; the signals topic is full), `docs/player/signals.md`, `boats.md`, `commands.md`.

Questions, each with the default taken:
1. Defaults kept as the ticket gave them: she keeps the last signal until another or the annul; a boat in tow
   is refused in words; out of sight, the midshipman says she has not answered, and the hoist keeps flying.
2. A boat coming back to us (`returning`) is not signalled: "She's on her way back to us already, sir."
   Default: refused. Heave to for a returning boat might be wanted to let the ship pass ahead of her.
3. A course signalled to a boat carries no miles: she steers it until told otherwise, and the signal
   midshipman names no distance. Default: so; a prize still runs her miles and heaves to.
4. Annulled while lying by a prize after a course, she lies to where she is rather than going back to her
   prize. Default: so.
5. Of a signal with several steps ("steer north, then heave to"), a boat carries out the first only.
   Default: so.

#### T39. A boat passes astern of a ship under way, and keeps clear of her own (captains-view)

Seamanlike behaviour is to pass under the stern of a vessel under way that lies across her way, never to
race her for her bow. A boat is the handier vessel and keeps clear of her own ship.
1. **Clearing a moving vessel** (`roundVessels`): with that vessel making way (more than about a knot),
   the boat passes astern of her. Aim for a point on the vessel's wake a safe distance (`need`) behind
   her stern. Taking it relative to the moving vessel is fine, provided the point is behind her, so
   the boat cannot be carried along beside her. The boat must not hold a course parallel to and
   converging with a vessel she is clearing. Ahead of a vessel is allowed only when the boat would
   cross well ahead of her track (default: a cable or more). A vessel stopped or hove to is passed as
   now, on the side chosen.
2. **Our own ship's new course across her.** When the ship's course brings her within close quarters of
   her own boat, the boat gives way. She bears up or lets fly to pass astern, or lies to until the
   ship is by. The officer of the watch's warning stays as it is.
3. **The sheer on casting off** (`o.sheer`): sent to a prize on the other side of the ship, or astern
   of her, she still sheers off on her own side, as she must. Once clear she must reach the prize
   without fouling the ship. Decide whether the 60 m `CLEAR` should be larger when the ship is getting
   under way, and say why.
4. Check the jolly boat and the second cutter take the same path (they share `goToPrize`).

Test: rebuild the situation from the journal (seed 90556, the orders at their times up to 2282 s, or a
fixture built to match). The cutter must reach the Deux Frères. She must never come within about 20 m
of the sloop after she is clear of the boat rope. The "close aboard" warning about her must not fire.
Run it before the fix to prove it fails. Also run the convoy tests that send boats
(`test/cli/first-command*.test.ts`, the boat tests in `test/orders/`). Say in the landing summary which
golden hashes move and why.

Built (boat-clear worktree, 2026-12-13). What was chosen, and why:
- **Passing astern** (`astern` in `src/orders/clear-way.ts`). A vessel making more than about a knot
  (`MAKING_WAY`, 0.5 m/s over the ground) is passed astern. The boat works in the vessel's own frame, on the
  side of her the boat is on, kept once chosen. Forward of her quarter and inside the passing distance, the
  boat bears away out and aft. Out on her beam, she runs down outside her to her quarter, 40 m abaft her
  stern. From there her straight way to the prize crosses the wake, and the way is clear. Abaft the quarter,
  a track parallel to hers, outside her. The point the ticket named, on her wake behind the stern, was not
  used: a straight line to it from forward on her beam runs past her quarter at close quarters. The quarter
  point keeps the boat out at the passing distance all the way.
- **Crossing ahead:** only at a cable or more (`CROSS_AHEAD`). A vessel lying still is passed as before.
- **Our own ship's new course across her** (point 2): the same rule. The boat's watch on the ship is
  `roundVessels`, which looks at every vessel she can see and her own ship among them. In the user's game
  she now bears away to larboard as the sloop wears toward her, and passes 128 m under the sloop's stern.
  The closest she comes to the sloop's hull after she is clear of the side is about 47 m, at the moment of
  clearing. She did not need to lie to. The
  officer of the watch's warning is unchanged and does not fire. Only a boat going to a prize (`goToPrize`,
  under sail or oars) steers this way. A boat leading the ship keeps her course of turning points, as before.
- **The sheer** (point 3): unchanged, `SHEER` 35° to her own side until `CLEAR`, 60 m. A larger `CLEAR`
  while the ship gets under way would do harm: during the sheer she holds a fixed heading and does not
  watch the ship. Once clear she steers round the ship like any other vessel. In the user's game the sloop
  wore toward the side the cutter had sheered to. The cutter was clear at 61 m, across the sloop's bow,
  and the new rule took her out and aft at once.
- **The jolly boat** (point 4) takes the same path: the regression test hoists her out and sends her at the
  user's times and she passes the same checks. The sloop's second cutter has no crew of her own and cannot
  be sent.
- The master's chase (`followChase`, "make for the brig") calls the same function, so the ship now also
  passes astern of a vessel making way that lies in her chase.
- Golden hashes: 15 of 15 unchanged. None of the fixed orders sends a boat across a ship under way.
- Tests: `test/orders/clear-way.test.ts`, and `test/cli/boat-passes-astern.test.ts` on the user's journal cut
  at "course 045" (`test/fixtures/journals/t39-cutter-astern.jsonl`). Before the fix the cutter came within
  0.2 m of the sloop, and on today's main the sloop's larboard quarter touched her.

T38 and T39 both touch `src/orders/boat-officer.ts` (`commandBoat`). So does T36's `boat-tow` worktree.
Commit small, `coord sync` when either lands, and say in the summary what changed in `commandBoat`. Each
session sends the main session (`define-captain-chart-design`) a note when it lands, and stops.

### T40. A boat pulling for a prize to windward scrapes down our side (captains-view) (found by the T36 session, 2026-12-13)

At seed 1 in the first command, a boat sent under oars to a prize that lies to windward runs down our
own side before she gets clear. It happens from the davits as well as from tow. The cause is T24's pull:
when the prize is within `OARS_FROM` and up wind, `commandBoat` (`src/orders/boat-officer.ts`, "pulling,
she goes straight for her") sets `o.clear = true` at once. That skips the sheer off the side, and she
turns for the prize with the ship's hull in the way. Under oars she should first pull clear of the side
(off the lee quarter, or ahead or astern as the ship lies), and only then turn for the prize, passing her
own ship by T39's rule (`roundVessels`, which `pull` already uses for its aim).

Test: the T36 session's seed 1 case (`test/cli/sent-from-tow.test.ts` shows the scrape). After she
leaves the side, a boat pulling for a prize to windward never touches our hull and never comes within
about 10 m of it. This holds from the davits and from tow, for the cutter and the jolly boat. Prove it
red first. Say in the landing summary whether golden hashes or the first command's times move. Send
the main session (`define-captain-chart-design`) a note when it lands, and stop.

Built (boat-pull worktree, 2026-12-13):
- **The case is not at seed 1 any more.** In `test/cli/sent-from-tow.test.ts`'s flow on today's main, the
  Marie-Jeanne lies to leeward of the ship when she strikes, about 240 m off. So the cutter sails to her, from the
  davits and from tow, and takes to her oars only on the last approach to the prize's lee side. Neither case
  scrapes now. The test is therefore a world test on T24's scene, the sloop lying to with the Sainte-Anne struck
  dead to windward: `test/orders/boat-pulls-clear.test.ts`, the cutter and the jolly boat, from the booms or
  davits and from tow, the prize at 1.5 and 3 cables. Before the fix all eight scraped our starboard side two
  seconds after casting off.
- **Why she scraped:** she lay 1.8 m off our side and turned on the spot for the prize, 105°, under oars. Her
  quarter swung into us.
- **The fix** (`pullOff` in `src/orders/boat-officer.ts`). She is shoved off square to our side, keeping her
  heading, until 4 m of water lies between the hulls. Then she pulls out off the lee quarter (35° off the reverse
  of the ship's heading) until she is 60 m clear. Then she turns for the prize, round the ship by T39's rule.
  The ticket offered "off the lee quarter, or ahead or astern as the ship lies". I took the lee quarter every
  time: a ship lying to drifts to leeward onto a boat off her lee bow, and a ship with way on draws ahead of
  a boat off her quarter.
- **How close now:** she leaves the 10 m mark 19 to 21 s after casting off and never comes back inside it.
- **Times:** the prize is taken 5 to 6 minutes after casting off at 1.5 cables and 9 to 11 at 3 cables. T24's
  limits (12 and 20 minutes) still hold.
- Golden 15 of 15 unchanged, and the first command's demos and their times unchanged: none of their boats pull
  from the side.
- **Found, not mended:** in that seed-1 flow from the davits, the cutter is in irons head to wind about two and a
  half minutes after she is away. The sloop, still keeping station on the Marie-Jeanne, turns onto her: "Cutter
  close aboard, ahead, sir!". The ship does not give way to her own boat. A boat that has lost her way cannot
  get out of it.

### T41. A boat in irons stays there, and the ship does not give way to her own boat (sail-words) (found by the T40 session, 2026-12-13)

Found by the T40 session in `test/cli/sent-from-tow.test.ts`'s seed-1 flow, from the davits. About
two and a half minutes after she is away, the cutter is in irons head to wind. She cannot get out of
it. The sloop is still keeping station on the Marie-Jeanne, and she turns onto her own boat. The
officer of the watch calls "Cutter close aboard, ahead, sir!", but nothing gives way.
1. **A boat out of irons.** A boat that has lost her way head to wind gets her head off. She backs a
   sail, or her crew put out oars and pull her head round, as a boat's crew would at once. Then she
   goes on with her errand. Find why she came head to wind in the first place (her course to the
   prize, a tack she could not make, or the sheet work in `goToPrize`) and mend that if it is a fault.
   A boat in irons should be rare. Default: oars out after 20 s without way, back to sail once she
   lies off the wind.
2. **The ship gives way to her own boat.** When the master is keeping station, chasing, or holding a
   course of his own, and his course will bring the ship within close quarters of a boat of ours, he
   gives way. He bears up or luffs to pass her, and says so ("Bearing up to clear the cutter, sir").
   He may not run her down. Default: he gives way whenever she is helpless (in irons, lying to, or
   pulling) or the ship is the one closing. T39 makes the boat keep clear when she can, so it is the
   ship that gives way to a boat that cannot. The officer of the watch's warning stays as it is.

Tests: the seed-1 flow as it happens now, proved red first. The cutter gets out of irons and takes
her prize, and the sloop never comes within about 20 m of her. Also a world test: a boat lying to
across the ship's course while the master keeps station, and the ship passes clear. Say which golden
hashes or first-command times move and why. Send the main session (`define-captain-chart-design`) a
note when it lands, and stop.

*Landed 2026-12-13 (balance, worktree `boat-irons`).*
- **The seed-1 flow no longer replays the fault on main.** Played from the davits as `sent-from-tow.test.ts`
  does (and through the REPL minute by minute), the cutter is never stuck. With main's code before T40's landed
  change it is not stuck either, so what the T40 session saw was most likely its own work in progress. What does
  happen now: the cutter is clear at about 08:40 with the sloop 60 m astern of her and steering at her. T39's rule
  sends her to pass astern of the ship, a point 57 degrees off the wind on her starboard hand. She was running, and
  could have borne away onto it without tacking. Instead the pilot (`navigateTo`) beats for it on the tack she is
  on and tacks her with a knot and a half of way. Then the sloop turns west to heave to by the Marie-Jeanne, the
  point astern of the ship moves to the north-west, and she tacks straight back with a knot on. That second tack is
  where she lay head to wind with sternway for about 20 s, 50 m from the sloop. The officer of the watch cried
  out at 08:43; the nearest she came was 21 m from our side. I left the pilot alone: it is shared with every ship,
  and the oars below bound the harm (question 1).
  So `test/cli/boat-irons.test.ts` (the flow: prize taken, never 20 m from our side, never over 25 s in irons)
  passes on main as well: it is a guard, not a red test. The red tests are the world tests.
- **Out of irons** (`outOfIrons` in `src/orders/boat-officer.ts`, run at the end of `commandBoat`): a boat under
  sail on an errand (leading, possessing, returning; not under oars or a signal) whose head is inside her
  close-hauled angle with under half a knot of way for 20 s puts out oars. They pull her head round at the
  oars' turning rate, onto the tack she was going about to (or else off the side the wind is on), to 10 degrees
  beyond close-hauled. Her trims go back to auto (a tack given up leaves a lug backed), and she sails on. Red
  first: put head to wind on the way to a prize, the cutter and the jolly boat took 56 to 68 s to get out by the
  tack machinery; now about 32 s, and they take their prize (`test/orders/boat-irons.test.ts`).
- **The ship gives way** (`src/orders/give-way.ts`, new; `giveWay` is called in `stepWorld` before the crew's
  step: two lines and one import in `src/orders/world.ts`, and `GivingWay` added to its routine events). When
  the master has the helm (a station, a vessel's course, a route or chase, or a course or wind order) and no
  manoeuvre is in hand, he looks 150 s along his course at the present speed. If a boat of ours away would pass
  within her half-length, ours and 20 m, and she cannot keep clear (lying to or by, under oars, in irons, under
  a signal, under a knot of way, or the ship closing her faster than she closes the ship), he takes the least
  turn that clears her. He bears up if any turn that way will do it, else he luffs, never inside close-hauled.
  He says "Bearing up to clear the cutter, sir." (or "Luffing to clear ..."; the master, a routine report). He
  holds it until she is abaft the beam or opening, then goes back to his work. `CrewState.giveWay` carries the
  heading, and `stepCrew` (`src/crew/master.ts`) steers it in place of the station's helm. He does not give way
  to the boat he keeps station on or steers after, nor to one shoving off, coming back, on the rope or in tow.
  Red first: keeping station on a hoy with the cutter lying to on his track 5 or 15 m to starboard, the frigate
  ran her down (the officer's cry, then contact). Now he bears up 30 degrees, gives her 55 m, and takes up his
  station again (`test/orders/give-way.test.ts`). Built to luff first, he could not: under topsails, working
  her sails for the station, she would not come up for 40 s at full helm: hence bearing up first.
- Golden: 15 of 15 unchanged. The first-command demos, the strategies and real damage, the boat tests and
  working up all pass unchanged.
- Help (`boats`, one line), `docs/player/boats.md` ("While a boat is out"), `station-keeping.md`.

Questions, each with the default taken:
1. The cutter's pilot beats for a point she could reach by bearing away, and tacks with little way, close by her
   ship (the cause of the head-to-wind in the flow). Default: left as it is; the oars get her out in 20 s. Mending
   it means changing `navigateTo`, which every ship's master uses.
2. Once the master has begun heaving to, he carries it through and does not give way: in the flow he luffs away
   from the cutter as he heaves to, and the officer of the watch still cries out from the ship's straight course.
   Default: so.
3. He bears up before he luffs, even where luffing is the smaller turn. Default: so (a ship working her sails for
   a station may not come up).
4. Oars after 20 s without way, and back to sail once 10 degrees beyond close-hauled (the ticket's default).

### T42. A ship's boat is never stuck in irons; her danger is the sea (sail-words) (the user, UAT, 2026-12-13)

The user: "These are tiny boats handled by competent sailors: they can effectively have sails physically
pushed and held by hand to any position, and in my own experience in boats this size, you can always
rotate out of irons. The issue with these boats is heavy seas and being swamped: they are open boats.
Tacking might be tricky in some cases (they might be taken aback), but never stuck in irons. If we have
to engineer a little 'motor' to prevent that (which historically could just be oars), I'm open to it."

Where things stand. The cutter (`src/ship/classes/cutter.ts`, 25 ft, two lugs) is calibrated for speed,
leeway and heel close-hauled and reaching in forces 3 to 5 (`CUTTER_TARGETS`, `src/trials/targets.ts`).
Her sail table is generated. The jolly boat sails as the cutter with a drag. She has no targets for
turning or tacking, and none for running: the model blankets the fore lug instead of goose-winging. She
tacks and wears by the same manoeuvre code as a frigate. T41's `outOfIrons` waits 20 s head to wind
before her oars pull her round. Swamping exists only for a boat in tow (and the hoisting's dice).

Build:
1. **Going about in a boat** (a boat's own manoeuvre, or the shared one with a boat's figures): she
   comes through the wind in a few seconds. Her fore lug is held aback by hand to pay her head off, and
   an oar helps when she has little way. She can be taken aback and lose way for a moment. She never
   stops head to wind. Calibrate a tack time and a turning circle for a 25 ft lug boat, with ESTIMATE
   figures and their reasoning written into `docs/references/ships-boats.md` section 6. Default: a tack
   in 10 to 20 s, turning in two to three boat's lengths, and a wear about as quick.
2. **No waiting in irons.** `IRONS_OARS` (20 s) goes to the moment she has no way head to wind, or the
   case cannot arise because of part 1. Keep `outOfIrons` as the guard, and keep T41's tests.
3. **Running** (optional, say if you leave it): goose-winged lugs before the wind, so a boat running
   does not lose a sail's drive.
4. **The sea is her danger.** An open boat away under sail or oars in force 6 or more (default: from
   force 6; force 5 if she is running before a steep sea) has a chance to ship water and, by the
   hoisting's dice, to swamp. Her officer reefs, runs off or makes for the ship before that, and says so
   in his signal. A boat swamped loses her crew's work and may lose men. Each figure is a question with
   your default. Check the tow's swamping (T36) reads the same rule.
5. `help` and `docs/player/` (the boats' page), if what the player sees changes.

Tests: a boat tacks in under 20 s from close-hauled in force 2 to 5, and never sits head to wind with
no way for more than about 5 s. Replay the user's journal fixture (`test/fixtures/journals/t39-cutter-astern.jsonl`)
and the T41 tests. A boat away in force 7 is at risk; one in force 4 is not. Say which golden hashes and
first-command times move and why. Send the main session (`define-captain-chart-design`) a note when it
lands, and stop.

*Landed 2026-12-13 (balance, worktree `boat-handling`): parts 1, 2 and 4 in two landings; part 3 not built.*
- **Going about in seconds** (`src/crew/manoeuvres.ts`, boats only). With under three knots of way, two oars
  help her head round the way it is going: the bow oar pulled and the stroke backed, 1,200 N·m. That is
  `BOAT_OAR_MOMENT`, and it pulls her round no faster than 12° a second. It works in a tack's "helm's a-lee",
  "pay off" and "let draw", and in a wear's "up helm", "gybe" and "come to". Past head to wind the main lug is
  let fly, so it does not hold her head up, and the helm is shifted when she has sternway. In a gybe her lugs go
  across in one swing; eased at the sheets' rate they lay aback for 13 s and stopped her. Coming to, she is
  turned at her wearing rate (now 14° a second, was 8) until within 20° of her course, then steered by the wind.
  The helmsman's own approach was too slow for a boat; he is not touched.
- The figures measured (ESTIMATE, written into `ships-boats.md` section 6 with the reasoning):
  - **Tack:** 12 to 14 s in force 4 to 5, about 17 s in force 2 to 3 and in force 6 under two reefs. Timed
    from the helm going down until she lies within 10° of close-hauled on the new tack; the coxswain's "ready
    about" adds 5 s before it. It was 43 to 55 s in force 2 and 22 to 25 s in force 3.
  - **Wear:** 17 to 21 s in force 4 to 6, 29 to 35 s in force 2 to 3 (it was 34 to 52 s). Not as quick as a
    tack: she turns through about 236° against a tack's 124°, and the water's resistance to her turning holds her
    to 6 or 7° a second at no way, even with the oars (question 2).
  - **Turning circle:** 2.3 to 2.8 of her lengths across, hard over (unchanged: her rudder's).
  - **In irons:** she never lies head to wind with no way and her head not coming round for more than 5 s.
  `test/crew/boat-going-about.test.ts`: red first for the tack and the wear. The circle test already passed on
  main and is a guard.
- **No waiting in irons**: `IRONS_OARS` is 3 s, not 20 (T41's question 4 is superseded). `outOfIrons` is kept as
  the guard, and T41's tests pass. New: the cutter and the jolly boat put head to wind with no way are out in
  under 20 s (red at 20 and 23.5 s first). The journal fixture (`test/cli/boat-passes-astern.test.ts`) is now
  watched every half second, and checks that she never lies in irons under sail for over 5 s. It passes.
- **Three old tests changed their meaning** (`test/crew/boat-manoeuvres.test.ts`). Under double-reefed lugs in
  force 6, under the fore lug alone, and with no way on her, the cutter used to miss stays and wear round. Now
  her oars take her through the wind and she tacks, which is the user's point. The tests now say so.
- **The sea** (`seaRisk`, `meetTheSea` and `swampBoat` in `src/orders/boat-officer.ts`; ESTIMATE, section 6):
  - A boat away is at risk from force 6, or from force 5 running before the sea (the wind within 45° of her
    stern). An empty boat in tow is at risk from force 5. T36's tow swamping now reads this same rule; its
    figure is unchanged.
  - While she is at risk the hoisting's dice are thrown once each half hour: one in ten in force 5, one in
    three in force 6 or more.
  - Her officer acts first. At risk by the mean wind, he gives up his errand, makes for the ship as on a
    recall, and hoists a new signal in the boat's book, 71: "too much sea for the boat: I am returning to
    you". The signal midshipman reads it.
  - Swamped, she loses her errand and lies bailing for 300 s, held by her oars. Each of her people is lost at
    1 in 20, counted with the ship's killed. Then she comes back. The lookout: "The cutter's swamped, sir! Her
    people are bailing her out. One man is lost."
  - `test/orders/boat-sea.test.ts`, red first: the rule; force 7 sends her back with signal 71, while force 4
    does not; the swamping's effects; kept away in force 7 she swamps within 3 h, in force 4 never.
- **Part 3, goose-winged lugs running, not built.** The lugs are standing lugs, sheeted to leeward by the trim
  model (`leeSheets`), and the fore lug is blanketed running. Goose-winging means a sail sheeted to windward in
  `src/sailing/trim.ts` and the step's blanketing, which also touches `step.ts`, and the cutter's sail table
  would need regenerating. Left for a ticket of its own (question 5).
- Golden 15 of 15 unchanged in both landings: no fixed order sends a boat about or into force 6. The
  first-command demos, strategies and real damage, working up, and every boat test pass.
- Help (`boats`): one line for going about and one for the sea; the tackles bullet was cut to one line to keep
  the topic within 45 lines (the guide keeps the detail). `docs/player/boats.md`: "Going about, and never in
  irons" and "The sea is her danger".

Questions, each with the default taken:
1. The tack is timed from the helm going down, not from the order: about 5 s of "ready about" comes first, so 17
   to 22 s from the order in force 2 to 3. Default: so, the usual measure of a tack.
2. A wear is not "about as quick" as a tack: 17 to 21 s in a breeze, 29 to 35 s in a light air, because she turns
   twice as far. More would need more oars or a stronger rudder than the class has. Default: left so.
3. The oars are two men's (1,200 N·m), used whenever she goes about with under three knots. Default: so. A smart
   or poor crew scales it by their handling.
4. Her officer gives up his errand at the first step the mean wind puts her at risk. He makes for the ship, even
   when his prize is nearer, and even when that means running before a force 5 sea. Default: so. He might instead
   lie to under a reef, or run for the prize.
5. Goose-winged lugs running (part 3) not built. Default: left for its own ticket.
6. Swamped: 300 s bailing, 1 man in 20 lost, the lost counted in "how many men have we lost?" with the killed,
   and her errand abandoned. Default: so.

### The paid re-record of 2026-12-13 (convoy-orders) (approved by the user, 2026-12-13)

The user approved one paid re-record (`./scripts/test.sh live`) on 2026-12-13 for the items queued in
`docs/review/rerecord-queue.md`: T33 (strike the spare topsails below), T37 (clear away and secure a
boat), T36 (the cutter towed astern), and anything else queued when it starts. Follow the queue's
"Before the run" steps and the 2026-12-11 run's pattern (its "Done" entry): add the verbs and kinds,
link the credentials folder (memory note), run it, mend the readings it shows wrong, make sure
`./scripts/test.sh command` is green offline, and move the items to "Done" with the scorecard.

**Done 2026-12-14** (worktree rerecord, on main at 800bf47; the user confirmed the run in that window before it
ran). Live: Jev right 365, asked 14, wrong 2; the model right 104, asked 5, wrong 1. Every new line was read
right. The three wrong lines were fair alternatives or too vague, and were dropped; nothing needed mending in
code. Offline afterwards: Jev and the model wrong 0. Details in `docs/review/rerecord-queue.md`, "Done".

## Underway (handed out 2026-12-12): the playtest's five faults

The user (2026-12-12): the five faults at the head of `docs/review/first-command-playtest.md` ("Worth
the user's time", items 1 to 5) are bugs to be mended before the UAT, by sessions working at once in
their own worktrees. Every one replays exactly: the game is seeded and `play.ts` keeps it as its
command log. The logs are in the `playtest` worktree, `.claude/worktrees/playtest/games/pt/`: copy one
into your own worktree's `games/` before replaying it (`npx tsx src/cli/play.ts look <log>`, or
`npm start -- --replay <log> --viz`), and do not end or change the `playtest` worktree.

For every ticket: first a failing test that plays the fault (a REPL or world test at the seed, cut down
to the fewest orders that show it), then the mend, then the tests beside it and `coord land`. These are
fixes, not rebalancing: the golden hashes may move where the fault was in the fixed orders, and the
landing summary says which and why. Each session sends the main session
(`define-captain-chart-design`) a note when its ticket lands, and stops. Questions with the default
taken go in the ticket's section here. Keep out of `src/sailing/step.ts`, `src/sailing/pitch.ts`,
`src/orders/world.ts` and `src/crew/helmsman.ts` (first-command's held task 5) unless the mend is
there; then keep the change small and say so in the summary.

### T19. The broadside silent after the chasers are shifted (engine-speed's session, worktree `guns-silent`)

Item 1. After "shift guns to the bow ports" only the chasers are out; "fire as they bear", "engage" and
"keep her on our beam" fire nothing from the broadside, and the first lieutenant never offers to run the
guns out (two chasers count as some). Seed 3 real: no gun fired from 10:47 to 14:06 while 90 of 121
fell, "run out the larboard guns" and "load the guns" acknowledged and nothing fired, the only word
"The guns are short-handed" (guess: too many men away in boats and parties). Mended: the broadside can
be run out and fought with the chasers shifted; the offer to run out counts the broadside; when guns
cannot be worked for want of men, the first lieutenant says so and what would free them. Owns the
guns, the quarter bill, the gun crews and `src/orders/chasers.ts`. T20 is mending "engage" beside it:
agree any change to `engageAnswer` in `src/cli/deck.ts` with that session.

Built 2026-12-12 (worktree `guns-silent`):
- The broadside counts apart from the chase guns (`wantedOut` in `src/orders/firing.ts`). With only the
  chasers out, "fire as they bear" and "engage" keep the chasers firing, and the first lieutenant asks
  "Only the bow chasers are run out, sir. Shall I run out the starboard guns?" (the side she would fight).
  Yes runs it out and it fires as it bears. `engageAnswer` was not touched: it reaches this through
  `fireAnswer` (agreed with T20). "Keep her on our beam" gives no order to fire, as before.
- The seed 3 silence was not parties or boats: shot had struck the gun crews themselves, all but the bow
  pair under half, and "I'm making up the crews" was words only. Now, at quarters, the first lieutenant
  makes up each crew fallen under half by its losses (`makeUpCrews`, `src/orders/rulings.ts`), from crews
  that can no longer work a gun and then from the hands to spare (a third of the sail trimmers, held as
  the work party `gun-crews`). Men drawn to a crew can be struck there. A crew thinned by a work party the
  captain ordered (the pumps) is left as it is.
- With no men left to make one up, he says which guns are silent and what would free men, once each time
  more fall silent: "The number five, six and eight guns can't be worked, sir: I've no more hands to make
  up their crews. Securing the pumps would give me seven." (or "Only men from the sails or the marines
  would man them."). "How many guns can we work?" and "why are the guns not firing?" are read as the
  question about the guns, whose answer says how many cannot be worked.
- Seed 3's log played again: he names the silent guns at 11:31, and the Vigilante strikes at 13:18.
  Golden unchanged.

Questions, each with the default taken:
1. (The playtest's question 4.) Should "fire as they bear" and "engage" run the broadside out of
   themselves when only the chasers are out? Default: no. The first lieutenant asks, as he does when no
   gun is out, and the chasers fire meanwhile.
2. Which men make up the crews? Default: the men of crews that can no longer work a gun, then the hands
   to spare; not the marines and not the sail trimmers' working hands. There is no order to send more
   hands from the sails or the marines to the guns. A new order needs the parser's whole stack and a
   paid re-record, so he only names it as what would free men. Should there be one ("man the guns")?
3. Which crews first? Default (ESTIMATE): those with most men left, then the forward ones. A crew that
   cannot be brought to half gives its men to the others.
4. The words on silent guns are told under real damage only, where findings are told. Under the umpires
   the crews are made up all the same, and "how are the guns?" names the silent ones.

### T20. "Engage" and the master's offers in action, and "lay the Vigilante aboard" (first-command's session, new worktree `close-fixes` off main)

Item 5 and the first half of item 4. (a) After the Vigilante struck, "engage the Furet" with her 2 cables
off left the master on "engage Vigilante", hove to astern of the struck brig, while the Furet raked us
(seed 1 real, `s1demo-1052.jsonl`); an engage order on a new ship replaces the old, and a struck ship is
no target. (b) "Yes" to his offer to alter course to dodge a rake ends the engagement ("you have the
ship"): the dodge is a step within it, and the close order resumes (station keeping likewise, seed 2).
(c) "keep the Vigilante on our beam" chose her far beam and we were raked from astern (seed 2, 10:02).
(d) "cross her stern and rake her" reported "We've crossed Vigilante's stern" with her 1 to 3 cables
ahead and no gun fired (seed 5 real, 09:47 and 09:57; pictures `s5r.095031.png`, `s5r.101131.png`).
(e) "lay the Vigilante aboard" answers "unknown sail plan "fore lug and mizzen"" and leaves an order no
one steers by (seed 1 real, `s1demo-1224.jsonl`, `s1demo-1306.jsonl`): the hail names a chasse-marée's
sails for a brig. The held branch `worktree-first-command` (task 5) is left as it is.

Built (2026-12-12), each with a test that plays the fault, red first:

- (a) `test/orders/engage-struck.test.ts`. Engage on a ship within reach, while the master cons a station
  or a chase on another ship, now becomes a station on the new ship's beam, on the side we are on, at the
  present range held between one and two cables (`engageAnswer`, `src/cli/deck.ts`, agreed with T19). The
  captain at the helm still gets "fire as they bear" alone. A struck or taken ship named is refused ("Vigilante has
  struck, sir."). When the ship the master is engaging, holding the gauge of or raking strikes, he leaves off and
  the helm is the captain's (`leaveOffStruck` in `src/orders/convoy.ts`, event `EngagedStruck`).
- (b) `test/cli/dodge-rake.test.ts`. Yes to the rake-coming offer while the master cons a station sets
  `StationTask.dodge` (`dodgeWithin`, `src/crew/station.ts`): he steers the offered heading for `DODGE_S`
  (60 s), the sail as it is, then takes up the station again. With no station, the turn is the captain's
  course as before.
- (d) In `test/orders/close-orders.test.ts`. The rake is done only after the master has turned across her wake
  (`rake.across`). Before that, if she turns so that we lie on her other side, `rake.from` changes to that side
  and he works up on that quarter (`followChase`, `src/orders/chase.ts`). In seed 5 she turned through 140
  degrees, from 150 to 291, which met the old test 650 m off.
- (e) In `test/orders/board-prize.test.ts`. `steadySail(cls)` in `src/orders/board-prize.ts` replaces
  `STEADY_SAIL`: fore lug and mizzen where the class has it, close-reefed topsails for a square-rigger, else the
  least sail on her ladder short of bare poles. The hail's words name the same.
- Golden: all 15 hashes unchanged. Nothing in `step.ts`, `pitch.ts`, `world.ts` or `helmsman.ts`.

Found, not mended (c). The side was right: the master chose the Vigilante's starboard beam, the side we were
on. Replaying `fight/s2u.jsonl` to 09:59 (with real damage, as the log does not record the umpires the
playtest used), the fore braces were cut until t=7494. With the fore yards braced square for running, she
could not come up from a run (head 356, wind from 202) toward close-hauled at about 265, with the helm hard over
for five minutes and her stern to the Vigilante. Once the braces were spliced she came up to 280 within a minute
and kept the station. A guard keeping our bow and stern off her while in her broadside's arc was tried and
changed nothing in the replay, so it was not landed.

Questions, each with the default taken:

1. (c) Should the master, with a mast's braces cut, let fly that mast's sheets (or otherwise unbalance the sail)
   so she will come up, or tell the captain she will not answer? Default: left as it is for now, as cut braces
   are the balance session's work (`src/crew/balance.ts`); the captain sees it in the damage report.
2. (b) Is a minute right for the dodge, or should he hold the turn until she no longer threatens to rake?
   Default: one minute, the time the offer speaks of ("within the minute").
3. (b) The dodge applies to a station or a close the master cons. A rake order (a chase) answered yes still
   becomes the captain's course. Default: left so, as the rake is itself a turn across her.
4. (a) Engaging a new ship within reach, should he close to two cables if she is farther, or keep the range
   she is at? Default: the range she is at, held between one and two cables.

### T21. Laying a prize aboard stalls for two hours (the balance session, in the root folder, new worktree `lay-aboard-stall`) *Landed 2026-12-12 (a812a45).*

The second half of item 4. Seed 5 real (`fight/s5r.jsonl` from 11:53): "lay the Marie-Jeanne aboard"
never got alongside before the fog. The master was under close-reefed topsails in force 3, missed stays
twice, "She's lain ten minutes in irons, sir" twice, then at 45 yards "We'll overrun Marie-Jeanne, sir,
even with every sail spilled"; the same order from hove to went straight into irons (11:31). Find why
he is close-reefed in force 3 (the balance work's reefed steps and the refit are the first places to
look) and why the close work fails, and mend it: he lays a struck merchant aboard in force 3 in the time
the hoy takes. T20 owns the hail and the sail plan's name; agree any change to `src/crew/alongside.ts`
with that session.

*Landed 2026-12-12 (balance, worktree `lay-aboard-stall`).* Two faults, neither in the balance or the refit:
- **She was never hailed.** "lay the Marie-Jeanne aboard" came at 11:53:32, as the Sainte-Anne's prize crew
  had just gone across (her boarding in its "across" phase, cast off the next step). The hail to keep a
  course under a little sail was skipped whenever any boarding was in hand, so the Marie-Jeanne lay under
  bare poles with the wind on her quarter at half a knot. The master's close work matches her course and
  speed; running free, our square sails cannot be spilled down to half a knot, so he overran her, circled,
  beat back to her quarter, missed stays and lay in irons. The close-reefed topsails were his "shortening
  sail not to overrun her". Now she is hailed unless she herself is the one being boarded
  (`src/orders/orders.ts`, case `lay-aboard`). Replayed, she is alongside at 12:22 and taken at 12:24.
- **Going about from rest.** From hove to at 11:31 (the logged "lay the Sainte-Anne aboard"; no separate log
  was kept for the Marie-Jeanne there) he tacked her at once with 0.1 knot of way and she lay in irons. The
  chase did not pass her class to the pilot, so he could not judge whether she would stay
  (`goAbout`); now it does, and from rest he wears her (`src/crew/alongside.ts`, one line, agreed with T20).
- Tests: `test/orders/lay-aboard-after-cast-off.test.ts`, `test/crew/alongside-from-rest.test.ts`. Golden
  unchanged.

**Question for the user, default taken:** "in the time the hoy takes" is not met as such. Hailed, she runs at
about two and a half knots with the wind on her quarter; in force 3 the brig closes her by the stern chase at
a knot and a half more, so from eight cables it took 29 minutes (from hove to at 11:31, 21), against the
hoy's 13 to 14 minutes for a frigate at six knots. The default is to leave it: the stern chase is the
master's normal way and par is measured by it. A quicker way would be to hail her to heave to rather than
run, and range up on her lee side; say if you want that.

### T22. Escorts never board a beaten sloop (convoy-orders, `coord sync` first) *Landed 2026-12-12 (61b9100).*

Item 2. The "taken" ending (the letter from Brest, the court martial) was reached in no game. Seed 6
umpires (`beaten/g2.jsonl`): "bearing down on us ... she takes us for beaten" at 08:59, then the escorts
lay 4 to 5 cables off for an hour; "The umpires rule us beaten" at 10:23 with the Vigilante half a cable
off, and she drew off to 13 to 15 cables. Seed 5 real: "bearing down" 10:17, then "Vigilante has the
heels of us" by 11:09. Seed 3 real: 90 of 121 down and no escort came. Guess, unconfirmed: her duty to
keep within half a mile of her merchants wins over boarding. Mended: an escort that presses a beaten
sloop closes and boards her when her captain's character and his merchants' safety allow, and the taken
ending is reached in a test.

*Landed (2026-12-12).* The nearest escort that knows the sloop lays a beaten sloop aboard. An eager captain does it
at once; a careful one after five minutes. The other escort keeps to the merchants. A test reaches the taken ending
from six cables, in the world and through the REPL (`test/orders/escorts-board.test.ts`). The cause: a pressing
captain's plans and his haul-off reflex kept him outside the cable that "taken" needs, and a captain whose enemy was
ruled beaten stood down, as in the sham fight. Golden unchanged. Questions, each with the default taken:
1. **The player cannot strike.** "Haul down our colours" is refused ("the game gives none"), and "we surrender" is
   not understood. A player who means to give up must wait to be beaten. Default: not built, because a new order
   needs a Jev verb and a model kind before the next paid run. Should "strike our colours" be an order, with the
   nearest escort boarding at once?
2. **A slack sloop is pressed, not boarded.** Boarding needs her beaten: three in five down, six feet in the well,
   or unmanageable. Replayed on today's main, seed 6 (`beaten/g2.jsonl`) has 55 of 121 down at 10:44 and her guns
   silent. That is slack, not beaten, so the escorts press her and stay 5 to 12 cables off; nobody boards.
   Default as built. Should a sloop silent long enough be boarded too?
3. **The lines are ESTIMATES:** a careful captain waits five minutes, an eager one none; only the nearest escort
   boards.

### T23. The game stuck in a collision, and our own boats and prizes run down unwarned (the playtest session, new worktree `collision-stuck`) *Landed 2026-12-12.*

Item 3. Seed 6 real, `s6b-stuck.jsonl` (09:27): after "We've run down the Deux Frères, sir, fair on the
stem!" every `resume`, `next` and order came back at 09:27 with "We've struck the Deux Frères with the
starboard bow, sir", the clock moving half a second; only "autopause off" got her clear. Mended: a
contact that goes on is reported once (and again only when it changes), and the game runs on under the
normal auto-pause. Then the warnings: the Deux Frères lay half a cable ahead for five minutes with no
word; our jolly boat was run down in seeds 1 and 2, and "intercept the Deux Frères" ran down the struck
Marie-Jeanne a cable ahead (seed 6 umpires, 08:35) with "No damage to report" after. The master (or the
officer of the watch) warns of a vessel standing into our path, our own boats and prizes included, and
the chase and intercept steer round a vessel in the way.

*Landed (2026-12-12).* Three mends, each with a test that played the fault first (`test/orders/collision-watch.test.ts`):
- **Told once.** A vessel we touch and keep touching (run down and pushed along under the bows, or rubbing down the
  side) is told of at the first touch, which stops the game, and then not again while she rubs. She is told of
  again, and stops the game again, after lying clear of us for 20 seconds, or at a hard blow (over a knot and a
  half). This is the rule that already held for a vessel meant to be close (`alongside-by-hand.md`, A8), now held
  for every vessel. In the playtest's position, half a cable astern of the Deux Frères under plain sail, the game
  stopped 21 times in 400 seconds; it now stops four times: the cry a minute before, the run-down, and twice more
  when she touches again after lying clear of us for 20 seconds or more. Replayed, `s6b-stuck.jsonl` runs on past
  09:27.
- **The cry comes in time.** The officer of the watch's "close aboard ... her course will touch it" was timed by
  when the two centres would pass closest. Overtaking a vessel slowly, the bow meets her stern minutes before
  that, so the cry came half a second before the blow, or not at all. It is now timed by when the hulls meet, and
  comes 45 seconds before, as it does for a vessel crossing. Our own boats and prizes have it like any vessel.
- **Steering round.** Making for or intercepting a vessel, the master passes clear (40 m off her hull) of any other
  vessel his track would touch, on the side his track already passes her; a boat sent to take possession does the
  same, her own ship included (`src/orders/clear-way.ts`). Replayed, the seed 1 and seed 2 jolly boats and the
  seed 6 Marie-Jeanne are no longer run down.

Golden unchanged. The held file `src/orders/world.ts` has two small changes: the rubbing rule in `meantTouches`
applied to every vessel, and the close-quarters cry asking the reckoning for the hulls' meeting time. Questions,
each with the default taken:
1. **"Again only when it changes"** is read as: after 20 seconds clear, or a hard blow. A change of the part
   touched (the stem, then the starboard side, then the quarter) is not told. Should it be?
2. **No harm from a collision.** "No damage to report" after running down the Marie-Jeanne is true to the model:
   a touch does no damage to either hull or rig, whatever the speed. Default: left so; harm from collisions would
   be its own piece of work. Should it be?
3. **Our boats returning to the ship,** and boats leading on a course of turning points, do not steer round other
   vessels: only a boat going to a prize does. Default: as built, because a boat coming alongside means to touch.
4. **The lines are ESTIMATES:** 40 m clear of her hull, looking four minutes ahead, 20 seconds clear before a
   touch is news again.

### T24. The prizes and the boats (convoy-orders, after T22) *Landed 2026-12-12.*

Items 9 and 10 of `docs/review/first-command-playtest.md`, with the smaller faults of the same kind in
its later sections (prizes still listed as "struck" once ours; our jolly boat in tow of a prize sighted
as a strange sail; the letter's "sent in under a prize crew" when none was sent). In short: an escort
retakes a prize under our guns, though the guide says she tries only out of their reach (seed 3 real,
09:06 to 09:10); a prize hove to by our signal stays hove to while the escorts come for her, against her
prize master's standing orders (seed 6 umpires, 09:27 to 10:01); "signal her to close" leaves her 1.5 to
11 cables off, too far for a tow; "Mr Lisle" takes two boats and boards a prize while miles off; "the
cutter is lying by her prize" when she is not; the jolly boat blamed for the cutter's signal. Test-first,
as T19 to T23.

*Landed (2026-12-12).* Each fault has a test that failed first. The tests are set up from the playtest's
scenes, not by replaying its logs: the logs diverge on today's main within minutes.
- **Retaken under our guns.** An escort no longer tries for a prize within the sloop's long reach, and
  gives one up when the sloop brings it within three quarters of that reach (`retake.ts`).
- **Hove to by our signal.** The standing orders hold under "heave to": an armed enemy within two miles,
  she bears away, and lies to again once clear (`prizes.ts`).
- **"Close".** She now lies within three quarters of a cable, inside the cable and a half a hawser is
  passed at.
- **Mr Lisle in two places.** Each boat's officer is named for his own boat: the jolly boat's is the
  master's mate. With Mr Lisle away, the ship's own prize crew goes under the master's mate, and with
  both away under a midshipman. The first lieutenant names the boat that is free when a merchant
  strikes, not the cutter in tow (`boats.ts` `boatToSend`, `shipPrizeOfficer`).
- **"Lying by her prize".** `status` names the prize, and says how far off she is once she has sailed
  away.
- **The jolly boat blamed.** A recall or possession signal carries the boat it is for
  (`Hoist.boat`). Only she answers it, and the signal midshipman names only her.
- **Prizes listed as struck.** A prize taken is "our prize", and our boats are "ours".
- **The jolly boat sighted as a strange sail.** Every boat of ours afloat is known by name, not only
  the cutter.
- **The letter.** "Sent in under a prize crew" only for a prize signalled to a port; the rest "are in
  company". The letter from Brest likewise.
- **Slow to reach a prize to windward** (item 10's first fault). Boats were never rowed. Now a boat
  pulls under oars when her prize lies within four cables and within 50 degrees of the wind's eye.

Golden unchanged. Questions, each with the default taken:
1. **Oars only to windward.** Pulling every short distance was tried first. It took the demo's
   Marie-Jeanne six minutes sooner, and the demo then lost the Furet: the sloop lost 59 men and her guns
   fell silent at 135 m. The seed 1 demo is that close to the edge. Default: a boat pulls only when she
   cannot fetch under sail, within 50 degrees of the wind's eye (a lugsail lies about 56). Should boats
   pull every short distance? The demo would need setting again.
2. **The oars' figures are ESTIMATES:** the cutter 3 knots, the jolly boat 2.5, up to two fifths lost
   pulling into a fresh breeze, from four cables.
3. **A midshipman, unnamed,** leads the ship's own prize crew when Mr Lisle and the master's mate are both
   away. Should the Pelican's people name one?
4. **The jolly boat flies the cutter's pendant.** Only the boat named answers now, but the flags are the
   same. Default: the same flags. Should each boat have a pendant of her own?
5. **"Close" stood away (seed 4 real).** Replayed on today's main, the Marie-Jeanne closed from 2.5 miles
   at 3 to 5 knots while we made under a knot. The 38 minutes were the distance, not standing away.
   Unchanged, apart from the nearer station of the third point above.

### T25. `resume` at a question declines it (the main session, worktree `tickets`) *Landed 2026-12-12.*

The user chose to keep `resume` a no, with every plain no naming what is declined (decisions.md).

Item 12 of the playtest report: typed at a yes/no question, `resume` drops the question as a no with a
bare "Aye aye, sir", though the help says to answer the flag with resume to carry on.

### T26. Hauling off to refit: the con, the intentions and an enemy closing (the balance session, worktree `refit-con`)

Item 8. Seed 3 real (`chase/s3.jsonl`, "haul off and refit" at 10:09:42). *Landed 2026-12-12 (balance).*
- **The con.** An active refit order is the master's work for both the helm and the sails (`src/orders/con.ts`,
  `ConWork` "refit"). "what are your intentions?" and "who has the con?" say "I have the ship, sir. I intend to
  stand away from Furet out of her reach, then heave to and refit", and hove to "lie to while the new sails are
  bent and the rigging knotted, and report her refitted" (`src/present/con.ts`). Refitted, the ship is the
  captain's again. On main the order's reply no longer says "you have the ship": he was keeping station on
  the Furet, so he keeps it, and says only that he leaves off the station.
- **The turn away ordered every step.** With the wheel shot away (10:13) the wear stalled at "up helm", and the
  refit's step began it again every half second: 134 "Hands wear ship!" in a minute. It now orders no turn
  while one is in hand (`src/orders/refit.ts`).
- **An enemy within reach.** Two findings of the master's (`src/orders/officers.ts`, `refittingChecks`): hove to,
  a foe he can see within her long reach: "Circe's within reach of us, sir, four cables off. Shall I stand away
  out of her reach?" (yes gives the refit order again, and not clear of her he stands away; the bending goes
  on); standing away five minutes and still within her reach: "Vigilante's keeping within reach of us, sir:
  I'll not get clear of her to refit while she follows", once, whichever escort is nearest.
- Replayed on main, the escorts never let her get clear in this game: she never heaves to, and he says so at
  10:14. (The playtest's game, on an older main, did heave to and refit by 10:47.)
- Tests: `test/orders/refit-con.test.ts`; `findings.test.ts` lists the two kinds. The guide's refit paragraph says
  the same (`docs/player/first-command.md`).

Questions, each with the default taken:
1. Hove to, an enemy within reach: should he stand away of himself rather than ask? Default: he asks, as a
   danger the captain decides; it is raised at once (no grace).
2. Not getting clear: should he offer to give up the refit (the ship back to the captain)? Default: he says so
   and offers nothing; the captain can belay the order or fight. No order to give up a refit exists apart from
   belay.
3. "Within reach" is her long guns' reach (`reachOf(cls).long`), and "following" five minutes of standing away.
   Default: those figures.

T20's question 1 (cut fore braces kept her stern to the Vigilante, seed 2): the balance work does not cover it.
It acts only on sails split or carried away (`damageAloft`), and only steady on a course with no station,
speed or manoeuvre in hand; cut braces leave the yards as they were braced, which it does not see, and in
seed 2 the master was keeping station. A mend would be a new step (let fly the sheets of the mast whose braces
are cut so she comes up, or tell the captain she will not answer); nothing built.

### T27. One name for each vessel; reading gaps (engine-speed's session, worktree `names`)

Item 11 of `docs/review/first-command-playtest.md` and its "Reading gaps". The Jeune Adèle had two or three
names ("a strange sail", "the lugger", "a chasse-marée", "Jeune Adèle" before she was sighted), her strike
was told twice, and orders by her name were not read. Mended: one name for each vessel at each stage of
sighting, the same from every officer, by what the ship knows; nothing told of a vessel never sighted; her
strike told once; orders by her name read once it is known. Reading gaps for orders that exist, offline.

Built 2026-12-12:
- `nameOf` (`src/orders/known.ts`) follows the stages: the strange sail, her rig, then her kind once her
  force is made out ("the chasse-marée", "the brig-sloop"). Each stage's report names her as she was before
  it ("The lugger is a chasse-marée"). The convoy's events (`MerchantRuns`, `MerchantStruck`, `PrizeTaken`
  and the rest) name her by our book through `spokenName`, and are not told at all of a vessel nobody aboard
  has sighted. So are the colours offers, "how many prizes have we?", "Escaped:" and the lay-aboard answer.
- Her name is read on her stern within two cables, seen from the deck (`NAME_READ`), or from her papers
  when she is taken, and told: "The chasse-marée is the Jeune Adèle, sir: I can read her name on her
  stern." / "The chasse-marée is ours, sir: her papers name her the Jeune Adèle." A vessel in sight that
  the lookout has not yet hailed is named as the deck sees her (her name within two cables).
- "Hauled down her colours" is not told of a vessel that has struck or is beaten: one strike report.
- Orders by her name: names are now keyed with accents folded (`nameKey` in `src/objects/objects.ts`). The
  key dropped "è" and "é", so "Jeune Adèle" never met "jeune adele", nor "chasse-marée" "chasse maree";
  her name only worked through her id.
- Our taken prizes are known by name when first seen, never hailed as a sail (T24 did the same for every
  boat of ours).
- A vessel out of sight is named in the order line however she was lost, so "make for the Sainte-Anne" gets
  "Sainte-Anne was last seen NE, …", as `docs/player/sight.md` promised. A name nobody aboard knows gets
  "I know of no vessel by that name, sir. Which vessel, …?" when only vessels are about (a trial's buoys
  keep "Which mark?").
- Reading gaps, read offline: "keep the Furet on our starboard beam" (station on her larboard beam);
  "port your helm" and "starboard your helm"; "what sail is she carrying?" (make-of with `sail`, the master
  adding "She is under topsails, sir."); a bare "Vigilante" answering "Which vessel, sir?" completes the
  order asked about (`completeClarified` in `src/cli/session.ts`). Lexicon and fixture lines only, with no
  Jev or model lines, which would need a paid re-record.
- Golden unchanged. Tests: `test/orders/one-name.test.ts`, `test/command/reading-gaps.test.ts`; the stages
  and thick-weather tests now expect "the brig-sloop" after her force is made out, and T24's possession test
  "The strange sail is ours, sir: her papers name her the Marie-Jeanne" (its scene keeps the convoy out of
  sight until she is put beside us).

Questions, each with the default taken:
1. When is her name known? Default (ESTIMATE): read on her stern within two cables from the deck, or from
   her papers when taken. Not by hailing her, and not from the captain's briefing: the help lists the
   convoy's names, but nothing says which sail is which.
2. "Port your helm": default, as in 1796, the tiller to port, so her head goes a point to starboard
   ("starboard your helm", a point to port), a point as for a bare "luff". The modern meaning is the reverse.
   Which should the game take?
3. After her force is made out she is "the chasse-marée" or "the brig-sloop", and still answers to her rig
   word. Default: so.

New orders in the reading gaps, not built (waiting for the user): "we surrender", "man the guns", "answer the
private signal", "how far can we see?", "where is the fog bank?", "tell the prizes to stay out of range of
the escorts". T19 already reads "how many guns can we work?" and "why are the guns not firing?".
### T28. The master's sail words and the status (the balance session)

From `docs/review/first-command-playtest.md`, "Officers silent, wrong or repeating themselves" and "The
ships doing something odd". "I must make sail to keep pace with Vigilante, sir: all sail." 14 times in 15
minutes while under all sail (seed 5, 11:31 to 11:46; about 10 on seed 4), then "...: all plain sail" each
minute (less sail, not more); "I make Vigilante three and three quarters knots" and "I must shorten sail
not to overrun Vigilante" in one minute (seed 5, 11:00). All sail, studding sails included, set on a
mainmast the carpenter says "wants fishing before she carries much sail" (seed 1, 10:55; seed 3). "Hove
to, sir." with 2 knots on and the wind on the quarter (seed 3, 08:47); hove to astern of the struck
Vigilante and drifting to half a cable of her (seed 1). The crew status "wearing: come to" twenty minutes
after the wear (seed 6 umpires). The point of sail flipping between "running before the wind" and
"sailing large" at the same wind; "all plain sail" shown with three sails shot away.

*Landed 2026-12-12 (balance, worktree `sail-words`).* The playtest's logs replayed whole on today's main (seeds 1,
3, 4 and 5 real; seed 6 and 2 umpires), item by item:
- **"I must make sail to keep pace ... all sail" every minute:** not reproduced. On main it comes once per change of
  sail (one to three times a game). Left: in seed 3 (12:28 to 14:04) he hunts slowly between "plain sail" and "all
  plain sail" every 10 to 30 minutes, keeping the Vigilante's speed.
- **"I make Vigilante three and three quarters knots" with "I must shorten sail not to overrun her":** left as it is.
  The two agree: she is slower than we are under the sail we carry, so he shortens it.
- **All sail on a mainmast that wants fishing:** mended. With a mast wounded and not fished he sets nothing above its
  topsail and no studding sail from it, in every choice of sail that is his (`spareWounded`, `src/orders/judgement.ts`):
  all the sail she can carry, a speed or a station, his offers of more sail. A mast wounded or fished is a change of
  conditions, so he judges the sail again at once (`src/orders/officers.ts`). The captain's own sail orders are his to give.
- **"Hove to, sir." with two knots on and the wind on the quarter:** mended. Heaving to from running, she counted as hove
  to as soon as her way fell under a metre a second, before she had come up. Now she must also have the wind forward of
  her beam (`src/crew/manoeuvres.ts`). The master heaving to astern of the struck Vigilante (seed 1) was T20's: he now
  leaves off a ship that strikes.
- **"wearing: come to" for twenty minutes:** not reproduced, but a wear ended only when she lay within ten degrees of her
  new wind, steady; a ship that could not (damaged aloft, griping) stayed in it for good. Now after three minutes coming
  to she is as round as she will be (`src/crew/manoeuvres.ts`).
- **The point of sail:** mended. Off the wind it goes by the wind's bearing to the nearest point, as the wind's words
  do: on the beam, abeam; abaft it to two points on the quarter, sailing large; a point on the quarter or right
  astern, running (`pointOfSail`, `src/present/view.ts`). "All plain sail" with sails shot away now says which:
  "all plain sail but the fore topsail", or "but three sails".
- Tests: `test/present/status-words.test.ts`, `test/crew/come-to.test.ts`, `test/orders/hove-to-off-the-wind.test.ts`,
  `test/orders/wounded-mast-sail.test.ts`. The straight fight in `first-command-strategies.test.ts` moved from seed 7
  to seed 4: with the mast spared it is lost at 1, 3 and 7 and won at 2 and 4 (its comment says the result is chance).
- Golden: every scenario's printed status moves where the point of sail's words changed. With the words held, only
  `first-command`'s frames move (a wear in its fixed orders now ends coming to); its printed lines agree.

Questions, each with the default taken:
1. The master spares a wounded mast as soon as it is hit, before the carpenter reports it. Default: as soon as it is
   hit; he sees the shot strike.
2. Hove to still means under a metre a second (nearly two knots) once the wind is forward of the beam. Should it be
   less, a knot? Default: left; lowering it changes every heave-to and par.
3. The hunt between two plans keeping a vessel's speed (every 10 to 30 minutes, seed 3): leave it? Default: left; it is
   the speed keeper's ladder, and it says each change once.

### T29. The pictures (captains-view)

From the report's "Pictures wrong": two men at the captain's shoulder in every deck picture, clipped huge,
and an officer on the centre line (check whether T17's rebuilt figures still do it); a patch of sea drawn
on the deck in the waist (`s1demo.094013.deck.png`); the deck clock reading time since daybreak, not the
ship's time; deck labels for a hidden vessel at the top edge ("Deux Frères 0 cables"), clipped at the right
edge, and overlapping; the god view's names, colours and beliefs unreadable in close action; "British
colours (false)" on our own prizes in the god view. The pictures are in the playtest worktree's `games/pt/`.

*Landed 2026-12-12; what was done is in `the-deck-drawn.md`, "The playtest's pictures mended".*
Questions, with the default taken:

- **How much room the captain keeps:** 2.5 m. Men at 2.5 m still stand large in the picture beside
  the line ahead, as they would on a brig's crowded quarterdeck at quarters. Default: 2.5 m; more
  would move the after guns' crews well away from their guns.
- **The god view's own ship's words** ("reckoned", the order in hand, the colours under her) are
  still drawn where they always were, apart from the layout, and can touch a vessel's name close
  under her quarter. Default: left; the vessels' words and the watch's figures are laid out.
- **The deck's browser tests** (`./scripts/test.sh deck`) pass, 15 of 15. Under a load of 45 the
  graphics bench's 1.2 s cases caught no frame at under one frame a second, and failed with or
  without this change: they are sensitive to a loaded machine.
- **Two of the god view's browser tests failed** (`./scripts/test.sh viz`), both stale: an event's
  title begins with its speaker since 1b09626, and the test's seek was left in force when that
  failed, so the ghost test read the page at the old time (642 s instead of 120). Mended in
  `test/viz/e2e.test.ts`: the speaker allowed, and the return to live in a `finally`. 22 of 22 pass.
- **The sea on the deck** could not be made to appear again in a replay (the playtest's picture had
  2° of heel and a wave at the right moment); the mended shader was proved by hiding our hull and
  seeing the water cut to her shape.
- **Fog** (the report's item 7, "no fog anywhere") is not a picture fault: the level has no fog
  bank in it. Left to whoever has the level.

### T30. The reports, the losses and the letter (first-command's session) *Landed 2026-12-12.*

From the report's "Officers silent, wrong or repeating themselves". "Our guns have been silent" while
they fired (seeds 1, 2, 4, 5), and the guide's rule for slack missing the escort's own fire and using the
carronades' reach (`src/orders/press.ts`, `docs/player/first-command.md`). "She'll bear on our starboard
side in two minutes" every three minutes, naming no vessel, with no order to fire, and contradicting
"Larboard guns bear" in the same minute. The losses: no count after the surgeon gave one; the surgeon
counting while men still fall; a line said twice; words and figures mixed. Under the umpires an empty
damage report and "We've lost no men" with ten ruled out; the umpire's lines not saying whose ship. The
vessels list (prizes still "struck", ships lost to sight not named, a capital "A" mid-list). Our jolly
boat in tow sighted as a stranger ("The boat is a boat"). The well "holding steady" as it rises; one shot
hole in the status against the carpenter's three. Reports out of order. The guns holding for a ship in the
line without a word. The wording list ("1.66 cables", "4 hours 32 minutes 42 seconds", "0 cables", "Deux
Frères's", the boom mainsail called the spanker, falling short at 0 to 3° of heel, "has the heels of us"
just after her fore lug went). The letter: "sent in under a prize crew" with none sent, "the fog came
down" when one of two was taken or the day ended by work done, "We exchanged fire" with no gun fired, no
mention of being ruled beaten or of 33 killed. The god view's certainty figure not updated. Items that are
the user's to judge (slack's rule itself, merchants under our guns) are left, with a note. T24
(convoy-orders) has the prizes' faults: leave those to it.

*Landed (2026-12-12), in three batches.* Each fault has a test that failed first, set up from the playtest's
logs where the fault needed a game, and from the state the log showed where a few lines would do.

- **Slack.** Our shots are noted on every step (`noteOurShots`, `src/orders/press.ts`). They were seen only
  on the convoy's look, one step in twenty, so "our guns have been silent" was said while they fired. The
  guide gives the rule as the code has it: the long guns' reach, and the escort must have fired on you.
- **The forecast.** "The Vigilante will bear on our larboard side in two minutes": it names her, is said once
  each time she comes round to bear (`GunReports.boreSince`, `WILL_BEAR_AGAIN`), and not while we turn faster
  than half a degree a second. That turn was the seed 3 contradiction: she was swinging as she hove to.
- **Guns bear on a struck prize.** `engaged()` leaves out struck and taken escorts (`src/orders/quarters.ts`).
- **The losses.** In action the first lieutenant gives the surgeon's last count ("and more are down since").
  The surgeon counts only when no armed enemy is within her long guns' reach (`actionOver`,
  `src/orders/damage.ts`). Men down in one report are said once, by the whole. Numbers in words to 99
  (`src/core/words.ts`), in the reports, the status and the letter.
- **The umpires.** The damage report gives holed canvas and the shot ruled into our side. "How many men have we
  lost?" gives the men ruled out of action. A ruling on her names her ("The Vigilante's mainstay ruled cut"),
  and a sheet is named by our own sail ("Our boom mainsail sheet").
- **The vessels list.** No capital mid-list. An escaped vessel still in sight is named once, as escaped. A
  vessel run out of sight in clear air is named under "Lost to sight". One lying close is "close aboard",
  not "0 cables".
- **The strange boat.** "The boat shows no guns, sir", not "The boat is a boat". Our jolly boat sighted as a
  stranger was T24's, already mended.
- **The well and the status.** The trend is judged by the inches read: two or more since the last sounding,
  gaining; one, rising slowly; none, holding steady. The status counts the holes the carpenter has found,
  and how many are plugged.
- **Reports out of order.** An escort alerted by an alarm our lookout has not yet seen: "I can't make out what
  has alarmed her." A merchant "stands on" is said a minute after the shot (`STOOD_ON_TELL`), and not if she
  has struck by then.
- **Wording.** The master closes "to 1.75 cables" (to the quarter cable, as the orders line says). Long repairs
  are given to the quarter hour ("four hours and a half"). Possessives: "the Deux Frères' pendant", by one
  `possessive()` in `src/core/words.ts`, used only where a noun follows (a `'s` meaning "is" or "has" is
  left). The boatswain does not report the sheet of a sail shot away. "Falling short" with the deck within
  four degrees of level: "she's at the edge of their reach, and they're laid as high as they'll go".
- **The letter.** "We exchanged fire" only if our guns fired; otherwise "The escort fired on the sloop". The
  escorts not boarded are named when only some were, and the fog is blamed only if the fog ended the day.
  With the umpires, the men they ruled out of action and their ruling the sloop beaten. The Admiral regrets a
  loss of a fifth of her people or more. "sent in" was T24's.
- **The god view.** A master who knows us for an enemy is 0% sure we are French.

Findings, not mended:

- **The guns holding for a ship in the line (seed 5, 10:32).** The frames show only the French ships held
  fire in that game: the Furet for the Vigilante at 10:32, and later each for another. Our guns never held,
  so the first lieutenant rightly said nothing. The god view's "guns holding" line was the Furet's.

Questions, each with the default taken:

1. **The forecast with no order to fire.** "The Vigilante will bear … in two minutes" is still said cleared
   for action with no fire order, and with the guns not run out. Default: kept, as the words then say "and
   those guns are not run out", which is what the captain needs to hear.
2. **The surgeon's count.** He waits while an armed enemy is within her long guns' reach, however long the
   fight lasts; the first lieutenant's rough word stands in. Default: yes.
3. **"Has the heels of us" just after her fore lug went (seed 1).** Left. The master judges her speed by the
   watch's figure, which takes some minutes to show a loss of sail, and he says it once. Holding the line
   back until her figure is newer than her last loss of sail is the alternative.
4. **"Falling short" on a level deck.** Below 4° of tilt (`SMALL_HEEL`, ESTIMATE) the heel is not named.
   Default: 4°.
5. **"Stands on".** Said a minute after the shot (`STOOD_ON_TELL`, ESTIMATE). Default: a minute.
6. **A heavy loss.** The Admiral speaks of it from a fifth of her people killed, wounded or ruled out
   (`HEAVY_LOSS`, ESTIMATE, as the court martial's fifth). Default: a fifth.
7. **Slack's rule itself** is the user's to judge, and is left as it is.

### T31. The playtest harness (the playtest session) *Landed 2026-12-12.*

From the report's "The harness": `play.ts move` with pictures dies with "Invalid string length" past
about 13:50, because it writes every frame as one string (`recordingOf`; the frames file reached 524 MB);
`play.ts` has no `--damage` flag and the command log keeps no damage mode; moves past 11:00 take 40 to 60
seconds because each replays from 08:00 (a kept snapshot, if the game allows it without changing what is
played). Playwright missing from the main checkout's `node_modules`: say so in the ticket, do not run
`npm install` there (the user's call).

*Landed (2026-12-12).* Tests in `test/cli/play-harness.test.ts`, each run red first.
- **The pictures.** The frames are written to `<game>.frames.jsonl` one at a time as the game runs
  (`keepFramesTo` in `src/cli/picture.ts`), never as one string. The picture page is given a thinned copy of
  them (`pictureRecording`): at most 900 frames, evenly spaced, the first and last kept, and the events of a
  frame left out carried to the next one kept. Tried on the playtest's `chase/s4.jsonl` at 14:30: the frames
  file is 650 MB, the picture is taken, and thinning it takes about 5 seconds.
- **`--damage`.** `play.ts new <level> --damage umpires|real` keeps the mode in the game's header, and every
  move is played under it. The REPL's `record` keeps it too when the game was begun with `--damage`, and
  `--replay` plays under the mode its log names. A level's own mode (the first command is real) is not written.
- **Quicker moves.** After each move the session is kept beside the game (`<game>.snap`, about half a MB;
  `src/cli/keep.ts`), and the next move starts from it. It is used only for the exact log it was kept for, by
  the exact source of the game and the same Node; otherwise the game is replayed as before. A test proves a
  move from it is the same game, printed the same, as the move replayed, on the sham fight and the first
  command. On `chase/s4.jsonl` at 14:30: 103 s for the first move (replayed, with pictures), 2.7 s for a move
  from the snapshot without pictures, about 12 s with them.
- **Playwright** is missing from the main checkout's `node_modules`, so `play.ts` there says "No picture:
  Playwright is not installed". It is a dev dependency: `npm install` in the main checkout, then
  `npx playwright install chromium`, would bring it. Not run: the user's call. (The worktrees link the main
  checkout's `node_modules`, so they lack it too; the playtest used a copy installed in its scratchpad and
  found by `NODE_PATH`.)

Questions, each with the default taken:
1. **Any change to `src/` throws the snapshots away,** and the next move replays once. Default: so, as the
   only way to be sure the game is the one the log would play.
2. **The frames file still grows,** to 650 MB by 14:30. The god view's Open reads a recording as one string,
   so a file that size would fail there as it did here. Default: left; thinning it, or writing only from the
   last move, would lose the god view's full replay afterwards (`npm start -- --replay <game> --viz` does not
   need it). Should the frames file be thinned too?
3. **The picture's track is coarser** in a long game, one point in about 25 seconds at 14:30, and an event's
   mark is drawn where she was at the next frame kept. Default: as built.
4. **`--damage` given with `--replay`:** the log's own mode wins; `--damage` applies only to a log naming none.

## Underway (handed out 2026-12-12, overnight)

The user (2026-12-12, before going away for the night): work that needs little of them and neither
breaks nor rebalances the UAT of the first command they are about to do. Each session works through its
ticket, lands each green step, and sends the main session (`define-captain-chart-design`) a note when
done. Questions go to the main session by SendMessage; a session answers its own where a decision
already taken settles it, and writes the rest in its ticket's section here, with the default it took.
Nothing here is a paid run.

### T16. The engine made quicker, from profiles (new session, worktree `engine-speed`) *Landed 2026-12-12 (05a490a).*

Golden unchanged (15 scenarios); `./scripts/test.sh profile [case]` built. By medians on a loaded
machine: the bench's step about 1.8 times quicker, par 1.6 to 2, a sail-table ladder 3, the sham fight
1.4 to 1.6. `stepShip`'s and `stepWorld`'s own bodies are now the largest shares: the next step after
the UAT (the handoff log's T16 entry). **For the user:** the game passes golden under plain node
(Node 24's own type stripping), which would save tsx's wrapper, 3 to 5%; `npm start` is left on tsx.

The user: "more instrumentation for performance and then optimizing against the profiled data". The
second pass over the engine proposed on 2026-12-06 (the handoff log, "the test suite made quick"), now
led by measurement.

1. **Instrumentation first.** A tool kept in the repo (`./scripts/test.sh profile [case...]`, or a
   script beside `scripts/bench.ts`) that runs a world under the V8 profiler (`node --cpu-prof`) and
   prints the functions that cost most, by their own time and with what they call, as text a session
   can read. Its cases: the bench's, plus the first command (`first-command`, the convoy and escorts:
   the most ships in one world, in both `--damage umpires` and `--damage real`), the sham fight, and a
   sail-table ladder. Write it into `CLAUDE.md`'s Commands and the handoff log.
2. **Then the engine, by the profile's weight.** The 2026-12-06 list is a hint, not the plan: `presetSet`
   rebuilding every plan at each call, `sectionStress` searching the spars in a double loop each step,
   the rest of the trim search, `liftBrace`. Profile again after each change.
3. **The game must not change at all.** `./scripts/test.sh golden save` on main's engine before the
   first change, `golden check` after every one: every scenario's hash the same. No reordering of
   draws from the `Rng`, no change in the order of floating-point sums that moves a hash. No memo at a
   module's top level in `src/` (`test/architecture.test.ts`: a memo of a pure function is kept by
   object in a `WeakMap`). The sail tables must stay valid (`test/trials/sail-table.test.ts`).
4. **Keep out of first-command's held work** (the rudder's drag and pitch, task 5, on its branch until
   after the UAT): `src/sailing/step.ts`, `src/sailing/pitch.ts`, `src/orders/world.ts`,
   `src/crew/helmsman.ts`. If the profile puts real weight in one of them, write it down as the next
   step for after the UAT and go on with the rest.
5. **Then the tests,** if time is left: the small savings named in 2026-12-06 (the lieutenant corpus
   test running one scenario five times), and a look at the three allowances for a loaded machine.
6. **Measure honestly:** other sessions share the machine overnight. Give medians of several bench runs
   and the profile's shares, not one timing, and say what else was running. The handoff log gets the
   before and after.

### T17. The captain's view, overnight (captains-view)

The user: "more captain's view work, possibly handling bow and stern chasers and continuing to improve
visual fidelity and performance". `coord sync` first (the branch is far behind main). Nothing here may
change how a ship sails or fights: `golden check` unchanged, except where T5's new answer is asked for.

1. **The chase guns on deck** (`chasers.md`, `src/orders/chasers.ts`): guns shifted to the bow or stern
   ports are drawn there, run out through them, and their flash and smoke come from there. Ours from what
   the captain knows of his own ship; another ship's only as the captain's frame lets him see it (a gun
   fired from her bow is seen by its smoke). Whatever the captain's frame lacks for this, add it there,
   with no truth in it.
2. **T4,** below: a setting that steadies the pitch.
3. **T5,** below: "what's our position?", from the master's reckoning. A new ask subject: lexicon,
   fixture lines in every tier, its Jev verb and model kind written and put in
   `test/command/coverage.test.ts`'s WAITING_FOR_RERECORD and `docs/review/rerecord-queue.md`. No paid
   run.
4. **Fidelity, page only:** the quarter wave (`the-deck-drawn.md`, "No quarter wave"), and shot damage
   drawn on the hull where the captain can see it (our own side; another ship's within the glass's
   reach), from what the frame carries of the hits. Not night, and not smoke that hides: both change
   what the captain can see, which is the game, and wait for the user.
5. **The page's speed.** This VM has only a virtual graphics card (the browser renders in software), so
   frame times measured here say nothing of the user's machine. Work on what counts in any renderer:
   draw calls, triangles, shader work per pixel (the sea's shader was dearest under SwiftShader), and
   the page's own JavaScript per frame. The bench reports draw calls and triangles: give them before
   and after in `the-deck-drawn.md`. The user runs `/deck/?bench` in their own browser in the morning
   for real frame rates. (On 2026-12-12 no bench report had been saved under the repo yet.)

*All five landed 2026-12-12 (869a03f, cecfa51, 965ef90, 138de2f, d604faf); golden unchanged. What was
done is in `the-deck-drawn.md`, "Overnight, 2026-12-12".* Open questions, each with the default taken:

- **The first command's latitude and longitude by account.** "What's our position?" gives them from
  `DEFAULT_ORIGIN`, which puts every level's sea off Plymouth, so on the Breton coast in 1796 the master
  names a place in the Channel off Devon. Moving the first command's origin to the coast of Brittany
  changes that level's frames (the god view shows lat/lon). Default: left off Plymouth; a ticket for
  first-command if the user wants it moved.
- **The roll steadied as well as the pitch?** F8 eases or steadies only the pitch, as T4 asked. Default:
  the roll is untouched.
- **T5's live half** is not in `WAITING_FOR_RERECORD`: that list is keyed by an intent's kind, and
  "position" is a new subject of the existing `ask` kind. It is queued in `rerecord-queue.md` instead,
  for the next paid run (T11).
- **Shot holes are kept by the page while it is open,** not by the game: a page opened later, or
  reloaded, shows none of the earlier ones. Keeping them would mean the captain's frame carrying a
  record of past strikes. Default: the page's memory only.
- **How far off another ship's holes show:** 1,800 m (`HOLE_SEEN`), an ESTIMATE of what a glass would
  show of a ragged hole in a dark side. Default: kept until the user's UAT says otherwise.
- **The quarter wave is hidden from our own deck** by the rail, as it would be; it shows on other
  ships. Default: left so.
- **The page's speed:** in the bench's close scene, of about 200 draw calls toward the nearest ship, 69
  are the shadow pass and 87 the *Circe*, most of them her sails and yards, each its own mesh. Merging
  those is the next saving; it waits for the user's bench in a real browser to show whether draw calls
  are what costs there.

### T18. A pre-UAT playtest of the first command (new session, worktree `playtest`) *Landed 2026-12-12 (4e1fced):*
`docs/review/first-command-playtest.md`. The `playtest` worktree is kept for the game logs and pictures
under its `games/pt/` that the report cites; end it after the UAT.

The user: an agent plays the first command before they do, so the UAT goes to judging the game, not to
finding faults. **Report only: change nothing in `src/`, the tests or the fixtures**, so the build the user
tests is the one that was played.

1. Play `first-command` with `npx tsx src/cli/play.ts` a move at a time, as a player who has read the
   intro and the guide (`docs/player/`), not the code. Seeds 1 to 6, `--damage umpires` and
   `--damage real`. Plans: the demo's (false colours, close, the warning shot, possession by boat), a
   straight fight with the gun-brig, a chase with the chase guns, taking prizes and signalling them
   (follow, heave to, a tow), the escorts pressing a beaten sloop, losing and finding ships in fog,
   hauling off to refit. Speak as a player would, in your own words: `play.ts` is offline, so a line the
   lexicon cannot place is noted as a reading gap (with keys Jev and Claude would try it), not a fault.
2. Look at the pictures `play.ts` saves (the god view, the deck, the chart) at the moments that matter.
3. Write `docs/review/first-command-playtest.md`: each finding with its seed, damage mode and the orders
   that reproduce it, what happened and what a player would expect, in groups: stuck or crashed; orders
   misread or not obeyed; officers silent, wrong or repeating themselves; the ships doing something odd;
   pictures wrong; reading gaps; and observations of balance and fun, for the user to judge (not faults).
   Say first which are worth the user's time at the UAT. Land it.

## Queued: to hand out after the next UAT

**Handed out 2026-12-11 while the user is away** (the user: as much as possible finished for a UAT of
the first command), each to follow its session's list above: T6 and T8 to first-command, T7 and T14 to
convoy-orders, T13 and then T12 to balance. They stay here until they land. T9 and T10 are done
(main session); T15 is what T10 left (landed by balance as a fix to the officers' words). T11's
command re-record ran and landed on 2026-12-11; its opposing-captain half is not approved. T12 waits
on first-command's rudder drag (task 5), held until after the UAT.

### T56. The pilot's tack close aboard a mark allows for where the turn carries her (handed out 2026-12-15 to playtest, 75) (found by T50, 2026-12-14)

The pilot tacks close aboard a mark without allowing for the ground her turn covers. In T50 the
windward-leeward trial at seed 1 ran down No. 1 (main cleared it by only 40 m), and the test moved to
seed 4. The pilot should judge the tack by where the turn carries her, and stand on or tack sooner.

Landed 2026-12-15 (playtest, worktree `pilot-tack`). Close aboard a mark (`beatRound`, `src/crew/pilot.ts`) the
master now looks ahead before he goes about: a copy of his own ship and helm is run on in the wind as it is, once
along the turn and the tack it leaves her on, and once along the tack she is on (`lookAhead`,
`src/crew/look-ahead.ts`, new). If his choice would carry her within half the mark's clearance and the other would
not, he takes the other: he stands on and goes about later, or goes about sooner. The fault was still there on
main, in other seeds: unwinding the wrong-side pass in the windward-leeward trial she came within 15 m of No. 1 at
seeds 1 and 8 and struck it at seed 3. A wear from large carried her clockwise round the mark's lee, and she came
to on the new tack heading for it with too little way to stay. Now, over seeds 1 to 8, she clears it by 84 to
140 m. The trial test is at seed 1 again and fails if the officer of the watch warns that her course will touch
No. 1. No par time and no smart way's time moved (`./scripts/test.sh ways`, seeds 1 to 3), and the golden hashes
are unchanged (15 of 15): a rounding sailed by the master the ordinary way never needs the look-ahead.
Defaults chosen:
- "Too close" is half the mark's clearance (75 m on the buoy courses, 45 m in the boat's). The look-ahead
  measures her centre's track.
- He looks at most four minutes along a turn, and 45 s along the new tack after it. Standing on, he looks as
  far as the turn and the 45 s together.
- He judges again each time she has gone 15 m. Close-hauled on the tack he means to keep, a straight line
  along her heading settles it if it clears the mark by 30 m more than he needs. That keeps the cost small:
  an ordinary trial runs no look-ahead, and an unwinding a dozen to thirty.
- When neither way clears the mark, he keeps his first choice unless the other leaves him 20 m more.
- The copy has a steady wind and a stream of chance of its own, so the world's random stream is not touched.
Found, not mended: sailing the windward-leeward course from the start, the master touched the left gate buoy at
seed 5, and the officer of the watch warned of the gate buoy or the mark boat at seeds 6 and 7. That is the
pilot crossing a line between two boats (`navigateTo`, `aimFor`'s line leg), not rounding a mark, and it is the
same on main.

### T57. The coded captains' steering in close action (handed out 2026-12-15 to engine-speed, ce) (the user, 2026-12-14)

With the rudder's drag (T50) the coded sham fights are about 40% longer: both captains carry more than
20 degrees of helm a third to half of close action and lose way by it. The coded Apollo loses about one
fight in ten (seeds 6 and 12, ruled unmanageable with her braces cut), where the user kept one in forty
as luck. Look at their close-action steering (less helm, keeping her way), and see whether the losses
come back toward one in forty.

The user's choice (2026-12-15, through the tickets session): steadier plans, a coded captain keeping a plan and
its heading longer before reversing; checked against the labels and the matches over seeds 1 to 40.

What was built (2026-12-15, captain-helm):
- A rake and a broadside brought to bear run to their own end: her altering course no longer has him think again
  in mid-turn. Passing her on a counter-course within reach he keeps his broadside on her, letting her lie within
  20° of his beam, and comes round with her, rather than turn round for his station on her beam in mid-pass
  (`src/orders/captain.ts`, `src/orders/routines.ts`; handoff log "T57").
- Hard helm in close action fell from about 55% of the time to about 36%. Over seeds 1 to 40 the coded Apollo loses
  3 (from 5): seeds 6 and 12 are won, 19 is lost after two hours. Two fights are unfinished at three hours, as
  before. The median fight is 58 minutes (56 before), but five run past two hours (two before), so the mean is 73
  (61): refits, and steady exchanges at three cables that took the place of quick mêlées. Before T50 it lost 3 too:
  "one in forty" was twenty lucky seeds. The labels' score is unchanged (328 of 364).
- For the user: whether the longer tail of fights wants work of its own (the refits' length, or the Circe closing a
  refitting ship she cannot catch: seed 18).

### T51. Goose-winged lugs before the wind (handed out 2026-12-15 to sail-words, 21) (the user, 2026-12-14)

T42's part 3, left for its own ticket. A lug boat ran with her sails goose-winged, one each side. The
model lets the main lug blanket the fore lug, so a boat running is slower than she should be.
`ships-boats.md` gives 3.75 knots in force 3 and 4.75 in force 4 running. This needs the sail trim
(`src/sailing/trim.ts`) and the step (`step.ts`) to set a sail out on the side away from the other, the
cutter's targets for running added, and her sail table regenerated.

What was built (2026-12-15, goose-wing):
- A rig may name a trim group that is goose-winged and the group it keeps away from (`gooseWing` on `RigSpec`,
  `src/ship/types.ts`); the cutter's is her fore lug (`head`) away from her main lug (`spanker`). In the step
  (`src/sailing/step.ts`) that group's sheet is taken to the side away from the other's when the apparent wind
  is 165° or more off the bow, and back to leeward when it draws forward of 150° (`wingBrace`, `WING_OUT`,
  `WING_IN` in `src/sailing/trim.ts`). Set out so, it is not blanketed by the main lug. She is not winged while
  she turns faster than 3° a second (`WING_TURN`), as in wearing, so that both lugs go across together, nor with
  the main lug not set. The suite's first run found both: wearing under the fore lug alone swung it out from a
  main lug that was not there, and a wear under both lugs held the fore lug out on the old side (the boats' wear
  tests, and the first command's two demos, whose boats wear on their way to the prizes).
- The cutter's running targets are in `CUTTER_TARGETS` (3.75 knots in force 3, 4.75 in force 4, ±0.75 as her
  others). Dead before the wind she makes 3.45 and 4.95 knots, up from 3.24 and 4.75; no refit. Her sail table
  is regenerated (the only one: the lugger and the chasse-marée are not goose-winged).
- Tests: `test/sailing/goose-wing.test.ts`, red first: winged at 180° and 172° either side, the fore lug drawing
  as much a square metre as the main lug, both to leeward on a broad reach and back to leeward at 140°, and
  held out at 167° true once out (red with the hysteresis taken away).
- Golden 15 of 15 unchanged. Par for following the cutter over seeds 1 to 8: unchanged but at seed 5, 48.3 to
  48.2 minutes.
- `docs/player/boats.md` ("Following her") says how fast she runs; `decisions.md` has the entry.

Questions, each with the default taken:
1. She wings out at 165° apparent (the angle at which a sail carried by the lee is gybed) and comes back in at
   150°. Running at five knots in force 4, 165° apparent is about 172° true, so a boat set on a course of 170°
   true from a reach stays as she is, both lugs to leeward. The model's sail draws alike on either side, so
   nothing in it chooses the angle; practice does. Default: so; lower `WING_OUT` if a boat should wing out
   further from dead aft.
2. The lugger and the chasse-marée, which take the cutter's rig, are not goose-winged: decked vessels whose
   great lugs were not set one each side. Their running targets, scaled from the cutter's, are left out.
   Default: so.
3. In force 3 she is 0.3 knots under the research's 3.75, within the tolerance. A refit for it would move every
   other figure of hers. Default: no refit.

### T4. A setting to steady the pitch in the deck view (captains-view) *Landed 2026-12-12 (T17).*

The user (2026-12-11, evening-questions pitch Q3): wanted. The deck view pitches the ship under the
captain's eye as it rolls her; a setting steadies it, as the glass is steadied. The deck page
(`tools/deck`). Hand to the captains-view session.

### T5. "What's our position?" from the master's reckoning (captains-view) *Landed 2026-12-12 (T17).*

The user (2026-12-11, overnight question 20): the master answers on deck from his dead reckoning
(`src/orders/dead-reckoning.ts`): by account so many miles and a bearing from a known point (the
convoy's first sighting, or Ushant), and the latitude and longitude by account. An ask subject, read
by the lexicon; Jev and the model queued for the re-record. Hand to the captains-view session.

### T6. "Engage" closes to gun range first (first-command, with the close work) *Landed.*

The user (2026-12-11, overnight "small things"): "engage means attack and fire at will, but if outside
of gun range would also mean 'close to gunnery range' then turn to fire. Closing, as per another
conversation, means try to close on her quarters to prevent being raked while approaching." So
"engage the Vigilante" and "attack her": fire as they bear; if she is beyond the guns' reach, the
master closes her by the close order (on her quarter, out of her raking arc) to gun range, then turns
to bring the broadside to bear. "Fire at will" alone stays fire as they bear. The other seven defaults
in that list stay as built (the user, 2026-12-11).

### T7. The sailmaker asks for hands, and the repairs in the god view (convoy-orders) *Landed.*

Left over from the repairs by order: the user asked that "the carpenter or an officer or sailmaker
notices and begs for more crew"; the carpenter and the boatswain do, the sailmaker does not yet. And
a god-view list of the repairs in hand, with the men at each.

### T8. "Separate" with no distance stops where signals can be read (first-command) *Landed.*

The user (2026-12-11, keeping-station.md's defaults): "Separate should be separate to a distance where
signals can still be read by glass." Today "separate from her" with no distance goes on until another
order. With no distance it stops at the farthest range at which her flags can be read by glass in the
weather of the moment (the rule of sight, `clarity()`, and the signal ranges in
`docs/references/`), and keeps station there. Also, his words: "Helm order belays strategies like
'make for' or 'separate' and other commands like that." Check that a helm order belays make for, the
chase, intercept, separate, close and keep station alike, and make it so where it does not. Closing
with no rate stays as built (easing from three cables, station kept at one).

### T15. The first lieutenant's coded rule: a ship nearly in irons under plain sail

From T10 (done 2026-12-11): the one label the coded rules do not agree with is the user's "raise" for a
ship lying in the wind's eye at about a knot under plain sail, forty minutes into windward and leeward
(`wl-master@2400.5` in `test/fixtures/lieutenant/situations.jsonl`; the coded rule finds nothing to
raise). A gap in the coded rule: she should be raised, by the master as a matter of sail if that suits
the roles better (`src/orders/officers.ts`, `lieutenant.ts`). Any session; small.
*Landed 2026-12-11 (balance), as a fault in the description, not in the rule:* at `wl-master@2400.5`
the master was tacking (at "mainsail haul", in stays at a knot, a normal tack), but the situation said
only "In the wind's eye, making about one knot, under plain sail", which reads as a ship stopped head to
wind. A coded rule raising that would have the first lieutenant interrupt every tack. Now a tack or wear
in hand is said with its stage ("Going about, at mainsail haul, in the wind's eye, ...";
`src/present/situation.ts`). The corpus fixture keeps the old words until it is regenerated with the paid
runs (T11): Jev's recorded answers are keyed by the words. **For the user then:** relabel
`wl-master@2400.5` and `triangle-master@1200.5` (also a tack) from the true description. Also found:
regenerating the corpus now would drop four labelled situations (`wl-finish-early@929`, `@1109`,
`bring-to-drift@197.5`, `@377.5`), whose moments other changes have moved.

### T11. The paid runs, together (the user's approval of the spend at the time)

The user (2026-12-11): one paid session after the new orders land.
1. The command re-record: every item in `docs/review/rerecord-queue.md` (13 or more), the Jev verbs
   and model kinds added, `./scripts/test.sh live`, then `./scripts/test.sh command` green offline.
2. The opposing captain's live mind (`the-opposing-captain.md`, P7 and P10), "with the re-record":
   the corpus through Jev both ways (634 requests, a few cents) and Claude where Jev is unsure (a few
   dollars), then the paid matches (a dollar or two a pairing).

### T12. The master balances a sound ship, and lee helm sooner (balance, after the rudder's drag)

The user (2026-12-11, balance Q1 and Q3). Once the rudder's drag has landed (first-command's task 7),
the master's balance rule acts on a sound ship carrying much helm too, not only a damaged one, and is
measured with the drag in place. He acts on lee helm sooner (about 8°) and lets a little weather helm
stand (up to about 15°), as the period preferred. Every level moves a little; the golden hashes and
par change.

### T13. A holed sail shifted by order (balance)

The user (2026-12-11, balance Q12): the captain may order a holed sail shifted for its spare ("shift
the fore topsail"). The master never does it himself: holed sails stay bent until they split, as in
the period. A new reading of the bend order; queued for the re-record if it needs a new intent.
*Landed 2026-12-11 (balance): no new intent; a holed sail named is shifted (`orderBend`).*

### T14. "Fire the bow chasers": the chase guns alone (convoy-orders or whoever has the chasers) *Landed.*

The user (2026-12-11, chasers Q6): its own order. The chase guns fire as they bear while the broadside
holds its fire, loaded, for when she yaws. Today it is read as fire as they bear with every gun. Its
Jev verb and model kind are queued for the re-record (T11).

### T257. The pilot in his channel knows what we know (the user, 2026-12-28)

He sees the two marks, and the angles that mark the pool. When the marks separate he complains, and names a plain course back towards them. Nothing he says may come from the true stream, her true track, or her true place when no mark can be seen. In the dark he has the compass and the lead, as we have. Test: with the marks looking the same, he says the same whatever the stream. Measured again with `scripts/channel-as-told.ts`; fewer evenings will succeed for a captain who only obeys, and that is no reason to tell him more.

### T258. The safe way on the landing night (the user, 2026-12-28)

In `pilots-channel`, the ship may anchor outside the sands and send the cutter and the jolly boat in. They land the four and bring back one boatload of royalists, about twenty. `mission-2-finished.md`, M2.

### T259. The inn in the afternoon (the user, 2026-12-28)

The words at the inn say it is night. The paintings show an afternoon, and stay. The words change.

### T260. Mission 2's week as three choices (the user, 2026-12-28)

Three mornings with a council, and the days between in a few lines. Designed: `the-week-in-three.md`.

### T261. Raking fire told once (the user, 2026-12-28)

The master says: "The [name] looks to be on course to rake us. If you intend to close with her, we'll just have to take it. If you want me to turn away from the fire, just say so." After a no he does not ask again in that fight, and normal auto-pause does not stop for it; aggressive may. The user's reason: "most naval tactics I've used involve trying to close the distance so carronades are effective, and the master is constantly fighting that."

### T262. Something plain to begin with (the user, 2026-12-28)

In the first command and in thick weather, "what do I do now?" is answered with a basic step, such as closing with the warships to sink or capture them. The better way, the merchants first, is not suggested. As a game begins the player is told once that he can ask "I'd welcome your advice on our situation", or "what do I do now?".

### T263. The pilot's channel has one night (the user, 2026-12-28)

"Be at this location at this night and this time." The 28th and no other; missed, the hundred and twenty are destroyed and the mission has failed. The weather that night always lets a boat reach the shore. Built the same day: `the-night-joined.md`, "One night".

### T264. Waiting off the entry for the water (the user's UAT, 2026-12-28)

Two complaints, from the journal of 17:01 that day. **The master** asked for more sail as she stood out, when the captain had slowed her to wait: mended, he speaks only of a speed ordered for the way in, and only when there is water for her (`paceChecks`, `Channel.inward`). **The pilot** called her back "vastly too early": the journal says not. He spoke at 15:33, the water came at 15:39, and with the turn she was still a quarter of a mile short of the entry at 15:41. But nothing he said let the captain judge it, so he says now how many minutes back it is, and in how many the water comes. Also read: "where is the bar located?", and "can we tack at this speed?" (`staysAnswer`). And found on the way: a course ordered under the sweeps, her head near the wind, had the master set sail and box her off; the sweeps turn her now (`underWayOnto`). Later that evening: "how much bottom" was answered with what the bottom is made of, and "how much under our keel?" with the bare depth. The master gives what is under her keel with every depth now (`depthAnswer`).

### T265. Her place by account on the chart (the user's UAT, 2026-12-28)

"There's no dead reckoning positions given as the ship is under way. I think a different colored "x" marker and circle should show the position under dead reckoning (as in first-command), and when we fix location via bearings to locations on land, that should update the dead reckoning. Maybe the dead reckoning should only start showing up when the reckoning indicates that the ship has moved outside the error circle of the last bearing fixed position? Basically all levels at sea should show dead reckoning when there's no better position available for the ship." Built the same day: `src/present/by-account.ts`, drawn in blue by `tools/deck/src/chart-view.ts`.

### T266. "Proceed 1 mile" is not a new course (the user's UAT, 2026-12-28)

Close-hauled on the starboard tack in the pilot's channel (seed 8549, 15:03), `proceed 1 mile` was answered twice with "She'll not lie S by W, sir: that's inside the wind. Full and by on the starboard tack, S by W, is as near as she'll go. Shall I keep her so, sir?", even after "yes". The user: "nonresponsive b/c I've simply asked him to stay on the current course for 1 mile". The line is read as `{ steer, course: relative 0, distanceNm: 1 }`: her heading at that moment is taken as a new course, and close-hauled it is often a hair inside what she lies. Wanted: whatever she is doing (a course, full and by) is kept for that distance, and he says what comes when it is run. The yes must keep the distance too: it was lost. Handed out 2026-12-28; not game-breaking.

### T267. Hove to off the entry, she is set to leeward (the user's UAT, 2026-12-28)

"At 15:22 the pilot suggests we head over to the entry, which is vastly too early." It was not: the water came at 15:39, not 16:15, and the way back was twenty-three minutes. But it is the second time that the words were taken so: he is to begin with the hour of the water. What was wrong: hove to at 15:13, the flood set her half a mile to the east of the line by 15:38, past fetching the entry, and nobody said so. The master is to tell him in time. Handed out the same evening.

### T268. The chart's tools give the time at her speed now (the user, 2026-12-28)

"The tack and "rule from ship" tools should always show estimated time to the end of the line at the current speed (and indicate what the current speed is) - estimated set and drift should be indicated but not included in the calculation." Built the same day: `timeWords` and `setWords` (`tools/deck/src/chart.ts`), `layBy` (`tacks.ts`), the set as the master allows it in `ChartFrame.set`. The master's own answer to "how do we beat up to the entry?" still has the set in it.

### T269. The pilot says a course won't close the marks while it does (the user's UAT, 2026-12-28)

"I think he's wrong and the current and drift of the ship at my course of SSE will actually close the rock and the tree. Is he right or am I?" The user was right: steering SSE she closed the line at 45 metres a minute, and he called for southeast. He took the course she came in on for the one that holds the marks in one, and did not look whether they were closing. Handed out the same evening, with T267.

### T270. "We're in the pool" at sixty degrees (the user's UAT, 2026-12-28)

"I'm measuring 60 degrees from the ruined spire to the mill but the pilot says we are in the pool." The measure was right: he asks to let go at 60, for the way she carries, and the middle is at 64. The user, on what he should say: "we're approaching the pool and you should consider dropping anchor when your readings are showing us there" or something like that. Handed out the same evening, with T267 and T269.

### T271. The sweeps say what they are doing, are made ready, and turn or move her a little (the user's UAT, 2026-12-28)

"It's hard to know what's going on with the sweeps. I ask about them but I get no information"; "a "ready sweeps" command that like "ready the cutter" gets the sweeps ready to go in the water, and speeds up the actual deployments". And of the same evening: "I tried to put out her sweeps and then turn her around (which should have the larboard side pushing opposite the starboard side)": "north" under bare poles with the sweeps manned was taken for a wear, and she went on to the bank. Handed out the same evening.

### T272. The landmarks stay in the dark, without their names (the user's UAT, 2026-12-28)

"The light should just fade and at the current moment when the light goes, the labels should go and the ability to take bearings on the landmarks should be disabled, but the landmarks themselves should remain naturally visible." `landShapes` in the captain's frame (`src/present/landmarks.ts`): drawn by the page, and nothing else.

### T273. Coming to an anchor in the pool (the user's interview, 2026-12-28)

After T271. The user's answers: heave to with the ground close ahead, "Obey, and warn once"; mooring her with her head out, "Both" (one order that does it all, and the four orders with an officer offering the next after each); what "heave to" was wanted for: "I wanted to steer her into the wind with the way still on her, then go to bare poles, and use the sweeps to rotate the ship while she drifted down and drop anchor pointed out, but I guess I should have dropped anchor first?"

- "Round her up", "bring her head to wind", "luff her up into the wind": her way taken off by the turn (Dana, "Coming to anchor", `anchors.md`). Now a course into the wind is refused: "She'll not lie W by S, sir".
- "Moor her with her head out": anchor, sail in, sweeps out, her head turned, each reported.
- The master's one warning on "heave to": how far she will carry, and the anchor.
- Out of it, unless the user says otherwise: warping her round by a boat, and the spring in the pool.

### T274. The people, rooms and photographs for mission 2's scenes (the user, 2026-12-28)

On the host by night, with dev-1 shut down: "so we can generate unreal engine / blender shots as well as the work you are doing". The user's answer on how far: "Faces, rooms, photographs". That is steps 1 to 4 of `the-jersey-scenes.md`, "For the host: paint them": no painting, and no money spent. The user judges the faces before anything is painted.

### T275. What two agent plays of mission 2 found, mended outside the channel's night (2026-12-28)

From `mission-2-whole.md` ("Left"), `mission-2-newcomer.md` and the faults of `mission-2-scene-by-scene.md`, each marked there. Mended:

- **The log.** Captain d'Auvergne asks for it and reads it, in either kind of career. The user: "The log book is a lie and will say that ship was raiding along the coast under orders from Jersey Captain: it never mentions the spies, the gold, the royalist soldiers. So grounding is not mentioned in the captain's log."
- **Sir Edmund on a poor week** says what was done in it, and no longer that the coast was kept in alarm. D'Auvergne thanks a captain who brought the soldiers off, and took no battery, for the soldiers, and not for a coast that was never roused.
- **The count** tells of soldiers searching the barns by day, and not of lanterns that the captain never saw.
- **The council before the night** has the deck's hours for the water, and Renouf's twenty years are in the bay.
- **At sea:** the master asks about an anchor only when she has lain to for five minutes; nobody advises making for the cove when the lead has turned the master from it; and "hove to" is said once, in place of the point of sail.

Left, because each turns on a decision of the user's: whether Sir Edmund's letter may speak of the ship aground in the older career, and whether Erquy makes the pickup harder.

### Settled with no work (2026-12-11)

- Overnight Q1, the prizes' ports: fixed bearings are good enough.
- Overnight Q2, the keep-distance signal: a private number in the prize master's orders, as built.
- Overnight Q3, the course pendants: not drawn.
- Overnight "small things", seven of eight as built (the eighth is T6).
- Evening towing Q2: the parting line as built.
- Balance Q6: bending hove to stays 0.8 of the time. Balance Q11: the master asks at once in a fight.
- The wreck's drag: as built. The chase guns' shifting time: 3½ minutes for a long 9, as built.
- `docs/review/alongside-wording.txt`: every line kept as built; the file can be deleted. A line that
  jars in play becomes a ticket.
- The hoy's intercept: left as it is (T9 makes the docs say so).
