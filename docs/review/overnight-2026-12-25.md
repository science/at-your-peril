# The night of 2026-12-25

The user went to bed and asked for the night to be used. This is what they asked, who is doing it, and the questions kept for their interview.

## What the user asked

"Maybe you can keep the system busy with projects: moving forward the minigame on Jersey, the war council decision/advice system (with graphics, which implies generating more distinct character portraits for all the different officers and
master). Starting to sketch mission 3. My main input for the secret mission is that it's boring to sail, which we kind of knew, but it's not fun and it should be fun. I'm wondering if need to consider another minigame: take the role of 1st
or 2nd LT and control the cutter going into the bay. (...) Or do we need some other challenges for the ship while it is out at sea waiting for the cutter? Try a sketch of the minigame cutter landing idea, and see if it can work from a first
person POV. Also, development seems so, so slow: are there optimizations for testing or development that you can find or at least start further profiling to see why everything is backed up and slow. (...) I'd say prioritize profiling and then
decide if optimizing or game development is a better use of the evening. (...) you can use stub models to build out the scenes and photos: just a blank image with the text of what's going to be there (...). Do you best to work on this stuff
throughout the night, accumulating questions/refinements for me in an interview sometime tomorrow. You don't need to pause until I notify you (no timed stop in the morning)."

## The work

- **Why development is slow.** Measured first, as asked; `decisions.md`, 2026-12-25, night. The coast's pilotage and the slowest tests are with an agent.
- **The cutter in the surf, first person.** An agent; its judgement will be in `docs/design/the-cutter-game.md`.
- **The officers' council** (T227, C2, C3, C5), with cards for the pictures. An agent.
- **The Jersey scenes:** the captain's own words, and a storyboard sheet. An agent.
- **Mission 3 sketched as storyboards.** Done: `docs/design/mission-3-sketch.md`, and `docs/design/mission-3/storyboard.html`, to be opened in a browser.
- **The pilot at sea** (T219). Starts when the user's playtest fixes are on `main`.

## For the interview

Added to as the night goes on.

### Mission 3 (twelve questions, worded for the interview in section 8 of `mission-3-sketch.md`)

Look at the storyboard's first screen before answering. The three that decide the most:

1. **The shape.** The night, the morning after, and one road of three (recommended); one night only; or all the way to Ireland.
2. **Build the false lights first, by themselves, to learn whether they are fun?** Recommended: yes.
3. **How dark may it be?** His own false signals may have put the *Séduisant* on the rock with 1,300 people, and nobody ever knows; and an Irishman in French uniform hangs if the captain writes him down as Irish. Recommended: both.

### Why mission 2 is dull to sail

From the journals of the user's own five games on the coast: about 81 of some 100 minutes were played at about real time, with the rate put up to x20 or x100 for short stretches only. The page itself is not slow (60 frames a second on the host's card, night
scenes of the landing and the raid). So the fault is in what happens, and in how time is passed. `docs/review/where-the-night-goes.md` follows the minutes, and `docs/design/the-cutter-game.md` has the other half.
