# Called on deck: a prototype

2026-12-26. Built overnight, after two newcomers played mission 2 through and were bored in its week. One of them was told in the evening that three French vessels had come out to look at the sloop, and wrote:
"THREE FRENCH VESSELS CAME OUT and I was not called on deck! Exactly what I've wanted all week." This is that morning, played on deck. Nothing in the career has changed. Whether the week has it is the user's decision.

## How to start it

    npm start called-on-deck

It is started by name and is not in the level menu. `orders` in the game reads the orders again. `--seed N` plays the same day again; seed 2 is the one to begin with: they come on and fight, and on it every plan of the script but running away and doing nothing took a vessel or drove one ashore. Seed 47 is a slower day.

## What it is

Eleven in the forenoon, 4 December 1796, two days before the pickup. The *Pelican* is looking into Binic when a gun-brig (twelve long 6-pounders), an armed lugger (eight) and an unarmed chasse-marée stand out to look at her. They are a mile and a half off when he is called.
The master would draw them off under easy sail and turn on them three miles on. The first lieutenant would stand in at once. Each puts it in a sentence or two, with the orders for it in brackets. Which course draws them furthest from any battery is worked out for the day's wind.

**What he can do.** Everything is in orders the game already had, and all of it reads offline:
- stand in at them;
- draw them off, and turn when he chooses: the officers say how far they have come, and when one of them could be had before she reached a battery;
- cut one off as they run, for they do not all make for the same port;
- look like a slack ship, or send the people below, which makes them bolder;
- show French colours. The brig then makes the private signal, which he can't answer. `gain time` puts her off a little;
- follow them in under the guns;
- leave them.

**The French** (`src/orders/sortie.ts`). Their leader has one character, drawn for each day: how bold he is, how near he comes, how long he looks, how far from home he will go, and how well he judges another ship's sailing. He thinks again every ten seconds, from what he sees.
- A careful one will not have a vessel of his where the sloop could turn and catch her. A bold one follows, and fights.
- He judges that by the same reckoning our officers use: each class's best speed by the sail tables, in this wind, to the nearest battery.
- He breaks off when a tenth or so of his people are down, a mast is gone or his consort has struck, and sooner or later in any case. Going home, each makes for the nearest port the sloop can't bar. One caught alone turns and fights.
- Beaten within a mile and a half of a beach, a captain runs her ashore and his people wade in, as pressed coasting escorts did in those wars. Only out in the bay does he strike.
- In a fight the brig and the lugger have the coded captains of the first command, working together.

**The pilot** keeps her off the ground while she chases (`src/orders/sortie-pilot.ts`). Without him, the order "make for the gun-brig" put her on the Roches de Saint-Quay inside twenty minutes.

**The end** says in words what the day gained and cost: what was taken or driven ashore; the men hurt, and the men gone away in prizes; whether she is fit to be off the cove on the sixth; and where the guns were heard. Guns on this side of the bay draw the troops
away from the cove. Guns within five miles of the cove bring them to it. It is no score. If she is stove in on the rocks, the day is over twenty minutes after, and it says so (2026-12-28).

## Measured

`npx tsx scripts/called-on-deck.ts [plan...] [--seeds 1-16] [-v]` plays a plan as a player would, from what is said on deck. Ten plans, each on the same 16 days. "Ashore" is a vessel that ran herself on the beach.

- **Heaves to and does nothing:** nothing taken, two ashore; 7 men hurt a day on the average, 36 on the worst.
- **Runs, and does not come back:** nothing taken; 3 men, 53 on the worst.
- **Stands in at the brig, and leaves her if she gets in:** 2 taken, 4 ashore; 8 men, 34 on the worst.
- **The same, and follows her in under the guns:** 3 taken, 11 ashore; 11 men, 34 on the worst.
- **Draws them off and turns when told one can be had:** 3 taken, 4 ashore; 10 men, 48 on the worst.
- **The same, looking like a slack ship:** 4 taken, 5 ashore; 13 men, 57 on the worst.
- **The same, but holds on longer before turning:** 5 taken, 3 ashore; 10 men, 62 on the worst.
- **Goes for the chasse-marée:** 9 taken, 5 ashore (the plan goes on to the lugger afterwards); 7 men, 28 on the worst.
- **French colours, then his own:** 6 taken, 4 ashore; 5 men, 22 on the worst.
- **French colours, gaining time:** 6 taken, 5 ashore; 6 men, 36 on the worst.

**No plan is best every day.** I had to weigh one thing against another to say so: a warship taken counts 3, the chasse-marée 1, one run ashore six tenths of that, guns heard to the westward a half, and every twelve men hurt takes 1 away. The weights are mine. By them the best plan was
French colours with time gained on 6 days, French colours alone on 4 and following her in on 4 (ties counted for each); three others were best on 2 days each. Doing nothing was never best, and nor was running.

**The false colours come out best on the average.** I did not weaken them to change that. I did make a careful captain wait a mile off for his answer, because a prudent officer would.

**She was never crippled.** In these 160 days not one mast or yard was lost, and she was not taken. An earlier version, before the last changes, had her taken once, with 73 men down. So the stake the officers name, her spars, is hardly at risk. What she loses is men.

**How long it lasts:** 45 to 65 minutes of the game's time for most plans that do something, 16 minutes at the least and three hours and a half at the most. Two to fourteen reports in that time stop the clock because they ask something of him, besides what any level stops for. How long it takes a person I have not measured.

