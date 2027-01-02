# Boarding in mission 1, and the opening of the lesson in boarding

Measured 2027-01-02 for T315, on `main` at 83f7c11 with the lesson's landing. Nothing in the game was changed for it.

## In short

- **The option `--boarding` makes mission 1 harder for a captain who plays on as he did:** the sloop is lost in 19 games of 80, against 7 without it. His men down are the same on average.
- **That is the company's nerve, and not boarding.** The option turns `--nerve` on with it, and nerve alone loses 17 of 80.
- **The option does not let anybody board.** A fighting enemy is refused in the first command with it or without it. To measure boarding at all, the open fight of level 3 had to be joined to the day in a scratch copy of the measure.
- **Joined, boarding is rare:** the French captain meant to board in 24 games of 80 and was fast to us in 3. A captain who boards as soon as Mr Ashby says she is ready was fast to her in 4 of 80, because she mostly strikes to the guns first.
- **The lesson's opening is best left as it is.** A less beaten brig gives fewer boardings, not more.

## 1. The first command

### How it was measured

- The fight measure's own plans (`scripts/escorts.ts`), in real damage, the escorts together. `straight` fights the brig as soon as he can. `demo` takes a merchant by the ruse first, then the lugger, then the brig.
- Forty games of each plan, seeds 1 to 40, the same in every row: 80 games a row, 400 in all.
- "Men down" is killed and hurt together; the measure does not part them. The spread given is one standard deviation.
- The two joined rows are a scratch harness and not the game: `beginOpen` for the gun-brig *Vigilante* within a mile, as level 3 does it. The lugger keeps to the old rules.

### The sloop lost

- Option off: 7 of 80 (straight 0 of 40, demo 7 of 40).
- Nerve alone: 17 of 80 (4 and 13).
- `--boarding`: 19 of 80 (4 and 15).
- Joined, he plays on as he did: 16 of 80 (5 and 11).
- Joined, and he boards when she is ready: 16 of 80 (3 and 13).
- Seed by seed, `--boarding` lost 15 games that were not lost without it, and saved 3. Chance alone would do that about once in 120 times. Between the four rows with nerve in them there is no difference that forty seeds can show.

### Our men down

- Option off: 37.7, spread 19.9 (straight 31.2, demo 44.1). Half the games lie between 21 and 53.
- Nerve alone: 39.1, spread 22.8 (31.9 and 46.2).
- `--boarding`: 39.0, spread 21.9 (35.2 and 42.7).
- Joined, plays on: 37.5, spread 21.9 (35.3 and 39.7).
- Joined, boards when ready: 39.3, spread 21.4 (36.8 and 41.8).
- By the same seeds, `--boarding` costs 1.3 men more, give or take 2.4: nothing that can be told from none.

### The fights

- The brig beaten: 73 of 80 with the option off, 68 with nerve, 67 with `--boarding`, 68 and 69 joined.
- Par met (by the demo plan; the other never meets it): 10, 11, 8, 9 and 7 of 40.
- The brig's fight, in the middle game: 21½ minutes off, 24 with nerve, 24 with `--boarding`, 22 joined, 25½ when he boards.
- The captain struck down: never with the option off; 14, 15, 21 and 19 games of 80 in the others. About four in ten of those games are lost.

### How often the French board us

- **As mission 1 is now, only when we are already beaten** (`press.ts`): an escort musters her boarders when three in five of our men are down, or the ship cannot be handled. Those are the lost games above, with the option or without it.
- Joined, her captain made up his mind to board in 24 games of 80, and was fast to us in 3. Of the three: she struck on our deck in one, carried us in one, and in the third we were beaten with 76 down.

### Boarding her when Mr Ashby says so

- He said she was ready in 56 games of 80, after 14 minutes of the fight in the middle game.
- In four of them we were fast to her, and all four took her: three carried, and one struck with our people aboard. Our men down in the whole day were 43, 59, 63 and 68.
- In nearly all the rest she struck to the guns while the master was taking us in.
- Against the same seeds without boarding it costs 1.8 men more, give or take 1.0. It loses no more ships.
- So at the strength of this brig, ready to be boarded and ready to strike come at nearly the same time. Boarding is worth little here, and that is an answer about these two ships and not a fault.

