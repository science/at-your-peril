# The lightbox: a scene told in paintings, as data

**The user, 2026-12-24:** "I think this whole system should be generalized so that we can generate future scenes using this "lightbox" system just feeding new dialog trees, new photos, new
objectives, new consequences to the world based on the interactions."

A scene is a **book**: one file of data, with no code of its own. It holds what is told and said, which painting goes with it, what is kept count of, what may be won, how it may end, and what is
written to the captain's career. One engine plays any book, one page shows it, and one test reads it through. The talk with Sir Edmund aboard the flagship is the first book, moved here from code
of its own with every word and every answer as it was: the old and the new were compared along every path, 3,771 moments, and none differed.

## Where things are

- `src/exercise/lightbox.ts`: the engine, pure. `begin`, `say`, `frameOf` (what is drawn), `careerAfter` (the career once it is over) and `faultsOf` (what is wrong with a book).
- `src/exercise/books/`: the books. `index.ts` lists them; `flagship.ts` is the pattern to copy.
- `tools/scene/scene.html`, `src/lightbox/page.ts`: the page that plays any of them, at `scene.html?book=flagship&day=notable`.
- `tools/scene/src/lightbox/stage.ts`: what every page of paintings shares (the paintings, the words, the waiting, the choices, the keys, the sound). The letter's page stands on it too.
- `test/exercise/books.test.ts`: tries the engine, and reads every book in `index.ts` through.
- `tools/scene/shootscene.ts`: plays a book in a browser with real keys and photographs each step.

## What a book holds

- **`moments`**: each has its lines, the paintings that go with it, what the captain may say (`says`), and what follows (`next`, the first whose condition holds). A moment with nothing to say is the end.
- **`acts`**: what a kind of thing said does. Its `answers` are tried in order, and the first whose condition holds is given; so one answer may be for a man well disposed, and another for one who is not.
  Its `changes` move the counts, and its `effects` are written to the career.
- **`counts`**: numbers that are never shown, such as his opinion and his patience, each with where it begins and its bounds.
- **`facts`**: how the scene was come to ("the letter was false"), each with the values it may have.
- **Conditions** (`when`) are on a count, a fact, or several of them together. Every line, answer, saying and consequence may have one.
- **`gallery`**: moods, each with the paintings that will do for it, the likeliest first. The page passes over one that was up lately.
- **`goals`**: what the captain may come away with. **`ends`**: how it may end, with the last words of each. **`cut`**: when it is broken off, and what is said then.
- **`after`** and the acts' `effects`: the game's own `Effect`s (`src/exercise/scenes.ts`): regard, money, the yard's favour, a fitting lent, an entry in the ledger, a letter kept. A consequence of a new kind is one
  more case there, and every scene has it.

## To make a new scene

1. Write `src/exercise/books/<name>.ts` by the pattern of `flagship.ts`, and add it to `books/index.ts`. The narration follows `docs/references/narrator-style-guide.md`, and what people say `period-language.md`.
2. Paint its pictures by the method in `the-stills.md`, and put them in `tools/scene/public/stills/`. Give each its slow move in `MOVES` in `tools/scene/src/stills.ts`; one without gets a plain one.
3. Run `./scripts/test.sh check test/exercise/books.test.ts`. The test needs no change for a new book. It goes through it by every way there is, and says in words what is wrong: a painting that is not there, an
   answer that fits nothing, a moment or an ending that nobody can reach, a goal that cannot be won, a talk that goes round without end.
4. Play it: `npm run scene`, then `scene.html?book=<name>`. Its title offers the `trials` that the book lists.

## What is not done

- **The career does not play a book yet.** The page is a trial, and what it would write to the career is thrown away when it closes. `careerAfter` does the writing and is tested; what is left is for the career to
  open the page and take the answers back, which is the same work for the letter and the inn (T213).
- **The inn is not a book.** The talk with Mr Ashby has a live harbour in its window, a spyglass, an hour that grows late, and the captain's own words read by Jev. Its lines could be moved; those four would each have to be
  something that any book may have. The captain's own words are the one worth having everywhere.
