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
   simply vanishes.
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

**Proposed 2026-12-10: a first build of the chart,** [`the-chart-table.md`](the-chart-table.md),
steps CT0 to CT9: the captain's station (on deck or below), the master's reckoning of her own
position, the chart as paper brought up to date by the brief, the glass and reports sent below,
and the captain's orders and how they stand beside it. It waits on the user's go-ahead.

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

- **Towing (the user, 2026-12-08): [`towing.md`](towing.md), a sketch of its plan.** Taking the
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

- **Bow and stern chasers, laid on the pitch (the user, 2026-12-08).** Not planned yet. Every gun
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

### T1. "Full and by on the other tack" luffs her up into the wind instead of going about

**Found:** the user's UAT of the captain's view, 2026-12-10 (journal
`journal/2026-12-10T22-06-30-thick-weather.jsonl` in the main checkout, at 407 s).

**What happens.** HMS Apollo is sailing large on the starboard tack, heading 249° at 8.9 knots,
wind north, force 4, with all sail set (royals and studding-sail weather). The captain orders
"full and by on the larboard tack". The master answers "Full and by, sir." The helm then luffs
her straight up toward the wind: 249° at 410 s, 275° at 430 s, 314° at 450 s, the speed falling
from 8.9 to 4.4 knots. At 452 s: "Master: She's taken aback, sir!" She never goes about. Getting
onto the larboard tack means passing the wind across her bow (tacking) or across her stern (wearing).
She does neither.

**To see it:** `npx tsx src/cli/journal.ts replay <that journal> --from 400 --every 5`.

**Where the cause lies.** `issueOrder` in `src/orders/orders.ts` (the `"full-and-by"` case, about
line 190) turns the order straight into a helm order, `{ kind: "wind", twa: s * close }`: keep the
wind close on the named side. When she is on the other tack, the helmsman steers for that wind
angle by the shortest turn, which here is up through the wind with no tack manoeuvre: no helm put
hard over at speed, no yards swung at the right moment. So she stalls head to wind, and all sail is
laid aback.

**What "mended" means.**

- Ordered full and by on the tack she is not on, the master brings her round first, then holds her
  full and by on the new tack. He chooses the manoeuvre as a master would: he tacks if she has the
  way and the wind for it, and wears her (the safe choice, losing ground to leeward) if not, or if
  she is sailing large. Sailing large with the wind on the quarter, as here, wearing is the shorter
  turn as well.
- He says so: "Full and by on the larboard tack, sir: I'll wear her round." The words should follow
  the master's other answers in `src/present/text.ts`.
- The order stays one order for the captain. It needs no new intent, because "full-and-by" with a
  `tack` already exists; the change is in how it is carried out. The crew's manoeuvres (`tack`,
  `wear` in `src/crew/`, started by `orderManoeuvre`) do the turn, and the standing full-and-by
  helm order follows once she is round.
- The same question for "steer" a course on the other tack that lies across the wind: under-way.md
  already has the master question a course she cannot lie; check that a course she can lie, but
  only on the other tack, is reached by a tack or a wear and not by a luff through the wind.
- Tests: a frigate sailing large on the starboard tack, ordered full and by on the larboard tack,
  is on the larboard tack within a few minutes and is never taken aback. The same from close-hauled
  (where tacking is the master's choice), and in a light wind (where she may miss stays, and he
  wears).
- The golden hashes move only for the levels whose scripts give this order; say which in the
  landing.

**Related:** the first command's convoy plan (`the-convoy-and-the-summons.md`, "To windward") has
merchants steering into the wind's eye and stopping, and station-keeping that cannot get to
windward. It looks like the same family: a heading on the far side of the wind reached by the
helm, not by a tack or a wear. **Taken by the first-command session (2026-12-10)** with step MM2
of `the-merchant-masters.md`: any helm order or station that needs the other tack goes through a
tack or a wear the master chooses and names. Leave `issueOrder`'s full-and-by case and the helm
code to that session until it lands.

### T2. Other ships' commanders see through fog

**Found:** while building the captain's view (CV3, 2026-12-09); the user asked for a ticket on
2026-12-10 (`docs/review/captains-view-questions.md`, item 5).

**What happens.** Our ship now sees only what `clarity()` (`src/orders/clarity.ts`) allows: fog,
the height of eye, the horizon. Every other ship's commander still sees the truth.
`sightOf(world, observer, target)` in `src/orders/sight.ts` returns where the target is, her
heading, speed and heel, in any weather. The opposing captain (`src/orders/captain.ts`), the
commanders (`src/orders/commander.ts`) and the first lieutenant's facts about the enemy
(`src/orders/lieutenant.ts`) all read it. In `thick-weather` or the first command's fog, the
*Circe* or a French escort steers for the player's ship while she is hidden from them.

**What "mended" means.**

- `sightOf` asks `clarity()` from the observer's height of eye. When the target is out of sight it
  returns nothing new. The commander falls back on what that ship last saw of her, as our ship's
  contacts do (`src/orders/known.ts`, which keeps a record of what each ship knows).
- The opposing captain's rules and plans work from that record. With no sight of her, he holds his
  plan or searches; he does not steer for her true position.
- The captain's labels (`labelled.jsonl`) and the coded matches are checked again. In clear
  weather nothing should move, because every ship is in sight. Only fog levels change.
- Tests: in thick weather the *Circe*, out of sight, does not turn toward the Apollo; she turns once
  the Apollo is sighted. The golden hashes of the clear-weather levels do not move.
- It touches the opposing captain and the first command's commanders. Agree it with the sessions
  that own them before starting.

### T3. "Make for" a ship, and "intercept" a ship or object

**Asked for:** the user, 2026-12-10 (`docs/review/captains-view-questions.md`, item 2).

**Today.** "Make for" works for marks and for an object lying still. For a ship under way the
master refuses: "I make for a mark, sir, not a ship under way" (`MAKE_FOR_A_SHIP` in
`src/orders/compile.ts`). There is no "intercept" order.

**What the user asked for.**

- **"Make for her":** head straight for the ship or object by its bearing, and keep turning onto
  its bearing as it moves. This is a pursuit: simple, and slow against a ship crossing ahead.
- **"Intercept her":** from her course and speed, as the watch has them, steer for the point where
  the two ships would meet. The heading is recomputed as her course or speed changes.

**What "mended" means.**

- Both are read from what the ship knows of the target, never its true position. "Make for" uses
  the target's bearing as last seen. "Intercept" uses the watch's course and speed
  (`the-watch-on-vessels.md`). Out of sight, the master steers on the last figures and says so.
- If she is too fast to be caught, or the meeting point lies dead to windward, the master says so
  and offers the nearest he can do.
- Each is a new order. Each needs an `Intent`, a lexicon frame, fixture lines in every tier, a Jev
  verb, the model's kind, and the paid live re-record (`command-system.md`, "Every order goes
  through the parser").
- The help and the player guide gain both orders.
- Tests: chasing a ship from astern, "make for" closes the range. With a ship crossing ahead,
  "intercept" meets her sooner than "make for" does. Against a ship faster than ours, "intercept"
  is answered that she cannot be caught.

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
