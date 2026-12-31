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

As the user settled it on 2026-12-28, after seeing the first figures. It takes the place of the first rule, by which the losses fell as the number rose.

1. **The number aboard is the score, and nobody calls it one.** The first lieutenant counts them up the side. From then on it is a fact of the ship: so many aboard, so many fit. No points and no par are shown.
2. **Fifty of them do all for a raid that can be done.** "Getting 50 men off the beach would basically max out the raid success." So at most fifty land, with twenty of ours, which is the seventy that the boats hold. (Since 2026-12-30 it is forty-seven, with ten of ours, in one trip of three boats, and they are worth what those were: `all-her-boats.md`, "The raid".) The others are there for the next raid. They help by "superior numbers, local knowledge, french language, etc.": in the rules, at the wall, on the way to it, and coming off (`HELP` in `storming.ts`, ESTIMATES).
3. **A raid costs about as much whoever is in it:** "the casualities should be about the same either way, and maybe higher: 5 dead and 15 wounded per raid on average". That is the average of all raids. A quiet one costs less, and a party that is beaten off loses more (`tollOf`).
4. **It is they who pay for it.** "90% of those losses go to Royalists until the count of royalists goes below 20, when it splits evenly between ship's crew and french soliders (until the french soliders are gone)." With none, "the injuries fall on the ship's crew entirely" (`shareLost`).
5. **Those lost are not there for the next raid.** So a hundred are worth more than fifty over a week, though not in any one raid.
6. **On a coast that was warned** (the ship on the sand when day broke, `the-pilots-channel.md`, "On the sand at daybreak"; or `--alarmed`), each raid is "40% less likely to succeed and has double the dead and wounded". The officers still propose raids there, and one of them speaks against each. The raid on Erquy that he plays himself has no such factor: it is harder by what the French have made ready there (`batteries.md`, "A coast that was warned, played"). A second raid on a coast that was not warned, with her shown nowhere since the first, is half as hard as this; the two are never added together (`the-week-in-three.md`, "The feint").
7. **Esteem goes by the number brought off the beach,** and not by who came home from the raids: "rescuing 100 soliders and getting the spies on and off greatly increases the esteem from the Jersey Captain and the inner circles of the admirality who hear about the performance."

Two things were added, for the user to overrule. With fewer than thirty of ours left over to work the ship, no party is landed: without that, a captain who raided every day lost more men than he had. And a party can lose no more than four in five, so that on a warned coast a party of fifty comes to about 34 lost and not forty.

A week that was never told of any royalists, which is the one the career has today, goes by the old losses, and plays word for word as it did (1200 weeks, 4789 raids, the same hash as `main`).

## What it does, measured

Fifteen hundred nights for each case and battery, by the first lieutenant's own plan, on a coast not much alarmed. "Destroyed" is how often in a hundred, at Bréhat, Saint-Quay, the Pointe du Roselier and Fort-la-Latte.

- **None:** destroyed 45, 40, 40 and 27. A raid costs 5.0 killed and 15.4 wounded, all ours.
- **Thirty:** 63, 55, 57 and 46. It costs 4.4 and 13.4; of those hit or missing, 4.9 are ours and 13.3 theirs.
- **Fifty, or any more:** 76, 63, 68 and 59. It costs 5.1 and 15.6; 2.6 are ours and 18.4 theirs.
- **On a warned coast:** with none, 26, 23, 23 and 15, at 8.4 and 25.8; with fifty, 45, 37, 40 and 35, at 10.6 and 32.5.

**Whole weeks, by the officers' first plan** (`npx tsx scripts/royalist-weeks.ts --seeds 800`; about two raids a week). For each number aboard: batteries destroyed; weeks with none destroyed; then our own killed and wounded.

- **None:** 0.95; 29 weeks in a hundred; 8.8 and 27.
- **16:** 1.10; 21; 4.1 and 14.
- **30:** 1.25; 16; 1.6 and 8.7.
- **50:** 1.44; 8; 1.0 and 4.3.
- **80 or more:** 1.50; 6; 0.9 and 3.1.

A captain who takes a raid whenever one is put to him has 1.46 with fifty and 1.70 with a hundred, for he has people left for Fort-la-Latte.

## Where the number is felt

