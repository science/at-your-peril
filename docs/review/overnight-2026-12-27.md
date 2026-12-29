# The night of 27 to 28 December 2026: what was done, and the questions it leaves

Kept by the session that has the pilot's channel, for the user's next interview. The older questions are in [`overnight-2026-12-25.md`](overnight-2026-12-25.md), "Start here".

## Play first

`npm start pilots-channel`, begun again, and the page loaded again. New since the last play:

- **Doing only what your officers say now gets you in.** They contradicted one another on the way to the entry, and a scripted captain who obeyed them reached the pool on two evenings of twelve. Now
  he does so on most of them. The figure given here before, sixteen of sixteen, was too good: on fresh evenings it was nine of eleven and thirteen of fourteen, and after more mends fourteen of fourteen.
- **The pilot now knows only what you can see** (T257): the marks, the spire's angle, the log and the lead. When the marks open he says so and names a course to bring them together. A captain who only obeys got in and out on sixty-two fresh evenings of sixty-four.
- **The friends show their light as soon as you anchor in the pool,** and a hundred and twenty men wait on the beach (your decision of 28 December). A prompt captain who stops when the first lieutenant warns him has 88, or a few more, and is out the same night. (Corrected on the 28th: the boats had been rowing over dry sand. He has 54 to 70 as told, and 60 to 82 with both boats sent from the first.)
- **One boat more** after that warning is yours to risk, and he asks you again when she is back. Of ten evenings nine came off, with 104 men or all of them. Where he says that there would be no getting out before the morning tide, he is right. Shut in, she is seen by a horseman, and M. de Kergoat, their officer, says what it means for the raids.
- **Out under topsails.** The first lieutenant asks for them once her anchor is up. She is clear about twenty minutes sooner than under the sweeps.
- **Going out by the two lights,** the master names the course when they open, and again when you are back on the line. The clock stops for it.
- **An anchor laid out to haul her off the sand** is spoken of once she floats. It held her there before, and nobody said so.
- **The shore is wooded,** thickest at the cove. A mark's name is not written over it till you have found it: hold the glass on it for two seconds, or ask for its bearing.
- **The royalists sit along the bulwarks** when the boats have brought them off, in countrymen's dress.
- **Going out,** the master turns her head before she weighs, and asks to pull her up to the line under the sweeps before sail is set, when she lies too near the east bank for it.
- **The leadsman** no longer sings out the same depth over and over: silence from the chains means that nothing has changed.
- **By night the master says how far off the line she is,** in yards, and he asks for the jolly boat early enough for her to be at the bar.
- **The times told are nearer the truth:** weighing is told till she is free, and the cutter's first trip to the quarter hour.
- **"Wait for it", of the friends' light, is kept:** the passengers go in when it shows, without a second order. Before, the order was dropped and nobody said so.
- **"Send the cutter in"** sends the cutter in. It was read as a signal telling a prize to go into port, in every level of mission 2.
- **"Stand out to sea" outside the bar** goes out to sea. It was steered back in over the sands, because the master reckoned her a thousand yards short of where she was.
- **The master's reckoning counts her way at slow speeds,** under sweeps above all, in every level. He counted half of it before.
- **When the friends' light shows,** "answer the light" is a button under Alerts. The watch only asked "your orders?" before, and offered to "stay the course" of a ship at anchor.
- **The night's end is told on a page:** the men who came off, the four, and the log that you are asked to sign.
- **The pilot says how long the light will serve** when you ask him about the water, and does not have you let go where she would swing on to the bank.
- **The light missed,** and she is outside the sands in the dark with the friends' light showing: you are told what may still be done (come back tomorrow; send the four in from there by
  the cutter, and leave the sixty; or feel the way in), and Mr Ashby asks you again after twenty minutes. He was silent for three hours before. His reminders never came in this level after half past
  five, because the tide left on the bar is told in the aim, and each new telling began his twenty minutes afresh.
- **When the marks go with the light and you are in the channel,** the pilot gives you a course by the compass, and another as the stream alters. A second test agent held his last course and went on the bank; now both its evenings reach the pool.
- **At anchor by day the master takes the bearings of two of the pilot's marks** and pricks her off on the chart. Before, "within a mile" stood on the page all the evening.
- **The night on the sand** says what became of the soldiers.
- **Mission 2's orders:** a test agent put 3,187 lines through the parser, as a landsman would type them, and 140 were taken for something else than they said. All of those are mended. The worst was "pump out the water", which threw her fresh water over the side. ([`misread-orders.md`](misread-orders.md))
- **"Wait until..."** takes water on the bar, high water, the turn of the tide, the moon, the boats back, the surf going down, and the ship floating off. An officer says when it has come, or why it is not to be had. "How many trips can we make?", "how long will the boats take?" and "will the wind hold?" are answered.
- **The friends' light late, in the landing and the pickup:** "take us closer to the land" could heave her to at the same place all evening, because the master keeps a mile of room for his doubt of where she is.
  With no bottom at the last cast of the lead he now stands in without it, and Mr Ashby says why. The night on which this was found is now won by a captain who only does as he is told.
