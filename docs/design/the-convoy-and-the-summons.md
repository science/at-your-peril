# The Convoy and the Summons: the First Command after its First UAT

A plan for fixing what the user's first UAT of the first command (`npm start first-command`,
2026-12-10) found, in the user's words and with the refinements below. It refines phase 2 of
`the-first-command.md` (steps E, B and O, and the fire of G) for this level. Nothing in it is built.
It waits on the user's answers to the questions at the end and their go-ahead.

Phase 2 was to wait for the sham fight's UAT. The user is now playing this level and directing its
fixes, so this plan comes from their direction and does not wait for that gate.

## The user's direction (2026-12-10)

1. **Warning shots,** from the bow chasers if she has them, or from a broadside, but always one
   gun, aimed ahead of the vessel it is fired at. "Fire a warning shot at the Deux Frères."
2. **A surrender model.** A merchant comes up under a warship's guns and strikes without being
   boarded or fired into. Many merchants would rather surrender than be fired on.
3. **The convoy gathers.** Every merchant is trying to form a line with the *Vigilante* and the
   *Furet*. When the *Marie-Jeanne* and the *Deux Frères* see French colours on the sloop, they
   steer for her at once, meaning to sail in line astern of her.
4. **They strike when close enough to see through the ruse.** Then the captain decides whether to
   send a cutter to take possession of one merchant, or both if there is time.
5. **The escorts turn hostile once that happens,** and fire on the sloop from a distance.
6. **They hold their fire when there is a moderate chance of hitting a ship of their own side.**
   Nothing in the firing does this yet.

The user wrote "Apollo" in points 3 and 5. This plan takes that to mean the sloop *Pelican*: the
Apollo is the frigate of the earlier levels, and this level has no Apollo in it.

## What the game does now

In `src/orders/convoy.ts` and `src/exercise/first-command.ts`:

- **Belief.** Each French vessel takes the sloop for a friend or an enemy:
  - Under French colours, she sees through them within 3 cables (an escort) or 1½ cables (a
    merchant).
  - With British colours, she reads them within 2 miles; with none, she knows her for a stranger
    within a mile.
  - A gun fired is heard within 5 miles, and every vessel that hears it knows her for an enemy.
- **Merchants.**
  - *Lying to:* the two near the sloop lie to where the gale left them.
  - *Closing:* a merchant that takes her for a friend, within 2½ miles and not to windward of her,
    closes her by the keep-station code (the "close" mode the player's own ship uses).
  - *Striking or running:* a merchant that learns she is an enemy strikes if she is within
    2 cables, and otherwise runs for the fog. A runner overhauled to 2 cables strikes. A shot that
    falls within 1½ cables of a merchant, or hits her, makes her strike.
- **The escorts** lie hove to together. Once they know the sloop for an enemy, each clears for
  action and is fought by the coded captain that fought the *Circe*. He already chooses a range to
  fight at by his guns and hers (`bestRange` in `src/orders/captain-rules.ts`).
- **Possession** is a stand-in: lie within a cable of a struck vessel for a minute, with under two
  knots of way, and she is yours. No boat goes.
- **The guns.**
  - There is no single-gun order. The lines "fire a warning shot at the Deux Freres", "fire a gun
    to leeward" and "fire one gun at the Deux Freres" are all not understood (tried offline,
    2026-12-10).
  - The *Pelican*'s two long 6-pounders sit in her foremost ports and fire abeam like the
    carronades. A gun can be trained only about 20 to 30 degrees either side of square, so neither
    fires along the keel line.
- **A shot in flight** already strikes the first hull in its path, whichever ship that is
  (`stepShot` in `src/orders/shot.ts`). So a French gun can hit a French merchant today. No gun,
  French or British, checks what lies along its line before it fires.

## The model

### 1. The convoy gathers

The gale scattered a convoy that is trying to come together again. The gun-brig commands it.

