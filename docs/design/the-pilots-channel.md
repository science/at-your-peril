# The pilot's channel: the ship herself taken into the cove

2026-12-26. The user's idea, worked out in talk over that morning, and their go-ahead the same day. It is a new form of mission 2's
landing. It is built first as a level of its own, started by name:

    npm start pilots-channel

Nothing in the `landing` level or in the career changes. Whether it takes the landing's place is the user's decision, after they have played it.

## What the user asked for

- "The ship approaches near dusk ... and there's a bit of time pressure (but a guaranteed wind so the ship has way)."
- "You find two points off land and sail to the location of their intersection by reverse bearing."
- "Then you keep a third and fourth POI lined up as you head on a single bearing in ... The captain calls via telescope to the master (more
  east, more west) on the way in."
- "I think we might allow the chart to be used on deck because the pilot is on board."
- "Using the telescope plus the ribbon at the top to take bearings from deck can be part of it (measuring both points of interest for 2s fixes
  new positions on the chart)."
- "Put out the jolly boat with a hooded bullseye lantern pointing towards the ship. The jolly boat will run out 100 yards ahead and take
  soundings and the ship follows the jolly boat out."
- A sextant, "from the Jersey Captain who says it will likely prove useful in navigating a tricky course to shore".
- "Touching the edges during flood is no big deal as it's soft sand but the risk of getting stuck there should be possible if things are not
  efficiently executed."
- "This whole situation adds urgency but makes the shore party vastly more successful in getting into the country unnoticed."

## The evening, stage by stage

It was planned for the 29th of November 1796, with the wind westerly, nine knots, and the hours below are the game's own tide and sun for that day. Since T263 it is the 28th and no other night, when everything of the tide is some 35 minutes earlier: water on the bar from twenty to four until twenty past seven.

1. **Finding the entry (from a quarter to four).** The captain rules the pilot's two bearings on the chart: the spire of a ruined church on the
   east side, and a lone tree on a hill to the west. They cross at the entry. The difference between the two bearings is the angle to set on
   the sextant. He runs in with one of them held on its bearing, and when the other's image touches it, she is there.
2. **Running in (about twenty past four).** Two more marks, a white rock at the head of the beach and a mill on the ridge behind it, are held
   one over the other through the glass. The flood sets her to the eastward at more than a knot, so she must be pointed to the west of the line
   to stay on it. The captain calls "more to the west" or "more to the east" to the master. The rule for him: **follow the nearer mark.** If the
   rock slides to the right of the mill, go to the right.
3. **Anchoring (by a quarter to five).** The line does not say how far in she is. The sextant does. The angle between the line and the spire
   opens as she closes the shore, and at 64 degrees she is in the pool. The marks can no longer be made out after about a quarter to five.
4. **Waiting (to about six).** She is turned to point out, by the sweeps. She rides to a light anchor on a short cable. The friends' light shows
   at half past five. The passengers are in the boat before that. The pull is a quarter of a mile.
5. **Going out (a quarter past six to seven).** In the dark, at the top of the tide, with the stream slack. The jolly boat has gone ahead with a
   pole and a dark lantern, and lies in the channel. The friends' light is astern and the boat's is ahead. When the two are opposite each other
   she is on the line. If both lie to starboard, steer to starboard.

**What presses him is the tide.** The *Pelican* draws 3.3 metres. The bar at the channel's mouth dries 5.3 metres at low water. There is water
enough on it for her, on the night of the 28th, from about a quarter to four until about a quarter past seven, and for nobody after that until the next morning's
tide. (Till 2026-12-30 this page gave the hours of the 29th, which are 35 minutes later. There is one night now, the 28th.)

## The ground

A new coast in memory, `src/coast/pilots-bay.ts`, beside the fixture bay, which is left as it is. It is an invented place at the same latitude and
longitude, as the cove is. In the game's plane, metres, x to the east and y to the north:

- **The sands.** The whole head of the bay dries, eight metres above low water, out to about y = 2,000. At the top of this tide there are two and a half metres on
  them. A boat goes over them. The *Pelican* cannot.
- **The channel,** cut through the sands by the stream that comes down at the head of the cove. It runs in a straight line, S by E going in (168¾ degrees). It is
  about 180 metres wide between its edges, with soft sand sides sloping 1 in 15. Its floor dries five metres.
- **The bar** at its mouth, drying 5.3 metres.
- **The pool** at its inner end, about 240 metres across, half a metre deeper than the channel.
- **The beach** beyond it, steep-to, with the high-water line a quarter of a mile from the pool.
- **The chart** has the sands, and has no channel. A channel cut through sand by a stream moves with the winters. No surveyor's chart had it, and the pilots did.

**The marks:** the ruined spire (1,620, 136), the lone tree (-2,121, 898; moved to the edge of the west head on its own bearing, 2026-12-29), the white rock (119, -48), the mill (439, -1,657).

**What the marks show her.** At the bar, 40 metres off the line opens the rock and the mill by about half a degree. That is nearly four degrees through the glass of
eight powers. At the pool the same 40 metres opens them by nearly three degrees. So the line is hard to hold at first and easier as she goes in.

## What is true to the period, and what is ours

