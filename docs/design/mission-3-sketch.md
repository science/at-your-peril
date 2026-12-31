# Mission 3, a sketch: the night the French came out

**Its shape is replaced (2026-12-30) by [`mission-3-plan.md`](mission-3-plan.md)**, from the user's six answers of that evening. The history, the faces, the tone, the scenes and the research here still hold.

Status: **a sketch for the interview** (written the night of 2026-12-25, for the user in the morning). Nothing is
built, and nothing here is decided except where it says so. It answers the user's words of that night: "Starting to
sketch mission 3. My main input for the secret mission is that it's boring to sail, which we kind of knew, but it's
not fun and it should be fun."

It would replace the shape of the plan of 2026-12-19, `the-fleet-is-out.md`. It keeps that plan's history and its
heart, and most of its list of what the engine needs.

Read beside it:

- **The storyboard**, `docs/design/mission-3/storyboard.html`: open it in a browser. The first screen is the shape of
  the whole mission. Below it are the scenes in order, each picture a framed stub that says what will be there, with
  the words of the screen beside it and the choices beneath.
- **The research**, `docs/references/the-brest-fleet-1796.md` and `docs/references/the-iroise.md`. Section 7 adds to
  the first of these, and corrects it in three places.

## 1. The heart of it

**What the captain wants.** To be the man who saw where they went.

In December 1796 a French army of about fifteen thousand men sailed from Brest to invade Ireland. A few British
frigates were watching the port. The fleet came out through them at nightfall and was lost sight of, and for two weeks
nobody in England knew where it was. The *Pelican* is one of the watchers.

**What stands in the way.** Forty-four ships that must not catch her, a night, a tide that runs like a river, and
then fog. And the captain's orders, which are to go and tell an admiral, and not to follow.

**What it costs to be wrong.** The wind defeated the invasion, and will do it again whatever the player does (the
user, decided). So the mission is not about saving Ireland. It is about what he did in the dark, who can prove it, and
who was drowned. He can lose the news, his ship, his officer, his good name with either of two admirals, and his own
good opinion.

### The plan of 19 December, judged

Its history is right and its dilemma is right. It has the fault that the user found in mission 2.

- **Mostly, the player watches.** Of its five episodes, one is counting ships, one is waiting in fog, and one is
  hanging off Bantry in gales. He looks, he runs time on, and he reads what the officers say about it.
- **It says so itself.** Nothing in sight can be fought. A mission may be unwinnable by gunfire, but not without
  anything to do with his hands.
- **It costs most where it plays least.** Two new coasts, days of gales, and the British answer worked out as a
  system. The Irish coast is the larger half of the building, and the player would spend it lying to.
- **One thing in it is a toy**, meaning a thing that is fun to push at before there is any aim to it. That is the
  night of the 16th, when Captain Pellew ran in among the French and made false signals to them. Everything here is
  built outward from that.

### Where the play is

- **The false lights.** They are using guns, lanterns and rockets to tell one another where to steer, because they
  have nothing else. If he makes the same signals in the wrong place, a ship of two thousand tons turns round. He sees
  it happen, and he did it.
- **Being one of them.** A brig with a stern lantern in the middle of a fleet, and an officer who speaks French.
- **The *Séduisant* on the rock.** Thirteen hundred people, a stream at its strongest, and one cutter.
- **One corvette, sent to hunt him.** She is his own size. Every light he makes brings her nearer.
- **The morning after,** when he has all the news and only one ship to carry it in.

Counting the fleet at anchor is good for one beat, if somebody is trying to catch him while he does it. Shadowing at
the edge of sight is good for minutes and poor for days, so it is folded into the night. Gales are weather to come
through between beats, and are not a beat.

### Three shapes

**A. One night.** The count, the night, the dawn chase, and then his letter. About an hour and a quarter. Ireland is
told in the reckoning. It is the smallest and has no slack in it. But it throws away the choice that the user settled
as the heart, since no road is ever sailed.

**B. The chase to Ireland.** He follows them all the way, out through the fog and the gale to Bantry Bay. About three
hours. It is the grandest, it has two coasts, and its last hour is the weakest, because history gives him nothing to
do there but watch them drag their anchors in the snow.

**C. The night, the morning, and one road of three. Recommended.** The night is played by the hour. The morning puts
the news into his hands and asks which way he will go. Then he sails one road, which is a single set piece on the open
sea in the weather that history had that day, and one scene at the end of it. No Irish coast is built: Bantry comes
to him by horse. About two hours, and a second game takes another road.

C keeps the heart, and spends the building on the hour that is fun.

## 2. The fun budget

A beat is five to fifteen minutes with one question in it. Times are guesses, to be measured in play. The numbers are
the storyboard's. In one game he plays six or seven of the ten beats, and sees nine or ten of the thirteen scenes: by
the sheet's figures, 70 to 85 minutes in his hands and 45 to 50 minutes of scenes and choices.

"Small", "medium" and "large" are sizes of building beside things already done: small is a rule and its words, medium
is about the size of towing or the sweeps, large is several of those.

**Beat 3. The guard at Bertheaume** (15 December, afternoon; 12 minutes)

- *He does:* stands in to count the fleet, while a seventy-four and five frigates watch him from single anchor. Each
  cable nearer makes the count truer and his start shorter. When they slip, he runs.
- *At stake:* the first count, a topmast, and Pellew's opinion of him.
- *Exists:* sight and sighting by stages (`src/orders/clarity.ts`, `stages.ts`), what the ship knows (`known.ts`),
  French captains who decide for themselves (`commander.ts`, `captain-rules.ts`), the chase (`chase.ts`).
- *To build:* the coast (below), a count that firms up with range, and the guard's rule for when to slip. **Medium.**

**Beat 5. One of them** (16 December, four to six; 10 minutes)

- *He does:* takes a place in the line by the lantern ahead, answers a hail, and learns their signals by watching what
  the ships do after each one.
- *At stake:* touch a ship, or answer wrongly twice, and a frigate comes to look.
- *Exists:* lanterns (`lanterns.ts`), station-keeping, false colours and a hail in French (`disguise.ts`), the private
  signal and the ruses against it (`private-signal.ts`).
- *To build:* the fleet. Ten or twelve ships near him are sailed in full; the rest are lights that keep company with
  their divisions. A ship-of-the-line class, which the game does not have. **Large.**

**Beat 6. False lights** (six to seven; 15 minutes)

- *He does:* makes their signals back to them with guns, rockets and lanterns, and sees ships turn. Each light shows
  him to everybody near for a minute, so he makes it and moves. The *Atalante* hunts him. A cask with a lantern on it
  is a cheap false scent. The moon ends it.
- *At stake:* how many of them reach Ireland together. He has eight rockets, or two dozen if he asked Pellew.
- *Exists:* signal guns and lights shown (`signal-gun.ts`, `night-signal.ts`), sight at night, the French captains.
- *To build:* rockets and blue lights; and the one rule that matters. **Each French ship obeys the last plain signal
  that she saw or heard from where she thinks her admiral is.** She doubts it if it contradicts the one before, or if
  it comes from a place that has lied to her already. Then the *Atalante*'s hunting rule. **Large, and it should be
  the first thing built, by itself, as a level of its own.** If it is not fun in grey boxes, this mission is wrong.

**Beat 8. Down on a line** (seven to nine; 12 minutes; if he goes to the *Séduisant*)

- *He does:* anchors in the stream above her, veers the cutter down on a line, sheers her across, holds, and hauls
  back, eight or ten people at a time.
- *At stake:* the cutter and her eleven people.
- *Exists:* anchors and cable (`anchors.ts`), boats and their officers (`src/orders/boats.ts`, `boat-officer.ts`),
  streams (`src/coast/streams.ts`), and perhaps the cutter steered by hand that is being tried for the surf.
- *To build:* a boat on a line in a stream, and a wreck that breaks up. **Medium.**

**Beat 9. Through the Raz** (seven to nine; 8 minutes; if he stands on)

- *He does:* steers a gap of a mile with six or seven knots of stream under her, among two-deckers that hardly answer
  their helms, and counts them out at the other side.
- *At stake:* the ship.
- *Exists:* streams, pilotage (`pilotage.ts`), sailing directions, and the lead.
- *To build:* the streams of the Raz, from the figures in the Iroise note, and overfalls that shove her about.
  **Medium.**

**Beat 12. The sheepdog** (17 December, first light; 15 minutes)

- *He does:* outsails the *Atalante*, or bluffs her with a signal to a fleet that is not there, or talks to her, or
  fights her at even force.
