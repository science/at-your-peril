# Closing a ship on one course, measured (T189, 2026-12-22)

Told to close a ship, the master used to work back to the exact line of bearing he had begun on. Two hundred metres off that
line, three miles from her, he swung his head by up to 60 degrees, ran past the line and swung back. When she turned, the
line turned with her. Now, until the last ten cables, the line is the one he lies on at that moment. He steers for where she
will be, on one course.

"Without" is `main` with T186 and T187. "With" is T189 on top. The fights are the first command in real damage, the escorts
under the commodore's orders, seeds 1 to 60, played with `./scripts/test.sh escorts hunt ruse --seeds 1-60 --damage real
--escorts coordinated`.

## Our own ship

- **The brig closed in the ruse, seeds 1 to 20,** from the order to within 600 m: mean 24.2 minutes without, 19.4 with. The
  longest was 54, then 66. T186's entry in the handoff log gives 14.2, not 24.2, because it counts only the 13 games in which the
  Marie-Jeanne is taken first and the brig is near. Both sets, before T186, with T186, and with T189 on top:
  - those 13 games: 24.5, 14.2, 10.1 minutes;
  - the other 7: 48.7, 42.9, 36.9;
  - all 20: 33.0, 24.2, 19.4.
- **The straight fight's first close, seeds 1 to 8:** mean 63.5 minutes, then 55.5, and slower at none.
- **The lugger first (`hunt`),** without, then with: won 50, then 50. Par 50, then 49. Our men out 38.9, then 38.8. Merchants escaped
  129, then 108.
- **The brig first (`ruse`),** without, then with: won 7, then 8. Par 4, then 6. Lost 9, then 9. Merchants escaped 181, then 178. Our men
  out 32.8, then 39.3. Seed by seed that is 6.6 more men, with a standard error of 4.1: it may be chance, and it may not.
- No game is the same line for line, because every plan opens by closing the Marie-Jeanne.

## What it costs: the Marie-Jeanne comes later

She stands towards us once her master has read our French colours. A flag seen within 20 degrees of edge-on cannot be read.
Closing her steadily, nearly before the wind, ours streams along her line of sight for longer. The old swinging opened it to her now
and then. Over seeds 1 to 12 she came after 15.1 minutes without, and 17.8 with. The range is much the same either way.

At seeds 1, 4, 5 and 11 she now comes after more than 20 minutes, which is what the scripted games allowed. They now wait until
she comes, as a captain would.

## Our prizes

A prize signalled to close us, the Marie-Jeanne and the Vigilante in turn, from one and two miles on eight bearings, we lying to,
standing on under topsails, or turning after ten minutes. 96 runs each way, to within three cables, at most two hours.

- She comes up in much the same time: the means of the six groups move by 0.1 to 1.9 minutes, all but one of them down.
- She turns 4 to 37% less on the way.
- Three more runs come up within two hours. Single runs are up to 15 minutes slower.

## A French captain coming to board

Nothing changes for him. Beyond three cables he chases by intercept, and the changed lines run only beyond about ten cables (3.4 of a
ship with no way on). Counted in 12 boarding runs, from 6, 12 and 20 cables: he had the close in hand in 11, and the changed lines never
ran. In 16 fights no French ship used the close at all.

## The scripted games

Eight failed with T189. Played at seeds 1 to 8, the six that open with the Marie-Jeanne waiting until she comes, the eight hold 26 times of
64 without T189 and 22 with it:

- `first-command` 5, then 5. `sent-from-tow` 4, then 5. `first-command-strategies` (the brig first) 2, then 5.
- `first-command-real` 5, then 2. `first-command-demo` 2, then 1. `prize-signals` 3, then 1.
- `escorts-together` 1, then 1. `nerve-demo` 4, then 2.

Six are played at another seed, noted in each. At seed 1 the demo's plan no longer makes par, with the old opening at any wait from 0 to 8 minutes nor with the new at two: the lugger has not been made out
when it orders "close the Furet", and a script does not try again.

## Found here, and mended since by T191

Ordered to keep station on a ship lying to, the master may heave to astern of her instead ("Marie-Jeanne lies to, sir: I'll heave to here,
astern of her"). The two then drift apart, 390 m to 890 in 50 minutes, and he never goes back. It happens without T189 too (seed 5).
