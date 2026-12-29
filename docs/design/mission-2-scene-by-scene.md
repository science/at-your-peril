# Mission 2, scene by scene

A working paper for the user, 2026-12-28, to settle script, choices and pictures from. The mission is the narrowed one: the landing night is the pilot's channel, the week is three choices, and the pickup is simple. The words and effects were read from the code on `main` at `184acc070`, and the career was played through once from the commission to the last page (seed 7, nothing sent to Jev).

## The scenes

"Estimated" means the words were counted in that play, at 230 words a minute and eight seconds for each choice. "Measured" means real time, from the user's own journals.

1. The inn. 5 minutes, estimated.
2. The flagship. 5 minutes, estimated.
3. Letters, and Mr Ashby goes. 3 minutes, estimated.
4. The dockyard. 3 minutes, estimated.
5. Mont Orgueil, the castle. 9 minutes, estimated.
6. The passengers. 9 minutes, estimated.
7. The council at the chart. 5 minutes, estimated.
8. The landing night, in the pilot's channel. 60 to 90 minutes, estimated. No whole evening has been measured: the user's longest play, of an earlier form of it, was 62 minutes, and reached 7:33 pm by the ship's clock.
9. The week, in three choices. 25 to 35 minutes, estimated, with every raid settled in the cabin. A raid on Erquy that is played adds more.
10. The pickup. 21 minutes, measured once, and 12 of them were spent standing in.
11. Jersey again, and Sir Edmund's letter. 4 minutes, estimated.

In all about two and a half to three hours. The aim set on 2026-12-16 was one to two.

**Pictures still to paint: 67 of 67 cards.** That is 30 wide ones and 37 small ones. They would cost about **$6.39**, each painted once: the earlier ones cost $0.12 wide and $0.075 small (79 small and 24 wide, in `tools/scene/raw/stills/spent.jsonl`). With some done twice, $7.50 to $8.50. There is $10.37 left.

## Decisions for the user, the most important first

1. **What should the mission be judged by?** Today it is judged only by batteries destroyed and vessels taken. A captain who brings off 120 men and destroys no battery is "empty", the lowest result. *Recommended:* count the men too. A hundred brought off is worth a battery, so a hundred men and one battery is the best result, and either alone is a pass.
2. **What may stand on paper?** Captain d'Auvergne promises, in the channel's orders, that nothing of this service will be reported or recorded, and that nobody will ask where the ship touched. Sir Edmund's letter then says that she was aground. *Recommended:* the royalists, the channel and the grounding are never written down. Batteries and prizes may be, because the false log says she was there to annoy the enemy. Going aground then costs only what follows from it on the coast, and no regard or reputation.
3. **Which nights can the channel be tried?** The castle gives the 28th, 29th and 30th. The channel is played on the 29th, and its orders offer the two nights after. By then the water comes on the bar after the light has gone. *Recommended:* begin on the 28th. A captain who misses it has the 29th, which is harder. On the 30th he lies outside and sends the boats.
4. **May the captain refuse the pilot?** He may today, twice, but there is no channel without Renouf. *Recommended:* no. Keep the question of whether he asks for a pilot or has to be offered one, which already moves d'Auvergne's opinion. Renouf comes either way.
5. **What does the council at the chart settle, now that the hour of the boat means nothing?** *Recommended:* cut the question of the hour. Put in its place whether to go into the pool or lie outside, as talk between Renouf and the master, and leave the choice itself to the night.
6. **Should a raid at Erquy make the pickup harder?** Three people say that it does, and it does not. *Recommended:* no, since the pickup is to be simple. The officers and the count should say less.
7. **Is two days for each of the week's three choices right?** *Recommended:* yes, until it has been played.
8. **Shall Mr Ashby be in the pictures of Jersey and the week?** He leaves the ship in four of the inn's five endings. *Recommended:* paint the two wide pictures that he stands in without a face that can be known. Paint his own five last, or not at all (about $0.38). Paint M. de Kergoat, who has no picture (about $0.15 for two).
9. **Shall the choices that change nothing stay?** There are two with a whole page to themselves: the dockyard's boat, and the last words on the stair. *Recommended:* cut the boat. Keep the stair as a page with no question.
10. **Is two and a half to three hours too long?** *Recommended:* decide after the user has played it. If it is, cut the dockyard first.

