# Orders as aims: officers who see a thing done

Status: **a plan, waiting on the user's go-ahead (T247, 2026-12-27).** Nothing here is built, except the one test named at the end.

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
- **A3. The officer tries again.** When it is stuck he goes to his next means of himself, and says so in a line: hail, flags, a lantern, a gun, run down to her. A gun, or anything else that costs or gives us away, he asks for first. With no means left, he says what stands in the way, and what he would do.
- **A4. The officers ask with the aims in view.** Nobody asks a thing that would undo an aim in hand, or that the captain's last order has settled. Two officers with something to say of one aim are heard as one.
- **A5. The boats and the anchors first,** since the faults are there; then the course and sail, the guns, and the parties ashore.
- **A6. A table of every state against every order,** run as a test: the outcome is reached, or somebody says why within a few minutes. This is what finds such faults before the user does. The recall's is built (`test/orders/last-word.test.ts`).

It is coded, and needs no model: it plays the same from the same seed. The words stay the officers' own.

## What it does not do

- It does not make the officers clever about things nobody wrote down. A captain who does something wholly new still gets only what the rules know.
- A model could judge, now and then, *what is the captain about?*, and choose which matter is worth raising. That is the opposing captain's machinery turned to our own quarterdeck. It would cost a little for each question, and wants measuring first.

## Questions for the user

1. **Is it to come before the joining of the mini-games** (`all-on-the-page.md`), or after it? Before is recommended: every mini-game sends a boat.
2. **How much may an officer do unasked?** Recommended: anything silent and free (hail, flags, a shaded lantern); he asks for a gun, for leaving the captain's course, and for putting men at risk.
3. **Is Jev to be tried as the judge of what the captain is about,** once A1 to A4 are built?