- *At stake:* the news, which is all in one ship. If he wins he has a fast prize to send it in.
- *Exists:* nearly all of it: the fight, damage, the enemy captain's rules and nerve, striking, prizes and prize
  masters (`prizes.ts`, `strike.ts`, `nerve.ts`).
- *To build:* her class and her captain's character, and what he remembers of the night. **Small.**

**Beat 14. Forty leagues in the fog** (road one; 8 minutes)

- *He does:* chooses between speed and knowing where he is, by soundings and what the lead brings up.
- *At stake:* an hour for each cast, or the rocks off Falmouth.
- *Exists:* the deep-sea lead (`deep-sea.ts`), fog (`src/weather/visibility.ts`), dead reckoning.
- *To build:* the depths of the mouth of the Channel, coarse, with what the bottom is made of. **Small to medium.** It
  is the quietest of the beats, and the first to cut.

**Beat 16. Whose guns?** (road two, 18 December; 12 minutes)

- *He does:* finds a British fleet in fog by its guns and bells, with French stragglers sounding theirs in the same
  fog. Then a great side comes up at sixty yards and he has one hail.
- *At stake:* being right about the first ship.
- *Exists:* fog for every ship, signal guns, the hail, marks on the chart.
- *To build:* hearing with a bearing that is only roughly right, and each navy's own fog routine. **Medium.**

**Beat 19. Out by the sweeps** (road three, 19 December; 8 minutes)

- *He does:* rows out of the middle of a becalmed French fleet, and is to windward of it when the breeze comes.
- *At stake:* the wind comes at noon.
- *Exists:* the sweeps and the people tiring at them (`sweeps.ts`), calms, cat's-paws of wind.
- *To build:* French boats towing their ships' heads round. **Small.**

**Beat 20. The wrong frigate** (road three, 20 and 21 December; 14 minutes)

- *He does:* leads a French frigate off through the haze by pretending to be her friend, until a British one sees her.
  She carries the admiral and the general.
- *At stake:* whether anybody at Bantry will be able to give an order. This is the mission's hidden best result, and
  it is what truly happened (section 7).
- *Exists:* false colours, chase and pursuit, the rule of sight, French and British captains.
- *To build:* a captain who follows somebody he takes for a consort, and gives it up when it smells wrong. **Medium.**

**Time between the beats** is never waited through. The night of the 15th is the council. The night of the 16th runs
from dusk to nine without a break, then a scene. The 17th to the 21st are the road's scenes, with a line for each
night passed. If he runs time on inside a beat, the beat's own next thing stops it.

**What has to be built whichever road is made:**

- **The coast of the Iroise,** the water before Brest from Ushant to the Raz. The way of making a coast exists, and
  this one is about 1.6 times the size of the last. The sources for it are listed in `the-iroise.md`.
- **A ship of the line,** at least as a hull with lights that can be sailed and turned, and not fought.
- **The fleet by night,** as above. A game with forty-four ships sailed in full would be too slow; a dozen is not.

**The order to build it in,** so that each step can be played:

1. The false lights alone: open sea, a dozen ships, the *Atalante*, no coast. A test of whether this is fun.
2. The coast, the guard, the passage of the Raz, and the rock.
3. The dawn, the dispatch, and road three.
4. Road two, then road one.
5. The scenes in stub pictures all along, and painted last.

**The normal way and the smart way.** Par is: count them, stay dark or make a few signals, stand on, shake off the
*Atalante*, and carry the news to Falmouth with an honest figure. The smart ways are found and never told: turning the
French with their own signals; the chart out of the wreck; the prize that carries the news twice; the *Fraternité*.
No number is shown.

**If he is taken or loses the ship.** The user has settled this: he chooses between playing it again and being a
prisoner. Here the second has a place ready, since the other prisoners of that winter were kept at Brest and Quimper.

## 3. What is carried in, and what goes out

The rule: the mission starts and finishes whatever happened in the first two. What went before changes who is there,
who believes him, and what he is offered.

**In, by how mission 2 ended**

- **Done well, or done:** the count, the abbé and Mademoiselle Corlay come off at Gorey with three pieces of news.
- **The count's nephew was killed:** the count does not come. Mademoiselle Corlay brings the news, and is brief.
- **The gold was lost and nobody landed:** no friends, and a half sheet from Captain d'Auvergne. Carrow's order has a
  cold line in it. The destination can still be found at sea in three ways: the wreck, the enseigne's packet, and the
  course at dawn.
- **Skipped:** as "done", with the count and no reference to what was not played.

**In, by person**

- **Mr Ashby**, if he stayed: he is for going dark, and for Falmouth. If he went to the Mediterranean, Mr Lisle is
  first lieutenant and Mr Sayle second. Then the careful voice is a stranger's, and Mr Lisle finds that the first
  lieutenant is not allowed to have ideas like that one.
- **Mr Lisle** has the largest part. The false lights are his notion. The French is his. The rock changes him.
  If he was killed or taken in mission 2, nobody aboard can be French: the hails are refused, the enseigne cannot be
  fooled, and the lights still work.
- **Renouf**, if he is aboard: the Raz becomes a hard thing instead of a dangerous one.
- **The *Furet***, the lugger of mission 1. If she got away she is at the rock, saving the same people, and nobody
  fires. If the Phaeton has taken her, a fishing lugger of the Île de Sein is there instead, and the *Furet* herself
  may be the tender that Pellew lends.
- **The marines** lent for mission 2: Carrow's cover may ask for them back, in a postscript. The captain sails that
  night with them aboard, and has it to explain.
- **The captain's name.** Pellew has read the Gazette, and greets the kind of captain that he has been.
- **The ship's people** as they were left. If they were hard used in mission 2 they flag at the sweeps and the oars
  sooner. The Irish among them have an opinion about Corrigan.
- **Commander Boyle** of the *Kangaroo*, a real sloop of the *Pelican*'s own class, was blown into Bantry Bay that
  week and saw them. If the player never goes to Ireland, it is Boyle who saw, and Carrow mentions it.

**Out, to come back later** (each is a hook in the manner of T217, `plot-hooks.md`)

- **Corrigan**, and what was written on the list. He could be met off Tory Island in 1798, where a French squadron
  brought the next rising's soldiers, on one side or as the other's witness.
- **The captain of the *Atalante***, if he lived. He knows the *Pelican* now.
- **The lights and the rock.** Somebody will always ask how many were drowned.
- **The receipt** that Mr Lisle signed on board a French boat.
- **Admiral Colpoys**, if he was not told. **Lord Spencer**, if he was.
- **The one who was sent with the news.** Carrying news like this could make a lieutenant a commander. It could take
  Mr Ashby or Mr Lisle away from the ship at last, by the captain's own hand.

**Its place.** The user has said that post rank comes later, after more missions in the *Pelican*. So this is not the
end of the chapter, and nobody is made post by it. The best that he gets is to be known by name to people in London.

## 4. Role play

**Ruses that the period really used**

- Making the enemy's signals wrong by adding guns and lights to them. Pellew did it that night.
- "The signal for a fleet": letting fly the sheets and firing two guns, to make a chaser think that friends
  are over the horizon. (The Iroise note has the source.)
- A lantern on a floating cask, to be chased in the dark while the ship goes elsewhere. Lord Cochrane tells of doing it
  a few years later (from memory; the source is still to be looked up).
- Being taken for somebody. The French were truly missing two corvettes on the 19th.
- Asking for sealed orders and getting them.

**Practice to be shown and not explained:** the captain climbing to the masthead because the work is there; single
anchor and slipping; the slate kept in the dark; bells and guns in fog; tallow in the lead; the wind dial at the
Admiralty; the postboys.

**The voices.** Mr Penhallow talks of the tide as of a relation who has done time. Mr Ashby counts the ship's people
before he counts the enemy. Mr Lisle is always about to say one thing more. Mr Rennie finds things out and wishes that
he had not. Mr Sayle asks whether it is lawful. Mr Hext is fifteen, keeps the slate, and is the only one who enjoys all
of it. Brand says one thing in the whole mission, and it is the last line.

**Choices with no plainly right answer**

- Whether to use a weapon that sends ships on to rocks in the dark.
- Thirteen hundred enemies on a rock, against the fleet getting away.
- What Corrigan is to be written down as.
- One figure, or three and who gave them.
- The orders, or the fleet.
- Whom to send, knowing that he will be missed tomorrow, and may not come back to the ship.
- What to say when they want to put his name in the Gazette for it.

The council is offered twice: the night before, and over the dispatch. An officer who was overruled is judged by how
it turned out. False information, such as the Portuguese paper, costs him somebody's good opinion or a day, and he can
always see where it came from.

