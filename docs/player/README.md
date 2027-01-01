# Player guide

*At Your Peril* puts you in command of a Royal Navy frigate around 1800. You give orders in
words, the way a captain would. Your officers and crew carry them out, report back, and speak
up when something needs your attention.

The game is at an early stage: one ship, sailing alone, and sea trials round buoys, singly or
all on one sea (working up), the hoy and the cutter, and the great guns: at a mark, and in a sham
fight with blank powder against a lesser frigate, with umpires ruling on every shot. The fog of
war comes later (`docs/design/roadmap.md`).

Everything here is also in the game. Type `help` for a quick reference and the list of topics,
and `help <topic>` (for example `help officers`) for one subject. Each topic names its page here.

## Contents

1. [Getting started](getting-started.md): installing, starting a game, a first voyage. If you have never
   sailed, or never played this, begin with [the lessons](lessons.md) instead.
2. [Steering and manoeuvring](orders.md): courses, turns, close-hauled, tacking, wearing,
   heaving to.
3. [Sails](sails.md): sail plans, making and shortening sail, the standing order to carry all
   she can.
4. [Time and pausing](time.md): the clock, rates, `next` and `wait`, auto-pause.
5. [Officers and their questions](officers.md): who speaks up and why, answering them, and
   silencing them.
6. [Sea trials](sea-trials.md): the timed buoy courses, their rules, penalties and par.
7. [Boarding the hoy](boarding.md): chase her, lay her aboard at her speed, grapple and board.
8. [Keeping station](station-keeping.md): match a vessel's speed, keep station on her, close on
   her or open the distance, at a rate and to a distance; a knot over or under her speed; a speed
   of your own; what the watch makes of each vessel in sight.
9. [The ship's boats](boats.md): hoisting the cutter out and in, how she may be stove, sending
   her away under her officer, following her and recalling her.
10. [Signals](signals.md): the cutter's flag signals, the lookout and the signal midshipman,
   and what you are told when her flags cannot be read.
11. [Follow the cutter](boat-ahead.md): the exercise of sending the cutter ahead and following
   her, and how it is judged.
12. [The great guns](gunnery.md): casting loose, loading, running out, laying and firing the guns at
   quarters; firing at a mark; the shot, the day's powder, the heel and the roll, and ports that go
   under.
13. [Working up](working-up.md): every trial on one sea, sailed in the order you choose.
14. [The first command](first-command.md): 1796, a brig-sloop and a scattered French convoy: the
   colours, the ruse, prizes and the letter to the Admiral (a first playable form).
15. [Your career](career.md): your birth, the missions in order, the skip, the scenes between
   missions, and your papers.
16. [Reading the status line](status.md): what each part of the status line and the reports
   means.
17. [How your orders are understood](understanding.md): plain speech, the lexicon, Jev and
   Claude, and what "I don't understand" means.
18. [Recording, replay and the journal](recording.md): replaying a game exactly, and the journal
   of everything you typed.
19. [What can be seen](sight.md): the horizon, the masthead and the deck, fog banks.
20. [Night](night.md): the sun and the moon, how far off things are seen in the dark, ships'
   lights and darkening ship.
21. [Landing people on a beach](landing.md): a boat sent in with muffled oars, the surf, the
   tide on the beach, and taking people off again.
22. [The captain's view](deck.md): playing from your own quarterdeck in the browser, seeing only
   what you could see.
23. [Below at the chart table](chart.md): going below to your cabin and back on deck, and what you
   know below.
24. [The god view](god-view.md): watching the whole truth in the browser while you play.
25. [Towing](towing.md): taking a ship in tow, what she does for herself, and when the tow line
   parts.
26. [Anchoring](anchoring.md): coming to an anchor, riding to it, weighing, slipping, springs, and
   kedging off the ground.
27. [The lead](lead.md): the leadsman in the chains, his calls, the arming, and asking what water
   she is in.
28. [Coastal batteries and raids](batteries.md): a battery's guns, heated shot and fire aboard, and
   taking a battery from the land side.
29. [The week before the pickup](the-week.md): six days on the coast, laid off by hours on the chart, and
   what the French come to know.
30. [The patrol lugger](patrol.md): a prototype level, the landing with an armed lugger about.
31. [Lanterns on the cliff path](cliff.md): a prototype level, the captain's part while the boat is on the sand.
    [The pickup with the coast awake](pickup-watched.md): another, fetching your people off a beach that the week has roused.
31. [Dev mode](dev-mode.md): direct control of rudder, sails and wind, for testing.
32. [Sea terms](glossary.md): larboard, points, cables, close-hauled and the rest.
33. [Words aboard](words-aboard.md): an order in a landsman's word is carried out, and answered in
   the sea's.
34. [The people's nerve in action](nerve.md): with `--nerve`, gun crews flagging and breaking under
   fire, the first lieutenant's word of it, and "how are the people?".
35. [Command reference](commands.md): the in-game help, every topic, word for word.
36. [Boarding a ship that still fights](boarders.md): a prototype level, a French brig fast alongside, and when to send your people over.
37. [The road home with the news](the-news.md): a prototype level, the Brest fleet at sea, and how to carry the news of it; and `level-three`, the fight before it and the road home in one game.

## The shortest possible start

    npm install
    npm run game           # the level menu: type 1 for the demo, a frigate hove to
                           # (npm run game narrows starts a level at once)
    captain> help

Then try `make sail plain sail`, `steer west`, `next`, `status`.