**No guns were heard at the cove** on any of these days. That part of the stake was never touched by a plan of mine; it would take a chase to the eastward.

**The ordinary levels play as before:** the golden check matched all 26 scenarios in its baseline.

## Played by hand

Six games with `play.ts`, reading only what is said on deck. But I had written the French captains, so I knew how they think. The first three were on earlier versions. The last two were played to their closing words.

- **Seed 21.** Followed the master's advice, looking slack. They came five miles, and I held on too long: they put about, and I had nothing. It was thirty-eight minutes of waiting. The day now begins with them a mile and a half off and not two and a half, and the officers say how near they are.
- **Seed 34.** French colours, and the people below. The brig made her signal and stopped nine cables off, and I felt the minutes go. When I hoisted our own they ran, and I followed them in under the Roselier. The day was then declared over while I was still engaging; that is mended.
- **Seed 47, looking like a slack ship.** The best. Drew them off, turned when the pilot called a shoal, was raked by the brig while I fought the lugger, saw the brig's fore course catch fire, and took the lugger with one man wounded. After it there was half an hour with nothing to do. The day now ends sooner when there is nothing left to catch.
- **Seed 62**, on the last version but for wording. French colours again; they ran, and parted, and I had to choose one. A half-hour's beat to windward after the brig followed. I stopped as she got in under the guns.
- **Seed 47 again, as the master advised and nothing more.** I held on for five miles, as I had at seed 21, and they went home. An empty morning, 58 minutes long. It showed a fault: the day was declared over while the pilot had only turned her from the chase for a shoal. That is mended, with a test, and the measure run again: the figures above did not move, but for a minute or so in the length of one plan.
- **Seed 2.** I turned on the brig as soon as she cleared for action, never changed my mark, and said yes to every officer. Forty-two minutes, both of them on me, raked across the stern, 23 men killed and wounded, and all three got home. The officer of the watch had told me at the eleventh minute that the lugger was the one to go for, and I had not listened. It was the most exciting of the six and I would play it again.

I looked at the pictures of seed 47 from the deck and in the god view. The god view shows it all. From the deck, at the one moment I looked, the captain faces his own forecastle: the French are only labels at the edge until he turns his head.

## Is it fun?

**Yes, when they follow or fight. On more than half the days they would sooner go home.**

What works:
- **Being called, and two officers who differ.** There is something to decide in the first minute.
- **"If we went about this minute, sir."** Turn now, or bring them further, with a mile between us.
- **The brig's signal,** and the three minutes after it.
- **They part company,** and he can chase only one.

What still drags:
1. **A careful captain goes home whatever is done.** On 9 of the 16 days the leader was a careful man. Drawing them off gained nothing on 10 days of the 16; following the brig in gained something on 12. So there is an answer to him, at the cost of a battery's fire. But a player who does not find it has a thin morning.
2. **Beating up after a brig that is going home** can take half an hour with nothing to say but `next`.
3. **The guns in a fresh breeze.** Under all sail, the first lieutenant says the lee ports are under, then that the guns are run out, then that the ports are under, every minute. It is an old fault of every level (and he says "One guns"). I left it, since mending it changes the other levels.
4. **The master's warnings in a close fight.** With two of them about her, he asks every minute whether to alter course so as not to be raked. Each is right, but it is a great many yeses. It is the same in every fight in the game.
5. **"The lugger" is asked about each time:** the Bergeronnette, or the chasse-marée? Their names are understood at once.

## Stand-ins, and what I chose

- **The battery at Binic** is my ESTIMATE: two 24-pounders. So are the two on the Pointe du Roselier. I found no source for either.
- **The bay dries** for a mile off Binic, and the game's coast has no harbour there, so they lie a mile from their guns.
- **The coast's signal posts** are left out: nobody ashore passes word of the sloop.
- **The French vessels' names** are invented, and how bold their leader is, is drawn evenly from timid to rash. I know of no figure for that.
- **He strikes, runs ashore or breaks off** at shares of his people that are ESTIMATES, named as such in the code.

## Where it lives

Everything is behind `World.sortie`, which only `src/cli/called-on-deck-level.ts` sets. The French are in `src/orders/sortie.ts`, what our officers make of them in `sortie-watch.ts`, the pilot in `sortie-pilot.ts`, the aim of the moment in `sortie-aims.ts`, and every word in
`src/present/sortie-words.ts`. Tests: `test/orders/sortie.test.ts`, `test/cli/called-on-deck-demo.test.ts`.

## Questions for the user

1. **Should the week have it?** Recommended: yes, once, on the morning when the week now says that vessels came out. What the day cost and gained would then count in the week. That needs a change in the week's own files, which I have not touched.
2. **Should the week choose a bold French captain more often than chance?** Recommended: not by tuning him. Let the week call the captain on deck only when they follow or fight, and tell the other days in a sentence, as now.
3. **May the sloop's own state matter afterwards?** Men hurt, and men gone in prizes, would make the boat's crew weaker on the sixth. Recommended: yes. It is what makes leaving them alone a real choice.
4. **Should an officer propose the French colours?** Nobody does now; the orders only say that the colours are left to him. Recommended: leave it for him to find.
5. **Shall I mend the gun-port reports for every level?** Recommended: yes, by itself, since it changes what the other levels print.
