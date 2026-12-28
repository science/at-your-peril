# The officers' choices put to Jev (T247, A7), 2026-12-27

For the user to rule on. What was built, and where it lives, is in `docs/design/orders-as-aims.md`, "As built: A7".

## In short

- Jev was asked 232 questions that the ship's officers decide today by coded rules. He agreed with the rule in 131 of them (56%).
- 43 of the 232 are settled whatever he says, because you have ruled on them or because the rule allows no second telling. There he agreed in 40. In the 189 that would really be his in play he agreed in 91 (48%).
- **He is not ready to be turned on.** Most of the disagreement has one cause, and that cause is a question for you and not for him: what an officer does just after the captain has said no. If you rule on it, a line of code does it, with no key, no cost and the same game from the same seed.
- **His answers turn on single sentences.** Three times a mistake in how I described the situation changed the result, once from 11 agreements in 65 to 56 in 65. Treat every figure here as "Jev, told this", and not as a fact about good officers.
- Spent: $0.0133, in 476 calls and 316,233 tokens.

## What Jev is, and what he was asked

Jev is a small, cheap decision model. He is given a short description of a situation and two options, and gives back a probability for each. He writes nothing. The game already uses him to understand typed orders.

The officers follow coded rules. Most need no judgement. Four kinds of choice do, because two rules pull against each other, or because it is a matter of tact whether to speak:

- **Gun.** A boat has not answered our signal. The midshipman may fire a gun with it at once, or ask the captain first.
- **Lantern.** It is too dark for flags and the ship is meant to be quiet. He may show a lantern toward the boat, or tell the captain she cannot read the signal and leave it to him.
- **Raise.** An officer has something to say, about a boat, a signal or the sail set. He may say it now, or keep it to himself for the present. "Heave to for the boat, or hold the course" is one of these: the master cannot heave to of himself here, so his choice is whether to ask.
- **First.** Two officers each have something to say, and only one can be heard.

Danger to the ship is never put to Jev. It is always spoken of, and first.

## Where the questions came from

350 short games were played by script, each from a fixed seed: the boat rows of the orders table (every state the cutter can be in), the same orders over a range of distances, speeds and hours, and five levels of the game. Each time a coded rule made one of the four choices, what the officer knew was written down with the rule's answer. That gave 1,191 choices, 568 of them different. 232 were kept, at most 16 of a kind.

Three things follow for reading the figures:

- They are not how often he would agree in an evening's play. Rare kinds count here as much as common ones.
- The 232 are not independent. Many come from the same game a few minutes apart, and 125 come from games in which the script put the cutter at a distance by hand.
- In most of the games the scripted captain says no to every question, a minute or more after it is put. (In a few of the landing and pickup nights he does as he is advised.) Refusals are therefore far commoner here than with you in command.

He is told only what the officers could know. A boat out of sight is "out of sight", and the enemy "has the alarm" only when somebody aboard could have seen or heard it. Every question is asked twice, with the options in each order, and the mean taken, because Jev has been known to lean to the first. Here he hardly did.

## How far he agrees

- **Gun, nobody having asked for quiet:** 16 of 16. He fires, as you ruled on 2026-12-27. See the first correction below: before he was told your ruling it was 0 of 16.
- **Gun, under a quiet order:** 16 of 16. He asks. In play this is not put to him at all: no gun is fired under a quiet order without your leave.
- **Lantern:** 0 of 8. The rule shows it. Jev would tell the captain.
- **Which officer first:** 1 of 19.
- **A matter not raised before, the captain having refused nothing lately:** 37 of 37. Both speak.
- **A matter not raised before, the captain having just refused something else:** 2 of 25. The rule speaks. Jev would mostly wait.
- **A matter called new by the rule, the captain having just refused the same thing:** 0 of 23. The rule speaks. Jev would wait.
- **A matter told before, when the rule says it is time to tell it again:** 3 of 23. Jev would wait longer.
- **A matter told before, when the rule says to leave it:** 56 of 65. Both leave it.

So the two agree on when to speak to a captain who has refused nothing, and part as soon as he has said no. The coded rules take almost no notice of a no. Each officer minds his own clock.

## Five disagreements to rule on

Each can be read whole with `npx tsx scripts/officer-corpus.ts show "<id>"`. My own view is given with each. It is only that.