- **The rendezvous is the gun-brig.**
  - She and the lugger lie to under easy sail at the start, as now, waiting for the merchants.
  - Each merchant that takes no ship for an enemy makes for the gun-brig and takes station in line
    astern of her. Her place is a cable astern of the last vessel already in the line. Taking
    station uses the keep-station code's `{ astern }` station (`src/crew/station.ts`), which
    already exists.
  - The lugger keeps her own station, on the gun-brig's weather quarter, between the convoy and
    any stranger to windward (ESTIMATE: the escort's usual place, to be checked in the research,
    step 0).
- **All four merchants gather:**
  - the *Sainte-Anne*, near the escorts;
  - the *Jeune Adèle*, far off by the fog bank;
  - the two near the sloop, until they see her colours.
- **To windward.** A merchant to leeward of her place must beat up to it, tacking.
  - The overnight playtests found merchants steering straight into the wind's eye and stopping, so
    today a merchant only closes from to windward.
  - Step 1 must make station-keeping work to windward: either the station code learns to tack, or
    the merchant's commander sails close-hauled legs to the station first.
  - This is the plan's main technical risk. The master's close work has been hard before (the hoy,
    `the-smart-way.md`).
- **Once gathered** (question 3): the convoy sails on for Brest at the slowest vessel's speed, in
  line astern of the gun-brig. That gives the player a clock besides the evening fog.

### 2. Two merchants join the sloop

- **A merchant joins a French warship.**
  - Within 2½ miles, a merchant that takes the sloop for a French warship steers for her instead of
    the gun-brig. A warship near at hand is protection, and the gun-brig is far off.
  - She takes station in line astern of the sloop, a cable astern of the last vessel already behind
    her.
  - This replaces today's "closing" rule.
  - She joins only a ship flying French colours. A stranger with no colours is not trusted.
- **Seeing through comes on arrival.**
  - Her station, a cable astern, is inside the 1½ cables at which a merchant master sees through
    French colours.
  - So she sees through the ruse as she comes up, and then the surrender decision (section 4)
    decides what she does. That matches the user's "they will strike when they get close enough to
    realise the deceit".
  - Question 4 asks whether some masters should be fooled longer.
- **A struck vessel heaves to** (backs a topsail and lies still in the water), as a struck escort
  does today. She waits there to be taken.

### 3. The warning shot

**The order.** "Fire a warning shot at the Deux Frères." Also "fire a shot across her bows",
"fire a gun across the Marie-Jeanne's bows" and "a warning shot". The order goes through the parser
like every other order:
- a new `Intent`, a frame in the deck lexicon, and fixture lines in every tier;
- Jev's verb and the language model's kind, recorded in the paid re-record that is already queued
  (`docs/review/rerecord-queue.md`).

Until that re-record, the offline lexicon reads it. Jev and the model refuse it.

**One gun, aimed ahead of her.**
- *The aim point:* a cable ahead of her bow, along her course. Her course and speed come from the
  watch on vessels, so the aim allows for where she will be when the shot lands.
- *Choosing the gun:* the first lieutenant picks it.
  - It is a loaded gun, on the side facing her, whose training arc covers the aim point.
  - He prefers a long 6-pounder to a carronade, because the long gun is more accurate at range.
- *Laying and firing:* the gun is laid and fired through the existing gunnery code (laying, the
  roll, the shot in flight).
  - A warning shot can still hit her. If it does, it does.
  - A shot that falls ahead of her counts as one fallen near her. Today that alone makes her
    strike. After step 4 it weighs in her master's decision.
- *Not at quarters* (question 5):
  - One gun's crew casts loose, loads and fires a single gun, in about two minutes (ESTIMATE).
  - With that side's guns loaded and run out at quarters, it takes the time to train and lay one
    gun, under half a minute.

**When no gun bears.**
- Today the guns train no further forward than about 25 degrees before the beam. From dead astern
  of her, the aim point a cable ahead of her lies almost along the keel line, so no gun bears.
- The first lieutenant says so and says what would serve: "No gun of ours will bear ahead of her,
  sir. Bring her on our bow, a point or two off, and the foremost gun will bear."
