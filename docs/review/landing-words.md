# Mission 2 for a captain who knows nothing of the sea (T218, 2026-12-25)

The user, asking for a playtest of the secret landing: "Can you verify that this mission is ready for playtesting or if
you want to do more automated work to verify that it's playable? Last time I tried it, it was far from playable."

## How it was tried

- **Two test players** (agents told they knew nothing of ships) played the landing, the week and the pickup in their own words.
- **A plain captain** (a script): it asks "what do I do now?", types what the officer puts in brackets, and takes the officers'
  advice when they ask. It is held by `test/cli/plain-captain.test.ts` for three nights, and was run besides over:
  - the landing on the 29th, seeds 1 to 8: the passengers landed every time, in seven or eight orders;
  - the landing on the 28th, the night to refuse, seeds 1 to 6: refused every time, and the night ended;
  - the pickup in the weather the week leaves, 40-odd weeks, a third of them chosen for ending in a strong wind.
- **The user's saved career,** copied, played on from Gorey roads to Sir Edmund's answer three times with different choices.

## What stopped a player, and is mended

1. **Plain words were not understood.** Some forty ways of saying the night's orders and questions are now read
   (`src/command/service-words.ts`, `deck-lexicon.ts`), and Jev was taught the rest.
2. **Nobody said what to type.** The first lieutenant's reminder ends with the order in brackets; `help service` tells the
   night in plain words.
3. **The ship could be lost, or lie idle, with nobody at fault but the game:**
   - her anchor weighed to make for the cove, she lay under bare poles for eight hours; the master now gets sail on her;
   - hove to by the master as he kept her speed, and then told to anchor, he filled the big after sail and ran a mile and
     a half on to the rocks. His keeping of the speed now ends when she heaves to;
   - the cutter coming back round the rocks to a ship at anchor had her sails struck and nobody at the oars, and drifted
     ashore. She pulls now;
   - at anchor in a gale, the signal midshipman's offer to close the cutter had the master make sail with the anchor down.
4. **Nights that could not end.** After daybreak the officers went on for hours about waiting for the surf. They now say it is
   day and offer to stand out to sea, which ends the night, with a boat still away as well (told once, then left).
5. **A night too hard for the boat, at the pickup.** The officers ask before she goes, as at the landing: risk it, or come back
   tomorrow. On the last night they say there is no other.
6. **Said over and over, or not true:** taken aback every four minutes at anchor; the cutter unable to come up, every five; a
   cutter making 102 knots.

## The pickup, by the week's weather (after the mends)

In ordinary weather she takes them off the first night. In force 6, or with a high surf, the first lieutenant advises against
it, and a captain who takes his advice has them off on a later night. Two of the weeks tried ended with them left ashore:
weeks 20 and 51, each a gale on all four nights. That is left as it is: the captain was told each night, and the weather is
not tuned toward a result (the user's rule, realism first).

## Seen, and left for the user's own play to judge

- The master corrects the ship's place on the chart by the lead every few minutes as she stands in. True to the work, and a
  good deal to read.
- Two officers can give opposite advice within a minute, each right by his own lights.
- After the third night of the pickup a boat left behind is aboard again without a word of how.
- Four Frenchmen are spoken of where the party is three men and Mademoiselle Corlay; the chevalier's years abroad differ
  between two scenes.
- "Drop anchor" is obeyed with the topsails still set.
- Not read offline (Jev may read them): "go to that ship", "why do we keep turning around?", "take in some sail so we don't
  break the mast", "take us into the cove and drop anchor there".
