# The Wounded First: the Landing Night, Jersey and the Raids

Status: the user's, 2026-12-30; settled the same evening, and being built.

## Settled by the user (2026-12-30, evening)

This overrules what is proposed further down where they differ.

1. **No sound men with the wounded.** "The sailors are responsible for this." "The royalist captain will not send fit men, and the fit men will not go themselves, until the wounded are across." So there is a point before which no soldier fit to fight has been brought off. That is meant.
2. **A doctor and three nurses** "go over early and help the ship's surgeon with the wounded".
3. **It is slow.** The first lieutenant "can report that it's slow going getting the wounded out of the boats onto the ship". "Possibly it takes twice as long to load an injured man as a fit one", at both ends. The boats go back to their usual times when the sound men come. So there may be fewer wounded than was said at first. "Adding more wounded is the easy knob to slow things down."
4. **The captain cannot insist,** "b/c he is not in charge of the soldiers on the beach".
5. **How it is told:** "this can be poignant in how it is relayed in the story of the men loading the comrades into the boat ahead of themselves."
6. **The council** "now happens after leaving Jersey early on the following morning, at sea, so cramped in the cabin (rather than in luxury at some location in Jersey)". The captain is always in a hurry.
7. **Twelve hours' rest** is "required or the consequences are dire of pushing the men (soldiers, marines, sailors) too hard".
8. **The same battery twice** "is warned as reckless and yields severe casualties and failure".
9. **The launch's gun** waits on research (`docs/references/boat-guns.md`).

**Decided here, for the user to overrule:**

- **What Captain d'Auvergne says of them stays as it is:** a hundred and twenty men in the wood. It was so when he had it. A column found them since, and other bands have carried their hurt to that beach. M. de Kergoat says so, and begs the captain's pardon, as soon as he is aboard with the first load. He goes back in the next boat.
- **The nurses are hospital sisters** whose house was closed in 1792, in plain clothes, and the doctor an army surgeon.
- **The numbers** are measured before they are chosen, by "hard but do-able, as 120 men was with 2 boats". A captain who does everything at once gets nearly all of them; one who only does as he is told gets the wounded and few others.
- **Chosen: 180 men, 120 hurt and 60 sound.** A sound man takes ten seconds each way, as he does now. A hurt man takes twenty at the beach and thirty up the ship's side. Tried in a scratch copy, two evenings of each, at anchor at a quarter past four: with the boats sent at once all 180 are off by about twenty past six; as told, 123, which is three sound men. At 170 with 110 hurt the captain who does as he is told has 26 sound. With the hurt taking twice as long at both ends (one evening), 180 gave him 35.
- **The week begins as it does,** at eight in the morning of the 30th, but off Jersey and not in the offing. She has weighed from Gorey before light. The 29th, which the game passes over now, is the day at Jersey.
- **Rest and the same battery** are not forbidden. An officer says plainly what will come of it, when it is laid off and once more before they go, and it does come of it, as with a landing by daylight.
- **Older saves** keep the hundred and twenty, all sound, and the week that they have.

## The user's proposal

"There aren't 120 men on the beach, there are 200 hundred and some 100-140 of them are injured or unfit for combat. They are the priority to get off the beach, and the officer/leader will come on board with the first group to explain the situation and apologize for the bad intel ... He then returns on an empty boat and helps organize the rescue from shore." "Then the objective is to sail back to Jersey and drop off the wounded to be cared for. At that point, the remaining soldiers (70-ish) are put at your disposal for (say) 5 days of raiding." "If you only pulled 120 men of the beach, you left behind all the combat-effective soldiers and any raiding you want to do is with your own sailors and marines." "The captain could decide to just keep the ship moored at Jersey - losing esteem from Jersey captain and the crew/officers, and admirality, but no other consequence."

And: "possibly some of the healthier ones can be put in the launch and sailed with sailors alongside the ship all the way to Jersey? (The master might suggest this?)"

## Why

With three boats, a captain who only says yes to his first lieutenant brings off all hundred and twenty (`all-her-boats.md`). The number no longer shows what he did, and more than a raid can use are left over.

## What was tried

