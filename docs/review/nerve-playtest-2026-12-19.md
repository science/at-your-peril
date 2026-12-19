# The people's nerve, played: an agent playtest (2026-12-19)

Session 21 ran this playtest on the coordinator's direction. It played the first command three times with `--nerve`, through `play.ts`, a move at a time, as a player would play it: the player's own orders, answering the officers, and asking "how are the people?" at the moments that mattered.

Each game used real damage and the escorts fighting together. The crew's temper was set with the new UAT option `--company quality,belief`, described below.

## The three games

1. **An ordinary crew** (seed 3).
   - The fight went straight at the *Vigilante*, then at the *Furet*. Both struck by 09:31. The sloop was raked several times, and the master offered each turn out of it.
   - The after guns flagged at 09:08, when the first casualties were reported. No crew broke.
   - Asked at quarters, the first lieutenant said: "The after guns are flagging. The rest are standing to it."
2. **A poor crew** (`--company -2,0`, seed 3).
   - The after guns flagged at 09:29. The forward guns and those in the waist followed two minutes later. By 09:40 everything had flagged: the marines, the sail trimmers and every place of guns.
   - The captain was struck down at 11:57, and in the same minute the forward guns broke ("Men leaving the forward guns for the hatchways, sir!"). A minute later the *Furet* struck, and the forward guns ran below.
   - Asked from the cockpit, the answer came up by a midshipman, as ce's wounded captain has it.
   - Won.
3. **A poor crew under a hated captain** (`--company -2,-3`, seed 5).
   - Before the fight the first lieutenant said: "A raw company, sir: too many landsmen and drafts from the receiving ship... There's muttering on the lower deck, sir. They are sullen, and I would not count on them in a hot action."
   - The fight was against the *Furet* first. From 09:06 the crews broke one place after another:
     - the guns in the waist, at 09:06 and again at 09:13;
     - the forward guns, at 09:12 and 09:15;
     - the after guns, at 09:24.
   - Every place of guns had gone below by 09:25. The *Furet* struck all the same.
   - Then the *Vigilante* came down. At 12:44 her boarders mustered and the marines and sail trimmers gave way. The first lieutenant said: "The people are looking aft, sir. They'll not stand much more." She laid the sloop aboard and took her: nineteen killed and sixty-three wounded.

## Can a player tell what is happening from the words alone?

**Mostly yes.** The sequence reads clearly:
- flagging ("they're slow in serving them");
- breaking ("Men leaving the forward guns for the hatchways, sir!");
- broken ("They're running below, sir! The forward guns are silent.");
- the end ("The people are looking aft").

The guns falling silent is said outright, and it shows: fewer guns bear, and the officer's crew reports name guns that cannot be worked. "How are the people?" gives a fair picture at a glance.

**What to do is missing, until K3.** A player who hears "Men leaving the guns in the waist for the hatchways" tries something. In game 3 these were all answered "I don't understand, sir":
- "lay the hatches";
- "send Mr Lisle to the guns in the waist";
- "give them a cheer";
- "drive them back to their guns".

The help says the remedies come next, but at that moment the player has no way to act. This is K3's to answer (ce, being built). Those four phrasings are worth adding to K3's lexicon lines.

## Faults found and mended here (landed with this review)

1. **The marines and the trimmers were worded as gunners.**
   - "The men at the forward guns, the guns in the waist and the marines are flagging, sir: they're slow in serving them."
   - "Men leaving the marines and the sail trimmers for the hatchways, sir!"

   Each kind of group now has its own words:
   - the marines "are flagging too" and "are giving way";
   - the trimmers leave "the waist thinning", and once gone, "the braces are short-handed".
2. **A place was told flagging over and over.** "The forward guns" were told flagging each time another crew there flagged. A place is now told flagging once.
3. **A second break at the same place was told as if it were the first.** It is now "More men leaving the guns in the waist for the hatchways, sir!", and "More of the forward guns are silent."
4. **"How are the people?" named one place twice.** It said "The forward guns have gone below, sir. The forward guns, the guns in the waist ... are flagging." Each place is now named once, by its worst state.
5. **The answer lacked "sir", and spoke of "the rest" when no rest was standing.**
   - It now says "They're all flagging, sir, at every quarter." when all are flagging.
   - When all have gone below, it says "Every quarter has gone below, sir. Only a handful stand by the guns, and they are looking aft."
   - A crew still leaving is "Men are leaving the X", not yet "gone below".
