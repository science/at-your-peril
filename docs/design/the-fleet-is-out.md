# The Fleet Is Out: Watching Brest for Ireland, December 1796

**Its shape is replaced (2026-12-30) by [`mission-3-plan.md`](mission-3-plan.md)**, from the user's six answers of that evening. The history and the research here still hold.

Status: **a plan for the user's go-ahead** (written overnight 2026-12-18 to 19, the user's direction through
the coordinator: "mission 3's plan ... a plan for the user's go-ahead, with its research note, written as
`a-particular-service.md` was"). Nothing here is built. Mission 3 is the last of chapter 1
(`the-full-game.md`, the arc), after the first command (`the-first-command.md`) and the particular service
(`a-particular-service.md`, `mission-2-joined.md`).

Research behind it: `docs/references/the-brest-fleet-1796.md`. It covers what sailed and when, Pellew's
watch, how slowly the news travelled, the weather day by day from Wolfe Tone's journal, and Bantry Bay. It is
cited below as "the note", by section.

The coast of phase 1 has its own note, `docs/references/the-iroise.md` (at-your-peril-21, 2026-12-19): Faden's
directions from the Four to the Raz, the dangers and leading marks, the tide at Brest and the streams of the Raz,
the Four, the Fromveur and the Goulet, and how the inshore watch was kept in the sources' own words (Howe's
instructions of 1795, Pellew at the masthead, the guard at single anchor in Bertheaume, the period's ruses).

## Decided here (for the user to overrule)

The questions at the end go to the morning interview. Until the user answers, the plan stands on these:

1. **The mission is the Bantry Bay expedition as it happened.** The French fleet's plan, its routes and its
   rendezvous are history's. The weather follows the record (the note, section 4), with seeded changes of a
   few hours and a force either way. The French commanders decide by coded rules within that plan.
2. **The player cannot stop the invasion; the weather does.** What he changes is:
   - who knows, and when;
   - what the British can still do with that knowledge: Kingsmill's frigates sooner on the coast, a
     transport or two more taken, Bridport's orders a day or two sooner;
   - his own captures;
   - his career.

   No fleet action is fought at Bantry (question 2).
3. **The sloop is the *Pelican*, as before**, her company carried from mission 2. The admiral is the career's
   Sir Edmund Carrow. Sir Edward Pellew appears in person, as the senior officer of the inshore squadron
   (historical people are allowed by the originality rule).
