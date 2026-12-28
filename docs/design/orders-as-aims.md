# Orders as aims: officers who see a thing done

Status: **A1 to A7 built (T247), 2026-12-27; A7, Jev as judge, is off by default and waits on the user's reading of `docs/review/officers-judged.md`. "As built" is at the end. The user's go-ahead, 2026-12-27,** with the answers at the end.

The user, of the pilot's channel: "It makes me feel like the command system is brittle and algorithmic rather than agentic and goal oriented? Can you assess the overall approach to how commands are undertaken?"

## The assessment

**The user is right.** An order passes through two halves, and they are of different quality.

- **Understanding what was said** is sound: the lexicon, then Jev, and a question back when it is unclear.
- **Carrying it out** is mostly a switch. The order is checked against what the ship and her boats are doing *at that moment*. It is then refused, or it sets something going, and it is finished with. Nobody keeps hold of what the captain wanted.

Three weaknesses follow:

1. **A refusal is trusted that ought to be checked.** The engine's orders have about fifty kinds of answer that refuse, holding 175 reasons between them. Each reads a mark set earlier ("returning", "hoisted", "in hand"), and not whether the thing is happening. "She's on her way back to us already, sir" was said three times of a boat lying still.
2. **Nobody follows up.** A recall that fails is not noticed as a failed recall. The first lieutenant's one word on it, "the cutter is overdue", came from a clock set before the captain had changed his orders.
3. **Each officer watches his own rule.** The rules that make them speak do not know what the captain is about, nor what the others have just asked.

**The same fault under six of the user's reports on one evening's game:**

- The cutter told to follow us, then recalled: never came (T246).
- Asked to heave to for the boat while the anchor was being hove up (T245).
- Hove to by order, and asked why he had given no course (T245).
- "We're not at anchor", with the anchor half way up (T245).
- "She holds, sir", eleven seconds after "she's driving" (T245).
- The line in, given to a ship standing out (T245).

**How far it goes, for the boats.** The cutter was put in each of 20 states (coming back or sent away; told nothing, to follow, heave to, steer a course or keep off; by day and by night), at three distances, and recalled. She never came in 33 cases of 60, and in none of the 33 did anybody say that the recall had failed. In three of them the midshipman reported "The cutter answers our recall, sir", and she lay where she was. All 60 come now. The other orders have not been measured so.

## What is proposed

**An order that wants an outcome leaves an aim, and an officer owns it till it is done.** "Recall the cutter" is the aim *the cutter alongside*, and it is the first lieutenant's.

- **A1. Aims kept.** Each has what is wanted, who has charge of it, when it was ordered and when it was last seen to move. They stand beside the captain's orders in `src/orders/order-book.ts`, which already tells how each order stands. A newer order about the same thing takes the older one's place.
- **A2. Judged by the world.** Each aim has one plain test: is it done, is it moving, is it stuck? For the cutter: has she our line; is she nearer than a few minutes ago? No mark set by an earlier order is asked. "Already" may be answered only when it is moving.
- **A3. The officer tries again.** When it is stuck he goes to his next means of himself, and says so in a line: hail, flags, a lantern, a gun, run down to her. An order is **quiet** or **loud**. Under a quiet one he does nothing that is heard or seen from far off (a gun, a rocket, a blue light), and with his
  quiet means used up he says so and asks. He goes loud under it only to defend his people where he cannot ask: in a boat, or ashore. An order is quiet when the captain says so ("quietly"), or when the service is (the ship darkened, a party being landed, a boat sent in by night) and the coast is not yet roused. The captain may say
  the other thing too: "fire a gun to recall her". Where the next means would break another order of the captain's, such as the course he has set, the officer asks.
- **A4. The officers ask with the aims in view.** Nobody asks a thing that would undo an aim in hand, or that the captain's last order has settled. Two officers with something to say of one aim are heard as one.
- **A5. The boats and the anchors first,** since the faults are there; then the course and sail, the guns, and the parties ashore.
- **A6. A table of every state against every order,** run as a test: the outcome is reached, or somebody says why within a few minutes. This is what finds such faults before the user does. The recall's is built (`test/orders/last-word.test.ts`).