### Is anything broken by the option alone?

- Mission 1's own tests were run with the option forced on (14 files): 143 of 145 pass. They cover the ruse, the summons, warning shots, possession by boat, prizes, signals, the player's words and the letter.
- The two that fail are the two demo scripts that must win at seed 1. With the option on, that day is lost: the captain is struck down, and the brig takes the sloop. If the option ever becomes the rule, both scripts want another day.
- The letter from prison and the court martial read right, and tell of the captain's wound and of the men who ran from their guns.
- "Can we board her now?" is not understood in mission 1. "Board the Vigilante" is refused, since she has not struck.

### What joining the fight on deck would break

Each was seen in a game played through, and each must be mended before boarding is joined to this mission.

- **The day stops when the fight with the brig does.** `session.ts` writes "The level is over" and refuses every order after it, with the lugger and the convoy still there. The measure had to undo this.
- **The sloop carried on deck does not end the day.** There is no letter from prison and no court martial; Mr Ashby goes on with his reports.
- **A brig carried on deck is not ours.** With our people in her, Mr Ashby asks for the cutter to take possession. If the day ends first, the letter says "I could not take possession of them".
- **Her captain's order to board is cancelled within a step.** See the next section.

### A fault in level 3, found on the way

- `stepPress` (`src/orders/press.ts`) takes away any escort's order to board unless the sloop is beaten. It does this in every game with a convoy, and level 3 has one.
- Her captain's own judgement (`laying-on.ts`) gives that order in the open fight, and it is gone in the next step. Over four mornings of `picket` he had made up his mind in 5,750 steps, and his order stood at the start of 4.
- So no French captain can carry a boarding through in level 3, and its measured figures were taken without them.
- The smallest mend: leave the order alone while the open fight is with that ship and he has made up his mind. Level 3's measures want running again after it.

## 2. The lesson's opening

Twenty seeds each, played by the book's words. Killed and hurt include the six already down when it begins. Nobody lost the ship in any of them. "Crossed" means that somebody of ours went over her rail. Minutes are of the game, and "ready" is when Mr Ashby says so, in the middle game.

- **As it is, 27 of her people down:** crossed in 13; she struck before anybody crossed in 7 (2 of them before she was touched). Killed and hurt 11.9, spread 5.5, of them 3.8 killed. Ready at 2.3 minutes; over in 13.
- **20 down:** crossed in 8; struck first in 12. Killed and hurt 16.8, spread 8.5. Ready at 5.8; over in 15½.
- **13 down:** crossed in 2; struck first in 18. Killed and hurt 24.1, spread 12.3. Ready at 8.4; over in 20.
- **6 down:** crossed in 4; struck first in 16. Killed and hurt 22.1, spread 9.7. Ready at 15.9; over in 29.
- **20 down, and better people (their quality raised by 2):** crossed in 8; struck first in 12. Killed and hurt 14.6, spread 6.5. Ready at 5.8; over in 15.
- **27 down, and better people:** crossed in 11; struck first in 9. Killed and hurt 10.8, spread 4.6. Ready at 2.3; over in 12.

Their confidence and belief already stand at the top, so quality was all of their nerve that could be raised.

Three more were tried:

- **33 down:** crossed in 5. She is ready from the first minute, and it is over in 7½.
- **27 down, and one gun of ours working instead of two:** crossed in 9. Killed and hurt 13.7, to 43 at worst.
- **20 down, and one gun:** crossed in 2. Killed and hurt 30.2, to 67 at worst; one game of the twenty did not finish.

**I would keep the present opening.** It gives the most crossings of the nine, and the lesson is there to teach the crossing. Only two others cost fewer men, and by one man. The wait for Mr Ashby's word is long enough to be noticed and short enough to be borne. Starting her less beaten does the opposite of what one would expect: the guns have longer at her, and she strikes to them.

Seven games in twenty still end with nobody over. The lesson says so then, and offers itself again.
