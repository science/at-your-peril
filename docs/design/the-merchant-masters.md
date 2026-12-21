# The Merchant Masters: a Decision Model for the Convoy's Merchantmen

A plan for how the master of each French merchantman in the first command decides what to do, from
the user's direction after playing the level (2026-12-10) and research into what such masters
actually did (`docs/references/merchant-masters.md`, 2026-12-10: SOURCED rules and ESTIMATE
figures, cited below as "research"). It replaces sections 1, 2 and 4
of `the-convoy-and-the-summons.md` (the convoy gathering, two merchants joining the sloop, the
surrender decision) and adds to its section 6 (the escorts turning hostile). The rest of that plan
stands: the warning shot, the cutter, the escorts covering the convoy, and holding fire.

Go-ahead: the user's ("build a plan for all this work, and then begin implementing it").

## The user's direction (2026-12-10)

1. Research what merchants would actually be likely to do, and build a decision model for their
   masters.
2. **Before English colours come up,** every merchant is trying to rendezvous with her own warships.
3. **Merchants nearer the *Pelican* that see French colours** alter course and head for her. A
   colourful officer remarks on it in period language, along the lines of: "Like little puppy dogs,
   these merchants are turning about to come to their master. They're in for something of a
   surprise from the Pelicans."
4. **They run if they recognise her true nationality.**
5. **Once they strike or run, the merchants signal "enemy in sight" to the warships,** and the game
   is up. The first lieutenant notices once it is called down from the masthead or seen by a
   midshipman, and suggests hoisting our true colours, since the false ones do no more good.
6. **Then some merchants make for the fog, and some try to get behind the warships.**

## What the game does now

From `src/orders/convoy.ts` (built overnight, a stand-in):

- Each merchant has a belief about the sloop (friend or enemy) and a state: lying to, in company,
  closing, running, struck, taken or escaped.
- Two merchants lie to near the sloop; one is in company with the escorts; one is far off by the fog.
  None of them makes for the escorts.
- A merchant that takes the sloop for a friend, within 2½ miles and not to windward of her, closes
  her by the keep-station code.
- A merchant that finds her out strikes within 2 cables and otherwise runs for the fog. Nothing
  else is weighed, and she makes no signal.
- The escorts learn of the sloop only by her colours read, the ruse seen through at 3 cables, or a
  gun heard. A merchant striking or running tells them nothing.

## The model

Each master is a small coded commander, like the escorts' captains (`src/orders/captain.ts`), with
a character drawn from the level's seed. He looks every ten seconds, as now, and does one of the
things below. What he wants, in order (research, SOURCED): to rejoin the escort (French law sent a
master who left his convoy to the galleys for three years); to keep his vessel, freight and his men's
wages, all lost on capture; to keep his men out of an English prison. The figures below are the
research's ESTIMATES: no period figures exist for them.

### The master's character

Drawn by the seed for each master (research, ESTIMATE; that masters differed is SOURCED: some
followed the escort, others sheltered where they chose):
- **Timid** (3 in 10): trusts a stranger less, runs at the first doubt, strikes at the first shot
  that falls near him.
- **Ordinary** (5 in 10): the figures below.
- **Stubborn** (2 in 10): believes her French until her colours change, runs longest, strikes only
  when hit or under her broadside.

**Belief** is a number, how sure he is that the sloop is French (research): about 70% for a brig
showing no colours, 90% under French colours, less by 15 points for a timid master. British colours
end it at once. Inside half a mile in clear air he has a small chance each minute (about 2%) of
noticing her English build and doubting her. He takes her for French while belief is above one half;
under it, she is an enemy.

### 1. Gathering at the escorts

The gale scattered the convoy, and every merchant is trying to get back under the escorts' guns.

- **Making for the gun-brig.** A merchant that has no reason to fear the sloop makes for the
  gun-brig, the escort's commander, and keeps station near her: in line astern of her, a cable
  behind the last vessel already in the line, using the keep-station code's station astern.