## 5. The scenes as storyboards

The same as the storyboard sheet, written out so that it can be edited here. The words are drafts by
`docs/references/narrator-style-guide.md`. Each picture has an id that will not change; its title and description can.
Card ids begin with `m3-`. The word "you" is the captain, as in the scenes at Jersey.

### Before Brest (11 to 15 December)

#### 1. The second cover (`second-cover`)

The Pelican's cabin, Gorey roads, Jersey, the 11th of December 1796, nine in the evening. About 5 minutes. Gives the orders, and three pieces of news that do not agree, each with where it came from.

- **Card `m3-cover`, The second cover.** The cabin table at Gorey, night, one candle at the left. Sir Edmund's packet broken open, one sheet read and laid aside, and a second small cover with its seal still whole. Rain on the stern windows.

  > Sir Edmund's packet has a second cover in it, marked by his clerk to be opened after the first, and what is inside it is an order. You are to complete your water at Gorey tonight and proceed off the Black Rocks before Brest, where you will find Sir Edward Pellew with his frigates, and put yourself under his command until you hear further.

- **Card `m3-count-wet`, The count comes off again.** In the cabin doorway with the rain running off his hat, the lamp full on him: out of breath, pleased with himself, and in a hurry to be asked. (Who: The Comte de Kerhallec.)

  > You have Ushant laid out upon the table, and the master sent for, when the Comte de Kerhallec comes off again from the castle, in the rain and in an open boat, and will not sit down until the steward has gone forward and the door is shut.
  >
  > "There are seventeen great ships in the road of Brest, Captain, with soldiers in them. My friends have it from a man at Landerneau, who sells the soldiers their tobacco, and who has not been let on board to sell it since the first of the month. They are for Ireland. He had that from a sergeant, who has been told that he will be given a farm."

- **Card `m3-abbe-knows`, Monsieur Le Moal has heard otherwise.** On the locker in the corner, the bag on his knees, candle in his spectacles. A careful man about to contradict a friend. (Who: The Abbé Le Moal.)

  > "I had it otherwise," says Monsieur Le Moal, who has come in behind him with his bag. "There is a priest at Rennes who studied at Coimbra when he was young. General Hoche's people came to ask him to put a paper into Portuguese, and told him that he would be shot if he spoke of it to anybody. He has spoken of it to eleven of us."

- **Card `m3-corlay-bread`, Mademoiselle Corlay on bread.** Leaning in to the candle with her hood wet, very direct: she is doing a sum aloud and expects to be followed. (Who: Mademoiselle Corlay.)

  > Mademoiselle Corlay wants to know who has asked the bakers. "My father has victualled ships for thirty years," she says. "They have put ten days' biscuit on board for each soldier. I should not go to Lisbon in December on ten days' biscuit. I do not say where I should go."

- **Card `m3-dauvergne-note`, A note from the castle** (only in the variant below). For a captain whose passengers never landed: the same table and candle, nobody there, and a half sheet in Captain d'Auvergne's neat hand under the lead.

The boat must catch the tide, and there is time to press one of them.

1. **Ask the count how far he trusts his tobacco-seller.** He laughs, and is honest: the man has been wrong twice, about dates and never about ships. Ireland gains weight, and the count is pleased to have been doubted by somebody who listened.
2. **Ask the abbé whether it does not strike him as odd that so many priests were told a secret.** He thinks about it for some time. "I had supposed that we were being careless," he says. The Portuguese paper is seen for what it may be, and he is ashamed.
3. **Ask Mademoiselle Corlay whether she will come.** "To do what, Captain? I know Saint-Brieuc." She sends Renouf instead, if he is not aboard already; he has been through the Raz with Nantes brandy, once on purpose.

*When it differs.* If the count's nephew was killed, the count does not come; Mademoiselle Corlay brings all three pieces, and is brief. If the gold was lost and nobody ever landed, there is only a half sheet from Captain d'Auvergne (m3-dauvergne-note): "Ireland, or Portugal, or Gibraltar. I had hoped to be of more use to you by now, as you know." The destination has then to be found out at sea, and every way of finding it is still open.

#### 2. The masthead (`the-masthead`)

The Indefatigable, off the Black Rocks, the 15th of December, eleven in the forenoon. About 5 minutes. Meets Pellew where he was in fact to be found. He gives the work, and whatever the captain has the sense to ask for.

- **Card `m3-shrouds`, The way up.** Looking straight up the weather main shrouds of the Indefatigable against a white winter sky, ice on the ratlines, and three small figures at the crosstrees, very far away.

  > Sir Edward Pellew's compliments, says the first lieutenant of the Indefatigable, and he is at the masthead, where he has been since it was light, and will be glad to see you there. You have not been above the maintop yourself since you had a ship of your own; and a good many of her officers have found something to do within sight of the main shrouds.

- **Card `m3-pellew`, Sir Edward Pellew.** At the crosstrees, waist up, the topgallant mast behind his shoulder and nothing under him but grey sea. Big, red with cold, entirely at his ease; he has just seen the joke. (Who: Sir Edward Pellew.)

  > There is ice on the ratlines, and above the top nobody speaks to you. Sir Edward makes room on the crosstrees. He is a very big man of nine-and-thirty in a seaman's jacket, and he watches you come up the last of it, and get your arm round the topgallant mast, before he says good morning.

- **Card `m3-wood`, A wood, over the point.** Through the glass, round and dark at the edges: a low brown headland with a ruined abbey on it, and behind it, where no trees could be, a thicket of bare masts in thin sunshine.

  > "There," he says, and gives you his own glass. Over the low part of Saint-Mathieu, where the abbey is, you see what you take at first for a wood. "Count me the ones that have their topgallant masts up. I make it seventeen of the line, and I have made it sixteen twice."

- **Card `m3-pellew-grave`, He considers you.** Close. The glass is down and he has stopped smiling. He is deciding how much rope to give. (Who: Sir Edward Pellew.)

  > "Whatever they do, Admiral Colpoys is to be told of it, and he is eight leagues to the west of Ushant, if he is where he says he is. Every time that they stir I must send him a ship. I had five on Sunday. When they come out I shall very likely be here by myself, and you."

He has time for two questions before he wants his glass again.

1. **If I lose you in the night, sir, may I use my own judgement?** He looks at you a good while. "You had better have some, then." It is leave, given before a witness, who is Mr Hext; and it will be remembered at the reckoning, whichever road is taken. Not asked for, it is nobody's fault but the captain's.
2. **May I have some of your rockets, sir?** He asks what for, and is told, and shouts down through the lubber's hole for his gunner. Two dozen rockets instead of eight, and a case of blue lights.
3. **Where do you think that they are going, sir?** "Ireland. The Admiralty thinks Portugal, and had it from a priest." If the abbé was pressed at Gorey, there is an answer to that, and Sir Edward enjoys it.
4. **I had rather be close in than carry letters, sir.** "So had we all," he says, not displeased. He will not send the Pelican to Colpoys on the first alarm; and he will expect more of her.

- **Card `m3-hext-blue`, The midshipman of the masthead.** Fifteen, wedged beyond Sir Edward's elbow, blue with cold and wrapped in somebody else's comforter, trying to look as though he were not listening. Seen if he asks for leave to use his own judgement: the witness.

*When it differs.* Sir Edward has read the Gazette. To a captain with an action in it: "You are the convoy man." To the prize-hunter: "There is no money here, I'm afraid. We have looked." To the captain who was a prisoner: he remembers retaking the sloop, and is polite about her.

**3. The guard at Bertheaume** (`look-in`), played, about 12 minutes, 15 December, two to half past four. See the fun budget.

### The night of the 16th (four in the afternoon to eleven at night)

#### 4. The plan of the night (`plan-of-the-night`)

The Pelican's cabin, off the Black Rocks, the night of the 15th. About 5 minutes. The council, used again. The tide, the moon and the plan. What is chosen is where the next beat begins.

- **Card `m3-knees`, Five stools.** The cabin, night, from the captain's own place: four men knee to knee round the chart under a swinging lamp, their shadows large on the bulkheads. (Who: Ashby, Penhallow, Lisle, Renouf.)

  > The French have come out through the Goulet this afternoon and anchored in front of it, and Sir Edward has sent away the Phoebe to say so. Mr Ashby has brought the stools in. With the lamp lit and the chart down there is room for five people in the cabin, if two of them do not wish to breathe in at once.

