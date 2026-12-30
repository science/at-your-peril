# Mission 2 played by a newcomer, with the channel's night in it (begun 29 December 2026)

**Unfinished: stopped at the first scene, when dev-1 was shut down for the night.** What follows is for the agent who goes on with it. When the play is done, write the report here on the model of `mission-2-newcomer.md`, in place of this.

## What was played

One career, on the pages alone, seed 11, offline, no graphics card. It was begun as the user will begin it: the list of levels, then "Your career".

- **The inn (the Fountain, 21 October), played to its end.** Mr Ashby was asked what he wanted, promised that Sir Edmund should have his name, told that he could command a ship, and left free to choose. He stayed with the ship.
- **The summons,** and the first card aboard the flagship, as far as the first choice before Sir Edmund (wait, speak, or take the chair). Nothing was chosen there.

**Nothing after that has been played:** the rest of Sir Edmund's cabin, the letters, the dockyard, Jersey, the passengers, the council, the channel's night, the week, the pickup, Jersey again and the last letters. None of the channel's night played badly has been begun.

## What was found and mended

Nothing was found wrong in the inn or the summons, and nothing was mended. No code was changed. So little was played that this says nothing about the rest of the mission.

Not a fault: with no graphics card the inn's pictures take some seconds to change from one to the next, and "Go on" is away while they do.

## How to go on

Everything is in `/home/steve/dev/at-your-peril/.claude/night-2026-12-29/newcomer/`, which the host shares:

- `a/saves/newcomer.career.json`: the career as it stands, at the summons. The game keeps it between scenes only, so the cabin begins again from its card.
- `fresh/saves/newcomer.career.json`: the same career before the inn, never played. Copy it into a new folder's `saves/` for each further game.
- `a/transcript.txt`: every step and what the page showed; `a/terminal.txt`: what the terminal printed; `a/shots/`: pictures.
- `driver.mts`: starts the game and one Chromium page on it, and takes commands on a second port. It draws the page seldom, to spare the processor, and at full speed for a picture.
- `start`, `g`, `pn`: the commands for it.

To go on, from any folder:

1. `start a 5310 5410 newcomer 11` (the folder, the game's port, the control port, the save, the seed; a sixth word names another worktree). A second game at the same time wants its own folder and two other ports.
2. `pn 5410 "Your career" "Go on" "Go aft"` presses each in turn, and waits until there is something more to press. A choice may be named by its number, as `pn 5410 "1("`.
3. The inn's room is slow without a card: `g 5410 goto "/scene/index.html?talk&career&quick"` hurries it.
4. At sea: `g 5410 say "an order"` types it in the page and prints what was said since; `g 5410 look` and `g 5410 shot <name>` show how things stand. `say` has not been tried yet.
5. `g 5410 end` closes the browser and the game.

Before the night in the channel: `coord staging` to see whether the landing of `agent-a69eadc34c53006a6` (a boat unloaded and sent in again with the ship under way) has reached `main`; then `coord sync` and `npm run build`. The pages were last built in this worktree at `b48746936`. The design of the channel and its officers' source have not been read, so that the player knows no more than a player would.
