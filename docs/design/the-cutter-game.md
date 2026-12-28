# The cutter game: a prototype of the boat in the surf

Built overnight on 2026-12-25, on the user's direction: "My main input for the secret mission is that it's boring to sail ... it's not fun and it should be fun." He asked for a sketch of a game in
which one takes the lieutenant's place in the cutter, steers by the light, times the waves and brings her in to the beach, in the first person, without fine graphics, to find out **whether it is fun**.

It is a page by itself. Nothing in the main game knows of it, and nothing in the main game has changed.

## How to play it

`npm run cutter`, then http://localhost:5190/ (from another machine, this one's address and the same port). Choose a sea. A run is four to five minutes, and R begins the same night again.

- **A, D** (or the arrows): her bow to larboard, to starboard.
- **W**: give way; W again: pull hard, which tires the men. **S**: oars, that is, lie still. **Space**: back together.
- **Q** held (or the right mouse button): look over your shoulder. The mouse looks about.
- **H**: hail the friends on the beach. **K**: let go the kedge (a small anchor), and later cut its line. **F**: put the next passenger over. **1, 2**: when the bag goes adrift.
- **M**: sound. **P** or **Esc**: pause, with the keys, what was said last, and the ways out. Every order is a button on the screen too (2026-12-28). At the end **R** the same night, **B** the same night from outside the break, **N** another, **Esc** another sea.

**The one thing to know:** she carries her way. Give the order to back four or five seconds before you want her stopped.

## What a run is

1. **The lights.** The friends show two lanterns, one above the other. In one, they lead in between the ledges, and the tide sets her to starboard of them. A man with a lantern walks the cliff path; when he stops and
   looks to seaward, a boat whose oars are moving is seen, and one lying still is not. But while she lies still the tide has her.
2. **The break.** The seas come in sets of three to five big ones, with three to five small ones between. She lies outside and counts them. Brand, the coxswain, counts aloud as they go by, and says when he sees nothing behind the last.
3. **The run in.** Bow first: her stern square to the seas, oars backed when a big one comes up, and in on its back. Or stern first: her bow to seaward, pulling up to meet each big one. The kedge, let go outside, will hold her bow or stern to them.
4. **The beach.** Four passengers, one at a time, each a choice of moment. A sea that catches the abbé takes the bag out of his hand; send a man into the surf after it, or let it go.
5. **Off again,** before the lantern comes back: turn her, shove off, and lie inside the break till the smooth, then pull through it.

What came of it is told by degrees (dry, wet, seen, the bag lost, a man hurt, not landed, the cutter lost) in Mr Lisle's words to the captain, with the one thing that did it, what he would do another time, and a plan of where she went.

**She may be lost by her own forces only.** Nothing in the rules says "she broaches". The water is felt at her bow, middle and stern; a sea that has her stern while her bow is in still water turns her, and the steering oar bites by the
water going past it, which is none when she runs as fast as the sea. Chance is left for what men do and suffer: a man hurt, a man drowned, a ball that hits. `docs/references/landing-through-surf.md` has the sources.

**"Bow on to the waves"**, the user's own guess, is right going out, and right for backing in stern first, which the sources think the safest in a heavy sea. Running in bow first it is her stern that must be square to them. The rule under both is
end on, and never across.

## Where it lives

- `src/exercise/cutter/`: the rules, pure, at a fixed step of a thirtieth of a second, all chance from one seed. `seas.ts` (sets, shoaling, breaking), `boat.ts` (the forces on her), `run.ts` (the stages, the patrol, the passengers), `report.ts` (the
  account), `players.ts` (the scripted officers). Tests in `test/exercise/cutter/`.
- `tools/cutter/`: the page. `src/told.ts` is what it tells him: his aim, the orders he may give now, how things stand. `shoot.ts` there takes pictures of any second of any night; the address may name a sea, a night, a scripted officer and a second (the head of `src/main.ts` says how).
- `npx tsx scripts/cutter.ts [--seeds N] [--sea heavy] [--officer careful]`: the scripted officers over many nights.

### The scripted officers