`scripts/channel-all-boats.ts`, in a copy of the game that was not kept, two evenings of each, with the cutter, the launch and the jolly boat. The night begins with her at anchor at a quarter past four. The wounded are put in roughly, over the whole number: a quarter fewer to a boat, and twenty seconds a man each way for ten. ESTIMATES.

- **200, all of them sound:** the boats sent at once, all by about six. As told, 187. At anchor at five, 155 and 164.
- **200, with the wounded:** the boats sent at once from aboard, 186 and 176; from in tow, 176 and 176. As told, 117. At anchor at five, 114 and 107.
- **220, with the wounded:** the same as 200 in every case. The time ends the ferrying, and not the number of men.

So what sets the difficulty is how many are hurt and how long they take. With 130 hurt and going first, the prompt captain has about fifty sound men, and the others have none.

## What is proposed upon it

1. **A few sound men in every load,** about one in six, to carry and lift the hurt. Without them, forty brought off and a hundred and twenty-five come to the same raiding force: none.
2. **M. de Kergoat keeps the order of going.** He refuses to send the sound men first: they are carrying the others and guarding the beach. He says so when he comes with the first load, while the captain can still act on it.
3. **Captain d'Auvergne's esteem goes by all who are brought to him,** the hurt among them, and so does Sir Edmund Carrow's. The rest of the service goes by the raids. The levels are the user's (T295, `the-night-joined.md`, "The two esteems").
4. **The last load in the launch.** She may leave the beach after the ship must weigh, meet her outside the bar, and go on to Jersey with her men in her. For room she is little use: she takes about nineteen.
5. **Two hundred men in her:** about 15 tons, which sinks her about 7 cm (ESTIMATE, by her waterplane). She can carry them for a night, and could hardly fight.
6. **Jersey:** about 37 miles to Gorey, 6 to 8 hours by the week's weather, and 6 to 30 back, 15 in the middle, mostly beating. The game passes over the 29th now, so the passage alone costs the week almost nothing. One night there leaves about five days and a half.
7. **To stay there** is one choice. The four are still to be fetched on the 6th.

What it takes away: a hundred and twenty men living on her deck for a week, and what is said of it. The week by hours (T290) stays as it is, begun from Jersey and later. A save made before keeps its hundred and twenty.

## As built: the pool (2026-12-30)

From the beach to the ship. The code is told in `handoff.md`, "The wounded first: the beach and the pool".

**The numbers** are `HURT` and `SOUND` in `src/orders/on-the-beach.ts` (120 and 60), which the night and the week both read. To have more wounded, change `HURT`. The times are `HURT_IN` and `HURT_OUT` in `src/orders/hurt-first.ts` (twenty and thirty seconds). The ship goes by the hundred and twenty sound men of the orders until the first load is alongside, and then by the truth.

**Measured** (`scripts/channel-all-boats.ts` and `scripts/channel-as-told.ts`), three evenings of each, with the cutter, the launch and the jolly boat. She got out every time, and never touched the ground.

- At anchor at a quarter past four, all the boats sent at once: all 180, the last at 18:17 to 18:20. With the boats in tow beforehand: all 180, the last at 18:13 to 18:17.
- At anchor at a quarter past four, as the first lieutenant proposes: 123, three of them sound, the last at about 18:23.
- At anchor at five, all the boats sent at once: 91, all hurt.
- From the offing, as he proposes: 82, 114 and 114, all hurt.
- From outside the sands: 22, all hurt.

**What is told.** M. de Kergoat's own account stops the clock, once. The rest is told in passing, each thing once in the night: the officer of the watch with the glass while it is light, the boats' officers, and one of the sick men. The first lieutenant says once that it is slow work, and his counts have the hurt and the sound apart. "Send the sound men first" is answered, and changes nothing once he has his leave (the next section has what it does before that).

**The last load in the launch.** She comes up with the ship outside the bar with sound men in her, and there is nobody more that she could fetch. The first lieutenant then drops her astern with them in her, and they are counted as brought off. With any of the hurt in her she is emptied. Any other order for her has them up the side first. Nobody speaks of it beforehand.

**What differs from what was asked.**

