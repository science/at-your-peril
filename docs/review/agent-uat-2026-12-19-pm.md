# Agent UAT, 2026-12-19 evening (session ce)

The coordinator asked for an agent UAT of the day's landings on main before the user plays next: the first command
played as a player would, offline, at several seeds.

## How it was played

`play.ts move` runs each move with `next`, which keeps the old fast-running stops by design (T115: "run on fast, normal
stops as before"). So it cannot show what the user meets at ×1 to ×5. For that, a scratch driver played the session as
the terminal does: orders typed, then wall-clock ticks of a quarter second at ×5 under normal auto-pause, printing
everything said and every stop, answering questions by kind or resuming. `play.ts` was used for the deck pictures.

Seeds: 1 (the prize by boat), 2 and 3 (the opening to 09:30, and the disguise at 3), 11 (the opening, the cutter, the
fight).

## What was tried, and what was found

- **The opening** (French colours, quarters quietly, a course or "close the Marie-Jeanne", ×5). The clock runs. At seed
  2, one stop in ninety minutes (the spare topsails question, raised with a new sail); at seed 3, four, each of a kind
  T115 keeps (the false-colours alarm, a new sail, each escort opening fire). The spare topsails question flags the
  prompt (`captain ⚑>`) and the clock runs on.
- **The merchants come to French colours after a while** (T114): the Marie-Jeanne bore up 20 minutes after our French
  colours at seed 11, 13 minutes at seed 3.
- **Fault, mended: `resume` never ran the clock past a waiting question.** T95 (the user, 2026-12-17) has `resume` at an
  officer's question ask it again, the clock as it was. Since T115 a question that can wait does not stop the clock, but
  it stays open; when the clock stopped for something else ("Sail ho!" at seed 11), every `resume` asked the spare
  topsails again and the clock never ran. Now T95 holds under aggressive auto-pause, and under normal only for a
  question that cannot wait (a danger, or a finding that stops, as false colours); otherwise `resume` runs on, the
  question open and flagged. The coordinator agreed it is the user's intent (T115's words). `test/cli/inquiry.test.ts`.
- **Readying the cutter and belaying it** (T113): "ready the cutter" musters her crew and names Mr Lisle; belayed while
  lowering, she is hoisted up again; being manned, "She's in the water, sir: shall I hoist her in?", and yes hoists her
  in; "belay that" after "steer north" belays the course, and a second "belay that" finds nothing in hand. Under way
  with two and a half knots, the first lieutenant warned that she might be stove, and she was: as designed.
- **Fault, mended: "hoist out the cutter" while she is being hoisted back in** answered "The hands are at the tackles
  already, sir." She now waits her own turn and goes out again once secured; status says "then out again".
  `test/cli/belay-boat.test.ts`.
- **The prize by boat** (seed 1): our colours on her beam, the Marie-Jeanne struck at 10:55, hove to, "send the cutter
  to take possession", taken by 11:02; no offer of a boat for her, before or after (T124). Not tried by signal in play:
  no second merchant struck within reach before the fight; the user's moment is a test (`test/orders/possession.test.ts`).
- **The fight**: stops at each escort opening fire and at the master's warning that she will cross our stern and rake us,
  and nowhere else in half an hour of action at seeds 3 and 11.
- **Fault, mended: our boat alongside was marked above the picture.** In a brig-sloop the cutter's name, set over her
  masthead, stood above the top of the picture, and her marker read "▲ The cutter alongside to starboard". She is now
  named at her gunwale, just over our rail where she lies (`markHeight`, `tools/deck/src/edges.ts`).
- **The deck pictures**: the cutter named over the starboard rail; the edge markers stacked on the right; the wind dial
  with its red no-go zone; the study's plot after "study the Vigilante" ("Vigilante opening, 3½ miles now; meet her
  steering NE in 7 h").

## Sent to the coordinator (design, not mended here)

- **The plot's meeting course at our present speed.** Hove to at half a knot, the plot says "meet her steering NE in 7
  h": true at that speed, of no use to a captain who would make sail to meet her (T118).
- **The disguise (T120), at seed 3:**
  - "Look like a slack ship", then "close the Marie-Jeanne": four minutes later the master said "I must make sail to
    keep pace with Marie-Jeanne, sir: all sail", which ends the slack ship's look, and nobody said so. Either he keeps
    within it while it stands, or he says he is ending it.
  - `status` shows neither the people below nor the slack ship.
  - "Have the people wave and cheer" was carried out with our own colours already up, "as to a friend".
  - With the people below and (for four minutes) the slack ship, the Marie-Jeanne gave the alarm at 08:37, against
    08:36 with no disguise.
- **The master cannot keep station on a merchant making under two and a half knots** (seed 1, "keep station on the
  Marie-Jeanne's larboard beam, half a cable off"): "We'll overrun Marie-Jeanne, sir: I cannot hold her under two and
  a half knots", and he was never on station in the hour that followed. The known limit of his ladder of spilled sails.
- **Repeated reports**: "The Vigilante will bear on our larboard side in two minutes" twice in a minute, and "Larboard
  guns bear" twice in six.

## Not tried

- 4b's fighting sail (T125): not on main when this was played.
- The prize by signal in play (see above).