1. **Asked again what he has just refused** (`demo 1#2`). You recall the cutter with the ship making five and a half knots. The master asks whether to heave to, and you say no. Three minutes later he asks again: "The cutter's still standing by under our lee, sir ... Shall we heave to, sir?" To the rule this is a new matter, since the first question came with the recall and the second is his own reminder. Jev gives 74% to saying nothing. *I think Jev is right:* a no to heaving to for this boat should count for the reminder too, until something changes.
2. **Another officer speaks just after a no** (`demo 2#2`). You refuse the master more sail. Six seconds later the midshipman says that he could not read a signal from the cutter at this distance, and shall we close her? Jev is nearly even here, 55% for waiting; over the 25 such cases he gives 62% to it. *I think a pause is right and silence is not.* The midshipman already leaves a minute after a no to his own question about the gun. The same minute could hold for every officer, except in danger.
3. **A lantern under a quiet order** (`landing 1, recall the cutter, 5000 m#6`). The ship is off the French coast by night, landing agents. The cutter cannot read our flags, and the midshipman shows her a lantern of himself. Jev gives 93% to telling the captain and showing nothing. Your ruling names a gun, a rocket and a blue light as loud, and does not name a lantern. *This one is yours:* is a lantern shown toward our own boat quiet enough to be done unasked on a dark coast?
4. **Which of two is heard** (`sail-drill 3, all plain sail, recall the cutter, 926 m, 5 min#4`). The midshipman has a signal from the cutter that he cannot make out. The master wants to heave to because she cannot come up with us. The rule hears the midshipman. Jev gives 88% to the master, and chose him in 18 of the 19. *I half agree.* If she is recalled and cannot reach us, the master's question is the one that would mend both. But in this very case the captain had just refused him, and Jev passed over that, though in the other questions a refusal weighs heavily with him.
5. **A boat getting no nearer, by night** (`landing 2#6`). The cutter is coming back in the dark, within hail, and has got no nearer for a quarter of an hour, because we are not hove to. The first lieutenant said so five minutes ago and had no answer. The rule leaves it. Jev gives 71% to saying it again. *I think Jev is right:* no answer is not a no, and people in a boat off an enemy coast are worth a second word.

## Corrections made on the way

The questions were asked, read, and asked again where the description was wrong. None was changed for the answer it got. The first changed what Jev was told of your orders, and the others were false statements.

1. **Your ruling was left out.** Asked with no word of it whether to fire a gun under an ordinary order, he said ask, 16 times of 16. Told that an order is to be seen done without coming back for leave, he said fire, 16 of 16. That shows he follows a rule he is given. It is no independent support for the rule.
2. **The rule was told without its examples** (a gun, a rocket, a blue light). A boat two miles off was called "close under our lee". A matter just refused was called new. Mending these moved the answers little.
3. **The captain's no was hidden.** In 77 questions about a matter told before, he was told that the captain "did not take it up", or was not told of another refusal. He then seemed to want the officers to speak sooner than the rule, in 54 of 65. Told the truth, he agreed with the rule in 56 of 65.

The figures above are the last of these. All the calls are counted in what was spent.

## Faults found in the game, and not mended

A7 was not to change what the officers do, so these were left as they were. **Both were mended later the same day** (handoff log, "Two faults in the officers' words that A7 found"). The questions and figures above are from before that.

- **"Still standing by under our lee" is said of a boat miles off.** The master's reminder about a waiting boat does not look at how far away she is. In 54 of the 67 choices where it arose she was more than 400 metres off, and it happens in the plain `demo` level at 1,249 metres (disagreement 1). His first remark was put right for this on 2026-12-11. The reminder was not (`officers.ts`, the finding `way-on-for-boat` with `standing`). A boat so marked also never counts as "getting no nearer", so nobody says that she is being left behind.
- **The rules know things the officers cannot.** Whether the coast is roused is asked of the whole coast, and an alarm that nobody aboard has seen or heard can make a quiet order a loud one (`roused`, `loudness.ts`). Whether a boat is getting nearer is judged when she is out of sight too (`comingBackNow`, `seeing-done.ts`).

## Trying it

`npm start <level> -- --officers-by-jev`, with a TypeSafe key. It is off unless asked for, and off, the game is unchanged: the golden check, 30 scenarios played and compared frame by frame, found no difference.

On, Jev's probabilities are drawn from by the officers' own seeded dice, so he will sometimes do the less likely thing. The coded rule answers when there is no key, on an error, or after two seconds. An answer took about 65 thousandths of a second here. A question costs about three thousandths of a cent.