- True bow chasers come with G2 (question 8). Then the long sixes shift to ports in the bows and
  fire forward, laid on the ship's pitch. G2 changes the engine under every level, so it is not
  part of this plan.

**Colours first.**
- The rule for any gun fired under false colours applies to the warning shot too.
- The first lieutenant asks "Shall I hoist our own colours first?" (built, `offerOwnColours`). A yes
  hoists them and then fires the gun.
- In the period, a gun fired with your colours flying "affirmed" them: it vouched that they were
  true.

**Heard.** The gun is heard within 5 miles, like any gun. What the escorts make of it is section 6.

### 4. The surrender decision

A merchant master's choice, worked out again at each of his looks (every ten seconds, as now). It
replaces today's fixed 2-cable rule.

**What he weighs:**
- **Whether he can get away.**
  - His best speed against the sloop's, both from the watch on vessels.
  - How far it is to safety: the fog bank, the gathered convoy and its escorts, and later a shore
    battery or shoal water.
  - How long until the evening fog.
  - Whether he is to windward of her. A ship to windward can bear away and run, while one to
    leeward must beat past her.
- **How near her guns are.**
  - The range.
  - Whether her guns are run out on the side facing him. He sees open ports and guns run out within
    about 4 cables (ESTIMATE).
  - Whether he lies where they bear.
  - A shot fallen near him, and how near.
  - A shot that hit him.
- **His character,** drawn by the seed, as the escorts' captains already are:
  - a timid master strikes at the first gun;
  - an ordinary one strikes when her guns are near and he cannot get away;
  - a stubborn one runs until he is hit, or until his chance of escape is plainly gone.

**What he can do:**
- **Strike:** haul down his colours and heave to.
- **Heave to and keep his colours flying, waiting for the boat.** This happened, but it is not
  needed for this level, so it is out of scope.
- **Run:** make all sail for safety. He weighs it all again at each look, and gives up when his
  chances turn bad.
- **Later** (out of scope): run ashore, take to his boats, or strike and then slip away if no boat
  comes. The plan for the last is in "What each French vessel does" in `the-first-command.md`.

**What the player hears.** The officer of the watch reports what each merchant does:
- "The Deux Frères has backed her main topsail, sir. She's heaving to."
- "She's hauled down her colours, sir!"
- "The Sainte-Anne is making all sail, sir. She means to run for it."

The master gives his judgement of a chase when asked "what do you make of her": "She'll not get
away from us, sir: we have a knot on her." Or: "She'll reach the fog before we're up with her."

**Escorts are not part of this.** The gun-brig and the lugger strike as today, when ruled beaten.
The coded captain's own decision, by damage, losses, the odds and his character, comes with real
harm (G1).

### 5. Taking possession by boat

This replaces the stand-in of lying by for a minute.

**The order.** "Send the cutter to take possession of the Marie-Jeanne." Also "of the Marie-Jeanne
and the Deux Frères", "board her" and "take possession of her". It goes through the parser, in the
same re-record.

**What follows:**
- **Who goes.** The first lieutenant names the officer and the boat's crew: ten men. Five are put
  aboard each prize as her prize crew (`the-first-command.md`, "The boat").
- **Hoisting out.** The boat is hoisted out (`src/crew/boats.ts`, built).
  - With way on the ship, the boat may be stove against the side as she is lowered (built).
  - So the first lieutenant asks to heave to first, as he already does when recovering a boat
    (`recovering-the-boat.md`).
- **The boat's officer** sails or pulls to the prize's lee side, comes alongside her as she lies to,
  and puts five men aboard.
  - That is possession: "The Marie-Jeanne is ours, sir. Mr Lisle has her."
  - The French colours come down for good, and she flies British colours over them.
  - The boat's officer is the coded officer who already sails the cutter ahead and back in working
    up (`src/orders/boat-officer.ts`). A new task is added to his rules: to go alongside a vessel.
