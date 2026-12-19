# Dev Visualizer ("God View")

Status: built (2026-12-03), V0 to V5. How to use it is under Commands below. Where the build
differs from this plan, the plan text has been corrected and the difference is noted.

## Purpose

A top-down, omniscient view of the simulation for development and UAT. It shows what is really
happening: true positions, the wind, every yard and the rudder, the forces, the crew's intent.
The player sees only what `perceive()` allows. The tester sees everything, so they can check
that the game plays the way we think it plays.

It is a long-lived tool. Milestone 1 needs one ship, the wind and the rig. Later milestones add
other ships, gunnery (shot in flight, fall of shot), musketry, damage and fog of war. Fog of war
makes the tool more useful, not less: overlaying what the captain believes on the truth is the
easiest way to test perception.

It is never part of the game the player sees.

## Requirements

1. **Shows the truth.** It draws from a god-view snapshot of the world, not from `perceive()`.
   A "captain's view" layer can be switched on over the top for comparison.
2. **Cannot change history.** Taking a snapshot reads the world and draws nothing from the RNG.
   A test proves that a run with snapshots every step has the same history as a run without.
3. **Works with the real game.** A tester plays through the normal REPL and watches the
   visualizer alongside it. No second copy of the simulation, no special build of the game.
4. **Replays.** A session can be recorded, reopened and scrubbed back and forth. A recording of
   a bug can be attached to a report and gives the same picture for whoever opens it.
5. **Scales to combat.** It can draw tens of ships and hundreds of shot and splashes at 60 fps
   without a rewrite.
6. **Tested like the rest of the code.** The geometry and data are pure functions under Vitest.
   The page itself gets a Playwright smoke test.

## Library survey

Versions are the latest on npm on 2026-12-03.

| Option | What it is | Verdict |
|---|---|---|
| **PixiJS 8** (`pixi.js` 8.23.0, MIT) | 2D WebGL/WebGPU renderer with a scene graph, vector `Graphics`, text and containers for cameras. Typed in TypeScript and actively released. | **Chosen for the map.** Vector drawing suits outlines, yards and arrows, and the GPU path carries hundreds of shot, splashes and smoke later. It is a renderer, not a framework, so it does not compete with our clock. |
| Canvas 2D, no library | The browser's own API. | Enough for one ship, but it has no scene graph, hit-testing or batching. It would be rewritten when combat arrives. |
| Konva (10.12.0) | A Canvas 2D scene graph with strong hit-testing and drag. | Good for editors and interactive diagrams, but slower than WebGL with many particles. |
| Phaser 4 (4.2.1) | A full game framework with its own loop, physics, scenes and asset pipeline. | Rejected. It wants to own the game loop and physics, and we already have a fixed-step simulation and a clock. |
| SVG with D3 (`d3` 7.9.2), Two.js | One DOM node per object. | Fine for charts and diagrams. It slows down with hundreds of moving objects. |
| Rerun (`@rerun-io/web-viewer` 0.44.0) | A polished viewer for logged 2D, 3D and time-series data, with a timeline. | Rejected for now. Logging SDKs exist only for Python, Rust and C++; there is no JavaScript one, so we would need a bridge process. |
| Foxglove Studio / Lichtblick | A robotics visualization suite: panels, plots, timeline, 3D. Lichtblick is the MPL-2.0 fork of Foxglove Studio. | Rejected. It needs ROS-style message schemas or MCAP files and a custom extension panel for a ship. It is a large dependency for a top-down map. Its layout (map, plots and timeline sharing one clock) is the model to copy. |
| **uPlot** (1.6.32, MIT) | A small, fast time-series chart. | **Chosen for the strip charts** (speed, heading, rudder, heel, drive, stress) against game time. It handles hours of samples. The last release was March 2025: stable, but slow-moving. |
| **lil-gui** (0.21.0, MIT) | A small panel of toggles and sliders. | **Chosen for the layer and scale toggles.** No UI framework is needed for a dev tool. |
| **Vite** (8.4.1) | A dev server and bundler for TypeScript in the browser. | **Chosen** to build and serve the page. |
| **ws** (8.23.1) | A WebSocket server for Node. | **Chosen** for the live link from the game process to the page. |
| Playwright (pre-installed) | A browser test runner. | **Chosen** for the page smoke test and for screenshots in bug reports. |

## Architecture

The game process stays the only copy of the simulation. The visualizer is a thin client that
draws frames, like a radar repeater.

