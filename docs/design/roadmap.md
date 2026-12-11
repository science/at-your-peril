# Roadmap after Milestone 1

**Decided 2026-12-08 (the user): no working-up level is mandatory.** When this becomes a game,
every training level of working up (the buoy trials, the hoy, following the cutter, the gunnery
exercises and the sham fight) can be skipped: a player may go straight to the first commission
and come back to them, or never play them. Nothing later may depend on a trial being passed,
only on what the player chooses to learn there. Following the cutter stays a playable level,
though the master can sail most of it for the captain once he is told to keep station on her
(the user's UAT, 2026-12-08).

**Revised 2026-12-04:** sea trials become one training level, "working up"
(`working-up.md`): every task on one board, progress saved between sessions, grades, the Port
Admiral's letters and, at the end, the Admiralty's letter that sends her to the Channel Fleet.
The derelict becomes a hulk to grapple, and the target ship becomes the frigate's own cutter,
sent ahead to lead her with flag signals. That brings `world.ships[]` (step 2.1), boats and a
first signal system into milestone 1.5.

**Revised 2026-12-03:** at the user's direction, a sea-trials milestone (1.5) now comes before
milestone 2: buoys, derelicts and a target ship, tracked and colliding, with no enemy AI. It
takes over milestone 2's steps 2.1 (many ships), 2.3 (relative geometry) and 2.6 (gunnery, at
targets). Plan: `milestone-1.5-sea-trials.md`. The milestone 2 text below still lists those
steps, and will be trimmed when milestone 2 is planned in detail.

Status: proposed (2026-12-03). Not yet agreed with the user item by item; the two decisions under
"Decisions needed" block milestone 2. A shared copy with a drawn roadmap is a Claude Doc
("At Your Peril: Roadmap after Milestone 1"); this file is the repo's copy and the one to keep
current.

## Where the game stands

One ship sails convincingly, but there is nothing yet to decide against: no second ship, no
guns, no officers who think, and no orders from the Admiralty. The next work should add the
first opponent and the first real decision.

Built so far (engine-plan phases 0 to 3, plus a text REPL and the god view):

- **Sailing:** a 3-DOF Apollo-class frigate calibrated against period sea-trial figures; wind
  with gusts and veers; sea state; rig stress and carrying away spars.
- **Crew as code:** helmsman, sail handling by mast, tack, wear and heave-to manoeuvres, and a
  sailing master who beats to a mark.
- **Orders and time:** orders with stay the course or belay, the officer of the watch's reports,
  ×1 to ×100 rates, auto-pause, and "next" to the next event.
- **Tooling:** a seeded, deterministic world; 215 tests; the god view; command logs that replay
  exactly; a prediction ghost.

Gaps against the game concept, largest first:

| Concept pillar | State now |
|---|---|
| Tactical layer: a second ship, gunnery, damage, boarding | Not started |
| Fog of war: contacts seen in stages, possibly wrong | `perceive()` hides true position only; there is nothing else to perceive |
| Officers and crew as agents (Jev, LLM) | Coded behaviour only; no `DecisionProvider` yet |
| Game master: free-text orders, sitreps, adjudication | Not started |
| Orders and accountability: commissions, sealed orders, court-martial | Not started |
| Shipboard and strategic layers, career | Not started |
| First-person deck view | Brought forward (the user, 2026-12-09): a first build from the quarterdeck, with visibility and sighting, planned in `the-captains-view.md`; the rest of `first-person-view.md` stays after milestone 6 |

## How to order the work

Give the player something worth deciding before teaching the officers to decide. AI is added
only once there are situations for it to judge, and every AI decision gets a coded fallback
first.

1. **Every milestone ends playable.** Each one closes with a demo script played through the REPL
   as an acceptance test, as milestone 1 did with `test/cli/demo.test.ts`.
2. **World before minds.** The officers' judgement (Jev) and the game master (LLM) need
   contacts, danger and orders to reason about, so the second ship and gunnery come first.
3. **Coded first, AI second.** Each decision type ships as coded rules behind the
   `DecisionProvider` interface, then gains a Jev or LLM provider. The game stays playable
   offline and tests stay deterministic.
4. **Retire the biggest unknown cheaply and early.** Jev's latency, rate limits and position bias
   decide how far crew-as-agents can go. A short gated spike can run alongside milestone 2.
5. **Tactical, then shipboard, then strategic**, as set in `game-concept.md`.
6. **The god view grows with each feature.** Every new system lands with its layer and its UAT
   check, because truth against belief is what fog of war has to be tested against.
7. **Period figures are the calibration targets.** Gunnery ranges, rates of fire and damage get
   sea-trial-style tests against sourced figures, as the sailing model did.

## The sequence at a glance

| # | Milestone | Scope | Demo (acceptance test) |
|---|---|---|---|
| 1 | A ship that sails (built) | One calibrated frigate, coded crew, orders, time compression, REPL, god view | Make sail, reach, beat to a mark, heave to |
| 1.5 | **Sea trials, then working up (now)** | Buoy courses against par (built); working up: every trial on one board, saved progress, grades, the Port Admiral's and the Admiralty's letters (built); the hoy to board and the ship's cutter sent ahead with signals (built); next gunnery at a target raft | A day of working up: exercises sailed in any order, the Port Admiral's letter; on a later day the rest, and the Admiralty's letter |
| 2 | Two ships and the gun | Many ships, perception and contacts, orders against a target, gunnery, damage | Sight, identify, take the gauge, fight; the enemy strikes |
| 3 | Officers who decide | Decision providers (coded, Jev), officer stats, the officer of the watch | A green officer of the watch opens the action worse |
| 4 | The game master | Free-text orders, sitreps, adjudication of boarding and surrender, journal | The engagement played by talking; still plays with no API key |
| 5 | A commission | Admiralty and sealed orders, a sea area, encounters, prizes, shipboard basics | One cruise, judged in an Admiralty letter |
| 6 | The ship's company and the career | Named crew and groups, morale, career between commissions, promotions | Two commissions; the first decides the second |

Two side threads must finish before the milestone they feed:

- **Jev spike**, alongside milestone 2, before milestone 3: latency, rate limits, position bias;
  go or no-go for crew-as-agents.
- **Passage mode and saves**, alongside milestone 4, before milestone 5: coarse steps when no
  contact is in sight, and versioned save files.

## Milestone 2: two ships and the gun

**Revised 2026-12-09 (the user): milestone 2's target is the career's first level,**
[`the-first-command.md`](the-first-command.md): a newly made commander in a sloop, 1790s, closing
a scattered French convoy under false colours in open water, its intro and letters, and the
shipyard for new vessel classes. It replaces the demo below (a French frigate sighted and fought).
The work breakdown below is kept for the steps it still names (perception, real damage, the coded
enemy); the plan is the authority where they differ.

The engine plan's first playable target, engine-plan phase 4, with no AI: a frigate sights a
stranger, identifies her, manoeuvres for the gauge and fights a gunnery action that ends when
one side strikes, escapes or loses the light.

**Demo script.** A sail is reported at about 8 miles. She is identified in stages as a French
frigate. The captain orders "keep the weather gauge" and "close to half a cable on her lee
quarter". Broadsides are exchanged. A "foremast wounded" interrupt asks the captain to stay the
course or belay. With a fixed seed, the enemy strikes.

Work breakdown, in build order:

1. **Many ships in one world.** Move `world.ship`, `crew` and `tel` into `world.ships[]`, each
   ship with its own crew and orders. The frame already carries `ships[]`. Gate: the milestone 1
   suite passes unchanged against a one-ship list.
2. **A second class and a second nation.** A French 18-pounder frigate, calibrated like the
   Apollo but with its own sail plan, scantlings and gun deck. Flags and nationality go on the
   ship. Gate: sea-trial tests for the new class.