It is coded, and needs no model: it plays the same from the same seed. The words stay the officers' own.

## What it does not do

- It does not make the officers clever about things nobody wrote down. A captain who does something wholly new still gets only what the rules know.
- A model could judge, now and then, *what is the captain about?*, and choose which matter is worth raising. That is the opposing captain's machinery turned to our own quarterdeck. It would cost a little for each question, and wants measuring first.

- **A7. Jev as judge,** after A1 to A6: where two rules of the officers pull apart, or a matter may be worth raising or not, Jev is asked what the captain is about, offline and in play. It is measured against the coded answers first, and the coded rule answers when there is no key.

## The user's answers, 2026-12-27

1. **Before the mini-games are joined:** "yes, build the orders-as-aims plan before joining the mini-games."
2. **How much an officer may do unasked:** "Officers should try to carry out orders when they are given them ... I think there are quiet orders and loud ones - if the order is classed as quiet, then the officer should avoid going loud unless necessary for defense in circumstances when he can't ask for further permission (such as on a
   cutter mission or a raid)."
3. **Jev:** "Yes - worth having Jev judge some of the decisions that officers make."

## As built (2026-12-27): A6, then A1 to A4, for boats and anchors

**What was measured.** `./scripts/test.sh orders-table` gives every order about the cutter and the anchors in every state they can be in: 616 cases, about half a minute. Before: 410 came about, 76 were refused and the captain told why, 45 ended in a question, 58 were not understood and 27 were accepted and came to nothing without a word. After: 521, 79, 16, none and none. `test/orders/order-table-boats.test.ts` and `test/anchoring/order-table-anchors.test.ts` hold it.

- **A1.** `World.kept` holds the aims (`src/orders/kept.ts`): a boat alongside, a boat doing as she was signalled, an anchor let go when its cable is bent. One for each boat and one for the anchors; a newer order takes the older one's place. A boat coming back of herself has one too, marked as nobody's order. `orders` and the page's Orders tab show the captain's own (`src/present/aims-in-hand.ts`).
- **A2.** `comingBackNow` (`src/orders/seeing-done.ts`): moving, standing by for our way, or stuck, which is no nearer by twenty metres in six minutes. "Already" is answered only of one that is moving. Stuck, the first lieutenant offers to heave to for her, or to run down to her (`boat-no-nearer`).
- **A3.** `seeDone`, each step: a hail within a cable, a lantern when it is too dark for flags, and a gun after a minute and a half if the order is not a quiet one. A boat that cannot read a signal, one to take another prize among them, stands toward us at the gun or the lantern till she can. What wants her alongside first (hoist in, veer astern) recalls her and is done when she comes. An anchor ordered let go before its cable was bent is let go when it is.
- **Quiet** (`src/orders/loudness.ts`): the captain's "quietly"; the ship darkened by night; a landing service not ended, or a boat gone in on one; the patrol's and the cliff's nights; and, decided here, false colours with a convoy in sight of us. Loud again once our people know that the coast or the convoy has the alarm (`knownRoused`; until 2026-12-27 any alarm did it, known or not).
- **A4.** No offer of sail with a recall unanswered, an anchor waiting for its cable, or a slipped cable being fetched. A boat told to lie to is not said to be waiting for a recall. The master's question about our way stands for the first lieutenant's remark on it. Told no to the gun, the midshipman leaves a minute before the next thing.
- **No level played by the golden check moved:** none of them has an order that was stuck.

- **A5, the helm and sail, the guns, the shore party.** The same table for them (`test/support/order-table-ship.ts`; 284 cases, held by `test/orders/order-table-ship.test.ts` and `order-table-guns.test.ts`) showed little broken, and only that was mended. A speed ordered as she lay hove to was taken and never made: the master fills her away first. A course, a turn or a speed ordered with no way on her, in a calm or under bare poles, was taken without a word: he says what stands in the way. "Fire at her rigging" was not understood: it is an aim, and an aim given with nothing told to fire now says so. No aims are kept for these: the master's own orders (`ours().order`, `sailOrder`) are kept until done already.

