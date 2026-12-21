# The glass far off: what the officers make of a strange sail, and how sure

Ticket T133 (the user's interview, 2026-12-20), the second part of T129. The source is the research note
`docs/references/identifying-a-ship.md`, its "Recommended for the game". The user took the recommended answer to
each of its eleven questions. This plan says how the game does them, and what it leaves for later.

## What the player sees

A strange sail is made out by stages as she closes (`src/orders/stages.ts`): a sail, her rig, her colours, her
force (her ports counted). A new stage comes between the rig and the force: **her character**. The officer who
reads it says what he takes her for, with one short clause of his reasons, and always as a supposition:

- "Officer of the watch: The brig looks like a man-of-war, sir, by her royals and the square spread of her yards:
  a brig-sloop, I should think. It's guess-work yet."
- "Officer of the watch: The lug-rigged sail looks like a coaster, sir, by her short yards and her patched
  canvas."

He may be wrong. As she closes he looks again, at four miles, two miles and one. When his opinion changes he says
so aloud: "I was wrong, sir: the brig's no brig-sloop. She looks like a gun-brig now, by her low rig." Within four
miles he gives an opinion of where she was built: "By the cut of her sails a Frenchman, sir, though she shows
English colours."

Her ports counted (the force stage, as now) make it a statement. When that differs from what he last supposed, he
says so first: "She's no brig-sloop after all, sir: the brig is a gun-brig of 10 guns." Her colours under fire,
or an answer to the private signal, settle it the same way, as they do now for her nation.

The captain's "what do you make of her?" (`src/orders/force.ts`) gives the same supposition until her ports are
counted. The captain's own study through the glass (`src/orders/study.ts`, the deck page's hold) adds what he
makes of her to her course, speed and sails.

## The model

**Her character** (`src/orders/character.ts`, new; shared code, so a later ticket can give the French the same):

- The truth: man-of-war, privateer or merchantman. A convoy's merchant is a merchantman, its escort a
  man-of-war; any other vessel with guns is a man-of-war; one without is a merchantman. No vessel in the game is a
  privateer yet; the word and its false pendant are there for when one is.
- Her class word in each rig's ladder of sizes, smallest first: a ship (ship-sloop, frigate, two-decker), a brig
  (gun-brig, brig-sloop), a lugger (an armed lugger, alone). A merchantman's class is her trade's word: a
  chasse-marée or coaster, a merchant brig, a merchantman.
- Her build: a nation for each class (`buildOf`), so a prize keeps hers whatever she flies.

**The stage.** "Character" is read once her rig is, when most of her canvas is above the horizon (her truck's
lower 30% hidden at most), within 12 miles, with 10% of her contrast through the air (as her rig), held five minutes (the
research: 5 to 15 minutes of study). End-on she can be read, but her class leans one size up (question 7). The
French books record the stage as they record the others, and draw nothing.

**How sure.** Each judgement is drawn against the research's figures, by her range when it is made:

- beyond 6 miles: man-of-war or merchantman right two times in three; her class three times in five;
- 4 to 6 miles: four times in five; three times in four;
- 2 to 4 miles: nine times in ten, and her class too; her build four times in five, one in two where her build is
  not her colours' nation (a prize, or a ruse);
- 1 to 2 miles: nineteen times in twenty, and her build nine in ten;
- within a mile, in daylight: right.

Haze, dusk and end-on each make an error half as likely again, and an error of class leans one size up (a
gun-brig called a brig-sloop, a frigate a two-decker). A man-of-war's pendant, read within about 4 miles in fair seeing, settles
that she is a man-of-war, though not her class; a privateer may wear one falsely (one time in ten), and is taken for
a man-of-war by it. The draws come from
their own dice (`world.umpires["judge:<id>"]`, seeded from the world's `Rng` without drawing from it), so nothing
else in a game moves when a judgement is made.

**His reasons** (question 11), one clause chosen by what he took her for and how near she is: "by her royals and
the square spread of her yards" (a man-of-war, far off), "she handles her canvas like a man-of-war" (4 to 6 miles),
"she wears a pendant" (within 4), "by the crowd of men on her deck" (within 2); "by her short yards and her patched
canvas" (a merchantman). Paint is never a reason (question 8): in 1796 it tells nothing.

**Corrections.** A judgement is kept in the ship's book with the band it was made in. On reaching each nearer band
with the stage still readable, he looks again (a fresh draw). He speaks only when his opinion changes, or when the
band gives his first word on her build.

**An officer aloft with a glass** (question 6): a new order, "Mr Lisle, take a glass to the masthead" (intent
`glass-aloft`, with `down` for "come down"). While he is there the masthead reads her stages with a glass (the
gain of 8 the deck has), and he reports from there. He is away from the deck: he cannot be sent in a boat, and he
comes down when the people go to quarters. He cannot go while he is away in a boat. The order needs its lexicon
frame, fixture lines in every tier, a Jev verb and the model's kind; its words wait for the next paid re-record
(`rerecord-queue.md`).

## Not built now

- **Disguise of her look** (question 3): closed or painted ports, struck topgallants, a neutral's paint. Its own
  ticket. Every ship's true look is read here.
- **Expectation** (question 5): a consort due or a convoy known near, leaning the judgement toward it. For when a
  mission has an expected consort or enemy.
- **The French reading us by character and build.** The code is shared; their books record the stage, but nothing
  they decide reads it yet.
- **Dimensions** (question 9): the stages already read `ship-shapes.md`'s figures (`shapeOf`, `heightsOf`), what
  the deck page draws. `sighting.md` says where its own figures differ.

## Steps, each test-first

1. `character.ts`: the truth, the class ladders, the build; the judgement drawn by band, aspect and air; the words.
2. The stage in `stages.ts`, the judgement in the book (`known.ts`), the report and its corrections (`text.ts`),
   the force report saying "after all".
3. "What do you make of her?" and the captain's study.
4. The officer aloft: the order through the parser, the masthead with a glass, the cost.
5. Help (a topic `glass`), `docs/player/sight.md`, `sighting.md`'s note; the first command's demo and strategy
   tests measured; the handoff and the UAT guide.