Six officers who play by rule, given what a man in the stern sheets could judge, a little late and a little wrong; a hundred nights of each sea. *Careless* pulls hard for the beach and stops for nothing. *Hasty* does not wait for a smooth, and backs late.
*Careful* waits, backs in time and picks his moments. *Expert* is the careful one with a quicker eye. "Dry" is the best result: all four landed, nobody hurt, unseen, the bag safe.

- **A low swell.** Careless: 1 cutter lost in the hundred, a man hurt on 38 nights, never dry. Everyone else: none lost, dry on 94 to 100.
- **A swell after wind.** Careless: 12 lost, never dry. Hasty: 3 lost, dry on 72. Careful: none lost, dry on 98 bow first and 85 stern first; with the kedge, none lost, dry on 77.
- **A heavy swell.** Careless: 31 lost, never dry. Hasty: 26 lost, dry on 7. Careful, bow first: 2 lost, dry on 61. Careful, stern first: 5 lost, dry on 56. Expert: 1 lost, dry on 50. With the kedge: 5 lost, dry on 23, and all four landed on 90.

These are the figures after the mending of 2026-12-26 ("Mended after the first run on a real card", below). Before it, in the heavy sea, the careless officer lost 43 and the careful one 9, bow first.

So care tells, haste is punished in proportion to the sea, and bow first and stern first are both sound. The kedge is safe and slow: by this officer's way of using it he is generally seen by the returning patrol (66 nights in the heavy sea), and I
have not found out whether a better hand would do better. A careful run lasts four to five and a half minutes, a careless one under three.

Three things were changed because of these figures, and none of them is the force of the water on a boat afloat: the lulls were shortened (at first a careful officer met no big sea at all on the way in, so the game was never played; no source gives a number for them); men shoving off had been
holding her back at the same time; and a one-foot sea could roll a boat over on the sand.

## Is it fun?

**I think there is a game in it, and that the run in is a good one. I have not felt it, and that is what the user must judge.** I cannot play in real time. I played one night in the heavy sea by hand, over and over: I gave orders by the clock, looked at pictures of the view ahead and astern at the moments
that mattered, and for the rest read only what the player would hear.

Five tries at that one night, in order:

1. I backed off for each sea till I lay too far out, used up half the smooth getting to the break, and the next set caught me inside. She took the sand all the same, by luck.
2. I lay closer, gave way one sea too soon, and was rolled over by the fifth of the set.
3. I waited for the fifth, but the tide had carried me nineteen metres off the line of the lights while I waited; I came in beside the rocks, crooked, and broached at the edge of the sand.
4. I steered for the lights sooner, heard "Big one astern, sir, and another behind it!", backed, heard "Went under us like a lamb, sir", backed for the second, and she took the sand straight. I put them over in the smooth. Then I went out into a set that Brand had just warned me of, with the lantern back on the cliff, and
   filled.
5. I lay inside the break for a whole set while the lantern came along the cliff, was hailed as Brand said "Five. And I see nothing behind it, sir", and pulled out hard under his musket. All four landed, a man hurt, and seen.

Two boats lost and one broached, and each time I could say what I had done, and it was a different thing, and the next try was better for knowing it. That is the best evidence I have that it is worth playing. Three things make it so:

- **One idea that goes against instinct.** With a sea roaring up behind, the right order is to stop. It is true, it is learned in one capsize, and it never quite stops being hard to do.
- **The waiting costs something.** Every sea counted is tide lost and time off the patrol's five minutes.
- **She carries her way.** Orders must be given for five seconds hence, so one looks ahead and commands, and does not steer a car.

What I doubt:

- **The first minute is the weakest.** Keeping two lights in line is pleasant once. The lantern helps. By the fifth run it will be in the way, which is why B at the end begins again outside the break.
- **There are twenty to thirty seconds together with little to do,** pulling in through the smooth when all has been done well. I looked for a true thing for him to do there. The one in the sources is the boat's trim, the weights to the seaward end; but his passengers already sit aft, and to shift them forward they must climb through eight men
  rowing, which no officer would order. So nothing was put in, and it is for the user to say whether it is a rest or a hole.