## What others are changing now

- **The inn:** the words move to the afternoon (T259). Staged.
- **The channel:** the pilot and the officers (T257), and the safe way, lying outside with the boats (T258).
- **The week:** three choices of two days each (T260).
- **"Next" in the night raid, and an ending for the older landing.** Staged. The channel has endings of its own, so this ending will not be met in the career once the channel is joined.

## Words used below

- **Regard** is what one person thinks of the captain, a hidden number. +1 is a step up.
- **The ledger** is the list of who owes whom, and of grudges. The player reads it in his papers.
- **A hook** is something kept from Sir Edmund that may come out later.
- **A card** is a stand-in picture with words on it, until it is painted.
- **There is nothing after this mission yet.** Regard and debts that nothing below reads are kept for later missions, and can be seen only in the captain's papers. Those effects are marked "later only". One exception: a ship's officer whose regard falls below −2 keeps his doubts to himself when a raid on Erquy is planned.

To play the career a step at a time without touching a save: `npx tsx src/cli/play.ts career new <name>`, then `career say <name> "<line>"`. For the user's own play: `npx tsx src/cli/career.ts service --save <new name>`, then `npm start -- --save <name>` and "Your career". It stands at the second mission, with the first counted as done.

For the scenes in pictures: `npm run scene`, which prints its address (port 5180 unless another is given). The addresses below go after it.

---

## 1. The inn

**Where.** `src/exercise/inn.ts`, `inn-words.ts`, `talk.ts`. The page's own trial (`/?talk=named`) and `src/cli/talk.ts` play a different talk, set in January. To reach this one:

```
npx tsx src/cli/play.ts career new inn1
npx tsx src/cli/play.ts career say inn1 1 "" skip --seed 7
npx tsx src/cli/play.ts career move inn1 "wait 20" "wait 20" "wait 20" "wait 20" quit --no-picture
npx tsx src/cli/play.ts career say inn1 2
```

**What happens.** Mr Ashby, the first lieutenant, has been offered a place as an admiral's flag lieutenant, and asks the captain to recommend him. How the captain's letter spoke of him sets his temper at the start.

**Choices.** Four to seven exchanges, by written lines or the captain's own words. What counts is where they leave him.

- *Told that he shall have the recommendation:* he goes, a friend. Regard +2, and he owes the captain a good turn (later only).
- *Refused once and then allowed, with nothing said to mend it:* he goes, coolly. No effect.
- *Asked to stay, as a favour:* he goes all the same, the strongest friend. Regard +3 (later only).
- *Helped twice to think it through, then left free:* he stays. Regard +2. He is in every scene after this. It is the only ending in which he is.
- *Refused, ordered to stay, or not answered:* he goes by another man's word, and the captain hears of it from Sir Edmund. Regard −1, or −2 and a grudge if he was refused (later only).
- *A promise* to recommend him, to ask for a ship for him, or to put the letter right is kept or broken on the flagship next morning.
- *A loan of £40* is taken only if he goes as a friend. It is not spoken of again.

**Pictures.** All painted: `tools/scene/public/stills/ashby-room`, `ashby-inn`, `ashby-wide`, `ashby-harbour`, `ashby-close-*` (seven) and `inn-*`. The narrowed shape needs them, and they show an afternoon, as the words now will.

**Faults.**

- "If you want it, he shall have your name from me. But it is for you to say" ends word for word as the plain promise does.

## 2. The flagship

**Where.** `src/exercise/books/flagship.ts`. `/scene.html?book=flagship&day=notable`; the title card has the other mornings.

**What happens.** Sir Edmund Carrow questions the captain about his letter and about Mr Ashby. He then sends him to Jersey under secret orders.

**Choices.**

