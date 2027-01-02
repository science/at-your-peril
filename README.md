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
    npm run build                     # build the pages (npm start builds a stale one itself)

## Licence

Copyright (C) 2026-2027 Steve Midgley

**The program.** At Your Peril is free software: you can redistribute it and/or modify it under the
terms of the GNU General Public License as published by the Free Software Foundation, either version
3 of the License, or (at your option) any later version. It is distributed in the hope that it will
be useful, but WITHOUT ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS
FOR A PARTICULAR PURPOSE. The full terms are in [LICENSE](LICENSE).

**The pictures and the story.** The paintings and portraits, and the words of the story (the scenes,
the letters, and what the people in them say), are under the Creative Commons
Attribution-ShareAlike 4.0 International licence ([LICENSE-CC-BY-SA-4.0](LICENSE-CC-BY-SA-4.0)). You
may copy, change and use them, if you name "At Your Peril, by Steve Midgley", say what you changed,
and give what you make of them under the same licence.

**The work of others** keeps its own terms:

- The coast (`data/coast`, `tools/deck/src/wide-coasts.ts`): EMODnet and Ifremer, CC BY 4.0; Shom
  and IGN, Licence Ouverte 2.0. See [data/coast/ATTRIBUTION.md](data/coast/ATTRIBUTION.md).
- The hills across the water at Plymouth: the Environment Agency (Open Government Licence v3.0) and
  Copernicus. Everything is named in full on the site's page of credits
  (`tools/site/pages/credits/index.html`).
- The fonts (`tools/scene/public/fonts`): the SIL Open Font License 1.1, and the Hershey fonts'
  own terms.
- Code and methods borrowed in part: each is named with its licence in
  `tools/deck/public/NOTICES.txt`, `tools/scene/public/NOTICES.txt` and `src/core/maths-notices.txt`.
- The period books (`docs/references/sources`): in the public domain.
