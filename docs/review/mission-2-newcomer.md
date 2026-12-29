# Mission 2 played by a newcomer, from its pages alone (28 December 2026)

T242, P7, the second half (`docs/design/all-on-the-page.md`). An agent played the career from the summons to the last page in Chromium, at the deck's one address, with nothing typed at the terminal. Each step was decided by what the page showed, as by somebody who knows little
of the sea and nothing of the code. Seed 7, the ordinary view, no graphics card.

## What was played

- **Ashore.** Mr Ashby was left to choose and went for the flag lieutenant's place; Mr Sayle came in as first lieutenant. The chair in Sir Edmund's cabin was taken before it was offered. The bad beef was let pass, and a man was flogged. The four passengers went to the gunroom.
- **The landing.** The middle watch. *Foolish:* the boat sent at once, from four miles off, before any light was seen. It succeeded all the same, unseen.
- **The week.** The council on the first morning; a look into Le Légué; the gun-boat there tried at one in the morning with the tide out (*foolish*: it failed, three wounded); the battery at Erquy raided by night and played (beaten off, four killed, eleven wounded); a day in the offing on
  the surgeon's advice; the battery at Saint-Quay left to Mr Sayle (beaten off); the offing.
- **The pickup.** *Foolish:* below from four in the afternoon till midnight, with the master told to turn back from the shoal water. She was thirty-seven miles off by then, and the night was lost. The second night brought them all off by twenty past nine.
- **The last pages.** The passengers' farewell, d'Auvergne, Sir Edmund's letter, and the end of the career as it is built.

The page always told what came of a folly, and nothing stopped the play for good. The terminal was never needed.

## Mended

On the paper, and in the officers' words beside it:

- **What came of a choice** stands above the next heading. It stood under it: the flogging was told under "GOREY".
- **A question of the career's cannot be put away.** Closed with Esc or the cross, it left an empty page that said "Choose above".
- **A paper that has been answered can only be read** when it is opened again from the words. Its buttons sent their numbers to whatever was being asked by then.
- **A night that is over** has a line in the words that brings back its button "Leave the level". Put away, there was no other way on but to type "quit".
- **The terminal's words are gone from the page:** "Quit to leave it.", "(Choose 1 to 3; papers to read your papers.)", "(Enter to go on …)", where the save lies on the disk, "--no-save", the guide's file names in the help, and "Level ended: back at the level menu" in the middle of a career.
- **A page of the career with no title** goes by what it asks among the words, and not by "Your career" twenty times over.
- **The raid's plan** is a list of buttons, one for each thing that may be changed. It was one run-on paragraph with buttons that said 1 to 5, and all of it stood on the slate as well.

What was shown or said, and was not so:

- **The raid offered thirty men and the twelve marines, and twenty-eight went.** The boat holds forty. The plan now offers what she has room for; the same men go as before.
- **A picture of Mr Ashby** was up on the passengers' evening after he had left the ship, and the new first lieutenant had "sailed two years" with the boatswain.
- **Sir Edmund** told a man already in the chair to sit down.
- **The dockyard** offered "a second cutter" or "a launch" to a sloop that has two cutters and a launch: it is a third cutter, or a larger launch. The boatswain and the purser are named with what they are.
- **In the middle watch** the first lieutenant spoke as if the shore had never been signalled, when the page had just said that they had our light at eight.
- **At thirty-seven miles** he said of the friends' light "we should have seen it by now". He says that we are too far off to see it, and asks to make for the cove.
- **The master asked** whether to put her about, and did it in the same moment, with the question left open.
- **The raid by night** was described "as by day" to a man who had never seen the day, and its orders, given at six, said that the moon was down, when she did not set for another half hour.

What was told too often, or not understood:

- **The log** was sung out to the cabin eighteen times in one tack, at each knot lost and gained. It is sung out at most once in five minutes.
- **The fisherman's word** that he had seen no soldiers was told twice on one morning and again on every morning after. It is told with the evening, stands on the chart for two mornings, and goes.
- **"What we settled is off, sir"** is told on the morning after, and not every morning till the week is out.
- **"Come on deck"** was answered "Steer what course, sir?". In a raid, "where is the boat?" was not understood.

## What a player would still stumble on

- **Told "yes" to the master's "shall we put her about?",** she stood out to sea on that course for as long as nobody said otherwise: this is how she came to be thirty-seven miles off. *Mended the same day by another worker* (`src/orders/course-again.ts`): the captain's order is kept, and the master asks to go back to it when she is clear.
- **A raid at Erquy is a raid beside the cove.** The council says that it should be let alone. A captain who chooses it from the chart without a council is not told, nor afterwards at breakfast.
- **In the raid, "are we close enough?" and "how close can we get?"** are not understood, though the help of the landing teaches both. *Mended the same day by another worker* (`src/present/raid-answers.ts`).
- **The raid's first lieutenant said "make for the cove"** while the master would stand in no closer. *Mended 28 December 2026 (T275)*: the first time the lead turns her, the first lieutenant says that the master will tell the captain when he can try again; after the second, he offers to send the boat from where she is, and says how long a pull it is.
- **After the council has settled a thing,** it must be pressed once more on the chart before it is done. *Mended the same day by another worker:* the settled plan stands chosen on the chart, with one button to do it.
- **The slate says "Close-hauled" and "hove to" at once.** It is true, and a landsman cannot make it out. *Mended 28 December 2026 (T275)*: "Hove to on the starboard tack", once.
- **The night is nearly black** in the ordinary view: the labels at its edge are what he goes by.

## Where it drags, and where it is good

**It drags in the raid by night.** Two hours of beating against a light wind and the tide, and then two more at anchor, in which the page said "at anchor." every quarter of an hour and nothing else until the first shot. The landing's end is flat: one bare line, "the passengers are
ashore", for what the whole evening was for. The pickup's is better: the old gentleman is wet to the waist, and sends his compliments.

**It is good ashore, and in the week.** The inn, Mont Orgueil, the supper with the passengers and the breakfasts are the best of it, and what was done is remembered. The surgeon spoke up at the council for a quiet day, for the wounded. Mademoiselle Corlay asked at the end after the men who had pulled the boat. The
soldiers on the bridge at Lamballe were marched off because of the raid on Saint-Quay that failed, and the gold went over it under a load of seaweed. The gun-boat, tried with the tide out, was the best told thing of the week.

## Questions for the user

1. **Should a captain be warned at the chart** that a raid at Erquy will rouse the cove, or is it his to find out? Proposed: the first lieutenant says it once, when the place is pressed.
2. **The wait at anchor in the raid by night:** should anything be seen or heard from the ship between the boat's going and the first shot, or should "next" run on to the first thing that happens?
3. **The landing's last line:** should it have two or three sentences of its own, as the pickup has?
4. **The boat sent four miles, with no light seen, had no worse a night of it** than one sent as the orders say. Should it?
5. **The third cutter and the larger launch:** the launch is spoken of at the councils, and neither boat is in the ship at sea. Should they be?