- The doctor and the three sisters take no seat and no time.
- The hurt are never left in the launch. A night in an open boat would be hard on them.
- With men in her the launch is not at risk of being swamped in tow (ESTIMATE: they bail her). The night's wind is force 3.
- The men brought off are drawn on the deck as they were, as armed countrymen. No picture of the hurt was made.

## The captain's leave (T307, 2026-12-31)

The user, playing it: "He must (and would know) that he asks permission to send any men onto a Royal Navy vessel ... the captain needs a decision moment here because no one steps onto a Navy ship without the captain's order."

**What happens.** The first load is alongside. M. de Kergoat comes up alone, says how it is with his men, and asks the captain's leave to bring them aboard, the hurt first. The clock stops. Until he has it nobody climbs out of any boat, the doctor and the sisters included, and that goes for every boat that comes alongside meanwhile.

- **The captain takes them as they are sent.** It goes on as it did before.
- **The captain will have the sound men first, or none.** He disputes it, gives his reason, and asks again. Told it a second time, he asks to be put on shore, and nobody leaves with the ship. Every man who is alongside goes back to the beach. No boat fetches any more.
- **The captain says neither.** They wait, and every other order is obeyed. The first lieutenant speaks of it once, after three minutes. "Next" puts the question again and does not run on. An order that would end the night puts it again too.

**The way back.** The captain may change his mind: "tell M. de Kergoat I'll take them as he pleases".

- While he is at the side yet (two minutes, till the oars are out) he turns round and his men come up.
- While every boat with his men in her is within two hundred metres, they are hailed and turn back.
- After that the word goes in by a boat. The first of the cutter, the jolly boat and the launch that can float there takes it, and any boat that goes in brings men off again.
- It is too late when no boat could come to the beach, or after midnight.

He comes coolly. He never speaks of it, and nobody else does.

**What it does to the night and to the career.** It is a night on which no soldier was brought off, and is reckoned as one. `ChannelNight.refused` says why, and so Captain d'Auvergne is told what was said, and answers that M. de Kergoat could have given no other answer. The officer of the cutter tells of taking them back. The landing of the four stands by itself.

**It is worse than failing** (T313; the user, 2026-12-31). He chose to leave them. So Captain d'Auvergne's regard falls two steps further than for a night that brought none off (`REFUSED` in `src/exercise/service.ts`, an ESTIMATE, as much as for the gold lost in the surf). He says why at the castle: neither the sea nor the French kept those men from him. He is cold for the rest of that day, and doesn't take the captain's hand there or on the stair at the end. Nobody else's opinion moves. Sir Edmund hears that none came, as he does of any such night, and his letter is as it was.

**Where it lives.** `src/orders/kergoat-leave.ts` (`Ferried.leave`) and its words in `src/present/kergoat-words.ts`. The question is an officer's finding, `leave-aboard`, so the page has its two buttons and the saves and the replay keep it. The captain struck down, the first lieutenant gives leave for him.

## As built: Jersey and the week (2026-12-30)

The beach and the pool are another worker's, and are told in a section of their own.

**The day at Jersey** (`src/exercise/books/gorey.ts`). She anchors at Gorey at nine in the morning of the 29th (it was before daylight, until the passage was written with a sunrise in it). The hurt go ashore. Captain d'Auvergne receives the captain at the castle, and says what he sees: nobody, the hurt only, some sound men, or all of them. He had been told of a hundred and twenty who could march, and blames nobody for it. The sound men are the captain's until the 6th, under M. de Kergoat. If there are none, the raids are for her own people, with the marines if the admiral lent them, and he wants those back. If the ship lay on the sand and the coast was warned, that is spoken of too.

**The passage there** (`src/exercise/books/hurt.ts`, "From the beach to Jersey"; T293), which is played before it (`service.jersey` is `passage`, then `due`). The nights are told apart by facts of the event `at-gorey`: who was brought, by night or by day, crowded or not, whether men sat in the launch, whether anybody died.

