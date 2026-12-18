# Overnight, 2026-12-17 to 18: what was done, what to play, what to decide

Written by the coordinator for the user's return on the afternoon of 2026-12-18. The user's direction for
the night: keep working on the first command's UAT experience from the captain's view, make mission 2
playable as a whole from the career, and gather questions.

## First, before playing

1. Restart any running game: the engine changed under every level.
2. The deck page and the god view are rebuilt in the main checkout. If a page shows "page out of date", run
   `npm run deck:build` and `npm run viz:build`, then reload.
3. Session 48 has waited at a prompt all night. The paid re-record (Jev and the model) is there for your yes.
   The queue in `docs/review/rerecord-queue.md` grew tonight: the speed and gun-range asks, the gunnery orders,
   the departure, the place offset, veering a named anchor, the deep-sea lead and the raid's landing place.
   All of them already work offline through the lexicon; the re-record teaches Jev and the model.

## What to play

- **The first command, from the deck and the chart**, at your seed 27205 or a fresh one. Every gunnery order
  and question from yesterday's UAT is in (T96 item 4), and four changes to the French captains (below).
- **Mission 2 through the career**, from the menu's "Your career". The plan is
  `docs/review/mission-2-uat-2026-12-18.md`; read the note at its top first, because the master now behaves
  differently at the landing. Seed 3 gives a westerly gale on the week's fourth day, so the anchorage.
- The agent's own playthrough of mission 2 is `docs/review/mission-2-agent-uat-2026-12-18.md`, with nine
  questions of its own and a recommended answer to each.

## The first command: what changed

The guns and their questions:
- "will the guns bear on her?" names the side, or the head that brings a broadside to bear.
- "when will the guns be ready?" gives a span of times for each side, from each gun's own loading time.
- "man the larboard guns with every crew", "shift them to the starboard guns", "man both sides".
- "send men back to the guns" recalls the repair parties until that side's crews are full. It is no longer
  read as the pumps.
- "fire as they bear on any enemy" and "fire only within effective range".
- "what's our speed?", "what is the range of our guns?" (every gun and shot, from the game's own flight of
  the shot), "what's the range?", "what are we aiming at?".
- "close with her to 1.5 cables running parallel", and "her" now means the ship you last named.
- The guns load and fire raggedly: each gun's time is its own.
- The first lieutenant warns when you fire beyond the range at which most of your broadside does good work
  (3.3 cables for the Pelican's carronades) and offers to close.
- He reports what the glass shows within three cables: "we're hulling her again and again; her canvas full of
  holes; her foremast wounded". Yesterday's "no harm that I can see" was said of the Furet while you were
  hulling her: he had no way to say it.

The captain's view:
- Hold a ship in the glass 2 seconds for her course, speed and sails, 5 seconds for her harm, or type
  `study the brig`.
- Edge markers for ships, buoys and marks out of the picture, with ranges in the officers' words.
- The wind dial, the aim mark (F2), calm motion at high time rates, head and course on the ribbon.
- On the chart, her track is in red ink, the eraser highlights before it rubs out, the Fix tool puts a
  position in the order line, and the view stays where you left it (a Fit button refits).

The French captains, from the analysis of your fight (`docs/review/vigilante-fight-analysis.md`):
- The steady range you saw was not his perfection: he was trying to haul off to 4 cables, and you followed on
  his quarter at his speed.
- He now judges the range by eye, is slow to act on a change, sometimes misses stays, settles on the range he
  means instead of flickering, crowds sail after a failed haul-off, and in light airs stands on for way before
  tacking and won't turn for a rake.

## Mission 2: what changed

- The landing is played from the chart. The master's reckoning opens two miles or more out, and he says so:
  "No fix since we lost Jersey, sir: I'd not swear to her within two miles." The deck draws the charted shore
  as a band as wide as his doubt.
- His warnings now come from his reckoning and the lead, not the truth. He fixes her by a line of soundings,
  says when the lead contradicts him, and offers the deep-sea lead.
- The landing's coast now has distinct bottoms along it, a ledge and a rock, so the lead can place her. The
  real bay's bottoms are rebuilt from the surveys, with fine sand, coarse sand, stones and weed.
- `call me at eight` and `wait until 20:00`; night orders that call you below; "take a departure" or
  "our position is …"; "stand in to a mile north of the cove".
- Running aground at a night's end, and men lost ashore, now cost you in the career. The mission closes with
  d'Auvergne's private letter. Every level in the career takes its day, ship, weather and seed from the career.
- The anchorage closes when the gale blows out. The master picks a berth whose swing is clear of rock, and
  stops short of a place where heaving to would be unsafe.
- Measured over seeds 1 to 8: no stranding in the landing or the pickup, by hand or by the master.

## The development cycle

- A one-file check takes 7 to 8 seconds instead of 28. A full suite takes about 5 minutes alone, against 8 to
  9½. Workers are set from free memory (10 tonight), and each is capped at 1 GB.
- The first lieutenant's look-ahead now moves other ships by what our watch knows, as his design always said,
  and is redone only on our own orders. That closed a fog-of-war leak and made fights about three times
  quicker.
- Every landing runs under `flock /tmp/ayp-suite.lock`. The queue was up to nine deep: one suite at a time is
  now the limit on how much lands per hour.

## Decisions for you, most pressing first

1. **The fair fight is now too hard.** Over 20 seeds the Pelican wins 5 (umpires' damage) or 7 (real damage)
   against your target of about half. False colours wins 9 or 13, so the ruse now clearly beats fighting fair,
   as you wanted. The cause is one rule: the French captain standing on for up to five minutes to gather way
   before a tack. Switched off alone, the fair fight returns to 12 and 13. Options: keep it; remove it and keep
   "no turn for a rake in light airs" (about 60 to 65%); or a middle way, shorter, or only beyond our
   carronades' reach. Also: which damage mode your targets are for.
2. **The paid re-record** in session 48's window.
3. **The merge train and the sweep tier** for `coord` (`docs/review/test-throughput.md`): test the queued
   landings stacked in one run, and run the many-seed tests once per batch instead of in every landing.
4. **Mission 2's difficulty.** Is a fix by the lead the right answer to the opening's doubt, or should the
   levels open with less? Should the master let go an anchor when setting down on a lee shore? How heavy should
   running aground and men lost ashore be (the defaults are in `mission-2-joined.md`, J7)?
5. **Estimates to confirm**: five men aloft to a mast for grape's toll; the master's doubt rates; the bottom
   rules for the unsurveyed bay; one tack in seven mishandled by a French captain.
6. **Smaller choices**, each built with a default:
   - the raid's default landing is the strand (out of every arc, longer climb) rather than the cove (under the
     town battery's gun);
   - the night orders call at ten fathoms as called, not at low water;
   - phosphorescence at night;
   - the creak sound;
   - the party in two real boats;
   - fetching Faden's period chart by hand;
   - whether the old chart should mislead more.

The full list with every default is in the coordinator's notes. The tickets file will take your answers.

## Housekeeping

Several finished agents' worktrees are all on main but locked by the coordinator's process. They clear when it
exits. The old `landing-chart` worktree needs a discard to remove: everything in it is on main.