- *Wait for him to turn, speak first, or take the chair:* taking the chair costs a little of his opinion.
- *How his questions are answered:* owned to, reasoned or excused. It moves his regard by one either way.
- *If something was kept out of the letter, and he asks:* told, it is over. Hedged or lied about, it may come out at the dockyard, or in the last letter.
- *Mr Ashby:* recommended, held back, or put right. It keeps or breaks what was promised at the inn.
- *"What does every captain want?" Marines:* twelve and a boat's crew, if the talk has gone well enough. They go in the week's raids. They are asked for again in the last letter, and those lost cost regard, two steps at the most.
- *Nothing:* he thinks the better of the captain. *Prizes:* he thinks the less of him.
- *That the yard may not have her ready:* one step of favour at the yard, if the talk has gone well enough. It changes the first paragraph at Jersey.

**Pictures.** All painted: `carrow-*` (ten). Needed.

**Faults.** Three lines explain what the scene has shown:

- "He is a good deal less stiff with you than he was."
- "He likes a short answer, and has few officers who will give him one."
- "and one has the feeling that he does."

## 3. Letters, and Mr Ashby goes

**Where.** `letters()` in `src/exercise/interlude.ts`; `src/exercise/following.ts`. It has no page of its own: from the inn above, go on with `career say inn1 1`.

**What happens.** The *Gazette* prints the captain's letter, a prize agent writes about the money, and Mr Ashby goes over the side.

**Choices.**

- *Leave the money with the agent:* he thinks better of the captain (later only).
- *Ask for £100 now:* £100 in hand, and a debt (later only).
- *Pay the people out of his own purse:* £60 gone, and the people think better of him. This is felt in the ship only with `--nerve`, which is off.
- *Who is to be first lieutenant?* Mr Lisle moved up, or Mr Sayle over him. It changes who speaks and who leads for the rest of the mission. This is the one choice here that is felt.
- *"Mr Pratt's list"* comes only to a captain who kept a small thing from Sir Edmund.

**Pictures.** None, and none on a card. The narrowed shape does not need any.

**Faults.**

- The Fountain is at Plymouth Dock in the inn, and "on the Barbican" here. Those are two towns.
- "The wardroom" pins up the *Gazette*. A sloop has a gunroom, and has one in every other scene.
- After a ship lost, the captain lives on his pay "until the Pelican is given back", when the page before has said that she was. The ship's name is also written into that line, whatever she is called.

## 4. The dockyard

**Where.** `dockyard()` in `src/exercise/interlude.ts`. Reached by going on from the letters.

**What happens.** Four weeks of repair, bad beef, and a man to be punished.

**Choices.**

- *A third cutter, or a larger launch:* **changes nothing at sea.** Neither boat is in the ship. The launch is spoken of at the week's councils. The boatswain or the first lieutenant thinks a little better of him (later only).
- *Have the beef surveyed:* the contractor bears a grudge, and the yard is slow, which Jersey's first paragraph tells. The people are pleased (`--nerve` only).
- *Let it pass:* the purser and the yard are pleased, and the people are not.
- *A dozen lashes, or his grog stopped:* the first lieutenant approves.
- *Let him off:* the first lieutenant does not.
- *A letter from the Cambridge* comes only to a captain who hid an escort's escape from Sir Edmund. It comes here or at the end.

**Pictures.** None. Not needed.

**Faults.**

- The choice of a boat, above.
- The master attendant might load here the arms that the channel's orders say are in the hold. Nothing in the mission loads them.

## 5. Mont Orgueil, the castle

**Where.** `src/exercise/jersey.ts` (one page, "Gorey"), then `src/exercise/books/castle.ts`. `/scene.html?book=castle`; the title card has five ways that Sir Edmund may have written of him.

**What happens.** Captain d'Auvergne gives the service: four people and their gold, put ashore below the cape at Erquy, and fetched again on 6 December.

**Choices.**

- *How his first word is answered:* owning a fault, regard +1. Excusing it, −1. Two of the answers change nothing.
- *Ask for a pilot, and take him:* +1.
- *Be offered one, and take him:* −1.
- *Ask, and then decline:* −1. *Decline when offered:* −2. Without the pilot he is not at any council, nor in the older landing.
- *Refuse the service, or insult him:* −1 or −2.
- *What if there is no signal, what if the gold is lost, who are they, when, and by what tide:* **these change nothing.** They are there to be known.
- *What is the pilot paid?* It changes one thing: Renouf cannot then claim, in scene 7, that the castle forgot his fee.