- **Two offers no longer undo each other.** A captain who said yes to everything was asked by turns to heave to and to stand off, until the ship was on a rock. Now the master asks for the ship and works her out
  from among the shoals. "Shall we run down to her?" and "shall we heave to for her?", of the cutter, did the same for two hours. I played 32 nights of the landing and the pickup that way: all are won, and none touches.
- **The cutter is pulled home to a ship hove to,** when the wind is foul for her or she has missed the side once: sixteen minutes from half a mile, where it was half an hour, and often an hour.
- **The master's reckoning at night is about twice as good** where he has found the stream for himself: he now allows for the stream turning later than the tide.
- **A course given while the anchor is coming up** is steered as soon as she is free. It was lost before, and the topsails were set.

**In every level,** ordered to weigh while she lies head to wind with shoal water close to leeward, the master offers to turn her head with the sweeps first.

Officers no longer make by turns two offers that undo each other, nor repeat one that is being carried out (`npx tsx scripts/yes-man.ts <level>` plays a captain who says yes to everything). "Make for" a place under bare poles, with the master casting her already,
is carried out; before, you were told "I don't understand, sir". The same seed now gives the same game, whatever was played before it: how close a ship lies to the wind could differ.

**Mission 2 is played whole on its pages,** from the summons to the last page, in a browser test. The raid on Erquy can now be won by doing as the first lieutenant says. The boats go round the rocks, and come home past them.

**The six prototypes** can each be played from the page alone: the cutter game, the patrol lugger, the cliff path, the watched pickup, called on deck, and the false lights. None is joined to the career.

**In the career.** Ten evenings with Mr Ashby at the inn were played by a test agent, and the fourteen faults it found are mended ([`inn-players.md`](inn-players.md)). A promise is now kept in the career's log, and judged. The twelve marines Sir Edmund lent are counted in every raid, whoever leads it.

**On the page.** `npm start` with no level puts the menu on the deck page, and the page follows the game from there at one address: the written orders, the scenes, the chart of the bay, the deck and the reports.

## Questions

**The pilot's channel**

1. Are the names of the marks rightly kept back till they are found, or is that too hard?
2. Are such woods wanted on the other shores of mission 2?
3. The standing four, once it has been played: is it interesting or only fiddly; can the marks be told apart; does the failing light press you; is the grounding fair?
19. A ship that takes the pilot's bar as it opens, at a quarter past four, has under half an hour of light for the marks. Kept to the master's three knots all the way,
    she can be left short of the pool in the dark: it happened once in five evenings. The pilot now says how long the light will serve when you ask about the water.
    Should the evening be made longer, or is the hurry the point of it?
20. You wanted a captain who misses his night to try again on the next. In the pilot's channel the tide does not allow it as the level stands. It is played on the 29th, when
    there is water on the bar from 16:13 and the marks can be made out until 16:41. On the 30th the water comes at 16:48 and on the 1st at 17:22, both after the light has
    gone. The career's first night is the 28th, and the water comes some thirty-five minutes earlier then. Proposed: begin on the 28th, with an hour of light; the 29th is
    then the night you have been playing; and on the 30th he must go in by the compass, the lead and the friends' lantern on the white rock. Each night missed makes the next one harder. Is that right?

21. The two endings of this level are written, by the style guide, and not seen by you: the ship got out, and the ship left on the sand. Do they say what you want said? In the good one the master brings you a false log to sign.

29. *Answered 2026-12-28 (T256): a hundred and twenty wait on the beach now, and some must be left or the ship risked.*
30. *Answered 2026-12-28: not until the user has played the scenes.* Mission 2's castle, passengers and councils are still cards with words. Shall they be painted? That is paid work: $9.63 of the $20 for pictures is spent.

31. *Answered 2026-12-28 (T261).* In a fight the master asks about the next turn away from raking fire every minute or two. Should one yes let him make those turns himself for the rest of the fight?
32. *Answered 2026-12-28 (T262).* In the first command and in thick weather, "what do I do now?" names no order, so that a newcomer who does only as he is told never begins. Should the officers name a first step?
33. *Closed 2026-12-28: the lugger is not in the mission.* On the night with the patrol lugger, a captain who lies still at the outer berth lands them unseen on 21 nights of 24. Should the lieutenant advise lying still, or is judging his doubtful advice a part of that game?