```
  terminal REPL ──commands──► Session (src/cli) ──step──► World (pure, deterministic)
                                   │                          │
                                   │                 snapshot(world) → Frame   (src/inspect)
                                   │                          │
                           viz server (src/cli/viz-server.ts, ws) ──frames + events──► browser
                                   ▲                                                    │
                                   └──────────── commands (optional) ───────────────────┘
                                                        tools/viz: PixiJS map, uPlot charts,
                                                        lil-gui layers, timeline
```

### The frame contract (`src/inspect/`, a new layer at rank 6 beside `present`)

`snapshot(world): Frame` is a pure function that returns a plain JSON object. It is versioned
(`v: 1`) so recordings stay readable as it grows.

- **World:** `t`, `seed`, true wind (direction, mean speed, gust, veer), sea (height, period,
  direction), current.
- **Chart (added 2026-12-03):** `chart.origin`, the latitude and longitude of the world's
  (0, 0). Recordings made before it was added lack it, and the page draws no grid for them.
- **Ships:** a list from the start, even with one ship.
  - Identity and class dimensions: length, beam, mast positions, sail layout.
  - Pose and motion: true position, heading, `u`, `v`, `r`, heel, rudder angle and rudder
    command, course and speed over the ground.
  - Rig: per trim group, brace and mode; per sail, set, reef and lost; spar stress and lost
    spars.
  - Forces in body axes, per source: sails (total, and drive and side), hull lift, cross-flow,
    resistance, rudder, and windage, with the yaw moment.
  - Crew: the order in force, sail order, manoeuvre and phase, helm order, the helmsman's target
    heading, and the head of each mast's sail-handling queue.
  - Navigation: the beat task's mark, lane and lay lines; close-hauled and made-good angles.
  - The captain's view: `perceive()` output, for the comparison layer.
- **Events:** those raised by this step.
- **Reserved for later:** `projectiles`, `effects` (splashes, smoke, muzzle flashes) and
  `contacts` (what each ship believes it sees).

`Telemetry` gains the per-source force breakdown that `stepShip` already computes internally.
This is the only change to the simulation itself.

### Live link

