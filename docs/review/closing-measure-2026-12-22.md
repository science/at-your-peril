# Closing a ship that is astern, measured (T186, 2026-12-22)

Told to close a ship lying astern of us, the master lets her come up if she is coming on (the user, 2026-12-11). He used to go on
waiting when she did not come up. Now he looks every five minutes, and goes to her if the range is not coming down.

The first command, seeds 1 to 60, real damage, the escorts under the commodore's orders. "Without" is `main` at c6537c3, which
has T171 and T184. "With" is T186 on top of it. Made with:

    ./scripts/test.sh escorts hunt ruse --seeds 1-60 --damage real --escorts coordinated

## How long he takes

From the order "close the Vigilante" to within 600 m of her, in the ruse. These are the 13 of the first 20 games in which the
Marie-Jeanne is taken first.

- **Without:** mean 24.5 minutes, median 12, longest 75.
- **With:** mean 14.2 minutes, median 12, longest 28.
- Four of the 13 changed: seed 3 from 52 minutes to 23, seed 10 from 10 to 7, seed 15 from 75 to 22, seed 20 from 69 to 20.

## What it does to the fights

- **The lugger first (`hunt`),** without, then with: won 50, then 50. Par 50, then 50. Our men out 41.0, then 38.9. Merchants
  escaped 131, then 129. 46 of the 60 games are the same line for line. Seed 39 was lost with it and seed 53 won.
- **The gun-brig first (`ruse`),** without, then with: won 4, then 7. Lost 7, then 9. The lugger got away in 49, then 44. Par 2, then
  4. Our men out 30.4, then 32.8. Merchants escaped 192, then 181. 43 games are the same.

Neither difference is more than the seeds scatter by. The change is made because he did not do what he was told, and not for the fights.

## Before T171 was on main: the ruse and T177

The ruse at seeds 1 to 60, before T177 and after it: won 51, then 48. Par 32, then 26. Merchants escaped 107, then 143. A first form of
T186, since replaced, made it 46, 22 and 143. So the minutes lost in closing do not explain T177's lower par, which did not
come back when they were mended. Its cause has not been found.

## The demo's plan at seed 1

The minutes waited, 0 to 8, before the lugger is closed, are the same with and without T186. In real damage seven of nine make par
(not 3 or 6). In umpires' damage five of nine do (not 0, 3, 4 or 6). Both demo tests wait two, and both play in real damage, since the level sets it.
