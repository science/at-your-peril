# The weatherly lugger, measured (T171, 2026-12-21)

The first command over seeds 1 to 20 for each plan, in real damage, the escorts under the commodore's orders, no
`--nerve`. "Before" is `main` without T171; "after" is T171 on top of the same `main`. Made with:

    ./scripts/test.sh escorts straight ruse demo hunt hunt-chain --seeds 1-20 --damage real --escorts coordinated

It was measured twice, because T177 changed how the Marie-Jeanne is closed in the middle of the work.

**The brig-first "after" figures of the first two measures were played with a fault** in T171, since mended: with the sloop to
windward of her, the lugger beat up towards it. The third measure below is theirs, on the mended code. The lugger-first plan, `hunt`,
played the same line for line after the mend at the six seeds tried (1, 2, 6, 15, 17, 18); `hunt-chain` was not tried again.

**The plans.** `straight` fights under our own colours, the brig and then the lugger, and takes no merchant, so it can never
make par. `ruse`, `demo`, `hunt` and `hunt-chain` take the Marie-Jeanne first under French colours. `ruse` and `demo` then
fight the brig first, `hunt` and `hunt-chain` the lugger. `hunt` fires round shot throughout. `hunt-chain` fires chain at the
lugger until our officers say a sail or a mast of hers is gone, and then round.

"Got away" is the brig struck, the lugger not, and the sloop out of her long guns' reach when the game ends. The minutes to
the brig's striking are from the first gun, a median over the games in which he struck.

## First: main at 785edbd (before T177)

- **`straight`:** won 16, then 2. Lost 4, then 4. She got away in 0, then 14. Our men out 45.0, then 44.1. The brig struck
  at 31 minutes, then 40.
- **`ruse`:** won 19, then 4. Lost 1, then 3. Got away 0, then 13. Men out 38.9, then 36.0. Par 12, then 0. Merchants taken
  13 both times. The brig at 33 minutes, then 27.
- **`demo`:** won 17, then 2. Lost 3, then 3. Got away 0, then 14. Men out 45.8, then 35.0. Par 16, then 2. The brig at 32
  minutes, then 45.
- **`hunt`,** after only: won 19, lost 1. Par 19. Men out 31.1. The lugger beaten in all 20. The brig at 53 minutes.
- **`hunt-chain`,** after only: won 12, lost 8. Par 12. Men out 54.9. The lugger beaten in all 20. The brig at 75 minutes.

The two lugger-first plans here were played with a mended script. In the first run, at seeds 5 and 8, the orders for the Furet
stood on a merchant our people had taken for her, and the guns never fired (ticket T184). The script now gives them again
when the Furet is named, as a player would.

## Second: main at eb902f2 (with T177)

- **`demo`:** won 12, then 4. Lost 8, then 3. Got away 0, then 13. Men out 48.4, then 36.3. Par 12, then 4. The brig at 41
  minutes, then 48.
- **`hunt`:** won 12, then 15. Lost 7 with 1 unfinished, then 5. Men out 46.5, then 45.6. Par 12, then 15. The lugger beaten
  in 20, then 19. The brig at 57.5 minutes, then 64.
- **`hunt-chain`,** after only: won 13, lost 7. Par 13. Men out 49.4. The lugger beaten in 17. The brig at 73 minutes.

## Third: the brig-first plans on the mended code (2026-12-22, T171 and T185 on main at f1812e8a)

"Before" for `ruse` and `straight` is recalibrate's measure of main at 1bf0193, without T171; for `demo` it is the second measure's (eb902f2).

- **`demo`:** won 12, then 4. Lost 8, then 3. She got away in 0, then 13. Men out 48.4, then 36.0. Par 12, then 4.
- **`ruse`:** won 15, then 1. Lost 5, then 2. She got away in 17 after. Men out 43.5, then 28.1. Par 8, then 1. Merchants taken 13
  both times.
- **`straight`:** won 16, then 2. Lost 4, then 4. She got away in 14 after. Men out 45.0, then 44.1.

The mend itself changed little: the demo's plan had 4 won, 3 lost and 13 away with the fault as well. It matters where she lies well
to leeward when the brig strikes, as in the test that found it.

## Fourth: the lugger hunted draws the fight to the brig (T205, 2026-12-23)

The plan `hunt`, seeds 1 to 20, real damage, coordinated. "Before" is main at b26ba29; it gives the same games as main at 73dbc695. A
minute is "hunted" when both escorts fight and our broadside threatens her. "Towards" is her head within 60 degrees of the brig's
bearing, "away" past 120. The probe was a script of the session's own, and is not kept.

- **Hauling off, not yet recalled, the brig over four cables from us:** 38 minutes, then 29. Towards him in 8% of them, then 41%.
  Away in 79%, then 38%.
- **All the hunted minutes:** 355, then 381. Towards him 40%, then 37%; away 39%, then 41%. Most of them are spent within his support,
  where nothing was changed.
- **She goes on firing:** in 46% of the hunted minutes, then 46%. **He fires more:** 37%, then 44%.
- **From first hunted to the first ship struck:** a median of 22.5 minutes, then 21.5. The lugger struck first in all 20, both times.
- **When she strikes,** his guns reach us in 19 games of 20, then 18.
- **The day:** won 18, then 16. Lost at seeds 13 and 14, then at 2, 4, 6 and 13. Our men out 37.3, then 41.0; the brig's 38.8, then 35.8;
  the lugger's 23.1 both times. Seven games are the same line for line.

So it does what was asked for where she was alone, which is about a fifth of the time she is hunted. 18 wins against 16
over twenty seeds is within chance. Nothing was tuned.

## What it says

- **The brig first, the lugger gets away** in 13 to 17 games of 20. The sloop is not beaten more often for it: what
  were wins are now days won in part.
- **The lugger first makes par** at 19 and then 15 of 20. While the brig fights she stays to support him, within the
  carronades' reach, and seldom gets clear. This is the user's foresight: "likely the lugger will escape if she is not hunted
  before the vigilante."
- **Lugger first was worse after T177 than before it** (19, then 15). T177 also cost the brig-first plan on `main` alone (par
  16, then 12). Four games in twenty is near what the seeds scatter by; its cause was not looked for.
- **Round shot is the better at the lugger, but not by a settled margin.** The first measure had round at 19 and chain at 12,
  with no seed that chain won and round lost. The second had 15 and 13: round alone won five seeds, chain alone three. The likely
  reason for round is that she need not be crippled to be caught while she stays by the brig, and chain meanwhile spares her
  people and her guns; that was not tested apart.
- **Her support of the brig,** in the first measure (the share of his fighting minutes she lay within four cables of him) went from 62% to 70% in
  the ruse, 67% to 72% in the demo's plan, and 81% to 74% in the straight fight.

Nothing was tuned toward any of these figures. The plans were drafted on seeds 21 to 32, not on those measured.