34. *Answered 2026-12-28 (T257): he knows what we know.* On the way into the pilot's channel he names a course fourteen times in eleven minutes, so that nothing is left to be made out from the marks. Should he hold back, and speak only when asked or when she is near the sand? Advised: yes.
35. *Answered 2026-12-28: yes. He says it when that raid is first chosen on the chart, unless he has said it at the council.*
36. *Answered 2026-12-28, and built: "Run on to events, and have the first LT or master notice that "next" is a reasonable choice while the ship is sailed towards its destination."*
37. *Answered 2026-12-28, and built: yes. (The pickup has no such ending of its own yet: it closes on the bare line too.)*
38. The boat sent in from four miles, with no light seen, cost nothing. Should it?
39. The extra boat from the dockyard only colours what is said. Should it be in the ship at sea?
40, 41 and 42, on what the royalists are worth, were answered on 2026-12-28 (`the-royalists.md`, "The rule").
43. *Answered 2026-12-28: yes. It is to the cove, or to the strand once you have settled on it.*
44. At Erquy the first lieutenant proposes the strand, and the cove costs fewer men and is carried more often, with the town battery left out. That is being measured with its gun firing. If it still holds, should he propose the cove?
45. *Answered 2026-12-28: it stays on all of them.* By day, with no land in the picture, a quiet marker at the edge of the page says "The land, south-southeast", and turns you to it. It is on every level with a coast. Should it stay on all of them? Advised: yes.

**Orders in plain words**

22. "Take down the sails", "lower the sails" and "drop the sails" only shorten sail, as the table in [`words-aboard.md`](../design/words-aboard.md) has it. Should they take in every sail, or should the officer ask which is meant?

24. *Answered 2026-12-28: wanted, on the roadmap and not now.* "Send the boat when it is dark", "land them when you see the light": an order kept for later is a page of proposal, [`orders-for-later.md`](../design/orders-for-later.md), and nothing of it is built. Is it wanted
    before you play mission 2, or are the waits enough for now? When the moment comes, does the officer act and say so (proposed), or ask you first? The page has three smaller questions.

**The prototypes, once each could be played from its page**

25. *Closed 2026-12-28: the cutter game is not in the mission for now.* The cutter game, if it is joined to the mission: while you are in the boat, should the ship's clock stand still, and jump forward afterwards by the time the errand took? That is proposed.
    The other way, the ship's evening goes on under Mr Ashby, which is truer and much more work.
26. In the cutter game the page now keeps in view that the patrol's lantern will be gone five minutes, and how long ago it went. Is that a fair reminder, or should you have to remember it?
27. `called-on-deck`: a sloop wrecked now ends the day twenty minutes afterwards, on a page of its own. Are the ending and its words right?
28. `false-lights` now ends when the moon rises, as you can no longer pass for one of them by its light. Is that right?

**The inn's paintings (T210)**

23. *Answered 2026-12-28 (T259): the words move to the afternoon.* The words at the inn say that it is night, with only the ships' lamps outside; the paintings show an afternoon. Shall about fifteen of them be painted again by candlelight, which is paid for, or shall the words be moved to the afternoon?

**Weighing head to wind (T254)**

12. When there is too much wind or sea for the sweeps, the master now says nothing of the danger. Should he warn you, though he has nothing to offer?

**Orders seen done (T247)**

4. "Fire", with the guns not run out, is answered "Shall I run out the starboard guns?" Should he run them out and fire, without asking?
5. False colours near a convoy count as a quiet service, so no gun is fired with a signal there. Is that right?
6. "Hoist in the cutter" now recalls her first, without asking. Is that wanted?

**Jev as judge of the officers' choices (T247, A7; built, and off unless asked for by `--officers-by-jev`)**

He agreed with the coded rules on 131 of 232 choices, and his answers turned on single words of the question. The advice of the session that tried him is to leave it off. [`officers-judged.md`](officers-judged.md) has the measures. They raise questions of the coded rules too:

7. After you have said no, should the same matter stay closed till something changes?
8. Should the other officers wait a minute after a no before they put a matter of their own?
9. Is a lantern shown to our own boat quiet enough to be done without asking?
10. A boat that is recalled and cannot reach us: is the master to be heard before the midshipman?
11. You have not answered about a boat that gets no nearer by night. Should you be told again sooner?

**All on the page (T242)**

13. A reading asked for at the terminal (help, a letter) now leaves only its title on the page, to be clicked. Should it open there of itself?
14. In a career Sir Edmund's orders are read in the opening pages, and open again on deck as the day begins. Keep both?

**Promises (T214, E5)**

15. Sir Edmund lent twelve marines. Is the promise to bring them back broken when six are lost? Six is where the loss already cost his regard, so it was taken for this too.
16. He asks for them in his letter after the service. Is that the right place, or should it wait for a scene in which you see him?

**Mr Ashby at the inn (T210)**

17. Six questions of taste are at the end of [`inn-players.md`](inn-players.md).
18. Three things were settled here, for you to confirm: that the promise to put the letter right, once kept, raises Mr Ashby's regard by one, and that nobody tells him if it is broken; that a letter which only finds fault credits nobody; and that he answers only the end of a very long speech, and the player is told so.