- The officer who had the cutter tells of one man, who was told to get into the boat, and fetched another instead. If all were brought off he is asleep on deck. If some were left he is not in the ship. If only the hurt came he was still in the water. If nobody came, the officer tells of the men who stood back under the trees for the four. The captain then stays on deck until the morning. He went down to an empty lower deck at first, and the user had that cut (2026-12-31, T313).
- Below there are Mr Rennie and the doctor, the eldest sister, and the captain's cabin with the hurt in it.
- In the morning Mr Rennie says that one of the hurt has died (the user: "Yes, one, told plainly"). It happens on every night on which two or more of the hurt came aboard. So one fewer is landed at Gorey, and Captain d'Auvergne counts one fewer there and on the stair (`landedAtGorey` in `royalists.ts`). What anybody thinks of the captain still goes by all whom he brought off.
- No answer changes anything. There is no choice about the cabin, for the sisters have settled it before he comes down.

**The choice.** To sail before light, or to lie at Gorey until the four are to be fetched. The second is asked about once more, because it passes over the week. It costs three steps with every officer and with her people, and two with Captain d'Auvergne, with Sir Edmund, and of his name as a seaman (`LAY` in `src/exercise/service.ts`, ESTIMATES). The user, 2026-12-30: "Between utter disgrace and a little with everyone. The crew and officers lose a lot b/c there's no chance of prizes and maybe this captain is shy ... Less so but still significant with Jersey captain, and Sir Edmund: I thought he had more steel to him than that". "Shy" is the sailors' own word for a man who will not fight, and one of them says it under the stern windows. Then the week is told in a few lines, and the pickup is next. M. de Kergoat's people stay on shore.

**The week** begins at eight on the 30th, to the south of Jersey (`outOfGorey` in `src/exercise/week-bay.ts`), and every passage is reckoned from there. She is always round that corner by eight: with a foul wind she weighed the earlier. The council can be called at once, and sits crowded in the cabin.

**What each number means.** `ChannelNight.brought` is everybody, and `hurt` how many of them were hurt. Captain d'Auvergne's esteem and Sir Edmund's go by everybody, and the rest of the service's by the raids (T295). The report at the end of the mission says that the hurt went ashore on the 29th, and brings home on the 6th only those who fought. A night with no `hurt` in it is an older one, and its week and its end are as they were.

**What differs from what was asked.**

- A landing that is skipped counts as a hundred and fifty brought, thirty of them sound (ESTIMATE).
- The scene has listed answers only. The captain cannot speak in his own words there.
- It shows pictures that the game has already. Those of the deck at evening and of the castle are still cards with words on them.

**Whole weeks, measured** (`npx tsx scripts/royalist-weeks.ts --seeds 600 --came 0,30,50,70 --by-hours`; `--offing` begins them where they began before). An ordinary coast. Each has raids, batteries destroyed, and ours killed and wounded, for one week. Before is from the offing, and after is from Gorey.

- The officers' first plan:
  - no sound men: before 2.11, 0.90, 10.1 and 30.2; after 2.06, 0.89, 9.3 and 27.7
  - thirty: before 1.98, 1.23, 1.9 and 10.5; after 2.00, 1.22, 1.7 and 9.0
  - fifty: before 2.13, 1.44, 1.3 and 6.5; after 2.07, 1.35, 1.2 and 5.3
  - seventy: before 2.13, 1.48, 1.0 and 4.6; after 2.06, 1.41, 1.0 and 3.9
- The patient captain, who looks at each landing by day and lands late in the night:
  - no sound men: before 3.25, 1.30, 16.8 and 51.2; after 3.07, 1.12, 16.1 and 48.9
  - thirty: before 3.38, 1.71, 7.6 and 32.4; after 3.31, 1.50, 8.3 and 34.5
  - fifty: before 3.41, 1.92, 5.1 and 22.7; after 3.40, 1.72, 5.8 and 25.5
  - seventy: before 3.44, 2.00, 3.9 and 17.9; after 3.42, 1.83, 4.2 and 19.5

To begin from Gorey costs the patient captain about a fifth of a battery, and the officers' first plan less than a tenth.

**Found.** A hundred or more brought to Jersey is enough for the Admiralty to approve the mission, even if nothing is done in the week (`AS_HE_ASKED`). The hurt alone are a hundred and twenty. It was left as it is, for the user to say.