- **Card `m3-penhallow-tide`, The master and the tide.** Close, lamp from above. An honest man who has worked it twice and does not like the answer. (Who: Mr Penhallow.)

  > "High water at Brest tomorrow evening is about five o'clock, sir, and springs," says Mr Penhallow. "From half past four until near eleven the whole of the Iroise empties itself by the Raz, at six knots, and at seven in the middle of it. What goes into that passage after dark comes out at the other end, whether it likes or not, and does not come back until the tide does."

- **Card `m3-ashby-moon`, Mr Ashby and the moon.** Close, half turned to the dark stern window, thinking of his people and of how long an hour and a half is. (Who: Mr Ashby.)

  > "The sun is down at ten minutes past four," says Mr Ashby, "and the moon gets up at twenty minutes past six, behind them, with two days off the full. There is an hour and a half when a man will not see his own jib-boom. After that, sir, they'll see us as well as we see them."

- **Card `m3-lisle-idea`, Mr Lisle has an idea.** Close, leaning so far in that the lamp is behind his ear. Twenty-two, delighted, and trying to keep it out of his voice. (Who: Mr Lisle.)

  > "They are forty ships that have never sailed together, sir," says Mr Lisle, "and it will be dark, and all their orders will be lanterns. If we had a lantern too, I don't see how they are to know that it isn't one of theirs." He looks round to see how this has been taken. Mr Penhallow is looking at the chart.

- **Card `m3-raz-chart`, The Raz de Sein, on paper.** The chart alone from above: the point, the Old Woman, the Cat's Bridge, the Stevenet, and between them a gap that a thumb would cover. Taken from the game's own chart.

  > You may go out in the middle of them, or wait for them at the door, or keep to windward in the dark and do neither. Sir Edward has left it to you. He is going to stay by their admiral himself, and wishes you joy of the rest.

Where will the Pelican be at five o'clock?