His regard is read at the end: whether he asks for the captain again, and what Sir Edmund writes of him.

**Pictures.** Seven cards, all needed.

- `castle-room` (wide): "The whole room from the door, wide. He is rising from the far side of the table."
- `castle-window` (wide): "far below the Pelican, a black and yellow brig-sloop, at anchor among two hoys, a lugger and a fishing boat."
- `dauvergne-plain`: "He is listening, civil and attentive."
- `dauvergne-chart`: "his head bent over the great chart of the Breton coast."
- `dauvergne-weighing`: "looking away from us to the window, weighing how much to say."
- `dauvergne-pleased`: "the corners of his eyes have gone; not quite a smile."
- `dauvergne-cool`: "His face has shut."

**Faults. This scene needs the most rewriting: it still sends him on the older landing.**

- It never speaks of the 120 men, who are the reason for the channel. Nor does it speak of the arms, the channel, or the risk to the ship.
- His promise that nothing will be recorded is quoted in the level's orders, as said "when he gave you the order". The castle has the false log, and says that nothing is to be put in a letter. It has not the part that matters most to a captain: that nobody will ask where he had the ship. That belongs here, to his face.
- "Keep out of sight of the land until the evening." The channel can be entered only by daylight, by marks on the shore.
- "I have no means of getting a word to them", and the friends come at dusk. In the channel they show their light as soon as the ship anchors in the pool.
- The three nights are the 28th to the 30th. In the channel they are the 29th and the two after.
- Lines that explain: "and he is plainly pleased"; "He says it civilly, but he has done being pleased".

## 6. The passengers

**Where.** `src/exercise/books/passengers.ts`. `/scene.html?book=passengers`, and `&mate=new` for another man in Mr Ashby's place.

**What happens.** The old count, his nephew, an abbé with the gold, and Mademoiselle Corlay come aboard by night and have supper. In the morning the nephew asks to stay and fight.

**Choices.** These people are met again only in the goodbyes of scene 11, so most of what is chosen here is heard there and nowhere else.

- *The captain's cabin:* the count +1, Mademoiselle Corlay −1. The count remembers it in his goodbye.
- *The gunroom:* the nephew +1, the first lieutenant −1.
- *The cable tier:* the count −1, Mademoiselle Corlay +1. He remembers that too.
- *Questions at supper:* **three of the four change nothing.** Asking Mademoiselle Corlay is +1, and opens one more answer to the first lieutenant below.
- *The nephew: ask his uncle, refuse, promise, or put it off:* it moves the count and the nephew by one, and changes what the nephew says at the end. **He is landed whatever is said.**
- *What the first lieutenant is told: all, some, Mademoiselle Corlay's word, or nothing:* he and the abbé move by one, and one line at the end of scene 7 changes. **Nothing changes on the night.**

**Pictures.** Fifteen cards, all needed but one.

- `gangway-lantern` (wide): "Four people have just come over the side and stand in a loose row: shoes, stockings and the hems of cloaks bright". It has Mr Ashby at the left.
- `gangway-count`, `-armand`, `-abbe`, `-corlay`: each of the four by the light of the lantern on the deck.
- `supper-table` (wide): "Ham, bread, a cheese, decanter, two candles; the four of them and Mr Ashby round it."
- `supper-count`, `-armand`, `-abbe`, `-corlay`: each of them talking, close, by candlelight.
- `deck-morning` (wide): "The nephew is coming aft to us; the uncle ten feet behind him."
- `deck-armand`: "He is asking for the thing he most wants." `deck-count`: "He has heard it all, and leaves it to us."
- `deck-evening` (wide): "the castle black against the last light, a dozen small lights along the quay."
- `ashby-evening`: "puzzled and loyal and a little amused." Shown only if he stayed at the inn. It can be left out.

**Faults.**

- Mr Ashby is painted into two wide pictures, and has usually left the ship.
- Nobody aboard hears of the 120 men who are to be fetched, though the whole ship will have to berth them.
- The nephew begs to fight beside the captain's people. In the narrowed shape 120 of his own countrymen are about to do that, and nobody says so. It is the best argument that he has.
- Lines that explain: "You have made the young man a present of what belonged to his uncle"; "The young woman would as soon have been put where fewer people would hear of it", which the captain cannot know.

