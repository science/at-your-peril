# Scenes Ashore and Aboard: the Career's Pages on the Deck, and the People in Them

Status: **proposals for the user's interview, nothing decided or built** (written 2026-12-20). The questions are at
the end, numbered, each with a recommended default. Nothing here changes the game at sea.

## The user's direction (2026-12-20), verbatim

> I've now noticed that the inter-game letters and responses are all still only in terminal mode. So start a design
> agent on creating command-view/deck-view experiences for text game experiences. These are vital and will start to
> fill out role play experiences of various kinds, with decisions that are significant. So the look/feel shouldn't
> just be a simple scroll. Eventually we may want scene backdrops created using image generators like openAI's image
> gen tech. Basically a rich slideshow of things that happened from the level and then what's going on in the
> interlude (reading the letter a pub near the water, etc). So think through designs for how to make a good RPG game
> that sits alongside the naval orders game we have. Also important will be other characters who we talk with,
> negotiate with, build relationships with, negotiate with. Examples: The First LT is good, and he says he has an
> offer to join a third rate which might be better for him. We can try to get him to stay but maybe it should be
> clear that a good captain would encourage him to pursue what's best for him in his career (and that might make him
> an ally later as the first LT moves up into other roles - possibly as an attache with a powerful admiral later or
> something - stuff like that).

## What this document covers

1. **The presentation.** How the career's text becomes pages on the deck page: the level told back afterwards, a
   letter read as a letter, a scene in a place with people in it, and a decision with weight. How the player moves
   through it, and how it still works in the terminal.
2. **Backdrops and portraits.** What the pages look like before any image exists, and a plan for images made ahead of
   time by an image generator, with the questions of cost and licence the user must answer.
3. **Characters and relationships.** What is kept for each recurring person, how it is shown in words only, how a
   conversation or a negotiation works, and how a relationship pays off later.
4. **The user's worked example in full:** the first lieutenant's offer of a place in a third rate.
5. **Three more scenes with real decisions:** the prize agent, the letter to the admiral composed by choices, and a
   pressed man's petition.
6. **The build in steps,** S1 to S10, smallest useful first, with the tests for each.
7. **Questions for the user.**

## What exists today

The career frame is built (`the-career-frame.md`, ticket T73, and the tickets after it):

- **The career save** (`src/exercise/career.ts`) keeps the captain's name, ship and people, his money, the actions
  gazetted, the stains on his name, and his standing. Standing is a set of hidden small whole numbers, 0 ordinary and
  about -3 to +3: his social status, his seamanship stature, his regard with each person ashore
  (`Acquaintance.regard`) and with each of his officers (`Person.regard`). Beside them sit a ledger of obligations
  and grudges, each with its cause in words, the ship's company's spirits, the treatment ledger, and each dockyard's
  favour.
- **The career flow** (`src/cli/career-flow.ts`) is a state machine. The terminal loop (`src/cli/main.ts`) hands it
  each line typed and prints the lines it hands back. It shows the intro's pages, the scenes between missions, the
  skip, an unbuilt mission's page and an ended career's choices.
- **Scenes** (`src/exercise/scenes.ts`) are data: a place, then beats. A beat is a page of text, with a question and
  two to four choices if it asks one. Each choice has a reply and a list of effects, applied by one pure function
  (`applyEffects`). The scenes written so far are the letters, the dockyard (with the beef and the defaulter) and the
  flagship (`interlude.ts`); Gorey, the passengers and the council (`jersey.ts`); and mission 2's close
  (`service-close.ts`).
- **The papers** (`src/exercise/papers.ts`) are the career page. They turn every hidden number into a line of words
  by bands ("thinks well of you", "serves you, but not gladly").
- **The letters** at a level's end are text: the clerk's letter of proceedings and the admiral's answer
  (`firstCommandReport` in `src/exercise/first-command.ts`), and the Port Admiral's letters of working up
  (`src/exercise/letters.ts`).
- **The deck page already passes the career's prompts on.** Since the user's UAT of 2026-12-17, every line typed in
  the deck's order line goes to the terminal loop as if typed at the terminal (`onLine` in `src/cli/viz-server.ts`),
  and the flow's lines come back into the officers' words panel. So the career can be played from the deck today,
  but only as lines scrolling in a small panel meant for "Deck there!". That is what the user is asking to change.

What does not exist yet: any picture of a place or a person; a letter shown as paper; the level told back as
anything but the clerk's text; and people who want things of their own.

## Positions the design rests on

These follow from what is already decided, and every model below keeps to them.

1. **The career flow stays the one authority.** The page draws what the flow says, and sends back exactly the lines
   a player would type: a number for a choice, an empty line to go on, `papers`, `skip`. So the terminal, the tests
   and the agent's play harness (`src/cli/play-career.ts`) go on working unchanged, and nothing can happen on the page
   that cannot happen in the terminal.
2. **One frame, two renderings.** The flow builds a structured description of each page, a *scene frame*. The page
   draws it. The terminal prints it through one function that gives today's lines exactly. This is the pattern the
   deck already uses: the captain's frame (`src/present/captain-frame.ts`) is drawn by the page and summarised as
   text by `perceive()`.
3. **No numbers of standing anywhere.** The frame carries words, never a regard or a standing. A test checks that no
   field of the frame is a hidden value. A face that looks pleased is words in another form, and is allowed
   (question 6).
4. **Nothing the captain could not know.** The level told back afterwards is told from the captain's own knowledge:
   what his frame showed and what his officers told him, plus what he learned by the day's end. Truth stays in the
   god view, as on deck.
5. **Determinism.** Presentation never draws from the world's random numbers. Where a scene needs chance (it rarely
   should), it draws from a generator seeded from the career's own seed and the step, so that a reload plays the same.
6. **Images are made ahead of time, never at play time.** No paid call is ever made while the game runs. Generating
   images is a paid run, done by a script the user approves, and the results are files in the repository. Every page
   must also look right with no image at all.
7. **Every scene ends in a choice that writes something** (`the-full-game.md`, pushback 7). A slideshow with no
   decision in it is the level's account or a letter, not a scene.
8. **Scene choices are the game's controls, not orders.** The rule that every order goes through the parser
   (decided 2026-12-07) is for orders on deck. A choice in a scene is a numbered control, as the week's morning
   choice is (`the-week.md`, decided 7). Free text in scenes is a later step (question 11).

## What good narrative games do that we can use

These are techniques, not content. Each line says what the game does and what we take from it.

- **Visual novels** (the Ren'Py engine's conventions): a backdrop, the people present drawn over it, the text in a
  box below, and the player clicking on. Three conventions matter for us: a **history** of what was said that the
  player can scroll back through; **skip**, which passes only text already read; and **auto-forward** at a reading
  speed the player sets. Ren'Py also offers **rollback**, which undoes a choice. We take the history and the skip,
  and leave out rollback (question 3). Sources: Ren'Py's documentation on saving, loading and rollback, and its
  tutorial on preferences.
- ***80 Days*** (inkle, 2014): the journey is a map with the route inked across it, and each stop is a short scene of
  prose with choices. Its writers called it "a self-narrating boardgame". We take the inked map for the months between
  missions (the *interval*): the chart of the Channel with her cruise pencilled on it and the date turning.
- ***Sunless Sea*** (Failbetter, 2015) and its "quality-based narrative": stories come as small pieces, *storylets*,
  each unlocked by the state the player has built. Failbetter's shorthand: "storylets model choices, and qualities
  model consequences". We take this for choosing which scenes appear between missions (model 6): a pool of storylets,
  each with a condition read from the career. Failbetter also found that a log the player cannot read back is a
  complaint waiting to happen, which is one more reason for the history.
- ***Pentiment*** (Obsidian, 2022): each character's words appear in a hand or a type that says who they are. A
  learned man writes a formal blackletter, a peasant writes shakily and misspells, and the words appear as if being
  written. Obsidian worked with Lettermatic on six fonts and over 2,700 glyphs; its director said no feature took as
  long as the text. We take the idea that **the hand is characterisation**: the Admiralty's clerk, an admiral's own
  hasty hand, a merchant's counting-house hand, a seaman's petition written for him by a messmate. We take a modest
  version of it: a few open-licensed fonts, not six made for us.
- ***Disco Elysium*** (ZA/UM, 2019): a "red check" can be tried once, and the story goes on whatever the result. A
  "white check" can be tried again later. We take the red check's spirit: **a choice in a scene is committed**, and the
  career goes on from it, as the save already does.
- ***Citizen Sleeper*** (Jump Over the Age, 2022): visible "clocks" count down to events, and the dice are the
  player's means. Its designer took the idea from tabletop games such as *Blades in the Dark*. We cannot show a count,
  but we take its sense of **time pressing**, told in the fiction by dates: "the vacancy will be filled by the end
  of the month".