- **To windward.** A merchant to leeward of the gun-brig must beat up to her, tacking. Today a
  merchant only closes from to windward, because merchants steering straight for a point in the
  wind's eye stopped dead. Making the station work to windward is the plan's first technical risk:
  either the station code learns to beat, or the master sails close-hauled legs first.
- **The escorts wait for them,** lying to, as now. Once all are gathered the convoy sails on for
  Brest at the slowest vessel's speed (the summons plan, section 1).

### 2. A French warship nearer: joining the sloop

- **The rule.** A merchant within 2½ miles of the sloop, nearer to her than to the gun-brig, who
  takes her for a French warship (she flies French colours and he has not seen through them),
  makes for her instead, and keeps station astern of her. A warship near at hand is protection, and
  the gun-brig is far off.
- **No colours, or British colours:** she is not trusted, and the merchant does not come.
- **The remark.** The first time merchants turn towards her, the master, Mr Penhallow (a
  Cornishman out of the coasting trade, who knows these vessels), remarks on it, in words of the
  period and our own:
  "Look at 'em come about, sir, like ducklings to the old duck. They'll find they've mistook their
  mother, and the Pelicans will make 'em welcome."
  The speaker is drawn from the career's people by character, so another officer could make a
  remark of his own in a later level.
- **By her own sight, in her own time** (T114, the user's UAT, 2026-12-19: "this happens too quickly after
  running up colours"). She goes by what her people have read of our colours (her book, `known.ts`: the
  ensign's hoist at 8 minutes of arc, the flag not streaming edge-on to her, the air's contrast), not by
  the halliard. Her master then takes 3 to 8 minutes (`PONDER`, drawn for each master) before he bears up.
  Our officer of the watch says she is standing towards us, and the master makes his remark, only when our
  book sees her head come round a point and a half (`TURN_SEEN`), or 3 minutes after she bore up
  (`STANDING_SEEN`). With our French colours seen to come down, she goes back to the brig. Every French
  vessel, escort or merchant, likewise knows our British colours only once her people have read them.

### 3. Found out: the alarm, then strike or run

- **Seeing through.** As a merchant comes near, her master sees through the French colours at his
  character's distance (section "The master's character"). Her station a cable astern lies inside
  it, so in practice he sees through them as he arrives.
- **The alarm comes first.** A master who finds an enemy hoists his ensign at the masthead and
  fires a musket or a swivel if he has one (research: no French merchant's signal was found; the
  British one was the ensign at the masthead, so this is an ESTIMATE). It takes moments, and he
  makes it before he runs or strikes, as the user directed. The research thinks a master in gunshot
  with the escort far off would simply run; see "Decided here".
- **Then he decides,** each look, from:
  - whether he can get away: his speed against the sloop's, the distance to safety (the escorts and
    the fog bank), and the time until the evening fog;
  - how near her guns are: the range, her guns run out on the side facing him (seen within about
    4 cables), whether he lies where they bear, and any shot fallen near him or hit him;
  - his character.
- **When he strikes** (research: SOURCED that coasters ran first and struck at the second gun or
  when shot began to reach them; the chances are ESTIMATES): a gun fired with no shot near him does
  not stop him while he hopes to escape; a shot falling near him, one in two strike; a second shot
  near, or a hit, 85 in 100; a broadside, or any hit inside musket shot, he strikes. Twenty points
  more if the sloop is plainly faster and within a quarter mile; twenty less if the escort is within
  a mile and fighting, or the fog within half a mile. A timid master strikes at the first shot near
  him; a stubborn one only when hit.
- **Strike:** haul down his colours and heave to. Struck under false colours, the first
  lieutenant asks to hoist ours before she is taken (built).
- **Run:** make all sail for safety (section 5), and weigh it all again at each look. Overhauled,
  with her guns bearing, he strikes.