1. **In the middle of them, with a stern lantern like anybody else. (Mr Lisle's plan)** She begins among the second division, in reach of a dozen ships and of the Atalante. The most to do, and the most to lose.
2. **In the mouth of the Raz, to count them through the door. (Mr Penhallow's)** Everything that goes by the Raz must pass within three cables of her. The count is nearly certain; but she is in the tide with them, and goes through it too.
3. **To windward, with no light at all. (Mr Ashby's)** She can come down on them when she likes, and leave when she likes. She will see less, and be seen last.

*When it differs.* Renouf, if he is aboard, has been through the Raz at night: "You keep the Old Woman close enough to hear her." With him the passage is a hard thing to do, and without him it is a dangerous one; the master says so before the captain chooses. If Mr Ashby went to the Mediterranean, Mr Lisle has his stool and Mr Sayle has Mr Lisle's, and Mr Sayle asks whether the thing is lawful. It is, says Mr Lisle, until we fire at them.

**5. One of them** (`among-them`), played, about 10 minutes, 16 December, four to six. See the fun budget.

**6. False lights** (`false-lights`), played, about 15 minutes, 16 December, six to seven. See the fun budget.

#### 7. The guns from the rock (`guns-from-the-rock`)

The Pelican's quarterdeck, at the mouth of the Raz, a quarter before seven. About 3 minutes. The heart of the mission. The Séduisant is on the Grand Stevenet, as she was.

- **Card `m3-ashore`, A seventy-four ashore.** Low moon, silver water running hard from left to right. A great ship heeled toward us on a black rock, every lantern lit, her lower ports under, her waist crowded with men in white cross-belts. No boat has left her.

  > The moon is clear of the land when a ship begins to fire guns on the starboard bow, one in every minute, and her bearing does not alter. You have her in the glass directly. She is a seventy-four, and she lies over toward you with her lower ports in the water and all her lanterns lit, and her waist is full of soldiers. No boat has left her.

- **Card `m3-penhallow-rock`, The master names it.** By moonlight at the hammock nettings, hat in the crook of his arm: grim, and quite certain. (Who: Mr Penhallow.)

  > "She is on the Stevenet, sir," says Mr Penhallow. "There is nothing else there for her to be on. I give her until the tide has done running, and I should not like to give her that." The rest of them are going by her on both sides, and have troubles of their own.

- **Card `m3-lisle-asks`, Mr Lisle asks.** Close by moonlight, no colour in his face. The delight of two hours ago has gone out of it. (Who: Mr Lisle.)

  > Mr Lisle comes across the deck, and asks you, so that nobody else shall hear, whether she was one of those that altered course for your last rocket. There were four or five of them, and it was dark. You do not know, and neither does anybody else in the sloop.

There are thirteen hundred people in her, and every one of them is on his way to make war on you.

1. **Anchor above her, and veer the cutter down to her on a line.** The next beat, played by hand. It loses the fleet for two hours. It brings back some thirty living men, one of whom is Corrigan, and the chart.
2. **Burn blue lights over the rock, so that the rest may see it.** Two more ships of the line see it in time, and go on to Ireland safe. Some of the people think it the finest thing they ever saw done, and some of them have brothers there. The Atalante sees the Pelican very plainly, and she has then to stand on through the Raz with the rest.
3. **Stand on. The rest of them are getting away.** Through the Raz at seven knots with the fleet. The best count that anybody had that night, and their course at dawn. Nobody aboard reproaches the captain, and nobody mentions it.

- **Card `m3-blue-light`, The rock lit up.** A blue light burning on the Pelican's quarter throws the whole rock and the wreck into hard blue-white; beyond it two more ships of the line are seen turning away, tall as churches. Seen if he burns blue lights over the rock.

- **Card `m3-left-astern`, Left astern.** From the taffrail: her lights, small now and close together on the water, and the wake drawn straight toward them. Seen if he stands on.

*When it differs.* She strikes whatever the player did, and the game keeps no answer to Mr Lisle's question, in the log or anywhere else. If the player made no false signal at all, he does not ask it; it is Mr Ashby who comes, and he only says how many she would have in her.

**8. Down on a line** (`down-the-tide`), played, about 12 minutes, 16 December, seven to nine (if he goes to her). See the fun budget.

- **Card `m3-two-boats`, Two boats.** Moon and lantern light, both boats end on in broken water under the wreck: our cutter near, a French boat beyond her, their coxswains looking at one another across ten yards of sea. Held for a moment at the first trip.

**9. Through the Raz** (`through-the-raz`), played, about 8 minutes, 16 December, seven to nine (if he stands on). See the fun budget.

#### 10. The gunroom deck (`gunroom-floor`)

The Pelican's gunroom, about midnight (if anybody was saved). About 5 minutes. What mercy brought aboard: a chart, a boy, and a man who must be written down as something.

- **Card `m3-blankets`, The gunroom deck.** The gunroom by two lanterns, from the ladder: soldiers in rows under grey blankets, wet white cross-belts hung to dry along the beams, and the surgeon stepping between them with his sleeves turned up. (Who: Mr Rennie.)

  > There are thirty-one Frenchmen on the gunroom deck, under every blanket that Mr Grigg could be got to sign for, and Mr Rennie goes about among them with his sleeves turned up, and says that he will lose two. Their belts are hung along the beams to dry.

- **Card `m3-drummer`, The drummer.** About twelve, in a seaman's jacket that comes to his knees, asleep sitting up against a gun-carriage with the purser's hat in his lap. (Who: A drummer of the 94th.)

  > The youngest of them is a drummer, who has been asked his age and says fourteen, and is perhaps twelve. He asked Mr Lisle whether this was Ireland; and when he was told that it was not, he went to sleep.

- **Card `m3-wet-chart`, A chart with no name on it.** On the gunroom table under the lantern, a big sheet still running with water: a long deep bay opening to the south-west, an island along one side, and three small anchors drawn in red, each with a wind written against it. The corner with the title is gone.

  > An officer of the ship had a chart buttoned inside his coat when he was got into the boat, and he has died since. Mr Penhallow has it flat upon the table with a lantern over it. It is a deep bay, open to the south-west, with an island lying along the north side of it and three anchorages marked in red, each for a different wind; and the corner where the name should be has gone to pulp.
  >
  > "I ought to know that," says Mr Penhallow. "I have been into it for a cargo of pilchards."

- **Card `m3-rennie-asks`, Mr Rennie on the ladder.** Close, the lantern below him, wiping his spectacles. He has found something out, and would as soon it had been somebody else. (Who: Mr Rennie.)

  > Mr Rennie asks for a word with you upon the ladder. "The lieutenant of infantry in the corner, sir, with the broken wrist, who has not opened his mouth. I set it for him. He opened it then, and it wasn't French that he said. I had two winters in Edinburgh with a man from Cork."

- **Card `m3-corrigan`, The man who says nothing.** Sitting against the bulkhead with a blanket about him and one arm bound across his chest, the lantern low at his side: exhausted, wary, and very careful of his face. (Who: Lieutenant Corrigan.)

  > He gives his name as Michel Corrigan, lieutenant in the 94th. He looks at you, and then for a moment at the table with the chart on it, and then he looks at nothing. If he is a Frenchman he is a prisoner, and will be exchanged by the summer. If he was born in Cork he is the King's subject, taken in arms with the King's enemies, and they will hang him for it.

Mr Kitto has the list of prisoners, and wants to know what he is to write.

1. **Michel Corrigan, lieutenant, 94th demi-brigade, French.** He goes to a prison hulk with the rest, and says one thing before he does: thank you, in English. If it is ever found out, Sir Edmund has the list, in the captain's own clerk's hand.
2. **What he is: an Irishman, taken in arms.** The law, and the captain's duty by it. Corrigan nods, as at something he had expected. The people know by breakfast; there are nineteen Irishmen in the ship's company, and none of them says a word to anybody.
3. **Ask him what he would have written.** "I would have you leave it out, sir, that I ever said a thing at all." It costs nothing tonight. He and the captain have now each something on the other.
4. **Nothing. Put him into the Furet's boat in the morning with the drummer.** Only if the Furet was there. A man who has seen the inside of a British sloop goes to Ireland after all, or tries to.

*When it differs.* Nobody asks him where the fleet is bound; he would not say. But he looked at the chart, and the player may put that together with the sergeant's farm and the ten days' biscuit. Mr Penhallow gets there by himself before morning, with the pilchards: it is Bantry. If the Furet was taken by the Phaeton early in the month, the other boat at the rock belongs to a fishing lugger of the Île de Sein, whose people did go out to her.

#### 11. Three slates (`three-slates`)

By the binnacle, about midnight (if he stood on). About 3 minutes. What standing on brought instead: the count, which has to be made into one figure.

- **Card `m3-slate`, Three slates.** The binnacle by night, three men's faces lit from under it and three slates held against their coats, each with a different figure in chalk. (Who: Ashby, Lisle, Penhallow.)

  > All three of them have been counting, each on a slate of his own, and none has been allowed to see another's. Mr Ashby has twenty-three. Mr Penhallow has nineteen, and will take his oath to every one. Mr Lisle has thirty-four, and allows, when he is asked, that he may have had the same two-decker three times, because she kept going about.

Sir Edward will want a figure, and so will everybody that he sends it to.

1. **Nineteen that we are sure of.** Short of the truth, and nobody can fault it. Whoever reads it thinks the danger smaller than it is.
2. **Three and twenty, or thereabouts.** Near it.
3. **All three figures, and who gave them.** Nearest of all. An admiral who likes one answer will not care for it; Sir Edward would have done the same.

*When it differs.* A captain who counted them through the door has a truer slate than any of these, and the scene is two lines long.

### The morning (17 December)

**12. The sheepdog** (`the-sheepdog`), played, about 15 minutes, 17 December, first light, ten minutes before eight. See the fun budget.

#### 13. The dispatch (`the-dispatch`)

The Pelican's cabin, the 17th of December, ten in the forenoon. About 7 minutes. The choice the user settled as the heart of it: the orders against the fleet. What he writes, whom he sends, and which road he takes himself.

- **Card `m3-paper`, Paper and ink.** The cabin by grey morning light: a clean sheet, the inkwell wedged with a biscuit, and the clerk standing by with his collar on crooked, having slept in it. (Who: Mr Kitto.)

  > Mr Kitto has wedged the inkwell with a biscuit, and begs to say that the boat will not lie alongside for ever. You have three things to put down: how many they were, which way they were steering, and where in your opinion they are bound. The first two you saw. The third will be read before either of them, by people who must send ships upon the strength of it.

- **Card `m3-three-roads`, Three roads.** The chart from above with the dividers lying on it and three pencil lines from one point off the Saints: north to Falmouth, west to a small cross, and west-north-west to nothing at all.

  > Mr Penhallow has ruled three lines on the chart. Falmouth is forty leagues to the north, with the wind on the beam. Admiral Colpoys should be here, where he has put a cross, unless he has been blown off it. The third line goes away to the west-north-west after the French, and he has not put anything at the end of it.

- **Card `m3-ashby-road`, Mr Ashby would go north.** Close, cold window light, unshaven. He is saying what he thinks, and has not said it is easy. (Who: Mr Ashby.)

  > "The orders are to tell the admiral, sir," says Mr Ashby. "But I'd go to Falmouth. If Admiral Colpoys is told, there are thirteen ships that know of it. If London is told, there is the whole of the Channel Fleet." He thinks. "You'd have to answer for not telling him."

- **Card `m3-lisle-road`, Mr Lisle would go after them.** Close, by the stern windows with the sea moving behind him, older than he was yesterday. (Who: Mr Lisle.)

  > "Nobody is following them," says Mr Lisle. "Sir Edward will be sending to say that they are out, and so shall we, and there will be six ships looking for somebody to say it to. And nobody will know where they are."

Where are they bound?  Then: who goes, and by which road?

1. **To Falmouth, and by the road to London.** The sure way, and par. The Admiralty may be told two days before it was. The captain may take it himself, and stand in front of Lord Spencer.
2. **To Admiral Colpoys, as ordered.** Obedience, in fog. He is not on his cross.
3. **After them.** Against the letter of the orders, unless Sir Edward gave leave at the masthead. The most danger, the most to do, and the only road on which anybody is there when they arrive.
4. **Send one of them in the prize, or in a fishing boat, and take another road yourself.** The news goes twice. The officer sent is gone for the rest of the mission, and what he was good at is gone with him: without Mr Lisle nobody aboard is French. Mr Hext would go, if he were asked; he is fifteen.

- **Card `m3-going`, The one who is sent.** At the entering place, a boat cloak on and a flat oilskin packet buttoned inside it; behind him a small French sail lying to, a cable off, in a grey sea. Seen if an officer is sent.

*When it differs.* Under the question the page lays out what he has been told, each thing with its source and no opinion: the sergeant's farm, the Portuguese paper, the ten days' biscuit, the chart, the course at dawn. If he writes Portugal, nobody corrects him.

### One of three roads (17 to 22 December)

**14. Forty leagues in the fog** (`home-by-the-lead`), played, about 8 minutes, 17 and 18 December. Road: Falmouth and London. See the fun budget.

#### 15. The road to London (`falmouth`)

Falmouth, the 18th; and the Admiralty, the night of the 19th of December. About 9 minutes. Road: Falmouth and London. Road one. The news outruns history by two days, and is believed or not by how the captain answers.

- **Card `m3-chaise`, Thirty-eight hours.** From inside a post-chaise at night: two lamps, the wet backs of the horses, a milestone going by white, and the captain's own reflection faint in the glass.

  > The Lizard is not to be seen for fog, and the Pelican feels her way in to Falmouth by the lead. You land at eight o'clock with your packet inside your coat. It is two hundred and seventy miles to London, with one-and-twenty changes of horses; and by Launceston the postboys have heard, from nobody that you can discover, that the French are out.

- **Card `m3-hall`, The Admiralty, at night.** The entrance hall with one lamp and a porter's hooded chair, and a man coming down the stairs in a grey dressing gown with a candle, already reading the outside of the packet. (Who: Mr Nepean.)

  > The porter at the Admiralty has been told by a great many officers that their business would not wait until the morning. He takes your packet up, however; and in less time than you had thought possible a man in a dressing gown is coming down the stairs with a candle, reading the outside of it as he comes. He is Mr Nepean, the Secretary, and he does not ask you to sit down.

- **Card `m3-spencer`, Lord Spencer.** The Board Room, a low fire at the left, the great wind dial on the wall over his head with its hand at east. He is in evening dress with his neckcloth undone, and is listening to every word. (Who: Earl Spencer.)

  > Lord Spencer has dined out, and comes in with his neckcloth undone. He has read your letter through before he looks at you. "You put it at Ireland, Captain Darrow," he says. "I have a paper upstairs that puts it at Portugal, and it cost the country fifty guineas. Tell me why I am to prefer yours."

- **Card `m3-dial`, The wind at the Admiralty.** The dial alone above the bookcases, painted with a map of the narrow seas, its gilt hand pointing steadily at east. Firelight.

  > Over his head is a dial with a gilt hand, which goes to a vane on the roof. The hand is at east, which is the wind that keeps Lord Bridport at Spithead and would take a Frenchman to Ireland, and all three of you have looked at it since you came in.

He gives you as long as it takes the fire to want a coal.

1. **Tell him what each thing rests on, and what it does not.** The tobacco-seller, the biscuit, the chart, the eye that went to it. He asks two questions, good ones. Orders go to Lord Bridport that night.
2. **Tell him that you are sure of it.** He is a civil man. "I am glad that somebody is," he says. He sends the orders; and he sends the paper from upstairs to Lord Bridport with them.
3. **Tell him that Admiral Colpoys has not been told.** It will come out, and it comes better now. Mr Nepean writes it down. It takes something from the evening, and saves a good deal in January.

*When it differs.* If he sent an officer, the scene is that officer's own account of it, told in the cabin a week later, and what he was given for it. What follows is history's: Lord Bridport's ships run foul of one another at Spithead, two days sooner than they did.

**16. Whose guns?** (`whose-guns`), played, about 12 minutes, 18 December, in the fog. Road: The admiral. See the fun budget.

#### 17. The admiral's figure (`colpoys`)

The flagship of Vice-Admiral Colpoys, west of Ushant, the 18th of December. About 4 minutes. Road: The admiral. Road two. A careful man is told something that he had rather not be.

- **Card `m3-fog-side`, A side in the fog.** Fog, no sky and no sea. Three tiers of ports and a wet yellow side go up out of the picture, near enough to read the maker's mark on a gun.

  > The side goes up out of sight above you. Somebody has let down a ladder, and a voice which you cannot see asks you to be so good as to mind the paint.

- **Card `m3-colpoys`, Admiral Colpoys.** His great cabin, grey light, fog pressed on the stern windows. A careful, tired man looking at a figure he has been given and wishing that it were smaller. (Who: Vice-Admiral Colpoys.)

  > Admiral Colpoys has your figure before him on the table, and has turned the paper round once, as though it might read less from the other side. "I have thirteen of the line, Captain Darrow," he says. "You give them seventeen, and say that there are more behind. My orders are to watch them. I do not find it anywhere in my orders that I am to look for them."

His flag captain is looking at the deck.

1. **Say what you would do in his place.** He hears it, which many would not have. It is not forgiven until the wind has proved it, and then it is.
2. **Say what you saw, and leave it with him.** Correct. He is grateful, and does nothing, and says so in his letter.
3. **Ask his leave to go on to Cork by yourself.** He signs it before he has quite thought about it. The captain has an order in his pocket now that covers the third road.

*When it differs.* He is told a day sooner than he was. He looks for them to the north-west, and the gale of the 20th finds him there as it did in fact.

#### 18. The Voltigeur (`the-voltigeur`)

In the midst of the French fleet, fifty leagues west of Ushant, the 19th of December, eight in the morning. About 5 minutes. Road: After the fleet. Road three. The fog lifts, there is no wind, and she is among them.

- **Card `m3-calm`, The fleet in the calm.** Dawn, a sea like oil, and twenty great ships lying every way with their sails hanging, all round the horizon and one of them very near. From the Pelican's quarterdeck; French colours hang straight down over our heads.

  > When the fog goes it goes all at once, and there is no wind behind it. You count four-and-twenty sail, lying every way upon a sea like oil. The nearest is a frigate, at half a mile, and she is lowering a boat.

- **Card `m3-lisle-french`, Mr Lisle is French.** At the rail in a plain blue coat and a round hat with a cockade that was made an hour ago, bored and a little rude: a very good likeness of somebody. (Who: Mr Lisle.)

  > Mr Lisle has a round hat, and a cockade that the sailmaker finished ten minutes ago, and has been asked to look like an officer who has been up all night in a corvette and does not care who knows it. He leans on the rail and yawns. Mr Ashby is keeping seventy men below, and has told them what will happen to the first who sneezes.

- **Card `m3-enseigne`, He takes us for the Voltigeur.** Standing in the stern of his boat close under our side, looking up, one foot on the gunwale: twenty, seasick, exasperated, with a packet inside his coat. (Who: A French enseigne.)

  > "Voltigeur!" calls the officer in the boat, who is very young, and has been sick. "Where in the name of God have you been?" You are a brig of sixteen guns, painted black and yellow, and they have been missing one like you since Friday. He has a packet of orders for her captain, and he wants a signature.

He is alongside.

1. **Sign for it.** Mr Lisle signs, with a flourish, a name that he regrets afterwards. Inside is the rendezvous: five days off Mizen Head, and then the Shannon. Now there is no more guessing; and somewhere there is a receipt.
2. **Have him up, and keep him.** The packet, and an enseigne in the gunroom, who weeps with rage and then is hungry. In a quarter of an hour the frigate will want to know what has become of her boat.
3. **Say that you have fever aboard.** He goes off faster than he came, and takes the packet with him. He has told the frigate, however; and nobody comes near her all day. She may stay as long as she likes, and count.

*When it differs.* Without Mr Lisle nobody aboard can do this: she must be got off with the sweeps before they have looked at her twice. The two corvettes were truly missing that morning, and one of them was the Voltigeur.

**19. Out by the sweeps** (`out-by-sweeps`), played, about 8 minutes, 19 December, before noon. Road: After the fleet. See the fun budget.

**20. The wrong frigate** (`the-wrong-frigate`), played, about 14 minutes, 20 and 21 December, off the south-west of Ireland, haze. Road: After the fleet. See the fun budget.

- **Card `m3-fraternite`, The Fraternité.** Late light off the coast of Ireland, snow on far mountains. A handsome French frigate under topsails, near, with gentlemen in a great many plumes on her quarterdeck; and past her, end on in the haze, something larger. The first sight of her.

#### 21. A horse goes to windward (`crookhaven`)

Crookhaven, and Cove of Cork, the 21st and 22nd of December. About 5 minutes. Road: After the fleet. Road three's end. Ireland is told from the sea.

- **Card `m3-crookhaven`, Crookhaven.** A stone slip in a small harbour at night, wet snow, one lantern, a horse being held, and six men in frieze coats who have come out to see which navy it is.

  > Cork is twenty leagues dead to windward, and a horse goes to windward better than a brig. You are put on shore at Crookhaven at ten at night, upon a slip with snow on it. Half a dozen men have come down with a lantern to find out which navy it is, and do not say which they had hoped for.

- **Card `m3-kingsmill`, Admiral Kingsmill at supper.** A dining room at Cove by candlelight. A stout old man has stood up from his table with the napkin still in his neck, and he is not looking at the captain but past him, at the window and the wind. (Who: Vice-Admiral Kingsmill.)

  > Admiral Kingsmill has got up from his supper with the napkin still in his neck. He looks at the window, where the wind is, all the time that you are telling him. "Five-and-thirty sail," he says. "I have six frigates. There are three thousand men and two guns between here and Bantry, Captain Darrow, and General Dalrymple has asked me not to mention it." Then he shouts for his flag lieutenant, and for a chair, and for some of the goose.

There is one more thing to tell him.

1. **That there is a frigate of theirs with an admiral in her, gone away to the westward with one of ours behind her.** He whistles. "Whose?" he says. You do not know. Nor, as it proves, does anybody.
2. **That you were ordered to Admiral Colpoys, and are not with him.** "Then you are lost," says Admiral Kingsmill, "and I have found you," and he writes it down so.

*When it differs.* Mr White's express from Bantry comes in while the goose is being carved, an hour behind him or an hour before, by how long the captain lingered with the Fraternité.

### The reckoning (January 1797)

#### 22. Two newspapers (`what-was-made-of-it`)

The Cambridge, in the Hamoaze, the last week of January 1797. About 7 minutes. Nobody won; the wind did it. What each man is allowed to say that he did.

- **Card `m3-gazettes`, Two newspapers.** Sir Edmund's great cabin in the Cambridge by January light, his face in shadow as he likes it, and two numbers of the Gazette squared up on the table before him with a round shot on them. (Who: Sir Edmund Carrow.)

  > Sir Edmund has two numbers of the Gazette on the table with a round shot upon them. The first says that the French have been in Bantry Bay for a week, and have gone away again without landing a man. The second is Sir Edward Pellew's, who met one of them coming home, and drove her on shore in Audierne Bay in the worst gale of the winter, and lost a frigate in doing it.
  >
  > "Five-and-forty sail," says Sir Edmund, "and two of our fleets at sea or trying to get there, and I do not believe that a ship of the line of ours ever saw them. It was the wind. I should be obliged to you if you would not repeat that."

- **Card `m3-carrow-dry`, He is amused.** Close, three-quarters: the drily pleased look of the first visit, half a degree warmer. (Who: Sir Edmund Carrow.)

  > "Now, Sir Edward writes that there were signals made among them on the first night which were not his. He speaks of rockets. He says that three of the line were seen to go about for no reason that he could discover, and that he laughed until his glass shook. He would like to know whose they were, so that the officer may be named."

- **Card `m3-carrow-shut`, He is not.** Close, his eyes on the page and his mouth quite straight. The window behind him is brighter than he is. (Who: Sir Edmund Carrow.)

  > He turns the paper over. "He says also that one of them went upon a rock."

Mr Hext's slate has every signal on it, and nobody has asked to see that.

1. **The rockets were mine, sir. All of them.** Named in the Gazette, with a line that will be quoted. Somebody at Plymouth, a week later, asks him at dinner how many were drowned.
2. **Mr Lisle thought of it, sir, and Mr Hext kept the slate.** They are named and he is not. Mr Lisle has his mother send for six copies; and he asks the captain, when they are alone, whether he had wanted his own name out of it.
3. **I had rather not be named for it, sir.** Sir Edmund looks at him for some time. "No," he says. "I dare say not." It is the warmest that he has been.

*When it differs.* If he made no false signal, Sir Edward was alone among them with his rockets, and writes so; Sir Edmund asks instead what the captain did when the seventy-four struck. Then whatever road was taken: Colpoys's complaint, or his thanks; Lord Spencer's remembrance; the ledger's debts. If the Fraternité was led away, Sir Edmund knows only what the French newspapers say: she was chased off the coast by a British frigate, and nobody in the service can find out which. The captain may tell him, or let it stand. History let it stand.

#### 23. The hulks (`hamoaze`)

The Hamoaze, the same evening. About 2 minutes. The last picture. What is carried out of the mission.

- **Card `m3-home`, The Pelican in the Hamoaze.** Dusk, light snow on her yards, one lamp in the cabin windows, and beyond her a line of prison hulks. From the game's own model of her.

  > You are pulled back to the Pelican at dusk, under the sterns of the prison hulks. There is a drum being beaten in one of them for the evening muster, rather well. Brand, who is steering, listens to it as far as the next buoy, and says that he hopes they feed him.

*When it differs.* If the drummer was sent home in the Furet, or never saved, the drum is a marine's, and Brand says nothing. If Corrigan is in the hulk, he is at the rail.

### New faces

Faces already made, or listed for making, are not here except where they still have none. Each line is meant to be far
from all the others. The real people have portraits, which may be looked at for likeness and are not to be copied.

- **Sir Edward Pellew.** 39, a real man. A Cornishman, six feet and more and broad with it; a big square good-humoured face, red with weather, high forehead, thick dark hair cut short and going back at the temples. Moves like a topman. Bearing: easy, loud, and suddenly not. The Indefatigable's captain, who went to sea at thirteen and was called the best seaman of his rank. A seaman's jacket over a post captain's waistcoat. Portraits may be looked at, and none copied.
- **Lieutenant Michel Corrigan.** 26, a grocer's son from the North Mall at Cork, sent to an uncle at Nantes to be made a priest and found by the Revolution instead. Slight, narrow-shouldered, reddish-fair hair cropped like a soldier's, pale lashes, a long upper lip, freckles gone grey with cold; one wrist bound up. Bearing: a clever boy's, held very still. Blue infantry coat with white lapels, stained by the sea.
- **Mr Henry Lisle.** 22, still to be made for T227. Middling height, thin, quick; light brown hair that will not stay tied, a wide mouth, his mother's Jersey nose, ears that stand out. He is the one whose face changes most in this mission: delight, then the rock, then something quieter.
- **Mr Alexander Rennie.** 41, surgeon, still to be made for T227. Small and spare, bald in front with sandy hair behind, thick spectacles, dry lines each side of the mouth. The abbé wears steel spectacles pushed up; Mr Rennie's are horn, and always on his nose.
- **Mr William Sayle.** 30, first or second lieutenant when Mr Ashby has gone. Tall and stooping in low decks, a smooth careful oval face, fair, already a little stout from five years in a guardship; the best linen aboard. Civil to everybody, and slow to laugh.
- **Mr Jago Hext.** 15, midshipman, new. A Fowey boat-builder's son. All wrists; black hair, a chapped nose, front teeth with a gap; somebody else's comforter. Draws well, and is put to keep the signal slate for it.
- **Mr Kitto.** The clerk, already in the game's words and never yet drawn. 34, narrow, stained, a high collar and a permanent slight cold; writes the most beautiful hand in the squadron.
- **A drummer of the 94th.** 12, says 14. Dark cropped head, big eyes, a cut lip. From Dinan. No name until somebody asks for it.
- **The Furet's master.** 50, a privateersman of Roscoff. Heavy, black-browed, clean-shaven blue jaw, a knitted cap. Seen twice, by lantern and once by day through a glass. Renouf is broad and slow with a gold ring; this man is square and quick, with none.
- **The captain of the Atalante.** 33, a lieutenant de vaisseau who was a merchant mate until 1792. Lean, sallow, long black moustaches, a bandage or a scarf at the throat. Never speaks unless she is taken. Seen through the glass, on his own quarterdeck, looking at us. His name is still to be found; an invented one, since the real man's was not.
- **The French enseigne.** 20. Round-faced, curly brown hair, green about the mouth; a uniform new in November. Exasperated by everything since Brest.
- **Earl Spencer.** 38, a real man. First Lord. Tall, reddish hair, a long mild face with a receding chin; a collector of books who reads fast. Evening dress.
- **Mr Evan Nepean.** 44, a real man. Secretary of the Admiralty. Short, neat, dark, tired; looks at papers first and people second. A grey dressing gown over his shirt.
- **Vice-Admiral John Colpoys.** About 54, a real man. Heavy shoulders, a grey, lined, conscientious face. Uniform to the last button in a fog.
- **Vice-Admiral Robert Kingsmill.** 66, a real man. Stout, high-coloured, white hair, an Irishman's ease; the only person in the mission who is seen eating.

**About the money.** The sheet has 48 pictures. Every one can be a stub until the mission has been played, and a
stub costs nothing. If it were cut to one road first, about forty would be wanted. The $20 set aside for pictures will
not cover both these and the rest of Jersey, so this will come to the user as a question when the stubs have been
played and not before.

**French colours.** The Jersey pictures have no tricolour anywhere. This mission needs one, on ships seen at sea
(question 11).

## 6. The storyboard sheet

`docs/design/mission-3/storyboard.html`. One file with nothing outside it. It was looked at in Chromium at desktop
and telephone widths, and no card's words overflow. It is made from one list of scenes, which also made section 5, so
the two agree tonight; after this they are edited by hand, or the list is brought into the repo if the sheet is kept.

## 7. History

### Documented

- **The night.** The fleet weighed on the afternoon of 16 December. Admiral Morard de Galles meant to go by the Raz,
  changed his mind in the dusk, and signalled for the Iroise. Few saw it, so most went through the Raz and some did
  not. He sent the *Atalante* into the middle of the fleet to fire guns and enforce the signal. (James, vol. 2, p. 6.)
- **The false signals.** Pellew was "often within half-gun-shot"; "and as that officer made signals to his fleet, he
  falsified them by additional guns, lights, and rockets" (Osler). James says that his guns and rockets added to the
  confusion "in no small degree".
- **The *Séduisant*,** 74, struck the Grand Stevenet at the mouth of the Raz and was lost with her captain. Her
  distress guns were mixed with the signals. A lugger told the French fleet on the 19th that she had saved
  thirty-three soldiers of the 94th demi-brigade (Tone). The numbers lost do not agree: Wikipedia gives sixty saved
  of about 1,210, James some 680 lost of 1,300. People of the Île de Sein took survivors in.
- **The charts.** Every French captain had "a large chart of the intended scene of operations", with the anchorages in
  Bantry Bay marked, one for an easterly wind and two for a westerly (James, p. 4). So a chart from the wreck is fair.
- **The Portuguese paper.** General Hoche had a proclamation put into Portuguese and let it be known, to mislead. The
  English had offered fifty louis for a copy of the real one. (Tone.)
- **Pellew at the masthead,** six or seven hours a day in great cold; and the seventy-four and five frigates in
  Bertheaume that chased him (Osler; James, p. 7).
- **The weather:** east wind on the 16th, fog on the 18th, "a stark calm" on the morning of the 19th, fog again on the
  20th. The *Fraternité* had both commanders-in-chief in her. On the 21st she took a British frigate for the *Romaine*
  and was nearly under her guns before she knew it, and was chased far from Ireland. (Tone; James, pp. 8 to 10.)
  **No source read gives the British frigate's name.** The third road is built on that gap.
- **What the French were missing on the 19th,** by Tone's list, included the corvettes *Mutine* and *Voltigeur*.
- **The news.** Pellew reached Falmouth late on the 20th. Colpoys was told on the 19th by the *Phoebe*. The first
  Gazette was of 3 January 1797.
- **A sloop in Bantry Bay.** The brig-sloop *Kangaroo*, 18, Commander Boyle, was blown in and saw them, about the 21st.
- **Falmouth to London:** 271 miles, twenty-one changes of horses, about thirty-eight hours, by Lapenotière in 1805.

### Reckoned for this sketch, and to be checked

- **The moon** was full on 14 December. On the 16th at the Raz: sunset ten minutes past four, moonrise twenty past six.
- **The tide** at Brest on the 16th: high water about five in the evening, a spring tide. By the Iroise note's rule
  the stream in the Raz then ran south from about half past four until near eleven. The tide constants used were from
  memory, so this may be out by half an hour or more. The whole night hangs on it: check it before building.

### Invented

- The *Pelican*'s part in all of it. Everything said by anybody, except the few words quoted in this section.
- Corrigan, the drummer, Mr Hext, the *Atalante*'s captain and his hunt, the enseigne and his packet.
- The *Furet* as the lugger at the rock. There was a lugger, and nobody gives her name.
- The tobacco-seller, the priest at Rennes, and the ten days' biscuit.
- That anybody led the *Fraternité* away on purpose.
- That the Admiralty had bought the Portuguese paper, and had the wind at east on the night of the 19th.
- Two of the line turning away from a blue light over the rock.
- Pellew's report that somebody else was making signals too.

### Corrections and additions for the research note

`the-brest-fleet-1796.md` should be mended in these places.

1. **It says that Pellew's lights after half past eight were not meant to tell a friend anything. Osler says that they
   were:** "constantly making signals for Sir J. Colpoys, by firing a gun every quarter of an hour, throwing up rockets,
   and burning blue lights".
2. **"Not confirmed", of the rumour of Portugal:** it is confirmed, and was put about on purpose (Tone).
3. **Nobody warned Ireland from the sea:** Commander Boyle did at least see them. What became of his news was not found.
4. **Ranks.** Colpoys was knighted only in 1798, so nobody should call him Sir John in 1796, though Osler does. James
   calls Kingsmill a rear-admiral; his biographies make him a vice-admiral from July 1794.

### Sources

- Edward Osler, *The Life of Admiral Viscount Exmouth* (1835): https://www.gutenberg.org/ebooks/17929
- William James, *The Naval History of Great Britain*, vol. 2: https://archive.org/details/navalhistoryofgr02jameuoft
- *The Life of Theobald Wolfe Tone*, vol. 2: https://archive.org/details/lifeoftheobaldwo02toneuoft
- London Gazette 13967, page 2, and 13968, page 10: https://www.thegazette.co.uk/London/issue/13967/page/2 and
  https://www.thegazette.co.uk/London/issue/13968/page/10
- The *Kangaroo* and Boyle: https://en.wikipedia.org/wiki/Courtenay_Boyle,
  https://en.wikipedia.org/wiki/HMS_Kangaroo_(1795) and
  https://en.wikisource.org/wiki/Royal_Naval_Biography/Boyle,_Courtenay
- The *Séduisant*: https://en.wikipedia.org/wiki/French_ship_S%C3%A9duisant_(1783) and
  https://unidivers.fr/ile-de-sein-pierrier-seduisant-sauvegarde/
- The expedition: https://en.wikipedia.org/wiki/French_expedition_to_Ireland_(1796)
- Colpoys and Kingsmill: https://en.wikipedia.org/wiki/John_Colpoys and
  https://en.wikipedia.org/wiki/Sir_Robert_Kingsmill,_1st_Baronet
- The Trafalgar Way: https://www.thetrafalgarway.org

## 8. Questions for the user

Each is written to be asked by itself. The first answer is the one recommended.

1. **What shape should mission 3 have?** It is December 1796, and the French fleet comes out of Brest at night to
   invade Ireland.
   - *The night, the next morning, and one road of three (recommended).* About two hours. You choose to carry the news
     to London, to your admiral, or to follow the French. A second game goes another way.
   - *One night only.* About an hour and a quarter, and the rest is told in letters.
   - *The whole chase to Ireland.* About three hours, and twice the coast to build.

2. **On that night you can make false signals with rockets and lanterns, and French ships of the line turn to follow
   them. Shall we build that first, by itself, in plain shapes, to find out whether it is fun?**
   - *Yes, before anything else (recommended).* If it is not fun, the mission is planned again.
   - *No, build the coast and the fleet first, in the order of the story.*
   - *Leave it out. I would rather only shadow them.*

3. **A French ship with 1,300 people in her strikes a rock that night, as really happened. May it be possible that your
   false signals put her there?**
   - *Yes, and nobody ever knows (recommended).* An officer asks you, and there is no answer in the game.
   - *Yes, and the game knows.* She strikes only if you turned her.
   - *No.* It is made plain that it was their own pilot's fault.

4. **If you go to the wreck, how should saving them be played?**
   - *By hand (recommended).* You anchor above her in the tide and let the cutter down on a line, trip after trip.
   - *By orders from the quarterdeck.* You send the boats and are told how they do.
   - *As a scene, with a choice in it.*

5. **At dawn one French corvette of your own size finds you. Orders of the time say that news matters more than a
   fight. What should the game let you do?**
   - *Anything: outsail her, trick her, or fight her at even odds (recommended).* Win, and you have a prize to send the
     news in.
   - *Outsail or trick her only.* Fighting is always a mistake here.
   - *Make the fight certain.* The mission should have a battle in it.

6. **Which road should be built first, after the night?**
   - *Following the French (recommended).* You are becalmed in the middle of their fleet, passing for one of them.
   - *Finding your own admiral in fog,* by ear, with French ships in the same fog.
   - *Falmouth and the ride to London,* where the First Lord asks how you know.

7. **On the road after the French you can lead their admiral's frigate away in the haze, until a British frigate finds
   her. That chase really happened, and nobody knows the British ship's name. May the player be the hidden cause of a
   real event?**
   - *Yes, and history never finds out (recommended).*
   - *Yes, and he is thanked for it in public.*
   - *No.* Real events should happen without him.

8. **One of the men you save is an Irishman in French uniform. Written down as French, he is a prisoner. Written down
   as Irish, he hangs. Do you want this in the game?**
   - *Yes, and it comes back in a later mission (recommended).*
   - *Yes, but it ends here.*
   - *No.* It is too dark for this story.

9. **Your orders are to tell the admiral, not to follow the French. If you follow them anyway, how should it be judged?**
   - *By whether you asked first (recommended).* If you asked Captain Pellew for leave to use your judgement, you are
     covered. If not, it depends on how it turned out.
   - *By how it turned out, and nothing else.*
   - *It always costs you something,* however well it went.

10. **The rush: mission 2 ends about 9 December and this begins on the 11th, at Jersey, with no return to Plymouth. Is
    that right?**
    - *Yes, straight on (recommended).* Orders come in a second cover, and you sail that night with what you have.
    - *A short stop at Plymouth,* with a letter and the dockyard. The dates would be squeezed, and he would come late
      to Brest.
    - *Let the player choose.*

11. **The pictures for Jersey have no French flag in them. This mission has French ships at sea. May the flag be shown?**
    - *Yes, on ships, at a distance (recommended).*
    - *Yes, anywhere that it belongs.*
    - *No, keep it out of the paintings,* and leave it to the sailing view, which draws flags already.

12. **When the mission has been played in stub pictures, how should the painting be paid for?** The sheet has 48
    pictures.
    - *Decide then, by which scenes earned one (recommended).*
    - *Set a sum now for about forty,* which covers the night and one road.
    - *Keep the stubs, and paint only the new faces.*

## What is least sure

- **Whether the false lights are fun.** Everything rests on it, and only playing it will tell. Hence step 1.
- **Whether a sloop could anchor above that rock at all,** in six or seven knots of stream over a rocky bottom, and
  whether a boat could be handled on a line there. If the numbers say no, he must wait in the slack water behind
  Tévennec, or come when the tide eases, and the beat is a race with the wreck instead.
- **The tide's hour,** as said above.
- **How forty-four ships at night will run** on a player's machine. A dozen sailed in full is a guess.
- **Tone.** The rock and the Irishman are darker than anything in the first two missions.
