# The level menu

Proposed by the user on 2026-12-06. Until now each level (scenario) was started on its own from
the command line, `npm start narrows`, and only working up kept any record of what had been done.
This adds a menu to start from and a record of which levels have been completed.

## What the player sees

- `npm run game` (or `npm start` with no level named) shows the menu: every level, grouped as
  free sailing, sea trials and working up, numbered, with a mark against each completed one and
  its best grade.
- The player types a number, a level's name (`narrows`) or its title (`the narrows`). `quit` at
  the menu ends the program.
- `npm run game narrows` (or `npm start narrows`) starts that level at once, as before. A name
  that is not a level says so and shows the menu.
- When a level ends (`quit`, or `save and quit` in working up), the menu comes back with the
  record brought up to date. Ctrl-D, or the end of piped input, still ends the program.
- No level is locked behind another.

## What "completed" means

- **A sea trial** (windward and leeward, the narrows, the hoy and the rest) is completed once it
  has been accomplished: finished inside the time allowed with every mark rounded, at any grade.
  The menu shows the best grade and time.
- **Working up** is completed when the Admiralty's letter has come: every exercise of every part
  performed. Until then the menu shows how many of its exercises are done and how many days have
  been sailed.
- **Free sailing** (the demo and the sail drill) has no objective, so it is never marked.

## Where the record is kept

- A trial played on its own is recorded in `saves/<name>.levels.json`, beside the working-up save
  `saves/<name>.json`. Both follow `--save <name>` (default `captain`); `--no-save` keeps neither.
  The dot keeps the two names apart, since a save's own name cannot contain one.
- **The user's decision** (2026-12-06): a trial accomplished on the working-up board also counts
  as completed in the menu. The menu reads both files and takes the better result. It does not
  work the other way round: a trial played on its own never changes the working-up board, which
  stays a campaign of its own with its days and letters.
- A replay records nothing, as it saves nothing for working up.

## The god view

With `--viz`, the server is started once and follows each level in turn, so the page stays open
across the menu. Orders typed in the page while the menu is up are answered with a reminder to
choose a level in the terminal.

## Build steps

1. `LEVELS` and the menu's words, `src/cli/levels.ts`: the list in menu order, built from
   `SCENARIOS` so that a new scenario cannot be left off; the menu's lines from the record and the
   working-up progress; reading the player's choice.
2. The record: its shape, `recordResult`, the file store in `src/cli/saves.ts`, and
   `keepLevelRecord`, which writes each trial's result as it comes.
3. `startLevel`: building a level's session from its name and the options, moved out of
   `main.ts`, with errors returned as messages instead of exiting.
4. `main.ts`: the menu, then the level, then the menu again; the viz server's `use(session)`;
   `npm run game`; `npm start` with no level shows the menu.
5. The acceptance test: choose a trial from the menu, sail it, quit, and see it marked.
6. Help, the player guide, the README and CLAUDE.md.
