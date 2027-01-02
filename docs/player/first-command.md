[Player guide](README.md) › The first command

# The first command

    npm start first-command

or choose it from the level menu, under "The career". This is the first playable form of the
career's opening level (`docs/design/the-first-command.md`). Some of it is drawn in full and some
is stood in for; the list at the end says which.

### The escorts fight together

The two escorts fight as consorts (`docs/design/the-escorts-together.md`). The gun-brig's captain,
as commodore, gave the lugger her orders before the day began:
- **The Vigilante holds your broadside** at long shot, about four cables, outside your carronades'
  reach, where her long sixes still tell.
- **The Furet works to your quarter**, the weather one if she can, outside your broadside's arc,
  and rakes you from there. She is a privateer built for speed: she outsails you and lies closer to
  the wind. She hauls off when you turn your broadside on her, and the brig then closes to two
  cables to draw it back.
- **Hunted alone, the lugger draws you to the brig.** She will not run while he fights: he is her senior, and has ordered
  her to stay. Turn on her when he is too far off to help, and she hauls off towards him, firing as she goes, to bring you
  under his guns; and he makes all sail to come up. To have her alone, catch her soon, or get across her stern.
- **The lugger is the weatherly one.** If she lies closer to the wind than you do, she keeps your weather quarter, and
  comes down to rake you when you close the brig to board or rake him; the first lieutenant tells you when he sees it,
  and the master warns when she will rake you: he asks once of each, if you hold on or are closing one of them ([Firing the guns](gunnery.md)). Once he has struck she runs: she beats away to
  windward, where you cannot follow, firing ball at your rigging and sails from any gun that bears. Follow in her wake
  and she shifts two guns to her stern, which takes her a few minutes. The first
  lieutenant says when she hauls her wind. If you want her, deal with her before the brig: while he
  fights she stays near him to help, within reach of your carronades. Round shot does it; she need not be dismasted to be
  caught. An escaped lugger is a success still, but below the best.
  As a ship strikes, the first lieutenant says that she is not yours till your people are in her, and gives the words that send a boat ("send the cutter to take possession of the Vigilante"); under false colours, that your own must go up first.
  When the master says you shan't come up with her, and the brig lies struck and not boarded, the first lieutenant asks
  whether to give up the chase and go back for him.
- **The brig signals the lugger** with flags: "close the commodore" when your broadside has lain on
  her two minutes and she has not got clear, and "take your station" once she lies clear again. She
  reads them with her glass as your prize masters read yours, so smoke, fog and range delay them.
- **Your officer of the watch reports each of those signals as seen**, not read, for the French
  signal book is not yours: "The Vigilante has made a signal to the Furet, sir." He says it when
  your glass would see the hoist, by the same rule of sight. It never stops the game, not even
  under aggressive auto-pause.
- She presses only a beaten sloop, not one whose guns have merely been silent.

Their crews are not yours. The Republic's navy in 1796 was short of seamen and kept in port, and
each escort's company is drawn for the game: slower at the guns than your people, wilder in its
aim, slower at the sails, and more apt to bungle a tack and hang in stays. Their captains know
their business, and their plans are sound. The god view's captain panel shows each crew's figures
(`docs/design/french-crews.md`).

The answer is the period's: turn on one and beat her before the other can help, keep your
broadside on the ship astern of you, and keep way on. Do not chase the brig bows-on in light airs:
she keeps her distance and rakes your bow as you come.

To fight them each alone, as the level did before:

    npm start first-command -- --escorts as-now
    npx tsx src/cli/play.ts new first-command --escorts as-now

The choice is kept in a recorded or `play.ts` game, so a replay fights the same way.

To try the sweeps (`help sweeps`, and "Sweeps" in [Sails and their work](sails.md)), play the day in
a flat calm. No breeze comes all day, so nobody's sails draw: the Pelican and the two escorts move
only by their sweeps, the merchants not at all.

    npm start first-command -- --calm
    npx tsx src/cli/play.ts new first-command --calm

It is not a level of its own. The calm is kept in a recorded or `play.ts` game, so a replay is
played in it too.

## Your career and the pages before the level

The first time, you are asked your birth and then your name as it stands on your commission
(Enter for James Darrow). Your career is begun and kept in `saves/<save>.career.json` (`--save
name`; `--no-save` keeps none). Then four pages are read, one at a time: your commission, joining
the *Pelican* and her officers, your orders from Admiral Sir Edmund Carrow, and the gale, the calm
and the fog. Enter turns the page; `skip` goes straight on deck. Next time your career is read
back and the pages begin at once. A replayed game (`--replay`) goes straight to sea. What follows
the day, the skip and your papers are in [Your career](career.md).

