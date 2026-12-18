# Mission 2 through the career: the agent's UAT, 2026-12-18 (J6)

Played the night of the 17th to the 18th by an agent, ahead of the user's afternoon. It follows the plan in
`mission-2-uat-2026-12-18.md`, through `play.ts career` at seed 3, offline, from the deck and chart pictures. The god
view was opened only afterwards, to diagnose; each place it was used is said. The games are kept in the worktree
`agent-a0652cc142d5c50ed`, under `games/career-uat18/` (gitignored): `landing-1`, `raid-night-1`, `anchorage-1` and
`pickup-1`, each a `.jsonl` command log with its pictures.

## 1. Verdict

A player can get through mission 2 from the captain's view. Every part runs, end to end: Jersey's scenes, the
landing, the week's six mornings, the raid by night, the anchorage on the gale's day, and the pickup. I did not get
stuck anywhere.

That is partly because the mission forgives too much. In my run the sloop ran onto a rock at the landing, and the
raiding party (the first lieutenant, by the plan, and the admiral's marines) was lost ashore. Neither mattered.
The landing still ended "landed unseen". The week went on as if the first lieutenant were aboard. The mission was
marked a success, and "gazetted", with no closing page at all.

Where it is fun:
- The scenes at Plymouth, Cawsand Bay and Jersey are the best of it. They are short, well written, and each choice
  feels like it matters.
- The week's mornings are quick and readable.
- The first hour of the landing at the chart is absorbing. The casts come in, the reckoning and the lead disagree,
  and you work out where she is.

Where it is tedious:
- Waiting for eight o'clock. The first lieutenant's reminder stops the clock every twenty minutes, even with the
  ship already lying off the cove, darkened.
- The anchorage after the gale. It blew out by 15:00, and the level runs on to midnight with nothing happening.
  The clock stopped for about a dozen wind reports.

Where it is unfair: finding the cove by the lead. The landing's coast is a straight shore, so a sounding tells you
how far off you are but not where along it. The only clue along the shore is the bottom's letter. In the pickup
that letter led me to a fix 2.5 miles wrong.

## 2. The run

- **Career start and mission 1** (about 15 moves). Parson's son, James Darrow. The intro pages were skipped with
  `skip`, which put me at sea in the first command. I ran 32 minutes, quit, and took the offered skip ("counts as
  par").
- **Plymouth and Jersey** (about 15 `say` moves). Prize money left with the agent; a launch; the beef condemned;
  marines asked of Carrow; asked d'Auvergne about the seventh night; passengers in my cabin; the chevalier told
  "ashore with his uncle"; Ashby told the cove and the night; the master and the chart, not the pilot; the dark of
  the moon. `--seed 3` went on the night's choice and again on the Enter that opened the landing. The landing's
  header says seed 3.
- **The landing** (16:00 to 21:29 game time, about 40 moves).
  - Darkened ship, kept the lead going, made plain sail, went below, and had the master make for the cove. He
    stood in by his reckoning until 17:30. There the officer of the watch called me at ten fathoms, and the master
    put about ("about four at low water ... I'll stand in no closer").
  - The casts were sand, from 18 fathoms down to 10, along a line his reckoning put on top of the east point. I
    matched them to the chart's "11 s" and gave him "our position is 48 38.6 N 2 30.4 W". He moved her 2 miles
    west by north.
  - I ran SE by S 1.1 miles and hove to at 18:12, a little over a mile north of the cove by account.
  - At 20:00 he sent down for the light. I answered it, hoisted out the cutter, and sent the passengers in.
  - At 20:26 the master said she was setting down on shoal water and offered to fill and stand off. I said yes. He
    wore her, and she struck on rock at 20:30.
  - The cutter landed the passengers ("met on the beach") and was back at 20:57; the level ended "landed unseen".
    The ship was still aground: the stream anchor was carried out and came home, and she waited for the flood.
- **The week** (six `say` moves). The days:
  - Day 1: showed her off Saint-Cast.
  - Day 2: the raid on Erquy by night, as a level (below).
  - Day 3: looked into Le Légué (a convoy under a corvette).
  - Day 4: the westerly blow, ridden out as the anchorage level (below).
  - Day 5: raided Fort-la-Latte, left to the officers (destroyed, "no one hurt").
  - Day 6: looked into Erquy. This was my mistake: I meant to lie in the offing.
- **The raid by night** (18:00 to 23:03, about 35 moves).
  - Darkened ship. Ran SSW, then SW by W when the master turned her off a shoal.
  - Hoisted out the cutter at four knots, despite his warning, and she was stove. I missed the report, as it was
    printed in a move I read only the tail of.
  - Hove to two miles off and planned "destroy the battery". I meant the cove under the cape, but the plan went at
    the strand.
  - Hoisted out the launch. The party went at 19:35, and the launch was lost to sight at 19:58.
  - Hove to, she drifted four miles west with the stream. At 21:34 the master offered to stand off the land and
    wore her (safely, this time).
  - The battery was fired on at 21:59. A rocket at 22:02 said it was carried. Musketry by the beach at 22:32.
  - At 23:03: "There's no sign of the boat, sir, nor of the party. I fear they're lost." The letter says the boat
    was lost on the rocks bringing them off: the guns spiked, three killed, nineteen could not be brought off.
- **The anchorage** (08:00 to midnight, about 25 moves).
  - Bent the cables. "Make for the anchorage."
  - Found her a cable past it, running at five knots for shoal water. Came to an anchor and brought up in five
    fathoms (the orders say nine).
  - Rode out a force 8. Veered to the long service and let go the small bower. The best bower came home twice
    around 13:50; the small bower held.
  - The wind was force 3 by 15:49. Nothing more happened until midnight: no stranger came in.
  - The evening: "she dragged in the worst of it, and brought up again."
- **The pickup** (16:00 to 23:13, about 30 moves).
  - The same approach as the landing. The master stood back at 7¼ fathoms at 17:02.
  - The casts were sand, so I fixed her west of the west point again. The god view shows she was in fact east of
    the east point, 2.5 miles off my fix.
  - Running in by my fix, the land was reported close and the shoal was ahead. I hauled off north and hove to.
  - The light at 20:00 bore SW, not where the master had the cove. My first answer was not seen; nothing said why.
  - I took a departure from the light, closed it, answered again at 21:00, and sent the cutter. She was back with
    all four at 23:13.
  - Quitting: "There is no more of the career yet." Nothing else.

## 3. Faults

### Blocks play, or makes the outcome wrong

1. **The master wears her onto the rock he warned of.** File `landing-1`, 20:26 to 20:30.
   - He said: "She's setting down on shoal water, sir: she'll be on it in about twenty minutes as she drifts. Shall
     I fill and stand off?" I said yes.
   - He answered "I'll fill away and steer NW by N", and then ordered "Hands wear ship! Up helm!" Wearing turns
     her stern through the wind, which carries her downwind first: here, east toward the danger.
   - She ran ENE and struck on rock forward four minutes later.
   - He wore from hove-to again in the raid at 21:34 (`raid-night-1`); there the danger lay the other way.
   - Expected: with the danger to leeward he tacks, or says he cannot and asks.
   - Owner: the landing (at-your-peril-ce), or the master's "get her under way" in `src/crew`.
2. **The landing ends "landed unseen" with the sloop fast on a rock on a falling tide.** File `landing-1`, 20:57.
   - The level ended with "Aground forward, on rock" in the status. The stream anchor came home, and it was three
     hours to low water.
   - The career's next page says "The Pelican lies in the offing at first light, out of sight of the land."
   - Nothing of the stranding reaches the week, the career or the letters.
   - Expected: the night is not done until she is afloat and standing off, or the stranding is told and costs
     something.
   - Owner: at-your-peril-ce.
3. **A party lost ashore changes nothing.** File `raid-night-1`, 23:03, and the week's days 3 to 6.
   - The plan had the first lieutenant leading, with twelve of the admiral's lent marines. The letter says nineteen
     could not be brought off, and the career save records 22 killed.
   - Yet the first lieutenant gives that evening's report and every morning's ("All well aboard, sir"). He lands
     the party at Fort-la-Latte on day 5, "no one hurt".
   - Ashby's regard is unchanged (+2), and so is Carrow's, who said "Bring them back to me". The marines are still
     listed among the ship's fittings.
   - Expected: the officer and the men gone from the ship and the week, and the loss weighed in the career.
   - Owner: at-your-peril-ce (the week, the career), with at-your-peril-4b (the raid's report).
4. **The raid level is not the career's ship or day.** File `raid-night-1`, at its opening.
   - The ship is HMS *Albatross*, not the *Pelican*.
   - The date is 29 November, the landing night; the week's day 2 was 1 December.
   - The orders come from Sir Sidney Smith, about a convoy in Erquy. d'Auvergne's service is not mentioned.
   - The wind is WNW force 4; the morning had said W by S, a gentle breeze.
   - The letter is signed "His Majesty's Sloop Albatross ... 29 November 1796".
   - Owner: at-your-peril-4b, with at-your-peril-ce for the hand-over.
5. **The mission has no ending, and is "gazetted".** After the pickup.
   - Quitting gives "There is no more of the career yet" and nothing more: no outcome by the week, no
     d'Auvergne, no letter.
   - The save records `a-particular-service: gazetted`, though d'Auvergne and Carrow both said nothing of it goes
     in the *Gazette*.
   - Owner: at-your-peril-ce.

### Confusing

6. **Fixing her place by the lead on a straight coast is guesswork.** Files `landing-1` and `pickup-1`.
   - The landing's coast is a straight east–west shore with a square notch for the cove. Its depths run parallel
     to it, so a run of casts tells you how far off you are, and nothing about where along the shore.
   - The only clue along the shore is the bottom's letter, and the lead guide says the chart may name it wrongly.
   - At the landing, sand matched "11 s" west of the west point, and the fix came out close.
   - At the pickup, sand at 16 to 19 fathoms led me to the same western fix. The god view (`pickup-1.182412.png`)
     puts her east of the east point, where the chart prints "14 sh" and "13 m". My fix was 2.5 miles out. Only
     the light at eight corrected it.
   - The raid's chart shows the real Cap d'Erquy at almost the same latitude and longitude (48°38′–39′N, 2°28′–30′W),
     with an irregular coast and varied soundings. So the cove "below the cape at Erquy" sits on two different
     coasts.
   - Owner: at-your-peril-21 (the coast and the chart).
7. **The master's reckoning ignores drift while hove to, but he warns of shoals from the truth.** Files
   `landing-1` and `raid-night-1`.
   - In the landing, hove to from 18:12 to 20:26, she drifted about half a mile ESE. Meanwhile the first
     lieutenant's bearing of the cove stayed "south by east, about nine cables" for an hour.
   - Yet at 20:26 the master knew she would be on the shoal "in about twenty minutes". The god view put his
     reckoning 1,272 m out by then.
   - In the raid, the stream set her four miles west while hove to; his reckoning was 1.8 km out at 21:34.
   - A player cannot tell whether to trust him.
   - Expected: either he reckons a hove-to drift, or he says how he knows of the shoal (the lead).
8. **The first lieutenant and the master give different bearings of the same place.**
   - Raid, 18:53: the master says the cove under the cape bears "southeast, 2 miles"; the first lieutenant,
     a moment later, "southeast by east, about two and a half miles".
   - Pickup, 19:31: the lieutenant says "south, about three miles", while the master's reckoning after my fix had
     it at about two.
   - The reminder seems to read something other than the master's reckoning.
9. **The answered light was not seen, and nothing says so.** File `pickup-1`, 20:20 to 21:00.
   - "Signal midshipman: One light toward the shore, aye aye, sir." Then the first lieutenant: "There's their
     light from the shore, sir, and we've not answered it."
   - The aim stayed "Answer their light". The cause was presumably that she was more than two and a half miles
     off. A word from the midshipman ("too far for them to see it, I fear") would explain it.
10. **The cutter sent in is offered again every twenty minutes.** File `pickup-1`, 21:20 to 22:20.
    - The status says "The cutter is away to take off the passengers". The first lieutenant asks each twenty
      minutes, "The cutter's in the water, sir: shall Mr Lisle go in for them?"
    - Owner: at-your-peril-ce.
11. **"Make for the anchorage" overruns it in silence.** File `anchorage-1`, 08:05 to 08:16.
    - The order ended with no word. At 08:16 the master said the anchorage bore "north by east, 1 cable", while
      she ran south at five knots with shoal water 1.75 cables ahead.
    - She came to in five fathoms, not nine.
    - Owner: at-your-peril-75.
12. **The night's aim tells what the ship cannot know.** File `landing-1`, 20:47.
    - The status read "Aim: Done: the passengers are ashore" ten minutes before the cutter came back to say so.
      The guide says nothing of the boat's work is seen from the ship at night.
13. **The departure is drawn as a track leg.** Files `landing-1.181204.chart.png` and `pickup-1.183125.chart.png`.
    - After a departure, the red track joins the old reckoned position to the next half-hour mark. That draws a
      long false leg across the cove's points.
    - No mark is made where the departure was taken.
    - The pre-departure casts stay where the old reckoning put them; that is by design, but the false leg makes
      them hard to read.
    - Owner: at-your-peril-21.
14. **The raid's chart is too narrow.** File `raid-night-1.181000.chart.png`.
    - The sheet ends at 2°28′W, so "the battery on the cap…" and "the battery above the to…" run off its edge.
    - The bay of Erquy and the strand below the town are off the sheet.
    - "The cove under the cape" is printed over "the battery above the town".
    - With no water printed west of 2°31′W, the orders' "go in by the west side" cannot be planned at the chart.
    - Owner: at-your-peril-21.
15. **"Where are we?" is answered to the whole minute** ("By account, sir, 48°41′N, 2°26′W"). That is a mile of
    latitude, while the player is asked to give him positions to a tenth.
16. **The plan's "where" menu.** File `raid-night-1`, 18:55.
    - The guide says the landing place out of the battery's arc is offered first. The strand below the town was
      offered first.
    - With the "Where, sir?" menu open, `carry on` sent the plan as it stood (the strand) rather than asking again.
    - The plan said "thirty men and the twelve marines". The letter says "ten seamen and twelve marines": the
      launch took 22, unexplained.
17. **"We're in soundings" with no bottom.** File `landing-1`, 16:43. The master asked to bend the cables "We're in
    soundings", while every cast for forty minutes had been "No bottom with this line!".

### Polish

18. **The deck pictures.** Files `landing-1.160030.deck.png`, `.182204`, `.200200`, `anchorage-1.080030.deck.png`.
    - Looking ahead from the quarterdeck, the bulwark and the sails hide the horizon. Land reported "in sight" is
      not in the picture.
    - At night the lit fore topsail fills half the frame. The "shore, as charted by the reckoning" line is mostly
      hidden behind the hull, and the light ashore never showed in a picture.
    - `play.ts` cannot turn the view, so I cannot say whether the page itself shows them.
    - Owner: the deck page (background agent).
19. **The clock stops for every reminder and every wind report.** The first lieutenant's twenty-minute reminder
    repeats while its aim is already met (`landing-1`, 18:51 to 19:51, "We should be off it, darkened, by eight").
    The anchorage stopped for each shift of a point and each force.
20. **The anchorage outlasts its gale.** File `anchorage-1`.
    - The gale was over by 15:00, and nine hours of nothing followed. The aim still read "Ride out the gale".
    - The week's day said force 6; the level blew force 8.
    - The stranger the guide promises never came.
21. **Repeats.** In `raid-night-1`, the master asked to make sail at 18:15 and again at 18:33 after a "no". The
    lead-versus-chart note came twice in two minutes (21:28 and 21:30). In `anchorage-1` at 10:49, "Veered to
    forty-five fathoms" was followed by "forty-four" a minute later.
22. **The master's route to the cove by his own reckoning crosses the east point** (`landing-1.173043.chart.png`).
23. **Small faults.**
    - "The log gave 1 knots".
    - The first lieutenant answers `quit` with "Very good, sir."
    - "The stream anchor is in use" while it was still being bent (landing, 20:36).
    - The status says "The launch is away" while she lies alongside (landing, 20:45 to 20:58).
    - The pickup's status says the cutter "has our line, and is hauling alongside" just after "the boat is
      hoisted in".
24. **Harness.**
    - Only the landing used seed 3. The raid drew 55730, the anchorage 3477 and the pickup 10323, so this run
      cannot be replayed as one seed, as the plan says it can.
    - `career inspect` does not show the week's weather; it is in the save's JSON.
    - In the raid, one 30-minute `move` took over six minutes of CPU.
    - The god-view picture saved at 23:03 (`raid-night-1.230330.png`) shows the frame of 21:43.
    - A `move` with an order and `--for` mostly stops within a minute or two; time runs only in a move with no
      order.
    - Several orders in one move go in the same instant, so `chart` straight after `below` is answered "The chart
      is below".

## 4. Orders not understood (offline, the lexicon only)

- "get a man in the chains with the lead": meant keep the lead going.
- "what speed are we making?": meant the log's speed.
- "yes, bend them" and "no, she'll do as she is": answers with words after the yes or no. Plain "yes" and "no"
  worked.
- "stand in to a mile north of the cove": meant a point given relative to a named place. I worked out a course
  and distance by hand instead.
- "where is the strand below the town?": the raid's landing place. "where is the cove under the cape?" was
  understood.
- "veer the small bower to sixty fathoms" and "give her more cable on the best bower": meant veering a named
  anchor. The master's own offer to veer to the long service was the only way.

Understood well: "douse the lights", "put out the lights", "keep sounding", "sound as we go", "make all plain
sail", "set a course SE by S 1.1 miles", "set a course southeast for a mile and a half", "take a departure: the
cove bears southwest, two and a half miles", "our position is ...", "answer the light", "send the passengers in to
the cove in the cutter", "send the cutter in to bring off the passengers", "land the party to destroy the battery",
"heave her off", "heave in on the stream cable", "lay all aback" (well refused), "how does the light bear?", "when
is high water?", "sound the well".

## 5. The captain's view

**Could I find the cove at the chart?** Once in two tries.
- The landing worked as the plan says. The first bottom and the sand matched the chart's "11 s", and the fix put
  the cove within a few cables.
- The pickup did not. The lead gave the same picture of sand shoaling to seven fathoms on the other side of the
  cove, and nothing on the chart tells the two sides apart.
- In both, the light at eight was the real fix. "How does the light bear?" and a departure from it were what got
  the boat in.
- The chart itself reads well: the casts with their bottoms, the reckoned crosses and the wind by the rose. Its
  faults are the false leg after a departure and the "no bottom" labels piling up along the track.

**Did the charted shore on the deck help or mislead?** Neither, in these pictures: I never saw it clearly. It is
labelled at the horizon but sits behind the bulwark or the hull, and the view cannot be turned in `play.ts`. The
user, who can turn the view on the page, should judge it.

**Were the night orders' calls timely?**
- Mostly yes. The ten-fathom call, the light at eight and the land made out all came when wanted, and each
  stopped the clock.
- The ten-fathom call came at the same cast as the master's decision to stand back, so it informs rather than
  warns. In the pickup it came at 9½, then at 7¼ with the master already putting about.
- What was missing was a call while hove to on deck. The drift onto the east point gave only the master's offer,
  four minutes before she struck, and that offer led to the wear.

## 6. Questions for the user

1. **Should a night end in success with the ship aground?** I recommend that the landing and the pickup do not end
   until she is afloat and standing off. A stranding should be told in the evening and cost the career something
   (the carpenter's report, the admiral's view of it).
2. **Should the master standing off from hove-to wear toward a danger to leeward?** I recommend no. He should tack
   if she has the way, or box-haul her. If he can only wear, he should say the danger and ask.
3. **Should the master reckon her drift while hove to?** I recommend yes: about her leeway's set, as a master
   would allow for it. And he should say where a warning of shoal water comes from, which is the lead.
4. **Should the landing's cove lie on the real coast?** I recommend putting it on the raid's surveyed coast below
   the Cap d'Erquy. Then the soundings and the points differ from one side of the cove to the other, and the chart
   can be fixed from honestly. Otherwise, give the straight coast a distinct bank or rock on each side.
5. **What happens to a party lost ashore?** I recommend that its officer and men leave the ship's books for the
   rest of the mission. The second lieutenant acts as first, the company's spirits fall, and the lent marines are
   owed to Carrow (his "Bring them back to me" becomes a grudge). The evening says who is missing.
6. **Should the raid in the career be the career's own?** I recommend the *Pelican*, the week's date and wind,
   d'Auvergne's frame, and the letter to d'Auvergne, not Sidney Smith.
7. **How should the mission end?** I recommend a page at Jersey: d'Auvergne's word on the week, the passengers'
   thanks or silence, and no *Gazette*. The save should record the outcome by the week (one battery destroyed is
   par), not "gazetted".
8. **Should the anchorage end when the gale is done?** I recommend ending it, or offering to leave the rest of the
   day to the officers, once the wind is down to force 4 and she has held for an hour. Or bring the stranger in
   while the sea is still up.
9. **Should every level in a career take its seed from the career?** I recommend yes, each drawn from the career
   seed and the day, so a UAT run like this one can be replayed whole.
