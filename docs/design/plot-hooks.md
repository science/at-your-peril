# Plot hooks: what the captain does now that comes back later (T217)

**Status:** a plan, 2026-12-24, from the user's direction of that day. The questions at the end are answered. **Built the same day:** Sir Edmund no longer knows what the letter kept from him, and asks once at the visit (T212); H1 and H2, in `src/exercise/hooks.ts` ("As built", below).

The user: "The admiral doesn't know about Furet yet, but he is certain to find out in the future, so we need some kind of "time bomb" system for things the captain does that set in motion things that will come back into the
story later (plot hooks - and not all bombs I guess, the movement of Ashby to a flag LT role is a future hook too)."

## What a hook is

A hook has two ends. The first is something that happened, which is already an event in the career's log (T214). The second is a later moment when it comes back: a line in a scene, a letter, a scene of its own, or something at sea.
Between the two it waits, and the player is told nothing of it.

Three sorts, by what brings them back:

1. **A secret that will out.** Something is true, and a person who minds does not know it. It ends when an account of it reaches him. The *Furet* left out of the letter is one.
2. **A person in a new place.** Mr Ashby in the flagship is one: a friend near the admiral, or a cooler one. Nothing is due. He makes other things possible: a letter, a favour asked, a word of warning.
3. **A promise.** Somebody is owed something. It ends kept or broken. These are T214's E5, and a hook is how a broken one is brought up.

A hook may be good, bad or neither. The code has one kind of thing for all three.

## How it would work

**A hook is a rule in the code, and the career saves almost nothing for it.** The log already holds the event that begins it. When it comes back, that is written as another event which points at the first. So a hook written next month
works on a career begun today, and an old save needs no change.

Each hook says:

- **what begins it:** a kind of event, with a condition on who knows of it ("an escort got away, and the captain left it out of his letter");
- **what stops it:** the captain owns up first, or the man it concerns is dead or gone;
- **where it may come back:** the scenes and letters that have a place for it, the earliest and the latest;
- **how sure it is:** certain by the last of those places, or only likely;
- **what comes back:** the account that reaches somebody ("the prize's officer told Sir Edmund"), what it does to his regard, and the words.

**When it goes off** is drawn from the career's own seed. The same career always plays out the same, and two careers differ. A certain hook goes off at its last place if it has not gone off before.

**Where they come back.** The career has no running clock between missions. It is a list of steps. So a hook looks at each step as it is come to: "is this one of my places, and is it my time?" At most one goes off in a step, the most pressing
first, so that a scene is not a queue of old grievances. This is the pool of "storylets" already proposed in `scenes-ashore-and-aboard.md`, section 6. A hook is a storylet whose condition is read from the log.

**The rule that T214 has already holds here:** nobody speaks of a thing of which no account has reached him. So a secret coming out is always written as an account by somebody, and the player can be shown who told.

**Owning up is always open until it goes off.** A secret is only interesting if the captain can still do something about it. Each one needs at least one scene where he may say it himself first, at a smaller cost than being found out.

## The first three, as examples

- **The escort left out of the letter.** *Begins:* "escort-got-away", left out by the captain. *Told by:* the officer who took the prize in, or the *Phaeton*, which speaks a fisherman who saw her. *Places:* the visit to Sir Edmund in November; his
  answer after mission 2; the next letter from him. *Certain* by the last. *May be stopped:* at the visit, by saying it before he does.
- **Mr Ashby in the Mediterranean.** *Begins:* he leaves, by T210, for Sir John Jervis's fleet. Nothing is heard of him, and he seems to have gone out of the story. *Comes back:* in a much later mission, in person, with some rank or knowledge that
  serves the captain, more warmly or less by how they parted. No letter comes before that.
- **The marines lent by Sir Edmund.** *Begins:* he lends them. *Comes back:* the first time he is seen after the service, he asks for them, and how many of them there are.

## The *Furet* before 2026-12-24, which has been changed

As the game stands, Sir Edmund **does** know of her at once. If the letter leaves out the worst thing of the day, his answer says so: "What became of the Furet I have had to ask of others." What he is not told of is only a lesser thing passed over.
For the *Furet* to be a hook, that answer must be written again for a letter that leaves her out: he answers the letter he was sent, a little puzzled perhaps, and the discovery comes later. A denial could stay as it is, because the *Phaeton* saw her.

## In steps

1. **H1. The rule and the reader (built),** with no hook in the game: `src/exercise/hooks.ts`, `dueAt(career, step)`. Tests: certain ones always go off by their last place, the same seed gives the same time, a stopped one never does, and nobody speaks of
   what he has not been told. `career.ts log` lists the hooks waiting, for UAT.