On deck the *Pelican*'s officers speak by name: Mr Robert Ashby, the first lieutenant, Mr Josiah
Penhallow, the master, and Mr Alexander Rennie, the surgeon, are named in full the first time
each speaks, then "Mr Ashby (1st Lieut.)", "Mr Penhallow (Master)" ([Officers by
name](officers.md#officers-by-name)).

## The situation

It is 1796. You are a commander, and HMS *Pelican*, an Albatross-class brig-sloop of sixteen
32-pounder carronades and two long sixes, is your first command. For three days a south-easterly
gale has driven you out into the Channel, away from your station off the Breton coast. At
daybreak the wind has died to light airs from the south-south-west, freshening through the
morning, and the fog is breaking up.

A French convoy lies scattered over the sea before you:

- **Vigilante**, a gun-brig of twelve long 6-pounders, about three and a half miles to the
  north-east, lying to and gathering the convoy.
- **Furet**, an armed lugger, in company with her. A privateer built for speed, she outsails the
  Pelican and lies closer to the wind, so she can choose her range.
- **Sainte-Anne**, a chasse-marée (a three-masted Breton coaster under lug sails), with them.
- **Marie-Jeanne** and **Deux Frères**, chasse-marées lying to where the gale left them, within
  two miles of you.
- **Jeune Adèle**, a chasse-marée far off to the east, sailing on towards a fog bank.

**If you don't know how to begin,** ask `what do I do now?`, or `I'd welcome your advice on our situation`. The first
lieutenant gives you a plain step: "We could close with the warships, sir, and sink or capture them." Once one of
them is made out he says where she bears, and the order that closes her. Later in the day he speaks of what lies before you
then: the ship you are engaging, and, when none of your guns points at her, how to turn the ship until they do; a prize that has struck and has none of your people in her, or, when they are all lost to sight,
where they were last seen and the course for it. It is a sound way, and not the only one.

You know their names from your orders, but not which sail is which. Each is a stranger when
first seen, and your officers make her out as she closes, stage by stage
([Sight](sight.md#making-out-a-strange-sail)). Each also has a letter, A, B, C, in the order
sighted, on her mark, the chart and the god view, until she is named or supposed: "make for B",
"fire at C as they bear". The officer who reports the second of them tells you so, once. Your officers answer in their own words, never by the letter.

- **The escorts** are each the only one of their kind. Once a brig is judged a man-of-war, the
  officer puts the name to her: "The brig looks like a gun-brig, sir, by her pendant: the
  Vigilante, I should think." That is a supposition, dropped if he thinks again. Her name is
  known once her ports are counted ("The brig is a gun-brig of 12 guns, sir: the Vigilante.") or
  she fires on you under her colours.
- **The merchants** are four chasse-marées, alike in rig and size. Each is "the chasse-marée"
  until her name is read on her stern (within 3 cables when she shows it you, and at once through
  your own glass; see the sight page), or her papers name her when she is taken.
- **Sails alike are told apart by where they lie**: "the chasse-marée on the starboard bow", "the
  nearer lugger ahead". In an order you may say so, or "the nearest sail", "the nearest
  chasse-marée". "Her" is the sail you are closing or keeping station on.
- **Naming one not yet made out**: if only one sail of her rig is in sight, the officer takes her
  as likeliest and says so ("The brig on the starboard bow is likeliest her, sir."), and the order
  is carried out on her. If there are none or two: "Which is the Vigilante, sir? We've not made
  her out yet." A sail he has seen to be another kind, or judges a merchantman, is never taken for
  an escort.
- **The wrong sail**: when the ship you named is made out to be another than the one your orders
  went to, he says so and stops the clock: "The sail we took for the Furet is another, sir: that's
  the Furet, two points on the larboard bow. Shall we go for her?" `yes` moves every order that
  named her: the course or the station, and the target of the guns. `no` leaves them as they are,
  and he does not ask again. An order he had to turn away ("We've not made her out yet") is offered
  in the same way when she is made out, and `yes` carries out what you had ordered.
- **The guns idle under fire**: at quarters under your own colours, your guns run out and none of
  them firing, an escort within reach that has been firing on you for two minutes brings the first
  lieutenant: "The Furet's firing on us, sir, and our guns have no orders for her. Shall we engage
  her?" `yes` lays the guns on her, to fire as they bear. He asks it once of each ship, and not at
  all if you have told the guns to hold their fire.

Your guns are carronades: short guns that smash at close range but carry little beyond a few
cables. The gun-brig's long sixes reach further. How you close her matters.

## What the French make of you

Each French master believes you a friend until something shows him otherwise. The colours you
fly decide most of it (the orders are in [Signals](signals.md#colours)):

- **Your own colours** are made out within two miles.
- **No colours** draw a harder look: you are known for what you are within a mile.
- **French colours** pass at a distance. An escort's officers see through your British build
  and cut of sail within three cables. A merchant's master sees through you as you close: an
  ordinary one at about half a mile (four to six cables, by his own eye), a timid one a cable
  further off, and any of them within hail (a cable and a half). A stubborn master takes you for
  French whatever he sees, until your own colours go up.
- **A gun fired** is heard five miles off, whatever colours fly.
- **A merchant seen to strike to you,** her colours down and hove to, tells
  any French vessel within two miles (less in fog) what you are.
- **Only what they can see.** Each French vessel judges you by what her own people see. In fog,
  or beyond her horizon, she makes out neither your colours nor your build; a gun is still heard.
- **Running for the fog.** A merchant running from you runs until she reaches the fog bank, whether
  she can still see you or not. The god view says "running for the fog".
- **Lost in the fog.** A merchant that is already in fog and loses sight of you for five minutes
  stops and lies to there, listening. If she sees you again, she runs again. The god view says
  "lying to in the fog".
- **Every man for himself.** When the gun-brig is beaten she signals "every man for himself". A
  merchant lying to, gathering on the brig or in company that can read the signal (within two
  miles of the brig) makes all sail and runs for the fog. The officer of the watch tells you if you
  can see her.
- **An escort that loses you in the fog** searches by her captain's character.
  - **An eager captain** searches for three quarters of an hour. Once he has searched as long as a
    careful man would, he sweeps across your last course, on legs that grow longer.
  - **A careful captain** gives up within a quarter of an hour, or as soon as he reaches where you
    should be.
  - **Having given up,** he goes back to his duty: the lugger keeps station astern of the gun-brig,
    and the gun-brig lies to.
  - **He listens.** A gun of yours within five miles, or your bell struck at the half hour within
    a mile, sets him searching again towards the sound. In the sham fight the *Circe* does the
    same, going back to where the exercise began.

An escort that knows you an enemy hoists her colours, clears for action and fights, commanded
by the same coded captain as HMS *Circe* in the sham fight, with one duty more: he covers the
merchants in his care (those making for him or sheltering under his guns, within a mile of him).
He keeps within half a mile of them and fights from there, giving up the long range his guns
favour rather than leave them. Go for the merchants, and the escorts must come to you. A merchant's master who finds you
out gives the alarm first: his ensign at the masthead and a musket fired. The musket is heard a
mile off and the ensign made out at two, as any ensign is, less in fog. Every French vessel that
has the alarm knows you for the enemy: an escort clears for action, and a merchant gives the
alarm herself, so it runs down the convoy to the escorts. Your masthead reports each alarm it
sees ("Deck there! Deux Frères has a flag at her masthead, and she's fired a musket!"), and under
French colours the first lieutenant offers, once, to hoist your own, since the French ones will
deceive nobody now. Then the master who found you out flees under all she can carry, unless she
is already under your guns: within a quarter mile (two and a half cables), your guns run out
and bearing on her. Then he strikes. Where she flees:

- **Under the gun-brig's guns,** a cable and a half beyond her on her far side from you, moving
  round her as you move, but only before the fighting begins. She goes there if the brig is nearer
  to her than to you, nearer to her than the fog is, and her way there passes no nearer than four
  cables to you.
- **Otherwise the fog bank** to the east-north-east, keeping away from you: if you lie across her
  way, she steers to pass you no nearer than four cables.
- **She gives up the brig's protection** for the fog when an escort strikes, or when you come
  across her way before she gets there.
- **Once the guns open** between you and an escort (the first shot either way), every merchant
  within five miles that has not struck runs for the fog, one under the brig's guns too, and one
  who took you for a friend knows better. The officer of the watch says "She has heard the guns",
  and the god view "running for the fog, the guns heard". She still strikes if you overhaul her
  under your guns.

Until something alarms them, the merchant masters are gathering the convoy: each makes for the
gun-brig and takes his place in the line astern of her, beating up to her if he must (a French
master who left his convoy could be sent to the galleys). Under French colours, a merchant nearer
to you than to the gun-brig, and within two and a half miles, takes you for a French warship close
at hand and comes to you instead, to sail in line astern of you. Your master will remark on it.
Haul the French colours down, and she goes back to the brig. Each master has a character of his
own, drawn for each game: some are timid, some stubborn. The god view shows each master's
character and how sure he is that you are French.

## False colours

Showing another nation's colours to close an enemy was a lawful ruse of war, provided a ship
hoisted her own before she fired a gun. Firing under false colours was perfidy. If you order the
guns to fire while French colours fly, the first lieutenant asks first:

    First lieutenant: We're under French colours, sir. To fire under them is a ruse no court
    will pardon. Shall I hoist our own colours first?

`yes` hoists your own and fires as you ordered. `no` fires under the French colours. He asks
once in ten minutes. If a gun of yours is fired under false colours, it is known: the Admiral
supersedes you at the day's end, whatever else you did.

Showing no colours at all is no better. With the French in sight and no colours flying, he asks the
same before the guns fire ("We're showing no colours, sir. We must show our own before we fire a
gun."), and a gun fired that way is treated as one fired under French colours.

## Disguise

French colours get you close, but not under a merchant's guns. His master sees through your build
and crowded deck as you close: an ordinary master at about half a mile (between four and six
cables, by his own eye), a timid one a cable further off, a stubborn one never, and within hail
any other sees you plain. Most masters find you out and run before you are within a quarter mile,
where they would strike, so a chase follows. A disguise brings him nearer before he sees through
you, and the chase is shorter. It works on the merchants only: an escort's officers see through
you within three cables whatever you do.

- **Wave and cheer** (`have the people wave and cheer`, `give her a cheer`, `cheer them again`):
  the people line the rail and cheer for about a minute, then the first lieutenant sends them back
  to their work ("That'll do, lads: back to your work."). Seen within seven cables, a cheer brings
  an ordinary master a cable nearer before he sees through you (a timid master half a cable). Each
  cheer after it, in the same approach, is worth half the one before. Cheer before he knows you:
  at seven cables it is in time for any master. Not again within a quarter of an hour. It brings
  up any people you sent below. Under our own colours, or none, the first lieutenant will not:
  "They can see our own colours." With `--nerve`, at quarters, "give them a cheer" is instead the
  cheer that steadies your own people.
- **Send the people below** (`send the people below`): all but a dozen hands go below, and she
  shows no more men than a merchantman. Wherever he can make out your people, he sees through you
  at about three cables, not five. The cost: the sails take about three times as long to work, and no gun is worked.
  `up the people` or beating to quarters brings them up. If you order quarters quietly while they
  are below, the first lieutenant asks first, since it shows every man of them.
- **Hail her in French** (`hail her in french`): an officer who has French hails every friendly
  merchant within hail. Mr Lisle speaks it like a Frenchman: for ten minutes the master takes you
  for a friend, even within hail. An officer with poor French gives
  you away about one time in three. With no one aboard who has it, or Mr Lisle away in a boat:
  "None of us has the French for it, sir."
- **A slack ship** (`look like a slack ship`): the master's standing order. No topgallants or
  studding sails, and a coaster's careless trim. He sees through you at about four cables, not
  five, and she loses about a tenth of her speed. It holds the master's own sail work too: closing a vessel or
  keeping station he sets no topgallants or studding sails. Only your own order ends it (all
  sail, carrying sail, or setting a topgallant), and the master says so.
- `belay the disguise` ends all of it. While the people are below or she is slack, `status` says so.

Where an ordinary master sees through you, closing him at two knots (on average; his eye is his
own): with no disguise, at five cables; a cheer begun at seven, four; a slack ship, about four;
the people below, about three; both, about two and a half; both and a cheer, about a cable and a
half, within hail. A timid master sees each about a cable further off, and half a cable nearer for
a cheer. The people below mean no gun is worked, so to take him you must still bring them up. The
hail's worth is within hail, where nothing else holds.

With the ship's company in action (`--nerve`), men below for a disguise are not counted as men
who ran.

## Taking prizes

To ask whether a vessel has struck, say "has the Vigilante struck?" (or "has she struck?", for the
vessel just named or the guns' target; also "has she surrendered?", "has she given up?", "has she
hauled down her colours?", "is she ours?"). The officer of the watch answers by what is seen: "Yes,
sir: Vigilante has struck.", "Yes, sir: Vigilante is our prize.", "No, sir: her colours are still
flying." (or "she shows none"). Out of sight, she is told as she was: "Vigilante had struck when
last seen, sir."

Every answer about a ship that has struck says so first: "what do you make of the Vigilante?" is
answered "Vigilante has struck, sir. She bears ...". Her mark on deck, her pencil on the chart and
her label in the god view add "struck" (or "prize") after her name: "B, the chasse-marée · struck".

After her state, and before her bearing, the master says what she last fired, if she has fired in
your sight or hearing: "She fired her larboard broadside forty seconds ago, sir: chain, at our
rigging." Only what your people could tell: the guns by her smoke, the shot by its sound and what
it did, her aim by where it fell ("at our hull", "falling short of us", "at the Marie-Jeanne").
Where nobody saw it land: "She fired a minute ago, sir; I couldn't see at what." After ten quiet
minutes: "She has not fired these ten minutes, sir." "How is she firing?" and "what is she firing
at?" ask the same, and a study of her through the glass adds a line: "chain, high, 40 s ago".

A merchant strikes (hauls down her colours) when she is under your guns: within a quarter mile
(two and a half cables) of you, with your guns run out and bearing on her, whether she has just found you out or you have
overhauled her as she runs. A shot of yours falling close by her may make her strike, a [warning
shot](gunnery.md#the-warning-shot) across her bows above all, as a master weighs it:

- **A timid master** strikes at the first shot that falls near him.
- **An ordinary master** strikes one time in two at the first shot near him, and about five
  times in six at a second, or at a hit.
- **A stubborn master** does not strike for a shot that misses, only for a hit.
- **Any master** strikes when your broadside falls about him, or when he is hit within musket
  shot.
- **The odds shift.** Each master is likelier to strike, by about one chance in five, when you
  are plainly faster and within a quarter of a mile. He is less likely by the same, when an
  escort is fighting within a mile of him or the fog is within half a mile.

Ask "what vessels are in sight?" (or "where are the merchants?") and the master names each vessel the
deck can see, how she bears and how far off, and whether she has struck, is our prize, or is one of
our boats; then those lost to sight (in fog, or run out of sight) and those that have escaped, in
sight or not (an escaped vessel is not listed as in sight). A vessel close aboard is said to be so. A
merchant made out as lug-rigged is "the lug-rigged sail" until her kind or her name is known, never
"the lugger": that is the armed lugger, the Furet. A prize is "our prize" though she
struck first. Our boats, the jolly boat as well as the cutter, are known by name the moment they are
in the water, and are never reported as a strange sail. Ask "how many prizes have we?" and the first lieutenant names your
prizes and what has struck and is not yet boarded.

The first lieutenant tells you when she strikes. Struck, she is yours when your boat puts a prize
crew aboard her: "send the cutter to take possession of the Marie-Jeanne", or "take possession of
her" when only one vessel has struck. Her name may come with or without "the", after her kind ("the
ship Marie-Jeanne", "the brig"), or her kind alone when she is the only one of it in sight or
known ("make for the gun-brig"; "the lugger" names none while the chasse-marées are lugger-rigged), and a boarding party, a party or a prize crew sent "in the cutter" or
"in a boat" is the same order: "send a boarding party in the cutter to take possession of the
Marie-Jeanne".

A merchant that has struck is not yours until you take possession, and her master knows it. Leave her
with no English vessel within three quarters of a mile (your sloop, a boat of yours, or a prize with your
prize crew aboard) for two minutes, and he weighs running: a timid master about one time in four, an
ordinary one in two, a stubborn one three in four, and again every ten minutes while she is left. So
prizes lying together guard each other. As you draw out to six cables from her, the first lieutenant
warns you once: "The Marie-Jeanne is not yet ours, sir; if we leave her she may make sail." If she
runs, the lookout calls it: "The Marie-Jeanne is making sail, sir! She has struck and is running."
She runs as any merchant does, for the gun-brig or the fog. You may fire on her without the first
lieutenant's question about your colours, for she knows what you are; she strikes again only when
you overhaul her under your guns, and is yours only when boarded, or she may run again. Your letter
says she made off. The escorts never do this: a warship that has struck stays struck.

A vessel that has struck and lies ten minutes within two miles with no boat on its way to her, and
your own colours flying, the first lieutenant reminds you of, and again each hour she lies there:
"The Marie-Jeanne has struck, sir, and lies a cable off: shall I send the cutter?" Yes sends it.
He names a boat with men enough for her, the nearest if there are two: three men hold a small merchant, five a man-of-war,
and the jolly boat carries only three. If the cutter is away he says where she lies, and asks whether to signal her.
No leaves her: "She'll keep: I'll have an eye on her." With an escort still fighting you within two
miles he asks "...shall I send the cutter, or will she keep till the Vigilante's dealt with?"; no
then waits on the fight, and he asks again once that escort is beaten, has struck, or is no longer
within two miles. Left unanswered, the offer gives way to a question of the fight (a danger, or harm
to her) and is asked again once you have answered that ([officers.md](officers.md)). If
nothing of the convoy has been seen for an hour, he says so, and again each hour more, and offers to
steer for where the last of it was seen: "Nothing has been seen of the convoy this hour, sir. Shall we
steer south-east, sir?" If the wind won't let her lie that
course he offers the nearest she can lie, and says so.

- **The boat.** On the booms, the cutter is hoisted out first. She is swayed out ready and lowered
  only once the way is off the sloop, so that she is not stove against the side ("We've two and a
  half knots of way on, sir: I'll lower her when it is off the ship."). Manned, she casts off and
  goes to the vessel named, and to nothing else. When the vessel lies within four cables and too near
  the wind for the boat to fetch under sail (within about 50 degrees of it), she does not make sail
  at all: her crew pull for the prize under oars, the cutter at about three knots, the jolly boat
  two and a half, less pulling into a fresh breeze (`status`: "The cutter is pulling for the
  Sainte-Anne"). She is shoved off our side first and pulls out off the lee quarter until she is
  clear, then turns for the prize: with the prize to windward the ship lies between them. Off the
  wind she sails, sheering off your side until twenty metres of water lie between you, and then
  turns for the prize at once.
- **A second prize.** Named while the cutter is being hoisted out for the first, or is on her way to
  it, she goes on to the second when she has put her first prize crew aboard, if she has men for two
  ("Aye aye, sir. The cutter is being hoisted out for the Marie-Jeanne: when Mr Lisle has put a prize
  crew aboard her, he'll go on to the Deux Frères.").
- **A boat left behind.** A boat afloat a mile or more off at the day's end, with no prize of yours,
  is abandoned; one in tow of a prize that is retaken is taken with her. The letter says so, and your
  papers list her as lost until she is made good.
- **The boat keeps clear of the ships.** A vessel under way that lies across her path, the sloop
  among them, she passes astern of: she bears away out and aft until the ship has drawn ahead, then
  crosses her wake. She crosses ahead of a vessel making way only a cable or more ahead of her. So
  you may get under way and steer as you please once she has cast off: she will not race you for
  your bow. A vessel lying still she passes on whichever side is nearer her way.
- **Possession.** Mr Lisle, the second lieutenant, takes her alongside the prize's lee side and
  puts a prize crew aboard: "Marie-Jeanne is ours, sir. Mr Lisle has put three men aboard her, and our
  colours fly over hers." The prize lies to under her prize crew. A merchant of the chasse-marée's size
  or smaller takes three men; a man-of-war taken, or a larger merchant, five.
- **Which boat the first lieutenant names.** When a merchant strikes he says which boat to send:
  "Sainte-Anne has struck, sir! Send the jolly boat, and the master's mate will take possession of
  her." He names the cutter, under Mr Lisle, when she is free. A boat in tow of a prize, or with no
  prize crew left in her, is not named. With every boat away he says to lay her aboard.
- **The cutter sent ahead of the strike.** Before a merchant strikes, `send the cutter to lie by
  the Sainte-Anne` puts the cutter a cable off her, on your side, to board her the moment she
  strikes; `signal the cutter to pull west six cables` places her by course and distance. Both go
  by flags, or by hail within a cable ([Signals](signals.md)).
- **A second prize waits for your signal.** The cutter lies by her first prize. Give the same
  order for another struck vessel, and the signal is made: the cutter's pendant over 80, "take
  possession of the vessel indicated", at the main. Mr Lisle answers it when he has read it and
  goes to her. Only the boat it is made to answers it, and if she cannot read it the signal midshipman
  names her, not another boat. While she lies by her prize, `status` says "The cutter is lying by the
  Marie-Jeanne"; if the prize has sailed off under her standing orders, it says how far off she is. The boat's ten men make two prize crews of three for the
  merchants and keep four to pull her home. Sent to another prize with none left in her, the first lieutenant offers
  to recall her for more men. When a prize crew would leave fewer than four in her, the rest go too and nobody is left
  to sail her: Mr Lisle takes the empty cutter in tow astern of his prize, and she answers no signal
  (`status`: "The cutter is in tow astern of the Deux Frères"). To get her back, lay the sloop
  within a cable of that prize with the way off both (heave to by her, or signal her to close),
  then "recall the cutter" (or "recover", "collect", "get the cutter back", "hoist in the
  cutter"): the prize crew veer her down on her painter, we take her line and haul her alongside,
  and she can be hoisted in. Farther off, the first lieutenant says what is wanted.
- **Laying her aboard, with no boat.** "Lay the Marie-Jeanne aboard" (or "lay her aboard") takes a
  struck vessel from the sloop herself. Under any colours but your own the first lieutenant first asks
  to hoist them; yes hoists them and gives the order. The master has her hailed to put the wind on her
  quarter under her fore lug and mizzen and steer the course nearer yours, so that she has way and a
  steady head; at bare poles her head wanders and he could not range up on her. He lays the sloop on
  her weather side as he would the hoy. Alongside, the first lieutenant has the grapnels away of
  himself ("Alongside her, sir: grapnels away!"); hauled taut and lashed, Mr Lisle goes across with
  her prize crew (or, with Mr Lisle away in the cutter, the master's mate; with both away, a midshipman), she is taken under your colours, and the lines are cast off. Her prize crew take in her
  sail and lie to, and she goes on as any prize. If she draws out of reach before she is lashed, the
  men leave off after two throws and begin again when the master has her alongside.
- **An escort is not laid aboard** until she has struck: "Board her, sir? She's fighting yet, and the
  boarders' work is for another day: make her strike first." A merchant who has not struck: "Bring
  her to first, and we'll lay her aboard."
- **The jolly boat.** Name her ("send the jolly boat to the Sainte-Anne") and she goes as the cutter
  does, under the master's mate. She is slower and carries one prize crew of three, so with it
  aboard her prize she is taken in tow at once.
- **Only a vessel that has struck.** "Deux Frères has not struck, sir. A boat cannot catch a
  vessel under sail."
- **Under your own colours.** She struck to a King's ship, so she is taken only under your own
  colours. If she strikes while you show French colours, or none, the first lieutenant says so and
  asks "Shall I hoist them?"; an order to take possession under them is answered the same way, and
  a yes hoists ours and sends the boat.
- **Her own boat.** Within a cable, hail a struck vessel to send her own boat: "hail the Vigilante
  to send her boat", "order her to send her captain across", "have her send a boat". Her people
  lower it and pull across with her captain (a merchant's master) and his papers; five of your men
  under the officer free to go (Mr Lisle, else the master's mate, else a midshipman) go back in it,
  and she is yours under your colours, in about seven minutes at half a cable. You see her boat on
  the water (and in the god view), lying at her side while it is lowered, pulled across to some
  thirty metres off your lee quarter, there half a minute while her captain comes up your side and
  your men go down into it, and pulled back. The officer of the watch says each as it comes, without
  stopping the clock: "The Vigilante's getting her boat in the water, sir.", "Her boat's pulling
  across, sir.", "Her boat's alongside, sir: her captain's coming up the side with his papers.", "Mr
  Lisle is away to her with five men." (three to a merchant). Status says where it is ("the Vigilante's boat:
  alongside"). Then: "Vigilante is ours, sir. Mr Lisle has gone across in her own boat with five men, and our
  colours fly over hers. Her captain is aboard us with his papers, a prisoner." Further off: "She's
  beyond hail, sir: we must close her first", and the master offers to close her to half a cable. While
  he closes her, the first lieutenant asks nothing more about hailing until she is within hail.
- **No boat to send.** With every boat that can carry a prize crew away, the first lieutenant offers
  it when a vessel strikes: "We've no boat to send, sir, but her people can do the pulling. Shall we
  hail the Vigilante to send her boat across, with her captain and his papers?" He offers it too when
  you order her taken, boarded or laid aboard, or a boat put in the water, and when you ask "where
  are our boats?" ("what boat is on board"), which he answers boat by boat: "The cutter is in tow of
  the Deux Frères with Mr Lisle, and the jolly boat in tow of the Furet. The launch is aboard, kept for
  the anchors."
- **"Board the Vigilante"**, said of a vessel that has struck, is taking possession of her: the boat
  free to go is sent, or, with none, the offer of her own.
- **Laid aboard**, a struck vessel is hailed to keep way on so that the master can range up on her, and
  he says so: "I've hailed her to keep way on under her topsails, sir, steering NE, so we can range up
  on her. She's struck, and doing as she's bid." With no boat of ours to send, the first lieutenant
  then offers her own boat instead.
- **No enemy obeys you.** A vessel that has not struck, or has been retaken, honours no hail, signal
  or order of yours, and never lies to be boarded: "Furet has not struck, sir: she'll send no boat at
  our bidding."
- "Away the cutter", in this level, asks which vessel she is to go to, and names those that have
  struck: "Which of them, sir: the Marie-Jeanne or the Deux Frères?" A vessel he does not know he
  says so: "I don't know a vessel called the Belle Poule, sir. The Marie-Jeanne and the Deux Frères
  have struck to us."

**Real damage.** There are no umpires aboard: this is a King's ship against the enemy. A ball does
what it does in the sham fight (men struck, guns dismounted, sails and rigging cut, shot below the
water), and the harm acts at once. But nobody rules on it. You hear of your own damage from the
officer whose matter it is, when he would know it:
- **At once,** what you can see from the quarterdeck: the master tells you of sails holed or shot
  away, a mast shot away, the wheel; the boatswain of a stay cut, and of braces and sheets cut (the
  first at once, and those cut after it gathered into one report two or three minutes on: "The running
  rigging is much cut, sir: the main braces and the jib sheets. My mates are at it."); the first
  lieutenant of a gun dismounted. The *Pelican* is flush-decked, so every gun is in your sight.
  (In a frigate, a main-deck gun under the quarterdeck or forecastle comes by messenger, in a minute
  or so.)
- **In some minutes,** what the carpenter finds on his rounds of the wings: shot holes below the
  water, which he plugs, and a mast struck but standing, aloft or below decks by a ball through her
  side. He tells a mast only when a ball has taken a twentieth of its strength or more, or the strikes
  together have brought it to a worse state; a grape ball is not worth his telling. He says what it
  has left: "struck, sir: no great harm", "wounded, sir. She'll stand if we spare her", "badly wounded,
  sir: she'll not bear much sail on it. She wants fishing", or "tottering, sir: we must fish it, or get
  the sail off it".
- **Men struck** are killed or wounded, about one in four killed. Nobody counts them in action: the
  dead go over the side and the wounded are carried below. When several go down together the first
  lieutenant says so ("Several men down at the guns, sir"). When no harm has come for five minutes and
  no armed enemy lies within her guns' reach of you, the action is over, and the surgeon gives his
  count: "Two killed, sir, and five wounded." Ask "how many men have we lost?" at any time: in action
  the first lieutenant gives his rough word, or the surgeon's last count and whether more are down
  since; after it the surgeon his count. `warn the surgeon` has him told to be ready, and you hear how he
  stands; at quarters his place is below already, and it calls nobody else to quarters. Your letter to the Admiral gives the loss. Men struck in a boat of
  yours are in the count too, once it is known aboard: she is seen to be hit within two cables, or lies
  alongside again.
- **How she looks.** In the fight, with both ships at quarters, the first lieutenant says every ten
  minutes how the enemy looks from your deck: her sails shot away or split, masts gone, her fire
  slackening, low in the water, men seen falling on her deck within two cables. Within three cables
  he makes out more: "we've hulled her" (or "we're hulling her again and again"; "her side scored
  where shot glanced off" while no ball has gone in), holes in her canvas or her canvas full of holes, a mast struck, her rigging cut about. A mast he names by the
  grade your carpenter would give it ("a shot in her foremast", "her foremast looks wounded", "her
  mainmast badly wounded: it's working", "her mizzen tottering"), and only for a ball that took a
  twentieth of its strength or worsened its grade: a graze, or grape, shows nothing. Otherwise she shows no
  harm he can see. Your own glass (`study the brig harm`) tells the same. It never stops the game. The
  officer of the watch and the first lieutenant do not both tell you her fire is slackening within five
  minutes.
- **The damage report.** Say "damage report" (or "what's our damage?", "what repairs are in hand?")
  and each officer whose matter it is reports all the harm he knows of and the work in hand, one line
  each: the first lieutenant the men and the guns dismounted; the boatswain the braces and stays cut,
  which his mates are knotting and how long it will take, and the wheel; the carpenter the shot holes
  (plugged, being plugged, or out of his reach), the well at its last sounding, the men at the pumps
  and the masts wounded; the master the sails shot away, split or holed, the new ones being bent, the
  sailmaker's mending, and any sail he holds in or sets to keep her in balance. Each knows only what he
  has found: a gun dismounted a moment ago, or a hole the carpenter has not yet come to, is not in it.
  With the umpires (the sham fight) it gives everything they have ruled. Each matter is told as it
  stands: a mast being fished says who is at it and how long until it is done ("The mainmast is
  badly wounded: my crew are fishing it with twelve men, about twenty minutes more"), and
  a fished mast says so, and that she may carry her full sail again ("The mainmast is fished:
  she'll carry her full sail again in a breeze, though she's weaker than she was"). Until a wounded
  mast is fished, the master spares it: in the sail he chooses, he carries nothing that would
  strain her spars past half of what they would bear sound. In light airs that is all her sail;
  in a breeze he shortens sail and says it is to spare the wounded mast. Your own sail orders
  are yours. The same for
  a sail being fothered over the leak, the hands lent the boatswain, and the sails being mended or bent.
- **The work in hand.** Ask the first lieutenant "what work is in hand?" (or "what are the hands
  doing?", "is a crew fishing the mainmast?", "how is the fishing going?", "how long until the
  mainmast is fished?") and he tells you every party at work, its men, where they came from and the
  time left: "Twelve men are fishing the mainmast with the carpenter's crew, of the hands to spare:
  about twenty minutes more, sir. Eight men are at the pumps, from the sail trimmers." A question about
  one job is answered first, or he says why nobody is at it ("Nobody is fishing the mainmast, sir: it
  wants fishing, and twelve men would do it in forty minutes"). The boatswain's mates at the rigging
  and the sailmaker at his bench are told too. Ordered to "fish the mainmast" again while they are at
  it, he says "They're at it already, sir: about ten minutes more."
- **Men back to the guns.** "Send men back to the guns" (or "shift work crews back to the starboard
  guns", "put men on the guns") has the first lieutenant recall the repair parties until the gun
  crews of that side, or of both, have their men. He takes first the parties that hold men from the
  crews that are short, then the least pressing work: hands lent to the sailmaker or the boatswain,
  then fishing a mast, then fothering. The pumps are left; "secure the pumps" sends their men back.
  A sail being bent is the topmen's work and frees no one for the guns. "Aye aye, sir: the twelve men
  fishing the mainmast back to the guns. That work stands till you order it again." Work that stands
  waits, its time not running; while she stays at quarters he does not offer it again, and ordering
  it ("fish the mainmast") sends men to it once more, to go on from where it stood.
- **Water.** A shot below the water, or near it when she heels toward it, lets the sea in. The
  carpenter plugs each hole he finds, but about one in four lies where he cannot come at it. His mate
  sounds the well every ten minutes in action: "Two feet three inches in the well, sir, and gaining."
  Gaining is two inches or more since the last sounding, rising slowly one, holding steady none.
  Fifteen inches is a dry ship. The water's weight makes her slower and slower on her helm. Ask
  "sound the well" (or "how much water is in the hold?") at any time. An enemy with six feet in her
  hold is disabled, and strikes.
- **The pumps.** The sloop has two chain pumps. A chain pump needs two men to work at all; four
  give its full rate, and up to eight can get at its handles. Kept going for an hour, two pumps with
  four men each take out about 108 tons, enough for about three open shot holes a foot under. The men
  stay at their quarters until you order otherwise. When a sounding finds the water gaining, the
  carpenter asks for men, and the first lieutenant puts it to you: "The carpenter's asking for men at
  the pumps, sir: two feet three inches in the well and gaining. Shall I send him the hands to
  spare?" He asks again at each sounding while it keeps rising. You may also say "man the pumps",
  "put ten men on the pumps", "get some men on the pumps", "send the idlers to the pumps" (the idlers first, the cook and his mates, the cooper and
  the servants, four in the sloop, then the hands to spare; he says which went), "send the
  waisters to the pumps" (the sail trimmers: her sail work is slower), "put four men on the pumps
  from the guns" or "secure the pumps". Not at quarters, the watch pumps and nothing else changes.
  Beat to quarters after that and they go on pumping, but each of them had a station and is missed from it: the hands to spare make it up first,
  then the sail trimmers she can spare, then the after guns, and the first lieutenant tells you if the guns are the shorter for it. It is the same with
  a boat away and a prize crew in a prize.
  A number above the men already at the pumps is the number in all; a number no more than are there
  is that many more. Either way he says the total: "Four more men to the pumps, aye aye, sir, from
  the sail trimmers: twelve in all."
  At quarters, with no station named, the men come from the hands to spare first, then from the sail
  trimmers she can spare. When those are all at work the first lieutenant asks before he thins the
  guns: "The hands to spare are all at work, sir. Shall I take four from the after guns' crews? The
  idlers would make up their crews." Past the idlers he names the pairs it would leave without a
  crew. "From the guns" takes them at once, and the idlers make the crews up as far as they go. He
  takes men above each crew's working half first, so a gun is worked slower before any falls silent;
  a crew below half cannot work its guns. One crew works each pair of guns, larboard and starboard,
  so "from the starboard guns" is answered: "The starboard guns have no crews of their own, sir: one
  crew works each pair", and the men come as above.
- **Repairs by order.** The carpenter plugs and the boatswain's mates knot of themselves; men go to
  other work only when you order it.
  - Ask after the work, and whoever's it is answers: "plug the shot holes" (the carpenter: "I'm
    plugging them as I find them, sir: two plugged, one I can't come at"), "repair the rigging" (the
    boatswain), "repair the sails" (the sailmaker), "repair the damage" (each of them).
  - "Fother the leak": a sail is drawn under her bottom over the holes the carpenter cannot come at,
    by twelve men in twenty minutes. After it those holes let in a quarter of their water.
  - "Fish the mainmast" (or the foremast, a topmast): a wounded mast is fished with spars and lashings
    by the carpenter's crew and twelve men, in forty minutes for a lower mast and twenty for a
    topmast. Fished, it has back half of the strength it lost. A mast is fished once. The first
    lieutenant offers men for it only once it has lost a fifth of its strength. Until it is fished,
    the master sets nothing above that mast's topsail and no studding sail from it, whatever sail
    he chooses himself ("all the sail she can carry", keeping a speed or a station).
  - The men: at quarters the hands to spare come first, a third of the sail trimmers, and nobody is
    missed; then the sail trimmers she can spare, down to half of them, and she is slower in stays.
    If those are too few, nobody is sent yet: the first lieutenant asks first, "Fother the leak, sir:
    the hands to spare are all at work. Shall I take twelve from the after guns' crews?", naming any
    pair of guns it would leave without a crew. Yes, or "fother the leak with men from the guns",
    takes them from the guns; "fother the leak with the idlers" sends the idlers first, then the hands
    to spare. Not at quarters, the watch does it. Done, they go back.
  - The boatswain's mates knot the cut braces, sheets and stays one at a time. With two or more
    waiting he asks for six hands, and with them the work goes twice as fast. They go back when the
    rigging is sound.
  - The sailmaker mends the sails sent down to him one at a time. With two or more waiting he asks,
    through the first lieutenant, for four hands: "The sailmaker asks for hands, sir: two sails sent
    down to him, and he works them one at a time. Shall I give him four of the watch?" With them his
    work goes twice as fast, and they go back when the last sail is done. "Repair the sails with four
    men" sends them unasked; "repair the rigging with six men" does the same for the boatswain.
  - The god view's damage panel lists the work in hand: each party and its men, with when the
    fothering or fishing is done, and the sails waiting on the sailmaker.
  - When a hole is out of his reach (asked after a sounding of the well, the pumps first: once they
    are manned or the water is not rising), or a mast is wounded, the carpenter begs for hands through the
    first lieutenant: "The carpenter begs for hands, sir: there's a shot hole below he can't come at.
    Shall I give him twelve of the hands to spare to fother it?" Yes sends them. He names whom he
    would send: the hands to spare, the sail trimmers with them, or the after guns' crews.
  - **Hauling off to refit.** With the rig badly cut (a quarter of an hour's work and more: new sails
    to bend, braces and stays to knot) and the enemy not pressing you (out of her reach, or opening the
    range beyond half of it), the first lieutenant suggests it: "The rigging's badly cut, sir, and she
    isn't pressing us. Shall we haul off and refit? About forty minutes hove to." Yes, or "haul off and
    refit", hands the ship to the master. He stands away with the enemy astern (never closer to the
    wind than close-hauled) until she is half as far again out of the enemy's reach, heaves to, bends
    every split sail that has a spare, and the boatswain knots the rigging, all a fifth quicker lying
    to. The whole company turns to the work, the guns' crews with the topmen, so it goes at a full
    company's pace however many sail trimmers are lost. "She's refitted, sir." If the work is done before
    she is clear he says so and stands on ("Still standing away from her"). Any order of the helm or the
    sails ends it. In the period it took about an hour (*Constitution* after *Java*, *Endymion*), the
    standing away included. The ship is his until then: "who has the con?"
    and "what are your intentions?" say what he is about. If an enemy comes within her reach of you while
    he lies to, he says so and asks "Shall I stand away out of her reach?"; if she follows him for five
    minutes as he stands away, he tells you he will not get clear of her to refit while she does, and the
    choice to fight or go on is yours.
  - **An enemy presses you** when you are within the reach of her long guns and she is closing, within
    half that reach, or firing on you. The enemy's captains judge the same way: a French captain badly
    cut aloft and not pressed hauls off out of your reach, heaves to and refits, and bends a split sail
    at quarters only when nobody presses him. Close him or fire on him and he fights again at once.
- `status` lists the damage reported so far (never what nobody has told you) and how long since the
  last report, and the parties at work with their time left ("Work: twelve men fishing the mainmast,
  twenty minutes more; eight men at the pumps.").
- **Of the enemy** you hear only what your officers can see of her, within two miles and in sight
  from the deck: the master tells you when a sail or a mast of hers is shot away ("The Vigilante's
  fore topsail is shot away, sir!") and when she lies low in the water and sluggish; the first
  lieutenant when her fire slackens as her guns are dismounted, at a third of them and again at two
  thirds. Harm done out of sight is told when she is near enough to make out. Never her killed and
  wounded.

An escort's captain decides for himself when to strike, from what his own officers have told him
of his damage (with the same delays as yours), not from the truth. His men are the exception: he knows of every man down on his own
deck within two minutes, whether they fall together or one at a time. He starts from the sham fight's
umpires (a third of his men down, or half a side's guns dismounted) and is moved by his temper: the
gun-brig's eager captain holds on to about two men in five, the lugger's careful one gives in a
little sooner, and either gives in sooner once his consort has struck. Disabled, by six feet of
water in her hold or unmanageable (no wheel and two masts' braces cut), she strikes whatever her
captain's temper. "Vigilante has struck her colours,
sir! Cease firing!" Her colours come down, your guns cease firing on her, and she lies to under bare
poles: she is a prize, taken in the same way as a merchant. Struck, she stays struck: if she struck
while she still took you for a friend and learns the truth after, she does not hoist her colours
again, clear for action or fire, and the gun-brig struck makes no signal to her convoy but "every
man for himself". Your own ship is never ruled beaten:
striking is yours, and not an order the game reads.

**The brig's signals to her convoy.** The gun-brig is the convoy's commodore. Once she knows you
for an enemy she signals "close on me"; when the lugger is beaten, "make for the fog"; as she
strikes, "every man for himself". Your lookout reports each hoist ("Deck there! Vigilante has made
a signal to her convoy!"), but you have no French signal book: what it meant is seen in what the
merchants do. Each master who sees a signal obeys it three times in four. Told to close on her, he
makes for her even where his own judgement would have him run; told to make for the fog, he runs,
or stays under her guns if he does not obey.

**The private signal.** While she takes you for a friend, the gun-brig may test you with the private
signal: the secret recognition signal of the day, which a French ship answers from the same secret
book. She makes it once, when you close within a mile of her or of a merchant in her care under
French colours or none. The signal midshipman tells you what it is. You have no answer ("answer it"
gets you only his regrets). With no answer seen in three minutes she knows you for an enemy, clears
for action and calls her convoy to her, and every master who can see her flags trusts your colours
half as much.

Ask "what can we answer?" and the first lieutenant says as much, and what may be done instead.

A stranger may be spoken to as well. "Hail her" tells you whether she is within hail, and what may be said to her. "Ask her to show
her flag" tells you what colours she shows; if she shows none, all you have to ask it with is your own colours and a gun to leeward.

You can gain time, as a disguised ship would, by looking like a friend making a poor job of it. Say
it in your own words; the plain ones are:
- **Wrong flags, slowly** ("run up a wrong signal slowly"): about a minute and a half.
- **A fouled halyard** ("foul the signal halyards"): the hoist jams half-way; about two minutes.
- **Up and down** ("hoist and lower some flags"): about a minute.
- **"Gain time"** alone: the signal midshipman uses the next ruse he has not tried.
- **A gun to leeward** ("fire a gun to leeward"): the period's sign of friendship, fired with no
  shot by the gunner (in a minute, or at once at quarters). Under French colours it buys about a
  minute, by the same rules as the flags, and raises no flags of ours.

A gun to leeward under French colours with no challenge flying tells the French nothing. A gun to
windward was a challenge: it is heard as any gun, and every French vessel within hearing knows you
for an enemy. So is a gun to leeward under your own colours, or none. Neither is firing in the sense
of the rule of colours: no shot is fired.

A ruse used again buys half as much. The first cannot fail, but each after it may be seen through.
Then it buys nothing, the signal midshipman says so, and no later ruse buys more: she keeps to the
time the earlier ruses bought. No more than five minutes can be had in all. The
time bought is for closing her, or a merchant, before the convoy is warned.

**Holding fire.** A gun does not fire while a vessel it must not hit lies in its line of fire:
nearer than the target, or no more than two cables beyond her, close enough to the line that a shot
might strike her. Your guns hold for your own boats and your prizes; a French gun holds for any
French vessel, struck or taken or not. The first lieutenant says so once ("The guns are holding,
sir: Marie-Jeanne is in the line of fire.") and again when the line clears ("The line is clear,
sir: the guns are firing."). So a merchant between you and the gun-brig shelters you from her
guns, and the escorts must work round for a clear line.

To lay the guns on a vessel, name her: `fire at the Vigilante as they bear`. With none named and
none laid on, the first lieutenant asks which.

### Prizes retaken

An escort that is still fighting may go for one of your prizes rather than for you.
- **When:** she knows you an enemy, she is not beaten, she is not pressing you, the prize lies much
  nearer her than you do (less than half as far), you are out of her long guns' reach, and the prize
  is out of yours. A prize under your guns is not tried for.
- **The lookout says so:** "The Vigilante's making for the Marie-Jeanne, sir: she means to retake
  her." She makes all sail and steers to cut the prize off.
- **She gives it up** when you come within three quarters of her guns' reach, or bring the prize
  within three quarters of your own, and turns to fight you.
- **Retaken:** once the escort has lain within two cables of the prize for two minutes, the prize crew
  of five yield, since they cannot fight her. "The Vigilante has retaken the Marie-Jeanne, sir: her prize
  crew are prisoners." The vessel is French again and runs from you, and she may be taken again.
- **The prize's own master** keeps two miles from any enemy by his standing orders. A chasse-marée
  under a prize crew is about as fast as the lugger and faster than the gun-brig, so she is mostly
  retaken when she is hove to or close to the escort already.
- **The letter** tells it: "I regret that the Marie-Jeanne, taken possession of, was retaken by the
  Vigilante, her prize crew being made prisoners."

## Signalling the prizes

A prize taken carries a prize master and his prize crew (three men in a merchant, five in a man-of-war), with written orders. His **standing orders** are
to keep two miles from the enemy: nearer than that to an armed French vessel he bears away from her,
and clear of her he lies to. A prize boarded from your own side does nothing while she is lashed to you; cast off, she carries out whatever she was last signalled to do as soon as she is clear, or these standing orders if nothing was.

Each prize is given a pendant of her own as she is taken. You name her by her name; the signal
midshipman hoists her pendant above the signal, or the Rendezvous flag for all the prizes at once.
The prize master knows these signals by heart, from his orders:
- **Heave to** (92): "signal the Marie-Jeanne to heave to". Her standing orders still hold: an armed
  enemy coming within two miles, she bears away from it, and lies to again once clear.
- **Close** (102): she makes for the sloop and lies within hail, inside three quarters of a cable:
  near enough to pass a hawser for a tow.
- **Follow me** (88, keep in my wake): two cables astern of the sloop.
- **A course and distance** (87, the compass quarter flag, and the miles under the number pendant):
  "signal the Deux Frères to steer west for three miles and heave to". The course goes to the nearest
  of the 32 points, and the signal midshipman says so when that is not the course you gave. With no
  distance, three miles. At the end she heaves to.
- **Sail to port** (76 and the port's number): Plymouth, Falmouth or Portsmouth; Plymouth if you name
  none. Once she is hull down, about six miles from the sloop, she is sent in. She arrives: recapture
  is not modelled. A prize sent in still counts as taken.
- **Keep distance from a vessel**, friend or enemy (a private signal in his orders, the vessel denoted
  by her pendant if she is ours, or by the quarter flag of her bearing): "order the Marie-Jeanne to keep
  two miles from the Vigilante". With no distance, one mile.
- **Annul**: "signal the prizes to annul that signal". She goes back to what she did before it.

Steps join with "and" or "then". A new signal to a prize replaces one still flying. The prize
master notices the hoist and reads it with his glass, as the cutter's officer does, and answers with
the British jack at the main: "The Marie-Jeanne answers, sir: our jack at her main." If she is too far
off, or our flags blow end-on toward her, the signal midshipman says why after a minute and a half.
A vessel that is not our prize is not ours to signal. One that has struck to you but has no prize
crew of yours in her has no one to read it: "The Marie-Jeanne has no prize crew in her, sir: there is
no one to answer our signal." Within a cable of a prize no flag goes up: the first lieutenant says
"Hailing the Deux Frères, sir", the officer of the watch hails her ("Deux Frères ahoy! Keep in our
wake!"), and she does it at once. The god view writes each prize's pendant and orders under her.

## Struck down (with `--nerve`)

The ship's company in action is still being built, and is off unless you start the level with
`npm start first-command -- --nerve`. With it on, in a real fight a man struck down near where you
stand on the quarterdeck may be you. You are wounded and carried below to the cockpit, out of the
fight for the rest of the day. You are never killed, and you are well again by the next mission,
as a captain in the novels of the period always is.

It is not common: about one first command in ten. When you fall the first lieutenant takes the deck
at once, for all to hear: "The captain's hit! Carry him below, handsomely there. I have the ship!
Stand to your guns!" That steadies the people: the shock of your fall is half what it would be,
unless the officers have fallen already.

In the cockpit you have neither the chart nor the tell-tale compass, and you cannot go on deck again:
the surgeon will not hear of it. The first lieutenant has the ship. He fights her by his own
judgement against the nearest enemy fighting you. When she strikes or breaks off he turns to the
next, and with none left he says so and waits for your orders.

Your orders still reach him, carried up by a midshipman: each is carried out about a minute after you
give it, and he tells you when it is. An order of yours for the ship stops him fighting her his own
way, so that he does not undo it; "fight her as you see fit" (or "use your discretion") hands the
fight back to him. Questions go up and come back the same way. Status, help and the clock answer at
once.

## The end of the day

The day ends when both escorts have struck and every merchant is taken or gone, or when the
fog comes down, six hours after daybreak.

**Once the day is a success you are told so, and may end it.** A success is one escort beaten and
a prize taken, or better. When it holds and no French man-of-war that has not struck is within half a
mile of you, the first lieutenant says: "The day's work may be counted a success, sir. Shall we
gather the prizes and make for the rendezvous, or is there more to be done?", and under it: "(The
level is complete. You may end it now, or play on for more.)" Yes ends the day; no, and you play on
for more, and he asks again in half an hour, then each hour. `status` says so while it holds. You are
not told how well the day went: the Admiral's answer to your letter says that.

**Once both escorts have struck you may end it yourself,** even with no prize taken. The merchants still running are
mopping up, and you need not chase them. `head to port` (or "make for port", "let's go home", "that will do for today", "gather
the prizes and make sail for home", "let the rest go") ends the day there: the sloop makes for
the rendezvous off Ushant with what prizes she has. The first lieutenant asks once, with what is left undone, for it cannot be taken back: "The Vigilante and the
Furet have struck, sir, and nobody of ours is in them. Shall we make for the rendezvous all the same?" Yes ends the day, and so does the order given again
([going home](orders.md#going-home)). It is judged as it stands: par with a prize
taken, and the merchants neither taken nor struck count as escaped. Before both escorts have
struck he says which has not ("The Furet has not struck, sir."), and the day goes on.

**With nothing left in sight you may end it too,** whoever has struck. When every vessel of the convoy that is not yours is lost to sight, you may look for
them, or go home: the first lieutenant asks whether to give up the search. The day is then judged as it would be when the fog comes down. `status` says so
while it holds. After an hour and a half with nothing seen he offers it himself: "Nothing has been seen of the convoy this hour and a half, sir. The Vigilante and the
Furet have not struck. We should have nothing to show the Admiral for the day, and there's time yet to look for them. Shall we give up the search, and make for the
rendezvous?" He offers it once. Tell him no and he does not ask again that day, unless one of them has been sighted since and lost again. If one of them comes in sight before you have answered, he says so, and the day goes on.

When both have
struck and no struck vessel is waiting for a boat, he offers it: "Both escorts have struck, sir,
and we have two prizes. Shall we gather them and make for the rendezvous off Ushant, and let the
rest go?" Tell him no and he asks again in half an hour, then each hour; the clock runs on
meanwhile. He does not offer it once every merchant is taken or gone: the day then ends of itself.
A struck escort within a mile of you, not boarded, is the first thing he names: "The Furet
lies under our lee, sir, struck and not boarded." `status` says when the day may be ended. **Quit** after both escorts have struck ends the
day the same way: the letter is written and the career goes on. Quit before then leaves the day
unfinished, and says so: the career waits at it. A struck escort still to be taken holds the day
open while she lies within two miles of you, for up to an hour after she struck, and for as long as
a boat, yours or hers, is on its way to her: so you may send the cutter, hail her to send her boat,
or lay her aboard. Leave her more than two miles astern and she is given up. Whatever is neither
taken nor struck by the fog is lost in it. Once the day is over, however it ended, time stands and no
orders are given: the reports may still be read, and quit leaves the level. Your clerk's letter to Admiral Sir Edmund Carrow is read out, from the log,
with the Admiral's answer. Par is both escorts beaten and one merchant taken. The letter says a prize
was sent in under a prize crew only if you signalled her to a port; the others are in company. It says
you exchanged fire only if your guns fired. With the umpires it gives the men they ruled out of action,
and says if they ruled the sloop beaten. A loss of a fifth of your people or more, the Admiral regrets.

**The escorts press a beaten or slack sloop.**
- **Beaten:** three in five of your people killed or wounded, six feet of water in the well, or the
  wheel gone with two masts' braces cut.
- **Slack:** your guns silent five minutes while you neither close an escort by a cable nor fire,
  with her inside the reach of your long guns (not the carronades'), and she has fired on you in those
  five minutes. Any gun of yours fired at anything counts as firing.
- Either way, an escort that knows you bears down whatever her odds. The first lieutenant warns you
  once for each: "The Vigilante's bearing down on us, sir: she means to board." Slack with your guns
  ordered to fire at her and none bearing, he says so: "no gun of ours has borne on her these five
  minutes, and she takes us for beaten."
- **Laid aboard.** Beaten, the escort nearest you comes to lay you aboard; the other keeps to the
  merchants. An eager captain comes at once; a careful one waits five minutes to see you are done.
  "The Vigilante's coming to lay us aboard, sir: her boarders are mustering in her waist." Far off,
  she chases you under all sail; within three cables she closes your side. Slack and not beaten, you
  are pressed but not boarded.
- **Taken:** beaten, with an escort within a cable of you for a minute, and her boarders mustered
  two and a half minutes since the first lieutenant's warning, the French board and the sloop is
  taken. The day ends there.
- **Repel boarders.** `prepare to repel boarders` (or `stand by to receive boarders`, `pikes and
  cutlasses`) musters your people at the side with pikes and cutlasses, the marines with them: "Repel
  boarders, aye aye, sir! Pikes and cutlasses to the side, and the marines with them." When her
  boarders muster the first lieutenant offers it: "The Vigilante's boarders are mustering, sir. Shall I
  call away the boarders and pikemen to repel them?" Mustered a minute or more before she comes within
  a cable, they hold her off three minutes in place of one; mustered later, two. That is time to fill
  away and get clear of her. Beating the retreat stands them down.
- **The letter** is written from a prison in Brest. On your exchange a court martial tries you for
  the loss of the sloop. If she fought (the enemy harmed by her guns, or a fifth of her people down),
  you are honourably acquitted, and the career goes on with the stain "lost his ship". If she was
  given up without a fight, you are dismissed the service and the career ends.

## Stood in for, in this first form

- The **career** is written at the day's end: a line in its record for each escort that struck
  and each vessel taken, the action in the Gazette at par, the Admiral's letter, and a stain on
  your name for firing under false colours or for the prize-hunter. Prize money is not reckoned
  yet ([Your career](career.md)).
- **Belief** is a few coded rules by distance and colours, not yet what each master can see by
  the captain's view (fog, haze, the masthead).
- **Men away.** The ten men of the boat and her prize crews are not yet missed at the guns.
- `status` ends with the count: prizes taken, vessels struck and not yet boarded, escorts
  struck, and the time until the fog comes down; once both escorts have struck, that you may make for
  port.
- **Damage:** the French do not man their pumps, and what they see of your harm does not move their
  resolve to fight on (`docs/design/real-damage.md`).
- The seed changes the wind and the escorts' characters, but not where the French lie.