## 7. The council at the chart

**Where.** `src/exercise/books/council.ts`. `/scene.html?book=council`, and `&pilot=declined` for a captain without a pilot.

**What happens.** Renouf comes aboard, corrects the master's chart, and asks for twenty guineas. Then the hour of the boat is settled.

**Choices.**

- *Who is listened to, the pilot, the master or both:* the two of them move by one. **It changes nothing on the night.**
- *Renouf's money. The King pays:* −1, or +1 if the captain asked about the fee at the castle. *Promised at Gorey:* £21 paid in scene 11. *Paid now:* £21, and +1. Each changes his goodbye.
- *The evening, or one in the morning:* it moves the master and Renouf, and sets when the older landing begins. **In the channel it means nothing.**

**Pictures.** Six cards.

- `council-table` (wide): "The master stands over it on the far side with the stern windows behind him."
- `council-master`: "an honest man telling us what he does not know."
- `council-renouf`: "his head back and his eyes half shut, taking the cabin's value."
- `council-both`: "Renouf bent over the chart in front, the master behind his shoulder, stiff."
- `council-chart`: "the cape, the cove under it, soundings, small crosses for rocks". Needed. **Rewritten 28 December** for the pilot's bay, with his marks and his lines.
- `council-sails` (wide): "the Pelican under topsails and jib standing away from us, the castle on its rock behind her."

**Faults.**

- All the talk of tide and sand is of the older cove: "floats up to the dry sand", "Be off by seven", "keep our offing until four". The channel must be found from a quarter past three.
- Renouf has the secret of a channel that is on no chart, and does not mention it.
- She sails "on the morning of the twenty-eighth". The channel's orders are dated at the castle on the 28th, for the 29th.

## 8. The landing night

**Where.** `src/cli/pilots-level.ts`, level `pilots-channel`. `npm start pilots-channel`. It plays from the page alone.

**The career does not play this yet.** It still plays the older landing (`npm start landing`), with no royalists. The channel is joined after the user has played it (R5 in `the-royalists.md`).

**What happens.** The captain finds the entry to a channel through the sands by marks on the shore, and anchors in the pool. He lands the four, brings off as many of 120 royalists as he can, and gets out before the tide leaves the bar.

**Choices.**

- *Into the pool, or anchored outside:* the pool gives a captain who does as he is told 54 to 70 men, and 60 to 82 if he sends both boats from the first. From outside, the boats bring off 22 (T258). Measured 2026-12-28, four evenings each; `the-pilots-channel.md`, "The smart way".
- *One boat more, after the first lieutenant's warning:* 104 to 120, counted while the boats could still row over dry sand, and not played again since. In nine evenings of ten she still got out.
- *Stay past the tide:* all 120, but she is shut in or aground until morning. A horseman sees her, and the coast is warned. A raid is then carried about four tenths less often, and costs up to twice as many men.
- *What the number is worth in the week,* measured over 800 weeks each: with 50 men or more, 1.4 to 1.5 batteries destroyed, and about one of our own killed. With 16, 1.1 and 4. With none, 0.95 and 9.
- *Those left behind* are heard of about the fourth morning, shot or in prison.
- *What he thinks at the end:* d'Auvergne's regard is +2 for a hundred, with one step of reputation for seamanship. It is +1 for fifty, nothing for twenty, and −1 for fewer.
- *Going aground* also costs regard and seamanship in the career's rules today, against his promise (decision 2).

**Pictures.** None: it is played in the 3D view. No card belongs to it.

**Faults, for whoever joins it to the career.**

- **The channel and the pickup are in two different bays,** both invented, and both set at Erquy's place on the globe. The channel's bay has sands, a spire and a mill. The pickup's "same cove" has two rocky points and none of these. The raid on Erquy is on a third, drawn from the real coast.
- The arms "are in your hold". No scene has put them there.
- The orders say 120 men. In scene 11 d'Auvergne says "I sent for a hundred".
- The orders and the castle disagree about the nights (decision 3).
- The orders are given with Renouf aboard, whatever was said at the castle (decision 4).
- The marks: the pilot names a course so often that little is left to find out. This is question 34 in `docs/review/overnight-2026-12-27.md`, still open.