4. **The news goes in writing.** There is no flag code for words in 1796 (Howe's book; the note, section 3).
   The player composes a dispatch as a scene's choices: what he saw, how many of each kind, the time, the
   course, and what he believes of the destination. The language model may draft its prose later.
5. **The fleet runs by level of detail.** A ship within sight of any British ship (about 10 miles by day,
   less at night and in fog, by `clarity()`) is stepped in full. The rest move as divisions along their
   commanders' courses, each division a single point with its ships' list. At most about 12 ships are stepped
   at once.
6. **Mission 2's outcome sets mission 3's opening, never whether it is played.** Branches fold back
   (`the-full-game.md`, section 7):
   - **The agents came back with their news** (par or better in mission 2): Carrow sends the sloop to join
     Pellew on the 13th, with what the agents said. If all four came back, that is "Ireland, Bantry Bay, as
     soon as Richery is in". If fewer came back, it is "Ireland or Portugal; soon".
   - **The agents were lost by bad luck:** she carries dispatches to Pellew and arrives at dusk on the 16th
     knowing nothing, in time to see the fleet already moving.
   - **The court of inquiry** (agents lost by his carelessness): it clears him, and his punishment is the
     inshore watch off Brest in December, a thankless winter duty. He has the opening with the agents'
     news, but none of their news, and a cold briefing.
7. **The guard frigates in Bertheaume bay** are coded captains (`src/orders/commanders.ts`), chasing off any
   British ship that stands in. A frigate is too strong for the sloop to fight. She escapes them by sailing
   well, by using the dark, and by keeping close to the coast.
8. **The fleet's signals at night are ours to imitate.** Guns, rockets, blue lights and masthead lights,
   made by the player among the French, scatter them further by the rules that read their own signals (the
   note, section 6, item 6). This is a ruse like false colours, and lawful.
9. **Par is Pellew's run** (below, "The normal way"): the fleet counted near enough and the news at Falmouth
   or with Colpoys within three days. Post rank comes at par or better, as the chapter's end (question 4).
10. **The passage between episodes is played on the chart a watch at a time**, as the week's days are
    (`the-week.md`), with the episodes below played in full.

## The mission in brief

On 11 December 1796 Richery's squadron runs into Brest past the blockade. The armament that the agents of
mission 2 spoke of now has all it was waiting for: 17 ships of the line, 13 frigates, 6 corvettes, 7
transports and a powder-ship, with 16,000 to 18,000 troops aboard (the note, section 1). On the 15th it comes
out to Camaret bay on a fair easterly. At dusk on the 16th it sails, by two routes at once, and scatters in
the dark among its own signals and a British frigate's.

The *Pelican* is in the Iroise with Pellew's frigates. Her orders are his: watch the Brest fleet and
communicate every movement to Vice-Admiral Colpoys at his rendezvous, eight leagues west of Ushant. She sees
the fleet out. Then she must decide what the news is worth and where it should go.

- **To Colpoys,** as ordered. He is 25 miles away if he is on his rendezvous. In the record he was blown 40
  miles off it, and the frigate sent to him took four days to find him.
- **To Falmouth,** 100 miles north, and from there by express to the Admiralty. This is Pellew's choice, and
  it brings the most credit if it is first.
- **After the fleet,** to learn where it goes. Then on to Cork, or to Ireland's coast, ahead of it on the same
  easterly that carries it. That is disobedience if it fails, and initiative if it does not.

Whichever she chooses, the weather is history's: fog on the 18th, a dead calm on the 19th, and easterly gales
with snow from the 22nd. Bantry Bay, if she goes there, is full of French ships at anchor in a gale, with no
French frigate at its mouth to watch for her (Tone, 23 December; the note, section 5).

What makes it a different game from missions 1 and 2:

- **Nothing in sight can be fought.** Every French warship is her equal or far stronger. The guns are for
  signals, and for the transports.
- **The enemy is the size of a town.** Forty-four sail, scattered and reforming, seen as lights at night and
  as a forest of topsails at dawn. The count is the work.
- **The news is a thing carried.** It moves at the speed of a ship, and every hour matters. The record
  shows the British lost days on every leg (the note, section 3).
- **A winter gale at sea** (not on a lee shore at anchor, as in mission 2's anchorage): lying to, scudding,
  sails blown out, men hurt aloft, the sloop alone.
- **Obedience against judgement.** The written orders say one thing. The record shows that obeying them to
  the letter warned nobody in time.

## Where it follows from

**In the story.** Mission 2's agents went ashore to keep the royalist network alive and to learn what was
fitting out at Brest (`a-particular-service.md`, "What the agents are for"). Their news, if it came back, is
this mission's warning. Carrow sends their news to the Admiralty and the sloop to Pellew. The Admiralty, by
the record, was slow to act on what it was told.

**In the career.** The scenes between the missions (`the-career-frame.md`) gain these:

1. **The letters.** D'Auvergne's reply, Carrow's, and the London gentleman's: how mission 2 is spoken of.
2. **Plymouth, briefly.** The sloop's refit and stores for winter: what to ask for. Choices: a second cutter,
   spare topsails, a lugger as tender. **The tender, if the dockyard grants it, is a second vessel to send
   news in** (question 6).
3. **Carrow's orders**, in one of three tones by mission 2's outcome (decided 6).
4. **Pellew's quarterdeck, at sea off the Black Rocks, on the 13th** (or on the 16th, if she comes late). He
   gives the sloop her place in the watch, says what he expects, and is brisk about it.
   **Inference** from his career: he was the best-known frigate captain of the day, and it was his squadron
   that watched Brest.

## At sea: five episodes

Each is played in full. Between them the chart runs a watch or more at a time, and the master reports.

### Episode 1: the watch off Brest (13 to 15 December)

- By day the sloop stands in toward the Goulet from off the Pointe Saint-Mathieu to count what lies in Brest
  road. She stands off again when the guard frigates come out of Bertheaume bay after her, as they chased
  Pellew "several times" (the note, section 2).
- **The count** is what the lookout aloft and the captain's glass can make out (`known.ts`, `stages.ts`): a
  forest of masts, ships of the line told from frigates by their size and their tiers of ports, not by name.
- **What changes:** on the 15th at half past three the fleet comes through the Goulet and anchors between
  Camaret and Bertheaume. Pellew sends a frigate to Colpoys. If the sloop is closest, Pellew may order her to
  take the news (question 6).
- **Danger:** the guard frigates, the rocks of the Iroise, and a December night falling at half past four.

### Episode 2: the night of the 16th (the set piece)

- The fleet gets under way in the forenoon on a fair easterly, and is all under sail by four, in the last of
  the light, steering for the Raz. Then the signal for the Iroise, which most ships do not see.
- **In the dark:**
  - two streams of ships, one into the Raz and one through the Iroise;
  - the *Fraternité*'s guns and lights;
  - the *Atalante* firing guns in the middle of the fleet;
  - the *Séduisant* on the Grand Stevenet, firing her guns of distress;
  - rockets and blue lights everywhere;
  - the moon not yet up.
- **What the player can do:**
  - Shadow and count. Stay ahead of the leading ships, as Pellew did, "sometimes within half-gun shot". At
    night a ship is seen by her lights, and the sloop shows none.
  - Add to the confusion: guns, rockets, blue lights, a light at each masthead (decided 8). The French ships
    reading them steer for the wrong signal, and more of them separate. But the sloop's own lights show her
    to the corvettes.
  - Stand off at once and carry the news, with a count of what was seen by daylight on the 16th.
- **The coast is half the danger:** the Raz at night on a turning tide, and the Saints. The Iroise coast
  from the pipeline (`the-coast.md`), with the master's knowledge of it.

### Episode 3: the morning after (17 December)

- Dawn shows whatever she kept touch with, perhaps eighteen sail as Tone counted, or nothing.
- **The decision:** where the news goes, and whether she follows. If she follows, the fleet's course (WNW,
  five or six knots) points west of Ushant and away from any port of France. By the 19th it turns north.
- **The dispatch,** written as a scene: the count, the time, the courses, and his belief.
- **Ways to send it** besides the sloop herself (smart-way candidates):
  - a fishing boat or chasse-marée taken and sent to Falmouth under a midshipman and a few hands
    (`src/orders/prizes.ts`'s prize master);
  - the tender, if the dockyard gave one;
  - a British ship met at sea.
- **The cost of a dispatch sent by prize:** men from a small company, in winter, in a small boat. If it is
  lost, the news is lost with it. The officer chosen matters (the ship's company pillar).

### Episode 4: fog and calm (18 to 20 December)

- Played on the chart, with one episode in full when something happens:
  - In the fog of the 18th she may be in among French ships without knowing it, as Tone feared. The fog
    rules are built (`fog-for-every-ship.md`).
  - The calm of the morning of the 19th leaves everyone rolling where they lie. Sweeps are built
    (`sweeps.md`), and the sloop can row; a fleet of ships of the line cannot. Two French frigates sent to
    look "have not advanced one hundred yards in an hour" (Tone).
  - A French frigate or corvette chases the sloop off the fleet's flank by day, as the guard frigates did.
- If she went to Colpoys or Falmouth, this is the search for the fleet off Ushant in thick weather, or the
  run north.

### Episode 5: Bantry Bay (21 to 29 December), if she goes there

- The French reach Mizen Head and Dursey on the 21st and beat into the bay against the easterly for a day and
  a half. Bouvet anchors off Bear Island on the 22nd with eight of the line. The gale comes that night, with
  snow.
- **What the player can do:**
  - **Look in.** Count them at anchor, with no French ship at the bay's mouth.
  - **Send word ashore.** A boat to a fishing harbour (Crookhaven), or the sloop herself to Cork, 60 miles
    east. This is the boats ashore built in mission 2 (`night-and-boats.md`).
  - **Take a straggler.** A transport alone outside the bay, full of soldiers: a boarding that does not
    need a fight but has six hundred men to guard. This is the prize work built (`prizes.ts`).
  - **The ruse in the dark:** lights and guns in the bay's mouth on the night of the 25th, when the French
    feared "an English frigate, lurking in the bottom of the bay" (the note, section 5).
- **The weather is the enemy here, as it was the French's:** an easterly gale blowing out of the bay, a heavy
  sea, snow. Lying to off Dursey with the Bull rocks under her lee.
- The episode ends when the French leave (from the 26th to the 29th), or when the sloop goes for Cork.

### The reckoning

Letters as before (`the-career-frame.md`):
- Pellew's report, which names her or does not;
- Carrow's letter;
- the Admiralty's, or the Secretary's, for the news;
- if she took one, the prize agent's account for a transport.

The chapter's end follows (`the-full-game.md`): post rank, or the sloop paid off and a wait ashore.

## Outcomes, and what each is worth (proposed)

- **Par:**
  - the fleet seen out and counted within about a fifth (ships of the line and frigates told apart);
  - the news delivered, to Colpoys or at Falmouth, by the morning of the 19th;
  - the sloop safe, no warship engaged;
  - worth: Pellew's mention, the Admiralty's thanks, and post rank at the chapter's end (decided 9).
- **Better, by degrees:**
  - the news first to the Admiralty, a day sooner than history (before the 20th);
  - the fleet's course carried as well as its count;
  - Ireland warned from the sea before the 22nd;
  - a transport taken;
  - the count in Bantry Bay sent in;
  - the ruse credited in Pellew's report.

  Ireland warned is worth most. In the career it is the Irish government's gratitude, a new patron, and the
  faction that backs the royalists keeping its interest in him.
- **Worse, by degrees:**
  - the news late (after the 20th), or wrong;
  - touch lost on the first night with nothing counted;
  - the dispatch boat lost with its men;
  - the sloop damaged in the gale.

  If he left Colpoys unwarned to follow the fleet and learned nothing, it is disobedience without result: a
  cold letter, and the chapter ends with no post rank.
- **Very bad:**
  - **taken by a French frigate:** the capture branch (`the-full-game.md`, decided 8): Brest, exchange, the
    court martial;
  - **wrecked on the Saints in the dark:** a court martial, and the career may end.

## The normal way and the smart way (proposed)

- **The normal way (par), Pellew's:**
  - stand in by day and count;
  - shadow the fleet out at dusk;
  - keep touch until midnight;
  - at dawn, run for Falmouth with the dispatch.

  By the record this gets the news ashore on the 18th or 19th in a sloop that goes at once, against
  Pellew's 20th. The master's run in the harness proves it in the game.
- **Smart-way candidates,** to be tried in the harness (`the-smart-way.md`):
  - **Split the news.** Take a fishing boat on the 16th, send the count to Falmouth in her under a
    midshipman, and follow the fleet with the sloop.
  - **The Pellew ruse,** made in the middle of the fleet, scatters more ships into the Raz in the dark.
    Fewer reach Ireland together, more are taken by Kingsmill's frigates afterwards.
  - **Run ahead on the easterly** for Cape Clear on the 17th, on the agents' word that it is Ireland. She
    reaches Cork before the French reach Mizen Head. Only possible with mission 2's best outcome, so the
    earlier mission pays here.
  - **Sweeps in the calm of the 19th,** to close and count the fleet while it lies helpless, then draw off
    before the wind comes.

## The dilemma

**The orders against the news.** Pellew's orders, and so hers, say: communicate every movement to Colpoys.
Obeying them sends the news to a fleet that is not where it should be. Following the fleet to learn where it
goes is what the news most needs, and what the orders do not allow. The period judged such choices by how
they turned out. **Inference** from the career note's cases of discretion (`career-and-interest.md`), not a
quoted rule.

**The people.** A sloop cannot be in two places, but some of her people can: a midshipman and six men in a
captured fishing boat with the dispatch, in December, in the Bay of Biscay. Who to send is the officers'
skills question:
- the master's mate who can navigate;
- the midshipman the player has been bringing on;
- the first lieutenant, who would carry it best and whom the ship can least spare.

This leans on the ship's company plan (`ships-company.md`; its build plan `the-ships-company-plan.md`, whose
section "What mission 3 needs (proposals for the interview)" maps each phase below to its steps): skills,
the ledger of treatment, and nerve in a gale.

**The ruse.** Lights and guns among the French at night are lawful, effective, and draw the corvettes. The
first lieutenant asks before the first rocket is fired, as he asks before firing under false colours.

## What makes it fun, and the risks to that

**What should be fun:**
- the scale of the thing seen from a small ship: a horizon of topsails at dawn;
- the night of the 16th, with lights everywhere and none of them hers;
- the count, the guess, and the race with the news;
- a winter gale ridden out alone;
- the bay full of enemies in a snowstorm, and nobody watching the door.

**Risk: the fleet is too big to run, or to read.**
- Running it: level of detail (decided 5). The engine steps about 50 to 100 µs a ship (the handoff log,
  T16). Forty-four in full would be slow under time compression; twelve is not.
- Reading it: the captain's view shows lights and sails. The god view shows divisions with their ships.
  A count panel shows the captain's tally by kind, as he knows it.

**Risk: nothing to do but watch.** Answer: each episode has a choice that costs something:
- how close to stand in;
- whether to make the ruse;
- where to send the news, and whom;
- whether to follow.

The passages between episodes are reported, not sailed.

**Risk: the gale is tedious.** Answer: the gale is an episode with an end. The master cons her and speaks up.
The player's choices are three: lie to, scud, or claw off. Each has its cost in damage and in distance from
the fleet. Storm canvas is built (`src/ship/storm.ts`), and the rudder's drag and pitch are built (T50).

**Risk: history decides everything.** Answer: decided 1 and 2 keep the invasion's failure, but the
player's own outcomes (when the news arrives, who gets it, what is taken, what is lost) are his. Whether
the British act on his news is a coded response with its own delays: the British response model, below.

## What the game needs for it

Each item is engine or content that does not exist today, unless marked built.

1. **The Iroise coast**: Brest road, the Goulet, Camaret and Bertheaume bays, Saint-Mathieu, Ushant, the
   Black Rocks, the Raz and the Saints. **And south-west Ireland**: Mizen Head to Dursey Island, Bantry Bay,
   Bear Island, Crookhaven, and Cape Clear to Cork as a coastline only. Through the pipeline built for
   Saint-Brieuc (`the-coast.md`), with the tides and streams for each. For the Iroise, `the-iroise.md` has
   Faden verbatim, six sets of leading marks for `directions.ts`, Brest as the reference port (its tide fitted
   from REFMAR, as Saint-Quay's was), the streams timed by high water at Brest, and a grid of about 69 by 67
   km including Douarnenez bay, about 1.6 times Saint-Brieuc's.
2. **More than one coast in a game, and open sea between.** Today a world has one coast grid. The passage
   needs either several grids with deep water between, or a coast swapped at a leg's end. Decide in the
   coast's step.
3. **A fleet:** forty-four ships under an admiral's orders.
   - The order of sailing, the rendezvous, separation, and rejoining by signal.
   - Collisions in the dark (the *Indomptable* and the *Résolue*).
   - A wreck (the *Séduisant*).
   - Level of detail (decided 5).
   - The fleet's commander, coded, with Bouvet's orders on separation.
   - This grows the escorts' commodore (`the-escorts-together.md`) and the commanders (`people-aboard.md`,
     M3).
4. **Night signals:** guns, rockets, blue lights and masthead lights, ours and theirs. How each French ship
   reads a signal it sees, and is fooled by ours (decided 8). New orders through the parser, and the private
   signal's ruse rules (`the-private-signal.md`) grown to cover night.
5. **Heavy weather over days:**
   - the record's sequence: easterly, fog, calm, easterly gales with snow;
   - force 8 to 10 seas;
   - lying to, scudding and clawing off as orders;
   - sails blown out and spars sprung in a gale;
   - men hurt aloft.

   The week's weather draw (`the-week.md`, section 6) and storm canvas are built. Snow is new, and it cuts
   sight like fog.
6. **The count:** the captain's tally of a fleet by kind, as he knows it (`known.ts`, `stages.ts`, built),
   gathered into a panel and into the dispatch.
7. **The dispatch and the British response.** A coded model of who receives the news and when they act:
   - Colpoys on or off his rendezvous;
   - the express from Falmouth;
   - the Admiralty;
   - Bridport's accidents;
   - Kingsmill at Cork;
   - Dublin.

   It is driven by when and where the player's news arrives, and it writes the letters. This is the
   French attention of the week, turned round.
8. **The passage on the chart:** watches, not days, over three hundred miles of sea. The week's day-turn
   (`the-week.md`), finer.
9. **Prizes as dispatch boats.** A taken fishing boat or chasse-marée sent off with a dispatch and a prize
   crew. The prize master is built (`prizes.ts`). New: a prize sent away out of sight, and its fate by the
   dice and the weather.
10. **The career:**
    - mission 3 in `MISSIONS`;
    - the scenes before it (the letters, Plymouth, Carrow, Pellew);
    - the reckoning;
    - post rank as the chapter's end;
    - the capture branch if she is taken.
11. **Orders and words:** "count them", "keep touch with the fleet", "fire a rocket", "burn a blue light",
    "show a light at each masthead", "fire minute guns", "lie to", "scud", "send the dispatch in the prize",
    "look into the bay". Each needs the parser's intent, the lexicon, fixtures, Jev's verb, the model's kind
    and the paid re-record.
12. **The officers' skills** (`ships-company.md`, the roadmap's step 4): the master's knowledge of the
    Iroise, the lookout's eye, the officer chosen for the dispatch.

## Is it too big to take on next?

It is smaller than mission 2 in new engine work, and larger in one thing: the fleet. Mission 2 built the
coast pipeline, tides, night, boats ashore, anchoring, days on the chart, prizes' crews and the career
frame, and all of them carry over. New here:
- the fleet and its level of detail;
- night signals;
- gales over days;
- the British response;
- two more coasts.

**Recommendation: take it on next, in phases that each end playable**, built beside the officers' skills
(`the-full-game.md`'s roadmap, steps 4 and 5).

**What each phase needs from the ship's company** (from `the-ships-company-plan.md`, "What mission 3 needs",
by at-your-peril-21; proposals for the interview):
- **Phases 1 and 2:** nothing. The rocket ruse follows the pattern of asking before firing under false colours.
- **Phase 3:** a new step, K2b: nerve aloft, by the station bill's groups (topmen by mast, the afterguard, the
  waisters), with fatigue over days of weather. Men hurt aloft are struck from their groups.