- **The council in the morning.** The officers' plans go by it: with a hundred aboard somebody proposes Fort-la-Latte, and with sixteen nobody does.
- **Every raid left to chance,** as above, and **Erquy's, which is played:** the royalists are a part of the party he sends, and fight in the same rules.
- **The report in the evening** says who fell, ours and theirs apart.
- **Those left on the beach.** The first lieutenant says how many when the last boat is up. What became of them is told later in the week, in a sentence. Émigrés taken in arms were shot by the hundred after Quiberon (`particular-service.md`), so it is no small thing to leave forty.
- **Captain d'Auvergne at the end,** in private: he sent for a hundred, and says what he thinks of the number that came. His regard moves by it.
- **Never in the log or in the Admiral's letter.** The log is false by order, and has no royalists in it (the user, 2026-12-28).

## The safe way (T258; the user, 2026-12-28)

"It's possible for the captain to anchor further out, send the cutter and jolly boat in, and get back one only one boatload of royalist soliders (maybe 20?). So playing it safe isn't terrible but they'll lose enough men in the first raid that the rest have to go forward with marines/sailors and have higher risk of failure."

Built: from outside the sands the boats bring off 22. What makes it one load is the water (T277, 2026-12-29; `the-pilots-channel.md`, "The water ends the ferrying"). There is enough at the beach for the trip that lands the four and for no second, so their officer has a load waiting with the friends, and it comes back in the same boats, by about half past seven. Until then it was nine o'clock that ended it, and the load was fetched by a second trip.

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

(The counts of men in this section and in "As built: R1" were taken before the boats were kept off the dry sand, 2026-12-28, and are too high. Those that hold are in `the-pilots-channel.md`, "The smart way". The evenings of one boat more, and of the beach emptied, have not been played again.)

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

**One boat more** (2026-12-28, after three mends: the first lieutenant asks for the topsails on the way out; the captain's word sends one boat and not all of them; and he is asked again when she is back). A scripted captain who does as he is told, but sends one boat more after the warning, and then weighs:

- **Ten evenings on which she reached the pool:** nine out the same night, with 104 men on five of them and all 120 on four. On the tenth she had been aground in the pool that afternoon, and was shut in with 104.
- She came to the bar four to fifteen minutes before it shut. So "we might not get the ship out" is a fair warning, and the risk is worth taking.
- **Two boats more,** where he says that there would be no getting the ship out before the morning tide: four evenings, played just before the last mend, and shut in on all four.
- **As told, no boat more:** she is clear about twenty minutes sooner than under the sweeps (nine evenings of ten).

## As built: R2, R3, R6 and R7 (2026-12-28)

`npm start the-week -- --royalists 100 [--alarmed]`; the handoff's entry has the files. With no royalists aboard nothing in the week changes.

- **The dead** are brought off and buried at sea, unless the party was driven off or more than fifteen in a hundred of it were killed. Then they are left.
- **The council.** M. de Kergoat has a seat. Fort-la-Latte is proposed only with a full party of them fit: fifty, and since 2026-12-30 forty-seven.
- **A coast that saw her on the sand.** Every battery keeps a double guard all the week: rule 6 above. The coast's general alarm wears off as it does in any week, so that the pickup is not spoiled by it.
- **d'Auvergne** speaks of them in private, last of all. Nothing is said of them in the admiral's letter, the papers or the career's log. His regard goes three parts in four by how many were brought off, and one by the raids (T279, "The two esteems" in `the-night-joined.md`). At a hundred he says that he will speak of it to three gentlemen in London.

## As built: R4 (2026-12-28)

`npm start raid -- --royalists 60` (or `raid-night`); the rules, the boats and every figure are in `batteries.md`. Whom a hit finds is the rule above. What the royalists do for the raid comes from what Erquy's rules had already: more men in the assault, a climb that they know, and a sentry answered in French.

What a raid costs there comes out of the play, and was not set to the user's five and fifteen. For the officers' own plan, the strand by day, over 300 raids:

- **None:** carried 75 times in a hundred; 3.3 killed and 7.5 wounded, all ours.
- **Fifty:** carried 88 times; 4.8 and 12.9, of whom 2.2 in all are ours.

By night, or from the cove, it costs less: from 0.8 killed and 1.9 wounded to 4.3 and 11.4.

**With the town battery able to fire** (measured 2026-12-28; `batteries.md`, "With the coast's guns able to fire"): the cove still costs about half of what the strand does. By night with fifty it is carried 98 times in a hundred against 68; by day the two cannot be told apart by that. The first lieutenant still proposes the strand, because the cove lies under that gun. Whether he should propose the cove is the user's to say.

## The names the steps share

`Week.royalists?: { came: number; fit: number; wounded: number; dead: number; missing: number; left: number }`: how many came aboard, how they stand now, and how many were left on the beach. Absent in a week that has none, and then nothing in it changes. `came = fit + wounded + dead + missing`.
