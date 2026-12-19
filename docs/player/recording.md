[Player guide](README.md) › Recording, replay and the journal

# Recording, replay and the journal

In the game: `help record`.

The game keeps two records, for different purposes.

- **The command log** is for replaying a game exactly. You start it when you want one.
- **The journal** is for reading how play went: what you typed and what the game made of it.
  It is written all the time unless you turn it off.

## Recording a game

- `record game.jsonl` writes every order given so far in this game to the file, then each new
  one as you give it.
- `record off` stops.

Each entry is the line you typed and the game time it was given at. The file also holds the
scenario, the seed and the auto-pause setting.

To replay it:

    npm start -- --replay game.jsonl

It runs the same scenario with the same seed and gives each order at the same game time, so the
result is identical, step for step. When the orders run out, the game pauses and you can carry
on from there. The god view and the deck show the replay as it runs.

Orders that Jev or Claude read are stored with their reading, and so are answers to officers
that Jev read, so a replay needs no keys and costs nothing.

A working-up recording also keeps the progress its day began with, so the replay sails the same
day; a replay never writes your save.

A replay is the best way to report a problem: record the game, and the file reproduces exactly
what you saw.

## The journal

`npm start` writes every line you type to a new file under `journal/`, named for the time and
scenario, for example `journal/2026-12-04T22-04-31-triangle.jsonl`. Each entry holds:

- the line, the wall-clock time and the game time;
- what it was taken for: an order, an answer to an officer, a session command, a question
  back, "not understood", and so on;
- which tier understood it (the lexicon, Jev or Claude);
- the officer's question that was open, if any, and the answer it was taken for;
- Jev's answers and how sure it was;
- what the game said back.

Beside the lines typed, the journal keeps a record of the game itself:

- a **start** row: the scenario, the seed, and every vessel as the game began;
- an **event** row for everything the game raised (damage reported, a vessel striking, a prize
  taken, a signal answered, the well sounded, an order carried out), with the words it was
  told in and what it named;
- each game minute, a **state** row: the wind, and for every vessel her position, heading, speed
  and sail plan, her colours, what a merchant of the convoy is doing and what she takes you for,
  whether she is at quarters or beaten, the water in her and her holes, her killed and wounded,
  the men away in work parties, a prize's orders and the boat's duty.

The folder is not committed to the repository. `--no-journal` turns the journal off.

## Reading the journal

    npx tsx src/cli/journal.ts                  # every journal in journal/
    npx tsx src/cli/journal.ts journal/x.jsonl  # just these

The report gives:

- how many lines, by what they were taken for and by tier;
- **not understood**: each line no tier could place, with what you typed next and how many
  seconds later (which usually shows what you meant);
- **asked back**: each line the officer had to ask about, and what you said next;
- **answers to the officers**: each answer, how it was read and how sure Jev was, and the
  question it answered;
- **belayed within 30 s**: orders you cancelled at once, which may have been misread;
- **for the lexicon to learn**: lines Jev or Claude understood and you did not cancel. These
  are candidates to add to the lexicon, so that next time they are understood offline. A person
  reviews each one; nothing is added automatically;
- **events**, by kind, and the **major events** in order: damage, strikes, prizes, signals,
  boats, colours and the like, with the words they were told in;
- **at the end**: every vessel as she stood at the last minute recorded.

Next: [The god view](god-view.md).
