# Orders as aims: officers who see a thing done

Status: **being built (T247). The user's go-ahead, 2026-12-27,** with the answers at the end.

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