- **Before phase 4:** K5, the treatment ledger. It covers the men sent away with the dispatch and their loss,
  the transport's prize money, and the company's temper carried in the save.
- **With phase 4:** K6's additions. The junior officers' navigation decides whether a dispatch sent in a prize
  gets through. The lookout's eye shapes the count. The ship works short of the officer sent away.
- **Phase 5:** six hundred soldiers to guard in a taken transport: prisoners' nerve, a possible extension of K4.

So the officers' skills that mission 3 needs come with phase 4, not phase 1.

- **Phase 0: the frame.** This plan and its research note (done). The mission in `MISSIONS`, its three
  openings from mission 2's outcome, and the scenes before it. Small.
- **Phase 1: the Iroise.** The coast from the pipeline. More than one coast in a game, or the swap. The guard
  frigates in Bertheaume bay. **Playable:** `brest-watch`, a day's watch off the Goulet: stand in, count the
  road, and get away from the guard frigates.
  Its sources and proposals are in `the-iroise.md`: the sloop's station by the wind, the guard in
  Bertheaume, the count from the masthead, and the period's own ruses.
- **Phase 2: the fleet and the night.** The fleet, its commander, divisions, level of detail, night signals
  ours and theirs, and the *Séduisant*. **Playable:** `the-fleet-sails`, the night of the 16th from 3 p.m.
  to dawn: shadow, count, make the ruse or not, and keep off the Saints.
