# What the sweeps change in the first command (measured 2026-12-19, ce)

The coordinator passed on the user's instruction: measure the sweeps' effect on the first command over 20 seeds, by the
ruse and the straight fight, as 4b measured the fight package, and report it without tuning toward a target. This is
that report. Nothing was tuned.

## How it was measured

- **The code:** `main` at b58d36b. It has 4b's fight package (T97, T98, T105 items 4 to 6, the yaw) and all of sweeps
  (S1 to S8, the calm rules and `--calm`).
- **The command:** `npx tsx scripts/escorts.ts ruse straight --seeds 1-20 --damage real --escorts coordinated`, run
  once with `--calm` and once without.
- **The plans:**
  - "ruse" closes under French colours;
  - "straight" closes under our own colours.
- **The captain is the coded one,** not a player. In the flat calm the script says "out sweeps" first, and answers
  "yes" when the first lieutenant asks to relieve the tiring men.
- **The calm** is the same as `--calm` in the game: no wind all day, and the level's rising breeze put off.
- **The outcomes:**
  - "won" means both escorts beaten;
  - "lost" means the sloop beaten;
  - "unfinished" means the day ended at the evening fog with an escort still fighting.
- **The full output:** each seed's line is in the scratchpad files `measure-calm-post4b.txt` and
  `measure-normal-post4b.txt`. The figures are summarised below.

## In the level's own weather: the sweeps change nothing

No ship got her sweeps out in any of the 40 games, because the wind never falls under a knot.

- **The ruse:**
  - won 18, lost 2 (seeds 13 and 16);
  - our men out of action, mean 28.5;
  - won fights took a median of 57 minutes.
- **The straight fight:**
  - won 19, lost 1 (seed 17);
  - our men out of action, mean 30.2;
  - won fights took a median of 46 minutes.

These are the fight package's own figures. The sweeps play no part in them.

## In a flat calm all day

All three ships swept in every one of the 40 games: the Pelican, the Vigilante and the Furet.

- **The ruse:**
  - won 7, lost 3 (seeds 2, 4 and 14), unfinished 10;
  - our men out of action, mean 37.6;
  - won fights took a median of 81 minutes;
  - the lugger lay on our quarter for a mean of 15 minutes, and raked us for a mean of 17.
- **The straight fight:**
  - won 4, lost 8 (seeds 6, 9, 11, 13, 17, 18, 19 and 20), unfinished 8;
  - our men out of action, mean 57.0;
  - won fights took a median of 145 minutes;
  - the lugger lay on our quarter for a mean of 15 minutes, and raked us for a mean of 20.
- **Our sweeps shot away:** in 37 of the 40 games, 120 sweeps in all, about three a game.

Compared with the level's own weather, by the coded captain:

- **The calm is far harder:**
  - wins fall from 18 to 7 by the ruse, and from 19 to 4 straight;
  - the fights run two to three times as long;
  - the lugger rakes us three to four times as long.
- **The cause:**
  - at 1¾ to 2½ knots under the sweeps the sloop cannot get out from under the lugger's raking position;
  - the brig sweeps too, and holds the range her long guns like;
  - of the 18 unfinished days, the lugger had lost no men in 9 (7 by the ruse, 2 straight): our guns seldom bore on her.
- **Nearly half the calm days end unfinished** (18 of 40). The fog came before both escorts were beaten.

## What this does not say

- It is the coded captain's play, not a player's. A player who uses the sweeps better, or who waits for the brig to come to
  him, may do much better. The user's playtest with `npm start first-command -- --calm` is the measure that counts.
- A flat calm all day does not happen in the first command as it is played. It happens only with `--calm`.