### 4. The alarm reaches the escorts, and the sloop

- **The escorts** know the sloop for an enemy when they hear the gun (within 5 miles, as any gun) or
  see the signal (within the distance a flag at a masthead is made out, from `signals.md`, less in
  fog). Then they clear for action and fight, covering the convoy (the summons plan, section 1b).
- **Every other merchant** that hears or sees the alarm knows there is an enemy, and that it is
  the sloop if she is the stranger in sight. Those gathering at the escorts make for cover there;
  those far off make for the fog.
- **The sloop's people notice.** The masthead or the signal midshipman reports it:
  "Deck there! The Deux Frères has a flag at her masthead, and she's fired a gun!" Then the first
  lieutenant: "That's the alarm given, sir: the brig will know us now. Our French colours will
  deceive nobody. Shall I hoist our own?" (only while French colours fly). Yes hoists them, done
  alongside the orders in force (built for the possession question).

### 5. Where a running merchant goes

- **A chasse-marée sails best close-hauled** (research, SOURCED for luggers): running, she hauls
  her wind if that takes her away, rather than running before it.
- **Under the escorts' guns,** on their far side from the sloop, a cable or two beyond them, keeping
  her distance from the sloop as the escorts move. She goes there only if she can get there without
  passing near the sloop, and while the escorts are still fighting.
- **Otherwise the fog bank.** The far merchant, and any whose way to the escorts is barred by the
  sloop, make for the fog, as today.
- **When the fight goes badly** (an escort struck, or the sloop between her and them), a merchant
  under cover gives it up and runs for the fog.
- **Running or under cover,** he still weighs striking at each look.

## The god view and the words