- **A second prize.** If a second vessel was named, he goes on to her and puts the other five
  aboard.
  - Then he makes the boat fast astern of the last prize and waits there until the sloop recalls
    her or comes for her.
  - Recalling the boat is built (`recalling-the-boat.md`).
- **The prize** lies to under her prize crew (question 7) until the sloop comes back.
- **Men away.**
  - While the boat and the prize crews are away, the sloop is ten men short at her guns.
  - The quarter bill has stations for a full company (`src/crew/quarter-bill.ts`). Step 5 finds out
    whether it can lose men, and if it cannot, the shortfall is a recorded stand-in until S6 (the
    crew by role) lands.
- **The letter** counts a vessel taken only once possession has been taken.

**A boat cannot catch a vessel under sail.** Sent to one that has not struck, the boat's officer
lies off her and the first lieutenant says why.

### 6. The escorts turn hostile

**Today** an escort knows the sloop for an enemy in three ways:
- her British colours read within 2 miles;
- her French colours seen through within 3 cables;
- any gun heard within 5 miles.

**The user's direction adds what the escorts see her do.** What an escort sees:
- **A merchant joining her and then striking to her**, seen within the visible distance of the
  escort. That distance depends on the fog (`src/weather/visibility.ts`, from the captain's-view
  worktree).
- **A boat pulling from her to a merchant.**
- **A gun heard.** This now makes an escort suspicious rather than sure (question 2): she clears for
  action and stands towards the gun, to look. A gun to bring a merchant to tells the escorts
  something is wrong, but not who fired it.
- **Sure** comes from the colours read, the ruse seen through, a strike seen, or a boat seen.

**Once sure, an escort fights.**
- The coded captain chooses his range by his guns and hers. Long 6-pounders against carronades
  favour the long range, a mile or less, so he stands off and fires from there.
- Step 6 checks in play that the escorts really do open fire at long range against the *Pelican*'s
  carronades. If they do not, it finds out why and mends it.
- The UAT may have found that they did not (question 9).

### 7. Holding fire for fear of hitting a friend

**One rule, for every gun of every ship,** the *Pelican*'s included. It is checked at the moment a
gun would fire.

**The check.** A gun holds its fire if a vessel it must not hit lies near its line of fire:
- **Near the line** means the vessel's hull, widened by the spread of the gun's shot at her range
  and a margin, covers the line from the gun to the aim point.
- **Along the line** means she is nearer than the target, or no more than about 2 cables beyond
  it, because a shot that misses its target carries on.

**Who must not be hit:**
- **For a French gun:** every French vessel, whether struck or not, and a prize with her French crew
  still aboard.
- **For the *Pelican*'s guns:** her own boats and her prizes.

**What the officers do:**
- **A French captain** fires on as soon as the line is clear. A gun that is held is not fired, and
  he does not count it as fired.
- **Our first lieutenant** reports it once: "The guns are holding, sir: the Marie-Jeanne is in the
  line of fire." He reports again when the line clears and the guns fire.

**The consequence in play.** A sloop lying among her prizes, or with a French merchant between her
and the gun-brig, is sheltered from the gun-brig's fire. The escorts must work round for a clear
line. That gives the player something real to decide about where to place the ship.

**A moderate chance.** The user's "moderate chance" becomes the margin. Question 6 asks whether a
captain's character should move it.

### 8. The level, played to par again

**The demo script for par:**
1. Hoist French colours and stand on.
2. The *Marie-Jeanne* and the *Deux Frères* come up astern, see through the ruse and strike.
3. Heave to and send the cutter to take possession of both.
4. The escorts see the strike, come out and open fire from long range.
5. Close them with the guns run out and beat both.

**What has to change, and what has to be shown:**
- **Par stays the same:** both escorts beaten and one merchant taken. The letter's sentences follow
  what happened: "taken possession of by the cutter".
- **The god view** shows, for each French vessel, what she believes and what she is doing (both
  built). It adds each merchant master's decision and its reasons ("can get away: no; under her
  guns: yes"), the boat's task, and each gun that holds its fire, with a line drawn to the friend
  that fouls it.
