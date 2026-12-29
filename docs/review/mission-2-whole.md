# Mission 2 played whole, by the pilot's channel (28 December 2026)

An agent played the career at its own prompts (`play.ts career`, offline), as a newcomer who reads his orders, asks "what do I do now?", and takes what his officers offer. The careers were begun at mission 2 with the pilot's channel as the landing night
(`career.ts service --channel-night`). The line numbers and seeds are in `games/career-m2w`, `career-m2s` and `career-m2p`, which git does not keep.

## What was played

(The men brought off in these plays were counted before the boats were kept off the dry sand, later the same day, and are too high. What each way gives now is in `docs/design/the-pilots-channel.md`, "The smart way".)

1. **The whole mission, by the pool** (`m2w`). About 45 answers ashore, 126 lines on the channel's night, some 45 answers in the week, 41 lines at the pickup and 6 answers after it: about 260 in all.
   - *Ashore:* Mr Ashby recommended and gone, Mr Lisle first, Mr Sayle second, the marines asked for, a third cutter, the pilot and the lead both listened to. Nothing stopped him.
   - *The night of the 28th* (from twenty to three till half past eight): in the pool at five to four, the light at eleven minutes to five, the four landed at half past five, sixty-six men taken off from the pool, over the bar at three minutes past seven, and twenty-eight more by boats from outside: ninety-four.
   - *The week:* the battery at Bréhat spiked, the one at Saint-Quay blown up, a quiet day, a look into Saint-Quay and a privateer lugger cut out of it.
   - *The pickup* (from four till five to eleven): at the first try, unseen, all four.
   - *Jersey and Sir Edmund's letter:* told truly. The ninety-four, the three who fell, the marines, the false log and the two raids are all as they happened.
2. **The safe way, as far as the week** (`m2s`). Anchored outside the sands at three o'clock in eight fathoms; the four landed by the cutter by seven; **forty-four** men brought off by nine. The week opened with the forty-four and the seventy-six, truly.
3. **The night put off, twice** (`m2p`). The 28th given up at once; on the 29th the marks lost for the light; on the 30th the boats sent in from outside, the four landed, twenty-two men. The week began on 1 December with five days, truly.

The whole hangs together, and the week, the letters and the scenes after it follow what was done. What troubles a newcomer is nearly all on the channel's night, in officers who go on with one plan while he is at another.

## Mended

- **"Next" left the pilot behind.** Over the bar, hove to, with the pilot pulling after her in the jolly boat, "next" said that there was nothing to wait for and asked whether to stand out to sea. A yes left the pilot and the boat's crew off that coast, and Renouf was at the cabin table next morning. Now "next" waits for the boat, or asks first to
  heave to for her. A captain who stands out all the same has no pilot at the council that week, and the master says where he is.
- **Mr Ashby** was given the course at the night's end after he had left the ship. The first lieutenant of the career is named.
- **"This level is still being built, and is in no menu and no career"** was shown to a captain in his career.
- **"Begin the level again to try it on the next":** in a career it goes on to the next night by itself, and now says so.
- **The last night** (the 30th): "two lights, and they'll look for us tomorrow night", when they come no more; and the opening asked for the line in and the pool to be worked out on the chart, when she cannot be taken in.
- **A boat held at the falls while the ship lies at anchor:** he was told to heave to. The boat waits for the stream to ease.
- **The first anchor** was "another anchor", and "1 sails set".
- **The close:** the abbé thanked God that nobody was lost, with three of the royalists dead. The lugger was still "at anchor" when she had been taken. "He would be glad of you again" came after the marines, and could have been the sergeant.
- **The week's chart,** once a thing was settled, did not name `go` in its prompt.
- **The tool:** `play.ts`'s own status took the place of the captain's yes to "next", so that the next line's "yes" was not understood.

## Left, the most important first

**Since T263 there is one night, the 28th.** What is said below of the 29th and the 30th, and of a night put off, was so when it was played, and is so no longer.

The play was made on the code of the morning. Since then `main` has had more of the channel. The 28th and the 30th were tried again on it (seed 7), and the 29th on the `main` of an hour before. What was mended meanwhile is said at 1, 5 and 6. On the 28th, 4 is as told; 2 was not played again, but the code that causes it is unchanged. The rest was not tried again.

The first eight are in the channel's own code (`src/orders/channel*.ts`, `src/cli/pilots-level.ts`), which another session holds.

