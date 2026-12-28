# The Royalists: What the Landing Night Is Worth to the Week

The user, 2026-12-28, after playing the pilot's channel: "I'm realizing that "number of royalist soldiers" moved onto the ship is a kind of gamified score. If you can dock straight into the channel and the pool and get the cutter and jolly boat lowered quickly, you can pull way more
men off the beach. This is itself a kind of score and also, the more royalists you have the easier the fort-raid missions should be, and more likely to be successful in outcome, and less likely to result in marines or sailors injured and killed. That seems like a really useful framework for measuring success - I'd recommend adding this logic/approach to the whole mission."

Status: go-ahead 2026-12-28 for all but R5 (the career), which waits for the user's play of the new channel; being built. It takes the place of RB7 in `the-pilots-channel.md`. The figures were measured on 2026-12-28 with scripts that were not kept in the game.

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

- **R1. The friends come down as she anchors in the pool,** from sunset; the number on the beach; a true allowance for getting out; M. de Kergoat and the scout. The pilot's channel alone, so it can be played at once. The count is said in words ("a hundred", where it now says "100").
- **R2. The number in the raids:** `storming.ts` and the losses, with nobody aboard as the default, so that the week as it is now does not change.
- **R3. The week carries it:** aboard, fit, wounded, lost; the council, the evening's report, those left behind.
- **R4. Erquy's raid,** played, with royalists in the party.
- **R5. The night joined to the career** in the place of the landing it has now, with the arms from Jersey, the false log, and the pickup of the four by the cutter from the offing.
- **R6. d'Auvergne's last word,** and his regard.
- **R7. Played as told, whole weeks,** with a good night behind them and a poor one: is the difference felt, and can a poor one still be won?

R1 to R4 change nothing in the career. R5 does, and waits for the user's word that the night is ready.

## Decided by the user, 2026-12-28

- **The signal.** "The soldiers and spies come down to the beach and shine the signal, as soon as the ship makes it into the pool ... The soliders and spies should be ready to go at sunset." The opening of the bar, at about a quarter past four, is the gate at the front of the evening.
- **The dilemma.** "He has to get the ship off before the tide ebbs, and leaving men on the shore will be the hard decision and give a cinematic edge of dilemma: get more men or risk getting grounded."
- **On the sand till dawn.** "If the captain is grounded until dawn, his presence is noticed and forts are on alert, making raids basically impossible (and the french soldier's leader will tell him -- after seeing an army scout see the ship and gallop off)."
- **After a raid.** "The soldiers raid and return with injured and dead (dead are buried at sea, assuming losses are catastrophic). Then eventually they are returned to Jersey with the spies at the end of the mission." Read here as: the dead are brought off and buried at sea unless the losses are so heavy that they must be left.
- **Aboard.** "The 1st LT might comment that having all the soldiers sleeping on deck is making the ship difficult to manage, but he'll manage it."
- **The career.** Built now, and joined after the user has played the new version of the channel.

**Settled from that, for the user to overrule**

- **A hundred and twenty on the beach** (ESTIMATE). With the signal as she anchors, a prompt captain who sent no boat against the first lieutenant's warning brought off 88 to 104 (eight evenings). So the last of them can only be had by overruling him.
- **His warning must be true.** On three of those eight evenings he was obeyed and she still took the ground going out. It was thought at first that his allowance of forty minutes (`GETTING_OUT`) was too short. It is not: see R1 as built.
- **Their leader is M. de Kergoat,** invented: a Breton gentleman who served in the King's regiment of his province before the war. He speaks for them aboard.
- **The scout:** a horseman of the garrison, on the cliff at first light. M. de Kergoat sees him look at the ship and go off at a gallop, and says what it means. The week then begins with every district roused.

## As built: R1 (2026-12-28)

`src/orders/ferry.ts` (`watchForHer`, `SOLDIERS`), `channel-lead.ts` (`outCourse`), `sand-words.ts`; `test/orders/royalists.test.ts`.

- **The signal** shows a minute after she lies at anchor among the sands, from sunset. For a ship that has not come in, the friends keep to half past five, as was agreed.
- **M. de Kergoat** comes off with the first boat, and counts the rest at the gangway. When the first lieutenant keeps a boat alongside for the tide, he asks for one more.
- **The scout** comes down on to the sand with a lantern at his saddle, before four in the morning, looks at her, and goes off at a gallop. At first light, as first written, she would have been gone: she floats at about five.
- **The way out.** The groundings were not from too short an allowance. The master said which way she wanted to go, and gave no course; and when she had come back to the line he said nothing, so that she ran on across it to the other bank, sixty yards off. He gives the course now, both times, and a clock run on fast stops for it.

**Measured, after that**

- **A prompt captain who heeds the warning,** fourteen evenings, six of them on seeds not used while it was mended: thirteen in the pool, all thirteen out the same night, none aground. He brought off 88 on ten evenings, and 104, 104 and 110 on the other three. On one evening he ran out of light before the entry, and came back another night.
- **A slow one who does as he is told,** four evenings: 64 on each, and out on each.
- **One who overrules the warning** and keeps the boats at it till the beach is empty, six evenings: all 120 on every one, and shut in till morning on every one.
- From the last boat to the bar took thirty-one to thirty-seven minutes.

Not measured: one trip more and no further, which is the likeliest thing for a player to try.

## As built: R2, R3, R6 and R7 (2026-12-28)

`npm start the-week -- --royalists 100 [--alarmed]`; the handoff's entry has the files. With no royalists aboard nothing in the week changes.

- **What more men cost** (ESTIMATES). Past seventy the boats go twice, about half an hour longer ashore. Each twenty over fifty makes the party easier to hear, and gives the enemy more to hit once it is fighting or followed.
- **The dead** are brought off and buried at sea, unless the party was driven off or more than a tenth of it was killed. Then they are left.
- **The council.** M. de Kergoat has a seat. Fort-la-Latte is proposed only with sixty or more fit.
- **A coast that saw her on the sand.** Every battery keeps a double guard all the week, and the officers propose no raid. The coast's general alarm wears off as it does in any week, so that the pickup is not spoiled by it.
- **d'Auvergne** speaks of them in private, last of all. Nothing is said of them in the admiral's letter, the papers or the career's log. His regard goes by how many came home: up for sixty or more, unchanged from thirty, down below that.

**Whole weeks, by the officers' first plan** (`npx tsx scripts/royalist-weeks.ts`; 1500 seeds each, about two raids a week). For each number aboard: batteries destroyed; weeks with none destroyed; then our own killed, wounded and missing.

- **None:** 0.97; 27 weeks in a hundred; 0.81, 6.3 and 0.55.
- **16:** 0.97; 27; 0.52, 4.0 and 0.53.
- **50:** 1.06; 23; 0.29, 2.1 and 0.24.
- **90:** 1.19; 17; 0.28, 1.9 and 0.18.
- **120:** 1.25; 15; 0.29, 1.8 and 0.16.

So the first fifty mostly spare our own people, and those past fifty mostly bring the raids off. A poor night can still be won. On a warned coast, a captain who raids every day against advice destroys nothing in ninety-nine weeks of a hundred.

## The names the steps share

`Week.royalists?: { came: number; fit: number; wounded: number; dead: number; missing: number; left: number }`: how many came aboard, how they stand now, and how many were left on the beach. Absent in a week that has none, and then nothing in it changes. `came = fit + wounded + dead + missing`.