- ***King of Dragon Pass*** (A Sharp, 1999): before a decision, the clan's advisors each give advice in their own
  voice, and what is offered depends on who sits in the ring and on their skills. Its designer warned that advice
  which contradicts what the advisor recommends undermines the whole system. We take **the officers present as
  advisors**: before a weighty choice the player may ask what the officers present think, and each answers by his
  skill and his candour, which the game already models for the officers at sea.
- **"He will remember that."** Many narrative games mark a choice that a character will remember. We take a version
  of it that keeps the no-numbers rule: a short note in the captain's own hand, written only when he would plainly
  know it (question 4).

## The models

### 1. The scene frame (`src/present/scene-frame.ts`)

**What it is.** A *plate* is one screen of the slideshow (the period's word for a page of pictures in a book). The
scene frame describes one plate: what kind it is, where it is, who is in it, the text, and what the player may do.
The flow builds one for every page it shows. The page draws it; the terminal prints it.

**What it carries**, sketched in TypeScript (the contract, so it is given exactly):

```ts
interface SceneFrame {
  v: 1;
  /** The step and the plate within it: "dockyard/2". */
  id: string;
  kind: "title" | "page" | "letter" | "printed" | "beat" | "account" | "interval" | "ending";
  /** Where and when: drives the backdrop. Absent for a page that is only text. */
  place?: { id: string; words: string; date: string; light?: "dawn" | "day" | "evening" | "night" | "candle"; weather?: "fair" | "overcast" | "rain" | "fog" | "gale" };
  title?: string;
  /** The answer to the choice just made, shown before this plate's own text. */
  reply?: Para[];
  /** The people present: who they are in words, and how they look now (a mood word, never a number). */
  people?: { id: string; name: string; who: string; mood?: "warm" | "plain" | "cool" | "grave" | "angry"; portrait?: string }[];
  /** Paragraphs; a paragraph spoken by someone present names him, so the page can light his portrait. */
  text: Para[];
  /** A letter or a printed paper, drawn as paper (model 3). */
  paper?: Paper;
  /** The question and its choices, numbered as the terminal numbers them. */
  question?: string;
  choices?: { n: number; label: string; advice?: { who: string; words: string }[] }[];
  /** What the captain knows was remembered by the choice just made (model 5). */
  noted?: string[];
  /** "2 of 4", for a run of pages. */
  of?: { at: number; count: number };
  /** The footer the terminal prints: "(Enter to go on; papers to read your papers.)". */
  prompt: string;
}
type Para = { who?: string; words: string };
```

**The terminal's rendering.** `sceneLines(frame)` turns a frame into lines. In the first step it must give exactly
the lines the flow prints today, so the career's transcript tests pass unchanged and the golden hashes do not move.
The lines are still wrapped to the terminal, still numbered, and still ended by the same prompts.

**How it reaches the page.** The flow hands back the frame with its lines (`FlowResult` gains `frame?: SceneFrame`).
The server sends it on the deck's channel, `/pov`, as its own message, `{ type: "scene", frame }`, as the chart frame
is sent. A level beginning clears it. The page must stay connected between levels; step S2 checks this, since today
the page is greeted afresh at each level.

**What never goes in it.** Any regard, standing, spirits, favour or money figure other than an account in pounds,
which is how accounts were kept. A test walks every frame the career demo produces and fails on a field that holds
a hidden value.

### 2. The page: ashore, a mode of the deck page

**Where it sits.** The deck page already has two modes: on deck (the 3D quarterdeck) and below (the chart). This adds
a third, **ashore**, shown whenever the career flow is open. It replaces the whole picture, as going below does. The
order line stays at the foot of the page, because typing `papers` or a number must still work, and the officers'
words panel folds away. When the flow hands over a level, the page goes on deck.

Why the same page and not a new one: the player keeps one window for the whole game; the connection, the fonts and
the paper palette are already there; and the god view stays the UAT's window on truth, as now.

**The layout of a plate**, from the back forward:

1. **The backdrop:** the place, at its time of day and in its weather. An image if one exists, otherwise the
   typographic plate of section "Before any image exists".
2. **The frame:** a plain engraved border, the period's ruled margin, with the place and date in small capitals at
   its head ("THE BARBICAN, PLYMOUTH. JANUARY 1797"), as a print's title sits under it.
3. **The people present,** as portraits along the side or foot of the picture. The one speaking is lit; the others
   are dimmed. Before portraits exist they are silhouettes (section "Before any image exists").
4. **The text,** in a panel of paper over the lower part of the picture, set in a book type. Narration is in the
   captain's voice, in the second person as the scenes are written now. Speech carries the speaker's name in small
   capitals the first time he speaks on a plate.
5. **The choices,** when the plate asks a question: cards on the paper, numbered, each the captain's words or the
   gist of them. A choice that carries the officers' advice has a small "Ask" beside the question (model 5).

**Moving through it.**

- **Go on:** Enter, the space bar, a click on the paper, or the right arrow. Each sends the empty line the terminal
  sends.
- **Choose:** the number key, or a click on the card. Each sends the number.
- **History:** the up arrow, or the wheel over the text, scrolls back through everything said in this sitting, as a
  visual novel's history does. Reading back never changes anything.
- **Skip:** a "Skip" button and the `skip` line, as the intro's pages already accept. It passes pages already read,
  never a choice.
- **Papers:** a button and the P key, sending `papers` (model 4).
- **Text speed:** the words can appear at a reading pace, or all at once (the default, question 3). A click shows the
  rest of the plate at once.
- **Accessibility:** the text is real text on the page, not drawn on a canvas, so it can be enlarged, copied and read
  by a screen reader. Every letter written in a hand has a "fair copy" beside it on request, in print.

### 3. Each kind of moment

#### The level told back: the account

**What the player sees.** When a level ends, before the letters, a short run of plates tells the day back: about six
to ten moments, each a still picture with a caption in the log's voice. For the first command, for instance:

- "Daybreak. The fog thinning into banks; a sail three miles to the north-east."
- "At 7.40 the brig made out: French, and an escort." (The time as the clock said it.)
- "At 9.12 the *Vigilante* struck." (A name only if the captain knew it then or by the day's end.)
- "Killed, two; wounded, nine." (The surgeon's count, as he gave it.)

**Where the pictures come from: the deck itself.** The deck page draws its whole scene from the captain's frame.
So if the server keeps the captain's frame at each moment of note, the page can draw that moment again afterwards,
from the same quarterdeck, as a still. A soft "remembered" treatment (paper grain, a wash of colour, the edges
faded) marks it as memory and not the present. This needs no image generator at all, and it is true to the fog of
war, since the kept frame holds only what the captain could see.

**Choosing the moments** (`src/present/moments.ts`, pure). The session already sees every game event and every line
the officers speak. A small table gives each kind of event a weight: a sail first sighted, a ship identified, the
first broadside, a mast falling, a ship striking, our people killed or wounded, a boarding, the ship aground, the
passengers landed. The moments of the day are the heaviest, kept at least a few minutes of game time apart, at most
ten. The session keeps each with its game time, its words and the captain's frame at that instant. A replay of the
command log makes the same moments, so the account is part of what `--replay` reproduces.

**Then the letters.** After the moments: the captain's letter of proceedings as a letter (today the clerk writes it;
section "Three more scenes" proposes the captain composing it), then the admiral's answer as a letter, then the
*Gazette* if it is printed.

**In the terminal** the account is its captions, one line each, under the heading "THE DAY", before the letter, as
the day's end prints its report now.

#### A letter, read as a letter

A letter in 1796 was a folded sheet, not put in an envelope: written on one side, folded into a packet, sealed with
wax or a wafer, and addressed on the blank outside. The person receiving it paid the postage, by the sheet, which is
why people wrote small and sometimes wrote a second time across the first lines ("crossing"). (Regency letter
writing, Jane Austen's House; Victorian Web, "The Post".)

**What the player sees:**

1. **The cover:** the folded packet on a surface of the place where it is read (the cabin table, the inn's settle).
   The address in the sender's hand: "To Captain Darrow, His Majesty's Sloop Pelican, Plymouth Dock". "On His
   Majesty's Service" on an official letter. The seal: red wax with an anchor for the Admiralty's office, an
   admiral's arms in black wax, a plain wafer for a tradesman, a cheap seal for home.
2. **Opening it:** a click breaks the seal and unfolds the sheet.
3. **The sheet:** the letter in its hand. Long letters scroll within the sheet. A crossed letter from home shows its
   cross-writing, with the fair copy one key away.
4. **Where it is read:** the backdrop behind the sheet is the place, dimmed. The user's own example, "reading the
   letter in a pub near the water", is a backdrop of an inn's parlour on the quay with the sheet laid over it.

**The hands**, each an open-licensed font kept in the repository (no font fetched from the web at play time):

- **Print** (the commission's form, the *Gazette*, the Admiralty's orders as printed forms): a type cut in the
  period's manner, such as the IM Fell types (SIL Open Font Licence), with the blanks filled in by a clerk's hand.
- **A clerk's round hand** (official letters, the Port Admiral, the Admiralty's Secretary, the captain's own clerk).
- **A gentleman's running hand** (admirals writing privately, patrons, d'Auvergne).
- **A plainer, slower hand** (the prize agent's counting-house, a master's report).
- **An unschooled hand** (a seaman's petition written by a messmate, with its spellings).
- **A home hand** (his mother or sister, crossed).

Each font's licence is checked when it is chosen; legibility comes first, and every hand has its fair copy.

**The data.** `Letter` (career.ts) gains optional fields: `kind` ("official", "private", "printed", "home"),
`hand`, `seal`, and `cover` (the address as written). Letters already kept are shown in a default hand by their
sender.

#### A scene in a place, with people in it

**What the player sees:** the backdrop of the place at its hour (the waterside inn at evening, the admiral's great
cabin by lamplight, the sloop's own cabin with the stern windows), the people present as portraits, and the text
below. When a man speaks, his portrait lights and his name heads his words.

**How a scene's people are named.** Beat lines today are paragraphs of prose with the speech inside them. The scene
scripts gain an optional speaker on a paragraph (`{ who: "first-lieutenant", words: ... }`), so the page knows whose
portrait to light. Existing scenes keep working with none; their speakers are added as each is touched.

#### A decision with weight

Every choice in a scene is committed. Some carry more than others, and the page marks those in the fiction, never
with a gauge:

- **The plate slows.** The backdrop darkens a little, the people present all look at the captain, and the question
  stands alone on the paper before the choices appear.
- **The stakes are said when the captain would know them**, in the words of someone present: "He'll not ask you
  twice, sir." "Sir George's captain wants an answer by Saturday's post." When the captain could not know a cost, it
  is not said. That is the fun rule that consequences are told (`the-full-game.md`, rule 5) applied at the moment of
  choosing: he is told what he would be told.
- **Advice, if he asks.** Officers present can be asked what they think (model 5), as the clan's advisors are in
  *King of Dragon Pass*.
- **What was remembered.** After the choice, a short note in the captain's hand in the margin, only when he would
  plainly know it: "Mr Ashby will not forget this." "Mr Brockwell dines with the officers of the yard." (Question 4.)

A decision has no undo. The history shows what was chosen; the reload after an ended career, which exists, is the
only way back.

#### The months between: the interval

Between missions, months pass unplayed (`the-pelican-chapter.md`, section E, way 2: "Seven weeks of convoy to the
Downs and back; nothing seen"). The interval plate is the chart of the Channel, drawn by the chart page's engraved
style, with her cruise pencilled across it and the dates of the months written along the track, in the manner of
*80 Days*'s inked route. A line or two from her log goes under it. It is where "the story owns his luck": the
routine is shown, and the missions are the few weeks of action in it.

### 4. The papers, as a writing case

The papers' words are already written (`papers.ts`). On the page they become a writing case opened on the cabin
table, with its sections as its compartments:

- **His commission:** the commission itself, as the printed form with his name in the clerk's hand.
- **Letters:** bundled by correspondent and tied, newest on top. Each opens as a letter.
- **Accounts:** a page of his account book in pounds, shillings and pence.
- **The people he knows:** a commonplace book, a page for each person, with the portrait or silhouette, the line the
  papers give now, and the captain's own notes on what that person wants and knows of him (model 5). In words only.
- **The ship:** her establishment and fittings, with a drawing of her in profile from her shape (`src/ship/shape.ts`).

`papers` typed anywhere opens it, as now, and Escape or `papers` again closes it.

### 5. Characters and relationships

#### Who recurs

The career keeps two kinds of person now: the ship's people (`Person`, by role) and the people ashore
(`Acquaintance`, by id). The recurring cast this design expects, all invented except the historical people already
used (d'Auvergne, Pellew):

- **Aboard:** the first lieutenant (Mr Ashby), the second (Mr Lisle), the master (Mr Penhallow), the surgeon (Mr
  Rennie), the purser, the boatswain, the gunner, the coxswain (Brand), and a captain's clerk (new, below). The
  surgeon is "the friend" of `ships-company.md`, section 8: the one man who speaks frankly whatever his regard.
- **Ashore:** the admiral (Sir Edmund Carrow) and his secretary (new: the man who decides which letters reach the
  admiral first); the prize agent (Mr Pratt); patrons and enemies by background (Lord Hatherleigh, Mr Fenwick, Sir
  Rowland Thorpe, Mr Van Hoorn); the contractor (Mr Brockwell); the passengers of mission 2.
- **Family,** by background: the Somerset rector and his wife for the parson's son; Viscount Harland and an elder
  brother for the peer's; the Bristol house for the merchant's. Each writes between missions (question 15).
- **Rivals:** a commander of the same seniority on the same station, whose sloop is given the cruises he wanted, and
  who is a person, not only a grudge.
- **His former officers:** a man who leaves the ship (advanced, removed or killed) stays in the career, with where he
  is now. The worked example below is the first.

#### What is kept for each person

The project's rule is few hidden numbers, each told in words. So this adds one number at most and otherwise only
facts:

- **Regard** (exists): how he stands with the captain.
- **His wants** (new): one or two aims, each a short tag with words, such as "advancement", "a quiet berth near his
  family", "prize money", "his nephew's career", "the beef contract renewed". Wants are what a negotiation works on.
- **What he knows of the captain** (new): facts he holds, each with its cause, such as "you let the beef pass", "you
  fired a warning gun under French colours", "you took a share of the people's prize tickets". What a person knows
  is what he can use, repeat or hold over the captain.
- **Promises** (new, kept as ledger entries of a new kind, `promised`): what the captain promised him, and whether it
  was kept. **Trust is not a second number.** It is the record of promises kept and broken, which the papers tell
  ("You promised him your interest with Sir Edmund, and have not yet been able to use it").
- **Where he is and what he is** (new for people who move): his rank and post now ("third lieutenant of the
  *Ramillies*"), so that letters can come from him and later scenes can find him.
- **His portrait and his voice** (new, for writers and later for any voice given by a model): the portrait's id, and
  a line on how he speaks ("Devon vowels he does not trouble to hide; says 'sir' at the end of every sentence when he
  disagrees").
- **Threads** (new, on the career): an open matter with a person that a later scene will pick up. Each has who, what
  kind ("promise", "favour asked", "offer outstanding", "a debt to be paid"), when it was opened, and when it falls
  due if it does. Threads are how a choice in one interval reaches a scene in another.

The save goes up one version (to 4, unless another change has taken that number first), with a migration that
gives every person no wants, no knowledge and no threads.

#### How it is shown: words only

- **The papers' line** for each person, from regard and the ledger, as now, with his wants and what he knows written
  in the commonplace book as the captain's own notes: "Wants a ship of the line. Knows you let the beef pass."
- **The face.** A portrait's mood (warm, plain, cool, grave, angry) is chosen from regard and the moment. It is a
  person's face, which a captain could read, not a number. (Question 6.)
- **How he speaks to the captain.** Variants of a line by regard, as the flagship's greeting already has by outcome.
- **What others say of him,** and of the captain to him.

#### How a conversation works

A conversation is a scene: beats, each a page and perhaps a question. What makes it a conversation rather than a
menu:

- **Choices are approaches as well as lines.** Some choices are what the captain says; others are how he says it
  ("Put it to him plainly", "Make it an order"). The label is always the captain's own words or the gist of them,
  in period English.
- **What is offered depends on what he has.** A choice appears only if the captain could make it: an offer of his
  interest with the admiral needs that interest; an appeal to old service needs a shared past. This is the
  *King of Dragon Pass* lesson: the options themselves tell the player where he stands, without a number.
- **The other person decides by coded rules.** Each negotiation has a small rule, written in code and tested: his
  wants, his regard, what the captain offers or threatens, and what he knows. The same state gives the same answer.
  There are no dice in conversations (question 10): the player should be able to reason about a person, and a
  reload should not change a man's mind.
- **Stakes stated or not:** as for any decision with weight (above), said when the captain would know them.
- **Advice:** before a weighty choice, "Ask" gives a line from each officer present, by his skill (is the advice
  sound?) and his candour (does he say what he thinks?). The surgeon always says what he thinks. Both are already
  modelled for the officers at sea (`the-ships-company-plan.md`, model 6; the rapport filter of `ships-company.md`,
  section 3).

**Jev and the model.** Coded text and coded rules first, playable offline, as every scene is now. Two later
possibilities, both for the user's word:

- **Free text read by Jev** into the choices already offered: the player types what he would say, Jev picks the
  nearest choice, and the captain is asked "You mean to tell him to go, sir?" before it counts. Jev only ever chooses
  among the coded choices; it never invents an outcome. Its answers are recorded fixtures in tests, as for orders.
  (Question 11.)
- **Voices by the model:** the model tier is frozen behind `--model` (T148), and paid. Rewriting a coded line in a
  character's voice would be gated the same way and never on by default.

#### How relationships pay off

Each payoff is something the career layer or the sea game already has, reached through a person:

- **Letters:** a former officer writes with news from the fleet, and sometimes with intelligence ("Sir George has the
  Irish station; he asked me who should have the inshore frigates").
- **Favours asked:** a person with regard and an obligation can be asked for something: a fitting, a man, marines lent,
  a word to the Admiralty. Asking spends the obligation and some regard, as "interest is spent as well as earned"
  (`the-full-game.md`, pillar 3).
- **Intercession:** at a court martial or a court of inquiry, a friend who speaks for him changes the verdict's words,
  and sometimes its outcome.
- **Doors opened:** a friend at an admiral's elbow changes what the captain is offered next: the active cruise rather
  than the convoy.
- **At sea:** a former officer in command of a ship of the same squadron is a consort who answers signals readily and
  comes when called; an enemy's favourite is the rival sent to poach his cruising ground (`the-full-game.md`,
  decided 6).
- **Enemies act** as already designed: slower yards, frozen prize money, a promotion opposed. Each told, each with a
  cause the player can find.

### 6. Which scenes come between missions: storylets

Today the mission graph names the scenes that follow each mission, in order (`MISSIONS`, `route`). That works for
scenes every career must have (the summons, the orders). It does not scale to scenes that should come only to some
careers: a grudge acting, a promise falling due, a former officer's letter.

**Proposed:** the route keeps its fixed scenes and gains *interval* slots. At an interval the flow picks from a pool
of storylets (`src/exercise/storylets.ts`). Each storylet has:

- **a condition** read from the career: who is in it, his regard, the ledger, a thread, the date, the outcome of the
  last mission;
- **a priority**, so a thread falling due comes before a letter from home;
- **once or repeatable.**

The flow shows at most two or three per interval, by priority, ties broken by the career's seed. The choice is a pure
function of the career, so a test can name exactly which storylets a given career meets. Failbetter's warning applies:
storylets are poor at things that must happen in order, so anything ordered stays a fixed scene of the route.

## Backdrops and portraits

### Before any image exists: period ephemera

Everything must be built and played first with no image, and it should look finished, not like a placeholder. The
period gives us a cheap and true look:

- **Paper:** each plate is a sheet of laid paper (a faint grain of chain lines) drawn by the page itself.
- **Type:** the book type for narration, the engraved capitals for the place and date, the hands for letters.
- **Silhouettes for people.** Cut-paper profiles in black were the period's own cheap portrait, made in their
  thousands in the 1790s. A silhouette per character, cut from a simple profile drawing, is a real period object,
  costs nothing to make, and keeps a face's mood out of it until portraits exist.
- **Printed ephemera as backdrops:** a trade card for the prize agent's office, an inn's sign over its name, the
  Admiralty's printed form, a column of the *Gazette*, a playbill on the wall of the Barbican. Each set in type.
- **The chart for the sea:** the interval and any scene at sea use the chart page's engraved coastline.
- **The deck's own pictures** for the level's account (model 3).

A second source to consider before generating anything: **public-domain period prints.** The Yale Center for British
Art offers nearly seventy thousand images of public-domain works, which "you may download and use ... for any
purpose", and its collection is rich in marine and topographic prints of the 1790s. Real views of Plymouth Sound,
the Hamoaze or Portsmouth Point by artists of the period would be truer than any generated picture. They come in the
styles and sizes they come in, so they would serve some places and not others. (Question 7.)

### The style, if images are generated

One style for every backdrop, so the slideshow reads as one book:

- **Aquatint and watercolour wash,** in the manner of the topographic and marine prints of about 1790 to 1810: soft
  washes over fine line, a limited palette of greys, blues and ochres, skies that take half the sheet.
- **In the manner of the period, never of a living artist.** The prompts name the medium, the period and the subject,
  not any painter's name.
- **No text in the picture.** Signs, names and papers are set by the page in type over the picture, so that they are
  legible and correct.
- **A style bible** kept in the repository: the preamble every prompt begins with, ten reference images approved by
  the user, and a list of faults to reject (anachronisms: wrong rigs, steam, modern faces; text; frames drawn in).

### The library of backdrops

Keyed by **place, light and weather**, with fallbacks, so that not every combination needs a picture:

- **Place:** each place a scene can be set in has an id (`barbican-inn`, `flagship-cabin`, `pelican-cabin`,
  `hamoaze`, `cawsand-bay`, `gorey`, `mont-orgueil-room`, `admiralty-waiting-room`, `rectory-parlour`, and so on).
- **Light:** dawn, day, evening, night, candle (indoors after dark).
- **Weather:** fair, overcast, rain, fog, gale, where it shows (outdoors and through windows).
- **The resolver,** `backdropFor(place, light, weather)`, a pure function: the exact picture if it exists, else the
  same place in the nearest light, else the same place in any weather, else the typographic plate. A test runs every
  scene the career can reach and checks each resolves to something.
- **Variety without chance:** where two pictures would serve equally, the choice is a pure function of the scene and
  the career's seed, never of the world's random numbers.

**A first library for chapter 1**, as an ESTIMATE of the work: about fifteen places (Plymouth's quays and an inn,
the dockyard, Cawsand Bay, the flagship's cabin, the Pelican's cabin and deck at anchor, Gorey, Mont Orgueil, the
Breton cove at night, three homes for the backgrounds, the Admiralty in London, a prize agent's office), at two to four
lights and weathers each: about forty to fifty pictures.

### Portraits for recurring characters

- **A character sheet in the repository** for each: age, build, face, hair, his coat by the uniform of the year, and
  his character line. The 1795 pattern is the rule for officers: a commander wore one plain epaulette on the left
  shoulder (Royal Museums Greenwich, research guide U1); what lieutenants wore in 1796 is to be checked before any
  lieutenant is drawn.
- **One reference portrait first,** approved by the user, then each mood (warm, plain, cool, grave, angry) made from
  it with the generator's image-editing mode, which takes the reference as an input image. Consistency comes from
  editing one approved face, not from describing it five times.
- **Bust length, three-quarter view, a plain ground,** so that portraits can be placed over any backdrop.
- **Ageing** across a career of nine years: a second reference later, if the user wants it.
- **The captain is never shown** (question 9). The deck is his eyes; the scenes are in his voice. Showing him would
  give the player a face that is not his own.
- **Historical people** (d'Auvergne, Pellew): from a public-domain period portrait as the reference, or a silhouette
  only (question 8).

### Prompts, files and the script

- **Prompts kept in the repository,** one file per picture under `assets/scenes/prompts/`: its id, the place or person,
  light and weather, the full prompt, the model and size, the date made, what it cost, and who approved it. The
  generator gives no guaranteed way to make the same picture twice, so **the picture file is the artifact** and the
  prompt is its provenance.
- **A manifest** (`assets/scenes/manifest.json`): every picture with its key and a hash of its file. A test checks
  that every entry has its file and its hash, and that every key the resolver needs is either present or falls back.
- **The script** (`scripts/scene-images.ts`): reads the prompts not yet made, calls the image API, writes the file,
  the manifest entry and the cost. It runs only with `LIVE_IMAGES=1` and a key read from the environment or the
  gitignored credentials folder, as the paid Jev runs do. It is never run by a test and never at play time.
- **Format:** WebP at 1536 by 1024 for backdrops, about 200 to 400 KB each; portraits smaller. The page loads a
  picture only when its plate is shown.

### Cost and licensing: questions for the user

- **Cost (ESTIMATE).** OpenAI's model page gives about $0.25 a picture at 1536 by 1024 in high quality for its
  `gpt-image-1` model; newer models exist and the price is to be checked when the run is approved. Fifty backdrops
  and twelve characters at five moods is about 110 pictures. With three tries for each kept picture, about 330
  generations, or roughly $80 to $90. A style trial of ten pictures first costs a few dollars. (Question 7.)
- **Who owns the pictures.** OpenAI's terms assign to the user whatever rights OpenAI has in the output, and warn that
  the output may not be unique. The terms in force are to be read when the run is approved.
- **Copyright.** The US Copyright Office's report of 29 January 2025 says that material generated by prompts alone is
  not copyrightable: "prompts alone do not provide sufficient human control". So the game's generated pictures could
  be copied by anyone. The game's text, code and arrangement remain the user's.
- **Disclosure.** Steam has asked since January 2024 that a game disclose pre-generated AI content that players see,
  and revised the form in January 2026 to cover content "consumed by players". If the game is ever sold, the pictures
  are disclosed.
- **Alternatives** for the user to weigh: public-domain prints for places, a commissioned illustrator for the
  portraits (consistency and ownership both), or silhouettes for good.
- **Repository size.** About 110 pictures at 300 KB is about 35 MB. Kept in the repository as plain files, or in Git
  LFS, or in a separate assets repository (question 7).

## The user's worked example: the first lieutenant's offer

### The period behind it

- **Lieutenants were appointed by the Admiralty, not by their captain.** A captain could not appoint an officer
  himself (`the-ships-company-plan.md`, section 8). But a captain's word mattered: an admiral asking for a lieutenant
  would ask whether his captain could spare him, and a captain could write that the service of his ship required him.
- **The surest road to promotion ran under an admiral's flag.** Basil Hall, a lieutenant of the period: "an officer's
  chance of promotion ... is very small, unless he either gets actually into the flag-ship, or occupies a place on the
  Admiral's list of protégés ... By far the most advantageous method ... is to get, if possible, directly under the
  shadow of the flag itself" (*Fragments of Voyages and Travels*, 1831; the repository's copy). A place in a flagship,
  even as a junior lieutenant, was worth more than first lieutenant of a sloop.
- **The other road was an action.** "The first lieutenants engaged in all the late victories had in general been
  created masters or commanders" (Lord Howick to the Commons, 1806), and a first lieutenant named in his captain's
  printed letter had the best chance of a step (`first-command-setting.md`, section 5). So keeping a first lieutenant
  can be a promise of his step, if the sloop fights and the letter names him.
- **Patronage ran both ways.** Officers rose by "interest", the regard of those above them, and a captain's own
  officers were his *followers*: they went with him when they could, and as they rose, his interest rose with them.
  Most patrons promoted on merit, and officers promoted through family ties to the Admiralty fought better
  afterwards, not worse (Voth and Xu, 2020, in `career-and-interest.md`). Pellew wrote of his officers as "faithful,
  and attached Companions, grown from boys to manhood under him" (`followers-and-luck.md`).
- **Seniority decided who was first lieutenant.** In a ship with two lieutenants, the senior by the date of his
  commission was the first. A new lieutenant senior to Mr Lisle would come aboard as first lieutenant over him.
- **A patron's death stalled his protégés,** as Nelson's death stalled Pasco's (`career-and-interest.md`). An ally is
  never a sure thing.

The game's position, told in the fiction: **a good captain of the period brought his officers on.** A captain who
stood in his officers' light was spoken of for it, and found the able young men went elsewhere.

### When it comes

**January 1797, at Plymouth,** after mission 3 ("The fleet is out"), in the refit after the winter. In the seven-mission
chapter proposed in `the-pelican-chapter.md` that is the middle of the chapter, which leaves time for every branch to
pay off before post rank. It is a fixed scene of the route in every career (question 12), with its variants by what
the career holds.

**The offer.** Rear-Admiral Sir George Lydford (invented), hoisting his flag in the *Ramillies*, 74 (a real ship of
the Channel Fleet, her 1797 year rewritten as the Pelican's was; her service that year to be checked), has a vacancy
for a lieutenant in his flagship. His flag captain, Captain Hugh Pendarves (invented), writes privately to Mr Ashby:
Sir George will ask their Lordships for him, if his captain can spare him.

**Why Sir George knows his name** (the variant line), by what the career holds:

- Mr Ashby was named in a gazetted letter of the captain's: "Sir George read your letter in the *Gazette*, sir, and
  my name in it."
- Not named, but the Pelican was spoken of in the service (the particular service's esteem): "Sir Edmund's flag
  lieutenant mentioned the Pelican to him."
- Neither: "Captain Pendarves and I were midshipmen together in the *Culloden*. He has not forgotten me, it seems."

### The beats

**Plate 1. A word, sir.** *The Pelican's cabin, Hamoaze, January 1797. Day, overcast, rain on the stern windows.*
Present: Mr Ashby.

> Mr Ashby asks if he may have a word, and when you nod he does not sit. He has a letter in his hand, and he has
> plainly read it a good many times.
>
> ASHBY: "I've had a letter from Captain Pendarves of the *Ramillies*, sir. Sir George Lydford's flag captain. Sir George
> has a vacancy in the flagship, and he'll ask their Lordships for me, if you can spare me." He stops, and goes on,
> rather fast. "I'll not pretend it isn't what I've wanted, sir. Eleven years at sea and four a lieutenant, and the
> flagship's the road to a step, everybody knows it. But I'd not go behind your back, and I'd not go at all if you said
> she couldn't do without me. So I'm asking you, sir. What would you have me do?"
>
> The rain runs down the windows. Captain Pendarves, he adds, wants an answer by Saturday's post.

The stakes said in the scene (the captain would know them): the post goes on Saturday; Mr Ashby has asked his leave,
and will abide by it.

**Plate 2, optional. Advice.** "Ask" before answering gives a line from each officer the captain sends for. Each is
in his own voice:

- **The surgeon** (always frank): "He'll stay if you ask him, I think. He's that kind of man. Whether you should ask
  him is another matter. What would you have given, at his age, for a flagship?"
- **The master** (a coasting man, careful): "He knows the ship, sir, and the people know him. A new man takes a
  commission to learn either."
- **Mr Lisle** (eager, and junior; only if his regard is 1 or more, else he keeps his counsel): "I'd go, sir, if it were
  me. But I suppose it isn't my place to say so."

**Plate 3. The answer.** The question: "What do you tell him?" The choices, each offered only if the captain can make
it:

1. **"Go, and go with my blessing. I'll write to Captain Pendarves myself."** Always offered.
2. **"Stay, and I'll see you get your step from this ship. I'll press Sir Edmund for you, and name you in my next
   letter."** Offered always; how far Mr Ashby believes it depends on the captain's interest (below).
3. **"Stay for the ship's sake. The people would take it hard."** Offered only if the people's spirits are good or
   better, and Mr Ashby's regard is 1 or more: an appeal he would feel.
4. **"I cannot spare you while she is under sailing orders. I'll write to Captain Pendarves to say so."** Always
   offered: the block.
5. **"Let me think on it."** Always offered. Saturday's post goes without an answer.

**Plate 4. What follows,** by the choice. Each in brief, with what it writes.

**1. Released generously.**

- *Now.* Mr Ashby's face changes. "Thank you, sir. I'll not forget it." A sub-choice follows: what the captain writes to
  Captain Pendarves. "Warmly, of everything he has done in her" (Mr Ashby's regard +2 in all, an `owes-him` entry:
  "you let him go to the flagship with your blessing, and wrote warmly of him") or "Plainly: that he is a sound officer"
  (regard +1 and the same entry, more coolly worded).
- *The wardroom watches.* Mr Lisle and the master see a captain who lets his officers rise: each +1. Mr Lisle's next
  offer, when it comes, will remember this.
- *The cost aboard.* The ship loses the officer who has kept her for two years. Who replaces him is a further choice
  (below, "The replacement").
- *Later.* A thread opens, "Mr Ashby's rise". Within the year Sir George makes him his flag lieutenant (the admiral's
  own aide, chosen by him, and in the period usually promoted at the next occasion). A letter from him comes at a
  later interval with news of the fleet. When Sir George is given a command (the Irish station in 1798, in the
  proposed chapter), Mr Ashby is at his elbow, and what the captain is offered changes: the inshore cruise rather than
  convoy work. By chapter 2 he is a commander, and may command a sloop in the same squadron: a consort at sea who comes
  when signalled. If Sir George dies or falls from favour, the thread says so, and the ally rises more slowly.
- *Told, not scored.* The next time the captain meets Sir Edmund: "I hear you let Ashby go to Lydford. Good. A captain
  who stands in his officers' light soon has none worth the name." The papers: "Mr Robert Ashby, flag lieutenant to
  Rear-Admiral Sir George Lydford: speaks warmly of you. He is obliged to you: you let him go to the flagship with your
  blessing."

**2. Kept, with a promise of his step.**

- *How far he believes it,* by the captain's interest with Sir Edmund:
  - **Sir Edmund's regard 1 or more:** he believes it. He stays, glad to: regard +1. A thread opens, a `promised`
    entry: "you promised him his step from the Pelican".
  - **Regard 0 or less:** he stays because he was asked, and knows how little the promise is worth: regard -1, and the
    same promise entry. The surgeon's frankness, later: "He knows you've no more interest with Sir Edmund than he has,
    sir."
- *The promise is kept* if, within the next two missions, the captain names him in a letter that is gazetted, or spends
  an obligation with Sir Edmund for his step. Then Mr Ashby is made commander from the Pelican, the most devoted
  follower the career can hold: regard +2, and he asks, years later, to serve under the captain again if a place offers.
  It is the best outcome, and it takes a fight and a letter.
- *The promise is broken* if the two missions pass without either. Then: regard -2, a grudge, "you kept him from the
  flagship with a promise you did not keep", and he asks to be superseded at the next refit, which the captain cannot
  refuse twice.

**3. Kept for the ship's sake.** Offered only where it would move him. He stays: regard unchanged, the people's
spirits +1 (they hear of it, as the lower deck hears everything). No promise is made, so none can be broken. But the
offer is not renewed, and a thread notes that he gave up the flagship. If his regard later falls to 0, the papers
say so: "He gave up the flagship for the ship's sake, and sometimes thinks of it."

**4. Blocked.**

- *Now.* "Aye aye, sir." Nothing more. His regard -2, a grudge: "you would not let him go to the flagship". The
  wardroom sees it: Mr Lisle and the master -1 each.
- *What Sir George does.* An admiral's request usually prevailed, and the game says so. Unless the sloop is truly under
  orders for a particular service at that moment (a fact the career holds), Sir George writes to the Admiralty himself.
  A month later Mr Ashby's commission to the *Ramillies* arrives with a note from the Admiralty's Secretary: "Their
  Lordships are not aware of any reason why Lieutenant Ashby should not be removed." He goes, with his grudge, and Sir
  Edmund's regard falls by 1 when he hears of it. If the sloop is under such orders, Sir George fills the place with
  another man, and Mr Ashby stays, serving "because he must".
- *Later.* Mr Ashby rises anyway, more slowly, and remembers. At a later interval the captain may meet him again, cool,
  in a position to help or not.

**5. Put off.** Saturday's post goes without an answer. Captain Pendarves fills the vacancy with another officer. Mr
Ashby stays, and says nothing: regard -1, and the papers note "he was offered the flagship, and you did not answer in
time". The cost of indecision is real and small, and it is said.

### The replacement

**Settled otherwise by the user, 2026-12-24 (T216):** the captain chooses between moving Mr Lisle up and taking a new man over him; the new man is below Mr Ashby in skill, and no enemy. The three candidates below are kept for the record.

When Mr Ashby goes, the Admiralty appoints a lieutenant. Who he is decides whether Mr Lisle becomes first lieutenant,
because the senior by commission is first. The captain chooses:

1. **Take the Admiralty's man.** Mr Nicholas Treffry (invented), lieutenant of 1789, thirty-four, a sound seaman
   passed over and soured by it. Senior to Mr Lisle, he comes aboard as first lieutenant. His skill is good and his
   first regard cool (skill +1, regard -1): a taut hand who will report the ship fully and doubt the captain until the
   captain proves himself. His style colours the aboard scenes that follow (his advice at the next defaulter).
2. **Ask Sir Edmund for a junior man of his own following,** so that Mr Lisle becomes first. Offered if Sir Edmund's
   regard is 1 or more, or the captain holds an obligation from him. It spends the obligation, or 1 of regard. Mr
   Lisle, made first lieutenant at twenty-two, is grateful (regard +1) and green (his skill is the first lieutenant's
   work now, at -1). The new second lieutenant comes from Sir Edmund's flagship and is the admiral's man in the
   wardroom.
3. **For a peer's son only: Lord Hatherleigh's candidate.** The Honourable Charles Wendover (invented), twenty-three, a
   younger son of Lord Coldharbour, with interest of his own. Senior to Mr Lisle by a month. He defers to a peer's son
   and would not to a parson's, which is why only the peer's son is offered him. Skill -1, regard +1, and a patron's
   obligation: Lord Hatherleigh is pleased (+1), and the next favour asked of him costs more.

These read the officers' skills (`the-ships-company-plan.md`, K6), so the next mission at sea feels the change: a
slower brief, fewer of the first lieutenant's offers, or a fuller one. That is the cost of releasing a good officer, and
the game makes it real so that the generous choice is a choice.

### What each path is worth, side by side

Written as a list for comparison. None of it is shown to the player; it is what the design intends him to feel.

- **Released generously:** the cost now is a weaker or stranger first lieutenant for a mission or two. The gain now is
  the wardroom's regard. Later, the strongest ally the chapter offers, at an admiral's elbow.
- **Kept with a promise:** no cost now. Later, either the most devoted follower or a broken promise and a grudge. It
  is the gambler's choice, and it is won at sea.
- **Kept for the ship:** no cost now, a little of the people's spirits gained. Later, nothing gained, and a small
  regret.
- **Blocked:** the cost now is his regard and the wardroom's. Later, he usually goes anyway, with a grudge, and the
  Admiralty's rebuke. The period's answer to a captain who blocks.
- **Put off:** a small loss of regard, and nothing gained.

### In the terminal

```
A WORD, SIR  (The Pelican's cabin, Hamoaze, January 1797)

Mr Ashby asks if he may have a word, and when you nod he does not sit. ...

1. Go, and go with my blessing. I'll write to Captain Pendarves myself.
2. Stay, and I'll see you get your step from this ship. I'll press Sir Edmund for you, and name you in
     my next letter.
3. Stay for the ship's sake. The people would take it hard.
4. I cannot spare you while she is under sailing orders. I'll write to Captain Pendarves to say so.
5. Let me think on it.

(Choose 1 to 5; ask to hear your officers; papers to read your papers.)
```

`ask` is a new word at a question with advice, as `papers` and `skip` are words of the flow now.

## Three more scenes with real decisions

### A. The prize agent: the money, the people's tickets, and whom to trust

**Where and when:** Mr Pratt's counting-house on the Barbican, Plymouth, after a mission whose prizes have been
condemned (the first command's, paid in about the spring of 1797; the court took months). Present: Mr Pratt, and his
new clerk.

**The period:** an agent took 2 per cent at home, held the money for months or years, lent against it, and could fail,
leaving the captains who trusted him the losers. Seamen often sold their prize tickets on the quay "at a large
discount". Alexander Davison, Nelson's agent, was convicted of fraud in 1809. (`career-and-interest.md`, "Prize
agents".)

**The beats:**

1. **The account.** Mr Pratt lays it out: the gross, the flag's eighth, the agency, the captain's share, in pounds,
   shillings and pence, set as an account on the paper. An account is in pounds, so it is shown.
2. **The people's tickets.** "The crimps on the quay are buying your people's tickets at a third of their value, sir.
   I could buy them myself at a half, which is a kindness to the men, and a small profit to us both." Choices:
   - **Forbid it, and have him pay the people in full on the capstan head as the money comes.** The people's spirits
     +1 (treatment: kindness); Mr Pratt -1. The crimps are cheated of their trade, which nobody minds.
   - **Let him buy at a half, taking nothing yourself.** No change aboard; the people get something now.
   - **Let him buy, and take the share he offers.** Money now (ESTIMATE, a few pounds a man). Mr Pratt now *knows*
     something of the captain: "you took a share of your people's prize tickets". It sits in his knowledge, quiet,
     until something brings it out.
3. **Where the money is kept.** "I can hold it for you at four per cent, sir, or remit it to London." Choices: leave it
   with him (his regard +1, and the interest), or have it sent to his father's bankers (safe, his regard -1).

**The hidden fact.** Whether Mr Pratt is sound is drawn once, from the career's seed, when this scene is first played,
and kept. It is foreshadowed, never stated: a sound agent's office is plain; an unsound one's has a new carriage at the
door, a second clerk, and talk of a venture in Jamaica rum. A reader of the scene can notice.

**Later.** If he is unsound, a letter in 1798: Mr Pratt has failed, and his creditors will receive six shillings and
eightpence in the pound. Money left with him is mostly lost; the people's money too, if he held it, and they know whose
agent he was. If the captain took a share of the tickets, the commissioners examining Mr Pratt's books find it, and it
becomes a stain: "a share of his own people's prize tickets". If he is sound, the money left with him earns, and he
becomes a friend who lends in hard times.

### B. The letter to the admiral, composed by choices

**Where and when:** the Pelican's cabin, the evening after any mission, before the admiral's answer. Present: the
captain's clerk, Mr Amos Kitto (invented; a clerk was one of a captain's own followers), with his draft from the log.

**Why it matters.** The letter of proceedings was the captain's account of himself. Printed in the *Gazette*, it made
names; the officers named in it had the best chance of promotion; and a letter that left out what others later told was
remembered. (`first-command-setting.md`, section 5, "The letter and the Gazette".) Today the clerk writes it and the
captain only reads it.

**The beats**, each a paragraph of the letter chosen, the letter building on the paper as he chooses:

1. **How the action is told.** "Plainly, as the service writes" (Sir Edmund's taste); "Fully, every move of it"
   (likelier printed in full, and a rival who was there reads that he did less); "Modestly, the credit to the people"
   (the people's spirits +1 if it is printed).
2. **Whom to name,** up to two of: the first lieutenant, the second, the master, the surgeon, a midshipman, a named
   hand if there is one. Each named man: regard +1, and his step likelier (this is what brings Mr Ashby's offer). A
   letter that names everyone praises nobody: naming more than two makes the letter "too full of praise" in Sir
   Edmund's answer, and nobody's step comes from it.
3. **The fault, if there was one** (a boat lost, an escort let go, a gun fired under French colours): "Tell it, and
   take it on yourself", or "Leave it out". Left out, it comes out later if anyone outside the ship saw it (another
   King's ship, a released prisoner, the French newspapers), or if an officer who knows it has regard -1 or less and
   writes home. A rule written in code, so the same career always has the same result. Come out, it is a stain: "a
   letter that told less than the truth", and Sir Edmund's regard -2.
4. **Whether to ask for anything.** "Ask nothing" (Sir Edmund's +1, as at the flagship now) or "Recommend the first
   lieutenant for promotion" (his step likelier still, Sir Edmund's regard spent if it is granted).

**What the player sees:** the clerk's draft on the left in the clerk's hand, the captain's letter growing on the right
as each paragraph is chosen, then signed. The finished letter is kept in his papers and is what the admiral answers.

**In the terminal:** each paragraph's choices numbered, then the letter printed whole, as the day's end prints it now.

### C. A pressed man's petition

**Where and when:** the Pelican's cabin, Cawsand Bay, spring 1797, after men were pressed from a homeward coaster in
the Channel (a mission's event or an interval's). Present: the first lieutenant, and the man.

**The period:** a protection against the press was a paper that "was but little regarded" (Smyth, 1867). Owners whose
protected men were taken petitioned the Admiralty, went to law, or complained to their member of Parliament.
(`career-and-interest.md`, "Impressment and protections".) A pressed man was often offered the bounty to enter as a
volunteer, which the research note is to confirm before this scene is written.

**The beats:**

1. **The petition,** read as a letter in an unschooled hand, written for him by a messmate: John Polglaze of
   Mevagissey (invented), mate of a Fowey coaster, with a wife and three children, and a protection as mate that the
   press officer did not look at. With it, a letter from his owner in Fowey, in a counting-house hand.
2. **The first lieutenant's view:** a prime seaman, the ship short-handed, and the press is the press.
3. **The choice:**
   - **Discharge him and send him home.** The ship is one prime seaman short. The owner is obliged (`owes-him`), and
     is a Fowey shipowner, whose pilots and news of the coast are worth having later. The people see a fair captain:
     spirits +1 (treatment: conduct).
   - **Keep him.** The owner petitions the Admiralty. Because the protection is in order, a month later an Admiralty
     order discharges him anyway, with a sharp note, and the owner holds a grudge. The man, meanwhile, is sullen; a
     deserter at the next liberty, if liberty is given.
   - **Offer him the bounty to enter as a volunteer.** He accepts if the ship's name among seamen is good: the people's
     spirits 1 or more, or the ship known as lucky with prizes. Then he is a willing prime seaman, the owner is told
     he volunteered, and nobody holds a grudge. If he refuses, the choice comes back without this offer.

What it teaches: the captain's name on the lower deck is a resource ashore, and justice to one man is seen by all.

### A fourth, in outline: a midshipman's family

Two letters by the same post, for the one berth a sloop has for a young gentleman: a widow's son, the son of the
captain's own first captain, with nothing but that claim; and the nephew of a man of interest (Sir Edmund's secretary,
or a patron's client). Take one, the other, or both, the second at the captain's own expense for his keep. The boy
taken becomes a named midshipman aboard and, years on, a follower. Which boy proves able is a hidden fact drawn from
the career's seed, foreshadowed in the letters and in the boy's first weeks.

## The build in steps

Each step is test-first, lands green, and keeps the terminal transcripts working. Each comes with its help topic and
player guide page (`src/cli/help.ts`, `docs/player/career.md`), the handoff log's entry and the decision log's.

- **S1. The scene frame, with no visible change.** `src/present/scene-frame.ts` and `sceneLines`. The flow builds a
  frame for every page it shows and prints `sceneLines(frame)`.
  - Tests: every existing career test passes unchanged, byte for byte (`test/cli/career-demo.test.ts`,
    `career-flow.test.ts`, `play-career.test.ts` and the rest); the golden hashes are unchanged; a unit test for each
    frame kind; the test that no frame of the career demo holds a hidden value.
- **S2. The deck page ashore, typographic.** The `scene` message on `/pov`; the ashore mode in `tools/deck`; plates for
  pages, letters (as plain paper for now), beats, choices, the ending and the papers; going on, choosing, history,
  skip; the page connected between levels. No images, no portraits, no new content.
  - Tests: a browser test (`DECK_E2E=1`, `./scripts/test.sh deck`) plays the career demo's scenes from the page: the
    background, the name, the letters, the dockyard and the flagship, by clicks and keys. It checks each plate's text
    and choices against the frame, and that the career saved is the same as the terminal demo's. Pictures saved at
    each plate (`DECK_SHOTS`).
- **S3. Letters as letters.** The hands as bundled fonts with their licences; the cover, the seal and the unfolding;
  the *Gazette* as a printed column; the fair copy. `Letter` gains `kind`, `hand`, `seal`, `cover`, with every letter
  the game writes given them.
  - Tests: each letter the career keeps renders as a frame with its hand and seal; old saves' letters fall back to a
    default; a browser test opens a letter and shows its fair copy.
- **S4. The level told back.** `src/present/moments.ts` chooses the day's moments from events and officers' words; the
  session keeps each with the captain's frame; the account plates at a level's end draw them again as stills with the
  "remembered" treatment; then the letter and the answer.
  - Tests: the first command's demo makes the expected moments; a replay makes the same; the frame kept at a moment
    passes the captain frame's no-truth test; `golden check` shows the game unchanged; a browser test draws one moment.
- **S5. People present.** Speakers on paragraphs; silhouettes for each recurring character; the people present on a
  plate, lit when speaking, with a mood word from regard; the commonplace book in the papers. The save's new fields
  (wants, knows, where, portrait, voice, threads, `promised`), with the migration.
  - Tests: the migration from the current version; the mood word by bands; no number in the frame.
- **S6. Weight, advice and the interval.** Weighty choices marked; `ask` and the officers' advice by skill and candour;
  the remembered notes; the interval plate on the chart with its pencilled cruise.
  - Tests: advice lines from a career built to each regard and skill; notes written only when the rule says the
    captain knows; the interval plate's track for the summer of 1796.
- **S7. Storylets and the first lieutenant's offer.** The storylet pool and its selection; the offer as a fixed scene
  after mission 3 with every branch, the replacement, the threads (his rise, the promise) and their payoffs in later
  letters.
  - Tests: a demo per branch (released, promised and kept, promised and broken, blocked, put off), each written as the
    plan says; the storylet selection for fixed careers; the papers' lines for each.
- **S8. The letter composed by choices.** The clerk, the four paragraphs, the fault that comes out, the named officers'
  steps. It replaces the clerk's letter at each mission's end.
  - Tests: the first command's demo letter composed both ways; a fault left out and found; the gazetted letter's
    named officer meeting the offer's first variant.
- **S9. The prize agent and the pressed man.** Each its own landing, with its research checked first (the bounty to a
  pressed man).
  - Tests: each branch's effects; the agent's soundness drawn from the career seed and the same on reload; the failure
    letter.
- **S10. Pictures (paid, after the user's approval).** The style bible; the trial of ten; the script, the prompts and
  the manifest; the resolver and its fallbacks; the page loading a picture when one exists, the typographic plate
  otherwise. Portraits after backdrops.
  - Tests: the manifest's files and hashes; every reachable scene resolves; the page with and without pictures draws
    the same text (browser test).

S1 to S3 together are the smallest thing the user asked for: the letters and scenes that exist, on the deck page, not
a scroll. S4 is the slideshow of the level. S5 to S9 are the RPG. S10 is the pictures, and needs nothing else to wait
for it.

## Decided here (for the user to overrule)

1. **The design's name for a screen is a plate,** and for the page's mode **ashore**, even when the scene is aboard.
2. **The frame is built by the flow and printed by `sceneLines`**, so the terminal and the page cannot disagree.
3. **The level's account uses the deck's own drawing of kept frames,** not generated pictures, so it is true to what
   the captain saw and costs nothing.
4. **The worked example's people:** Rear-Admiral Sir George Lydford, Captain Hugh Pendarves, Mr Nicholas Treffry, the
   Honourable Charles Wendover (son of Lord Coldharbour), Mr Amos Kitto, John Polglaze: all invented. The *Ramillies*
   is real; her 1797 service is to be checked before the scene is written.
5. **All sums and regard steps in the examples are ESTIMATE,** to tune in UAT as the career frame's were.

## Questions for the user

In rounds of three or four, for the consultant's interview. Each has a recommended default.

**Round 1: the presentation**

1. **Where the scenes live.** The deck page, as a third mode beside on deck and below (recommended); or a page of their
   own.
2. **The first build.** S1 to S3 first, the existing scenes and letters on the deck page with no new content and no
   pictures (recommended); or wait and build them with the first pictures.
3. **Going back and reading speed.** A history the player can scroll back through, and no undo of a choice
   (recommended); or a visual novel's rollback. And text shown all at once by default, with a reading pace as an option
   (recommended).
4. **"He will remember this."** A note in the captain's hand when he would plainly know it (recommended); never; or
   after every choice that wrote something.

**Round 2: pictures**

5. **The level's account.** The deck's own picture of each moment, drawn again as a memory (recommended); generated
   pictures; or the chart alone.
6. **Faces by regard.** A portrait's look (warm, cool, grave) follows how the person stands with the captain
   (recommended: a face is words in another form); or always the same face.
7. **Images: whether, how and where kept.**
   - Whether: a paid style trial of ten pictures (a few dollars) before any library (recommended), then about 110
     pictures for chapter 1 (ESTIMATE $80 to $90).
   - How: generated in one style; or public-domain period prints for places (the Yale Center for British Art) and
     generated portraits; or a commissioned illustrator for portraits.
   - Where: plain files in the repository at about 35 MB (recommended); Git LFS; or a separate assets repository.
   - And whether you accept that generated pictures are not copyrightable and would be disclosed on any store page.
8. **Historical people's portraits** (d'Auvergne, Pellew): made from a public-domain period portrait as the reference
   (recommended); or silhouettes only.
9. **The captain himself.** Never shown (recommended); or shown in scenes from behind or in part.

**Round 3: people and conversations**

10. **Chance in conversations.** None: people decide by coded rules from what is known, so the player can reason about
    them and a reload changes nothing (recommended); or some dice, drawn from the career's seed.
11. **Free text in scenes.** Later, read by Jev into the choices already offered, and asked back before it counts
    (recommended); or numbered choices for good.
12. **The first lieutenant's offer.** In January 1797 after mission 3, in every career (recommended); or only in
    careers where he was named in a gazetted letter. And may the captain block it, with the Admiralty overruling him
    unless the sloop is under particular orders (recommended)?
13. **The replacement.** The three choices above: the Admiralty's man senior to Mr Lisle, a junior man by Sir Edmund's
    favour so that Mr Lisle is first, or (a peer's son only) Lord Hatherleigh's candidate (recommended); or the
    Admiralty's man only.

**Round 4: what fills the intervals**

14. **Storylets between missions,** chosen by conditions on the career (recommended), beside the fixed scenes; or
    fixed scenes only.
15. **Letters from home** in chapter 1: one at most each interval, by background, sometimes with a request (money for
    a sister's marriage, a cousin's son for a midshipman's berth) (recommended); or none until later.
16. **Which of the three further scenes first:** the letter composed by choices (recommended, since it feeds the first
    lieutenant's offer and every mission's end), the prize agent, or the pressed man.

## Where it follows from

- `the-career-frame.md`: the career save, the flow, the scenes, the papers.
- `the-full-game.md`: pillar 3 (standing, told not shown), pillar 4 (patrons and enemies on real mechanisms), section 8
  (interludes), the fun rules.
- `ships-company.md`: rapport and its filter, the friend, named hands, scenes, named NPCs.
- `the-ships-company-plan.md`: the officers' skills (K6) and the first promotions (K8), which the replacement reads.
- `the-pelican-chapter.md`: the seven-mission chapter, the followers, and how the story owns his luck.
- `the-captains-view.md` and `the-chart-table.md`: the deck page, its frames and its modes.
- `docs/references/career-and-interest.md`, `followers-and-luck.md`, `first-command-setting.md`: the period.

## Sources

Period:

- Basil Hall, *Fragments of Voyages and Travels* (1831), "Bid farewell to the Leander": the repository's copy,
  `docs/references/sources/hall-1831-fragments-of-voyages.txt`.
- Hansard, HC Deb 28 April 1806 (Lord Howick on first lieutenants promoted), as quoted in
  `docs/references/first-command-setting.md`.
- Voth and Xu, "Patronage for Productivity: Selection and Performance in the Age of Sail", CEPR DP13963 (2020),
  [repec.cepr.org](https://repec.cepr.org/repec/cpr/ceprdp/DP13963.pdf), as read in `career-and-interest.md`.
- Pellew and Spencer's letters of 1799, in Parkinson, *Edward Pellew* (1934), as read in `followers-and-luck.md`.
- Nelson's Navy, "Patronage and Promotion" (unsourced page; a patron's death stalling a protégé),
  [nelsonsnavy.co.uk](https://nelsonsnavy.co.uk/patronage.html).
- Royal Museums Greenwich, research guide U1, uniforms (the 1795 epaulettes),
  [rmg.co.uk](https://www.rmg.co.uk/collections/research-guides/research-guide-u1-uniforms-national-maritime-museum-collection).
- Letters folded, sealed and paid for by the receiver: Jane Austen's House, "Regency letter writing",
  [janeausten.co.uk](https://janeausten.co.uk/blogs/home-and-hearth/regency-letter-writing); Victorian Web, "The Post",
  [victorianweb.org](https://victorianweb.org/previctorian/letters/post.html).
- Portsmouth's naval inns (the George on the High Street; the Fountain, the Blue Posts and the Star and Garter):
  History in Portsmouth, [historyinportsmouth.co.uk](https://historyinportsmouth.co.uk/opp/high-street-east/hs30-georgehotel.htm).
  Plymouth Dock's inns are listed in the Universal Directory of 1791 without their places
  ([chrisrobinson.co.uk](https://chrisrobinson.co.uk/?p=3750)); the game's inn on the Barbican stays the Fountain, as
  `interlude.ts` already has it, to be checked.
- HMS *Ramillies* (1785), [Wikipedia](https://en.wikipedia.org/wiki/HMS_Ramillies_(1785)): a 74 of the Channel Fleet at
  the First of June, 1794. Her 1797 service not yet found.

Narrative games:

- Ren'Py: saving, loading and rollback, and the tutorial's preferences (history, skip, auto-forward),
  [sources.debian.org](https://sources.debian.org/data/main/r/renpy/6.17.6-1.1/doc/save_load_rollback.html),
  [tutorial](https://sources.debian.org/src/renpy/8.3.4%2Bdfsg-6/tutorial/game/tutorial_playing.rpy).
- *80 Days*: "IF at 50, 2014: 80 Days", [if50.substack.com](https://if50.substack.com/p/2014-80-days); Game Developer,
  "Threats, luggage and mild peril: designing 80 Days",
  [gamedeveloper.com](https://gamedeveloper.com/design/threats-luggage-and-mild-peril-designing-i-80-days-i-).
- Quality-based narrative and storylets: Emily Short, "Beyond Branching",
  [emshort.blog](https://emshort.blog/2016/04/12/beyond-branching-quality-based-and-salience-based-narrative-structures/);
  Failbetter, "Echo Bazaar narrative structures, part two",
  [failbettergames.com](https://www.failbettergames.com/echo-bazaar-narrative-structures-part-two); Failbetter on
  *Sunless Sea*'s log book, [failbettergames.com](https://www.failbettergames.com/news/diving-into-the-ui-and-control-scheme-of-sunless-sea-zubmariner-edition).
- *Pentiment*'s hands: PC Gamer, "How Pentiment's hand-crafted fonts give pen and ink a voice",
  [pcgamer.com](https://www.pcgamer.com/how-pentiments-hand-crafted-fonts-give-pen-and-ink-a-voice); Lettermatic,
  [lettermatic.com](https://lettermatic.com/custom/pentiment).
- *Disco Elysium*'s red and white checks: Indie Graze interview, [indiegraze.com](https://www.indiegraze.com/?p=231).
- *Citizen Sleeper*'s clocks and dice: Game Developer, "How Citizen Sleeper was inspired by tabletop RPGs and gig work",
  [gamedeveloper.com](https://www.gamedeveloper.com/business/how-citizen-sleeper-was-inspired-by-tabletop-rpgs-and-gig-work).
- *King of Dragon Pass*'s advisors: Six Ages blog, [blog.sixages.com](https://blog.sixages.com/?p=714).

Images and licences:

- OpenAI, GPT Image 1 model page (price per picture),
  [developers.openai.com](https://developers.openai.com/api/docs/models/gpt-image-1).
- OpenAI terms of use (output assigned to the user), [openai.com](https://openai.com/policies/terms-of-use/).
- US Copyright Office, "Copyright and Artificial Intelligence, Part 2: Copyrightability" (29 January 2025),
  [copyright.gov](https://www.copyright.gov/newsnet/2025/1060.html).
- Steam's disclosure of AI-generated content: The Register, 10 January 2024,
  [theregister.com](https://www.theregister.com/2024/01/10/developers_steam_ai/); PC Gamer on the January 2026
  revision, [pcgamer.com](https://www.pcgamer.com/software/ai/steam-updates-ai-disclosure-form-to-specify-that-its-focused-on-ai-generated-content-that-is-consumed-by-players-not-efficiency-tools-used-behind-the-scenes/).
- Yale Center for British Art, using images of works in the public domain,
  [britishart.yale.edu](https://britishart.yale.edu/terms/imaging/unrestricted).