1. **The last night: mostly mended since.** The first lieutenant had been for taking her in by the marks, and then for coming back tomorrow, when there is no tomorrow. Now he says to anchor her outside, and offers the boats. Left: the master, told to make for the entry, still hands her over there steering south for the bar in the dark, though his own note says that he would not take her in.
2. **At anchor in the channel short of the pool, "next" passes the night away.** With their light answered and the cutter manned alongside, "next" ran an hour and forty minutes, and then another hour and a half, and nobody asked whether to send the four in. The aim says it, and no officer does. `channel-aims.ts`, the step
   "She lies in the channel, short of the pool", gives an aim with no `remind`; taking the landing's own `remind` with its `aim` would mend it.
3. **"Anchor off the entry" puts her on ground that dries.** The master says that she is at the entry, the captain anchors as the guide tells him to, and she lies in four fathoms where she will sit down at ten. Only the aim says so. The master might ask to anchor farther out.
4. **The safe way is offered only after dark.** Before that the pilot asks to weigh as the anchor goes down, and the first lieutenant asks again every forty minutes till the marks have gone. "Anchor outside the sands and send the boats in" is not understood, offline. A captain who chose it at the council has no words for it, and nobody agrees with him till half past five,
   when Mr Sayle puts it very well.
5. **At the entry too soon: mostly mended since.** "Next" now brings her there when there is water. On the 29th the master says that they are at the entry three minutes after the pilot has said that she is coming over the bar.
6. **"What do I do now?" gave the whole order every time: mended since.** Asked again within the hour, he gives the step alone.
7. **In the channel:** "we'll be on the shoal water in about a minute" from the master while she is on the pilot's line; "steer south" when she steers south. In the pool the aim and Mr Lisle say that the light comes at half past five and that there is nothing to do, and it came at eleven minutes to five, as the orders say; and the aim is still to pick up the jolly boat after the night is over.
8. **Turning her head in the pool** put her on the ground aft for a minute.
9. **The boats bring more from outside than anybody says.** See the first question.
10. **The pickup** (another worker is building a new one). It went well, and the call when the light shows is good. While the cutter is being lowered, "what do I do now?" still asks whether to hoist her out. "Hoist out the cutter and send in for them", his own words, is not understood, offline. Hove to seventeen cables off, the master asks in the same minute whether to anchor in twenty fathoms.
    *Mended by 28 December 2026: the first two with the new pickup; and the master now asks about the anchor only when she has lain to for five minutes (T275).*
11. **The council:** "And what is to be said against the others?" gives the objections without saying which plan each is against. At the first council the water on the bar is from "twenty minutes to four until twenty minutes past seven", and on deck from "a quarter to four" until "a quarter past seven".
    *Mended by 28 December 2026: each objection names the plan it is against; and the council gives the deck's two hours (T275).*
12. **Renouf:** the second choice at the council before the night, that he "has been taking cargoes in there for twenty years", may be read as the channel, which he has been in once. The castle says the bay. *Mended 28 December 2026 (T275)*: "into that bay for twenty years, and has been between those sands himself".
13. **A landing given up at twenty to three** in the afternoon, before anything has been tried, is not questioned by anybody.

## Questions for the user

1. **How many should the boats bring off from outside the sands?** The orders, the council and the first lieutenant say two hours a trip, one trip, and about twenty men. The boats brought forty-four by nine, and twenty-eight more after the pool. The first trip took them an hour and a quarter. The second took twenty-eight minutes, for as the tide falls the water's edge comes out *Settled by the user, 2026-12-28: one boatload, and built so: twenty-two men, whose officer keeps the rest in the wood till he sees a ship in the pool.*
   towards the ship, and the soldiers walk to it. The reckoning (`tripTakes` in `src/orders/ferry.ts`) measures to the beach and not to the edge. Recommended: keep the boats as they are, for it is what the tide would do, and have the words and the reckoning say so. Or hold them to one load, and then the pool is worth more against the safe way: 94 to 44 as it is, and about 66 to 22 if held.
2. **Where is the pilot's beach on the chart of the week?** The chart has "the cove" under the Cap d'Erquy, a mile from the battery there. Captain d'Auvergne put this beach at the head of a bay that is all sand, where nobody has lived, and the count speaks of a barn near it. If it stays by Erquy, the castle might say so; if not, the week's distances want another place.
3. **Is losing the pilot for the week the right price** for leaving him in the jolly boat? It is built so. Nobody is hurt, and nothing is said of it at Jersey.
4. **"The day was skipped, and counted as par"** is in the captain's papers. It is the one place in the career where he reads of par. Should it be "as it might fairly have gone"? *Reworded the same day: "The day was skipped: this letter stands for the day." Par is named nowhere.*
5. **The third cutter, or the larger launch,** is asked for at the dockyard, and neither is in the ship on the channel's night. Should she take off more men, as the launch in the scene would ("she will put thirty men on a beach at once")?
