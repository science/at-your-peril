# The flagship's offer: Mr Ashby at the inn, straight after the convoy (T210)

**Status:** a plan, 2026-12-23, from the user's direction of that morning. It waits for the user's answers to the questions at the end.

## The user's direction, in short

- The talk already built (January 1797: a ship of his own, or the flagship) is good, and belongs **later in the game**. It may then be at another port, Gibraltar for one.
- This one comes **straight after the convoy action, before the secret service**, in the same inn or one like it.
- **Asking for Mr Ashby's promotion is not in the letter.** The captain is himself newly made, and the admiral does not listen to such a request from him.
- What the letter decides is **whom it names**: Mr Ashby, the master, or the people.
- **If it names Mr Ashby, he is offered a lieutenant's place in the flagship, as her third.** The pay is the same and there is less prize money. There is power near by, and a chance of promotion. His mother and sisters, and his wish to
  keep them, stay as they are.
- **His choice: stay in the *Pelican*, or go.**
  - If he goes, the captain loses a good officer and moves up a lesser one, and gains a friend near the admiral: a favour he can call in, or news he would not otherwise have.
  - If he stays, there is no such friend, but the captain keeps a good officer, and the ship is the better for it.
  - If the captain presses him too hard to stay, looking after himself and not Mr Ashby, he may go all the same, and be a cooler friend: not an enemy.

## When and where

May 1796, a few days after Sir Edmund's answer to the letter, and before the summer's cruising and the refit (`interlude.ts`: after "letters", before "dockyard"). The Fountain at Plymouth Dock, with the room, the harbour and the
pictures as they are. The *Ramillies* is the flagship in the window. In May the light lasts longer, so the hour is later, and nothing in the words may speak of winter.

## The letter, changed

- The clerk no longer has a wording that asks for Mr Ashby's step. In its place is one that asks for something for the ship or the people.
- A captain who asks for it in his own words is answered, and refused, once: Sir Edmund remarks how lately the captain got his own. It does nothing else, and does not spoil the offer.
- The reading already knows which officers the letter names, and whether with praise or with blame. What is new is that **the naming has a consequence the player can see**: Sir Edmund's answer says that he has written a name down, and
  why he wanted one.

**Who is named, and what follows:**

- **Mr Ashby, with praise:** the offer, and he comes to the inn glad and a little ashamed of being glad. He trusts the captain.
- **Mr Ashby, only named:** the offer, and he is puzzled by it. He asks what the captain said of him.
- **The officers together** (Mr Ashby, Mr Lisle, the master): the offer goes to Mr Ashby, as the senior. The others are pleased with the captain.
- **The people, and no officer:** no offer. The people are the captain's for the summer.
- **The captain himself, or nobody:** no offer, and Mr Ashby has noticed.
- **Mr Ashby, with blame:** no offer, and he has read it.

## The talk

It uses the engine that is built (`talk.ts`): four to seven exchanges, three written sayings or the captain's own words, no service needed for the written ones. What changes is what it weighs.

**What pulls on Mr Ashby:** the chance of promotion; his mother and sisters, for whom prize money matters now and promotion later; the ship, which he has kept in order for two captains; and doubt whether he is wanted for himself or for his
usefulness.

**What the captain's words are read for:** which way they push him, as now, and one thing new: **whose good he speaks for.** "You should go, it is your road" and "I cannot do without you" both push; only one of them is about Mr Ashby. The
question for Jev is that plain: is he speaking of what is good for Mr Ashby, or of what is good for himself or his ship? It wants a small trial before it is trusted.

**How it can end:**

- **He goes, a friend.** The captain spoke for Mr Ashby's good, or helped him to his own mind.
- **He goes, cooler.** The captain pressed him to stay for the captain's sake. He is civil. He will answer a letter, and not put himself out.
- **He stays, gladly.** He was asked, and not leaned on, or found for himself that he would sooner be where he is.
- **He stays, because he was not spared** (question 2).

**Mr Lisle is spoken of in the talk,** because he is the price of it: whoever hears it should know that the man who moves up is twenty-two and has never kept a ship in order.

## What it does afterwards

- **If he goes:** Mr Lisle is first lieutenant, with his poor skill (`skill: -1`, which counts today only with the ship's company in action on, `--nerve`). A new second lieutenant joins, a stranger: Mr William Sayle, already written as a
  stand-in on the branch of the worktree ashby-career. Mission 2 needs a lieutenant who speaks French to go ashore, and that is Mr Lisle: the scenes must look for the man, and not for the post.
- **Mr Ashby in the flagship** is kept among the people ashore (`followedBy` in `ashby.ts` on that branch does it), as a friend or a cooler one.
- **What a friend there is worth:** news before it is official, or a favour asked once. A cool one gives the news, and not the favour. Question 3 is whether the first of these is built now.
- **If he stays:** he owes the captain nothing and the captain owes him something, and the ship is as good as she was.

## What becomes of the talk already built

It is kept whole, playable by itself (`?talk=...`), and joined to no mission yet. Its line on the worktree ashby-career is not to land as the scene between missions 2 and 3. When its time comes it is with whoever is first lieutenant then. The
machinery that branch made (the talk opened from the career, his going, the man who follows him) is what this scene needs, and is taken from it.

## In steps

1. **F1. The letter:** the wording that asks for his step out; the admiral's refusal; who is named, and the admiral's remark.
2. **F2. The talk as a grid on paper,** before any of it is written: each moment, each ending, what each act does.
3. **F3. Jev's new question** tried on forty written lines (cents; within what the user approved, and run by the coordinator).
4. **F4. The words,** by the rules of T211 for the narrator, and every path played in a test.
5. **F5. The pages:** the letter leads on to the inn, with no change to the pictures but the hour.
6. **F6. The career:** after "letters" and before "dockyard"; Mr Lisle moved up; the friend kept.
7. **F7. Players:** test agents play it, and then the user.

## Decided here (for the user to overrule)

- Mr Ashby brings the offer himself, as now. Sir Edmund's answer has told the captain that a name was written down, so the player sees the two joined.
- He is to be the *Ramillies*'s third lieutenant, and not the admiral's flag lieutenant, which is another post.
- That the pay is the same is the user's word. A search did not confirm the figures for 1796; Mr Ashby says only that the pay is no more.
- If the first command was skipped, there is no letter. He is taken as named, and the offer is made.

## Questions for the user

1. When the letter does not name him, is there a talk?
2. May the captain refuse to spare him?
3. Is a first use of the friend in the flagship built now?