3. **Relative geometry.** Shared helpers for relative bearing in points, range in cables and
   yards, aspect, closing rate and who holds the weather gauge. These feed the descriptors that
   perception and, later, Jev need. Gate: unit tests.
4. **Perception and contacts.** Detection by range, visibility, height of eye and lookout skill.
   Identification in stages: a sail, ship-rigged, a frigate, colours (which can be false), her
   condition. "Sail ho!" and similar reports become events that interrupt. `perceive()` gains a
   contacts list. Gate: seeded tests for sighting ranges; the captain's view differs from the
   truth. Its first slice is built ahead of the milestone (2026-12-07), for the hoy and the
   cutter: a standing watch that keeps a course and speed for every vessel in sight
   (`the-watch-on-vessels.md`). The lookouts are to be a team of the ship's company with skills
   of their own (`ships-company.md`, section 2); this step is where their seeing first and seeing
   an alteration get their numbers.
5. **Orders against a target.** Close to a range on a chosen quarter, keep or take the weather
   gauge, run down to her, shadow, make off, beat to quarters. Standing orders: fire as she
   bears; aim at hull or rig. The sailing master's executors steer relative to a moving target.
   Gate: "close to half a cable on her lee quarter" completes in simulation.
6. **Gunnery.** Broadside arcs, reload times set by crew training and casualties, shot types
   (round, double, chain, grape), hit chance by range, sea state, heel and roll timing. Gate:
   rates of fire and effective ranges against sourced period figures. **Loadouts and charges**
   (postponed from `raking-fire.md`, the user, 2026-12-08; the sources are Douglas's, quoted
   there): round and grape, at no more than 150 yards; double shot as the period used it, at close
   quarters in direct broadside fire only, with less penetration, and the first broadsides
   double-shotted; triple shot with small charges; reduced charges (a quarter of the shot's weight
   for heavier guns, never for raking: less recoil, and a slower ball thought to throw more
   splinters); a gun burst by overloading with shot; and the first lieutenant proposing a loadout,
   as options for the captain. Overcharging with powder is left out: Douglas found no gain past a
   third of the shot's weight, only recoil, and the period's overloading was of shot.
7. **Damage.** Hull hits, casualties, dismounted guns, steering gear, and rig damage that feeds
   the existing spar-section model, so a wounded mast can carry away under sail. Gate: damage
   distributions under fixed seeds; a mast lost to shot raises the same events as one lost to
   wind. Much of this is built for the sham fight (gunnery D8, `raking-fire.md`). Still to come
   here (the user, 2026-12-08): **repairs to sails in action**, the sailmaker's crew patching
   holes, a split sail sent down and a spare bent in its place, and the yards slung and the
   rigging stoppered before action (see "Sails and canvas" below); **emergency stays**, a
   preventer stay or a hawser set up in place of a stay shot away, and the officers taking sail
   off a mast whose stays are cut; and **the wreck of a fallen mast**: the mast and its sails
   dragging alongside or ahead (drag, a turning moment, the ship slowed, the guns on that side
   masked, her way and the work on deck fouled, the danger of the wreck holing her), until the
   hands cut it away with axes at the shrouds, which takes time and men. Today a lost section
   simply vanishes. *Built 2026-12-10 (`the-wreck.md`): the wreck over the side and cut away, the
   guns it masks, a preventer set up in place of a stay, and the master asking to ease an unstayed
   mast. Repairs to sails in action are the balance session's (`balance-and-spares.md`).*
8. **The enemy captain, coded.** A simple intent machine (engage, shadow, flee, strike) driving
   the same order system the player uses. Striking depends on damage, casualties and odds. Her
   ship has hands and a commander, and no officers who notice (decisions.md, 2026-12-07;
   `people-aboard.md`). Gate: the demo script plays end to end.
9. **God view for combat.** Other ships, contacts as each side believes them, arcs of fire,
   range rings, shot in flight and fall of shot. The frame already reserves `projectiles` and
   `effects`. Gate: browser smoke test with two ships.

Clearing for action puts the boats in tow astern or casts them adrift (period practice: boats
on the booms were a splinter hazard). This reuses the boat lifecycle built in working up.

Boarding is left out (recommended; to be confirmed). In milestone 4 it becomes a game-master
adjudication with a coded table as the fallback.

**Gunnery in working up takes most of this milestone's fighting** (`gunnery.md`, proposed
2026-12-06). The sham fight with a lesser British frigate builds steps 2 (a second frigate
class), 6 (gunnery), 7 (damage, as umpires' rulings), 8 (a coded opposing captain) and 9 (the god
view for combat), against a friend. If it is approved and built, milestone 2 keeps step 4
(perception and contacts), a French frigate under false colours, real shot and casualties, and an
enemy captain who flees or strikes by the odds: mostly "the stranger".

## Milestones 3 to 6

### Milestone 3: officers who decide

Engine-plan phases 5a and 6. The milestone 2 action is replayed with officers whose judgement
and quality change how it goes.

- **`DecisionProvider` interface** with coded, stub, recorded and Jev providers, and seeded
  sampling of the answers. Coded stays the default; live Jev runs are gated behind `LIVE_JEV=1`.
- **First decision specs:** the officer of the watch calling the captain (interrupts that happen
  in the story, above a coded floor); the master's timing of a tack under fire; a gun crew's fire
  discipline; a lookout's report; the choice of progress-report template.
- **Officer profiles and stats:** seamanship, nerve and experience for the master, first
  lieutenant, gunner and lookouts, used as modifiers by coded providers and as context for Jev.
  Captain stats from `game-concept.md` start here.
- **Demo:** the same seed with a seasoned and with a green officer of the watch; the green one
  calls the captain later and the action opens worse.

### Milestone 4: the game master

Engine-plan phase 7, built with the Anthropic TypeScript SDK and the tool surface drafted in
`engine-plan.md`.

- **Free-text orders:** Jev parses first, the LLM handles the rest, and the officer asks in
  character when an order is ambiguous ("Which quarter, sir?").
- **Sitreps at each stop**, written from the captain's perceived state only.
- **Adjudication** of what the simulators do not model: boarding, surrender and terms, parley.
  The coded table from milestone 2 stays as the fallback.
- **The decision journal** (JSONL) from the first call, so later promotions have evidence.
- **Demo:** the engagement played entirely by talking; with no API key it still plays on
  structured commands.

### Milestone 5: a commission

The first strategic slice: orders, a cruise and the accounting afterwards.

- **Admiralty orders**, written and sealed, with conditions to open them at a latitude or a date.
- **A sea area:** charts, dead reckoning against true position, landfall, passages of days
  compressed with events. The master's reckoning of her position and charted positions kept
  apart from true ones are requirements CR1 and CR5 of `captains-chart.md`.
- **Encounters at sea** generated from the station and the season: merchantmen, privateers,
  warships, neutrals and false colours.
- **Prizes:** taking possession, prize crews, condemnation, prize money.
- **Shipboard basics:** provisions and water, sickness, morale and discipline.
- **Judgement against orders:** the letter of proceedings, a court of inquiry or a
  court-martial, and the Admiralty's reply.
- **Demo:** one cruise from a home port with sealed orders, ending in an Admiralty letter that
  judges it.

### Milestone 6: the ship's company and the career

Engine-plan phases 8 and 9 plus the career layer.

- **The full company:** about 20 to 40 named agents plus groups (gun crews, watches, marines); a
  crew generated by the LLM at the start of a commission; morale under fire.
- **Career between commissions:** seniority, interest, prize money and debt, promotion, and new
  ships of other classes.
- **Promotions LLM → Jev → code**, driven by the journal, with agreement tests between providers.
- **Demo:** two commissions back to back, the first one's outcome deciding the second's ship and
  orders.

### After milestone 6: the ship's company in full

