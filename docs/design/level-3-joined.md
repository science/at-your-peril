# Level 3 as one piece

2027-01-01. `npm start level-three`, by name only, in no menu and no career. It is the morning of the fight (`level-3-the-fight.md`) and then the road home with the news (`level-3-the-news.md`), in one game on the deck page. Nothing is typed between the two. `npm start picket` and `npm start the-news` are still there, each by itself.

## What the player does

1. **The morning,** from five past seven, as `picket` has it. New in it: the fleet is hailed from the masthead while he fights.
2. **The day is over,** on paper, as before. Under it there is now a button, *Go on*, where there is a road to go on by.
3. **Mr Hext's slate,** one page: seven of the line, steering west.
4. **The chart book,** an hour after the fight ended and where it ended, with the ship as the fight left her. From here it is the road home, to the letters and the newspaper.
5. **The morning again** is offered at the very end, and at the end of the fight.

## Which mornings go on

- **Away, left and retaken** go on.
- **By goes on too, if the fleet had been hailed.** He had fought her, she got clear, and he had seen seven of the line. To end there would tell him in a newspaper what he already knew. Let by without a fight, he has seen nobody, and it ends as it did.
- **Taken** ends as it did.

## The fleet hailed in the fight

The user, on 2026-12-31: "the first of the fleet is hailed from the masthead in the fight". As the fight was first built only the frigate was ever seen, while every letter on the road home rests on ships of the line having been counted.

- **A quarter of an hour after she is first brought to action,** if the frigate has her signal by then, the lookout hails more sail to the southward.
- **Ten minutes later** Mr Hext, at the masthead with a glass, calls that they are ships of the line, three masts and two decks, that he can count seven, and that they are standing to the westward. The master says what that is in time: they are far to leeward, and would be most of the day beating up. He advises nothing.
- **Why those times.** Of twenty fights half were settled within thirty-five minutes at the guns, and within twenty-seven by boarding. After any of them some twenty-five minutes more go by before the day is over with the prize. So a captain who goes on has nearly always heard both while he was on deck. If not, the hail is on the page of the slate.
- **It is words alone.** No ship is added, no dice are drawn and nothing moves (a test holds it). They are not drawn on the page, and a question to the masthead does not find them.

## What one half hands to the other

`afterTheMorning` in `src/cli/level-three.ts` makes the record `AfterThePicket` from the world as the fight left it:

- **The ship aloft, as she is.** There is no flag and no threshold: the road takes her real sails and spars, and the chart's tool reckons her speed from them as it does in any level. A sail shot away from a spar that stands is taken to be bent again from the sail room in the hour between, if there is a spare. Shot holes and lost spars stay. Nothing is mended after that.
- **The water in her well,** if there was much when it was over. It is told among his papers, and the pumps are taken to be gaining on it. It does not slow her on the road.
- **The corvette:** who has her and with how many men, and the share of her speed that is left by what she has lost.
- **The killed and the wounded,** ours and M. de Kergoat's apart; whether M. de Kergoat, Mr Lisle or the captain was hit; who was taken in the prize.
- **The hour, the place and the wind,** and what became of the frigate.

The count of the killed and the wounded is the surgeon's last, and not the one made as she struck: men are hit, and die, after that. The wounded who die on the road, and the four who go up to the hospital at Gorey, are taken off the number in the cockpit from the hour at which it happens (`died`, `onShoreAt` in `src/exercise/news.ts`).

One threshold there is, for words: with twenty wounded or more Mr Rennie wants a hospital, and some of them die for want of a bed on shore (`manyHurt`; an estimate, between the eight and the thirty-one of the level by itself).

## Where the two disagreed, and what was mended

- **The orders** were two texts. They are one now (`ORDERS`, `src/exercise/news-words.ts`), with three heads.
- **The soldiers' number** in the orders is what came aboard; on the road it is who is left.
- **The prize's people** were twenty in the fight and twenty-five on the road. They are as many as went.
- **Mr Lisle had the prize even where he had been struck down in her.** A master's mate has her then, and Mr Lisle cannot be sent with a letter.
- **The master's log** had her lying to for the night, and the orders had her jogging to the westward. Now she lay to until midnight and then stood to the westward.
- **The wind** of the morning is drawn from north-west round to east-north-east, and on the road it is north. The paper says that it has gone round.
- **The frigate** was "last seen at nine" whatever had happened. She is told of as she was.

Found by an independent play on 2027-01-01, and mended the same day:

- **A letter given in at Portsmouth says how it went up.** If it went by the road, it says why: too dark to work the telegraph, or a haze (`noTelegraph`).
- **Portugal** is in the newspaper on his table, so that what he may write of it he has read.
- **Sir Edmund** is knocked up when she comes in by night, and no soldiers are landed in the dark.
- **A brig let by and gone after** is told of as a chase.

## Saving

As `picket` and the week do, and no more: the morning may be recorded and played again (`record`), and the road is not kept.

