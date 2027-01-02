# The Council in the Cabin, and the Chart of the Whole Bay

Ticket T227. Status: C1, C2, C3 and C5 built 2026-12-25, the pictures (C4) as cards to be painted ("For the host"); C6 not begun. The user's answers are under "Decided", and what differs from the plan under "As built".

**The user, 2026-12-25, on the first morning of mission 2's week:** "I'm presented with 12 options for tasks to accomplish and I want to go below to understand the relative locations of each. I think this is an opportunity for a
new part of the game: officers' council in captain's cramped quarters. On this ship their knees might bump as they sit around a small table on stools, but all pretend they might as well be on a great cabin in a 1st rate. But the
game needs a "we need to decide what to do next" mode and going below and studying not the tactical chart but a strategic chart and get officers' input and consideration as to what options are best or what each member knows that
might help inform a decision. This is a classic rpg tool: exposition via NPC dialog. (...) Possibly we have some slide show tooling as with other experiences where when one officer speaks, we see his face (concerned, motivated,
confident) and collect the input from as many officers/master as possible and make a decision from there."

## What is wrong today

The morning is a numbered list. It names up to nineteen things (seed 1's first morning) at places the player has never seen on a chart. It does not say how far off each is, what is known of it, or why anyone would choose it. The
game works out some of this already (the master's hours to each place are what decides which are offered) and never says it.

## The two parts

### 1. The chart of the whole bay

One sheet on the cabin table, Bréhat to Saint-Cast, drawn from the coast the game sails on, in the manner of the chart below decks. It is for choosing where to go; the chart below decks stays for conning her.

- **On it always:** the ship where she lies, the cove and the night of the pickup, the lookout posts, the batteries and harbours the chart gives, and the six stretches of coast.
- **Pencilled, as it is learned:** where she has been and on what day; what was seen in each harbour and when; what a fisherman said; a battery blown up, struck through.
- **Today's reach:** the master's hours to each place in this morning's wind. A place she cannot reach by evening is on the chart, greyed, with the reason ("eleven hours, dead to windward").
- **A place is pressed, and what may be done there is offered:** two to four things, not nineteen. In the terminal, the place is typed by name or number, then the thing.
- **Never on it:** the French attention. What stands there is what the captain has been told.

### 2. The council

A scene for the lightbox. The chart lies in the middle; whoever speaks is shown, in the mood he speaks in.

**Each man knows his own matter, and it is read from the game's state:**

- **Mr Penhallow, the master:** the hours to each place, the wind and whether it blows on the land, the shoal water, what she could not get out of.
- **Mr Ashby, the first lieutenant:** the men, the wounded, what a landing party costs, what the orders forbid, the days that are left.
- **Mr Lisle, the second lieutenant:** the French. His mother was a Jersey woman and he speaks it like a Frenchman, so it is he who talked to the fisherman. He is twenty-two and wants a fight.
- **Mr Rennie, the surgeon:** the wounded, and how soon they are fit. He comes only when there are some.
- **Jean Renouf, the pilot, if he was shipped:** the harbours from inside, what lies in them, who watches and who sleeps. This is a large part of what asking for a pilot was worth.

**It goes in this order:** each man says what he knows; the captain may ask any of them about any place; two or three plans are put forward, each by the man who believes in it, with his reason; somebody objects; the captain decides.
He may do something nobody proposed.

**The rule for every line:** a fact spoken comes from the game's state, with its source: what the ship has seen, what the chart gives, what somebody told us. What we were told may be false, and the state says that it is; what we saw is
as we saw it. What a man makes of the facts is his own.

**Example, from seed 1's first morning (wind west, a moderate breeze):**

> Mr Ashby has brought his own stool. "We've six days, sir, and they're to be spent making a noise somewhere else," he says. "Anywhere else. The cove wants to be left alone."
>
> "Bréhat is as far from it as we can go," says Mr Penhallow, and lays the dividers on the chart; Mr Lisle takes his elbow off it.

## A formal council of war

Period practice is on the side of doing this quietly. A captain who called a formal council of war was sharing the blame, and the Navy knew it. Asking his officers to breakfast was another thing. So the scene is a breakfast. The
name "council of war" is kept for the graver matter where every officer signs his opinion; it may come later. (To be checked against sources in C2 before any line leans on it.)

## Made to be used again

`councilOf(state)` builds the scene as an ordinary book for the lightbox, so the page, the terminal and the book test play it with little change. Another mission supplies three things: its chart, what each man knows, and the plans that
may be put forward. The likely next uses are the morning before the convoy fight in mission 1, the planning of a raid, and the cutting out (`ships-company.md`, "The council of war in the cabin").

## Steps

- **C1. The chart and the choice by place.** The terminal first: the bay laid out by place with hours and what is known; then the page, the sheet drawn from the coast's own grid. Useful by itself, and needs no paintings.
- **C2. What each man knows.** `src/exercise/council-facts.ts`: from the week and the career to each man's facts, tested one by one against the state.
- **C3. The scene.** The book built from those facts, with insert cards for the pictures; the plans, the objection, the decision; the captain's own words read by Jev.
- **C4. The pictures.** Mr Ashby, Mr Penhallow, Mr Lisle and Mr Renouf at the cabin table, about four moods each; Mr Rennie one or two. About eighteen, roughly $2 of the $20. Mr Lisle and Mr Rennie have still to be made.
- **C5. What it changes.** How each man takes being heard, overruled, and proved right or wrong.
- **C6. Mission 1's morning,** as the second use.

## Decided (the user's interview, 2026-12-25)

1. **Even a fact may be wrong, and every fact has its source.** The user: "Even facts can be wrong, but the facts can be sourced so the captain can assess the merit and risk. We won't always hit the captain with a clue stick about good
   / bad info: but we should have a design rule: we never punish the captain badly with false information. This is bad game design theory and is at least one place we should deviate from pure simulation/historicity."
   - Each fact is said with where it came from and when: "I saw it myself on Thursday", "so the fisherman says, and he wanted his boat back".
   - The game does not point out which are doubtful. The source is there to be weighed.
   - **The rule, for the whole game: false information never costs the captain badly.** It may cost him a day, a disappointment, or a harder approach. It may not by itself cost the ship, the mission, a named person's life or his
     standing. When a thing told him false has led him to a place, he can see it is false in time to turn back.
2. **It is offered whenever there is a strategic choice to be made.** The list of choices has one more: "Call the officers to council, to consider your options." The captain may always choose without it.
3. **Overruling is judged by the result.** To hear a man and decide otherwise costs nothing. A man ignored and proved right remembers it; a man trusted and proved right grows.
4. **It settles a plan for the week, changed any morning.** (Since T260 it is called, and the plan looked at again, on the three mornings that have a choice: `the-week.md`, "Three choices".) Each morning the officers say whether it still stands, by the wind and the news, and the captain confirms it or changes it.

## As built (C2, C3 and C5, and C4 as cards; 2026-12-25)

**To see it.** `npm start the-week -- --seed 1`, then `council`. Or press "Call the officers to council" on the chart's page (`/scene/week.html`). For the storyboard with no week to play: `npm run scene`, then
`scene.html?book=breakfast&morning=first`, and `far` (nothing in reach by dark), `wounded` (after a raid that failed), `gale`. The title card of each has the other three to go to. Three pictures of it are in `docs/design/council-shots/`.

**The feint** (T278, 2026-12-29) is the first lieutenant's plan in a week of three choices: `the-week-in-three.md`, "The feint".

**The parts.**

- `src/exercise/council-facts.ts`: who sits there (`companyOf`) and what each knows (`councilFacts`), each fact with its source and day, from what `weekChart` and the week's log hold. The French attention is not read.
- `src/exercise/council-plans.ts`: the plans put forward (`proposals`), what is said against each and by whom (`objections`), how a plan stands on a later morning (`planStands`), and who was proved right (`judged`).
- `src/exercise/council-words.ts`: every line. `src/exercise/council.ts`: the lines and facts made into a book for the lightbox (`councilOf`) and what was settled written back into the week (`councilClosed`).
- `src/exercise/council-regard.ts`: what it does to the officers' regard. `src/cli/council-flow.ts`: the council in the week, for the terminal and the page. `src/exercise/council-trials.ts`: the four mornings to try.

**What differs from the plan, or was decided in building it.**

- **The council is a book made each morning,** and so it is sent to the page with the scene (`SceneAt.made`), and not looked up there. When it is over the page goes back to the chart (`SceneAt.next`).
- **What was settled is on the chart as chosen** (a newcomer's play, 2026-12-28, who had to look for it and press it again): the place it is to be done at lies open, with the one button to go on with it above what is known there, and the same thing is not
  offered a second time below (`openedAt`, `thingsBeside`, `tools/scene/src/week/words.ts`; `WeekAt.plan`). It is not done without that press: the captain confirms or changes it (Decided 4). A raid is still asked how it is to be done, and the master still speaks on a lee shore.
- **It is held once in a morning.** They have their duties. Broken off, it may be called again.
- **A place out of reach may be stood for through the night** (`Choice` "stand"). This is the choice that a morning with nothing in reach was missing: she is off the place at daylight, unseen, and the wounded do not mend. The
  master says so at the council, and says what wind would serve. It is not offered on the last day, nor with the wind on the land.
- **What a fisherman says may be false** (`Known.false`), three times in ten where the coast is quiet: he tells of soldiers where there are none. Nobody at the table knows it. It costs a day spent elsewhere at the most.
- **How it is judged:** a plan taken that came off, one step of regard for the man who put it forward. A plan taken that failed, one step to the man who spoke against it and was not listened to, the other way: he remembers it. Each man moves
  once each way in a week at the most. A plan taken from him that fails costs him nothing.
- **The words "council of war" are not used,** and no line speaks of sharing the blame. What this plan says of that above was looked for and not found in a source.
- **What comes after the first thing settled is only offered** (a player's diary, 2026-12-26). A man's plan may have a second part, and a harbour looked into may have a vessel in it. The captain agreed to the first thing and no more, so when it is done the morning's
  report says so and tells him what the man would do next, "if you'd have it so" (`Stands.after`, `Plan.agreed`, `agreeNext`). It is settled when he says yes at the council, or presses it on the chart.
- **Each man is of one mind from the coffee to the end of the bacon:** what they say as they sit down reads what they are about to propose (`Ctx.mine`). `test/exercise/council-book.test.ts`, "each man, from one end of a breakfast to the other", plays 24 weeks for it.
- **The hour in the evening's report is the master's:** eight o'clock and the hours that he gave. A raid ordered at breakfast goes in after dark on the same day.
- **Length:** 300 to 720 words by the straight way through, 425 as a mean, over 40 seeds and all their mornings: two to four minutes. Hardly a line comes twice in one week.
- **The captain's own words** are heard at one moment, where he gives his decision (moments `plans`, `weighed` and `weighing` are that one moment, before and after he has heard what is against the plans). He may take a man's plan by the man's name
  or by the place, name any other day's work that the morning offers, ask one man about his plan, ask them all, ask for more of the bay, or settle nothing. A day's work that nobody proposed is met by an objection and must be said again, as it is by the numbers.
  A plan is settled at 0.9 and not at the 0.8 of the other scenes: "Nothing today. You may go." was read at 0.85 as a plan to lie quiet. Between a half and that, he is asked outright. What it was measured at: `docs/review/jev-own-words/README.md`.
- **Its storyboard:** `npx tsx tools/scene/storyboard.ts breakfast` (or `breakfast=far`, `wounded`, `gale`). The first morning's, as it was on 2026-12-25, is `docs/review/storyboards/breakfast.html`.

**Not built.**

- **The pictures** (below). **C6,** mission 1's morning.
- **Other choices for a morning with nothing in reach,** thought of and left as questions: a day given to exercising the guns (what would it do in this week?); a boat along the shore at dusk to look into a harbour that she cannot come up to; a coaster chased
  in the offing. The boat at dusk is the one worth building: it would learn something without rousing the coast, at the risk of her crew.

## The notes (T309, 2026-12-31)

The user, 2026-12-31: "all the info collected from the war council should be available as info for each possible destination."

Everything of use that is said to the captain is kept as a short note, under the man who said it. On the chart, a place that is opened shows its notes in four groups: what is there, the landing and the hours, what was said for it, and what was said against it. A place that has notes is marked with a slip of paper, in the list and on the sheet. What belongs to no one place (the orders, the soldiers that can be landed, the surgeon's list, the weather, a plan to lie quiet) is under "Notes of the week", with the night that she is wanted at the cove. A note from an earlier morning has its day beside the name.

- **Only what was heard.** A man who was not asked has no note, and a place that nobody spoke of has none.
- **Broken off with `leave`,** what he had heard by then is kept, and the jetty is on the chart if it was spoken of. The council still does not count as held, and nothing is settled (`councilBroken`).
- **Once she has moved,** the hours that they gave him are rubbed out, from the chart and from the save (the user, T313). All else that was told of a place stays.
- **In the terminal,** `notes` reads all of them and `notes brehat` one place's; they are also read with a place when it is looked at. `notes` may be typed while the officers sit.
- **Not noted:** small talk, and what stands on the chart already (`decisions.md`, the same day).

## On the chart (T321, 2027-01-01)

The user, 1 January 2027: "The names are not physically associated with locations when the information is given. We just show the officers' faces while we are learning about a location. I think cognitively for humans (including me) seeing the physical location on the chart while the information is provided would be helpful for the council work." And of the talk: "the council discussion as it stands now is excellent: the officers are conferring amongst themselves, sharing information and considering approaches, and the captain listens: exactly how I imagine it. But instead of just portraits centered, we'd see on the chart what each person talks about. I think penciling in key info as it's shared is great. And finding a way to highlight each area - maybe laying a brass ring around it or something (maybe there was a charting tool from the period that would work)?"

So nothing that anybody says has changed, nor the order, the questions or what is settled. What is looked at has.

- **The chart of the bay lies where the painting was,** the same drawing that the week is laid off on (`tools/scene/src/week/sheet.ts`). The painting of the table opens the council, and the one of the table after breakfast ends it.
- **A reading glass in a brass rim** is laid on what is spoken of. It is a tool of the time: the Science Museum has a brass-mounted hand reading glass of 1701 to 1750 (Science Museum Group, object co8057987). It lies on the very spot that a line names (Binic, a battery, the cove), else on the stretch of coast with its ring. The thing itself and its name are whole under it, and the ring of its place is clear of it or whole under it too: the glass is shifted toward the name, and made a little smaller or larger, for that (`lensFor` in `tools/scene/src/lightbox/on-chart.ts`). The town of Saint-Brieuc has no mark on this sheet and is shown by its port, Le Légué. When a man speaks of no place (the hurt, the men) it is laid aside on the land at the lower left. What is only told, with nobody speaking, leaves it where it is. It slides once to a line, in two thirds of a second. What is under it is seen a little larger, by 18 in the 100.
- **Whoever speaks is in the upper right corner,** beside the words, in the mood he speaks in. The glass moves first, then the face changes, and then the words come. The rose, with its wind, lies at the lower right while they sit.
- **The sketch on its scrap of paper** (the user, 2027-01-01: "maybe a torn sheet of parchment laid over the map on which the officer's sketch is placed, so it appears as a sketch someone made and laid on the table over the map"). The speaker is drawn in pencil and watercolour on a torn scrap of heavy drawing paper, laid on the chart in that corner (`scrap.ts`). It is torn on every side, with the pale under-layer standing out in flaps beyond the face, and has a slanting grain that takes the light (drawn anew 2027-01-02 after a torn sheet that the user gave as the pattern; that sheet is a stock photograph, so it is the pattern only and is not in the repository). Each man has his own, made from his name by code: how it tore and how it lies. When his mood changes the drawing changes and the paper stays; the next man's scrap is laid where the last one was. It covers the soundings, and never the ship, a name or a note. All the men are sketched at once or none, and since 2027-01-02 all of them are (the user, of the whole set: "All good, put them in"; `SKETCHED` in `tools/scene/src/lightbox/faces.ts`; `false` brings back the oils in their ovals). A sketch that is drawn anew is brought in by `npx tsx tools/scene/sketches.ts <the folder of the .cut.png files> <man-mood>`; the table in it says which version of each was chosen. `test/scene/scrap.test.ts` fails if one is missing.
- **What he says is pencilled at its place when it has been heard,** in a few words: "a bank of rock: boats only". A place has five lines on the sheet at most. One more of a kind takes the place of the oldest of that kind. A note is read an hour later with nothing beside it, so each says by itself what it is about: "must wait for the sea", "Ashby: boats in at 10.45 pm" (`council-brief.ts`). Room for a place's five is found when the first of them is written, as near its ring as may be, and the soundings under it and under its line are left out. What was there before stays where it is, unless the sheet is so full that there is no other room. The room is chosen so that the glass, laid on a place, does not cover that place's own notes if there is room elsewhere. Where the notes stand above their ring the first is the lowest. (Room for all six places was kept from the beginning at first; on a small window that sent Saint-Quay's and Saint-Cast's far up the sheet.)
- **All of it can be read there in full,** under the man's name, by pointing at the place, whenever it is the captain's turn to speak. The notes beside the chart after the council are as they were.
- **Pressing a place asks about it,** while that question is in the list. The places that may be asked about have a second ring. The rings have no numbers while the officers sit: what the captain may say has numbers of its own, and they are not the same. The week's own chart, where a place is chosen by its number, has them as before. Pointing at a choice in the list marks its place on the sheet.

**As built.** The line carries its place, its speaker and its notes, and no place is ever found by reading the words: `Line.on`, `by` and `jots` in `src/exercise/lightbox.ts`, filled by `council-words.ts` and `council.ts`. The few words of a note are `council-brief.ts`. What the page works out is `tools/scene/src/lightbox/on-chart.ts`, tested with no browser; what it draws is `bay.ts`; the faces are a table in `faces.ts`. A book that has a `chart` is held on it, so another council needs a `chart` and lines that carry their places. Only the breakfast has them now.

- **The oils are kept,** cut to an oval as a miniature is, in the table of `faces.ts`: a line calls for its picture by the oil's name, and the sketch stands for it.
- **The general notes** (the orders, the weather, the surgeon's list) belong to no place and are not on the sheet. They are kept, as before, under "Notes of the week".
- **The glass may cover another place's notes** for as long as it lies there. On a small window there is no room to avoid it always.

## The cutting-out (T227, 2026-12-26)

A player who knew nothing of the code cut out a privateer in this week and was told of it in one sentence, with no question asked. The user has said of raids: "I think we can engage in metagaming here: we can identify that you can
choose to play the raid or leave it to chance of a random roll." So it is asked about as a raid is (T233), and then settled and seen.

- **Settled in the cabin,** in the afternoon: who leads, the hour, how far the boats pull, and what they do if she is awake. Each thing moves two odds, that they come up to her unseen and that they carry her, and an officer says why before
  he chooses. Nothing on the list is best in every way. The master's hours of the tide are real ones (the rule of full and change and the moon's age, within half an hour of the bay's own constants), and so is the moon.
- **The captain does not go.** Sir Sidney Smith had gone himself, at Le Havre in April 1796, and was in the Temple. So he sees it from the quarterdeck, and is told the rest at the gangway (rule 9 of the narrator's guide).
- **One decision in the middle,** upon a thing that proves nothing: a light on the water, a dog on the shore, or nothing at the hour when there should be something. Each comes on nights when they have been seen and on nights when they have
  not, in the same words, and is only likelier for the one than for the other.
- **The dice are thrown before he settles anything** (`nightOf`, on the week's own dice for the day), so the same night answers all of his 90 plans, and a test holds the scene to the table for each of them.
- **The figures are estimates, and were not set to make him win.** At the coast's ordinary watch a privateer is carried about 6 times in 10 by a good plan, 4 in 10 by a poor one, and 3 in 10 if they are to come off at the first
  musket, which costs half as many men. It was 55 in 100 whatever he did. The guns fired blindly do a little more harm than good; fired when there is reason to think that the boats have been seen, more good than harm.
- **A raid that is left to chance** is settled and seen in the same way: the next section.

Files: `src/exercise/cutting-out.ts` (what is so, the table, what comes of it), `cutting-words.ts` (the book), `src/cli/night-flow.ts` (in the week), `test/exercise/cutting-out.test.ts`, `test/cli/night-flow.test.ts`. By itself:
`scene.html?book=cutting-out&morning=road` (or `sand`, `corvette`); its storyboard, `docs/review/storyboards/cutting-out.html`. Nine pictures, `cutting-...` in `tools/scene/cards.json`, are cards until they are painted.

## The raid left to chance (T227, 2026-12-26)

Every battery but Erquy's: Bréhat, Saint-Quay, the Pointe du Roselier, Fort-la-Latte. Erquy is played, or left to chance and told in a sentence, as the captain chooses, and was not touched. What is shared with the cutting-out is the machinery: the dice thrown before anything is settled,
the scene that asks the table, one thing to decide in the night. What there is to settle is a raid's own.

- **Where they land.** Under the guns, a quarter of an hour's climb and often heard; or the far beach, seldom watched, with a walk of an hour or so in the dark, on which about one party in seven is lost and turns back.
- **The hour, and the tide for getting off.** Seven, midnight or four. Each place has its own water: Bréhat a race that is quiet for half an hour at the turn; Saint-Quay flats, and the Roselier sands, on which the boats are left dry two hours each side of low water; Fort-la-Latte a ledge with
  ten fathoms at its foot. At four the sentry is half asleep, and from the far beach they come off by daylight.
- **Who stays with the boats.** Two boat-keepers and everybody else at the wall, or ten men and the other officer, who keep the boats afloat and cover the party as it comes down.
- **The guns.** Spiked in five minutes and firing again in a day or so, as one of Erquy's did against Sir Sidney Smith; or burst, with a train to the magazine, which takes Cochrane's forty minutes, in which the soldiers may come.
- **In the night:** two lanterns on the wall, and lights upon the road behind it, or no lights; or musketry and then nothing; or nothing at all, an hour late. Let them alone; call them back with rockets; send in the twenty who are waiting in the last boat; or, if there is nothing to be seen, show a light for them to
  steer by. Each sign comes on good nights and on bad ones, in the same words.

**The odds are estimates** (`storming.ts` has each with its reason), and were not set to make him win. By a good plan and by a poor one, both meaning to burst the guns, with nothing sent after them:

- Bréhat, Saint-Quay and the Roselier, the coast at its ordinary watch: the battery is destroyed in 50 to 54 nights of 100 by the best plan, and in 25 to 33 by the worst. The party gets in on 57 to 69 of them whatever the plan: a poor plan loses the powder and the boats, and seldom the gate.
  Two and a half to four men are hurt.
- Fort-la-Latte: 34 by the best, and 8 by the worst.
- The coast roused to twice its ordinary watch: 33 to 36 and 15 to 21; the castle 22 and 2.
- Spikes only: the guns are silenced as often as the party gets in, with half as many followed to the boats, and nothing is destroyed.
- The twenty sent in every time add about 12 nights in 100, and cost about one man more. The rockets sent up every time bring the party off with two fifths fewer hurt, and the battery standing three times in four.
- Left to the first lieutenant altogether, it is done by the plan that he thinks best and with nobody sent after him, and it comes out as well as the best of these. It was 60 in 100 whatever anybody did, before this.

**What comes of it for the week.** A battery destroyed is down, as before. One that is spiked is not down, but the noise has been made, which is what the raids are for, and the officers do not propose the same place again. A party that lost its way and was not seen wakes nobody. An officer who is hit is off his
duty or gone, as in the cutting-out.

**In force 6 or more nobody is landed,** and the captain has the credit of it (the user, T233), now also when the raid was left to chance; once in the week, as before. In force 5 the master says what he thinks of the beach, and the captain may give it up for the night in the cabin and choose another day's work.

**No repeats.** Both kinds of night can fall in one week, and two raids oftener than not. A test holds that no sentence of more than three words is in both scenes, nor in a first raid and a second.

Files: `src/exercise/storming.ts` (the table), `storming-words.ts` (the book), `night-book.ts` (what the two kinds of night share), `src/cli/night-flow.ts`, `test/exercise/storming.test.ts`, `test/cli/night-flow.test.ts`. By itself: `scene.html?book=battery&morning=brehat` (or `sands`, `castle`, `houses`); its storyboard,
`docs/review/storyboards/battery.html`. Ten pictures, `battery-...` in `tools/scene/cards.json`, are cards until they are painted.

**Not done:** the captain's own words are not heard in either of these scenes, only the numbered ones.

## A second player's diary (2026-12-26)

A second newcomer played the mission blind, with nothing to read his own words. What was found in the week, and mended (`test/exercise/week-diary.test.ts`):

- **The captain's own order was replaced by another man's plan.** He ordered a look into Binic, which had been looked into the day before; the plan was taken as done already, and the day came out as lying in the offing. The same would have happened with an order given on a lee shore, or in too much sea. What he orders that
  morning is now what is done that day, whatever the weather (`howItStands`); the master still questions a lee shore, as he does on the chart. Of a harbour looked into already he is told so first, when it was and what lay there, and then it is for him to say.
- **Without a key a line may be typed as it is printed,** or by some words of it that are in no other, such as a place's name (`typedSaying`). Anything else settles nothing, and he is asked again.
- **Getting back to the cove.** By six in the evening after the last day she must have raised the cape (`homeward`). The master says when a day's work would put that in doubt: at the council, when a raid or a cutting-out is chosen on the last day, and when its hour is settled. Left to himself the first lieutenant goes in at an hour that serves. If
  she is late all the same, the night of the 6th is lost, and the pickup is on the 7th; if not, the passage back is told before the pickup. She was put off the cove on the 6th from wherever she had been.
- **Things that contradicted themselves:** a harbour with "nothing armed" in it and three armed craft coming out; guns to run in under that had been blown up; two harbours looked into on different days and given one date; an objection to looking into a place that somebody meant to raid; what was seen "yesterday" on cliffs that were 24 miles
  off, which is now had from a boat.
- **A lee shore stood in to against advice** says what it was to get off again, and whether what Renouf had spoken of was there.
- **The same words on two mornings** ("If we'd done it on the first day..."): six ways where there were two, and those who object to the captain's own ideas no longer count what was only written for the other choices.

Jev was asked again on 2026-12-26, after the friends' nine o'clock and one line of the master's had changed what he is sent.

## A third player's diary (2026-12-26)

A third newcomer played the week with nothing to read his own words. What he found, and what was done (`test/cli/week-third.test.ts`):

- **A number was taken from a list that he had not been shown.** A line that nobody could read was kept among the career's lines by the tool that plays it a step at a time, and when the career was come to again by those lines it was taken for a choice. A line that nothing was made of is no longer kept (`FlowResult.unread`), so
  a number always means the list last printed.
- **What he orders in plain words is read without a key** (`plainly`, `council-flow.ts`), in the words that the chart takes, with what goes before an order left off ("we'll go in tonight and"). An order counts only if it names its place and could be done today. A question, a doubt or a man's name never settles a plan. With a key Jev is
  asked first, and this stands if there is no answer.
- **"Shall we be back at the cove in time?"** is answered by the master from his own reckoning, at any point of the council, and the choices stay as they were (`Moment.asides`; `backInTime`, `council-words.ts`). It is not among the things told to Jev, whose record would otherwise have to be asked for again.
- **A vessel that cannot be cut out** is answered by the first lieutenant, of the harbour that was named: she was under sail and not at anchor, or nobody has looked, or it is a coaster (`noneToTake`, `week-said.ts`). So is a landing to burn a lookout post.
- **"(Outside the story) It can't be played yet"** broke in as a raid began. For every night that is settled in the cabin the first lieutenant now asks, in the story. Erquy, which can be played or left to chance, asks outside it as before.
- **What he did himself in the night is told him afterwards,** at the gangway and in the evening's report (`didOf`, `storming.ts`; `didBoats`, `cutting-out.ts`). The table is asked what the same night would have come to with the boats let alone, and the difference is what he is told: the twenty won the gate, or turned the soldiers back,
  or came when it was over; the ship's guns woke the place, or drew the battery off the boats. The odds are as they were.
- **The flagship's marines and the launch** (`Company.lent`) are seen going in, and the marines are heard of when they are back. They are among the seventy, and alter nothing; but which of the men lost were marines is told, and only those who are left go in again (2026-12-28, `lost-men.ts`).
- **What a look is worth.** Each harbour has its own sentence (`LYING`, `week-day.ts`). The first look counts the guns and takes soundings. Every look says who turned out on the shore: nobody, thirty men or a company, by how far the district is truly roused (`turnedOut`, ESTIMATE), kept as `DayLog.saw`. It is used again: an officer objects
  to a raid where a guard was seen; soldiers whom a fisherman spoke of are no longer held against a place where none were seen since; and whoever leads the raid says what was counted there, and on which day. No odds were changed for it.
- **Renouf's sleeping boys** had led him to Binic for nothing. The ships are now to be seen there, aground until the spring with no sails bent, Renouf says so afterwards, and an order to cut one out is answered.
- **Contradictions mended:** craft lying outside a harbour that "had nothing in it but fishing boats"; a raid "on the way home" on a place farther from the cove; "none of us looked" at a place that she had been off; a chasse-marée that "never knew that we were there" under two rockets; a shot fired on the boats that nobody had heard; no cover at the
  boats when the twenty had covered them.

## The people at the table

For whoever makes the portraits. No two of them may be mistaken for each other by candlelight, half turned away, or as a dark shape against the stern windows; so each has an outline, a colouring and a way of sitting that nobody else has. The short form of each is in
`tools/scene/cards.json` under `people`, and every card there says the mood.

**Mr Robert Ashby, first lieutenant.** Painted already: the same man as at the inn (`ashby-close-plain` and its fellows).

- *Age and build:* about thirty; middle height, straight, spare.
- *Face:* a long oval, regular, clean shaven. *Hair:* brown, parted and tied. *Weathering:* brown to the line of the hat, and no more; he shaves whatever the weather.
- *Dress:* a lieutenant's blue coat with white lapels, brushed; a white stock, properly tied. The best kept coat at the table, and not a new one.
- *How he sits:* upright, square to the table, on a stool that he brought himself. *How he listens:* quite still, looking at the man who is speaking.
- *His alone:* white lapels; a tidy head; stillness.

**Mr Josiah Penhallow, the master.** The man of `mem-master`: make him to match it.

- *Age and build:* near sixty; long and lean, the shoulders gone a little forward.
- *Face:* long and deeply lined, with a big nose and pale eyes creased nearly shut. *Hair:* thick, curling and nearly white, over the ears, with whiskers. *Weathering:* skin like old rope; a mark across the forehead where his hat has been.
- *Dress:* a plain long dark coat, no lapels and no lace, over a grey knitted waistcoat; a white neckcloth, tied anyhow; often wet.
- *How he sits:* back from the table, chin down, looking up from under his brows. *How he listens:* with his eyes on the chart.
- *His alone:* whiskers; white curling hair; the chin on the chest.

**Mr Lisle, second lieutenant.** The man of `mem-lisle-boat` and `mem-lisle-guns`: match them.

- *Age and build:* twenty-two; thin, all elbows, long in the neck.
- *Face:* narrow, a long upper lip and a pointed chin, light eyebrows that hardly show. *Hair:* straw-coloured, badly tied, coming down over one ear. *Weathering:* he does not brown; his nose is pink.
- *Dress:* a plain blue coat edged with white, too short in the cuffs; a black stock tied in a hurry.
- *How he sits:* leaning over the table, nearer to us than anybody. *How he listens:* with his mouth a little open, waiting to speak.
- *His alone:* fair hair; youth; the black stock; leaning in.

**Mr Rennie, the surgeon.** Twenty-eight, two years in the Navy, and good at his work (the user, 2026-12-31, T298). His portrait is `face-rennie.b`.

- *Age and build:* twenty-eight; tall, narrow and dry.
- *Face:* long, bony and pale, a little freckled, sandy lashes. *Hair:* sandy with some red in it, thick, to the collar. *Weathering:* none; he lives below.
- *Dress:* a black waistcoat buttoned wrong by one, a plain blue coat put on over it to come to breakfast, a clean white neckcloth; no spectacles, for they are Renouf's.
- *How he sits:* very upright on the far side of the table, at the end nearest the door, with nothing behind him but the boards. *How he listens:* with one eyebrow up.
- *His alone:* the pallor; the sandy hair to his collar; the plain coat with nothing on it.

**Jean Renouf, the pilot.** Also in the scenes at Jersey (`council-renouf`): one man in both. Whichever is painted first is the likeness for the other.

- *Age and build:* fifty; the widest man at the table, and slow.
- *Face:* round and red-brown, a broken nose, small light eyes half shut, grey stubble. *Hair:* a short tarred grey pigtail. *Weathering:* all of it, long ago.
- *Dress:* a blue pilot jacket, a red neckerchief, a waistcoat whose buttons do not match; a gold ring in the left ear.
- *How he sits:* square, filling the picture, his arms under the table's edge. *How he listens:* chewing, and watching the captain and not the chart.
- *His alone:* red at the throat; the earring; the breadth; no uniform.

**The pair who could be confused** are now Mr Rennie and Mr Lisle, both thin, fair and young: Mr Lisle is straw-haired, pink at the nose, in white lapels and leaning in; Mr Rennie is sandy, pale, in a coat with nothing on it, and sits back. After them, Mr Penhallow and Renouf, both old and weathered: the one is long and the other is round and broad, with red at his throat. Look at each pair side by side, small and dark, before any money is spent.

## For the host: paint them

**Who, where and how** are as in `the-jersey-scenes.md`, "For the host: paint them": a session on the host with dev-1 shut down, in the main checkout, by the approved method and no other. Everything that section holds a picture to is held to here: the right-hand third quiet and dark,
no hands, 1796, the game's own chart and ship. Paint the Jersey pictures first, for Renouf and Mr Ashby are in both.

**Order:** the photographs first, all five men side by side; then one painting of each, and look; then the moods, each given that man's first painting for his likeness; then the three wide ones.

- [ ] `breakfast-ashby-plain`, `breakfast-ashby-counting`, `breakfast-ashby-troubled`, `breakfast-ashby-amused`
- [ ] `breakfast-penhallow-plain`, `breakfast-penhallow-dividers`, `breakfast-penhallow-doubtful`, `breakfast-penhallow-weather`
- [ ] `breakfast-lisle-eager`, `breakfast-lisle-telling`, `breakfast-lisle-stubborn`, `breakfast-lisle-crestfallen`
- [ ] `breakfast-renouf-plain`, `breakfast-renouf-remembering`, `breakfast-renouf-amused`
- [ ] `breakfast-rennie-plain`, `breakfast-rennie-grave`
- [ ] Wide, `3840x2160`: `breakfast-table` (backs and shoulders only, so that it is true whoever has come), `breakfast-chart` (nobody; the coast from the game's chart), `breakfast-after` (the cabin empty)

**The night with the boats** (T227, 2026-12-26), after these: nine, all wide, nobody's face plain in any of them: `cutting-cabin`, `cutting-chart`, `cutting-away`, `cutting-light`, `cutting-shore`, `cutting-dark`, `cutting-sails`, `cutting-muskets`, `cutting-back`.
About $1.20 at 13 cents each. Seven are of the same ship, sea and shore in the dark, and two of the same cabin: photograph the game's own models once, and paint them together.

**The raid** (T227, 2026-12-26), with those and by the same models: ten, all wide, no face plain: `battery-chart`, `battery-table`, `battery-away`, `battery-lantern`, `battery-road`, `battery-muskets`, `battery-dark`, `battery-fire`, `battery-beach`, `battery-back`. About $1.30. Four of them
(`-lantern`, `-road`, `-muskets`, `-dark`) are one headland from one place, and must be painted from one photograph. The headland must not be any one of the four places, for it stands for all of them.

**What it should cost,** at the ledger's prices: 17 at about 7 cents and 3 at about 13, $1.60; with a few done again, about $2. $9.63 of the $20 was spent by 2026-12-25, and the Jersey job is put at $3 to $4, so both fit.

**If there is time for only some:** one picture of each man, plain, and `breakfast-table`. Until the others are painted their cards are shown.

**Try it:** `scene.html?book=breakfast`, and `./scripts/test.sh check test/scene/cards.test.ts`.