## 9. The week, in three choices

**Where.** `src/exercise/week-day.ts`, `council.ts`, `cutting-out.ts`, `storming.ts`; `src/cli/week-flow.ts`. `npm start the-week -- --royalists 60`, with `--alarmed` for a coast that has been warned.

Each scene by itself:

- The breakfast: `/scene.html?book=breakfast`, and `&morning=far`, `wounded` or `gale`.
- A vessel cut out: `/scene.html?book=cutting-out`, and `&morning=sand` or `corvette`.
- A raid settled in the cabin: `/scene.html?book=battery`, and `&morning=sands`, `castle` or `houses`.
- The raid on Erquy, played: `npm start raid -- --royalists 60`, or `raid-night`.
- The gale at anchor: `npm start anchorage`.

**What happens.** Between the landing and the pickup the captain is to make a noise far from the cove. On `main` he chooses every morning. It will be three mornings, each for two days (`the-week-in-three.md`, in the `scenes-16` worktree).

**The choice of a morning.**

- *Raid a battery:* the heaviest thing. Destroyed, it counts toward the result, and the noise draws soldiers away.
- *Take a privateer or a gun-boat:* a prize counts only beside a battery.
- *Look into a harbour:* it finds vessels to take, and tells an officer what guard there is.
- *Show the ship off a place:* it rouses that part of the coast and empties the road for the four. This changes what the count tells about the gold in scene 11.
- *Lie in the offing:* the wounded mend, and nothing else.
- *Ride out a gale at anchor,* when one is coming.
- *Call the officers, and take or refuse a man's plan:* one step of regard for the man whose plan was taken, if it comes off. One step down from a man who spoke against a plan, was overruled, and was right. To hear a man and do otherwise costs nothing by itself.

**The choices in a raid that is settled.** The dice are thrown first, so the same night answers every plan.

- *The near beach, or the far:* the near is often heard. On the far beach one party in seven is lost in the dark.
- *Seven, midnight or four:* how many are awake, the moon, and whether the boats float.
- *Two men with the boats, or ten and an officer:* ten save men when the party is followed down.
- *Spike the guns, or burst them:* **spiking does not count as a battery destroyed,** and costs about half as many men.
- *In the night: let them alone, call them back, send twenty more, or show a light.* The twenty win about 12 nights in 100. The rockets save men and leave the battery standing.
- *With royalists aboard,* they go first and take about nine tenths of the losses, until fewer than twenty are left.

**The choices in a cutting-out** are who leads, the hour, how far the boats pull, and what they do if seen. A good plan carries a privateer about six times in ten, and a poor one four.

**Pictures.** 39 cards.

- *The breakfast,* 20 cards, needed. Wide: `breakfast-table` ("Four backs and shoulders round the small table, dark against the grey stern windows"), `breakfast-chart` (the bay from above, "with plates, a coffee-pot and an open pair of dividers standing on it"), `breakfast-after` ("The same cabin empty"). Small: `breakfast-ashby-` plain, counting, troubled, amused; `breakfast-penhallow-` plain, dividers, doubtful, weather; `breakfast-lisle-` eager, telling, stubborn, crestfallen; `breakfast-renouf-` plain, remembering, amused; `breakfast-rennie-` plain, grave.
- *The four of Mr Ashby* are seen only if he stayed at the inn.
- *Missing:* M. de Kergoat, who sits at the council when there are royalists, and Mr Sayle. For both, the page shows the whole table.
- *The raid,* 10 wide cards, needed: `battery-chart` (the two landing places), `-table` (the gunner's bag), `-away` (men going down into the boats, white canvas on the left arm), `-lantern` (two lanterns on the wall), `-road` (lights on the lane), `-muskets`, `-dark` (nothing to be seen), `-fire` (the magazine), `-beach` (firing at the water's edge), `-back` (the report at the gangway).
- *The cutting-out,* 9 wide cards, needed only by a captain who tries for a vessel: `cutting-cabin`, `-chart`, `-away` (three boats, oars wrapped in canvas), `-light` (a light on the water), `-shore` (a window is lit), `-dark`, `-sails` (a lugger comes out), `-muskets`, `-back`. If money is short, these are the ones to leave until last ($1.08).

