# Mission 2 played through: the UAT plan, 2026-12-18

## What changed since this plan was written (ce, J7 4, landed the afternoon of 2026-12-18)

I played the landing at seed 3 on main after J7 4, from the chart, to check the plan against the game. What differs:

- **The master stops short.** "Make for the cove" now ends with him heaving to well out: "I'll heave her to here,
  sir, twenty-three cables short of the cove: I'd not lie closer in this wind." He wants room to leeward before he
  heaves to (75's rule), widened by half his doubt of her place, up to a mile. Two miles unsure at the start, he
  will not close a lee shore at night on his reckoning. So step 3 below (ten fathoms at 17:30, then putting her
  about) no longer happens unless you stand in yourself.
- **The lead finds her for him.** Stand in by the lead ("steer south by west" from where he stopped). At seed 3,
  in sixteen to eleven fathoms, he says: "The soundings put her fifteen cables west by south of where I reckoned
  her, sir: I've moved her on the chart, and would put her within a mile now." That is a line of soundings: his
  last five casts matched against the chart. It does most of what step 4's departure did; giving him a position or
  a bearing still works and is still better.
- **He puts a man in the chains sooner,** when shallow water lies anywhere within his doubt of where he reckons
  her, not where she truly is.
- **New and changed words of the master's:**
  - "The lead's shoaling fast, sir: nine fathoms and a half, from a quarter less thirteen fathoms in two minutes.
    Shall we put her about and stand back the way we came?" Told no, he asks again only under five fathoms.
  - "The lead gives less water than the chart" now comes once for his reckoning, and again only after he has
    fixed her or moved her by the lead. In my first run it came four times in ten minutes, and twice more after
    the landing; that was trimmed.
  - Distances are spoken in words: "twenty-three cables", "about two miles", "fifty yards", "a cable and a
    half". No more "4.5 cables".
  - Drifting toward shoal water he offers to fill and stand off. If she has not the way to tack within three
    minutes, he box-hauls her round (every yard aback, a sternboard, then worn round) rather than sail on toward
    the shore.
- **How my run went:** the master stopped short at 18:04. I stood in at 19:55, the light showed at 20:00, his
  reckoning was moved at 20:16, I declined his "stand back" at nine and a half fathoms, and hove to in seven at
  20:20, too close. He stood off at my word with a box-haul; the least water was two and a half fathoms. I stood
  out to fifteen fathoms, hove to, and sent the cutter in. She was lost to sight at 21:09; the passengers were
  landed unseen by 22:48.
- **Still there, not trimmed (not J7 4's):**
  - Hove to short, the first lieutenant says where the cove bears every twenty minutes.
  - With "keep the lead going", the leadsman sings "No bottom with this line!" every five minutes in deep water.
  - Heading out from three and a half fathoms, the master asked to heave to because "the lead gives no more than
    three fathoms and a half ten yards ahead": his fathom under the keel, read from the cast just taken.

For the user's afternoon, and for the agent's run first (J6). Since the 17th, mission 2 is one mission in the career
(`mission-2-joined.md`, J1 to J5). It runs: the landing night, the week's six mornings, the raid and the anchorage
played as levels from the week, then the pickup night. The landing can be played mostly at the chart, as the
captain would, below with the master's reckoning (`night-and-boats.md`; handoff log, "The landing at the chart").

## Before playing

- `npm run viz:build` and `npm run deck:build`, so the god view and the captain's view are current.
- One seed for the whole run: `npm start -- --seed 3 --save uat18 --viz`. The seed fixes every level begun in the
  run, the career's included. The week is drawn from the landing night's seed.
- Seed 3 has a westerly gale on the week's fourth day, so the anchorage is offered that morning. Other seeds:
  - 9: a westerly gale on day 2;
  - 12: a gale onto the land on day 4, which the master advises keeping the sea in (no anchorage);
  - 1, 14, 15, 24, 28 and 32 also bring a westerly gale.
- The master's reckoning is out by a mile or two at the start of the landing, by a bearing the seed draws. At seed 3
  he has her about 3.5 km east-southeast of where she is.

## The path

1. "Your career", a new career. Play mission 1 (the first command) or skip it: skipped, it counts as par.
2. Jersey: d'Auvergne at Mont Orgueil, the passengers aboard at night, and the council (the pilot or the chart, the
   dark of the moon or the half moon).
3. The landing night, as a level. It ends when the passengers are ashore and the boat is back ("landed unseen").
4. The week: each morning a numbered list. The raid on the battery at Erquy is played as a level, by day or by
   night as you choose. On a westerly gale's morning, "Ride out the blow at anchor in the cove" is played as the
   anchorage level, with that day's wind. Every other choice is left to the officers and reported that evening.
5. The seventh night: the pickup at the same cove. Taken off, the mission ends; its outcome is by what the week
   did (one battery destroyed is par).

## The landing at the chart (about 40 minutes)

What worked for me at seed 3, all from below:

1. "darken ship", "keep the lead going", "make sail plain sail", "go below", "make for the cove". The master
   steers for the cove by his reckoning. At the chart: `chart` lists your pencil marks and the last eight casts
   ("17:30 10 s" is ten fathoms, sand).
2. Answer the master's question about bending the cables as you like ("no" is fine for this level).
3. About 17:30 the officer of the watch sends down: "we have ten fathoms by the lead. Will you come on deck?"
   Soon after, the master puts her about at five fathoms at low water and stands back the way she came: he will
   go no closer without a sight of the cove.
4. Compare the casts with the chart's soundings: ten fathoms of sand matched the chart's "11 s" west of the west
   point. Give him the place: "our position is 48 38.5 N 2 30.4 W". He takes his departure and says how far that
   moves her. A departure by the places also works: "take a departure: the cove bears south, two miles", or two
   bearings, "the west point bears SW, the east point SE".
5. Ask "where is the cove?", steer for a point a mile north of it, and heave to there before eight.
6. At eight the officer of the watch sends down for the light: three flashes. On deck: "answer with one light",
   "hoist out the cutter", "send the passengers in to the cove in the cutter" (or "land the passengers at the
   cove"). The cutter goes in; in the dark she is lost to sight, and seen again when she comes back.

What to watch for:

- Whether the casts on the chart let you find her place, and how far off your fix is (the god view shows the truth).
- Whether the officer of the watch calls you when you would want to be called, and not otherwise (`night orders`
  lists when he will).
- On the deck page at night, the charted shore is drawn from the master's reckoning, so it is out by his error
  until you give him a departure.
- Known: the master's route can pass a cable off a reef that is covered at high water (seed 11).

## The agent's run (J6)

The same path through the career's harness, a step at a time:

    npx tsx src/cli/play.ts career new uat18
    npx tsx src/cli/play.ts career say uat18 "<line>" ... [--seed 3]
    npx tsx src/cli/play.ts career move uat18 "<order>" ... [--for 30]
    npx tsx src/cli/play.ts career look uat18
    npx tsx src/cli/play.ts career inspect uat18

`--seed 3` goes on the `say` that hands over the landing night (the week is drawn from it). `move` takes the same
orders as the terminal, and saves a picture of the chart when the captain is below (`*.chart.png`). Read the
pictures: the chart is the captain's view, and the place to judge the fix from. `inspect` shows the week's weather,
so you can confirm the gale's day before you reach it.

## After playing

- `npx tsx src/cli/journal.ts` reports on the parse journal: lines not understood, and what came next.
- `npx tsx src/cli/career.ts show --save uat18` shows what the mission wrote to the career.