- `npm start` starts the REPL as now, plus a small HTTP and WebSocket server on localhost (port
  5174, or `--viz <port>`; `--no-viz` for the terminal alone). It serves the built pages, the deck
  at `/deck/` and the god view at `/`, and streams frames. (As built, T112, 2026-12-19: both pages
  are on by default; the game builds a page first when it is older than its source or not built,
  `src/cli/page-age.ts`, and prints the deck's address first, after `Play:`.)
- Frames are sent on the wall clock, at up to 20 per second of the latest state, whatever the
  time rate. Every event goes too, with the frame of its step. At ×100 or during `next`, the
  page sees a sampled picture plus every event, and never slows the game.
- The server keeps a frame every 2 s of game time plus every step with an event (as built: a
  frame is about 6.5 KB, so 2 Hz would be about 47 MB per game hour; numbers go to 4 decimals on
  the wire). It keeps about four hours and sends the history to a page when it connects, so a
  tester can scrub back over a live session.
- The page can send command lines to the same `execute()` the terminal uses. This is optional;
  the terminal stays the main input.

### Recording and replay

- **Command log** (`record <file>` in the REPL): the scenario, seed, and every command with its
  game time and step. The simulation is deterministic, so this is a complete, tiny record.
  `npm start -- --replay <file>` re-runs it.
- **Frame file**: the kept frames (every 2 s plus every event), written as JSON lines by the
  page's Save button. It opens in the
  page with no game process, for a quick look or for attaching to a report.
- **Determinism check**: replaying a command log must reproduce the recorded frames exactly. A
  test compares hashes, which catches any hidden nondeterminism early.
- As built, the session keeps every command from the start of the game, so `record` started
  mid-game still writes a complete log. Replay steps to each command's game time with
  `runTo()` and issues it; pausing never changes the world, so this is exact.

### The page (`tools/viz/`)

A Vite app, outside `src/`, so the game never depends on it. It imports only the `Frame` types,
its own pure geometry module, and pure helpers from `src/core` (`geo.ts`, for latitude and
longitude), so the projection is defined once.

- **Map (PixiJS):** world coordinates in metres, north-up by default, with a heading-up option.
  - The camera follows a ship or pans freely, with wheel zoom from about 50 m to 20 miles
    across.
  - A scale bar is shown in yards, cables and miles.
  - A ruler tool gives range and bearing.
- **Charts (uPlot):** stacked strips sharing the timeline: speed and course over ground,
  heading and the helmsman's target, rudder, heel and leeway, drive and side force, and the
  highest spar stress.
- **Timeline:** play, pause, rate and single step in replay; event markers that jump to their
  moment; a "live" button to return to the head of the stream.
- **Inspector:** click a ship (later a shot) to see its frame as a JSON tree.
- **Officers (added 2026-12-03, `officers-who-notice.md`):** the sail plan set and the master's
  judgement of sail beside it (the plan he would carry, for which force and point of sail, with
  its speed and stress); each finding with who noticed it, its grace clock running ("0:51 of
  2:00"), its proposal, and its state (watching, asked, declined); a declined matter says when he
  may raise it again ("again in 7:30", or "again only if worse"); the question open, if any.
  Inquiries get blue flags on the chart. The frame field is `officers`, absent in older recordings.
- **Layers and scales (lil-gui):** every layer below can be switched on and off. Vector scales
  are adjustable.

### Drawing the ship at map scale

A 44 m frigate is a speck on a 5-mile beat. Two modes, as on a chart plotter:

- **True scale**, for close work: tacking, heaving to, and later boarding and collisions.
- **Symbol scale** (the default when zoomed out): the outline is drawn at a fixed screen size
  with true heading, and positions stay true. A label shows the mode.

Vectors use screen-space lengths with a legend. Wind and speed are linear (a knot is so many
pixels). Forces are linear or logarithmic; logarithmic is the default because sail force and
cross-flow differ by orders of magnitude.

## Layers (milestone 1 scope)

| Layer | Shows |
|---|---|
| Lat/long grid (added 2026-12-03) | Parallels and meridians fixed to the earth, at the finest round spacing (0.01′ to 10°) that keeps them at least 140 px apart, labelled in degrees and minutes. With the camera following the ship, her motion over the ground shows against it. The HUD and the truth panel give her latitude and longitude. |
| Hull | Plan outline from length and beam, bow marked; a heel indicator (shading to leeward and the angle) |
| Rig | Masts at their stations. Square yards are lines across the mast at their brace angle. Fore-and-aft sails are lines from their stay or boom. Colours show set, reefed, furled and lost; the line style shows the trim mode (auto, hold, luff, aback). |
| Rudder | Blade at the stern at its true angle, optionally exaggerated, with the command as a ghost |
| Wind | True wind arrow with Beaufort barbs; apparent wind at the deck; a background grid of wind arrows (uniform now, spatial later) |
| Motion | Velocity through the water, course and speed over the ground, the leeway angle arc, the current |
| Forces | Per-source force arrows at their points of action (sail force at the centre of effort, hull lift at `clrX`, rudder at the stern); a yaw-moment arc |
| Sailing geometry | The dead-angle wedge either side of the wind; close-hauled lines on both tacks |
| Crew intent | The helmsman's target heading as a ghost line; the manoeuvre phase as a label; the order in force |
| Navigation | The mark, the master's lane, lay lines from the made-good angle, the arrival circle |
| Track | Breadcrumb trail with time ticks every game minute, coloured by speed |
| Events | Flags on the track where events fired, with tooltips in the officers' words |
| Stress | A bar per spar section, coloured green, amber (over 0.8) and red (over 1), with lost spars struck through. A section pressed from ahead by a sail aback, where the mast is weaker, reads "◂ aback" beside its name (`laying-aback.md`, L2) |
| Captain's view | `perceive()` drawn over the truth: what the log and compass say against what is true |

**Later milestones:**
- Other ships, and contacts as each ship believes them (fog of war: truth against belief).
- Shot trajectories in plan view with height labels, fall of shot and splashes.
- Arcs of fire and range rings per broadside, and musketry.
- Damage markers, smoke, collision and boarding.
- **Prediction ghost (built in V5):** clone the world (`cloneWorld`, with `Rng.clone()`) and
  run it ahead 2 minutes with the current orders, to show where she will be. The server sends
  it at most once a wall second while a page has the layer on.
- **The master's reckoning (built 2026-12-04 as the first lieutenant's, `first-lieutenant.md`):**
  the forecast, made on guessed gusts, as a dashed violet track, with a ring and a label
  ("master: close aboard No. 1 in 2:40") where it passes inside the danger clearance. The layer
  is "master's reckoning": after review the master speaks of dangers on the course. Set beside the prediction ghost, it shows where his forecast
  and the truth part.
- **Objectives (built 2026-12-04):** at the top of the officers panel, each with its source
  (trial, seamanship) and state (on track, at risk, failing), the next waypoint, and the
  estimated time against the time allowed.

## Build phases

Each phase follows red/green TDD and ends with a green `./scripts/test.sh`.

| Step | Scope | Test gate |
|---|---|---|
| V0 | `src/inspect`: `Frame` type and `snapshot()`; force breakdown in `Telemetry`; layer rank in the architecture test | A frame is JSON-serialisable and versioned; histories are identical with and without snapshots every step; force components sum to the totals |
| V1 | Live link: `--viz` flag, `viz-server.ts` with `ws`, frame throttling, command passthrough | Integration test: a WebSocket client receives frames at the expected rate during `next`, gets every event, and a command it sends is executed |
| V2 | Page core: Vite and PixiJS app; hull, rig, rudder, wind and motion vectors, track; camera, zoom, scale bar, true and symbol scale | Vitest for pure geometry (outline points, yard ends at a brace, world-to-screen transform, symbol scaling); Playwright loads a fixture frame file and checks the canvas draws, with a screenshot compared at a tolerance |
| V3 | Analysis: forces, sailing geometry, crew intent, navigation, stress, events, captain's view; uPlot strips; inspector | Geometry tests for the dead-angle wedge and lay lines; Playwright checks the layer toggles |
| V4 | Recording and replay: command log, frame file, timeline scrubber, replay from a command log, screenshot export | Replaying the demo's command log reproduces its frame hashes; Playwright scrubs a recording |
| V5 | Prediction ghost | The ghost's end pose matches a real run of the same orders (deterministic) |

V0 to V3 make it useful for UAT. V4 makes bugs reportable. V5 is a tuning aid and can wait.

## Commands

- `npm start` (`--viz <port>` for another port, `--no-viz` for none): play in the terminal or on
  the deck at `http://localhost:5174/deck/`, and watch the truth at `http://localhost:5174`.
  Orders can also be typed in either page's order box. A page older than its source, or not
  built, is built as the game starts; `npm run build` builds both by hand, `npm run viz:build`
  the god view alone.
- `npm run viz`: the page from the Vite dev server (port 5173, proxying `/ws` to a game on
  5174), for working on the page itself. It also opens frame files with no game.
- In the REPL: `record <file>` / `record off` (the command log), and `viz` (prints the links).
- `npm start -- --replay <file>`: re-run a command log, then carry on from where it
  ended.
- On the page: Save writes the frame file, Open reads one, PNG exports the map. Drag pans,
  the wheel zooms, a double-click follows the ship again, shift-drag measures range and bearing,
  and clicking the ship opens the inspector. Fit zooms to show the ship and every buoy and boat
  (done by itself when a trial opens).
- Bearing marks, a testing aid (added 2026-12-03): click the water to mark a point; a dashed
  line from the ship gives its true bearing, compass point, range and angle off her head, and
  follows her as she moves. Press `q`, then click, for a fixed bearing and range from the last
  point to the new one; `q` again chains on from there. `x` deletes the last of those legs and
  arms `q` again at its start, so the next click lays it afresh (pressed again, it walks back down
  the chain). Esc cancels a `q`, and `c` clears every mark. Every point has a small circle; with
  the pointer over it the circle turns red, and a click deletes the point (added 2026-12-05). The
  lines that end at it go too, except that a point in the middle of a chain is joined across, so
  the legs either side become one leg. While `q` is armed, a click always lays a leg instead. The keys do nothing while typing in the order box. The captain's equivalent in the fog
  of war (bearings by compass from the quarterdeck) is still to be designed.
- `./scripts/test.sh viz` builds the page and runs the browser smoke test.

## Decisions taken in this plan

- The game process owns the simulation; the browser only draws. One copy of the truth, the same
  code path as play, and a future 3D or first-person view can attach the same way.
- PixiJS for the map, uPlot for the charts, lil-gui for the toggles, Vite to build, ws to link.
  No UI framework.
- The frame contract is the boundary. The page never reads `World` directly, so the simulation
  can change shape without breaking recordings, as long as `snapshot()` keeps the contract.
- Recordings are command logs first (tiny, exact, replayable) and frame files second (portable,
  no game needed).
- North-up by default, symbol scale when zoomed out, logarithmic force arrows.

## Sources

- PixiJS releases and blog: https://github.com/pixijs/pixijs/releases , https://pixijs.com/blog
- Rerun web viewer (embedding only): https://www.npmjs.com/package/@rerun-io/web-viewer ,
  https://rerun.io/docs/howto/embed-rerun-viewer ; SDK languages: https://rerun.io/sdk
- Lichtblick (Foxglove Studio fork): https://lichtblick-suite.github.io/docs ,
  https://raw.githubusercontent.com/lichtblick-suite/lichtblick/develop/LICENSE
- uPlot: https://github.com/leeoniya/uPlot , https://www.npmjs.com/package/uplot
- Versions checked with `npm view` on 2026-12-03.
