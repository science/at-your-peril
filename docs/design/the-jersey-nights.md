# The Jersey service's nights (T170)

> **Changed 2026-12-26 (the user):** "we can toss out the 'too rough in the first night' part of the game - it's hard enough with the
> navigation". The 28th has the 29th's weather, and the passengers may be landed on either. What follows about the 28th's surf, the
> capsize and the gold lost is out of the game. Its code is kept for now behind `rough` (`CoveNight`), which no career sets and the tests
> do: the officers' counsel on surf is the pickup's too. `roadmap.md`, "Tickets", has the taking out of what nothing else uses.
>
> **And three tries (the user, the same day):** "if the captain screws up the navigation, he can head out to sea and try again the next day. So he
> gets three tries (no pressure to land on any particular day, and if the land party doesn't get a signal back by 9pm they leave for the night)".
> The 30th is a night like the other two, and there is no gale. The friends go home at nine if they have had no light from us, and nothing comes of it. What
> T225 has come of leaving them with no word (the beach watched, the nephew killed) now comes only of one light shown and no boat sent. The
> master no longer says that he doubts of a better night. The third night not used, the landing has failed, as it did after the gale.

The user's decisions are in `tickets.md`, T170. This note says how they are built, the choices the ticket left
open (marked **default**), and the steps.

## How it is built

**The landing nights.** The landing level takes its night by date, `LandingNight` = 28, 29 or 30 (November 1796),
in place of "dark" or "half-moon". Each night's wind and sea are set by design, not drawn:
- **The 28th**, too rough: wind west-north-west force 5, the swell at eight 1.4 m (**default**), going down little
  through the night. The surf is under `SURF_MOST`, so a boat sent runs in stern-first. On this night a broach
  capsizes her (**default**: the chance of a broach is the night's own, 0.7, drawn from the world's seed, so
  "likely, not certain"). Capsized, her people and the passengers get out and come back to the ship, and the gold
  is lost. The first lieutenant advises against sending the boat when the light is seen: "There's too much surf on
  that beach for the boat, sir. I would not send her in tonight."
- **The 29th**, the new moon: wind west force 3, the swell at eight 0.7 m: stern-first, with the usual chance of a
  broach (bailing, not capsizing).
- **The 30th**, a gale: told in the career flow, not played (**default**): "On the 30th it blows a gale from the
  west-south-west, and she cannot close the coast. ... the landing has failed.""

**The career through the nights** (`landingEnded`, `service.landingNight`):
- Not landed on the 28th, the boat not sent or turned back: the 29th follows, and nothing is counted against him.
- Capsized on the 28th: the secret failure. **Superseded by T175** (the user, 2026-12-21): the capsize ends the
  mission, as there is no landing without the gold; the night again, or let it stand (`serviceFailed`, the scene
  `gold-lost`). What follows is T170's first form. The career offers the night again, or to go on. Going on, the 29th
  follows with the passengers and without the gold; d'Auvergne's regard falls by two, Sir Edmund is told privately
  (a line in his answer, and one in d'Auvergne's letter to him), and nothing goes in the Gazette (**default**:
  standing's seamanship one less too).
- Not landed on the 29th: the 30th's gale, and the landing has failed. As built, this follows the career's rule for
  a mission not done: an honest attempt, then "play it again" (from the 28th) or "skip" (**default**; the mission's
  close is written for passengers landed, so a failed landing does not go to it).
- Landed on the 28th or the 29th: the week, from the morning after to the 5th of December.

**The week's length.** `Week.first`, the first morning's date (the 29th or the 30th); `dayEpoch` counts from it,
and the week runs to the morning of the 5th (seven days or six). `WEEK_DAYS` becomes `weekDays(week)`. Old saves
hold no `first` and are read as the 30th.

**The pickup.** On the 6th, a day before the half moon, and on the 7th, 8th and 9th if not taken off; the shore
party always shows its light from eight. The moon sets at 22:45 on the 6th and later each night; the boat goes in
after moonset. Not taken off by the 9th: they are left ashore, an honest attempt, played again from the 6th
(**default**, as the landing).

**The council.** "Which night?" becomes "the flood or the dark". The master warns of the spring tides; the captain
chooses:
- the flood near high water (about seven in the evening): the level begins at four, as now, and the light shows from half past five (T206);
- the full dark of the middle watch: the level begins at eleven, the tide falling (**default**: the start moves,
  the light shown from eleven (T206), every ten minutes until answered).

`service.night` becomes `"flood" | "middle-watch"`. Old saves: "half-moon" reads as "flood" (the ticket), "dark"
as "middle-watch".

**The words.** d'Auvergne's arrangement rewritten (`jersey.ts`), the landing and pickup orders with dates,
"supernumeraries" in the master's mouth.

## Steps

1. The landing level by date: the three nights' weather, the 28th's capsize, the first lieutenant's advice.
   Tests: each night's sea, a boat sent on the 28th capsizing by the seed (and not on every seed), the 29th's.
2. The career through the nights, the 30th's gale, the secret failure. Tests: the transitions; the old saves.
3. The week's length from the landing date. Tests: seven days from the 28th, six from the 29th.
4. The pickup from the 6th to the 9th. Tests: the light each night; left ashore after the 9th.
5. The council's new choice and the start hour. Tests: the choice; old saves read.
6. Words: d'Auvergne, the orders, help, the player guide, `a-particular-service.md`, `night-and-boats.md`; the
   career transcript tests.

## As built (2026-12-21)

All six steps are built, test-first, in the order above.

- **Step 1** (`src/cli/landing-level.ts`): `LANDING_NIGHTS` holds the 28th and the 29th, each night's wind and
  surf at eight. The 28th sets `Service.capsize` (0.7), so a broach capsizes the boat and loses the gold
  (`src/orders/landing.ts`). The first lieutenant's `SurfAdvice` came after the first light was seen
  (`lanterns.ts`); since T178 part 2 the officers' counsel is `src/orders/surf-counsel.ts`, which asks (handoff log). The pickup's nights are `PICKUP_NIGHTS`, 6 to 9.
- **Step 2** (`src/exercise/service.ts`, `landingEnded`): a night not used goes on to the next, nothing counted.
  The 28th capsized offers the night again or, since T175, `serviceFailed` (the outcome "failed", the scene `gold-lost`; before T175, `goOnWithoutGold`: d'Auvergne's regard -2, seamanship -1, a line
  in his letter and in Sir Edmund's answer). The 29th not used: the 30th's gale is told and the landing has
  failed, an honest attempt played again from the 28th. The plan's first default said the outcome was "empty";
  it was changed to an honest attempt, so that the career is not ended by a night not used.
- **Step 3** (`src/exercise/week.ts`): `Week.first` and `weekDays(week)`; `dayEpoch(day, first)`. The weather is
  drawn for every day of the week; a week from the 29th draws the same weather as before. The raid and the
  anchorage from the week take `first` and keep it in the command log's header. Old weeks hold no `first` and
  are read as the 30th.
- **Step 4** (`pickupEnded`, `pickupNotMade`): not taken off, she stands off and comes back the next night; after
  the 9th they are left ashore, an honest attempt, played again from the 6th. The pickup's orders name the
  night and how many nights she may still wait.
- **Step 5** (`src/exercise/jersey.ts`, `serviceHour` in `career.ts`): the council's beat "The tide". The master
  warns of the springs; the captain chooses "flood" (the level begins at 16:00, as before) or "middle-watch"
  (it begins at 23:00). `Service.hour`, carried by `startLevel`, `play.ts` and the command log's header (only
  when it is the middle watch). Old saves: "half-moon" is read as the flood, "dark" as the middle watch.
- **Step 6:** d'Auvergne's arrangement at Mont Orgueil, the landing's and the pickup's orders, the run in (the
  passengers borne as supernumeraries), the help's career topic, `docs/player/career.md` and `landing.md`, and
  notes in `a-particular-service.md` and `night-and-boats.md`.
