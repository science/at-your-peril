# Design Documents

| File | Contents |
|---|---|
| `decisions.md` | Decision log, newest first |
| `game-concept.md` | Game design: scale, the captain's role, orders and accountability, stats, time, presentation |
| `engine-plan.md` | Engine architecture (simulators + AI game master), time controller, build phases |
| `officer-agents.md` | Officer and crew agents, the decision stack (code / Jev / LLM), fog of war, text presentation |
| `roadmap.md` | What to build after milestone 1, in order: milestones 2 to 6, cross-cutting work, decisions needed |
| `milestone-1.5-sea-trials.md` | Milestone 1.5 plan (proposed; S0 built): buoys, collisions, rounding marks, par; then derelicts, a target ship, target practice |
| `milestone-1-a-ship-that-sails.md` | Milestone 1 plan (built): components, sailing model, work breakdown |
| `command-system.md` | The command system (proposed): orders in plain speech (grammar, then the player's own LLM key), complex orders as plans across departments, officers who raise concerns |
| `dev-visualizer.md` | Dev visualizer (god view) for UAT (built): library choice, frame contract, layers, commands |
| `officers-who-notice.md` | Officers who notice (built, N0 to N5): the master asks to shift sail when the course or wind has changed and the captain has not; the master's judgement of sail; hooks for the crew RPG |
| `first-lieutenant.md` | The first lieutenant notices (proposed): objectives, his own forecast (the reckoning), warnings of danger and of strategic problems such as the time allowed; where Jev fits |
| `captains-chart.md` | The captain's chart (built after milestone 6, with the first-person view): paper, not a live map; refreshed after a dwell on deck, by the master's glass and by reports sent below; period instruments with modern assists; requirements on earlier milestones |
| `gunnery.md` | The great guns (proposed; Part D): firing at a mark, then a sham fight with blank powder against a Thames-class 32, umpires' rulings as the damage model, the opposing captain, the roll, the shot in flight |
| `the-captains-view.md` | The captain's view, the first build (plan written 2026-12-09, waiting for the go-ahead; CV0 to CV12): one rule of sight, fog, contacts, sighting in stages, the captain's frame with no truth in it, and a 3D view from the quarterdeck with the glass, ghosts and the command line in the page |
| `first-person-view.md` | The first-person captain's view (a first build brought forward in `the-captains-view.md`; the rest parked until after milestone 6): stations about the ship, visibility and ghosts, a period-first HUD of uncertain readings, the captain's eye, and the requirements it puts on earlier milestones |
| `people-aboard.md` | The people aboard (approved; M1 and M2 built): a refactor with no change to the game, so that a new duty, role or ship is added in one way; other ships have hands and a commander and no officers who notice |
| `the-first-command.md` | The career's first level (proposed 2026-12-09): a newly made commander in a Cruizer-class brig-sloop against a Breton coastal convoy, 1807; the narrative intro, the fight and its rewards (head money, prize shares, the Gazette), and the shipyard for new vessel classes |
| `shipyard.md` | The shipyard (being built, S1 and S3): how a new class of vessel is added, the class sheet of fields and where each comes from, the checks, targets, calibration, sail tables and sea trials |
| `mission-2-scene-by-scene.md` | Mission 2 as narrowed, scene by scene (2026-12-28): where each is, its choices and what they change, its pictures and its faults, for the user to settle script and pictures from |
| `night-pictures.md` | The pictures still wanted for mission 2 (2026-12-30): Mr Rennie and Mr Lisle at breakfast, the wounded, Jersey, the end; storyboard, inventory of shots, the new people, what one night can make, and where they are shown |
| `mission-2-joined.md` | Mission 2 joined into the career (the user's direction 2026-12-17): the landing night, the week day by day with the raid and the anchorage played when chosen, the pickup, and the mission's outcome |
| `sharing-the-game.md` | How others can play the game (a study for decision, 2026-12-30): the whole game in the browser with no server, tried and measured; hosts, costs, licences, what the repository shows, what playtesting needs |
