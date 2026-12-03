# Game Concept

Status: agreed direction (2026-12-03). Items marked **Open** are not yet decided.

## Pitch

You are a captain in the Royal Navy, 1793–1815. You hold an Admiralty commission and sail under
orders that are often vague, sometimes sealed, and frequently overtaken by events. Afterwards
you answer for what you did, *at your peril*. The game is about command judgement under
uncertainty: when to obey the letter of your orders, when to exceed them, when to fight and
when to run. Combat is one part of it, not the whole.

The tone follows Patrick O'Brian's Aubrey–Maturin novels, but the game is not an adaptation.
It uses no characters, ships or plots from the books. Historical people, ships and events are
fair game. See the Originality section in `CLAUDE.md`.

## Core decisions

### 1. Scale: one ship, one captain's career

The player is a single officer who starts as a commander or post-captain and can rise toward
flag rank. The game does not command fleets. The ship, its people and the captain's fortunes
are the story.

### 2. The player is the captain, not the sailing master

The captain gives **intent-level orders**, such as "tack and close to grape range on her lee
quarter", "make all sail", "beat to quarters" or "run down to the convoy". The captain does not
handle rope-by-rope sail management. The sailing master, first lieutenant and gunner turn
intent into execution. The quality of that execution depends on their skill and on the crew's
training and morale.

The sailing simulation is still mid-fidelity underneath. It models wind direction and
strength, points of sail, speed curves for each ship class, tacking versus wearing (each with
its own duration and risk), getting caught aback, leeway and the weather gauge. The player
sees it through reports and choices rather than through controls.

### 3. Orders and accountability are the central mechanic

- Orders reach the captain from the Admiralty or the station's admiral. Some are sealed, to be
  opened at a stated latitude or date. Many are ambiguous.
- Results are judged against the orders as written. Losing a ship means an automatic
  court-martial. Exceeding orders and succeeding can bring promotion, a better ship or a
  knighthood. Exceeding them and failing can end a career.
- Career currency: seniority on the captains' list, *interest* (patronage at the Admiralty),
  Gazette mentions, prize money and debt ashore.

### 4. Captain and officer stat blocks

The captain has stats that start at character creation and grow over a career. They act as
modifiers on the simulation. Examples:

| Stat | Example effects |
|---|---|
| Seamanship | Points higher (sails closer to the wind); better speed on certain points of sail; faster and safer tacks; reads the weather earlier |
| Gunnery | Faster reloads after training; better accuracy; better at choosing the moment to fire a broadside |
| Leadership | Morale, discipline, and how the crew holds up under fire or on short rations |
| Interest | Patronage: which ships, orders and promotions come your way |
| Judgement (**Open**) | Possibly hidden; how well the captain's account of events holds up at a court-martial |

Officers (sailing master, first lieutenant, gunner, surgeon and others) have their own stats.
These affect how well the captain's intent is carried out. A green master can mis-time a tack.
A good one gets an extra quarter-point out of the ship.

### 5. Time: real time with pause and smart compression

- The game runs in real time and can be paused at any moment.
- Fixed time-compression rates are available.
- The main way to play is **advance to the next significant event**. The player gives an order
  ("tack and close to grape range"), the game runs at high compression with progress reports,
  and it stops when the order completes or when something happens that needs a decision.
- **Interrupts** come as officer reports that call for a choice. Example: "Captain, the enemy's
  foremast is fouled." The captain can **stay the course** (keep the current order) or
  **belay** it and give a new one.
- Passages lasting weeks are compressed the same way and broken up by events at sea.

### 6. Presentation path

1. **Now: text-based prototype simulator.** A terminal or REPL interface. Status readouts use
   period conventions (32-point compass, bearings relative to the ship, ranges in cables or
   yards), with officer reports written as prose.
2. **Later: first-person POV from the quarterdeck.** The player stands where the captain would
   stand, sees the enemy, the sky and the sails, and hears the reports.

The simulation must have no dependency on presentation, so that the text UI and the later
first-person renderer use the same engine. See `engine-plan.md`.

### 7. Fog of war is required

The player knows only what lookouts and officers report and what can be seen from the
quarterdeck. Sightings, identification and damage assessments arrive in stages, and can be
late, incomplete or wrong (false colours, for example). See `officer-agents.md`.

### 8. The ship's people are agents

Officers and crew perceive, interpret and decide for themselves, using a fast typed decision
model (Jev) with the LLM above it. Orders pass through people. Whether the captain is called
when something happens is itself an officer's decision. See `officer-agents.md`.

### 9. Setting: historical, 1793–1815

The game uses real geography, ports, stations and wars. Ships, captains and incidents are
invented in the period's style.

### 10. The novels' texture as gameplay

Prize money and debt. The surgeon as naturalist and intelligence agent, as a source of side
missions. Gunnery practice paying off over months. Weather that can kill. The social life of
the gunroom.

## Three layers (long term)

- **Tactical:** ship-to-ship action. Wind, gauge, manoeuvre, gunnery, damage, boarding.
- **Shipboard:** crew, morale, discipline (Articles of War), provisions, health, officers.
- **Strategic:** orders, navigation, prizes, career, court-martial.

The prototype starts with the tactical layer. The tactical layer exercises every engine
mechanism: simulation, orders, time compression, interrupts and the game master.

## Open questions

- Starting rank and ship class for a new career: commander in a sloop, or a junior post-captain
  in a small frigate?
- Whether death or capture ends the game or becomes a story branch (exchange, escape, parole).
- How explicit the "judged against orders" system should be: a visible score, or only revealed
  at a court-martial or in Admiralty letters.
