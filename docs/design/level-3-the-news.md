# Level 3, the road home with the news

2026-12-31. The story is in `mission-3-plan.md`; what stands there under "What the user answered" goes before the rest of it. This is its second half, built as a level by itself: `npm start the-news`, by name only, in no menu and no career.
It is played from the deck page alone, from the chart to the last letter.

**Status: built, and joined to the fight** (`level-3-joined.md`). What differs from this is under "As built".

## What the player does

1. **It opens below, at the chart book,** at eleven in the forenoon of the 17th of December 1796, about thirty-five miles west of Ushant. The fight is over and the frigate is out of sight. His written orders lie on the paper, and with them what he has on his table: the state of the ship, what was counted of the fleet, the master's log of the last days, a newspaper, and a note of Captain d'Auvergne's.
2. **He lays off passages with the tool *Passage*,** as many as he likes, and compares them. Each in the list has one button more: *Carry it out*. That is the order. A passage laid for another vessel is carried out by sending her.
3. **She sails it.** The hours are told as a short log: where she was at noon, when she went about, what the wind did.
4. **Where she arrives, something happens,** or nothing does:
   - **Jersey.** Captain d'Auvergne, and three vessels that belong to three people. He may go on shore, look about him, and go back to the chart. The three are then in the tool's list, and to lay a passage for one and carry it out is to send her. He is asked whom he sends in her and what the letter says.
   - **Plymouth, Portsmouth, or another English port.** A short scene, and the news goes up to London by the road, or from Portsmouth by the telegraph.
   - **The open sea.** He looks for Admiral Colpoys, finds nobody, and has the chart again with the hours gone.
5. **What came of it:** letters one after another, and a newspaper. Then the level is offered again.

## What nobody says

No officer, paper or button names Jersey, Portsmouth or a faster vessel as a thing to be done. These lie about, and are told as facts:

- **The master's log:** on the 14th the Weymouth packet went out past the ship, and lay a point and a half nearer the wind than she could.
- **The newspaper,** ten days old: Lord Bridport's fleet lies at Spithead, and there is a new telegraph on the hill at Portsmouth.
- **Captain d'Auvergne's note** of the 14th: how soon he had an answer from Plymouth, and by what.
- **The corvette, if she was taken:** how she lies to the wind, as the master has seen it.
- **The chart book** has the whole of the Channel on one sheet.

When a passage has been carried out to the wrong place, nobody tells him so either.

## What is handed over from the fight

One plain record, `AfterThePicket` (`src/exercise/news.ts`), so that the fight's level can hand it on later:

- whether the *Pelican* is whole or hurt aloft;
- whether the *Hermine* was taken, and with her the papers, which say where the fleet is bound;
- how many of the fleet were counted, and on what course;
- the killed and the wounded, and how many soldiers are aboard.

`--hurt` and `--hermine` set the first two from the command line. Without them the ship is whole and the corvette got away.

## The wind

**Two days of north wind, by the user's leave,** from the morning of the 17th to eight on the morning of the 19th: sixteen knots. Then the record's own, as near as its witnesses agree (`docs/references/the-brest-fleet-1796.md`, part 4):