- **The help and the player guide.** `help first-command`, a new topic `help warning-shot`, and
  `docs/player/first-command.md`.

## Work breakdown

Each step is built test-first and lands on its own. Steps 1, 3, 5 and 7 do not depend on each
other.

0. **Research (no code).**
   - How a warship brought a merchant to in the 1790s: the summoning gun, the shot across the bows,
     heaving to, striking and taking possession.
   - How a small coasting convoy and its escorts kept order.
   - What is known of escorts holding fire for fear of hitting their own convoy.
   - Written to `docs/references/`. Where no source gives a figure, the figure is marked ESTIMATE.
1. **The convoy gathers** (section 1): station in line astern of the gun-brig, the lugger's station,
   working to windward, the gathered convoy sailing on. Risk: working to windward.
2. **Joining the sloop** (section 2): line astern of her under French colours, seeing through on
   arrival, a struck merchant heaving to. Needs step 1's station-keeping.
3. **The warning shot** (section 3): choosing the gun, one gun loaded without quarters, the aim
   ahead, "no gun will bear", colours first, the order through the lexicon, and the re-record
   queue.
4. **The surrender decision** (section 4): the master's weighing, his character, running and giving
   up, and the officers' reports. Replaces the 2-cable rule. Needs step 3 for the shot near him.
5. **Possession by boat** (section 5): the boat's officer going alongside, prize crews, the boat made
   fast astern, men away from the guns, and the order. Replaces the stand-in.
6. **The escorts turn hostile** (section 6): seeing a strike or a boat, suspicion on a gun heard, and
   the fight at long range checked in play. Needs steps 2 and 5.
7. **Holding fire** (section 7): the check at each gun for both sides, the first lieutenant's
   report, and the god view's fouled line.
8. **The level and its demo script** (section 8): par proven by a test, the letter, the help and
   the player guide, the god view's layers, and the overnight record's stand-ins retired.

**Not in this plan:**
- real harm, water in the hull, foundering (G1, G3);
- true bow chasers and the ship's pitch (G2);
- prisoners;
- prize and head money;
- the lugger retaking a prize;
- a hail answered in French;
- the escort's private signal (the secret recognition signal of the day);
- running ashore or taking to the boats.

## Questions for the user

Each has the answer this plan assumes unless you say otherwise.

1. **The ship's name.** The plan reads "Apollo" in your direction as the *Pelican*. Right?
2. **What turns the escorts hostile.** Assumed:
   - A gun heard makes them suspicious: they clear for action and stand towards it.
   - They are sure, and fight, once they read the British colours, see through the French ones, or
     see a merchant strike to her or her boat pull to a merchant.
   - Today a gun heard makes them sure at once.
3. **The convoy once gathered.** Assumed: it sails on for Brest at the slowest vessel's speed,
   which puts a clock on the player besides the fog. Or should it lie at the rendezvous all day?
4. **Fooled longer?** A merchant keeping station a cable astern of the sloop sees through French
   colours as she arrives (1½ cables). Assumed: every master, for now. Should a trusting master be
   fooled for longer, by character?
5. **A warning shot without quarters.** Assumed: allowed. One gun's crew loads and fires it in about
   two minutes. Or must the ship be at quarters?
6. **The margin for a friend in the line of fire.** Assumed: the same for every captain, French and
   British. Should an eager French captain take more risk, and a careful one less?
7. **The prize after possession.** Assumed: she lies to under her prize crew until the sloop comes
   back. An order for the prizes to follow her could come later.
8. **The bow chasers.** Assumed: the warning shot uses the foremost broadside gun that bears, and
   says so when none does; true chasers wait for G2. Or do you want G2 built now, with the
   before-and-after check of every level that comes with it?
9. **What you saw of the escorts.** Did the gun-brig and the lugger fail to fire on you at long
   range in your UAT, or had you not reached the fight? (Step 6 checks it either way.)
10. **The gun-brig's guns** (still open from the overnight record): twelve French long 6-pounders as
    now, or the ten 4-pounders of gunboat no. 93?