- **The low swell is too kind** to be more than a lesson: even the hasty officer is dry on 99 nights.
- **Brand may tell too much.** Counting the seas was the player's work till I found I could not do it from the pictures. On a real screen, moving, it may be plain to the eye.

## Mended after the first run on a real card

The host ran it on 2026-12-26: sixty frames a second in both seas, no error, no flicker. What it found, and what was done:

- **Every second frame was the last one over again,** since the rules go at thirty steps a second. The picture is now drawn between the last two steps (`tools/cutter/src/between.ts`). The rules' step is as it was.
- **A sea stood inside the boat, and once closed over his head.** Half of it was a fault in the forces. What checks a boat's rise is the water she moves through, and that water is itself rising; the rules checked her against a thing standing still, so that she was late for every sea. She now goes
  up with a sea that has not broken. To the front of a broken one she is still late, because it is half air and strikes before it bears her up (ESTIMATE); so it is the broken ones that come aboard. The rest was the picture: her outline moves as one stiff thing and a short steep sea does not. The sea is now drawn no higher than her
  gunwale within her and close about her, but while one is coming aboard.
- **The patrol's lantern hung over the water.** He walks on the head now (20 m off the line of the beach, and not 44). He sees her about as often as before.
- **The roar was cut off as a sea went by.** It dies away in two or three seconds, and there is some of it between 250 and 500 Hz, for small speakers.
- **Every night opens in quiet water,** with no sea under her for the first few seconds. So a night's number no longer means the night it did.
- **The mended game was run on the card again the same day** (an RTX 3070 Ti, 1920 by 1080, two whole careful runs): 59.8 and 59.9 frames a second, 99 frames in 100 within 16.8 ms, and no frame of 39,111 the same as the one before.
  The sea is drawn over her gunwale 0.8 times a run in the moderate sea and 1.4 in the heavy, and but once in 44 when no water came aboard. Two small things left were mended after it, in the drawing only: drops of spray close to his eye, and the last of a spent sea on the sand.
- The water in her stands as high as so much water would, with the thwarts above it; a spent sea runs up the sand as one sheet with a ragged edge; the white about a sunken rock is broken up.

## How it would join mission 2

The mission already puts a boat on that beach: the errand in `src/orders/landing.ts`, whose officer judges the surf, goes in stern first over 0.6 m, and on the worst night capsizes on one throw of the dice (`capsize`, the 28th). The game would stand in the place of that
errand's last cable, and hand back what the errand hands back now: landed or not, broached, capsized, seen, the bag or the gold lost, men hurt.

1. **The landing.** At "land the passengers" the player is asked, as for a raid (T233): take her in yourself, as Mr Lisle, or leave it to him. Left to him, today's dice stand. The surf's height, the light, the tide's set and the patrol are read from the world and not from a table. Cost: about what this prototype was (some two hours of my work, much of it waiting for the machine).
2. **The pickup,** the last night: the same beach, other way about. The people wade out to a boat that must be held in the break for them, perhaps with troops coming down the path. It is the better scene of the two, because she must stay where it is worst. Cost: less than the landing, once that is in.
3. **The raid with the landing force: "level 3".** Twenty to forty armed men and two or three boats. It adds other boats steered by their own coxswains (the scripted officers are the beginning of them), men who must get out quickly with dry
   cartridges, a beach that may be defended, and boats left on it with a guard on a falling tide. What it must not become is a second game of fighting on foot: the raid ashore is settled today by beats and dice (`src/orders/raid.ts`), and I would leave it so and let how the boats
   came in decide how many men arrive, how wet, and whether they are expected. So limited, it is several times this prototype, most of it the other boats. A fight on the beach in the first person is a new game, and I would not begin it for this.

What must be settled first is whose eyes the player has. He is the captain everywhere else. Here he is the second lieutenant for five minutes, and what he does is written in Mr Lisle's name. I think that is a gain, because the captain then knows what he is asking the next time he sends a boat; but it is the user's to say.

## The ship herself, while the boat is away

