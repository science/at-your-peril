# The Royalists: What the Landing Night Is Worth to the Week

The user, 2026-12-28, after playing the pilot's channel: "I'm realizing that "number of royalist soldiers" moved onto the ship is a kind of gamified score. If you can dock straight into the channel and the pool and get the cutter and jolly boat lowered quickly, you can pull way more
men off the beach. This is itself a kind of score and also, the more royalists you have the easier the fort-raid missions should be, and more likely to be successful in outcome, and less likely to result in marines or sailors injured and killed. That seems like a really useful framework for measuring success - I'd recommend adding this logic/approach to the whole mission."

Status: plan. Nothing here is built. It takes the place of RB7 in `the-pilots-channel.md`. The figures were measured on 2026-12-28 with scripts that were not kept in the game.

## What was found first

**As built, a quick passage in wins nothing.** She is in the pool at about twenty to five. The friends show their light at half past five, whatever she does, and the first boat goes for the soldiers at a quarter past six. The boats lie idle for the hour and a half that he has earned.
A captain who then does everything at once brings off 38 or 44 of the sixty (eight evenings), and one who dawdles 16 or 30.

**If the friends come down once it is dark and she lies in the pool,** the time he saves is his. It is dark at about a quarter to five. Measured on six evenings, with a hundred men ashore so that the number should not be capped:

- a prompt captain, with both boats: 100 on every evening, the last of them up the side with the tide still serving;
- a captain who does only what his officers tell him, and slowly: 64 on every evening.

It is not free. Two of the six prompt captains, and one of the six slow ones, took the ground on the way out, lost the tide and lay on the sand until morning, with their men aboard. With the light at half past five the same six prompt evenings had no grounding. That is too few to say whether the longer
stay causes it; R1 is to measure it on more evenings and find where they went wrong. A late arrival was not measured either.

A hundred was the first figure for the men on the beach. It was cut to sixty because no management could have brought off a hundred in the time then allowed.

## The rule

1. **The number aboard is the score, and nobody calls it one.** The first lieutenant counts them up the side, as now. From then on it is a fact of the ship: so many royalists aboard, so many fit. No points and no par are shown.
2. **They go ashore in the raids in the place of our own people.** Now fifty of ours land. With royalists aboard, twenty of ours go (the officer, the marines and those who lay the powder), with as many royalists as there are. If the two come to fewer than fifty, our own make up the number.
3. **More men carry a place more often,** by what twenty more men are worth in the rules already (`TWENTY` in `storming.ts`). They are of the country, and so the party does not lose its way in the lanes.
4. **The losses fall on those who are there,** by the rule that shares them now between marines and seamen (`shareLost`). So ours fall as the royalists' number rises.
5. **Those lost are not there for the next raid.** The number falls through the week.

No rule is set to give a wanted answer: 2 and 3 use figures that are in the game. That a royalist fights as well as one of our seamen is an ESTIMATE, and the weakest thing here.

## What it does, measured

Three thousand nights for each case, by the first lieutenant's own plan, on a coast not much alarmed. "Destroyed" is how often in a hundred; "ours" is our own killed, wounded and missing for each raid, on the average.

- **Bréhat:** no royalists, 46 destroyed, 4.3 of ours. Forty-four royalists, 50 and 1.4. Sixty, 56 and 1.1. A hundred, 67 and 0.8.
- **Saint-Quay:** none, 42 and 4.5. Forty-four, 45 and 1.5. Sixty, 50 and 1.2. A hundred, 60 and 0.8.
- **The Pointe du Roselier:** none, 42 and 4.5. Forty-four, 45 and 1.5. Sixty, 50 and 1.2. A hundred, 58 and 0.8.
- **Fort-la-Latte:** none, 27 and 3.8. Forty-four, 36 and 1.4. Sixty, 40 and 1.1. A hundred, 50 and 0.7.

On a roused coast everything is worse and the order is the same: Bréhat goes from 30 destroyed with none to 49 with a hundred.

Below about thirty they save our people and do not carry the place more often. Above it they do both.

## Where the number is felt

- **The council in the morning.** The officers' plans go by it: with a hundred aboard somebody proposes Fort-la-Latte, and with sixteen nobody does.
- **Every raid left to chance,** as above, and **Erquy's, which is played:** the royalists are a part of the party he sends, and fight in the same rules.
- **The report in the evening** says who fell, ours and theirs apart.
- **Those left on the beach.** The first lieutenant says how many when the last boat is up. What became of them is told later in the week, in a sentence. Émigrés taken in arms were shot by the hundred after Quiberon (`particular-service.md`), so it is no small thing to leave forty.
- **Captain d'Auvergne at the end,** in private: he sent for a hundred, and says what he thinks of the number that came. His regard moves by it.
- **Never in the log or in the Admiral's letter.** The log is false by order, and has no royalists in it (the user, 2026-12-28).

## Steps

- **R1. The friends come down at dark,** once she lies in the pool; and the number on the beach. The pilot's channel alone, so it can be played at once. The count is said in words ("a hundred", where it now says "100").
- **R2. The number in the raids:** `storming.ts` and the losses, with nobody aboard as the default, so that the week as it is now does not change.
- **R3. The week carries it:** aboard, fit, wounded, lost; the council, the evening's report, those left behind.
- **R4. Erquy's raid,** played, with royalists in the party.
- **R5. The night joined to the career** in the place of the landing it has now, with the arms from Jersey, the false log, and the pickup of the four by the cutter from the offing.
- **R6. d'Auvergne's last word,** and his regard.
- **R7. Played as told, whole weeks,** with a good night behind them and a poor one: is the difference felt, and can a poor one still be won?

R1 to R4 change nothing in the career. R5 does, and waits for the user's word that the night is ready.

## Open

- Whether the royalists go back aboard after a raid, for another, or go inland from the first place they take.
- A hundred, or sixty.
- Whether a hundred men can live for a week in a brig-sloop of 121. She has carried nothing like it in the game. The water and the bread are not modelled. ESTIMATE that they can, for six days, with discomfort.
