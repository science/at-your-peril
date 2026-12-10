# The Merchant Masters: a Decision Model for the Convoy's Merchantmen

A plan for how the master of each French merchantman in the first command decides what to do, from
the user's direction after playing the level (2026-12-10) and research into what such masters
actually did (`docs/references/merchant-masters.md`, being written). It replaces sections 1, 2 and 4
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
things below. The figures are ESTIMATES until the research gives better ones.

### The master's character

Drawn by the seed for each master, from three kinds:
- **Timid:** strikes when a warship's guns come near, and at the first gun fired at him.
- **Ordinary:** runs while he can get away, and strikes when he plainly cannot.
- **Stubborn:** runs until he is hit, or until the sloop is alongside.

The character also sets how sharp his eye is: how near the sloop must come before he sees
through French colours (a cable and a half for the ordinary, more for a sharp-eyed master, less for
a trusting one).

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

### 3. Found out: the alarm, then strike or run

- **Seeing through.** As a merchant comes near, her master sees through the French colours at his
  character's distance (section "The master's character"). Her station a cable astern lies inside
  it, so in practice he sees through them as he arrives.
- **The alarm comes first.** A master who finds an enemy makes the convoy's signal for one: a flag
  at the masthead and, if she carries a gun, a gun fired (the research will say which flags, and
  whether chasse-marées carried guns). It takes moments, and he makes it before he runs or strikes.
- **Then he decides,** each look, from:
  - whether he can get away: his speed against the sloop's, the distance to safety (the escorts and
    the fog bank), and the time until the evening fog;
  - how near her guns are: the range, her guns run out on the side facing him (seen within about
    4 cables), whether he lies where they bear, and any shot fallen near him or hit him;
  - his character.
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

- **MM0. Research** (`docs/references/merchant-masters.md`): being written. Its figures replace
  the ESTIMATES above as they come.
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

The escorts covering the convoy (the summons plan's step 1b) follows MM6, because covering means
little until merchants come to the escorts for cover.

## Decided here, for the user to overrule

- **Every master signals the alarm,** whether he then strikes or runs. Hoisting a flag takes
  moments; a master surprised alongside still has them.
- **The remark is the master's,** Mr Penhallow, once a level. Other officers' remarks for other
  matters come later.
- **The convoy's signal is read by the escorts as "enemy in sight"** wherever they can make out a
  flag; our people read only that a signal was made and a gun fired, not what it means, until the
  first lieutenant draws the conclusion.