Planned in `ships-company.md` (design discussion with the user, 2026-12-05), steps K0 to K8. The
crew RPG in full: groups from the watch, quarter and station bill, each with skills that some
model reads; one rapport and one confidence for every person and group, computed from a ledger of
the captain's treatment; growth by drill, experience and teaching; skill and rapport well above
par, so losses sting (an admiral takes the first lieutenant) and can be recovered; **named
hands**, sailors who distinguish themselves, bring their group a trait, are placed by the captain,
are a little harder to kill, and are deeply missed; and scenes: the cutting out planned in a
council of war and resolved in beats, and scenes ashore and aboard with named NPCs. The player
sees none of it as numbers, only through what his people tell him. Its requirements KR1 to KR7
apply earlier: skills per group and a record of who did the work to working up and milestone 3,
casualties drawn by rating to milestone 2's damage model, the treatment ledger to milestone 3,
the scene contract to milestone 4, and groups that lose men to prize crews to milestone 5. Skills
held at a fixed standard until then, each with its hook in the code named in `ships-company.md`:
the lookouts and the watch on vessels; the time to clear for action (6, 8 or 12 minutes for a
skilled, average or raw company; skilled for now); and the officers of the quarters drawing the
damp sea charges and loading fresh at quarters, where an unskilled officer would fire them and
risk misfires (skilled for now, so no misfire model yet; `every-order-understood.md`).

### The captain's view: a first build now, the rest after milestone 6

**Revised 2026-12-09 (the user): a first build of the captain's view is brought forward,** to be
built beside the first command and gunnery. Its plan is
[`the-captains-view.md`](the-captains-view.md), steps CV0 to CV12: one rule of sight, fog, what the
ship knows of each vessel, sighting in stages, the captain's frame (what he knows and sees, with no
truth in it), and a 3D view from the quarterdeck with the glass, ghosts for what is lost to sight,
a few period instruments and the command line in the page. The reason is the user's UAT: levels
judged in the god view, with the truth on the screen, must be judged again for a player who sees
less, and the first command (fog, a sail made out by stages, false colours) cannot be judged
there at all. Fog and sighting in stages move to it from the first command's plan. Of the
requirements below it builds R3, R5, R6 and R7, and R1 as far as the deck and the masthead.

The rest stays after milestone 6, as planned: the stations off the quarterdeck and their costs,
the captain's eye, rapport, wrong reports, pointing, sound, and the chart.
The whole view's design is `first-person-view.md` (design interview, 2026-12-05): the captain moves between
stations about the deck and aloft, sees through smoke and weather only what the simulation says
he can, and reads a period-first HUD of what he has been told, with ghosts for what is out of
sight. Take the rest up in earnest after milestone 6. Its requirements R1 to
R10 apply earlier: to milestone 2's detection (step 2.4) and smoke (step 2.9), to working up's
lookout and signal midshipman (G2, G3), and to milestone 3's attributes.

**Built 2026-12-10: a first build of the chart,** [`the-chart-table.md`](the-chart-table.md),
steps CT0 to CT9: the captain's station (on deck or below), the master's reckoning of her own
position, the chart as paper brought up to date by the brief, the glass and reports sent below,
and the captain's orders and how they stand beside it. Go-ahead and built the same day; it waits
on the user's UAT.

The rest of the captain's chart is built with the rest of it, after milestone 6: `captains-chart.md`
(2026-12-05), steps CH1 to CH8. The
chart is paper, not a live map. It shows only what has been plotted, each mark with its age, and
it is refreshed after a dwell on deck, by the master's reckoning each glass, and by reports sent
below. Skill decides what is spotted; the officers' rapport with the captain decides how fast and
how fully it reaches him. Its requirements CR1 to CR6 apply earlier: the ship's pooled knowledge
to step 2.4, the captain's station and rapport per officer to milestone 3, and the master's
reckoning of her position and charted positions kept apart from true ones to milestone 5.

## Long-term direction: a crew RPG (the user's direction, 2026-12-03)

The game is in part a role-playing game, with a twist. The player does not level up his own
character. The captain develops his officers and crew, and how he treats them decides how they
grow.

- **Now: a competent baseline.** Every officer is perfectly competent, unafraid of the captain
  and respectful, so his performance is 100%. This is the reference that later attributes are
  measured against, and it stays testable on its own.
- **Attributes that affect specific parts of the job.** For the master: noticing, the timing of
  his advice, the quality of his judgement of sail, his candour. For the officer of the watch:
  when he calls the captain. For the gunner, the boatswain and the lieutenants, their own
  departments. The existing hooks are `CrewSkill` (seamanship, master, training, which already
  modify sail handling and trim) and the agent profiles in `officer-agents.md`.
- **Status that changes over time,** through treatment and experience:
  - Treatment: how the captain answers advice, praise and blame, punishment, fairness, leave,
    prize money, and recommendations for promotion.
  - Experience: actions fought, gales weathered, time at sea together.
  - Effects either way: skill, confidence and loyalty grow, or the officer turns sullen and
    silent. Men may run.
- **Across commissions:** good officers and men follow their captain to his next ship, as
  "followers" did in the period. Protégés are promoted, midshipman to lieutenant. A captain's
  following is a career asset.
- **Where it lands:**
  - Milestone 3: attributes as modifiers, and whether an officer notices and speaks up. The first
    concrete case is the master's inquiries in `officers-who-notice.md`; the first lieutenant's
    forecasts and objectives follow in `first-lieutenant.md`.
  - Milestone 5: treatment and discipline during a cruise.
  - Milestone 6: progression across commissions, and followers.
- **Guard rails (revised 2026-12-05):** every attribute moves performance through a modifier or
  a seeded roll, never through a separate code path. The baseline is par, a properly worked-up
  ship; attributes may go well below or well above it (`ships-company.md`). Tests pin par, and
  each attribute's effect is tested on both sides of it.
- **The full design:** `ships-company.md`, built after milestone 6.

## Later realism (far down the road)

Things the game assumes away for now, to be modelled once the rest is in place:
- **Prizes recaptured** (the user, 2026-12-11): a prize sent in under a prize crew of five may be retaken
  on her way, by her own people rising or by an enemy cruiser, as the period's records show often happened
  (`docs/references/prize-signals.md`, section 2). Today a prize sent to port always arrives
  (`signalling-prizes.md`).

## Cross-cutting work

| Thread | What to do | Needed by |
|---|---|---|
| Replays with AI in the loop | AI answers arrive asynchronously and vary between runs. Command logs must also store each provider answer, so a recorded provider can replay a game exactly. The simulation never waits on a provider; decisions resolve at decision points. | Milestone 3 |
| Passage speed | One ship runs at about 18,000 steps a second (measured 2026-12-03, cloud container), about 3 game hours per wall second; a six-week cruise would take over 5 minutes per ship. Add a coarse passage mode used when no contact is within sighting range. | Milestone 5 |
| Saves | Progress saves (tasks done, grades, letters) come first, in working up (`working-up.md`), with a migration test for each format change. Whole-world saves follow: the world is plain data (`cloneWorld` already deep-copies it). | Progress: milestone 1.5; worlds: milestone 5 |
| Signals in poor visibility | Working up builds signals in clear weather: hoists, a masthead lookout, a signal midshipman, legibility by range, flag size and the angle of the flag. Later: fog, rain, haze, gunsmoke and darkness (night signals by lantern and gun); flags edge-on or blanketed by sails; ambiguous or misread hoists and the "repeat" signal; the signal midshipman's skill as a crew-RPG attribute. Needs a weather and visibility model. | Milestone 2 (perception) and after |
| Gunsmoke and the fall of shot | The gun crews correct their laying from where their shot falls (`fall-of-shot.md`), with perfect visibility for now. When smoke and weather are modelled, `fallSeen` decides whether a fall can be seen: hidden by the ship's own smoke drifting to leeward, the enemy's smoke, fog, rain or darkness, or behind the target's hull and sails. An unseen fall teaches nothing, and the crew's estimate stays as it was. The user's decision, 2026-12-06. | Milestone 2 (smoke and perception) |
| Calibration and sources | Extend `docs/references/` with sourced figures for gunnery (ranges, rates of fire, penetration), the French frigate class and the form of Admiralty orders, each with a trials-style test. | Milestones 2 and 5 |
| Sails and canvas | From `working-the-sails.md` (postponed by the user, 2026-12-05). Bending a new sail in place of a split one, from the sail room's spares, by period practice: research the rules (for example running before the wind, near the wind's speed, so the apparent wind is least while the sail goes up). Then: the sail's condition (old canvas splits sooner), a watch working sail alone with the other watch below, the topsail yard lowered on the cap as its own state, studding sails set and taken in by stages, and squalls as a weather event. Shot already holes sails and shoots them away (gunnery D8), and chain and bar shot are in the game; once the enemy fires chain at our rigging (`raking-fire.md`, R4), what is missing is repairs in action: the sailmaker's crew patching holes, a split sail sent down and a spare bent in its place, and the yards slung and the rigging stoppered before action (the user, 2026-12-08). | Repairs in action: milestone 2, step 7 (damage). The rest: the ship's stores (milestone 5) |
| UAT tooling | Each feature lands with its god-view layer. Keep a scenario library of seeded fixtures. A bug report is a command log, which replays exactly. | Every milestone |

