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
- `src/exercise/own-words.ts`: how the captain's own words are read. `tools/scene/src/lightbox/own.ts`: their field on the page.
- `tools/scene/storyboard.ts`: draws any book as one sheet to look at.

## How it stands on the page (2026-12-30)

What may be answered has a box of its own at the foot, as large from the first word of a moment as it will need to be, and empty till the talk is told. What is said unrolls upwards above it, and can all be read again by going up. A press on the painting or the words goes on; a press in the box does nothing till there is something in it.

**He goes on when he likes** (the user, 2026-12-31: "I prefer click to advance, and autoplay could be the other option"). Each thing told stands till a click or Enter; what he may answer comes with the last of them. "Autoplay", ticked at the top right, gives each the time that it takes to read, as it was before, and is kept in the browser (`Stage.read`).

**Which picture is up** (`src/lightbox/pictures.ts`). A picture named for a line is the one that is shown, however lately it was up. A line with none of its own leaves up whoever has just answered. When another moment begins it has one of the moment's, and there one that was up lately is passed over. Until 2026-12-31 the last rule was used for all of them, and at the supper the old gentleman's answer was given under his nephew's face.

**The button at the end** says where he goes (`leave`, one or several with conditions).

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

## Played in the career (T213, 2026-12-24)

- **A beat of a scene may name a book** (`Beat.book`, `scenes.ts`; the flagship in `interlude.ts` is the pattern). The career's flow plays it in words, by numbers, and prints the address of its page.
- **The page and the terminal play the same scene.** The game holds how it was come to and the numbers of what has been said (`bookOpen`, `src/cli/career-flow.ts`). The page asks for that, plays the book to the same place, and sends
  back a number, which is taken as if it were typed (`src/cli/scene-server.ts`, `/scene/`). A number from a page that is behind the terminal is refused, and the page catches up. It may be loaded again at any time.
- **How it was come to is read from the career by the book's `known`:** for each fact, conditions on a mission's outcome, his birth, an event in the log, or an account given to somebody (that an escort got away was told, left out, denied).
  `called` takes a name from the log, such as the escort that got away or the hour the first one struck. So a book has still no code of its own, and a trial by address works as before.
- **Everything said is an event in the career's log,** heard by whoever the scene is with (`with`), and what it moves is moved because of it. Nothing is written until the scene is over; then it is written once, and never played again.
- **A line may state only what is so.** Sir Edmund speaks to a day that was played. When a line says a number, an hour or a name, take it from the log (`called`), or do not say it.

## In his own words (T219, 2026-12-25)

A moment may let the captain say what he likes, besides what is written there. The user: "In the key moments". Give it to the few where a man would speak for himself, and not to every one.

**What the book says** (`Moment.own`; `passengers.ts`, the moment `wish`, is the pattern):
- `matter`: a sentence or two on what is going on, for Jev, who has seen nothing else of the scene.
- `means`: everything that he may be taken to mean there, each an act of the book with a description of it. All that is written in the moment must be among them. Others may be reached in no other way: a question nobody wrote
  down, an insult. `faultsOf` reads through all of them, and says what is missing.
- `check`, on a meaning that decides something: what he is asked when he seems to mean it and it is not certain. Make it a question that yes answers.
- `unsure`: what is said to him when nobody could tell what he meant. `beside`: when it was sense, and nobody foresaw it. Neither grants anything.
- An act with `stays` is a question: it is answered, and the moment waits with nothing told over again. `again` is the answer to asking it twice, which moves nobody a second time.

**How they are read** (`readIn`): Jev is asked which of the meanings it is, and whether it makes sense at all. Then the rules in code, which serve one thing: **a wrong guess is never carried out.**
1. One of the likely meanings (0.2 or more) is drawn by the odds that Jev gave, on dice fixed by the career's seed, the place and the words. The same words in the same career are always taken the same way.
2. A question is answered at 0.5. Anything that decides something or moves anybody wants 0.8 (`DECIDED`). A meaning may name its own bar (`sure`).
3. Between 0.5 and 0.8 he is asked outright (`check`), and the next answer that means the same is enough at 0.5.
4. Anything else is `unsure` or `beside`. It is never taken for the likeliest thing because he has been asked twice, as it is at the inn.

**What is kept** is the words and how they were read (`Heard`), in the same list as the numbers (`Said`). So the page, a reload, and `play.ts career` play the scene again with nobody asked. The career's log has what he truly said.

**What is sent to Jev:** the matter, what was said to him, and what he typed. In `{captain}` goes the book's own name for him, never the one that the player has given him.

**With no key,** or `--offline`, there is no field and the numbers serve; the terminal says what is wanted. If Jev does not answer, nothing has been said, and he may say it again or choose.

**A new book's words are measured** before it lands: write lines that a player might type, mark them before they are asked, and add them to `test/fixtures/own-words/lines.json`. `LIVE_JEV=1 ./scripts/test.sh check test/command/own-words.test.ts`
asks those that are not in the record (a hundred cost about half a cent) and prints each that went wrong. How the first were measured: `docs/review/jev-own-words/README.md`. A word changed in a question, or in what is said just before it, is a new question: the test
says that there is no recorded answer, and it is asked again.

## The storyboard

`npx tsx tools/scene/storyboard.ts <book>` (or `all`) draws a book as one HTML sheet, whole in itself, in `tools/scene/boards/`. It takes everything from the book: each moment in the order it is come to, each line a framed panel with its painting, or with
what is to be seen in it (`cards.json`) where that is not painted; what he may say, how he is answered, what it does and where it leads; and what else he may be taken to mean. Red is for when a thing is said, blue for the directions.
A new scene can be looked at in it as soon as its book is written, before there is a card or a painting. The three Jersey scenes and the officers' council at breakfast, as they were on 2026-12-25, are in `docs/review/storyboards/`. A book that is made as the game goes is named with its trial: `breakfast=wounded`.

## To make a new scene

1. Write `src/exercise/books/<name>.ts` by the pattern of `flagship.ts`, and add it to `books/index.ts`. The narration follows `docs/references/narrator-style-guide.md`, and what people say `period-language.md`.
2. Paint its pictures by the method in `the-stills.md`, and put them in `tools/scene/public/stills/`. Give each its slow move in `MOVES` in `tools/scene/src/stills.ts`; one without gets a plain one.
3. Run `./scripts/test.sh check test/exercise/books.test.ts`. The test needs no change for a new book. It goes through it by every way there is, and says in words what is wrong: a painting that is not there, an
   answer that fits nothing, a moment or an ending that nobody can reach, a goal that cannot be won, a talk that goes round without end.
4. Play it: `npm run scene`, then `scene.html?book=<name>`. Its title offers the `trials` that the book lists.

## What is not done

- **The letter and the inn are not opened by the career's page yet.** The letter is played in the terminal, and its page is still a trial. It can be served as a book's page is (below).
- **The inn is not a book.** The talk with Mr Ashby has a live harbour in its window, a spyglass, an hour that grows late, and two questions that Jev is asked besides what was meant (which way he pushes, and what about). Its lines could be moved; those would each have to be
  something that any book may have. Its captain's own words are read by its own rules (`talk.ts`), which take the likeliest meaning at the third asking.
- **Only one thing is heard in one breath.** "Yes, and who pays him?" is taken for the one or the other. The inn reads such a line in halves (`halves`, `talk.ts`).