The full words of each card are in `tools/scene/cards.json`, and on the storyboards in `docs/review/storyboards/`.

**Faults.**

- A raid at Erquy is said to rouse the cove, and the pickup is the same (decision 6).
- "We tried the battery at Bréhat, and was beaten off" is what the chart shows after a failure there.

## 10. The pickup

**Where.** `pickupLevel` in `src/cli/landing-level.ts`, level `pickup`. `npm start pickup`. In the career, the nights of 6 to 9 December.

**What happens.** The ship closes the cove after dark. The friends show their light from eight, and the cutter fetches the four.

**Choices.** How close to come, when to send the boat, and which night.

- *Not on the first night:* the next, to the 9th. If the nephew was killed at the landing, three are fetched.
- *All four nights missed:* it counts as an attempt, and is played again.
- *Going aground:* the same cost in regard and seamanship as in scene 8, and Sir Edmund's letter names it.
- **Nothing done in the week changes this night but the wind and the date.**

**Pictures.** None: it is played in the 3D view.

**Faults.**

- It is in the older bay, not the pilot's (scene 8). This is the largest piece of work in joining the two.
- Its orders call it the same cove and describe "two rocky points". After the channel the player will look for the sands.
- The orders say nothing of the royalists who are still aboard.

## 11. Jersey again

**Where.** `src/exercise/service-close.ts`: `serviceClose`, `inPrivate`, `carrowAnswer`. It has no page of its own. It is reached only through the career, after the pickup.

**What happens.** The four go ashore and say goodbye, the royalists after them. Captain d'Auvergne hears the week, and speaks of the royalists in private. Sir Edmund's letter comes.

**Choices.**

- *Go up with them, stay with the ship, or ask Mademoiselle Corlay whether she will cross again:* regard +1 with those concerned. The last leaves a debt between them (all later only).
- *Tell d'Auvergne all, or only what was done:* all is +1. The other changes nothing.
- *Ask him to ask for the ship again:* +1 if he is already pleased, −1 if he is not.
- *On the stair:* two answers with the same effect. **The choice changes nothing.** The number brought off has already decided it.
- *Sir Edmund's letter:* keep it, no effect. Answer it, +1 if he was pleased. Answer it and burn it, the same, and d'Auvergne +1.

**Pictures.** None, and none on a card. *Recommended:* use the castle's seven again, for "the same room at the top of the castle". They fit, and cost nothing more.

**Faults.**

- **Nobody asks for the log.** The false log is a point of the narrowed shape. It is signed at the end of the channel's night, and here there is one line on the stair about it. *Mended 28 December 2026 (T275)*.
- Sir Edmund writes "The Pelican was aground at the cove, he tells me" (decision 2).
- His letter for a poor week says "You kept that coast in alarm for a week". In the play for this paper the ship lay five days unseen in the offing. D'Auvergne had said on the page before that he hoped the coast "would have more to think of than it has". *Mended 28 December 2026 (T275)*.
- With 120 men brought off and no battery destroyed, Sir Edmund writes that he "struck nothing on it that the French will miss" (decision 1).
- "I sent for a hundred" (scene 8). *Recommended:* let the orders say "above a hundred men", so that both are true. *Mended by 28 December 2026: d'Auvergne says "a hundred and twenty", as the orders do.*
- The count tells of soldiers with lanterns on the cliff after a raid at Erquy. The player was there and saw none (decision 6). *Mended 28 December 2026 (T275)*: he tells of soldiers searching the barns by day.

---

## Pictures wanted only by what is left out

**None.** No card belongs to the older landing, the patrol lugger, the lanterns on the cliff path, the watched cove or the cutter game. All five are played in 3D views, and have no paintings.

Two cards are touched by it:

- `council-chart` described the older cove. It now describes the pilot's bay, with his marks and his lines (28 December).
- `ashby-evening` and the four `breakfast-ashby-` cards are not left out, but are seen in one ending of the inn out of five.

One scene is written and can no longer be reached: the gold lost in the surf (`src/exercise/gold-lost.ts`). It needs a rough night at the older landing, and the career does not give one now. It has no pictures.