The other question was whether the ship needs trials of her own while she waits. She does, with or without the boat game: at present the captain heaves to and says "next". In the order I would build them:

1. **A patrol lugger along the shore, and the ship dark between her and the boat.** *First.* The week already keeps patrols by district and by how far the coast is roused (`src/exercise/week-patrols.ts`: a chasse-marée, a lugger, a gun-brig), and nobody meets them on the night. One would come along the coast with her
   lights showing and pass between the ship and the beach. The captain has three things to choose between: stand off and lose the light and perhaps the boat; lie dark with the land behind him and let her go by at three cables; or draw her after him and be back at the hour. All of it uses what is
   built: "darken ship", the rule of sight by night, what each ship knows (`src/orders/known.ts`), the commanders' coded rules, the lantern signals, the boat's hoists. New: her commander's rules for a night patrol, the friends' and the boat's own answer to her lights, and a warning by lantern
   from ship to boat. Cost: about what this prototype was. It is first because it gives the captain a decision every few minutes, against a mind, and because it makes the boat's errand matter to him.
2. **The tide setting her down.** The cove's stream runs along the shore since T224 (`FIXTURE_STREAMS`), and the master finds it by what stands still and allows for it. What it lacks is a consequence near at hand: the ledges to leeward, the friends' lights shutting in behind the head at a known bearing, an anchor on a spring as the other choice.
   Small, and worth doing with the first, since a ship that must keep moving is harder to hide.
3. **Fog.** Built for every ship. A bank that comes in while the boat is away takes the lights, the lugger and the boat from the captain together, and leaves him the lead, the ear and the gun he dare not fire. Small, but on a night of its own: with the lugger unseen there is no game in her.
4. **The wind getting up on a lee shore.** The weather of the week can already do it. It asks one question, when to recall the boat, and that is a good question once.

The boat game and the lugger want each other. If the player takes the boat, the ship must be somebody else's for five minutes; the lugger's lights seen from the cutter, passing outside of her, would be the best thing in either.

## What is not done

- **No human being has played it.** The helm's feel, the pace and the difficulty for a real hand are unknown. The scripted officers know when a sea will reach them better than a man can.
- **The sound has not been heard.** It is made by the page (surf, oars, the roar of a big one, wind) and gives no error. Its loudness has been measured as seas go by; nobody has listened to it.
- Under about ten frames a second the game runs slower than the clock.
- The seas rise and whiten but do not curl over. The people are plain shapes. The friends stand in the water and do not carry anybody.
- The kedge's line shows only when it leads astern or to the side; from the stern sheets a line over the bow is hidden by the boat.
- No gamepad controls. The buttons should answer to a finger, but nobody has tried them on a touch screen. The page is played through by `./scripts/test.sh deck e2e-cutter` (2026-12-28; `all-on-the-page.md`, "The check of each prototype"), which also has how it would be joined to the one address.

## Questions for the user

1. **Is the wait outside the break exciting or dull?** It is the part I am least sure of. *Recommended: judge it in the moderate sea, on your second or third run, when you know what a set does.*
2. **Does it go into mission 2?** *Recommended: yes for the landing, asked as the raid is, "take her in yourself or leave it to Mr Lisle", never forced; and only if you wished to play it a second time.*
3. **Whose eyes: Mr Lisle's, or the captain's own?** *Recommended: Mr Lisle's. A captain does not leave his ship on a hostile coast at night, and it lets the thing be lost without ending the career.*
4. **What does losing the cutter cost?** *Recommended: the boat, the night, and those whom the sea took, named; the mission goes on by another night if there is one. Not a replay for nothing.*
5. **How much is he told?** Brand counts the seas aloud and the men say when one is coming. *Recommended: leave it on the first night, and let Brand say less as Mr Lisle has done it oftener.*
6. **The lugger for the ship: shall I plan it?** *Recommended: yes, before the pickup version of this game. It mends the captain's own boredom, which was your complaint.*
7. **Better pictures?** *Recommended: not until it is known to be fun. Then the deck page's own sea and people (`the-naval-view.md`), and the seas breaking properly, which these do not.*
