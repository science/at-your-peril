# Level 3, when her captain's order to board stands

Measured 2027-01-02. The user saw the figures and said: "Yes, put it in."

## The fault and its mend

- In an open-sea fight the French captain weighs boarding for himself (`src/orders/boarding-mind.ts`), and orders it when he likes the look of it.
- The escorts' rule for a beaten sloop (`stepPress` in `src/orders/press.ts`) took the order from him at its next step. That rule runs in every level with a convoy, and level 3 has one.
- He then decided again ten seconds later, lost that order too, and had used up his two tries.
- **The mend:** in the open fight, an order that is his own judgement is his to give up. An order to board that is not his own is treated as before. Nothing in how he judges was touched.

**Looked for elsewhere:**

- `hand-to-hand` and the lesson have no convoy, so the rule never ran there and his order always stood.
- The fight joined to mission 1 (`boarding-in-mission-1.md`) goes through the same line, and is mended by the same change. Its figures were taken with his order put back at every step, so they stand.
- Mission 1 as it is played has no open fight. Nothing changes there.

## How it was measured

- `scripts/picket.ts --do order --fight --soldiers 50`, with counters added in a scratch copy. Mornings 1 to 36, the same before and after. She is brought to action in 32 of them.
- Four plans: lying off with the guns; guns first and then in to board when Mr Ashby would go (`--ready near`); straight in (`--board`); and a captain who chases her, opens fire, and gives no more orders.
- "Men" is our seamen killed and wounded when the fight was settled. The soldiers are not in it. Where the fight was never settled it is those down at the end. The spread is one standard deviation.
- "The *Pelican* taken" is at the end of the morning, mostly by the frigate.

## What came of it, of 32 fights each

**Lying off with the guns**

- Won: 30 before, 31 after.
- Men: 29.1 (spread 19.6), then 27.8 (18.2). Minutes: 25, then 26.
- The *Pelican* taken: 5, then 5.
- He meant to board in 16, and was fast to us in 5. We carried her in three of those, and the ships parted in two.

**Guns first, then in to board**

- Won: 32 before, 30 after.
- Men: 28.5 (20.1), then 33.0 (25.5). Minutes: 22½, then 23.
- The *Pelican* taken: 6, then 9.
- He meant to board in 17, and was fast to us in 2. The ships parted both times, with 91 and 73 men down by the end. One of the two fights was lost; the other was won, and the frigate took the *Pelican* afterwards.

**Straight in**

- Won: 31, then 31.
- Men: 44.3 (22.9), then 43.9 (22.6). Minutes: 21½, then 21½.
- The *Pelican* taken: 8, then 9.
- He meant to board in 4, and was never the one to make fast: we were there first.

**No more orders once he has opened fire**

- Won: 13, then 14.
- Men: 41.3 (25.9), then 39.9 (24.9). Minutes, when it was won or lost at all: 28, then 50.
- The *Pelican* taken: 7, then 6.
- He meant to board in 13, and was fast to us in one. She struck on our deck.

## What it says

- **He boards in 8 fights of 128, one in sixteen.** In none of them did he carry us. We carried her in three, she struck in one, and the ships parted in four.
- **He means to in 50 of 128.** Mostly she strikes first, or he gives it up: after a quarter of an hour (12 times), or because he has grown too weak (6), or because we are too far off (1).
- **No plan's figures move by more than chance would move them.** By the same mornings, in men: lying off 1.3 fewer, give or take 1.6; guns first 4.6 more, give or take 3.9; straight in 0.4 fewer, give or take 0.5; no more orders 1.3 fewer, give or take 1.5.
- **The plan that may have lost by it is guns first and then in.** It is the one that waits close by her, where he can reach us. Two fights that had been won were lost, and the *Pelican* was newly taken in seven mornings and saved in four. That could still be chance.

**Is the clever way still the clever way?**

- Against straight in, yes: it saves 10.9 men, give or take 5.7. Before the mend it was 15.9, give or take 5.2.
- Against lying off with the guns it was even before (0.6 fewer, give or take 3.0). Now it costs 5.2 more, give or take 4.4. That is not sure. But if there is a best way here, it is lying off.
- Doing nothing more is still the poor way: 14 won of 32.

## Seen on the way, and not mended

- **He does not make more sail to come up with us.** When he orders his ship laid aboard he sets plain sail. In the morning that was read step by step, our captain ran on at nine knots under more, and the corvette fell slowly behind for fifteen minutes till he gave it up. A captain who means to board would set what he needed.
- Lying off, he holds his order for about nine minutes on the average. It is the time that the guns have at him as he comes.
