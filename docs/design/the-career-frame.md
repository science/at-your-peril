# The career frame: missions in order, the skip, standing, and scenes between missions

Status: **built, CF1 to CF7** (ticket T73, the user's interview of 2026-12-16; "As built" at the end). Phase 0 of mission 2
(`a-particular-service.md`, "Is it too big") and step 2 of the roadmap by missions
(`the-full-game.md`, "The roadmap, reorganised by missions"). The choices the user has not made are
in "Decided here", for the user to overrule.

## What it builds

The first command is today a level with a career save beside it: the save keeps the captain's name,
his ship and people, the actions gazetted and the stains, and the day is written into it when it
ends. Nothing follows the day. This plan makes the career a chain:

1. **The missions in order.** A mission graph says what follows each outcome of a mission. The first
   command's outcomes route to mission 2, *A particular service*, through the interlude scenes, or
   end the career. Mission 2 is a placeholder until it is built: the career waits there.
2. **The skip.** A mission tried honestly once may be skipped, and counts as par: the par letter, no
   accolades, nothing better.
3. **Standing,** kept in the career save and never shown as a number: his name with each person who
   matters, his money, his social status, his stature as a seaman, and a ledger of obligations and
   grudges with their causes. An inspect command shows the numbers for UAT.
4. **The background** chosen when a career begins: a parson's son, a peer's younger son, or a
   merchant's son. It sets his first social status, money, patrons and enemies.
5. **The career page,** his papers: letters, accounts, the people he knows with a line each on how
   they stand.
6. **Scenes between missions,** coded and offline, played in the REPL as the intro pages are: the
   letters after the first command, the dockyard at Plymouth, and the
   admiral's summons to the flagship in its variants by outcome, ending with the Admiralty's orders
   to proceed to Jersey.

Out of scope here: mission 2 itself, d'Auvergne's briefing at Jersey (mission 2's), prize money's
sums (still left at nothing, as the overnight record says), the officers' skills, and the language
model's voices in scenes (roadmap milestone 4).

## The models

### The career save, version 2 (`src/exercise/career.ts`)

Kept as now: the name, rank, seniority, ship, the ship's people, the money owed and paid, the
actions gazetted, the stains and the record of deeds. Added:

- **`background`:** `"parson" | "peer" | "merchant"`.
- **`standing`:** `{ social, seamanship }`, two small whole numbers (0 is ordinary, from about -3 to
  +3). Social status is his birth and connections; seamanship stature is what the service and his
  people have seen him do (`the-full-game.md`, section 6). Hidden.
- **`ashore`:** the people ashore who matter, each `{ id, name, short, who, regard }`: `who` is a
  line on what he is ("Commander-in-Chief in the Channel Soundings"), `regard` a small whole number
  (hidden) for how he stands with the captain. The admiral, Sir Edmund Carrow, is in every career;
  patrons and enemies come from the background and from what he does.
- **`regard`** on each of the ship's people (`Person.regard`), the same scale: his name with his
  officers.
- **`ledger`:** obligations and grudges, each `{ who, kind, cause, when }`. `kind` is `"he-owes"`
  (he has asked a favour or taken a loan), `"owes-him"` (he has done someone a service) or
  `"grudge"` (someone holds a harm against him). The cause is a sentence the papers can tell.
- **`money`:** `{ owed, paid, private, debt }`: prize and head money as now, his private means (an
  allowance or capital, by background), and what he owes.
- **`fittings`:** what the ship has been given beyond her establishment (the marines lent from the flagship). The boat that the dockyard gave was cut on 2026-12-29 (T279); an old save that has one loads without it.
- **`letters`:** the letters kept for his papers, `{ date, from, to, lines }`: the day's letter and
  the admiral's answer, the prize agent's, the Admiralty's orders.
- **`missions`:** for each mission begun, `{ attempts, honest, outcome?, skipped? }`.
- **`path`:** the steps still before him, in order: a mission's id or a scene's id. Its head is
  where the career stands.
- **`ended`:** why the career ended, if it has; and **`checkpoint`**, the career as it stood when
  the mission at the head of the path was first begun, for playing it again after an ending (the
  user's "death ... with a reload", decided 8, taken for dismissal too).

`CAREER_VERSION` goes to 2. `migrateCareer` brings a version 1 save up: the parson's son (it chose
none), the admiral at ordinary regard, standing ordinary, an empty ledger, and the first command
counted from what the save holds (an action gazetted, a stain, or deeds of the first command mean it
was played; nothing means it was not).

### The mission graph (`src/exercise/missions.ts`)

- **`MISSIONS`:** each mission's id, title, the level that plays it (null while unbuilt) and
  `route(outcome)`: the steps that follow. Branches fold back (`the-full-game.md`, section 7): the
  outcome chooses the scenes' variants and what is written, not a different map.
- **The first command's outcomes** (`firstCommandOutcome(world)`), from its verdict:
  - `distinguished`: par, with two merchants or more taken and a light loss (under a tenth of her
    people killed and wounded).
  - `gazetted`: par.
  - `driven-off`: an escort beaten or engaged, the rest escaped; merchants taken or not.
  - `prize-hunter`: merchants taken and the escorts never engaged (no shot of ours struck either):
    the stain the plan named (`the-first-command.md`, "Outcomes").
  - `empty`: nothing struck, nothing taken. **Not passed:** the gate (below).
  - `lost`: the sloop taken after a fight; acquitted at the court martial, the career goes on.
  - `dismissed`: taken without a fight. The career ends.
  - `superseded`: fired under false colours. The career ends.
  - `skipped`: counted as par.
- **Its route:** every passing outcome leads to the scenes `letters`, `dockyard` and `flagship`,
  then mission 2. `empty` leaves the first command at the head of the path. `dismissed` and
  `superseded` end the career.
- **The gate:** the user's direction, "the game doesn't progress if it was failed: you have to retry
  mission #1 and win it, or ... skip". A mission's outcomes say which pass.

### The skip and the honest attempt

**One honest attempt** is a game of the mission's level, begun as the career's step, that either
reached the day's end (any end), or was played for 30 minutes of game time before it was quit. A
game quit sooner is not counted. After an honest attempt that did not pass, or ended the career, the
player may play it again or skip it. The skip writes what par would: the par letter (the admiral's
answer to a par day), the action gazetted, standing as par moves it; and nothing better. The letter
says plainly that it stands for the day.

**In mission 2 a landing lost is skipped by itself** (the user, 2026-12-30; `landingSkipped`, `service.ts`). It is taken for an ordinary
good night: the four landed on the 28th, nobody hurt, and by the pilot's channel sixty-four soldiers aboard (`ORDINARY_NIGHT`). The
week and the pickup are still to be played, and they decide the mission's outcome. The pickup lost and skipped passes over the whole mission as before, and
the offer now says so. A landing is never offered for skipping before it is lost, for a night left unfinished counts as no attempt.

### Standing moved by outcomes (`src/exercise/standing.ts`)

One table per mission of what each outcome writes. For the first command (ESTIMATE, to tune in
UAT):

- `distinguished`: the admiral +2, seamanship +1, the officers +1.
- `gazetted` and `skipped`: the admiral +1.
- `driven-off`: no change.
- `prize-hunter`: the admiral -1, the stain.
- `lost`: the admiral -1, seamanship -1, the stain "lost his ship".
- A heavy loss (a fifth of her people, the letter's rule): the officers -1.

Scenes move the rest.

### Scenes (`src/exercise/scenes.ts`, content in `src/exercise/interlude.ts`)

A scene is a situation, the people in it, the captain's choices, and what each choice writes
(`ships-company.md`, section 7). As data: a title, the place and date, pages of text, and at the end
a choice of two to four answers, each with its reply and its effects. Effects are plain records
applied by one pure function: regard with a person (with the cause written to the ledger when it
matters), social status, seamanship stature, money, a fitting, a letter kept. A scene's pages are
written from the career (`(c: Career) => ...`), so one scene has its variants by outcome and by
background without a second copy. Every scene ends in a choice that writes something (the full
game's pushback 7).

### The career flow (`src/cli/career-flow.ts`)

A state machine like the intro pager (`intro-pager.ts`), which it replaces: the terminal loop
(`main.ts`) passes it lines and prints what it returns. It reads the career and does the step at the
head of the path:

- a new career: the background, then the name, then the intro pages, then the first command;
- a mission with a level: its pages (the intro, for the first command), then the level;
- after a mission's level is quit: the attempt recorded, then, if the mission was not passed, the
  choice of playing it again, skipping it, or the levels;
- a scene: its pages and its choice; left in the middle, it is taken up after the last choice made in it ("A scene left", below);
- an unbuilt mission: a page saying where the career waits, and the papers;
- an ended career: the ending, with the choice of playing the mission again from its start, or
  beginning a new career.

`papers` at any of its prompts shows the career page.

### A scene left (2027-01-02)

A choice on a page is saved as it is made. The scene used to begin again at its first page when the career was next opened, and the same
choice was asked and counted again: a player could gather regard by leaving and coming back. Now `takenUpAt` (`scenes.ts`) looks in the
career's log for the choices made in the scene, and it is taken up at the page after the last of them. Nothing new is saved, so a career
left in the middle of a scene before this rule goes on in the same way. The other way, to save nothing until the scene is over, would
have needed the log read as well, for those careers, and would lose the player's choices. Two rules for a scene follow, and a test holds
them: no two of its choices have one title, and no choice comes after a scene in paintings in the same script.

A scene in paintings writes nothing until it is over, and begins again. The letter and the talk at the inn keep their place at every line.

### The menu

The first command stays a level (tests, `play.ts` and the golden hashes play it). Under "The career"
a second entry, **"Your career"**, continues it from where it stands. The first command chosen from
the menu when the career has passed it (or ended) is played for practice: the level says so, and
nothing is written to the career. `papers` at the menu shows the career page.

### The papers (`src/exercise/papers.ts`)

The career page reads like a captain's own papers, never a number of standing:

- **His commission:** name, rank, seniority, ship.
- **His name in the service:** actions gazetted; stains; a line on his seamanship as the service
  speaks of it, by stature ("not yet spoken of", "spoken of as a sound seaman", "doubted as a
  seaman").
- **Letters:** the kept letters, newest first, each in short.
- **Accounts:** prize and head money owed and paid, private means and debts, in pounds (an account
  is in pounds; standing is not).
- **The people he knows:** each person ashore and each officer, with a line from his regard and the
  ledger's causes ("Admiral Sir Edmund Carrow: thinks well of you, for the Vigilante's action";
  "Mr Elias Brockwell, victualling contractor: has not forgiven the beef you condemned").
- **The ship:** her armament and fittings.

### The inspect command, for UAT

`npx tsx src/cli/career.ts show [--save name]` prints the whole save with its numbers: standing,
each regard, the ledger, the path. Hidden values live outside a world, so the god view has nothing to
show them in; this is the UAT's window instead.

`npx tsx src/cli/career.ts log [--who carrow] [--save name]` (T214, 2026-12-24) prints where those numbers came from: every
event of the career in order, whom it moved and by how much, and whether he saw it or heard of it. With `--who`, only the
events that person knows of. It ends by checking that every regard is the sum of its causes, and names any that is not.

## Decided here (for the user to overrule)

1. **One honest attempt:** the day's end reached, or 30 minutes of game time played before quitting.
2. **The gate:** of the first command's outcomes, only `empty` (nothing struck, nothing taken) fails
   to pass. Driven off and the prize-hunter pass with cooler letters, as `a-particular-service.md`,
   "Where it follows from", has them going to mission 2.
3. **Dismissal and supersession end the career, with a reload:** the mission can be played again from
   where it began, or a new career begun. The user decided reloading for death (decided 8); it is
   taken for dismissal too, so a career is never lost to one bad day. The skip is offered after an
   ending as after any failed attempt.
4. **The sloop lost and acquitted:** the *Pelican* is retaken a fortnight later by a frigate of the
   Channel Fleet and bought back into the service, and he is given her again, so mission 2 keeps her
   and her people. The flagship scene says so.
5. **"Distinguished"** is par with two merchants or more and under a tenth of her people killed and
   wounded. It moves standing further; the refit to 24-pounders and the first lieutenant's promotion
   wait for the systems that use them.
6. **The backgrounds** (invented people on real mechanisms, `career-and-interest.md`):
   - **A parson's son:** ordinary social status, no private means, no patron and no enemy. The admiral
     knows him only from his record.
   - **A peer's younger son:** social status +2, an allowance of £200 a year (ESTIMATE), a patron
     (Lord Hatherleigh, a Lord of the Admiralty and his father's friend), and an enemy (Vice-Admiral
     Sir Rowland Thorpe, whose brother lost the county's seat to his father). Well-born officers
     defer to him; the tarpaulin master does not.
   - **A merchant's son:** social status -1 (trade), capital of £600 (ESTIMATE), a patron in the
     City (Mr Nathaniel Fenwick, member for a Cornish borough and his father's partner in the West
     India trade), the prize agent Mr Daniel Pratt as an old acquaintance, and an enemy (Mr Pieter Van
     Hoorn, of Messrs Van Hoorn of Rotterdam and London, his father's rivals, who carry French goods
     under neutral flags).
     The master, a coasting man, takes to him; the first lieutenant, a little less.
7. **The scenes' order:** the letters (Plymouth, May 1796), the dockyard (Plymouth, the summer's
   refit), the flagship (November 1796, the summons), then mission 2. The months between are told in
   a line: the summer's cruising, unplayed.
8. **The scenes' choices:**
   - **The letters:** the prize agent asks how the captain will take his money: wait for the court;
     borrow against it (money now, a debt and an obligation to the agent); or advance his people
     their share from his own purse (money gone, his people's regard up).
   - **The dockyard:** the purser shows the beef
     the victualling yard has sent: condemn it by survey (his people's regard up, a grudge from the
     contractor, Mr Elias Brockwell) or let it pass (the purser obliged, the people's regard down).
     The user made it a trade-off either way (T76): see "The beef, a trade-off (T76)" below.
   - **The flagship:** the admiral's offer, said by outcome; the captain may accept and ask nothing,
     or ask for something (marines lent and a boat's crew: granted on a warm footing and written as
     an obligation to the admiral; refused on a cool one, which costs a little regard).
9. **Where the career lives:** a "Your career" entry in the menu and the first command kept as a level
   (above); the first command played from the menu after the career has passed it is practice.
10. **Hidden values are small whole numbers** from about -3 to +3, shown only by the inspect command.
    The papers turn each into words by bands.

## Work breakdown (test-first, landing after each)

- **CF1. The save, version 2:** the new fields, the backgrounds, `migrateCareer` from version 1
  with a test of an old save, and the inspect command.
- **CF2. The mission graph and outcomes:** `MISSIONS`, `firstCommandOutcome` (with the
  prize-hunter's stain and distinguished), the standing table, the day written into the career as
  the mission's outcome and the path moved, practice when the career has passed the level.
- **CF3. The skip and the honest attempt:** an attempt counted at the day's end or on quitting after
  30 minutes; the skip writing par; the ending and the reload.
- **CF4. Scenes:** the scene model and its effects, and the career flow in the REPL (the background,
  the name, pages, choices, the skip offer, an unbuilt mission, an ending), wired into `main.ts` and
  the menu's "Your career".
- **CF5. The interlude's content:** the letters, the dockyard and the flagship, with their variants
  by outcome and background, ending at the orders for Jersey and mission 2's placeholder.
- **CF6. The papers:** the career page, `papers` at the menu and in the flow.
- **CF7. Help and the guide:** a `career` topic in `src/cli/help.ts` and `docs/player/career.md`
  (the background, the skip, the papers, the scenes); the handoff and decision logs.

## Demo script (the acceptance test, `test/cli/career-demo.test.ts`)

Played through the career flow and a level's session as a player would, offline, with a save in a
folder of its own:

1. "Your career" with no save: the background is asked. Choose 2, a peer's younger son. The name:
   Thomas Hale. Skip the pages.
2. The first command begins at seed 1. Play 35 minutes of it doing nothing useful, and quit: an
   honest attempt that did not pass. The flow offers to play it again or skip it.
3. Skip it. The par letter is kept, the action gazetted, and the path moves to the letters.
4. The letters scene: borrow against the prize money. The dockyard: condemn the beef.
   The flagship: the warm variant (par), ask for marines lent.
5. The career waits at mission 2, not yet built, with the Admiralty's orders for Jersey.
6. The papers: the letters, the accounts with the debt, Lord Hatherleigh and Sir Rowland Thorpe,
   Mr Brockwell's grudge with its cause; no number of standing anywhere on it.
7. The inspect command: the numbers the choices moved.

Beside it, the outcomes' tests: each first-command outcome from a world built to it, routed and
written as the table says, and the flagship scene's variant for each.

## As built (2026-12-16)

All seven steps are built, each landed on its own: CF1, then CF2 and CF3 together, then CF4 to CF7. Where the
build differs from the plan above, or adds to it:

- **The intro pager is gone.** `src/cli/career-flow.ts` reads the intro's pages itself, and its tests cover what
  the pager's did.
- **The merchant's enemy is one man:** Mr Pieter Van Hoorn, of Messrs Van Hoorn, so that the papers can say
  "he has not forgotten" of him.
- **The flagship's greeting by background** is a second paragraph: Lord Hatherleigh's letter for a peer's son,
  the coast's trade for a merchant's son.
- **The Admiralty's orders are kept** in his papers by every answer at the flagship, not only when the scene
  ends.
- **The menu's entry** is "Your career: where it stands, and what comes next", last in the list, with no box.
  `npm start career` opens it too.
- **A quit not counted** says so at the menu: "Not counted as an attempt on the career: the day was not done,
  and less than half an hour of it was played."
- **The lines the flow prints are wrapped** to the terminal, choices included. The demo checks every line it
  prints is 100 characters or fewer.
- **Not built:**
  - Prize money's sums: the letters scene's advance of £100 and the people's share of £60 are ESTIMATE.
  - A career begun under `--no-save`: it lives only in the flow, and is gone once the level starts.

## The beef, a trade-off (T76, built 2026-12-16)

The user accepted items 1 to 9 above, except the beef. The user: "The bad beef increases dispute on shore but
gains credit with sloop's sailors. So a trade-off: make it a little harder to refit on shore, at least at this
port but gain loyalty and morale on board; vs the opposite. The obvious choice is to prefer the men, but either
choice should be playable."

- **The save is version 3.** It adds two hidden values, each a small whole number with 0 ordinary:
  - `spirits`: the ship's company's spirits, apart from each man's regard.
  - `yards`: each dockyard's own favour. Only Plymouth's exists so far.
  - A version 2 save is brought up with both at 0, and its checkpoint with it.
- **A yard's favour** (`src/exercise/yards.ts`, `yardFavour`): the yard's own number, less one for each person
  ashore who holds a grudge against him and has friends in that yard (`Acquaintance.friendsAt`). So the yard is
  harder exactly while the grudge stands: if a later scene settles the grudge, the yard eases.
- **What the favour does,** for the refits and requests to come (`refitDays`, `requestChance`):
  - A refit takes a fifth longer for each step against him, and a fifth less for each step for him, up to two
    steps.
  - A request's chance moves 0.15 for each step, and is never below 0.05 or above 0.95.
  - Both steps are ESTIMATE.
- **Condemn it:** the people's regard +1, the company's spirits +1, and the purser -1. Mr Brockwell is met at
  -2, with friends at Plymouth, and his grudge goes in the ledger with its cause. Plymouth's favour is then -1.
- **Let it pass:** the people's regard -1, the company's spirits -1, the purser +2 and obliged, and Plymouth's
  own favour +1, written in the ledger as "you let Mr Brockwell's beef pass without a survey, and made the yard
  no trouble". The spirits fall by the user's word (T77): "they are eating rotten beef or eating less."
- **Where it shows now:**
  - The flagship scene opens with the refit's end: slow ("the squadron sails for the Black Rocks without
    her"), or quick, or nothing said when the favour is 0.
  - The papers have a section "THE DOCKYARDS" for a yard that has had to do with him: how it deals with him in
    words, why, and whose friends are there.
  - The papers open "YOUR OFFICERS AND PEOPLE" with the company's spirits in words.
  - The inspect command prints the spirits and each yard's favour, with and without the grudges.
- **The user's answers (T77):** the spirits fall when the beef is let pass; the step sizes stand; nothing settles
  a grudge yet, and amends are in `the-full-game.md`'s backlog. A yard's favour is kept per yard, so a new port
  starts fresh.