- **The god view** writes under each merchant what her master believes, his character, what he is
  doing and why ("making for the brig", "joining the sloop", "alarm made; running for the fog: she
  cannot reach the brig past us").
- **The officers' words** for each step: the remark (2), the masthead's report and the first
  lieutenant's offer (4), and the reports of a merchant striking, running or taking cover ("The
  Sainte-Anne is making for the brig, sir, to get under her lee").

## Work breakdown

Each step is built test-first and lands on its own.

- **MM0. Research** (`docs/references/merchant-masters.md`): done, 2026-12-10.
- **MM1. The master and his character:** the state and the drawn character for each merchant, kept
  in the convoy; the god view's line.
- **MM2. Gathering at the gun-brig:** station astern of her, the line growing, and working to
  windward. The first risk. It takes in ticket T1 of `roadmap.md` (taken from the captains-view
  session, 2026-12-10): a ship ordered "full and by" on the other tack luffs straight through the
  wind and is taken aback, because the order becomes a helm order for that wind angle and the
  helmsman turns the shortest way. The fix is one rule for every ship: any helm order or station
  that needs the other tack goes through a tack or a wear, chosen as a master would (wear when
  sailing large, in a light wind, or with too little way to tack) and named by him. "Steer" a
  course on the other tack is included. Every level that turns through the wind may move, so the
  golden check is run and the moved levels are named when it lands.
- **MM3. Joining the sloop under French colours,** replacing today's closing rule, and the
  master's remark.
- **MM4. Found out: the alarm,** then strike or run by the decision. Replaces the 2-cable rule.
- **MM5. The alarm heard and seen:** the escorts and the other merchants; the masthead's report and
  the first lieutenant's offer to hoist our colours.
- **MM6. Where a runner goes:** under the escorts' guns or to the fog, and giving up the cover.
- **MM7. The level again:** the demo script to par, the help and the player guide, and the
  overnight record's stand-ins retired.

### As built

- **MM1** (2026-12-10): `src/orders/merchant-master.ts` (`drawMaster`, `belief`), `ConvoyVessel.master`,
  drawn by `seedFor(world.rng, "<id>:master")`; the god view's label names the master and how sure he
  is. No change to play yet: the old rules still decide.
- **MM2, first half** (2026-12-10): what gathering needs from the seamanship, for every ship.
  - Ticket T1 (above).
  - A station far to windward (more than 3 cables, inside the close-hauled angle plus 5°) is beaten
    up to with the pilot's `windward` under all sail, until within a cable and a half
    (`beatingUp`, `src/crew/station.ts`). In force 2 a chasse-marée needs about 75 minutes for a mile.
  - The station's helm never turns her through the wind (`steerStation`): a course on the other tack
    in the wind's eye is held off on her own tack; one outside it is gone about for.
  - Lug-rigged decked vessels heave to (`lugHeaveTo`, `src/crew/manoeuvres.ts`): the fore lug sheeted
    15° to windward, the main lug filled or let fly to hold her still, the mizzen flat, the helm
    a-lee; with no main lug (the Furet's sprung mast), the fore lug is spilled in sternway. Before,
    the chasse-marée and the lugger sailed on at two knots "hove to". Boats are untouched.
  - Found, not mended: a station kept on a vessel with sternway takes her drift as a course to keep
    way along, and overruns her downwind (seen on the Furet before her heave-to was mended); and a
    ship hove to on station is not got under way again if she and her target drift apart.
- **MM2, second half** (2026-12-10): a merchant with nothing to fear makes for the gun-brig
  (`gather`, `GATHER_ON` in `src/orders/convoy.ts`, state `gathering`) and keeps station astern of
  her, a cable behind each vessel already making for it. With our sloop out of the way, every
  merchant lies within half a mile of the brig inside two hours (seeds 1 and 2). The old "in
  company, following the escort" rule is gone.
- **MM3** (2026-12-10): under French colours, a merchant who takes her for a friend, within 2½ miles
  and nearer the sloop than the brig, makes for the sloop and keeps station a cable astern of her
  (`joinsUs`), from leeward as well as from windward now that a station to windward is beaten up to.
  The master's remark (`MerchantsComeToUs`, once a level) is significance 2, so the normal auto-pause
  stops for it. French colours hauled down, she goes back to the brig. In the demo at seed 1 both
  near merchants now come and strike, where before only the Marie-Jeanne did. Not yet done: the
  belief deciding who comes (the old fixed distances still decide who sees through her), which is
  MM4.
- **MM4** (2026-12-10): `seesThrough` and `strikeChance` in `src/orders/merchant-master.ts`;
  `knowEnemy`, `weighStriking`, `strikeModifier` and `underOurGuns` in `src/orders/convoy.ts`.
  - Seeing through: a stubborn master never does, until British colours. The others see her build
    plain within hail (the overnight 1½ cables, kept), and inside half a mile doubt her at 2% a
    minute, each master by his own dice (`Convoy.dice`, seeded like the umpires'). A doubt halves his
    belief, which from 90% or less puts him under one half.
  - The alarm: found out, by any means, a master gives it first (`MerchantAlarm`, `alarmAt`). It has
    no words and no effect yet: MM5 gives it both.
  - Strike or run: "under our guns" is within two cables with a gun run out and bearing on her. That
    makes any master strike, at once or at any later look. Otherwise she runs. Each fall of our shot
    about her is weighed: first shot near, second, hit, or point blank (three at once, or a hit within
    a cable), by the research's figures and the ±20 modifiers. The old "found out within two cables,
    she strikes" rule is gone, and with it a strike to a ship whose guns were housed.
  - In the level at seed 1, the Marie-Jeanne's master is stubborn: she sails a cable from us under
    French colours believing us French, and strikes when our colours go up with the guns run out. The
    Deux Frères (ordinary) sees through us at about 08:30 and runs. The demo's Furet fight now starts
    later and takes two hours, not one (MM7 sets the demo again).
- **MM5** (2026-12-10): `passTheAlarm`, `alarmReaches` and `tellAlarm` in `src/orders/convoy.ts`;
  `offerColoursOnAlarm` in `src/orders/officers.ts`.
  - The musket is heard within a mile (`ALARM_HEARD`, an ESTIMATE) at the look it is fired; the
    ensign flies from 30 s after (`ALARM_UP`) until she strikes, and is made out within the two miles
    an ensign is (`COLOURS_READ`) through any fog between (`clearEquivalent`).
  - Any French vessel that has an alarm knows the sloop for the enemy: an escort clears for action
    ("She has seen the convoy's alarm"); a merchant gives the alarm herself, so it runs down the
    convoy, one look (10 s) a step when heard and 30 s when seen. A stubborn master runs for it too:
    he holds out against what he sees of her, not against his own convoy's alarm.
  - Our masthead reports each alarm once ("Deck there! ..."), in its place among the reports. Under
    French colours the first lieutenant offers our own, once a level; not if he is already asking
    for them because a merchant has struck.
  - In the level at seed 1, the Deux Frères sees through us at 08:35 and her alarm reaches the
    escorts by 08:43. Laid on the Marie-Jeanne's beam with the guns run out, the sloop has her strike
    when the alarm comes. The escorts are about two miles off then, and in this light air the gun-brig
    is not beaten until 10:00; the demo allows each escort fight 150 minutes.
- **MM6** (2026-12-10): `flee`, `coverOpen`, `coverAt` and the state `covering` in
  `src/orders/convoy.ts`.
  - A merchant who runs makes for the gun-brig if the brig is not beaten and no escort has struck,
    she is nearer the brig than the sloop is, her straight way there passes no nearer the sloop than
    four cables (`SHUN`), and the brig is nearer her than the fog is. She keeps station a cable and a
    half beyond the brig (`COVER`), on the bearing from the sloop through the brig, moved at each
    look. Otherwise she runs for the fog, as before.
  - She gives up the cover for the fog when an escort strikes, or, before she has arrived (within
    two `COVER`s of the brig), when the sloop comes across her way.
  - She goes to the brig even before the brig has the alarm: a master runs to his escort, and
    brings the alarm with him.
  - **Changed by T70 (the user, 2026-12-15):** "once firing starts, the merchants should run away from
    the English sloop." The cover holds only before the fight begins. At the first shot between an
    escort and the sloop, either way, every merchant within `HEARD` of the ship that fired and not
    struck runs for the fog (`hearTheFight`, `ConvoyVessel.gunsHeard`): one under the brig's guns leaves
    them, one who took us for a friend knows us, and none takes cover after. One already lying to hidden
    in the fog stays there. Running, she steers for the fog keeping away from the sloop: with the sloop
    nearer than the fog and across her way, the course that passes her at `SHUN` (`fogHeading`). She
    still strikes when overhauled under our guns. The world step hands the convoy the other ships' shots
    (`stepConvoy`'s third argument), so an escort's first gun counts. Heard only: "or seen" is not built,
    since a gun is heard further than it is seen in the first command's weather.
  - Not built: the chasse-marée hauling her wind when running, rather than running before it. The
    physics already gives her her real speed on each point of sailing; choosing the heading that
    makes best way to the fog is left for a later pass.
  - In the demo at seed 1 the Sainte-Anne takes cover under the brig at 08:43 and strikes at 09:58
    when the sloop comes alongside the brig, her guns run out: two of the four merchants are ours
    and two reach the fog, the research's outcome for a sloop played well.
- **MM7** (2026-12-10): the demo script reaches par at seed 1 by the new rules (the play script is
  in `docs/review/first-command-overnight.md`, whose merchant stand-ins are marked retired); the help
  and the player guide were updated at each step; the god view writes what each merchant is doing
  ("making for the Vigilante", "joining us", "alarm given; running for the fog", "alarm given; under
  the Vigilante's guns"), as `doing` in the frame. Next: the escorts covering the convoy, with the
  escort's signals and the recognition signal (below, for the user's word).

The escorts covering the convoy (the summons plan's step 1b) follows MM6, because covering means
little until merchants come to the escorts for cover. Two things from the research go with it:
- **The escort's signals to the convoy** (SOURCED, 1796: "follow me", "take refuge in the nearest
  port", "every man for himself"; here "close on me", "make for the fog", "every man for himself"),
  obeyed by each master three times in four (SOURCED that not all obeyed; the figure an ESTIMATE).
  Built 2026-12-10 (`commodore`, `signal` and `signalSeen` in `src/orders/convoy.ts`; test
  `test/orders/escort-signals.test.ts`). The gun-brig is commodore. "Close on me" is made once she
  knows the sloop an enemy: every master who sees it (her flags within two miles through fog) knows the
  sloop too, without an alarm of his own, and one who obeys makes for the brig even where `coverOpen`'s
  own tests would send him to the fog. "Make for the fog" is made when the lugger is beaten: an
  obeying master leaves the brig, one who does not stays under her guns (before the signals, any escort
  struck ended all cover). "Every man for himself" is made as the brig strikes: every master runs, as
  before. Each master's draw, three in four, is made from his own dice when he first sees the signal,
  and kept. Our lookout reports the hoist (`EscortSignal`) when he can make out her flags; the god view
  labels the brig with her last signal.
- **The escort's recognition signal** (SOURCED: a French escort tested a stranger with a pendant
  and a gun, and fired when it was not answered; a British disguise failed to a private signal). The
  gun-brig, seeing a stranger close her convoy, makes the private signal; the sloop cannot answer it,
  and every master who sees it unanswered loses half his belief. This is a new way for the ruse to
  fail and the player to be told of it ("The brig's made a signal to us, sir: the private signal, I
  think. We've no answer to give her."). Built 2026-12-10 on the user's word, with ruses to gain time
  against it: `the-private-signal.md`.

## Disguise under false colours (T120, 2026-12-19)

The user's design, relayed by the coordinator: four ways to slow a merchant master's doubt
(section 1's DOUBT_PER_MINUTE inside half a mile, and the certainty within hail, PLAIN_RANGE).
Each is a share of the doubt's rate for the masters who see it (`doubtOf` in
`src/orders/disguise.ts`, read by `seesThrough` in `merchant-master.ts`). The shares multiply.
The escorts are untouched, by the user's choice ("merchants only"): they keep SEEN_THROUGH and
the private signal.

- **Wave and cheer** (`how: "wave"`). Seen within three cables. The doubt runs at 0.5 for five
  minutes, then at 2 while it goes on; the first lieutenant says once, at five minutes, that it
  will look odd. Not again within fifteen minutes of the last. It ends "below". (As T120 built it; T143 and T147,
  below, make it a minute's cheer seen within seven cables that brings his range in a cable.)
  **A cheer sets his doubt back** (T134, the user, 2026-12-20). A master's doubt has no store to
  undo: each minute inside half a mile he may doubt her, and one doubt is enough for any but a
  stubborn master. So a cheer takes back some of his watching instead (`cheerSeen`): the first
  look at a cheer he can see, before it has gone on five minutes and while we fly French colours,
  takes back ten minutes of an ordinary master's watching and five of a timid one's
  (`CHEER_UNDOES`, the coordinator's default of 5 to 10 by his character), and no doubt can come
  of those minutes when he watches them again (`Master.undone`, run out first by `seesThrough`).
  Each cheer after it in the same approach takes back half the one before (`CHEER_AGAIN`); the
  approach ends when he is beyond half a mile. It never takes back more than he has watched
  (`Master.watched`), so a cheer at first sight takes back nothing.
- **The people below** (`"below"`). All but a dozen hands go below. The doubt runs at 0.4 for a
  master who can make out our rig (the stand-in for making out our people: `canMakeOut` from deck
  or masthead). The sail trimmers' share is a third (`BELOW_HANDS`, `enforce` in `rulings.ts`), so
  the sails take three times as long; no gun is worked (`paceAt` in `guns.ts`). "Up the people",
  a cheer, or beating to quarters ends it. "Quarters quietly" while below: the first lieutenant
  asks first (`offerQuarters`, matter "the people below"). Under T111's nerve, men below for the
  disguise are not men gone below in fear: the nerve model counts its own, not these.
- **A hail in French** (`"hail-french"`). The best French speaker aboard, not away in a boat,
  hails every friendly merchant within PLAIN_RANGE. Fluent (Mr Lisle, `french: "fluent"` on his
  `Person`): ten minutes with no certainty within hail and the doubt at half. Poor: one in three
  gives us away (`gaveAway`, read by the convoy as "the hail"), the rest as fluent. No one able:
  "None of us has the French for it, sir."
- **A slack ship** (`"slack"`), the master's standing order. The topgallants, royals and
  studding sails taken in, and a careless trim (`crew.slack`: the sails' force times 0.95 and four
  degrees more trim error, in `sailing/modifiers.ts`). The doubt at 0.7, wherever a merchant's doubt
  runs (the coordinator, 2026-12-19). A sail order that sets topgallants or studding sails, or
  carries sail, ends it, and the master says so.

**Measured.** For an ordinary master at three cables (a timid one the same: one doubt takes either
below half belief), the time until he sees through us, from 4,000 draws of `seesThrough`:
- no disguise: mean 49 minutes, median 34; 46 per cent within half an hour;
- wave for five minutes: mean 51; kept up: mean 28, worse than nothing;
- the people below: mean 117, median 87;
- a slack ship: mean 70, median 49;
- below and slack together: mean 155, median 125;
- a cheer after ten minutes of his watching (T134): mean 59 (51 before T134), median 47, 30 per
  cent within half an hour; a cheer every quarter of an hour from ten minutes: mean 71 (57 before),
  median 60, 23 per cent within half an hour; a cheer at first sight: as before, 51;
- a fluent hail: mean 54 at three cables. Its worth is within hail, where without it an ordinary
  master is certain at once.

The slack ship's speed, at seed 1 in the first command's breeze, on three courses: 8.3 to 9.1 per
cent off. Of that, the careless trim is about 1.5 per cent; the rest is the topgallants in.

**By distance (T143, the user, 2026-12-20).** The user: "he spots us as English at 1/2 mile, and strikes at 1/4 mile
... captains typically figure out the ruse and start to run before they are in range of the guns ... When using
cheering as an additional ruse, maybe he spots us 1 cable closer, making the chase less difficult?" So the doubt by
the minute (DOUBT_PER_MINUTE, the cheer's minutes taken back) is gone. Each master has his own range (`Master.seesAt`,
drawn once by his own dice from `SEES_AT`: an ordinary master four to six cables, a timid one five to seven, a stubborn
one none), and sees through her the first look she is within it. A disguise's share of the doubt (`Doubt.rate`, the
figures above unchanged) brings the range in by its square root, so the people below (0.4) bring five cables to about
three. A cheer seen brings it in by `CHEER_CLOSER` (a cable for an ordinary master, half one for a timid one), half as
much again at each cheer after in the same approach (`Master.closer`); the approach ends beyond a mile. Within hail
(PLAIN_RANGE) he is certain, as before. He strikes within `STRIKE_RANGE`, now two and a half cables (a quarter mile;
two before), under our guns run out and bearing. Measured, closing an ordinary master at two knots, 2,000 draws, where
he sees through us (before, with the doubt by the minute; after):
- no disguise: mean 1.8 cables, 16 per cent outside 2.5 cables; mean 5.0 (4.2 to 5.8 for the middle 80 per cent), all;
- the people below: 1.6, 7 per cent; 3.1, all;
- a slack ship: 1.7, 11 per cent; 4.2, all;
- below and slack: 1.5, 4 per cent; 2.6, 65 per cent;
- a cheer begun at seven cables: no effect before (seen only within three, by then put on); 4.0, all;
- below, slack and a cheer: 1.7, 0 per cent outside 2.5.
A timid master about a cable further in each (6.0 with nothing), a cheer worth half a cable (5.5). Before T143 most
masters let her come within hail and were certain there; now nearly every one runs from about half a mile, and the
chase is the game. The first command's warning-shot plan (`first-command-strategies.test.ts`) took Marie-Jeanne at
seeds 7, 9 and 11 of 1 to 12 before, 3 and 9 after.

### Decided by the user (T143, 2026-12-20: "7 cables for the cheer is fine, keep all three")

- **The cheer is seen within seven cables**, not half a mile: a master who sees through us at five
  to seven cables would otherwise have seen through us before he saw the cheer, so it could serve only the masters who
  would let us closest. Seven is the furthest any master judges our build (`WAVE_SEEN`, from `SEES_AT`).
- **A disguise brings the range in by the square root of its share** (T143): a share was a rate, and a rate over the
  minutes of an approach gave about that. Below and slack together then bring an ordinary master to about two and a
  half cables, the strike range: no disguise alone puts him under our guns, and the people below leave no gun worked.
- **A fluent hail holds him for its ten minutes, his range as well as the certainty within hail** (T143): it is given
  within hail, always well inside his range, so it would otherwise never serve. The doubt at half while hailed is gone
  (`HAIL_HELPS`).

### Decided here, for the user to overrule

- **The cheer's slowing for its first five minutes is gone** (T143): its worth is the cable it buys.
- **A cheer is a moment** (T147, fault 3 of the agent's UAT of 2026-12-20, the coordinator's default): the people
  cheer for `CHEER_LASTS` (a minute) and the first lieutenant sends them back to their work ("That'll do, lads: back
  to your work.", `CheerDone`), so there is no cheering kept up to look odd (`WAVE_ODD`, `CheeringOdd` gone). "Give
  her a cheer" is the disguise's cheer unless the nerve model is on and we are at quarters, when it is the rally
  (`deck.ts`); "give them another cheer", "cheer them again" and "have the people cheer her" are read offline.
- **Only Mr Lisle has French** in the *Pelican*. So the poor hail never happens in mission 1
  unless he is away and someone else has a little; no one does. A midshipman with poor French
  would make the risk real.
- **"Seen within three cables"** for the wave, and **"where our people can be made out"** for the
  people below, are read by range and by `canMakeOut` of our rig, not by a figure for men on deck.
- **The hail reaches every friendly merchant within hail at once,** each with its own dice when
  the French is poor.
- **A cheer while the people are below** brings them up first ("Up from below, lads!").
- **Wave and cheer for five minutes buys almost nothing** by the measure (51 minutes against 49).
  The user chose (2026-12-20, T134) that a cheer sets his doubt back; the slowing while it goes
  on is kept beside it. (Both replaced by the cable it buys, T143.)

## Decided here, for the user to overrule

- **Outcome to aim for** (research, ESTIMATE from the SOURCED record that a third to two thirds of
  a coastal convoy was taken and the escorts usually got clear): with no coast to run to, a sloop
  played well takes two or three of the four, one or two escaping into the fog while she deals with
  the escorts. The demo script and par are set by that.

- **Every master signals the alarm,** whether he then strikes or runs, as the user directed.
  Hoisting a flag takes moments; a master surprised alongside still has them. The research would
  have him signal only with the escort within two miles and himself out of gunshot; the user's rule
  is kept, and the research's is the alternative if play shows the alarm too certain.
- **The remark is the master's,** Mr Penhallow, once a level. Other officers' remarks for other
  matters come later.
- **The convoy's signal is read by the escorts as "enemy in sight"** wherever they can make out a
  flag; our people read only that a signal was made and a gun fired, not what it means, until the
  first lieutenant draws the conclusion.