**The whole table now:** 900 cases, 727 done, 109 told why not, 64 asked, none unheard, none silent.

**Left of A5, written down and not mended:**

- **"Fire as they bear" with the guns not run out is still answered with a question,** "Shall I run out the starboard guns?" (25 of the 64 that ask are the guns). That was settled on 2026-12-07 (`decisions.md`). By the user's answer 2 he would run them out and fire. It is the user's to say.
- "Tack" with no way on her offers to wear, and in a calm or under bare poles that will not come about either.
- "Belay the landing", the boat on her way in, answers "There's nothing in hand to belay, sir". "Recall the cutter" works.
- The table plays the raid's party ashore, and a party already landed, not at all.

**What Jev would need to judge by (A7), written before it was built:** for each choice, the aims in hand (what, whose, ordered when, last seen to move), whether the order is quiet and why, whether the coast is roused, the light and the distance, what has been tried and when, the means left with what each would break, the captain's last order and the last question he said no to. All are in `World.kept`, `loudness.ts`, `seeing-done.ts`, `Officers.memory` and the hoists. The choices worth asking about first: gun or ask, under an order nobody called quiet; heave to for her or hold the course; which of two officers speaks.

**Going loud in defence.** Under a quiet order an officer in a boat or ashore may fire to defend his people where he cannot ask. No boat's officer or party fires of himself today, but as a level scripts it (the patrol lugger, the cliff path), so nothing had to be held back, and nothing was added.

## As built: A7, Jev as judge (2026-12-27)

The report, with five disagreements for the user to rule on: `docs/review/officers-judged.md`.

- **The choices** (`src/orders/judged.ts`): `gun`, `lantern`, `raise` (speak of a matter now, or leave it) and `first` (which of two officers). Each is put to `judge()` with the coded rule's answer and `JudgedFacts`, which hold only what the officers can know: a boat unseen is unseen, and the coast is roused only when somebody aboard could tell (`knownRoused`, `loudness.ts`).
  "Heave to for her or hold the course" is not a choice of its own. The master may not heave to of himself there, so it is whether he asks: `raise`.
- **`World.judging`** says how they are answered. Absent, the coded rule, and nothing is written down: that is the game as it was. `note`: the coded rule, with each choice kept, for the corpus. `ask`: the officer waits, and the clock stands still, till he is answered.
- **Never put to him in play** (`settled`): a gun under a quiet order; danger, which is always said and said first; a matter that the rules let an officer say only once.
- **The question** is worded by `src/present/judged-words.ts`, with no figures. `src/command/officer-mind.ts` asks it with the options in both orders in one call and takes the mean.
- **In play** (`src/cli/officer-desk.ts`, `--officers-by-jev`): the answer is drawn from his probabilities by dice of the officers' own, seeded from the game's seed, so the world's dice are not moved. No key, an error, or two seconds without an answer: the coded rule. What was answered is written in the command log, and a replay asks nobody.
- **The corpus** (`scripts/officer-corpus.ts generate | cost | jev | report | show`; `test/fixtures/officers/`): 232 choices from 350 seeded games, with Jev's recorded answers. `jev` is paid and needs `LIVE_JEV=1`; `cost` says beforehand what it would come to. `test/scripts/officer-corpus.test.ts` fails if a choice has no recorded answer, so a change to the wording wants a new asking.
- **What was found:** he agreed in 131 of 232, and in 91 of the 189 that would be his in play. Nearly all the difference comes after the captain has said no, of which the coded rules take almost no notice.

**Not done:** Jev is not asked *what the captain is about*, as the plan first put it. He is given the aims in hand and judges one officer's one choice. The guns, the anchors' own means and the parties ashore put nothing to him but what falls under `raise`. The corpus has no game in which the coast is roused and nobody aboard knows it.