- **Phase 3: weather over days.** Gales, snow, fog and calm in sequence; lying to, scudding and clawing off;
  damage aloft in a gale. **Playable:** `winter-gale`, a trial: keep the sea for a night in an easterly gale
  off Dursey with the Bull under her lee.
- **Phase 4: the news.** The dispatch, prizes as dispatch boats, the British response, the passage on the
  chart. **Playable:** `the-news`, from dawn on the 17th: carry it, and see what the British do with it.
- **Phase 5: Bantry and the whole.** South-west Ireland, the French at anchor, the transports, the boats to
  the shore. Then the whole mission to par in the career, its demo script, its words and the paid
  re-record.

If that is too much, the cuts in order:
1. Episode 5 (Bantry) becomes a reported ending: the mission ends when the news is delivered, and Ireland
   is a choice of where to carry it, played on the chart.
2. The fleet is only ever divisions on the chart, with ships stepped only for the guard frigates and a
   chaser.
3. The gale is a reported passage.

## Questions for the user

For the morning interview. Each has a recommendation.

1. **Go ahead in the five phases above?** Or cut first (the cuts are listed above)? Recommended: go ahead,
   phase 1 to start now, with the officers' skills it needs coming before phase 4 (above).
2. **Is the invasion's failure fixed?** Recommended: yes. The weather defeats it as it did. The player's news
   changes the letters, the small captures and his career, not the outcome. The alternative is that news
   early enough lets Bridport or Kingsmill catch the French in the bay, and the player watches a fleet
   action from the sloop. That is a large build and a large departure from history.