- **19th, the forenoon:** nearly calm (Tone). Then a wind in the teeth of ships steering north (Tone), so northerly still, and moderate.
- **20th:** south-west and rising to almost a gale, with haze (James, of Admiral Colpoys's chase that day).
- **21st:** easterly and fine. **22nd:** a fresh easterly, and that night a heavy gale from the eastward with snow.

The witnesses are far apart, and the knots are estimates. He has the wind on his chart as it is when he looks, and nobody tells him what is coming.

## The hours

A passage is carried out a tenth of an hour at a time by the same figures as the chart's tool: the sail tables, her leeway, boards of thirty miles at most, and a hurt ship as the tool has her. So in a steady wind the hours are those he read off the chart. When the wind changes they are not. She goes about three miles off the land. Tides, and the way lost in going about, are not counted.

**From the port to London,** by post-chaise, from Lieutenant Lapenotiere's 271 miles from Falmouth in under 38 hours in 1805: Falmouth 38, Plymouth 30, Dartmouth 28, Exmouth 24, Weymouth 18, Poole 15, Portsmouth 10. The telegraph at Portsmouth takes a quarter of an hour, between eight and four, if the air is clear; dice decide that, and on a hazy day it is less likely.

## Who hears, and what it is worth

As `mission-3-plan.md` has it, in words and with no score:

- **The Admiralty:** before the 21st with the number and the course, or by the end of it with the place they are bound for; before Sir Edward Pellew's own news, on the forenoon of the 22nd; or after it.
- **Sir Edmund Carrow at Plymouth:** told by the captain himself before London knew, and the soldiers safe; one of the two; or neither.
- **His own people,** and M. de Kergoat's.

**A guess written down as a fact** is remembered, whether it was right or wrong.

**The news never sent,** or so late that everybody had it: a court martial.

## Chosen, open to the user

1. **It opens at eleven and not at dusk,** since the fight is now over by then. So the day's run to the west in `mission-3-plan.md` is not in these figures, and every road is some five hours shorter.
2. **The ship is whole unless `--hurt` is given.**
3. **The three vessels.** The lugger *Aristocrat*, at once, when her own master has his boats in. The mail cutter, a little closer-winded, is in from five in the evening of the 18th, belongs to the Post Office, and somebody writes to London about it. A privateer's cutter lies round at St Helier, and her owner wants a paper with the captain's name on it. The game has no cutter of that size. Both are taken to sail as the lugger does and to lie a quarter of a point nearer the wind (an estimate).
4. **A second letter is a second vessel.** Nobody mentions it. He goes back to the chart and sends another.
5. **Any other port on the south coast may be made for,** and the road from it is counted.
6. **At Jersey he can't go on deck:** the game has no picture of the road at Gorey.

## The hours by every road

They are in `mission-3-plan.md`, "When the news arrives", measured by `npx tsx scripts/news-roads.ts [--hurt]`. One thing in them was not in the plan: a sound ship that beats straight to Portsmouth has the news in London at the same hour as by Jersey, if the telegraph can be read.

## As built

It was played from the page alone by a test (`./scripts/test.sh deck e2e-news`) in three ways: whole and straight to Plymouth; hurt, by Jersey, with Mr Lisle in the *Aristocrat*; and hurt with the corvette, she to Portsmouth with Mr Hext while the captain goes to Plymouth. What was mended by it:

- **The book lies open at the sheet of the Channel,** and the ship's place is pencilled on it. At first he was shown a close chart of empty sea, and had to know where he was before he could lay anything off.
- **The cutters were slower than the lugger** they are reckoned from. They now lie nearer the wind at the same speed.
- **His orders were laid open again each time he came back to the chart,** above what was new. They are folded after the first time, a press away.
- **Hours that he lets go by at the chart are counted.**

What is not there:

- **The corvette is not to be seen from the deck,** though the papers say that she keeps within hail. She is only on the chart's list.
- **The wind does not change while he sits at the chart or stands on deck.** It changes on the passages.
- **The night of the 17th,** the false lights and the errand from Jersey are other pieces.

## Pictures wanted

Five are in the game since 1 January 2027, as the user judged them: Mr Hext's slate, Captain d'Auvergne by night, the cutter going out, Sir Edmund ringing for his secretary and Lord Spencer at his desk. Three more are over the paper that ends the fight, and two are of the frigate through the glass. When each is shown is in `night-pictures.md`, "Level 3's road home". Every other scene is a page of words until the user has judged a picture for it: the letter on the chart (`m3-letter`), Sir Peter Parker's window and the hill (`m3-portsmouth`), and the newspaper (`m3-gazette`).

## Steps

- **a.** This page.
- **b.** The roads, the hours, who hears when and the endings, tested by themselves, and the table in `mission-3-plan.md` measured again.
- **c.** The level by name, played by a test from the page alone.
- **d.** Played as a player would, whole and hurt, and the faults mended.