Options for later (not scheduled):

- **Room for the player's own ideas, so that par can be beaten (the user, 2026-12-07).** Par is
  the master's time, sailed in the simple, sure way. Each trial should leave a tactical idea for
  the player to find that beats it. The first is the hoy (`the-con.md`, P1): the master chases
  her from astern, and a captain who steers for where she will be closes the triangle. As built
  (2026-12-07) that brings him up with her a minute or two sooner, and it does not yet decide
  the trial: the master's close work alongside varies by more than that. The hoy's trial needs a
  longer chase, or steadier close work, before the idea beats par every time (`the-con.md`, "As
  built"). The other trials are to be looked at one by one for the like: a better lay line, a
  tide used, a mark rounded tighter, sail carried longer. This is work on making the game
  rewarding to play, and it comes well after the milestones above.

- **Towing (the user, 2026-12-08): [`towing.md`](towing.md); ships towing ships built
  2026-12-11.** What is left is the cutter in tow by the same rope, towing by signal, and the
  officers offering a tow. Taking the
  cutter, or any vessel, in tow. Boats were towed astern all the time, and ships towed ships
  after every action: a prize, a consort dismasted, a hulk. One model for both, with the
  difficulty coming from the sizes, the weather and what the vessel towed can still do for
  herself (a ship that can steer or set sail is far easier than a hulk). The officers offer it
  where it is an answer: recalled with way on the ship, the master asks "Shall I heave to, sir,
  or will you have the first lieutenant put a tow on her?", and the first lieutenant may offer a
  tow in place of hoisting the boat in. Recommended order: the cutter in tow first, which needs
  little new physics; ships towing ships with or after milestone 2, when there is a second ship
  to disable or take. It needs new orders, and so a paid re-record. What exists today, with no
  tow, is in `recovering-the-boat.md`.

- **The normal way and the smart way (the user, 2026-12-08):
  [`the-smart-way.md`](the-smart-way.md).** Par is the master's run by the normal way; a trial's
  smart way is a second run of his that a test proves is a minute inside par, so the level is
  known to be beatable. Built for out and back, the same in a tide, the triangle and bring to
  (one idea, carrying all the sail she will bear). Owed: the hoy (the intercept, which waits on
  the master's close work), windward and leeward, the narrows, following the cutter, the great
  guns and the sham fight. Every new level names its smart way or the idea it is owed.

- **Laying the sails aback (the user, 2026-12-08): [`laying-aback.md`](laying-aback.md), L1 to
  L5 and L7 built; L6 tried and not landed.** Backing sails was the square-rigged ship's brake, and it
  stops her in under half the time of spilling them. Seven steps:
  - L1, the sources written up; L2, a mast weaker against a load from ahead, with the master
    taking in the topgallants before he backs, the captain able to overrule him, and the master
    backing at once in an emergency; L3, heaving to made to brake hard; L4, the order "lay all
    aback" (back and spill until she is stopped, then every sail left spilled) and more than one
    mast backed at a word.
  - L5, the paid re-record for the new words, run with the con's and gunnery's D12 as one run
    (done 2026-12-08).
  - L6, the master braking of himself when about to overrun a ship he ranges alongside: tried
    and not landed (it widened the spread of his close work). L7, her speed astern measured and
    mended: under half her speed close-hauled, three knots at most.
  - **When:** L1 to L4 need no paid run and belong to milestone 1.5, since L3 shortens the wait
    for a boat. L2 shares the mast sections with raking fire (`raking-fire.md`, R3) and follows
    it. The opposing captain's use of backing is milestone 2's.

- **Anchors, anchoring and sea anchors (the user, 2026-12-08).** Not planned yet; what follows
  is from memory and wants a research note in `docs/references/` before any plan, with the
  times, the hands and the risks of each evolution from the period's seamanship books.
  - **The ground tackle.** The bower anchors (the two working anchors at the bows), the sheet
    anchor (the spare, kept for the worst), the stream anchor and the kedge (small ones, carried
    out by boat), and the hemp cables they ride to.
  - **The procedures, each with its time and its hands:** coming to an anchor (shortening sail,
    rounding to, letting go, veering cable); mooring with two anchors; weighing at the capstan,
    which is long work for most of the watch; slipping or cutting the cable to get away in a
    hurry, with a buoy on it to recover later; kedging and warping (hauling the ship along to an
    anchor a boat has carried out, in a calm or a harbour); a spring on the cable, to turn her
    broadside while she lies at anchor.
  - **The risks:** dragging; the cable parting; a foul anchor or a foul hawse (the two cables
    crossed); a lee shore; and getting under way from a crowded or windward-facing berth.
  - **Sea anchors.** A drag veered from the bows to hold a ship's head to the sea when she can
    carry no sail. How often the period's ships used one, and what they made it of, is to be
    found out: lying to under storm canvas was the usual practice. Heaving to is not this: it
    stops the ship with her own sails (the main topsail aback), is built, and is how a boat is
    recovered (`recovering-the-boat.md`).
  - **What it needs first:** the sea has no depth and no bottom. Anchoring needs soundings, the
    lead, holding ground and a shore; the boats are needed for kedging and for laying out an
    anchor; and heavy weather for the sea anchor. It sits with the sea area and the landfall of
    a commission (milestone 5), and shares its boat work with towing (`towing.md`).

- **Bow and stern chasers, laid on the pitch (the user, 2026-12-08).** Built 2026-12-11
  (`chasers.md`): the guns, shifting, the arcs and laying on the pitch, for our ship and any other;
  the coded captain's use of them is still to come. The original note follows. Every gun
  today is a broadside gun, training about 25° either side of the beam, so no ship can fire
  ahead or astern. In the period a frigate in a chase shifted guns to ports at the bow (bridle
  ports) and the stern (the stern windows of the cabins), and fired them along her length.
  - **The guns:** which guns each class could shift, where to, how long it takes and how many
    hands, wants a research note in `docs/references/` first; an arc about the bow or the stern in
    place of the beam; the quarter bill for their crews.
  - **Laying on the pitch:** a chase gun points along the ship, so it rises and falls with her
    pitch, not her roll. The guns are now laid on the roll (`firing.ts`, `windowIn`, the moment
    in the roll chosen); chasers need the pitch modelled in the sea state (`gunnery.md`, "Out of
    scope": pitching) and the moment chosen in it, with its own error.
  - **The rulings need nothing new:** shot already enters at the bow or stern and rakes
    (`raking-fire.md`).
  - **The coded captain:** using them in a chase, the chased ship firing astern as she hauls off
    and the chaser firing ahead to cut up her rigging (the stern chase and the haul-off found in
    `captain-by-the-labels.md`, As built, are where they would tell).
  - **Not in the sham fight:** the Port Admiral's orders forbid chase guns, the service wanting
    to see the ships fight with their broadsides (in the guide and the help today). They belong to
    chases at sea: milestone 2 or after.

- **An "ultra realism" setting (the user, 2026-12-04).** Period helm orders were given in the
  tiller's sense, even on ships steered by a wheel, until the 1930s: "starboard the helm" put the
  tiller to starboard, the rudder to port, and turned her head to port. That would confuse a
  modern player, so the game's controls stay in the modern sense ("alter course two points to
  port" turns her to port), and its officers avoid sided helm orders. A setting could switch the
  player's typed helm orders ("hard a-starboard", "port the helm", "up helm") to the period sense.
  The order parser has no helm orders yet. See `docs/references/period-language.md`, note 3.

The architecture test gains ranks for new folders as they appear (for example perception beside
`sailing`, gunnery and damage beside `crew`). Presentation and the god view never draw from the
RNG.

## Tickets: found and not yet mended

Bugs found in play, written up so a session can take one up without the conversation that found
it. Each says what happens, how to see it, where the cause lies, and what "mended" means. When one
is mended, move its summary to the handoff log and delete it here.

(T1 to T3 are mended; T3 was built 2026-12-11, `make-for-and-intercept.md`.)

**T4 to T15 come from the repo monitor** and were approved by the user to be written on
2026-12-11. They are written for the coding sessions that will take them up. Each gives its source,
the evidence and the reasoning behind it (commits, files, functions), acceptance criteria, and the
other tickets it depends on. The full evidence is in the report,
`docs/review/monitor/2026-12-11.md`. T4 to T7 are bugs found by reading the code, not in play: start
each with a failing test that shows the bug. T8 is the planning documents. T9 to T15 are refactors
that must not change the game: run `./scripts/test.sh golden save` before and `golden check` after,
and say in the landing which hashes moved and why. When you take one, mark it taken here, as T1
was.

### T4. Orders given to another ship act on ours

**Source:** the repo monitor (Claude, through Claude Duet), review of 2026-12-11 over
fece7dd..fb066c6; report section 3.1.1 (and 3.3.3).

**What is wrong.** Several order handlers and world-step paths act on the player's ship even when
another ship is meant.

**Evidence.**
- `issueOrder(world, spec, v)` in `src/orders/orders.ts:93-94` calls `beatToQuarters(world)` and
  `beatRetreat(world)` without `v`. Both are declared `(world, v: Vessel = ours(world))` in
  `src/orders/quarters.ts:96,117`. So a quarters order compiled for another ship beats our drum.
  The handler dates from ab1734e (Quarters Q2, 2026-12-06), before quarters belonged to each ship;
  people-aboard M2 (30f9e97) gave quarters a ship argument but left this call alone.
- `stepWorld` in `src/orders/world.ts` calls `followChase(world, me)` for our ship only (line 399);
  the loop over the other ships never calls it. So a chase order (139dc41, T3) given to another ship
  never updates its leg.
- `shiver` and `back` in `src/orders/deck.ts:42,62` take no ship and use `ours(world)`;
  `possess(world, target, boat)` takes none either.
- Hull-against-hull contact and separation in `world.ts` are worked for our hull against the rest
  only, so two other ships can pass through each other.
- Reasoning: there are 41 parameters of the form `v: Vessel = ours(world)` (most in firing.ts,
  quarters.ts and guns.ts) and 367 calls to `ours(world)` in `src/`. The pattern began in 61cc58e
  (C1: many ships in one world) as a bridge. Since other ships gained commanders (add0d50,
  people-aboard M3), a forgotten argument quietly acts on the player's ship. This is the
  unfinished M4 of `docs/design/people-aboard.md`.

**Acceptance criteria.**
- Tests first: a quarters order, a chase order and a deck order given to a non-player ship change
  nothing aboard ours, and change the right things aboard her.
- No `= ours(world)` defaults remain in `src/orders`: each function takes its ship explicitly, and
  the callers pass it.
- `stepWorld` steps every ship's chase, station and quarters the same way; contact is checked for
  every pair of hulls.
- The golden hashes move only where a scenario had another ship give one of these orders; say which.

**Depends on:** nothing. T9 builds on it. T7 is related (the boats' mother ship).

### T5. "Get her under way" can throw for a lug-rigged ship

**Source:** the repo monitor (Claude, through Claude Duet), review of 2026-12-11; report section
3.1.2.

**What is wrong.** The under-way order assumes a square rig.

**Evidence.**
- `issueOrder`'s under-way case (`src/orders/orders.ts:311-312`, from ee540d2, under-way U2)
  checks for a set sail whose id ends in `-topsail` or `-course`. If there is none, it calls
  `makeSail(crew, ship, v.cls, "topsails", ...)`.
- The lugger and chasse-marée (e5df090, first command step 5) have presets named "bare poles",
  "fore lug and mizzen", "reefed lugs", "plain sail" and so on, but no `topsails`.
  `resolvePreset` in `src/ship/ship.ts:41` throws `unknown sail plan`.
- So a lugger under her lugs alone (her lug topsails furled) throws when ordered under way. The code
  path is verified; whether any commander reaches it in play today was not checked.
- Reasoning: the same square-rig assumption is spread through the code. `"spanker"` and the id-suffix
  tests are hard-coded in `src/orders/officers.ts` (around 884 and 903), and
  `src/crew/manoeuvres.ts` branches on the `boat` flag 46 times, so lug-rigged decked classes take
  the square-rig tacking and wearing phases. The rig's abilities belong on `ShipClass`.

**Acceptance criteria.**
- Test first: every class in `SHIP_CLASSES`, from bare poles and from its lowest working plan, is
  ordered under way without throwing and is under command within a set time.
- The sails that drive her, the plan to get her under way and how she heaves to come from fields on
  `ShipClass`, not from sail-id suffixes or preset names written into `orders.ts` and
  `officers.ts`.
- The square-rig classes behave as before (golden hashes unchanged for them).

**Depends on:** nothing.

### T6. The officers' words and the trial view leak the truth

**Source:** the repo monitor (Claude, through Claude Duet), review of 2026-12-11; report section
3.1.3.

**What is wrong.** Some words to the captain use true names and true positions that the captain's
view should not have.

**Evidence.**
- `objectName` in `src/present/text.ts:534-536` (from 4257cd1, working up W2) falls back to
  `world.ships.find(...).ship.name`, the true name. It names ships in `CloseQuarters`, `Struck` and
  penalties. `ContactStarted`, `BoatFouled` and `Fouled` also use true names. By contrast,
  `vesselName` in the same file goes through `trackedVessel`. So a sail not yet made out can be
  named.
- `perceive()` in `src/present/view.ts` gives the beat mark's distance from the true position
  (around line 147, `Math.hypot(task.mark.x - ship.x, ...)`), and `trialView` gives the next mark's
  range the same way (around line 337), not from `reckonedOf`.
- Reasoning: CLAUDE.md says presentation reads the world only through `perceive()`, but `text.ts`
  has 21 functions taking `World`. Only `test/present/captain-frame.test.ts` proves a frame holds no
  truth ("is unchanged by anything the ship neither sees nor has seen"). Since the captain's view
  (CV0 to CV12) and fog for every ship (55b1490), the words to the captain are the other place
  where truth can reach the player.
- `tools/viz/src/geometry.ts:89` imports runtime code from `src/ship/outline.ts`, against the
  tools' rule (Frame types and pure core helpers only). `test/architecture.test.ts` does not look
  at `tools/`.

**Acceptance criteria.**
- Tests first: in thick weather, a strange sail at close quarters, struck or fouled is described
  without her true name until she is known by name.
- A test in the manner of `captain-frame.test.ts`: moving or renaming a ship that ours has neither
  seen nor been told of changes no event words and no `perceive()` field.
- Ranges to marks in `perceive()` and `trialView` come from the reckoned position (exact on a
  clear day, so the trials do not change in clear weather).
- `test/architecture.test.ts` covers `tools/**`: only `import type` from `src`, apart from
  `src/core`. `geometry.ts` takes the outline from the frame or from core.

**Depends on:** nothing. Related: T10 (typed events make it easier to find every event that names
a ship).

### T7. Two towing models

**Source:** the repo monitor (Claude, through Claude Duet), review of 2026-12-11; report section
3.1.4.

**What is wrong.** A boat in tow and a ship in tow follow different physics, kept in different
state.

**Evidence.**
- 5596ec4 and 88bab24 (first-command worktree, 2026-12-10) added the "in-tow" duty: with her last
  prize crew gone, the empty cutter is held a painter's length astern of the prize, on its heading
  and speed (`takeInTow` and `holdInTow` in `src/orders/boat-officer.ts:436-475`, state
  `o.towedBy`). Their comment says "until towing is built (towing.md)".
- 5699ee9 (fog-sight worktree, 2026-12-11) built towing: a damped-spring hawser in
  `src/orders/tow.ts`, state `world.tows`, stepped by `stepTows`.
- Reasoning: the stand-in was written in one worktree to wait for the other, and nobody moved it
  over once the second landed. The comment in `boat-officer.ts` (around lines 58 and 441) is now
  false.

**Acceptance criteria.**
- The boat taken in tow by a prize uses a `tow.ts` hawser (its length the painter's, from
  `TOW_PAINTER`).
- `holdInTow`, `o.towedBy` and the stand-in comment are gone; status still says where the cutter
  is and that she cannot be recalled.
- `test/cli/first-command-demo.test.ts` and `first-command-real.test.ts` still play to par.

**Depends on:** nothing. Related: T4 (boats belonging to a mother ship).

### T8. The planning documents describe the game of 2026-12-03

**Source:** the repo monitor (Claude, through Claude Duet), review of 2026-12-11; report sections
4 and 5.

**What is wrong.** The documents sessions read first disagree with the code and with each other.

**Evidence.**
- `roadmap.md`: line 24 says "Status: proposed (2026-12-03)". "Where the game stands" says "215
  tests" and "Tactical layer … Not started". Milestone 2's nine steps are all built or replaced
  (report section 1 has a table, step by step). "Decisions needed" lists choices already made (the
  first command's classes and nation, boarding, Jev access). "Immediate next actions" names
  `milestone-2-two-ships-and-the-gun.md`, which was never written. Milestone 2 was retargeted in
  80082f2 (2026-12-09), but these sections were not updated.
- CLAUDE.md repeats several of these: the overview's "Next is working up", "Start here" calling
  `working-up.md` the current work, "After that: milestone 2 … settle the enemy's class",
  "Credentials: none are needed", gunnery as "being built", people-aboard M3 "comes with D9" (built
  in add0d50), and the opposing captain "waiting on the labels" (labelled: 328 of 364 agree). It
  names `docs/review/captain-labels.txt` (not in the tree), `coord land` (not in the repo) and a
  `DecisionProvider` interface (never in `src/`; the seams are `CaptainMind` in
  `src/command/captain-mind.ts` and `Providers`). It is 541 lines and was edited in 206 of 470
  commits.
- `docs/design/README.md` (last edited in 3cd1fbb) indexes 18 of 57 plans, with at least eight
  wrong statuses. Nine plans' own status lines disagree with their "As built" sections (listed in
  report section 4).
- CLAUDE.md lists six bugs as "found and not yet mended", but none is a ticket.
- Reasoning: sessions plan from CLAUDE.md and the roadmap. When those describe 2026-12-03, a
  session can redo or contradict built work.

**Acceptance criteria.**
- Milestone 2 in `roadmap.md` is the first command and its phases, with the old steps 2.1 to 2.9
  marked built or replaced. This is the user's decision: propose the text and land it only with
  their go-ahead.
- "Where the game stands", "Decisions needed", "Risks" and "Immediate next actions" are true at the
  commit that changes them.
- CLAUDE.md "State and next" has one line per area, pointing at its `handoff.md` entry, and no
  stale statement from the list above. CLAUDE.md names no file or interface that does not exist.
- `docs/design/README.md` lists every plan in `docs/design/` with a status that matches the plan's
  own status line, and each plan's status line matches its body.
- The six "found and not yet mended" bugs are written up as tickets in this section, in the T1
  format.

**Depends on:** nothing. It should list T4 to T15 among the open work.

### T9. One order registry, carried out in the orders layer

**Source:** the repo monitor (Claude, through Claude Duet), review of 2026-12-11; report sections
3.3.1 and 3.3.3.

**What is wrong.** Orders are read and carried out in two ways, and adding one order touches about
13 files.

**Evidence.**
- Orders on deck (`DeckIntent`, fe35533, "every order understood" O3) are read by
  `src/command/deck-lexicon.ts`. `readDeck` is a chain of `includes` tests, and `parseClause` runs
  it before any lexicon frame, so deck orders skip the frames' exact, partial and clarify statuses.
  They are carried out from the CLI layer, in `src/cli/deck.ts` (around 456-520, e.g. `towAnswer`
  and `chasersAnswer`). Order-book orders go through `src/orders/compile.ts` and `issueOrder`.
- Which side an author picks is chance. Towing (5699ee9) went into the deck lexicon and touched 13
  source files. Intercept (139dc41) went into the frames and touched 12.
- The split has already caused a bug. The hand-kept `DECK_KINDS` list lacked chasers (2f3c645,
  0f0ee04) and tow (5699ee9), so those orders never reached the deck from the session until 3a36aa3
  rebuilt the list as a `Record`.
- `test/orders/chasers.test.ts:17` has to import `src/cli/deck.ts` to test an order.
- `issueOrder` (211 lines, `src/orders/orders.ts:50`) keeps two hand-written lists of orders that
  leave the helm and sails alone (around lines 56 and 67). They already differ: back-sails is in
  only one.
- Switches on the order kind are spread over at least 8 files (view.ts `describeOrder`, text.ts,
  session.ts `acknowledge`, orders.ts, reply.ts, compile.ts, world.ts, command/model.ts).

**Acceptance criteria.**
- Each order kind is defined once: its intent, its lexicon frame (the deck readers folded into
  frames), its execution in `src/orders`, its words (describe, acknowledge, answer) and its help
  topic.
- compile.ts, reply.ts, view.ts, session.ts and text.ts take what they need from the registry, so
  a missing entry is a type error.
- Nothing in `src/cli` changes the world for an order. Tests of an order import no CLI module.
- `issueOrder`'s two lists are one property of each kind.
- `test/command/coverage.test.ts` and the commands fixture pass unchanged; golden hashes unchanged.
- A short note in `command-system.md` says how to add an order (the files it now takes, which
  should be two or three).

**Depends on:** T4 (handlers take their ship explicitly). T15 builds on it.

### T10. Typed events

**Source:** the repo monitor (Claude, through Claude Duet), review of 2026-12-11; report section
3.3.2.

**What is wrong.** Event types are plain strings, so a missing speaker or missing words cannot be
caught.

**Evidence.**
- `GameEvent.type: string` with `data: Record<string, unknown>` (`src/orders/types.ts:155`, from
  f5d6447, milestone 1.9).
- Three tables keyed by that string are kept in step by hand: `eventWords` in
  `src/present/text.ts` (233 `case` labels), `EVENT_SPEAKERS` in `src/present/speaker.ts:46`
  (1b09626) and `ROUTINE_EVENTS` in `src/orders/world.ts:788` (ebca372).
- Events are created three ways: string literals, `ev(w, "MerchantStruck", ...)` in
  `src/orders/convoy.ts`, and a lookup record (`TYPE` in `src/orders/guns.ts`). Even grep cannot
  list every event type reliably.
- Reasoning: this is the same kind of fault as `DECK_KINDS` in T9. Only the crew's events have a
  typed union (`src/crew/events.ts`), and that pattern can be followed.

**Acceptance criteria.**
- One registry or union of event types, each with its data shape, significance, speaker and routine
  flag.
- `EVENT_SPEAKERS` and `ROUTINE_EVENTS` become `Record<EventType, ...>`, and the words switch is
  checked for exhaustiveness, so a new event without words or speaker fails the type check.
- Golden hashes unchanged.

**Depends on:** nothing. Helps T6 and T15.

### T11. No runtime import cycles

**Source:** the repo monitor (Claude, through Claude Duet), review of 2026-12-11; report section
3.1.5.

**What is wrong.** 52 modules of `src/orders` and `src/exercise` form one runtime import cycle,
and it has already caused a load-order bug.

**Evidence.**
- Following non-type imports, 52 modules form one strongly connected group: nearly every
  `src/orders` module plus `src/exercise` board, letters, orders, par and trials.
- b16d6dd (2026-12-10) worked around a constant read as `undefined` at load, because `signals.ts`
  and `midshipman.ts` import each other through `boat-officer.ts` (the comment at
  `src/orders/midshipman.ts:72`).
- The edges from orders to exercise are few. `lieutenant.ts` imports `bearingFrom` (an alias of
  `bearingTo`), `stationPoint` and `distanceWords` from `exercise/orders.ts`, and `world.ts` imports
  board and exercise to step them.
- Reasoning: `test/architecture.test.ts` allows any import within a rank, so nothing stops the
  cycle growing.

**Acceptance criteria.**
- The geometry and wording helpers move down (core, or a present-layer words module; see T12).
- Exercise registers its per-step hooks with the world when the world is created, instead of
  `world.ts` importing it.
- The signals, boat-officer and midshipman loop is split. The workaround in `midshipman.ts` can go,
  and its comment with it.
- An architecture test fails on any runtime import cycle in `src/` (type-only imports allowed).
- Golden hashes unchanged.

**Depends on:** works best with T12 (the helpers' new home). Related: T13 (`watchHoist` in
`signals.ts`).

### T12. One set of units, thresholds and phrasing helpers

**Source:** the repo monitor (Claude, through Claude Duet), review of 2026-12-11; report sections
3.2.1 and 3.2.2.

**What is wrong.** The same judgement or unit is written in several places, with different values,
so the officers can disagree with each other.

**Evidence.**
- **No way on her:**
  - `NO_WAY = 0.25` m/s and `BECALMED = 0.514444` (a knot written out) in `src/orders/officers.ts`
    (a97ef33), while `orders.ts` uses `CALM = KNOT`;
  - `LYING_STILL_KN = 0.5` (62dfe47) and `HELM_AMIDSHIPS_KN = 0.5` in `src/crew/master.ts`
    (a6388f1);
  - in `src/orders/boat-officer.ts` (0848654), `HEAVE_SPEED = 1.5` is m/s and `WAY_OFF = 1.5` is
    knots: the same number in two units.
- **Stalled:** judged by different rules in `orders.ts` (around 535-540, with
  `closeHauledTwa - 5`) and `officers.ts` (around 868-887, with its own `IRONS_MARGIN = 5`).
- **Hail range:** one cable as `HAIL` (boat-officer.ts) and `MUSKET_SHOT` (convoy.ts); a cable and
  a half as `HAIL` (prizes.ts) and `PLAIN_RANGE` (merchant-master.ts, d73b772), with convoy.ts
  copying the value rather than importing it.
- **The wind-to-sail-plan ladder** appears in `routines.ts` and `judgement.ts` with different
  fallbacks.
- **Units:**
  - `185.2` in about 10 places, `0.9144` in 6, `1852` in 3;
  - local `CABLE` and `MILE` in `exercise/orders.ts`, `board.ts` and `trials.ts`;
  - `POINT = 11.25` in boat-officer.ts although core exports `POINT`;
  - `const RAD` in 6 files although core has `toRad`;
  - 57 inline `Math.hypot` ranges instead of `rangeTo`;
  - core exports two different `relativeBearing` functions (`core/angles.ts:52`,
    `core/relative.ts:27`).
- **Phrasing:** number words are written 9 times with different ranges (to twenty, ten, eight,
  six), so one message can say "eleven" and the next "11". "a, b and c" joining appears about 14
  times, and capitalising a first letter is in about 16 files.
- Reasoning: CLAUDE.md's DRY section names unit conversion and geometry as concerns to keep in one
  place. Each copy was written by a separate session that did not find the last.

**Acceptance criteria.**
- `YARD` and the other units live in `src/core/units.ts`, and the local copies are gone.
- One crew-level module of named seamanship thresholds, each name carrying its unit (`_MS`, `_KN`),
  used by officers, master, boat officer, convoy and prizes.
- One words module (`countWords`, `andList`, `orList`, `capitalise`), used everywhere the copies
  were.
- One `relativeBearing`; the other renamed for what it does.
- An architecture-test rule fails on the literals `185.2` and `0.9144` and on local number-word
  arrays in `src/`.
- Golden hashes move only where a threshold is unified. Name each change and the behaviour it
  alters.

**Depends on:** nothing. T11 and T13 use its new homes.

### T13. Shared solvers: intercept, hoist watching, steering for a point

**Source:** the repo monitor (Claude, through Claude Duet), review of 2026-12-11; report sections
3.2.3 and 3.2.4.

**What is wrong.** The same problems are solved separately in several modules.

**Evidence.**
- **Three intercept solvers:** `intercept()` in `src/orders/routines.ts:141` (a886967, the opposing
  captain's D9 work, an approximation); `interceptOf()` in `src/exercise/ways.ts:61` (159ccb5, an
  inline quadratic); and the shared `interceptTime()` in `src/core/relative.ts:73` (d0778ca, T3),
  used only by `chase.ts`.
- **Noticing and reading a flag hoist** is written five times:
  - three near-identical blocks in `commandBoat` (`src/orders/boat-officer.ts`, around 641-683),
    for the possess signal, the recall and the interrogative;
  - once in `src/orders/prizes.ts` (around 289);
  - once in `src/orders/midshipman.ts` (around 102-110).

  The flag-streaming geometry is in both `signals.ts` (around 231-236) and `midshipman.ts` (around
  186-191). One reads the wind with `currentWind(world.wind)`, the other with `envOf(world)`.
- **Steering for a point**, or close-hauled when she cannot lie it, is re-solved in
  `boat-officer.ts` (`steerFor`), `src/crew/alongside.ts`, `src/crew/station.ts` and `routines.ts`.
  `src/crew/pilot.ts` already routes to windward. Whether their behaviours match exactly was not
  checked.
- Reasoning: each was written by a different plan's session (D9, the smart way, T3; the boat ahead,
  the prizes, the midshipman). None found the earlier copy.

**Acceptance criteria.**
- `interceptTime` (or a thin wrapper over it) is the only intercept solver. The opposing captain's
  and the smart way's results are compared before and after; any change is explained.
- One `watchHoist` helper and one flag-streaming function in `signals.ts`, reading the wind through
  `envOf`, used by all five places.
- One steer-for-a-point helper for the cases whose behaviour matches. Where it does not match, a
  comment says why the case is kept apart.
- Golden hashes unchanged, or each move explained.

**Depends on:** T12 (shared units and thresholds). Related: T11.

### T14. Shared test and script harnesses

**Source:** the repo monitor (Claude, through Claude Duet), review of 2026-12-11; report sections
3.2.6 and 3.4.

**What is wrong.** Test and script helpers are copied and have drifted. Some tests are fragile
on a loaded machine, and one large fixture is checked by nothing.

**Evidence.**
- **The REPL helpers** `say`, `until` and `has` are rewritten in about 37 files under `test/cli`
  (e.g. `demo.test.ts:17-26`, `trial.test.ts:11-19`, `sham-fight-demo.test.ts:16-24`). The copies
  differ: return types, looping by commands or by game minutes, limits of 12, 40 or 60.
  `startLevel(name, { seed, autoPause: "off", station: null, save: null, replay: null })` is
  written out 19 times.
- **Split pairs:**
  - `match-seeds-a.test.ts` and `match-seeds-b.test.ts` are one file split by seed list. They keep
    describe-level counters that a later test depends on, and both claim the coded Apollo "never
    loses", though `captain-by-the-labels.md` V5 says it loses about one fight in forty.
  - `first-command-demo`, `-real` and `-strategies` share their opening word for word.
- **Pinned numbers:** fab1224 edited 16 test files to change "ten minutes" to "six minutes".
  12910ba moved tests to other seeds because a spar carried away. `escort-signals.test.ts:45`
  (974d4a3) asserts a constant's value.
- **Wall-clock assertions:** `test/orders/judgement.test.ts:75-77` (under 20 ms) and
  `test/contact/contact.test.ts:124-128`. Fixed sleeps in `test/cli/viz-server.test.ts` (around
  146 and 234).
- **Scripts:**
  - frame hashing is implemented four times (`scripts/golden.ts`, `scripts/bench.ts`,
    `test/cli/record.test.ts`, `test/cli/play.test.ts`);
  - `seedsOf` exists twice with different defaults (`src/cli/match.ts`, `scripts/ways.ts`), and
    `scripts/keeper-bench.ts` splits `--seeds` on commas only, so `--seeds 1-8` gives `[NaN]`;
  - `scripts/test.sh` lacks `balance` in its usage and no-verdict list, and has no deck-bench entry.
- **The captain corpus:** no test reads `test/fixtures/captain/situations.jsonl` (916K, last
  regenerated in 30161a4 on 2026-12-08), though CLAUDE.md says it is regenerated whenever the game
  changes.
- **The isolation guard** in `test/support/shared.ts` protects only APOLLO and CUTTER, not the
  five newer classes.
- **No direct tests:** the newest step functions are reached only through long world runs (no test
  imports `src/orders/chase.ts`; `damage.ts`, `seen.ts`, `strike.ts`, `stepTows`, `stepPrizes`).

**Acceptance criteria.**
- `test/cli/support.ts` with `say`, `until` (by commands and by minutes), `has` and a
  `startedLevel(name, opts)` helper, used by every `test/cli` file that had a copy.
- The match seeds in one parameterised file with no shared counters, the claim about losses matching
  V5. The first-command demos table-driven over `damage`.
- No test asserts on wall-clock time unless it is gated like the benches. Sleeps are replaced by
  waiting on the event.
- `scripts/support.ts` with `seedsOf`, an argument helper and one frame hash, used by the scripts and
  tests above. `keeper-bench --seeds 1-8` works, and `test.sh` lists `balance` and the deck bench.
- A cheap test fails when `situations.jsonl` no longer matches the game, for instance by recording
  the game hash it was generated from.
- The isolation guard covers every class in `SHIP_CLASSES`.
- Direct unit tests for `chase.ts` (`meetingPoint`, `quarryOf`), `damage.ts`, `seen.ts`
  (`lookAtHer`), `strike.ts`, `stepTows` and `hawserStrength`, and `prizeWords`.

**Depends on:** nothing. Do it before T9 and T15, which will move many of these tests.

### T15. Split the hub files by feature

**Source:** the repo monitor (Claude, through Claude Duet), review of 2026-12-11; report sections
3.1.6 and 3.3.4.

**What is wrong.** A few files are edited by nearly every feature, which slows parallel worktrees,
and the help drifts from the code.

**Evidence.**
- Commits touching each file:
  - `src/cli/help.ts` 139: one array of 34 topics, about 1350 lines;
  - `src/present/text.ts` 121;
  - `src/cli/session.ts` 88;
  - `src/inspect/frame.ts` 81: each feature adds a field to a 150-line `ShipFrame` and a builder.
- Of the 223 commits that touch any of the presentation hubs (help, text, session, frame, speaker,
  cli/deck, view), 93 touch three or more.
- The help repeats figures that live in constants. Towing's help says "200 m", "a cable and a
  half" and "ten minutes", which are `TOW_LENGTH`, `PASS_RANGE` and `PASS_S` in
  `src/orders/tow.ts`. The help test cannot catch the drift.
- `session.ts` has two parallel command ladders, `isCommand` and `sessionCommand` (both from
  f1d96cc), that must agree. `SESSION_COMMANDS` (from a3c02b4) still lists shiver, spill, fill,
  back, grapple, boarders, cast, beat, clear and secure, which are deck orders now; the list also
  feeds slip correction and the help test.
- Exports with no caller anywhere in src, test, tools or scripts:
  - `BELAY_KEYS` (belay.ts, f6312cb);
  - `codedStrategy`, `engagedSide`, `rangeOf` (captain-rules.ts and captain.ts, a886967);
  - `chasePortOf` (chasers.ts);
  - `NATIONS` (colours.ts, b598a6a);
  - `prizeByPendant` (prizes.ts);
  - `clewUpTime`, `spillTime` (sail-handling.ts);
  - `generateLadders` (sail-table.ts).

**Acceptance criteria.**
- Help topics in their own modules with an index. Figures that come from code constants are
  interpolated, not written out. `npx tsx src/cli/help.ts --write` produces the same
  `docs/player/commands.md` apart from those figures.
- The god-view frame is built from per-domain contributors that `snapshot()` composes. Frame hashes
  are unchanged.
- One session command table (matcher, handler, documented words) replaces `isCommand`,
  `sessionCommand` and `SESSION_COMMANDS`. The stale deck words are gone from it, and
  `test/cli/help.test.ts` still passes.
- The dead exports are removed.
- Golden hashes unchanged.

**Depends on:** T9 (the order registry supplies each order's help and words) and T10 (event words
by type). Do T14 first.

## Decisions needed

| Decision | Recommendation | Needed by |
|---|---|---|
| The enemy's class and nation | A French 18-pounder frigate of a documented class, chosen from sourced plans | Milestone 2 |
| Boarding in milestone 2 | Leave out; adjudicate it in milestone 4 with a coded table as the fallback | Milestone 2 |
| Access to Jev (a TypeSafe API key) | Start the gated spike alongside milestone 2. The key lives in an environment variable or secret store, never in chat or the repo | Milestone 3 |
| Starting rank and ship for a career | Open in `game-concept.md` | Milestone 5 |
| Whether judgement against orders is visible | Open in `game-concept.md`; revealed through letters and courts rather than a score | Milestone 5 |
| Whether death or capture ends the game | Open in `game-concept.md` | Milestone 6 |

## Risks

- **The many-ships refactor touches every layer.** Do it first and alone, gated on the unchanged
  milestone 1 suite.
- **Gunnery figures are sparse and contradictory.** Record sources and ranges of values;
  calibrate to the middle with tests on the bounds.
- **Jev's limits are unknown.** The spike before milestone 3, and coded providers for every
  decision.
- **LLM cost per hour of play is unmeasured.** The decision journal and per-call effort settings
  from the first game-master call; set a budget after measurement.
- **Scope.** The concept spans a career; the risk is building systems without a fun loop.
  Play-test milestone 2 for fun before committing to milestone 3.

## Immediate next actions

Superseded on 2026-12-03 by the sea-trials plan (`milestone-1.5-sea-trials.md`, "Decisions
needed" and the work breakdown). The list below applies when milestone 2 is taken up.

1. Settle the enemy's class and nation, and whether boarding is out of milestone 2.
2. Write `docs/design/milestone-2-two-ships-and-the-gun.md` in the milestone 1 format:
   components, models, work breakdown, demo script.
3. Research and record gunnery and French frigate figures in `docs/references/`, with sources.
4. Step 2.1: move to `world.ships[]`, gated on the unchanged milestone 1 suite.
5. If the Jev spike should run alongside milestone 2, provide a TypeSafe API key.