3. **The heart of it: where the news goes.** Recommended: the dilemma is the orders (Colpoys) against
   following the fleet, with Falmouth between. Or should the orders be looser, so that the player's choice
   is purely judgement?
4. **Post rank:** at par, or only for better? Recommended: at par, since the chapter ends here. A worse
   outcome leaves him a commander, waiting for a ship at the start of chapter 2.
5. **Taken by a French frigate:** play the capture branch here (Brest, exchange, court martial as scenes)?
   Or reload? Recommended: the capture branch, since the first command already has a letter from a prison
   in Brest.
6. **Pellew in person,** giving the sloop her orders and naming her in his report? Recommended: yes, as a
   historical figure in a small part. Should he be able to order her to take the news on the 15th, taking
   the choice from the player on that day?
7. **The night ruse** (lights and guns among the French): may it change how many French ships separate?
   Recommended: yes, within limits, since the record credits Pellew with adding to the confusion.
8. **The court of inquiry** (mission 2's failure by carelessness): does it fold back into this mission as a
   thankless winter watch, as proposed? Or does it lead elsewhere?
9. **A tender from the dockyard** (a hired lugger, as Pellew had the *Duke of York*): offered at Plymouth as
   a choice? Recommended: yes, as one of the refit choices. It gives the player a second ship to send news
   in, and one more thing to lose.