2. **H2. The escort left out (built),** with the letter's answer changed, and the captain able to own up at the visit. This wants the visit played from the log (T214, E4).
3. **H3. The marines lent (built 2026-12-27),** which is E5's second deal.
4. **H4. Mr Ashby met again,** in a later mission, planned with that mission.
5. **H5.** After that a hook is written with every mission, as part of its plan.

## As built, H1 and H2 (2026-12-24)

- **`HOOKS`** is a list of rules. Each says what begins it (events in the log that every account to Sir Edmund leaves out or denies), its places, and the page in which it comes back. `dueAt(career, scene)` finds the one that is due, and `comesBack` gives
  its page to the scene, which puts it where it belongs. The place is drawn from the career's seed.
- **Coming back is written** as an event, "found-out"; an account by whoever told him; and what it costs, because of that event. Once he knows, the thing is no longer kept from him, so it cannot come back twice.
- **The small thing** (`small-thing`) comes out in the letters scene, two weeks after the visit, always: a prize retaken, an escort that struck and was not taken possession of, or a merchantman that struck and made off. Mr Pratt the prize agent finds it in making out his
  claim. It costs 1 of Sir Edmund's regard, or 2 if the captain had told him to his face that the letter was whole. If the escort is being kept back as well, he may own to it in his answer.
- **The escort that got away** (`escort`) comes out before the captain sails for Jersey, or with the packet after the service, and for certain by then. It costs 1, 2 after a lie to his face, and 2 and a grudge if the letter denied it. To own the fault gives 1 back.
- **Not everything comes out:** of several small things only the worst does, and the rest are never heard of.
- **Captain d'Auvergne** no longer says that one of them was let go before Sir Edmund knows it.
- `npx tsx src/cli/career.ts log --save <name>` lists what waits, and where it will come out.
- **Not built:** a captain who hides nothing meets no hook yet. A small thing that anybody might hide (the beef let pass is the likeliest) would teach him too.

## As built, H3 (2026-12-27, with T214's E5)

- **It is a promise, and not in `HOOKS`:** nothing is kept from him, so it is certain and has one place. `src/exercise/promises.ts` writes "promised" when he lends them, and "promise-kept" or "promise-broken" when the service is over, with how many come back.
- **He asks for them in the letter after the service** (`asksForMarines`, in `carrowLetter` and `goldLostAnswer`), and not to the captain's face as was planned, because no scene after the service has him in it yet. When one is written, the event is there for it.
- **It costs what it did:** 1 of his regard for six lost and 2 for twelve, now because of the broken promise. Fewer than six lost is a promise kept (ESTIMATE).
- **His number is of every raid in the week** (2026-12-28), and not only of the one that the captain has in hand: where the game draws the losses and not the men, they are shared by how many marines and seamen went (`lost-men.ts`, ESTIMATE), and only those who are left go in again.

## The words that were taken out, and are mostly used again now

These were in his answer and at the visit until 2026-12-24, when he knew of a hidden thing at once. They are good, and belong to H2:
- "The Phaeton fell in with your Furet off the Isle of Bas eight days after your letter had done with her, and found her in very good order. I have not sent your letter to the Admiralty. I have put it in a drawer. We neither of us want it taken out."
- "I have had a letter from you, and I have had a letter from the captain of the Phaeton, and I have been trying to make them out to be the same afternoon. Perhaps you can help me."
- "What became of the Furet I have had to ask of others." "I hear of a prize crew of yours in French hands. I did not hear of it from you." "I am told the Marie struck to you and sailed away again. It is not in your letter."
- "The louder the letter, the more carefully I read the log. You may tell your brother commanders so."
- What it cost: 1 of his regard for a thing left out; 2 and a grudge for a thing denied.

## The user's answers, 2026-12-24

1. He finds out later.
2. The second question, whether the player may see that something is waiting, was not answered outright. The game says nothing, as proposed.
3. Not everything comes out, but some small thing will. "It's useful to find a small thing the player might hide, and catch them later which trains them that the system/game knows and remembers."

## The questions as they were asked

1. **When the letter leaves the *Furet* out, does Sir Edmund know at once, or find out later?** *Proposed: later,* as the user described it.
2. **May the player see that something is waiting?** *Proposed: no.* His papers say what he did, and never that it will come back.
3. **Should everything come out in the end?** *Proposed: no.* Large things are certain. Small ones may never be heard of again, so that a player cannot count on either.
