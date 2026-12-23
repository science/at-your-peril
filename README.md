# At Your Peril

An age-of-sail naval simulator set in the Royal Navy of the Napoleonic Wars.

> "...hereof nor you nor any of you may fail as you will answer the contrary at your peril."
> — closing formula of an Admiralty commission

You command a frigate under Admiralty orders. You give orders in words, as a captain would;
your officers and crew carry them out, report back, and speak up when something needs you.

**To play, read the [player guide](docs/player/README.md)**: getting started, steering and
sails, time, the officers and how to answer them, the sea trials, how your orders are
understood, recording and replay, the god view, and the sea terms. In the game, `help` gives a
quick reference and `help <topic>` any of the same subjects.

Status: milestone 1 (a ship that sails), the god view, and sea trials Part A (timed buoy
courses, with officers who notice and speak up) are built. Next: derelicts, a target ship, and
gunnery (`docs/design/milestone-1.5-sea-trials.md`, `docs/design/roadmap.md`). To work on the
game, start with `CLAUDE.md` → "Start here".

    npm install
    ./scripts/test.sh                 # typecheck and all tests
    npm run game                      # the level menu; in a level, type help
    npm run game windward-leeward     # a level at once (see the guide for them all)
    npm start                         # play on the deck at http://localhost:5174/deck/,
                                      # the truth in the god view at http://localhost:5174
                                      # (slow without a good graphics card: /deck/?view=old is plainer)
    npm run build                     # build both pages (npm start builds a stale one itself)