6. **After "beat the retreat", the answer still gave the quarters report.** It now answers of the company once she is no longer at quarters.
7. **`boardOrdered` refused with nerve off** whenever a ship's groups had been marked broken (4b's note). It now always allows boarding with nerve off.
8. **The god view's nerve panel listed raw group ids** ("upper-1 broken 0% (20% at work)", eleven of them) under "company -4".
   - It now lists places as the officers name them, with how many crews are in each state and the lowest nerve there: "forward guns: 3 broken (low 0%)".
   - It names the company's band: "a poor company (-4)".
   - The frame gains `place` for each group, and `band`.

One limit on this check: `play.ts`'s pictures show the chart, not the side panels, so I checked the panel by its frame data and its code, not by eye.

## A new UAT option

`--company quality,belief` sets our company's temper: 0 is ordinary, and the range is about -3 to +3. It works for `npm start` and for `play.ts new`, and it is kept in the command log's header. Before this, only the career's spirits set the crew's belief, and nothing set its quality.

Examples:
- `npm start first-command -- --nerve --company -2,-3`
- `npx tsx src/cli/play.ts new first-command --nerve --damage real --company -2,0`

## Found, not mended: for the user or for others

(Items 1, 2 and 4 are now built on the coordinator's defaults, behind `--nerve`, for the user to overrule: an enemy
beaten lifts every group and rallies the broken; out of action ten minutes, the strain of losses passes off over an
hour; flagging trimmers slow the braces, and the marines' flagging is not reported. The plan's "After the agent
playtest" says how. Question 3 is the user's.)

1. **A victory does not lift the people.** After both escorts struck, the ordinary crew's after guns were still "flagging" in the answer an hour later. The research has prizes and victories lifting a crew. Proposed: an enemy striking to us is a lift to every group, as large as a shock is a fall.
2. **Flagging trimmers and marines do nothing.** They are reported as flagging, and the report is true, but nothing slows. Only gun crews flag to effect (slower to serve and lay). Proposed: either the trimmers' braces work slower when they flag, or the officer does not report it until they break.
3. **The letter and the court martial do not know the people broke.** In game 3 every quarter ran below, yet the letter says "The sloop was fought while she could be", and the court finds she "was defended as long as she could be". In 1808 the *Carnation*'s court hanged one man and transported thirty-two. This is K5's matter (the treatment ledger), and the user should decide how hard the career punishes a crew that ran.
4. **The people do not recover between fights.** In game 3 every place of guns had gone below by 09:25. The *Vigilante* fight came three hours later, and they were all still below. Jolts fade over five minutes, but losses stay. That fits a crew that has bled, but a player gets no chance to rally them before the next action without K3. K3's remedies, or a rally when the enemy is beaten (item 1), would answer it.
5. **For ce (the wounded captain), not nerve:**
   - The cockpit's echo reads "Your order, sir: how are the people?." with both a question mark and a full stop.
   - After the captain was struck down, the master said "You have the ship, sir: she steers N by W." That is addressed to a captain who is below.
6. **Not nerve, found on the way:**
   - "The Vigilante will bear on our larboard side in a minute, sir." was said twice in the same minute (game 1, 09:01).
   - Answering "yes" to the master's "Shall we clew up the main topgallant?" ended his station-keeping on the *Furet* ("I leave off keeping station on Furet: you have the ship, sir").

## Questions for the user

1. Should victory lift the people (found 1)? Recommended: yes, an enemy striking to us lifts every group by about a shock's size.
2. Flagging trimmers: slow the braces, or say nothing until they break (found 2)? Recommended: slow the braces by the same factor as the guns, so the report means something.
3. How hard should the career treat a crew that ran below (found 3)? Recommended: the court martial names it and the career records a stain, but the captain is acquitted when he was struck down or most of his officers had fallen, as the courts of the period did.