- **Two marks held in one** is the ordinary form of a pilot's direction. "Just open" and "in one" are the period's words
  ([directions for the Thames, 1817](https://www.thames.me.uk/sailing1817.htm)).
- **Crossed compass bearings** for a position: `docs/references/chart-work.md`, section 4.
- **Angles by sextant between marks on the land:** naval surveyors used them in 1774 (the same page). Plotting two of them needed a station
  pointer, which hardly any ship had. One angle with one bearing, or on one line, needs none. **Not found:** a pilot's direction that gives an
  angle by the sextant. That wording is ours.
- **The sextant** measures up to about 120 degrees. The view is split: one half of the glass shows the mark direct, and the other half shows the
  other mark by reflection. The mirror that shows both over the whole glass is modern.
- **A boat ahead sounding:** *Theseus* at the Nile, 1798 (`docs/references/ships-boats.md`, section 5). Hardy sounding by night with a pole before Copenhagen, 1801
  ([Welsh Journals](https://journals.library.wales/view/2062893/2065552/30)). **Not found:** a ship led out by a boat's lantern. The lantern's signals are ours.
- **A lantern that shows on one side only** is a "dark lantern" in the period. The game uses that name.
- **A King's sloop taken into such a place** was unusual, and the master says so. Sloops on this service lay well out and sent their boats.

## Decided here

1. **The pilot is Renouf,** and he is aboard. Without him there are no directions, and so no channel.
2. **The captain does the finding.** The pilot gives the bearings, the marks and the angles. He does not con the ship in. If she is being set off the line he says so
   once she is near the edge, and not before.
3. **The chart is on deck,** on the binnacle, while the pilot is aboard in this level.
4. **He stays aboard** (the user, 2026-12-29: "I can see no reason for the pilot to go with either the jolly boat or the cutter"). One of the master's mates takes the lantern down to the bar. (He went in the jolly boat himself till then.)
5. **The jolly boat lies in the channel, or leads.** To lie as a mark is the better use. To be followed at 200 yards is for when the line is lost.
   At 100 yards and two knots there would be about 90 seconds to act in.
6. **The way out may also be made by compass** with the friends' light astern, faster, with nobody feeling the way.
7. **A touch on the rising tide** is soft sand, and she lifts off. On the falling tide she stays.
8. **Aground for the night** is told as a short scene at first, and not played.
9. **Anchored,** the master advises the stream anchor on a short cable, and never "up and down", which is an anchor already breaking out. He advises turning her first.
   If he must leave in haste he slips it, and it lies on dry sand at daylight for the French to find.
10. **If the light has gone before she is in the channel,** the master and the pilot both advise against it. She anchors outside, and the boat has the long pull, as in the landing now.
11. **The reward** (the career's part, not built in the level): the passengers land unseen and close to the road, which counts with d'Auvergne and with "those who know".

## The steps

Each is built test-first, and landed when green.

- **PC1. The ground and the marks.** The bay, its chart, its streams, the four marks. A test walks the line at the hours above: water enough for her in the channel, and not a hundred and
  thirty metres to either side.
- **PC2. The level.** The ship in the offing at a quarter to four, the pilot's directions in the written orders, the aims stage by stage. A test takes her in, lands the passengers and brings
  her out, by typed orders alone.
- **PC3. Marks seen and measured.** "What does the spire bear?", "what is the angle between the spire and the tree?", "how do the marks stand?", "tell me when they are 84 degrees apart". Each is
  refused when the mark cannot be made out. A bearing taken is ruled on the chart, and two of them crossed give a place.
- **PC4. Calls to the master.** "More to the west", "a little more east", "steady so": small changes of course under the captain's eye, answered shortly.
- **PC5. On the page.** The marks drawn in plain shapes. The glass held on one finds it, and then offers its bearing, and Alt+B measures it. The sextant's split view. The chart on deck.
- **PC6. Turning and riding.** The master's advice on the sweeps, the stream anchor and the short cable. The tide told as the time he has left.
- **PC7. The jolly boat and the dark lantern.** Sent out to lie as a mark, or to lead. The two lights, and the call when they are out of line.
- **PC8. What goes wrong.** Touching on the flood and on the ebb. The tide lost. The night on the sand, as a scene.
- **PC9. Help, the guide and measures.** Fixed plans over many seeds, so that it is known how often each way in and out comes off. A newcomer's play.

## As built

**PC1 and PC2 (2026-12-26).** `npm start pilots-channel`. The ground is `src/coast/pilots-bay.ts`, the level `src/cli/pilots-level.ts`, the pilot's matters in the
channel `src/orders/channel.ts` and the aims `src/orders/channel-aims.ts`. The acceptance test is `test/cli/pilots-demo.test.ts`: the whole evening by typed orders.

A scripted captain, who steers by how far the marks are open and does what the master and the pilot tell him, played twelve nights (seeds 1 to 12) each way, coming to the entry
from the westward:

- **Going in:** all twelve were in the pool by 16:38, never more than 26 metres off the line.
- **Going out by the sweeps alone:** eleven of the twelve were clear, most at about seven, three quarters of an hour before the bar shuts. Seed 5 went on the sand.
- **Going out with the topsails set as soon as she had way:** eight of the twelve were clear, at about twenty to seven. Four were set down on the east bank. So sail is twenty minutes
  quicker and a good deal more dangerous.

**Come to the entry from the westward.** Steering straight for it, three of the first nine nights came to it already down-tide of the line. Two won back by taking the master's offer of the nearest course
she could lie. On the third (seed 5) the wind had hauled ahead, and she went on the east side of the bar. The written orders now say to come from the westward.

What play changed:

- **She must be turned before she weighs.** Riding head to wind, she fell off the wrong way each time it was tried and went on the sand. A course ordered at anchor with the sweeps manned now turns her
  head to it and holds it there (`turnsAtAnchor`, `src/orders/sweeps.ts`). The wind on her side keeps her up to three points short of it until the cable comes in.
- **Under bare poles with the sweeps out the master makes no sail of his own** (`src/orders/con.ts`). He set staysails as the anchor came up, and she went aback on to the sand.
- **The pilot says when to take the sail off her,** four cables short of the pool (`pool-near`). Letting go at four knots parted the cable.
- **She cannot always lie the course that would hold her against the flood.** The master offers the nearest that she can lie, and the captain must answer him: left unanswered, she is on the
  east bank in four minutes.

**PC3 and PC4 (2026-12-26).** `src/orders/marks.ts`, tested in `test/orders/marks.test.ts`.

- **Bearings** are told in points and degrees and ruled on the chart, the last of each mark. A second within ten minutes is crossed with the first, which is carried on by her run since, and the master sets his reckoning there.
- **The sextant** gives the angle between two marks to the degree, up to 120, and whether it is opening. "Tell me when they are 84 degrees apart" stops the clock at it.
- **The marks in line:** "how do the marks stand?" says which way to go.
- **Calls:** a little is three degrees, plainly six, a good deal twelve, off the course the helmsman has, so that calls add up.
- **The entry was found by these alone** in the acceptance test: the spire held on its bearing and the angle waited for, to within 150 metres along the line and 120 to the side.
- **Not yet taught to Jev.** The lexicon reads them; the wordings are in the re-record queue.

**PC5 (2026-12-26).** On the page: `tools/deck/src/landmarks3d.ts` (the shapes), `sextant.ts` (its arm), and in `main.ts` the glass, the mirror's half and the chart held up. In the game:
`src/present/landmarks.ts`, the frame's `landmarks`, sent in this level alone, which is also what tells the page that the sextant and the chart are on deck. The browser test is `test/deck/e2e-marks.test.ts`.

- **A clear evening is set:** a ship is made out at ten miles. By the usual four miles the mill, one of the two leading marks, could hardly be seen from the entry. An evening after rain is as clear as that,
  and no pilot would try the place in a haze.
- **The spire is 60 metres above the sea at its top and the rock 27,** higher than first set (48 and 24), so that they are told apart through the glass from the entry.
- **A mast hides a mark** as it hides a ship. From the starboard side the mainmast stands before the spire on the line in; from the larboard side it is clear.
- **The glass takes a bearing quietly,** shown on the mark, and since 2026-12-30 only when he asks for it (Alt+B, offered in the glass; Alt+M till 2026-12-31; the user: taken of itself, it "causes the master to talk a lot"). When two cross, the master says so, since his reckoning moves. Bearings less than 30 degrees apart give no place.
- **The sextant is the page's alone.** It draws the scene twice for each picture while it is up. Its power is four, against the glass's eight. ESTIMATE.
- **The default view is the one to play it in.** In the new view (`?view=new`) the sextant's two halves are drawn, but the rock and the mill are faint against the dusk. The glass held on a mark is not proved there: the browser
  test ran out of time, drawing without a graphics card.
- **The angle set and the meeting of the marks are the captain's to judge by eye.** The master's "tell me when" still serves for one who would rather be told.

**The pilot's bearings (2026-12-26, found before the first play).** The written orders gave them to the nearest whole point: the spire "southeast by south", when it bears southeast half south. Ruled as written they met
320 metres from the entry. Bearings of the marks are now said to the half point (`halfPointWords`, `src/core/angles.ts`), and a test rules the written ones and finds the entry. The chart's rule reads degrees too, in every level.

**PC6 (2026-12-26).** `turnChecks` and `barLeft` in `src/orders/channel.ts`, the finding `turn-her-out`.

- *(Since 2026-12-31 he offers it when she is ordered to weigh, and not before: `turn-first.ts`. The user: "If we put men on the sweeps to hold her north the whole time, what good does it do except tire the men out on the sweeps?")* **The master offers to turn her,** three minutes after she has swung to her anchor with her head the wrong way. One yes gets the sweeps out and turns her (`turn` on the sweeps order). If they are out already he offers the turn alone.
- **He does not advise the stream anchor,** which the design above has him do. It was tried in the pool against the best bower. Both were off the ground five minutes after "weigh anchor", and the stream came home before it held.
  To advise it would be false. What makes her quick is the short cable, and he veers no more than thirteen or fourteen fathoms there as it is.
- **The tide is told as time left,** in the aim at each stage in the pool and going out: "There is water on the bar for about two hours and three quarters yet."

**PC7 (2026-12-26).** `src/orders/channel-lead.ts`, its words `src/present/channel-words.ts`, tests `test/orders/channel-lead.test.ts`.

- **The master suggests the jolly boat** once the passengers have gone in. She takes about half an hour to get to the bar, so that is the time to send her.
- **A second light is left on the white rock by the friends,** steady, while hers shows. Their first light, in the cove, shows only in groups of flashes ten minutes apart, which nobody could steer by.
- **"How do the lights stand?"** says whether they are opposite each other, or both to one side, and which way that sends her. The master calls it of himself when she is 28 metres off the line.
- **The pilot in the boat says nothing aboard,** and what he took from the master goes back to the master.
- **She is a place and a light, and no vessel.** Nothing can run into her. The master speaks when the ship comes up on her.

A scripted captain who knew only the answers to "how do the lights stand?" took her out by the sweeps on twelve nights (seeds 1 to 12) each way: **with the boat at the bar all twelve were out,** at about three minutes past seven,
never more than 71 metres off the line; **with the boat leading all twelve were out,** at about twelve minutes past, never more than 64 metres off. (Without her, a captain who knew the ship's true place got out on eleven.) The nights were begun at anchor in the pool.
Under sail she has not been measured.

**PC8 (2026-12-26).** `src/orders/channel-sand.ts`, its words and the night told `src/present/sand-words.ts`, tests `test/orders/channel-sand.test.ts`.

- **The pilot's directions promised too much.** They said that a ship touching with the tide making would lift. She does, but on the east bank, which is the lee one, the wind walks her up the sand as the water rises, and she was
  aground still at the top of the tide. The directions now say what to do on each bank.
- **A fault in the engine was behind part of it** (`src/orders/ground.ts`, every level). A ship aground kept her way through the water, so whenever a cable's pull beat the friction she was carried along with the stream: hove on to the west, she crept east.
  Her way is now kept over the ground while she is on it. Of the 29 levels in the golden check only `pilotage` changed, from the moment she touches.
- **An anchor laid out across the channel brings her off,** hove on as soon as it is down. Touching at 16:37 she was back in the channel in 22 to 34 minutes (four runs); at 17:07 in two of four; at 17:37 and on the ebb, never. Neither the sweeps nor
  her sails get her off the lee bank. On the weather bank she blows clear by herself. So the officers offer the anchor only on the lee bank with tide enough to come, and nobody offers anything on the ebb.
- **An anchor can be ordered out by the compass or to windward,** in every level.
- **The morning tide rises no higher than the evening's** (10.57 metres against 10.59), so a ship that goes on at the top of it does not float by herself. What it takes is worked from the water she wants: her fresh water started (0.21 m by her
  waterplane), both bowers (0.1 m) and digging (0.35 m), the last two ESTIMATES.
- **The night is a scene and ends the evening,** with what it cost. Two lanterns come out at low water and see her. What that does to the coast's alarm is for the career.
- **Not built:** choosing in the night what to give up. The guns thrown over are not among the means, for nothing measured needed them.

**PC9 begun (2026-12-26): the whole evening played by typed orders alone.** A simple captain says "make for the entry", asks once a minute how the marks stand, and steers a point to either side of the course the master gave him.

- **"Make for the entry" could not be used,** though the aim in `status` suggests it. The master hove her to about seven cables short for want of room under her lee, and the flood took her away. With that mended the lead stopped him, and after that he hove
  to at the entry and was set on the shoal. A place in the orders may now be marked `through` (the track to go on by). He takes her right to it, does not heave to, and steers the track with the set allowed for.
- **He is 35 to 270 metres out** (twelve nights), by his reckoning. Finding it by the pilot's bearings came within 150 along the line and 120 to the side in the acceptance test.
- **Eight nights:** four came into the pool; one touched the weather bank and blew clear in seventeen minutes; three went on the lee bank between 16:20 and 16:22 and stayed there. Two of those three had come to the entry 160 and 235 metres down-tide.
- **Going out, one night of the four that reached the pool went aground by each way** (the light at the bar, the jolly boat leading, the compass alone), always on the east bank. This captain corrects once a minute. The eye that corrects continually got out every time (PC7).
- **Half an hour lost at the start loses the entry:** she is by then 760 metres down-tide of it, and cannot beat back against the flood. The pilot says so.
- **Mended for every level:** a boat's time to lay an anchor out is promised with the known set reckoned (14 minutes had been promised, and it took 35); and a ship bumping on a bank is told afloat less and less readily, not every few minutes.

**A newcomer's game (2026-12-26).** An agent that had read only the guide and the help played seed 21 offline. It found the entry by the spire and the sextant's angle alone, touched on the west bank, went in after dark by the compass and the lead, landed the passengers, and went
aground going out. What it found, and what was done (tests `test/orders/channel-counsel.test.ts`, `test/coast/lighten-order.test.ts`):

- **She was lost going out by setting her topsails.** They cast her head off to north-northeast, and under sail she could not lie high enough to come back. Every scripted captain had gone out under the sweeps, and never met it. The aim and the reminder now say "under the
  sweeps" when the wind leaves her less than 25 degrees in hand (ESTIMATE), and "what would you advise?" says which way she wants to go, what to steer, and to have the sail off her. A captain who did only what that said got out on nine nights of nine, and on nine of nine having set his topsails first.
- **The hour she would lift was worked out as she touched,** still running up the sand, and was gone by before it was read. It is told once she has stopped, as "in about" so long, by the master's own allowance.
- **After dark she was told to keep two marks in one that nobody could see.** She is told to go on by the compass, with the set allowed for, and the lead.
- **Wide of the line at the mouth the pilot asked to heave her to for the shoal.** He says which way the line is.
- **"We must lighten her", said in every level with a coast, answered to no order.** `lighten` is a new one: "start the water", "heave four guns overboard".
- **Asked for and now answered:** the water on the bar, the way to the pool, where the jolly boat is, and the officers' own "have the sail off her".
- **Left:** a question the first lieutenant has asked is closed by another order, and he asks again later: that is by design (T162, T193). *(The offers of more sail on the way in, which were a nuisance, are not heard now: three evenings listened to, 2026-12-28.)*

### The entry laid off, and what the user's game of 2026-12-26 found

The user, playing: "the 'entry' location is marked on the chart, but I think that's something that should have to be worked out from markings on the chart". So:

- **The entry is printed nowhere.** The captain rules a line from each mark, the other way about from the bearing the pilot gives, and marks where they cross (`src/orders/channel-entry.ts`, the intent `lay-off`). It is a place in the orders from then, in pencil.
- **Marked wrong, the master says so and does not move it.** He gives what each mark would bear from there beside what the pilot gives. Within four degrees (ESTIMATE) he makes it the same. "Make for the entry" goes to where it was marked.
- **"Ask the master for help"** gives the steps, with both ends of both lines named, as the user asked. "Lay off the entry for me" has him do it, for a player at the terminal, who has no rule.
- **The bar is told in words, and drawn only when it is asked for** (T280; the user, 2026-12-29: "he shouldn't draw it on a map - the text instructions are I think an interesting addition"; "players who want to ask for things to be drawn on the map can have that"). "Where is the bar?" is answered by where the entry is (`barPlaceWords`), and it stands in Renouf's directions. "Draw the sandbar", "draw the pool" (`DRAWN`, `deck-lexicon.ts`; the intent `lay-off`, part `bar`). "Make for the bar" is answered in words too, for a course straight to it goes over the sands. That such help costs the officers' regard is on the roadmap.
- **On the chart:** the rule names both its ends; it and the mark go to a crossing exactly; the Protractor gives the four angles (`tools/deck/src/protractor.ts`).
- **He asked to put her about while she was in stays** by the captain's own order. The captain said "no", and thought that he had stopped the tack. He had not: it was a later "set a course" that took its place. The master asks nothing of the lead now while she is tacking or wearing.
- **"Take in all sail" was not kept.** The master set the storm staysails some minutes later, in every level, because his table has no plan of no sail. In the pool she then sheered about her anchor all the evening, and the sweeps could not hold her head. Found by moving the entry half a metre, which turned the demo's evening
  from out to aground. After the mend, over eight small changes to where she came in: her head held eight times of eight, and out under the sweeps eight of eight. With topsails set in the pool, against the master's word, four of eight went aground.

PC1 to PC4 make a game that can be played in the terminal. PC5 is what makes it the captain's own. The user is asked to play after PC5, and again after PC8.

### The user's second game of 2026-12-26: on the east bank at twenty past four

The journal is `journal/2026-12-26T23-46-47-pilots-channel.jsonl`, in the worktree `scenes-16`. It was read against the ground and played on from where he stopped.

- **He laid off the right course and did not allow for the tide.** At four o'clock his fix was good, and SSE ½ E is the course from it to the entry. The stream set her two cables to the eastward in nine minutes. The pilot had told him so, and
  given a course for it, a minute in.
- **She crossed the line, with the rock and the mill in one, at eight minutes past four,** five cables outside the entry, and ran on over it.
- **From there she could not win back:** full and by at SSW she made three quarters of a cable to the westward in seven minutes, and ran nearly five cables in.
- **At a quarter past four the pilot said "more to the west", once.** The captain ordered south by east, the line's own course, and sailed beside it three quarters of a cable to the east.
- **The soundings were true, and so was the ground.** Two fathoms and a half is fifteen feet, and she draws eleven. Played on, she takes the ground within a minute of his stopping.

Mended: the pilot gives a course that closes the line, speaks again of a course that does not, and says when it is too late and she must stand out (`backToLine`, `channel.ts`). Played over with a tack at that word, she gets out.

### How fast to take her in (2026-12-26)

The user: "I was struggling when I last played through to figure out how far to run into the channel and ended up way too deep and running aground. I think the master should suggest reducing speed once we head down into the channel - 3 knots maybe?" In that game she came down at five knots
and a third, and was ordered to three only after she was over the bank.

**Measured,** with a captain who corrects her only once a minute, by the answer to "how do the marks stand?", from a mile and a half outside the pool, six nights at each hour:

- **At four o'clock, under the sail she has:** aground on 4 nights of 6. With the master's offer taken (three knots): 1 of 6, and that one after dark.
- **At eight minutes past four, under the sail she has:** aground on 4 of 6. With his offer taken (four knots): 1 of 6.
- **At sixteen minutes past four:** he makes no offer, for there is no time to go slower. Aground on 2 of 6. Taken in at three knots or at four all the same, she is aground 6 of 6: the marks are lost to the dark at about a quarter to five, before the pool.

So he asks once (`paceChecks`, `src/orders/channel.ts`): three knots where the light serves for it, four where it serves for that, and says which and why; else nothing. A captain who corrects her every twenty seconds by eye came in on every night at every speed: it is the slow correction that wants the slow ship.

### The bar taken for the pool (2026-12-27)

The user: "the marks as to where the shore is are confusing and break the game for this level, which is supposed to be navigation", and "I was supposed to put the spire and the mill at 64 degrees but that seems impossible or I went way too close to shore?"

**In that game** (seed 85979) she was well taken in: 11 metres off the line at the end. She anchored at half past four **on the bar**, with the spire 34 degrees from the mill, 1,475 metres short of the pool. Played on, she sits down there at two minutes past eight and stays till morning. What misled him:

- **The page drew the chart's shore on the sea,** a hatched line round the ship, with "Charted shore thirty yards" beside it. The sheet's shore was the half-tide line, which in this bay runs along the seaward face of the sands, a mile from the beach.
- **The chart printed that same line as the shore,** with the pool inside the land.
- **Nobody said that it was the bar,** nor how far on the pool was, nor anything of it when he ordered the anchor down.

**Mended:** no charted shore on the deck in this level. The sheet's shore is the high-water line (`ChartSpec.shore`), with the sands stippled before it and named. The pilot speaks on the bar (`on-the-bar`), and asks once before she anchors short of the pool (`asksShortOfPool`, `short-of-pool`). At anchor there, the aim says when she will sit down.
Tests: `test/orders/channel-short.test.ts`.

**The reason he gives was wrong, and is mended (the user, 2026-12-30):** he said that it dries there. The pool dries too, some twenty minutes later. What it has is room for her to swing, and to have her head turned out.

## Begun at the chart (T248; the user, 2026-12-27)

The user: "the ship should not be placed in its current starting location. It should be placed further north and east. So the ship comes down full and by heading south west on the opposite tack and has to tack at least once to the south east to hit the entry of the channel." And: "There should be a planning phase with the chart before the
mission starts, where the intro text is provided in the game engine (rather than now in the terminal) and the task is to locate the desired entry point, the direction of the channel and the ultimate pool location. These can all be figured out from the chart and the directions from the pilot."

- **B1. Where she begins, and the wind** (superseded: see "The beat to the entry")**.** North and east of the entry, close-hauled to the south-west. With the wind west she can lie no nearer than south-south-west, so it is west-north-west. That wind is also fair for the line in. **One thing is not as the user put it:** the turn from south-west to south-east is not through the wind, for
  a wind that made it so would come from the south, and be foul for the channel. She bears up for it. If the flood has put her down to the eastward she must go about in earnest to get back.
- **B2. The chart first.** The level opens at the chart, on the page, with the clock stopped. The pilot's directions are there to read, and four things to do, each ticked as it is done: the entry marked; the line ruled through the rock and the mill; the pool marked; then sail. Nothing is refused if he sails without them.
- **B3. The station pointer.** Two marks clicked, and the angle between them told at the pointer. With the angle set (64), its point runs round the places that have that angle and stops where it crosses a ruled line. A click marks a waypoint, to be named.
- **B4. The master at each waypoint,** by its name, as now (T244): he believes that she is there, by his reckoning.
- **B5. The west side.** The pilot's directions, the master's words and the calls keep her a little to the west of the line: the wind blows her off that bank, and the flood lifts her. On the east bank it holds her.
- **B6. The water under her keel** in feet when it is little (T249), in every level.
- **B7. Measured again** over many nights with the new beginning and the new wind, in and out, by each way of going out.

### As built (B1 to B6, 2026-12-27)

- **The list has three things and not four:** the entry, the line in, the pool. Sailing is the button beneath them, "Make sail". The game keeps the list (`src/orders/channel-plan.ts`), and the page ticks the line for itself when one of the captain's own lines lies over both the mill and the rock, for his lines are the page's alone.
- **The clock** stands while he marks the chart, measures or asks the master about it, and runs at his first order to the ship (`channel.planning`, cleared by the first step of the world). A question to another officer starts it, as in every level.
- **The orders** are a paper laid over the chart when the page opens, once for each game, with a paragraph by the narrator before them. In the terminal they are printed as they were.
- **The rule** laid from one mark lies against a second that it passes close by, so that the line through the mill and the rock is true without a steady hand (`layOver`, `tools/deck/src/station.ts`).
- **The station pointer** (`tools/deck/src/station.ts`) does what the user asked for in the way of the instrument: two arms on two marks. It serves on every chart. A real one has three arms and was coming into use in the 1790s for surveying (NOT VERIFIED how common it was aboard a sloop).
- **The master** looks over the pool as he does the entry: more than 4 degrees out, or more than 80 metres off the line, and he says so. He never moves it.
- **Her place at the start** is pencilled on the chart.

**Measured (B7, `npx tsx scripts/channel-nights.ts`), twelve nights each, a scripted captain who follows the pilot's directions:**

- **In,** calling the way every twenty seconds: 12 of 12 in the pool, between 16:23 and 16:36, at most 36 metres off the line. Calling it once a minute: 12 of 12, at most 22 metres off. Holding fifteen metres to the west: 12 of 12, at most 33 off.
- **Out,** under the sweeps with the jolly boat leading, and between the two lights: 12 of 12 each, clear at about 19:03. **Under topsails, 0 of 3:** the wind is only 56 degrees off the way out, so she cannot lie it, and is set on to the east bank. (Mended by the wind of 2026-12-28.)
- **Held thirty metres to the west** (six nights, once a minute): all six got in, and two touched the west bank at 16:11 and blew clear. So the directions say "a little" to the west.
- These say that the directions are enough, and not that a player will find it easy: the script reads its place truly and never dawdles.

## The beat to the entry, and out under sail (the user, 2026-12-28)

The user: "Why can't we have a west to east wind, start in the north east, beat down to get on the right answer with the spire, and then tack down towards the entry of the channel, trying to adjust for the set of the current and the drift from the wind? Once there, sailing more southerly along the channel to the pool?" And: "I'm ok with sweeps to turn her".

**What had gone wrong.** B1 took "heading south west" to the letter, and moved the wind to west-north-west so that she could lie it. That made the way out, north by west, closer to the wind than she can sail, so only the sweeps could take her out.

- **The wind is west by south.** The channel runs south by east and north by west, so it is on her beam both ways. One point is what makes the difference: with the wind due west, topsails got her out on 2 nights of 3.
- **She begins at a quarter past three, two miles to the north-east,** close-hauled to the north-west under plain sail. She stands on, tacks, comes down close-hauled to the spire's line, and turns down it to the south-east. The start is so timed that there is water on the bar when she gets there.
- **The stream is half what it was** (0.9 knots across the offing, 0.75 along the sands). At the old strength it set her so far to the east that the beat could not be won: 12 nights of 12 ended on the sands east of the entry. It is an invented stream on an invented shore, and was changed to make the beat possible.
- **Out under her topsails.** The sweeps turn her head to north by west at her anchor, hold it while she weighs, and are not wanted after. The master counsels the sweeps for the whole way only when she has less than 18 degrees in hand (`IN_HAND`; it was 25).
- **Coming to in the pool** (T273): "moor her with her head out" does the whole of it, and "round her up into the wind" takes her way off by the helm (`anchoring.md`, "Coming to by the helm"). While either is in hand the pilot leaves the pool to the master, and does not ask about anchoring short of it if she will come to rest in it.
- **A course inside the wind by the sands** is not answered with a question. The master takes the nearest she will lie, at once, and says so (`takeNearest`, `byTheSands`). While he waited for an answer she held on by the old course, and nearly every lost night ended on the east bank in just that way: 5 nights of 12 came in before it was mended, and 11 after.

**Measured** (`scripts/channel-nights.ts`; a scripted captain who follows the pilot's directions, and reads her place truly):

- **In,** tacking when he will come to the spire's line fifteen hundred metres short of the entry, and calling the way each minute: 11 of 12 in the pool, between 16:15 and 16:45. The twelfth touched on the bar, 59 metres off the line.
- **In,** tacking sooner, nine hundred metres short: 5 of 6. The sixth fell to leeward of the entry, on to the sands.
- **Out,** her head turned first: under topsails 12 of 12, clear at about 18:33; under the sweeps 4 of 4, at about 18:58; between the lights 4 of 4, at 19:00.
- **"Make for the entry" from where she begins** brings her there by the master's own beat a cable to leeward of it, and too early for the bar. It is the worse way, and the pilot says what is wrong when she gets there.

**Two pages before the chart.** The first is d'Auvergne's order in the form of the time. The second is where the captain is: in his cabin with the master's charts and tables and the pilot's word, what hangs upon taking the ship in, the tide, and the three things to do. What the pilot told him at length is folded beneath. In the list by the chart each of the three opens to its own bearings and its own way of working, so none sends him back to the order.

**The chart** is drawn as a surveyor of the time drew one: a worn coast with a headland on either side of the cove, the hills shaded with short strokes, a title, and the sands with no channel in them. The pilot's crosses are in charcoal with his bearings beside them, and across the sands he has written that there is a channel and a pool. The coast itself was reshaped and not only its picture (`shoreAt`, `src/coast/pilots-bay.ts`), so the land seen from the deck is the land on the chart. The marks, the channel, the pool and the beach are where they were.

### Out of the pool under sail (the newcomer's play, 2026-12-28; as built)

An agent that had never seen the level played it, and lost her twice in the pool. Both faults are mended.

- **Sail set with no way on her.** Her head falls off to leeward while she gathers way, and she drives 15 to 60 m to the east. The sand is within 80. From 30 m west of the line she went out clear 6 times of 6;
  from 10 to 40 m east of it, 11 of 16. Pulled up to the line by the sweeps first, and the sail set when she was moving, she went out clear 12 of 12, from the line and from 45 and 65 m east of it.
- **Measured again 2026-12-31** from rest in the pool: in six winds from WSW to WNW. All plain sail lets her slide 28 to 37 m in any of them, the topsails alone 15 to 96 m, the more the farther ahead the wind. The room he wants goes by both (decisions.md, "the captain's course is steered").
- **So the master asks first** (`src/orders/to-the-line.ts`, the finding `line-first`), once in a night, when sail is ordered with the sweeps manned and she lies too far to leeward for that sail in that wind (till 2026-12-31: less than 20 m to windward). Where all plain sail would serve and the topsails would not, he asks for that instead. Yes, and he pulls her up to
  it, and then sets the sail and steers north by west. It is an aim in hand (`orders-as-aims.md`). The way out ordered meanwhile is steered at once, and the sail set with it. Another course ends it, and he says the sail is not set.
  The captain may take the helm on the way up: while his course is still bound out (within 60 degrees), the sail waits for the line as before. The way out ordered over the open question does not lose the sail: he asks once more, and then does as he is told.
- **Pulled and not sailed, she steers the course ordered,** however near the wind: the master no longer makes it "full and by", nor says that she will not lie it.
- **Whole nights** (`scripts/channel-nights.ts out --out sail`): 24 of 24 out under topsails, clear at about 18:36.
  No, and the sail is set as ordered. Sail ordered while she rides waits for the anchor as before, and he asks when she is free.
- **A course ordered while the anchor came up** was turned into "get her under way": he took the ship and set the topsails, which nobody had ordered. With the sweeps manned the course is now steered under them in the channel, and no sail is set.

**Too far to windward, 2027-01-01.** An independent player anchored a hundred and twenty metres west of the line, in the breadth of the pool. Ordered to pull her up to the line, the master said that she was well up to it already, and had her topsails set. She was on the west bank in two minutes. He had taken any place to windward of the line for a safe one.
Now he knows better (`farUp`, `to-the-line.ts`). More than fifty-three metres to windward, and about to weigh with her head out, he says how many yards off the line she lies and asks to bring her over with the sweeps first. She is turned where she lies, rowed across on a course most of a right angle from the way out, and let go on from thirty metres off. Tried in three winds from south-west by west to west by north, she came out clear each time (`too-far-up.test.ts`); before, she took the ground in all three.

## Why the ship goes in: the men on the beach (the user, 2026-12-28; T252)

The user, playing: "we need some decent reason for why we wouldn't just send the cutter in on the same wind". They were right. Four people and their bags are one trip for a cutter, which can cross the sands anywhere near high water.
In March 1796 Pellew's squadron landed 1,700 muskets and 210 barrels of powder on this coast by cutter, lugger and flat-boats, "always carried on by night, and on the open coast", with the ships miles off
([Parkinson, *Life of Pellew*, chapter VI](https://pellew.com/Exmouth/Exmouth%20003/Chapter%2006%20-%20VI.htm)). The words in the level that made the cutter's trip dangerous were ours, and false.

**The user's answer.** The four passengers go in with gold for the rebels. The same night a body of royalist soldiers is to be brought off the beach. That is many trips for the boats, and can only be done from the pool.

**It holds by the game's own figures.** From the pool to the beach is 450 metres, six and a half minutes' pull. From the offing it is an hour each way. Water serves on the bar from thirteen minutes past four until seven minutes to eight, and the
friends show their light at half past five. So a boat from the offing makes one trip, and one from the pool about five. A cutter of her size holds about 26 people in moderate weather (May, `docs/references/ships-boats.md`): with ten men to pull and steer her, sixteen soldiers.

**What follows from it, in the week (the career's part, after the user has played the night):**

- D'Auvergne has put arms for these men aboard the Pelican.
- In the days between, they are landed at a battery and storm it, with our marines and one of our officers. She has the force to destroy one or two forts at small cost to her own people, and it is Frenchmen who attack Frenchmen.
- The last pickup is of the four alone: one trip for the cutter, from the offing, and no channel to find.

**The keel.** By the Articles of War (article 26) a captain could be tried for any stranding by his neglect, and for hazarding his ship. D'Auvergne speaks of it: he knows that a captain is bound to report it if his keel touches the bottom, and nothing of this service will ever be reported or recorded.
So a grounding counts only if the service fails by it. The ship's log is false by his order: it says that she was raiding along the coast, and has nothing of the four, the gold or the soldiers (the user).

**The steps**

- **RB1. The men on the beach.** A second party, ashore from the start: sixty royalists (ESTIMATE: at first a hundred, and changed on 2026-12-28 when the trips were timed at eighteen minutes, for no management of the boats could have brought off a hundred on one tide), who come down when the four have landed and been met. "Bring off the soldiers" sends the boat for them.
- **RB2. To and fro.** A boat sent for more than she holds goes to and fro until all are off or she is recalled, as an order kept until it is done (T247). Sixteen in the cutter, six in the jolly boat. The first lieutenant tells the count as each load comes up the side.
- **RB3. Two boats.** The cutter and the jolly boat at once. The jolly boat has another use, for the pilot must be at the bar in her with his lantern before the ship goes out: so the captain chooses when to take her from the one work for the other.
- **RB4. The last trip.** The first lieutenant counts what is left against the water on the bar, and says when a boat sent now would not be back in time. Those left behind are left behind, and it is the captain who says so.
- **RB5. The orders and the notes:** the four, the gold, the soldiers, the arms, the keel and the log. The page of notes says plainly why the ship must go in, in numbers of trips.
- **RB6. Measured:** how many come off by one boat, by two, and with the jolly boat sent to the bar in time, over several nights.
- **RB7. The week and the pickup** (now `the-royalists.md`, T256) (the career), with the storming by the soldiers added to `storming.ts`. After the user has played the night, and by the rule that nothing is joined until it can be played from the page (T242).

**Changed the same day, T256:** the men are a hundred and twenty now, and the light shows as she anchors. `the-royalists.md` has it, with the figures; those below are of the evening as it was.

**As built, 2026-12-28 (RB1 to RB6)** (`src/orders/ferry.ts`, `test/orders/ferry.test.ts`)

- The party `soldiers` (`ShoreParty.ferried`) is ashore from the start, and comes down to the cove when the four have been landed: at once if they were met, twenty minutes later if not.
- The cutter's trips are the landing's own errand (`landing.ts`), each with a load. The jolly boat is a place on the water and no vessel (`Shuttle`), as she is when she lies at the bar, because there is one boat rope and the cutter has it.
- **Timed:** a trip is eighteen minutes for the cutter and fifteen for the jolly boat, the men up and down the side counted. With both boats at it from six o'clock, fifty and more are aboard by seven; the cutter alone brings off forty-eight by ten past.
- **The tide:** he reckons forty minutes to weigh and be out over the bar (`GETTING_OUT`). A boat that would be back later than that is kept alongside, and the captain is told. His order sends her once more, and he is told again (2026-12-28; until then it sent her to and fro till the beach was empty).
- **The master's suggestion of the jolly boat for the pilot** waits until seventy minutes before the bar shuts (she wants half an hour to be there; it was fifty-five, and a newcomer had her light for the last quarter of an hour only) while there are soldiers on the beach.
- **Not built:** soldiers seen on the beach or on deck; the boats' loads on the god view; RB7. A boat still away when the ship weighs is as in any level.

**In the god view (built 2026-12-28)** the cutter's errand says how many are in her, aboard us and on the beach, and what the jolly boat is about.

**Seen aboard (built 2026-12-28).** As they are counted up the side the soldiers sit down along the bulwarks, between the guns and out of the way of the hands, in both views of the deck
(`broughtAboard` in `tools/deck/src/crew.ts`, from `own.brought` in the captain's frame). No more than twenty stay on deck; the rest are taken to be below. At quarters all of them are. They wear what our own hands
wear, for the page has no countryman's dress yet. On the beach they are not drawn: it is dark by the time they come down to it.

## The pickup in the same bay (the user, 2026-12-28)

The user: "Then we return, and we simply pick up the four with the cutter". `npm start pickup-bay`, by name only; the career keeps the older pickup
(`pickupLevel`) until the user has played the channel. `pickupBayLevel` (`src/cli/pickup-bay-level.ts`) takes the career's facts as `pickupLevel` does, and the royalists aboard after them.

**The tide on those nights** (the game's own, the ship's hours; neaps):

- **The 6th:** high water 22:24, 8.9 m. Water for the cutter on the bar (a metre) from about 19:10 until 01:40. Their light at half past seven.
- **The 7th:** high water 23:30, 8.7 m. The light at half past eight. The sands have 0.7 m on them at the very top, too little for a boat to trust to.
- **The 8th:** high water 00:45, 8.7 m. The light at half past nine.
- **The 9th:** high water 01:56, 9.0 m. The light at eleven.

So the older pickup's eight o'clock serves on the 6th alone. The boat cannot reach the high-water beach over the sands at most hours of any night, and on the 7th at none. By the channel she has over six hours on every
night, and lands at the inner edge of the pool, where the four come down over the sand to her. All four nights serve.

**The ship** would have from four inches to a foot and a half under her on the bar at the top of the tide, in the dark. The order says that she is to lie outside, and the master says why.

**How it works:**

- `ShorePlace.lane` (`src/coast/beach.ts`): a place come at by a channel. The boat makes for its mouth, keeps to the line in and out, and ground that she touches short of the beach is not her beach (`laneIn`, `landing.ts`).
  Without it she took the edge of the bank at the bar for the beach, and had the four into her there, a mile from where they stood.
- Their light stands on the channel's line, so that a boat which keeps it S by E is in the channel.
- `Service.water` and `src/orders/boat-tide.ts`: the hours of the boat's water, and when it is too late to send her. The aims, the boat's order and "come back tomorrow" go by them.
- `src/command/boat-channel.ts`, `src/present/boat-tide-words.ts`: what he may ask of the channel, and the answers.
- `src/present/pickup-out-words.ts`: the last page, of the older pickup too.

**Measured** by a captain who does as he is told (`npx tsx scripts/yes-man.ts pickup-bay:6 pickup-bay:7 pickup-bay:8 pickup-bay:9 --seeds 1-6`):

- **The 6th:** five of six bring off all four. On seed 5 the surf is too high, and he comes back tomorrow, as the first lieutenant puts first.
- **The 7th, 8th and 9th:** six of six each.
- **None goes aground.** Most take three and a half to four hours of the game and 42 to 48 typed lines, more than a third of them "what do I do now?".
- **Two are long** (the 8th, seed 6, and the 9th, seed 1: about six hours, 97 and 88 lines). The master is out by six cables in the one and fourteen in the other, after hours in the dark, and anchors her where their light cannot be seen. The first lieutenant has her weigh and
  stand to the westward, which is forty to fifty minutes at the capstan, and then it is seen. This is left as it is.
- **In six other winds** (seed 3 on the 7th, a westerly of 18 knots and a northerly of 14 the hardest) all four are brought off.
- **A captain who presses `next` and answers nothing** loses her: hove to off the beach she drifts on to the sands in an hour and three quarters. He is asked about the anchor when she comes there, and warned nine minutes before she touches.

**To join it to the career** (J4 of `the-night-joined.md`; not done here): a career that had the channel's night starts `pickup-bay` in place of `pickup`, with the same night, wind and cove, and the count of the royalists aboard. Its end is
read by `pickupEnded`. The places that ask whether a level's name is `pickup` must know this name too (`career-flow.ts`, `game.ts`, `saves.ts`, `play-career.ts`): otherwise the career writes the night down as a landing.

## Aground: which side, and sail to press her off (the user's UAT, 2026-12-28; T253)

- **Which side the bank is** is told as she touches, on the slate, and in answer to "are we aground?", with the feet of water on either side (`src/orders/on-the-ground.ts`). In every level.
- **Aground and nothing under the keel are two things.** The slate says AGROUND, where and on what; or, afloat, that there is nothing to spare.
- **Sail to press her off.** The ground's physics already let her sails drive her off a bank to windward. At nine knots of wind, wanting six inches of water with the tide making, she is clear in ten and a half minutes under bare poles, seven under topsails and five under all plain sail. Two things were wrong. A course ordered aground made the master
  box her off, which took in the sail that the captain had set: now he says that she won't turn till she floats, and leaves the sails alone. And her heel did not lift her keel: now it does, up to about seventeen degrees, past which the bilge is the lowest of her (ESTIMATE).
- **The master offers it:** with the wind off the bank, more sail to press her off, before the first lieutenant's anchor; with the wind on to it and sail set, to take the sail off her.
- **The pilot calls the line before she is on it.** The user came back to it from the east at four and a half knots, steering south by west, was exactly on it at 16:28 and aground on the west side a minute and three quarters later, the rock then 1.7 degrees open. The pilot had said nothing till she was past. He now says "They're coming in one" half a minute before,
  with the course that keeps her there (`crossing`, `src/orders/channel.ts`). Off the pool a degree on the marks is most of the way from the line to the sand.

## The land (the user, 2026-12-28; T255)

The user: "The land right now is barren and only shows our landmarks. It might be worth trying to build a more realistic landscape (with more trees near the cove, where the flash of
light comes from) so the approach is more complex. Don't add houses or smoke - this should be an abandoned line of coast."

- **The ground** (`src/coast/pilots-bay.ts`, `VALLEYS`, `hill`): hills to seventy metres behind the cliff, and five valleys that run down to the shore. The first comes out at the
  head of the cove. One, dry and bare, is where the line in lies: the white rock is at its foot and the mill at its head, and the two are seen up it. The spire stands on a low bare hill, and the lone tree on the west head.
  Everything below thirteen metres is as it was, so no depth, tide or beach has changed.
- **The woods** (`src/coast/pilots-woods.ts`): about ten thousand trees and bushes, in the same places in every game. Oak (russet or bare at the end of November) and holm oak fill the
  valleys and come down to the head of the beach, where the friends show their light. Thorn and gorse stand about on the hill, laid over by the west wind. No house, no smoke, and no field:
  the new view's hedged fields are not drawn on this coast. It is for the eye alone. No rule of the game reads a tree, nobody hides behind one, and a light is not hidden by one.
- **What is kept clear, and tested** (`test/coast/pilots-woods.test.ts`): the upper half of every mark can be seen over the hills and the trees from where the pilot uses it. Nothing stands
  between the friends' light and the sea. Beside the lone tree nothing stands higher than its foot (more is kept clear since 2026-12-29: "The lone tree moved", below). There are a hundred and more tall thorns elsewhere along the shore.
- **The marks' heights are changed to suit the ground:** each stands as high above it as such a thing does (a spire of 30 m, a tree of 16, a rock of 10, a mill of 20). Their places on the chart, and so every bearing and angle,
  are as they were (the tree's place was moved on 2026-12-29: the next point). Two of the mill's arms are broken off, and the lone tree has a long bare trunk with its leaf on the lee side.
- **The lone tree moved** (the user, 2026-12-29: "I had a terrible time finding the lone tree this time ... it should be moved forward towards the water so it really stands distinctly alone"). It is
  2,420 m from the entry and not 2,690, on the same bearing, SW, so the entry and the 84 degrees are what they were. It stands sixty metres from the edge of the cliff, on a bluff of its own (`HEAD` in
  `pilots-bay.ts`: 47 m high, level on top and nearly 400 m broad), and the moor behind it lies in a hollow. Moved alone it would have had the hill behind its crown; now it has the sky behind it from its foot up. Within four degrees
  of it no other tree is to be seen, from where he begins, where he goes about, where the user lay hove to, and the entry (`ALONE` in `pilots-woods.ts`). The thorns that may be taken for it are farther along the shore.
- **A mark's name is not written over it till the captain has found it** (`foundMarks` in `tools/deck/src/landmarks3d.ts`; decided here): the glass held on it for two seconds, or its bearing asked for. Before this the page printed all four names on the
  shore, and pointed to them from the edge of the picture, so that there was nothing to look for however the land was drawn. The pilot has a page on how to tell them, "Renouf, of the marks". To go back, `foundMarks` returns the whole list.
- **On the page:** the land sheet sends this coast in blocks of 50 m (others 200) with its trees, once. `tools/deck/src/woods.ts` and `woods3d.ts` draw them in both views; a tree within 700 m has a trunk and boughs, and one
  beyond 2300 m is plainer still, for they cost a picture drawn without a graphics card a third of its time. While the chart covers the deck, the deck is no longer drawn behind it.
- **Not built:** the shadow of the woods upon the ground, and trees upon any other coast.

## Played as told (2026-12-28)

A scripted captain says yes to every question, gives the order an officer puts in brackets, and steers the course the pilot names. He knows nothing else. Of twelve evenings, two reached the pool.
What misled him, each now with a test in `test/orders/channel-early.test.ts`:

- **The pilot called her back too late.** He reckoned five knots and a half in a straight line. She had to beat back against the wind, with the stream setting her east. `timeTo` (`channel.ts`) now reckons the boards
  with the master's table, the wind and the set, as the chart's "how do we beat up to it?" does.
- **The first lieutenant had her stand in while the pilot had her stand off.** `tooEarly` is the one answer that both read. She stands off full and by, and not on the course out, so that she keeps her place to windward.
- **The master turned her back for the lead** on the pilot's own way in, and asked for three knots half an hour before there was water. `pilotConsIn` and `boundForEntry` say when the ground is the pilot's to speak of.
- **The master had her anchored** under his lee, off and on for the water: half an hour to weigh again, and the light gone (`offAndOn`). At anchor outside, the pilot now says when to weigh.
- **At the entry but wide of the line, nobody gave a course.** The pilot now speaks of the marks from half a mile outside the mouth, and says when to steer along the line (`atTheEntry`).
- **"Make for the entry" under bare poles, with the master casting her already, went round for ever** (`issueSteps`, `orders.ts`), and the captain was told "I don't understand, sir". It could happen in any level.
- **Clear of the sands, the last aim named no order,** and the night never ended for him.

- **"Ask the master for help" stood first in the first lieutenant's bracket after the help had been given,** so an obedient captain asked for it till the light went.
- **The sail came off at four cables whatever her speed.** With three knots and a half on she died at the foot of the pool and swung on to the bank. The distance now goes by her way (`POOL_AT`).
- **The stream anchor laid out to haul her off was still down when she floated,** and nobody said so: her sweeps pulled against it for forty minutes, till the bar shut. In every level the first lieutenant now
  offers to slip it, or to weigh it (`hauledChecks`, `anchor-watch.ts`).

**Measured** (`npx tsx scripts/channel-as-told.ts <output prefix> 1,2,3`, seeds 1 to 24; failures among all of them were read and mended, so it is no test on fresh seeds): of twenty-four evenings, twenty-one land the passengers, and eighteen of those have the ship out the same
night. Two run out of light, set to leeward of the entry time after time, and come back tomorrow. One goes on the sand before the pool and lands nobody. He brings off sixteen of the sixty royalists, or thirty: a
captain who answers the friends' light at once and sends both boats brings off thirty-eight, or forty-four (eight evenings), and still has her out. Nobody has yet brought off the sixty.

**Measured again the same day,** with a hundred and twenty on the beach, after four mends on the way in and out: the topsails advised on the way out (`sailServes`); the master leaving the rising ground to the pilot
while he takes her up to the entry by order (`boundForEntry`); no offer to anchor just gone about (`entryOrdered`); and the pilot judging whether she leaves his line by her way over the ground and not by her head, which the
master points to windward for the stream (`pilotConsIn`). Of sixteen evenings all sixteen land the passengers and are out the same night, none aground. Eight (seeds 1, 5, 7, 8, 31, 35, 39
and 43) had been played before, four of them read while mending; the eight from 51 to 65 were fresh.

**"All sixteen" was luck.** Later the same day, on seeds never played before, each time after further mends: nine evenings of eleven (seeds 85 to 105), thirteen of fourteen (107 to 133), and fourteen of fourteen (135 to 161).

**These figures are of a pilot who knew too much.** He steered her by the true stream, and in the dark by her true place. The user saw it from the play (2026-12-28), and it was taken from him (T257, below, with the evenings measured again).

## What the pilot knows (T257)

The user, 2026-12-28: "It sounds like the pilot has god's view information? All he should know is what we know: keep the rock and mill lined up from the entry point to the angles marking the pool. Why would he know more than that? If we are separating the rock and mill, I think it's helpful for him to complain and point out the course to get them back to lined up."

What he goes by is all in `src/orders/channel-sight.ts`:

- **How far the marks are open,** in breadths of the white rock, which is how an eye judges it.
- **How far in she is,** by the spire's angle from the mill, read to a quarter of a degree. Wide of the line it puts him a little out, as it would a man with a sextant.
- **How the marks have been drawing,** watched for three quarters of a minute, and before that her head and the log.
- **The hours of the bar,** from the tide table.

What he does with it:

- **The marks open:** he names a course by the whole point: two points to one side of the course that has been holding them, three or more if they are wide open, or as near the wind as she lies.
- **The marks not closing though she is steered so:** he says that the course won't bring them together, and names one a point or more further across. If she can lie no higher, and she is outside the bar, he sends her round again. He counts only on a course she can lie: once he named one, the master said that she would not lie it, and a minute later he sent her about.
- **The course that holds them in one** is what the master brought her in on, till he has seen how they draw (T269, below). If the marks open while she is steered so, he makes it a point more, and says only that they are opening: it is no fault of the course ordered. The helm altered, he judges afresh how they draw.
- **At the entry** he speaks as soon as the water will be on the bar by the time she comes to it. He used to wait for the hour itself, and the master had her put about for the lead in the meantime.
- **In the dark** he says once how far on the pool was and how the marks stood when he lost them, the line by the compass, and to keep the lead going. By the log he says when she should be in the pool.

**Measured again** (`scripts/channel-as-told.ts`, a captain who does only what he is told; four sets of sixteen evenings, no seed played before; the first set on the first form of it, each later one after mends to what he says): sixteen of
sixteen (163 to 193), sixteen of sixteen (195 to 225), fourteen of sixteen (227 to 257), sixteen of sixteen (259 to 289). The two that failed (229 and 241) came to the entry to leeward of the line, were sent round, came to leeward again, and lost the
light. Played again after the mends they still fail, and the officers no longer contradict one another there. Three of the others touched the sand and came off: 197 on the way in, and 257 and 281 at anchor at the pool's eastern edge. So he needed the god's view for
nothing: the marks alone take her in. It is a captain who obeys every word at once, and says nothing of one who does not.

What still goes by the truth, and why:

- **The level's stages** (`channelStage`): the level's own bookkeeping, which decides when the friends show their light, for one.
- **What quiets the chart's warnings** as she stands out again (`standsOutOver`, `byTheSands`, `offAndOn`), and the way out by the two lights, which are in sight (`channel-lead.ts`). Two things from it are said: the yards to the line between the two lights, judged by eye; and, going out, that she is over the bar or clear of the sands, which the lead tells.
- **Which side the bank lies when she is aground** (`channel-sand.ts`): a cast of the lead round the ship finds it.
- **Outside, on the way to the entry, he and the master know the tide by his memory** (`pilotSet`), which is made from the true stream with an error in it. That was settled with the Jersey pilot (T219). Inside he makes no use of it.

## The marks closing (T269; the user's play, 2026-12-28; as built)

She stood in from the west of the line, south-southeast half east and then south-southeast, with the marks closing at 45 m a minute. The pilot said twice that the course would not bring them together, and gave southeast by east and then southeast, which would have taken her over the line in under a minute and on towards the east bank. He had taken the slant she came in on for the course that holds the marks in one.

- **While the marks close he does not speak against the course.** By the bar she is to be where there is water for her, and where there is so already they are to be in one within two minutes. The helm but now altered, and her head well across towards the line, he looks for a quarter of a minute first.
- **The course that holds them** he finds from how they draw. What she goes across the line, less what her head promises, is the set and her leeway. He keeps it as a speed, because as an angle, found while she was slow, it was twice too much at four knots. Till he has seen it he takes the course she came in on only if it is the line's own or to the westward of it.
- **"They're coming in one"** is called the earlier the more she has to turn: twenty seconds, and six tenths of a second for each degree.

## Coming up to the pool (T270; the user, 2026-12-28; as built)

"We're in the pool, Captain. Shall we let go the anchor?" was asked with the spire sixty degrees from the mill, and the orders say sixty-four. The user: "we're approaching the pool and you should consider dropping anchor when your readings are showing us there." So, short of 62 degrees, he says how the angle stands and what it is to be, and leaves the moment to the captain. From 62 to 66 he asks. Past that, with way on her, he says that she is through the middle and must let go. If her way is all but gone short of it he asks where she is. In the dark he goes by the log, as before.

## She will not lie there (T267; the user's play, 2026-12-28; as built)

Hove to at ten past three off the entry, a cable to the east of the line, she was half a mile to leeward of it forty minutes later, and nobody had said so.

- **The master says so once in good time,** within eight minutes of the place from which she can no longer fetch the entry on one board, and offers to fill and stand off on the tack that wins to windward. He says it again when she has gone past it, with how long the beat back is and how long there is to begin it in. When she can no longer be in the pool by the light he says that, and offers to anchor her outside for the boats.
- **By what he can know:** his reckoning, the stream as the pilot has told him of it, and her drift by the log line.
- **He keeps clear of the pilot:** he is silent for five minutes after the pilot's call, and if the call is that near he offers to make for the entry and not to stand off.
- **Her drift measured,** and the beat back: filled at 15:24 she was 21 minutes to the entry, at 15:30 30, at 15:36 33 (and in after the light). By his figures 24, 31 and 38.
- **The pilot's call** begins with the hour of the water by the clock.
- **Played as told, seeds 1 to 8** (`scripts/channel-as-told.ts`, with the marks and the pool as above): all in the pool with the light, none on the sand, before and after. She anchors between 16:07 and 16:19, up to a quarter of an hour later than before, for he stands her on to come from the westward and has her let go farther up. In the first six the pilot corrects the helm 35 times, and not 56.

## The officers' faults, from the whole mission played (2026-12-28; as built)

`docs/review/mission-2-whole.md` lists them. All of it is in `src/orders/` unless another folder is named.

- **She lies outside by the captain's word** (`channel-lie-outside.ts`; the user: "playing it safe isn't terrible"). "Anchor outside the sands and send the boats in" is an order (`anchor` with `outside`). The master takes her to the entry and begins to round her to two and a half cables short of it, for she runs on a cable and a half
  while he does it: brought to at the entry itself, she had the anchor down in five fathoms where he looked for seven. The first lieutenant says once what is given up. `Channel.outside` keeps his word, and the pilot's counsel of the marks and the bar and the calls to weigh are not raised while it stands. "Make for the entry" ends it.
- **Anchored outside by a plain order,** he is asked once which he means: "lie here", or "wait for the water" (`lie-outside`). A no to the pilot's "Shall we weigh?" is taken as lying there too.
- **Ground that dries** (`dries-here`): the anchor ordered down to seaward of the bar where she would sit down, the master says at what hour, and asks to anchor farther out. A no lets it go there. "Anchor off the entry" is brought up where she floats without a question.
- **One voice at the entry too soon** (`arrivedEarly`, `channel-way.ts`): the master stands her off himself on the pilot's tack. Before, he steered for the bar, asked in the same minute to put her about for the lead, and the pilot had her stand off to windward.
- **Short of the pool,** "next" puts the landing's own question (`channelStep`).
- **Said wrongly, and mended:** the lee shore on the pilot's line, standing in; "steer north by west" when she steers it, and "weigh anchor" with the capstan manned; the light due at half past five, told to a ship in the pool that is shown it at sunset; the jolly boat to be picked up after the night was over.
- **Her head turned in the pool:** she took the ground aft when she lay by the east bank with the tide still low. The master now asks for the turn when there is water all round her as far as her stern reaches (`roomToTurn`, `channel.ts`). The wind and the tide may still swing her on to that bank by themselves.

## The smart way: the last load fetched while she goes out (the user, 2026-12-28; as built)

The user: "The boats can fetch men while the ship is making its way out of the channel ... the "smart way" could be for the captain to collect 54-76 men on board and then weigh anchor and head out of the channel while sending the two boats back for one more load, and meet those boats out in the deeper water."

It works because the bar shuts on the ship at about a quarter past seven, and on a boat, which wants a metre, not till about twenty-five minutes to nine. **The thought is the captain's to find.** No officer puts it to him, and "what do I do now?" gives the plain step as before.

**What stood in the way** (played by script on the game as it was, seeds 1 to 4): six evenings of eight went on the sand. As soon as the cutter was on her way back, the master asked to heave to for her, in a channel two hundred yards wide, on the ebb; and a yes to that is the end of the night.
The rest was words: the plan could not be said, the first lieutenant asked to belay weighing, nobody said to wait for the boats once she was out, and there he wanted to run down to a cutter that was coming to us.

**As built** (`src/orders/channel-meet.ts`, `src/command/meet-outside.ts`; `test/orders/channel-meet.test.ts`):

- **Nobody asks to heave to among the sands** (`noRoomToLieTo`, `channel.ts`), whether or not the plan was spoken of. The first lieutenant says that the cutter must follow her out.
- **The order:** "have the boats meet us outside", alone or with the rest of the plan in one line. A captain who only sends a boat and weighs has done the same, and is told who is not back yet.
- **Told of it,** the first lieutenant says what it risks: a pull of a mile and a half in the dark with the boats full, and no news of them till they are alongside. He keeps no boat alongside for the ship's tide after that, and asks to weigh in time although one is at the beach (`time-to-weigh`).
- **Clear of the sands,** he asks of himself, once, to lie to for whichever boats are still to come, and the clock stops for it (`boats-to-come`; `boatsToCome`, `channel-sand.ts`). It is said on any night and not only on this plan: it used to be the answer to a captain who asked, and a ship that ran on was missed in the dark by her own cutter. They go in again from there of themselves, while there is time to be out over the bar again.
- **The light at the bar is not dropped.** The jolly boat is either there with the pilot or at the beach, and the first lieutenant says so when both boats are sent. Without her light he goes out by the compass alone.

**The boats rowed over dry sand, and every count before this was too high.** Coming off to a ship outside, the cutter steered along the cove's own line, which leaves the channel, and crossed the bank 200 metres wide of it with the ground two and a half metres clear of the water. A boat upon a landing is not
held by the ground (`stepGround`), so nothing stopped her. The jolly boat pulled straight across the banks. Both now keep to the pilot's line (`landing.ts`; `byChannel`, `ferry.ts`). No boat is sent in from outside when the bar would be dry before she was over it again (`lastOverBar`; `BOAT_WANTS`, the metre of the pickup night), and the first
lieutenant says so: from where she usually lies, the last goes at about twenty past seven. Nothing else in the physics or the times was changed. **Measured** (`npx tsx scripts/channel-smart-way.ts <prefix> 1,2,3,4 cutter|both|quick|pool`), the men brought off at seeds 1, 2, 3 and 4, none aground:

- **As told** (`scripts/channel-as-told.ts`): 54, 70, 54, 70. While the boats crossed the sand it was 54, 76, 70, 76, with other faults since mended.
- **As told, then the cutter sent for the load and the jolly boat at the bar:** 64, 80, 64, 80.
- **As told, then both boats sent, and no light at the bar:** 76, 86, 76, 86.
- **Both boats at it from the first,** and then as told: 60, 82, 66, 82. With the plan: 88, 104, 88, 104.
- **Anchored outside from the first** (`channel-as-told.ts ... outside`): 22 each time, as before.

From outside, the berth decides it. The cutter must be back from landing the four before she can go for the men. Close off the entry she is back at twenty past seven, and both boats bring their twenty-two. Half a mile farther out she is back at twenty-seven minutes to eight, too late, and only the jolly boat's six come off (one evening played at each, seed 1). The first
lieutenant says which it will be before the four are sent (`loadAfterFour`, `trips.ts`), and keeps the cutter alongside if she comes back too late (`keptForBar`, `ferry.ts`).

**A boat lost in the pool, and mended:** at seed 2, both boats at it from the first, the cutter left the channel as she came out to the ship at anchor outside, and went round in the pool with sixteen men in her till the ebb left her dry. A way among shoals is laid on the lowest water of the next two hours (`shoalRoute`), and so there was none over the bar, though she would have been over it in half an hour. A boat bound out over the bar now keeps to the pilot's line (`outByLine`, `channel.ts`), the cutter as the jolly boat did.

She gains a load for each boat while the ship goes out, and the boats are the sooner sent in again from outside.

`src/exercise/ways.ts` does not hold it: that table is of the sea trials, whose par is a time, and the channel has no par and shows no score.

**Not settled:** going out with no light at the bar cost nothing on any of the eight evenings played so (both boats sent, at four seeds, in two ways). The steady course held her in the channel.

## The water ends the ferrying (T277; the user, 2026-12-29; as built)

The user asked for "a reasonably factual answer" to why the boats cannot fetch soldiers all night: "the water is too low, and the mud between the coast and the boats is waist deep and the men will drown trying to get to the boats". It takes the place of nine o'clock, and the figures and the hours for the boats in "The smart way" above are from before it.

**The hour is the tide's.** Between the pool and the beach is a flat about 230 m wide which dries as high as the banks, 8 m (`PILOTS_FLAT`, `pilots-bay.ts`). The cutter with men in her floats in 0.6 m and the jolly boat in 0.5 m. On the falling tide of the 28th the flat has too little for the cutter from about 19:28, and for the jolly boat from about 19:31 (`flatDries`, `ferry.ts`).
To cross it, load, and be off it again, the cutter must be at its edge by about 19:18 and the jolly boat by about 19:23. The bar has a metre for a boat till 20:37, so it is never the bar that ends it for them. A ship in the pool is a few minutes from the flat. From half a mile outside the bar it is forty minutes, and the last boat leaves her at about twenty to seven.

- **Nobody is stranded.** Her officer looks at the edge of the flat (`flatServes`), and turns back if she could not be off again. In the measures below no boat took the ground.
- **The report** is made once in the night, by the officer of whichever boat finds it first (`FerryCount`, `how: "mud"`; `kept`, if she was about to be sent). With no boat at the work the first lieutenant says it by the tide (`gone`). The clock stops for it, except for a ship under way. After it `soldiersGone` is true, the officers' next step is to stand out, and the morning's flood changes nothing.
- **M. de Kergoat** says as he comes aboard that whoever is not fetched by midnight is to disperse and hide (`Ferried.until`), and so do the written orders.
- **From outside, the load comes back in the boats that land the four** (`waitingWithFriends`, `goesWithFour`). There is water for one trip and no second, and so it was agreed ashore. The first lieutenant says before they go that both boats are wanted for it. The cutter sent alone brings sixteen. In the pool nothing of this holds: the men come down when the four have been met, as before.
- **The friends' light** is no longer shown when there is no water left for a boat (`Lantern.until`).

**Measured,** before at seeds 1 to 4 and after at seeds 1 to 6, each the same at every seed but one, which is given as two figures. No ship took the ground, and no boat was left dry. Nothing was tuned.

- **As told:** 70 before, 48 after. The 22 that are lost were fetched from outside after she was out.
- **As told, then both boats sent as she goes out:** 86 before, 70 after.
- **Both boats at it from the first,** and then the same: 104 or 110 before, 88 after.
- **Anchored outside:** 22 before and after.

**Tried and not kept: the cutter filled on the first trip in the pool too.** It adds nobody to any of the three (seeds 1 to 4: 48, 70, and 82 or 88). Every load comes a quarter of an hour sooner, but the first lieutenant's reckoning of the bar then holds the boats a quarter of an hour sooner too, and the ship sails at 18:24 and not at 18:38. It would help only a captain who then sends one boat more against his advice.

**Not settled:** the four themselves may still be landed over the mud, if their light is answered in time and the boat comes to the beach after the water has gone. That was so before.

## The white rock glimpsed by night (2026-12-29; as built)

The user, playing: "I think it would be interesting and game enhancing if the white rock is periodically showing faintly in the dark, and mostly invisible as it is now. So peering back with the telescope at the mill will show a very dim outline of the top of the rock."

And when it was first built, with a bearing to be had of it: "There should be no bearing possible, just very faint visibility with periodic faint top illumination. There should be no bearing possible after dark for this or other landmarks. This visibility just means that the player can keep the rock and the mill lined up on the way out as a method for staying in the channel - it's tricky but it works and the fact that it's faint and mostly invisible with periodic illumination should add to the challenge."

- **What is seen.** In the glass a trace of the rock at all times, and every two to four minutes a faint light on its top. The mill stands above it, black on the sky. While the two are in one, she is on the line.
- **The cause.** It is about new moon, with cloud about. When a gap in the cloud comes over the land, the starlight falls on the top of a rock whitened by the birds (`src/orders/rock-glimpse.ts`). The gaps are worked from the game time and the night's own number (`Channel.clouds`), and nothing is drawn from the dice.
- **No bearing after dark** of the rock, the mill or any other of the marks: not by the glass held on it, by asking, by the sextant, nor by a departure given to the master. Nor is a direction of one given by account, from the reckoning: "It's too dark to say where the white rock bears, sir. It's on the chart." He is told that it is too dark for it. No name is written over them.
- **It is for his own eye.** `marksSeen` is as it was, and so is everything that the pilot, the master and the reckoning do by it. Nobody says whether the two are in one, nobody undertakes to look out for the rock, and nobody speaks of it. The help does not say it.

**Measured** over eight games of five hours of the dark, in the glass: a showing every three minutes at the middle one, two at the least and four at the most, for 35 seconds at the middle one, 18 at the least and 51 at the most. It is so from the pool, from half-way and from the bar; the light is about half as plain at the bar as in the pool. With the naked eye there is a trace of it from the pool at the best moments, and nothing from farther out.

**How far the light stands from the mill** in the glass (dots of a picture 1400 broad), with the ship 30 m and 60 m off the line; to the right with her to the east of it, to the left to the west:

- **From the pool:** 240 and 480.
- **From half-way:** 80 and 160.
- **From the bar:** 40 and 80. The rock itself is some 40 broad there, so at 30 m the mill stands over the edge of it.

## Both boats ready before the light (2026-12-29; as built)

Found in agents' plays: a captain at anchor in the pool with half an hour before their light could be seen was never told that both boats could be got ready. The first lieutenant now offers it once (`boats-ready`;
`src/orders/boats-ready.ts`, `test/orders/boats-ready.test.ts`), four minutes after the cable is veered: "We'll want both boats once their light's seen, sir, and they're at the davits yet. Shall I hoist them out now, and have them
lie ready?" The master's question of her head comes first.

- **A yes** lowers the jolly boat and veers her astern on her painter, and then hoists out the cutter to the boat rope, which has one place: seven minutes. With the cutter lying there already he asks for the jolly boat alone, and the cutter keeps her place. (Since 2026-12-31, at anchor, both lie alongside, one on each side: `berths.md`. Under way it is as written here.)
- **"Hoist out both boats"** does the same as the yes (T280; the user, 2026-12-29). It used to leave the jolly boat at the davits.
- **A no,** or the captain's own order for the jolly boat, ends it. It is not made once the light has been seen or the captain has said that he is to be called for it, nor with the passengers landed.
- **The jolly boat in the water is away in two minutes,** to the beach or to the bar, for she has only to be hauled up and manned. Before, she was lowered over again, in four (`fromTheWater`, `ferry.ts`).
- **He says nothing of what the time may be used for.** The smart way, above, is still the captain's to find.

**Measured** (`scripts/channel-as-told.ts`, seeds 1 and 2): 70 and 70 men brought off, where it was 54 and 70, and no grounding in either. At seed 1 the cutter is back three minutes sooner with her second load (18:14, and not 18:17), which leaves time for a third.

## The boats before the light (T287; the user, 2026-12-30; as built)

`src/orders/before-light.ts`, `test/cli/before-the-light.test.ts`.

- **The four will not leave the ship's side till their friends are known to be there** (`friendsKnown`: the light seen or answered, or a boat of ours has met them). The user: "we can't risk the gold and the comte if our friends are not at the shore to meet us." They sit down in the boat early if they are asked to. The count
  answers the order himself, and again if it is given again; an order repeated does not move him, for he is a passenger and not an officer. The order is kept (`landAfter`, with `light`).
- **A boat may be manned and sent with her crew alone** (`embark` with `crew`, `take-off` with `without`). The four in her are had up first. The first lieutenant asks once, whenever the cutter lies manned in the pool, whether they are to go down into her; it was only in the last hour before.
- **The plain word sends her so too** (the user, 2026-12-30: "I seem to be fighting Ashby to send the cutter manned to shore without the passengers"): till their friends are known to be there, "send the cutter to shore" with none of the four in her or going down into her is for her crew alone, and he says that the four stay aboard (`sentAlone`, `deck.ts`). Told in so many words to land the passengers, the count refuses as before.
- **A boat of ours lying off the beach meets the friends when they come down** (`meetFriends`): two minutes' parley (ESTIMATE), the event `BoatMet`, and the soldiers come to her. By daylight he has them in the glass; in the dark she shows her lantern. Their light begins at sunset and is first made out from the ship some forty minutes after, so this is what a boat sent early wins.
- **Then he asks whether the four go in** with the cutter's next trip (`four-next`). She waits on the sand after them for a load.
- **Mud:** a boat with the four that could not put them out and be off again before the water leaves the flat turns back with them (`flatServesFour`; the user: "She turns back").
- **Measured** (one evening, both boats sent at 15:48 with their crews alone, every question answered yes): the friends met at 16:11, all hundred and twenty aboard at 18:12, an hour before the bar shuts. By the officers' advice the same evening brings off some sixty-four. Nothing was tuned.
- **No officer speaks of sending the boats early, and neither the help nor the guide says what it wins:** it is the captain's to find ("another resource for an extraordinary performance").

## The field gun (the user, 2026-12-29)

A ship shut in over low water used to be seen by a horseman, and the forts of the bay were on their guard for the whole week. The user found that weak ("we literally show ourselves in one part of the coast and then attack
another part during the week as way to gain advantage"). To "the French bring one field gun down to the beach and fire on her, with no week-long alert along the coast" they answered: "Yes - she is hulled and maybe sunk unless
she can get off the bottom and out to sea / out of range." And before it: "even a moderate, single field artillery piece could outrange our carronades and 6 pounders and put us permanently in the mud if we're caught here".

**The tide of that night,** measured in the level (in the pool): the bar shuts at about 19:16, she takes the ground at about 19:53, the sand is dry about her from about 21:35 to 01:42, low water is at 23:37, she floats at about 03:19,
and there is water on the bar from 03:56 to 07:36. The first grey is a little after six.

**The hours of the French.** Every figure is an ESTIMATE, set from the distances and not from what becomes of her. Drawn from dice of the gun's own, seeded from the world's `Rng` without drawing on it, and only when the sand is dry about her inside
the bar. A night on which she gets out draws nothing, and plays as before.

- **Found:** between 27 minutes before low water and 13 after it (23:10 to 23:50), for that is when the sands are walked.
- **A horseman looks at her and goes for a gun:** 15 to 25 minutes later.
- **The gun comes:** 2 hours 45 to 3 hours 35 after that. The nearest guns are at Erquy, over three miles off in a line and four and a half by the lanes: 35 to 45 minutes' riding in the dark, 30 to 45 to turn out the gunners and harness a team,
  90 to 110 on the road at two and a half to three miles an hour, and ten or fifteen to get down the beach and unlimber.
- **So it opens between about 02:10 and 03:50,** and mostly near three. She is on the ground, or has just floated. The bar opens at four, and it is a mile from the pool.

**The gun.** A French 8-pounder of Gribeauval's: a ball of 8.63 English pounds, effective to 800 m (875 yards) and 1,500 m (1,640 yards) at the most, two rounds a minute by a trained crew that is not aiming ([Wikipedia, Canon de 8 Gribeauval](https://en.wikipedia.org/wiki/Canon_de_8_Gribeauval)). Its muzzle
velocity is set at 430 m/s against the long gun's 538, for its short barrel (ESTIMATE). It fires a round a minute by day, for each is laid, and one in three minutes in the dark (ESTIMATE).

- **Where it stands:** at the head of the beach, above the high-water line, 450 to 580 m from the pool. Of the places along the cove, the officer takes the one on which fewest of her guns bear, and then the nearest to her line of keel. He does not shift it afterwards. It does not go out upon
  the sands, for the flood is over them again by half past three.
- **What it sees:** by the game's one rule of sight. In that starlight a ship with no light can just be made out from the beach at half a mile, and not at a thousand yards. So by night she is lost to it a little way down the channel, and by day not till she is out of range.
- **How it shoots:** as the garrisons do, and up to two and a half times as wide in the dark, mending as she is seen better (ESTIMATE). In the dark no shot is corrected from the last, for nobody sees it fall. They lay on the middle of
  what shows of her, and so on her bottom while she is dry.

**What it does to her** is the game's real damage, and nothing new: men struck, holes, the carpenter and the pumps. Three things had to be put right for a ship on the ground. She stands above the water that has left her, with her bottom bare to the shot, and her own guns stand
as high. A hole lets in no water till the tide has come up to it. And the first lieutenant's work for the morning tide, which was told, is now done in the game (her water started, both bowers carried out over the sand, the sand dug away), for the captain plays the night on.

**What her officers do of themselves.** The master asks again for the jolly boat's light at the bar, three quarters of an hour before there is water on it, though he was told no in the evening. He offers to turn her head out. The first lieutenant asks
to weigh a quarter of an hour before there is water on the bar, for it takes so long to come down to it. In the evening, with the question whether to weigh, he says once why she must: the dry sand, a broadside that will not turn, and one field-piece on the beach.

**How it ends.**

- **She gets out:** the night ends as it does now, by standing out to sea, and says how often she was hulled and how many were killed and wounded. They are the week's losses from its first morning.
- **She is lost** when nine feet of water are in her (three quarters of her depth of hold; ESTIMATE), or when the bar shuts on her again in the morning, for by then it is broad day and a battalion is on the beach. From seven she is lost too if she lies on the sand lacking more than half a metre, for nothing will bring her off. His career is over (the user, 2026-12-30), and he may go back to that night, as to the first command's day when he has given up the sloop without a fight.
- **The coast is warned if she is inside the bar when the day breaks,** on the sand or afloat (the user, 2026-12-30: "Yes, the coast is warned", and "afloat in the pool at daybreak should warn the coast - the gun and soldiers represent coastal awareness"), which is at about five minutes to seven, and she gets away all the same. See "On the sand at daybreak", below. The gun by itself, on a night when she is out before day, sets no alarm.
- **To have been fired into is a shame to him** (the user, 2026-12-30: "Getting shelled by a shore battery is a great shame"). It is counted once the gun has opened, whether it hit her or not, if the four were landed and she got away: `firedOn` in `src/exercise/service.ts`. D'Auvergne's regard falls by two, Sir Edmund's and his standing as a seaman by one, as for the gold lost, and every officer's and the people's spirits by one (ESTIMATES). D'Auvergne speaks of it at Mont Orgueil, and Sir Edmund's letter says only that he has been told of something. `--alarmed` stays as an option of the levels played by themselves.
- **Left while she is shut in,** the night is unfinished and is not written.

### Her broadside turned to it (the user, 2026-12-30)

Asked whether the first lieutenant should propose something when the field-piece fires at her, such as turning her broadside to it with the sweeps, the user chose "He suggests it": once, after the first shots. `src/orders/field-broadside.ts`.

Measured before it was written, in the pool, from her floating at about twenty past three to twenty-five past four, her guns fired as they bore:

- **Free to swing, she needs no turning.** The gun is put where none of hers bears as she lies on the sand. Afloat, she swings to the wind, and in seven to ten minutes nine guns bear, in each of six seeds. The sweeps would have her there two minutes sooner. With a yes she was hulled 5, 7 and 4 times by five minutes to four, and with a no 4, 6 and 4. So he waits a quarter of an hour (`SWINGS`) for her to do it.
- **Her head held out by the sweeps, not a gun bears for as long as she is held.** Here he proposes it. Seeds 1 to 4: with a no, hulled 5, 5, 14 and 11 times, and with a yes 1, 6, 6 and 4, the field-piece silenced in three of the four.
- **The sweeps must come in again.** At quarters they take the crews of the six aftermost pairs of guns. Turned and held so by them, she had nine guns bearing and three to fire, and was hulled about as often as if she had not been turned. So a yes lays them in when she is round and has steadied (`SweepsAt.forGuns`); laid in while she still swung, she ran on till no gun bore.
- **A spring on the cable** would hold her with every crew at the guns, but takes twenty minutes to rig with a boat, which is all the time there is. He does not offer it.

After a yes the master does not ask to have her head turned out again until it is time to weigh. The order to fire is the captain's, and the words when she is round name it. Told no to weighing, with her head still held out, she is to lie there longer, and he may propose it then.

### On the sand at daybreak (2026-12-30)

- **Why no night warned the coast.** The field gun took the alarm out with the horseman at first light (2026-12-29). But no such night could have ended well either: day breaks at 6:55, and a ship on the sand at seven was lost there and then, whatever she lacked, though there is water on the bar till 7:36.
- **What was changed.** She is lost at seven only if she lacks more than half a metre (`HEAVES`), or at 7:36 when the bar shuts. What she was at daybreak is kept in `Channel.seen`, and makes the week `alarmed`.
- **It will be rare.** The top of the morning tide is at 5:46, an hour and more before day. A ship still on the sand from the night will be lost. Those who can get away are the ones who touch or swing on to the bank on the ebb, and heave off at once. Played so: on the sand at 6:53, hove off at 7:01, over the bar at 7:18.
- **How it is told.** The first lieutenant says it as it happens, the last page of the night says what will come of it, and M. de Kergoat, or the first lieutenant if nobody was brought off, says it on the first morning of the week. The ship's log says nothing of it.
- **In the daylight nobody calls her in again.** Outside the bar at half past seven, with men still on the beach, the pilot asked whether to stand in for the entry, and a yes put her back on the bank. He does not ask after a night on the sand.
- **Afloat inside the bar she is seen as well** (the user, the same day). `Channel.seen` is then `"afloat"`, and what is said of it does not put her on the sand.

## Two ways out in the dark, and what each costs (the user, 2026-12-29)

The user: "Lying off at the bar with a light makes a lot of sense and would let the ship move much faster up the channel - you just have to keep the jolly boat's light and the mill ... on reciprocal (180 degree) bearings to get out that way. But I think for an extraordinary performance, the captain has to keep the jolly boat and cutter working to bring soldiers on board the whole time, and try to navigate by the dim rock and mill alone."

- **The jolly boat at the bar** is the safe way, and costs the men she would have fetched: six a trip. Her light, the ship and the mill are in one line. Thirty metres off it, light and mill are short of opposite by 1.6 degrees in the pool, 2.2 half-way, 3.8 at 1,500 m and 8 close to her: it grows plainer all the way out.
- **The rock and the mill in one, both boats at the beach,** is the hard way, and brings off the most. Thirty metres off the line they are 2 degrees apart in the pool, half a degree half-way and a third of a degree at the bar: it grows harder all the way out, where the sand is closest.
- **The channel's width stays as it is** (the user, having gone out by eye on the cove and the mill without touching: "the width of the channel makes this level forgiving enough without being easy"). And of the marks: "small movements of change to the left or right of the rock gives good indication of drifting off course. I never take a bearing to the rock or mill for this, I just watch the relative position of the two objects together". So what is drawn must keep that: the rock's shift against the mill, seen in the glass, all the way to the bar.
- **Nobody says any of this to the captain.** The master offers the boat once, and a no is taken. Nothing is added to the reckoning of the night: it is counted in soldiers brought off, as before.

## The pilot aboard, one light, and a light on the rock (2026-12-29; as built)

- **The pilot stays aboard all night.** A master's mate has the jolly boat. He answers whatever he is asked on the way out, and he is at the council in the week whether or not she was left behind.
- **The jolly boat's light is one light,** and is steered by its bearing. A bearing is known to three quarters of a degree (ESTIMATE), so at a cable she is on the line to a few yards, and at a mile to twenty-five (`lightsLie`, `channel-lead.ts`).
- **A light on the white rock** (`src/orders/rock-light.ts`; the user: "basically an easter egg (has to be invented by the captain)"). Asked for in any words, a dark lantern goes in the next boat to the beach, and two of the soldiers carry it round. It shows a quarter of an hour after the boat is there, and burns till morning. With the jolly boat's it makes a pair, and the line is seen at a glance. **No officer, help topic or guide page speaks of it;** a test holds that.
- **The first lieutenant asks to heave to for the boats** two cables past where she is out (`WELL_OUT`), says "we should be well clear of the sands by now", and does not ask a captain who has stopped her.
- **The sand ten yards ahead that was not there:** outside the bar the pilot took the channel's side for a wall. He now knows the sand's own height (`pilotKnows`).

## Her stern on the bank (2026-12-31; as built)

**The fault.** A captain who does as he is told lets go near the far edge of the pool, for he is told that he is through the middle of it only when he is. With her head to the wind she lies clear. When the sweeps have turned her head to the way out, her stern lies up toward the bank, and as she drops back to the length of her cable
on the ebb her heel takes the ground. The pilot reckoned the falling water at the middle of the ship: "she'll sit down here in about an hour", he said at 18:06, and her heel was on at 18:18.

**Who would know, and by what.** The master. Where the anchor lies, how much cable is out, her own length, the lead over the stern as she swings, and the tide are all known aboard. So once for each time she anchors, when her head has been turned, he says what water is under her stern, the earliest hour at which it may be on the sand, that
heaving in will not serve, and what will; and he offers to do it. He says it only if the hour comes before she should be weighing for the bar, and leaves time for the work. He names neither the pool nor the entry. The pilot, if he speaks of the falling water, gives the stern's hour, and says nothing of it once the master has.

**What serves** was tried from a kept moment (17:48) of two of the evenings:

- the cable hove in to eleven, nine or eight fathoms: the anchor came home, and she was on the bank in most of the tries, some of them sooner;
- the sweeps laid in and her head let go back to the wind: clear at her anchor, and aground as she weighed with her head the wrong way;
- weighed, pulled a hundred yards down the channel under the sweeps, and let go again: clear till the bar shut. It takes nine or ten minutes.

So "yes", or "shift her berth", is the last of these (`src/orders/shift-berth.ts`). The boats go on meanwhile.

**Measured, eight evenings, the captain doing as he is told** (`npx tsx scripts/yes-man.ts pilots-channel --seeds 1-8`):

- before: she grounded in four (seeds 1, 2, 6 and 7, from 18:18 to 18:35), and in three of those (1, 2 and 6) she was not out of the bay for some fourteen hours;
- after: in none. She was shifted in seven (in the other she never came to the pool), and was out the same evening in all eight;
- told no, she grounded in the same four. The hour he gave was 3, 8, 34 and 20 minutes before it. In the three others he had warned of half past six, and she weighed at about that time with a foot or less to spare at the least;
- what it costs: every trip of the boats is a few minutes longer, and there is less time for them. In four of the five evenings that got out before, thirteen to thirty-two fewer soldiers came off (155 and 136 fell to 136 and 123); in the fifth, the one that never came to the pool, the same.

**She can be lain there safely:** in the middle of the pool she has room, and he says nothing.

## Not verified

- **What the royalists wore.** Nothing read so far describes the north Breton royalists' dress in 1796. They are drawn as countrymen in undyed wool, with wide hats and gaiters (`COUNTRYMEN`, `tools/deck/src/fine/dress.ts`), ESTIMATE.
- **The sands, the channel and the tide's streams in it** are invented for this place. Channels of this kind are on that coast: the bay of Saint-Brieuc dries for miles. The width and the slopes are ESTIMATES.
- **Whether a brig-sloop could be turned by her sweeps in such a pool** with nine knots of wind blowing. In the game it takes about ten minutes, against three in a calm.
- **How well a sextant serves in the last of the light.** Its mirrors lose some of it. The rule in the game will be that a mark must be plainly seen, not only made out.
