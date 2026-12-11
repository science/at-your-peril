# Questions from the evening run (2026-12-10)

Your direction: work through T2 (fog for every ship), pitch in the sea state, the wreck of a fallen
mast and emergency stays, T3 ("make for" and "intercept"), bow and stern chasers, and towing, each
planned and then built test-first, with questions gathered here instead of waiting for you. Each
section names the plan it belongs to. Where a question has a default, the default is what was
built; your answer can change it later.

## T2: fog for every ship (`docs/design/fog-for-every-ship.md`)

1. **Where the opposing captain searches.** Built: once, as he loses her, he steers for where she
   would be on her last course and speed by the time he could get there (at most ten minutes
   ahead), and holds that course until he sees her again. Alternatives: he heaves to and listens
   (for her guns, her bell); he works a box search; or a careful captain makes for the weather gauge
   and an eager one stands for her. Is the plain guess enough for now?
2. **Should he ever give up?** Built: he holds the search course forever. A sham fight in fog could
   end with the ships miles apart. A limit (say 20 minutes, then he heaves to or returns to the
   exercise's start) is easy to add.
3. **The convoy's French commanders** (`convoy.ts`, the first-command session's area) still reason
   from the true range for their belief and their station on the brig. And any ship's "keep station
   on her", ours included, follows her true place in fog. Mending those touches the convoy's belief
   and the station keeper, and I have left it to the first-command session. Shall I raise it as a
   ticket (T4) on the roadmap?
4. **Our ship's master in fog.** The same fault on our side: an order to keep station on a ship lost
   in fog is still kept by her true position. Should the master say "I've lost her, sir" and hold
   his course, as the opposing captain now does?
