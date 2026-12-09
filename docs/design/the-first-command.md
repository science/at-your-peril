# The First Command: a Sloop and a Scattered Convoy, 1796

Status: **proposed, revision 2** (2026-12-09). The user answered revision 1's ten decisions and
rewrote the fight; this revision takes those answers in. What is still open is in the last two
sections: "Pushback on the user's answers" (the reasons) and "Open questions for the user" (one
line each).

Research behind it, with every figure cited:

- `docs/references/first-command-ships.md`: the vessels (brig-sloops, French brigs, luggers, the
  chasse-marée, a sixth rate, the guns).
- `docs/references/first-command-setting.md`: the rank and commission, orders, the coasting trade,
  prize law and head money, the *Gazette*; its addendum covers the 1790s, false colours and the
  weather after a south-easterly blow.

## Revision 2: what changed

Read this list first; each item says where the change is.

1. **The year moves to 1796,** in the French Revolutionary War (the user: start earlier than the
   novels). The player is a first lieutenant promoted commander after the Glorious First of June
   (1794), when the first lieutenant of every ship of the line in the action was made commander,
   and is appointed to a sloop two years later. The research prefers 1795; the year goes with the
   ship (open question 1). See "The narrative intro".
2. **The ship changes, because the Cruizer class barely existed before 1798** (three were launched
   in 1797–98). Recommended instead: the **Albatross class**, eight brig-sloops of 1795–96 by the
   Cruizer's designer, with her beam, depth of hold, rig and guns, four feet shorter. The
   alternative is a Cormorant-class ship-sloop, which is quicker to build. Open question 1.
Answer: Let's use Albatross class and the ship "Pelican" https://threedecks.org/index.php?display_type=show_ship&id=5730 16x 32 lbs carronades (we'll need bow chasers logic for this scenario too). The 32 lbrs were reportedly too heavy so that makes this fight harder, and if the captain does well, he might be rewarded by being able to swap in 24 lb carronades after the mission. The ship will presumably not handle quite as well with the heavier guns (or adjust as suitable for the consequence and reason why 32 lbrs were swapped out later for 24's)
3. **The fight is the user's scattered convoy in open water.** There is no coast, no rocks and no
   battery, so the coast, depths and grounding are gone from the work. See "The fight".
4. **False colours are the centre of the level** (the user). New engine work: the colours each
   vessel shows, and what each French master believes the sloop to be. See "False colours".
5. **Fog becomes engine work, not story.** The fog lifts to open the level and closes in to end it,
   and merchants escape into it. A visibility model in `src/weather/` is needed, and it can be
   built now (item V).
6. **The boat sent to take a merchant** (the user's cutter with ten men) can take only a merchant
   that cannot run: one damaged in the gale, or lying to. See "Pushback", 3.
Answer: A boat can "strike" under threat as well, and while it can try to escape later, there are potential consequences for striking and then retreating.
7. **Par is the user's:** both escorts beaten and one merchant taken. Worse brings disrepute,
   better brings accolades, and the first level is generous with accolades. Whether "sinking"
   means sinking is open question 4.
8. **Reputation can be stained.** Taking merchants while leaving the escorts unfought marks the
   captain a prize-hunter, which only a later gazetted action washes out. Firing under false
   colours is a worse stain.
9. **Working up becomes a prologue with a different captain,** a post captain who is never the
   player's character.
Answer: yes, and the narrative should make that clear (by not naming the post captain) and making clear that this is a mini-game designed to familiarize the player, and the "real" game happens after. Otherwise the player can become invested in the frigate and the captain, which we don't want. We want the player salivating at getting promoted to a frigate - as in O'Brian, it's a dream beyond wild imagination.
10. **The career is a game of reputation, wealth and interest** (patrons at the Admiralty), never a
    score. Later, a sound reputation brings Admiralty orders and special service.
Answer: Yes, and of course, the heart of the game, which I forgot to mention: it's a game about ship "unit cohesion" -- getting to know the officers and crew, developing mutual loyalty and respect, and becoming an effective team. O'Brian has the "Sophies" mostly dispersed which hits Aubrey hard, and then he slowly recovers them and builds a new crew on Surprise.
11. **From the 1790s research** (the setting note's addendum): the gun-brig fights hard, because a
    French decree made her officers liable to death for striking to less than double their force;
    ransoming a prize was forbidden, so it is not offered; the prize shares and the £5 head money
    of 1793 are the same as revision 1 used; and three documented cases show false colours working
    to contact range in fog, failing at three miles to a recognition signal, and helped by a hail
    answered in good French. See "False colours" and "What each French vessel does".
12. **The decisions taken are recorded** in `decisions.md` (2026-12-09).

## The user's direction (2026-12-09)

**First round.** Test as you fight: start building the game itself, with working up as its
training. A career ladder as the scaffold, following the shape of the Aubrey novels, starting with
a newly made master and commander. A first real fight near the French shore against two small
warships escorting a cargo ship: "capture, sink, burn or destroy", prize money from captures,
reputation from any success. A shipyard to build many vessels, each close to a historical class.

**Second round, the user's scenario, verbatim:**

> I'd make a suggestion to make this an easier level to build.
>
> > A strong ( unusual?) southeastern wind has been blowing hard for 3 days, along with fog to the
> > deck; an inauspicious start to your new command. "How are we going to find something to fight
> > or capture, if we can't see the bowsprit?" [Color from an officer to build characters]
> > Suddenly the fog lifts to the north and a lookout calls out a contact 3 miles northeast.
>
> That's the "strong start" and the fight is in open water: the convoy has been scattered and is
> trying to assemble itself. There's an opportunity here to hoist french colors and try to get
> closer before attacking, which might be suggested/noticed by the crafty bosun if the captain
> doesn't try it. It's vital to strike those colors and hoist Navy ones before attacking, and the
> FL will notice that. The fog continues to clear, and begins to show the scattered convoy. The
> prize money and the armed vessels are not clustered in convoy, so it's possible to sink or
> capture merchants possibly without fighting the armed vessels, but a loss of reputation ("money
> grubber") might attach to the captain as a stain needing washing out in the press. But the
> fight is relatively easy in the sense that the two armed french ships are together but neither
> is a match at close range, so if they are closed or scared off, the convoy should be relatively
> easy to take. It's possible to lower a cutter with 10 men to take a merchant ship, to increase
> the prize money without distracting from the necessary fight. The normalized playthrough would
> be: sneak in close to the scatter of ships with false colors. Drop the cutter in the water to
> sail towards one of the merchants. Move towards the two armed ships, drop colors at close range
> and fight, with a faily easy victory if those tactics work. Then try to catch as many merchants
> as possible, with some escaping into the fog as the means to end the episode.
>
> Par would be sinking the two enemy ships and capturing one merchant. Doing worse is disrepute of
> varying degrees, and doing better is accoldades. We prefer the play gain accolades earlier in the
> campaign.

## Decided (2026-12-09)

The user's answers to revision 1, as they now stand:

- **The first command is a commander's sloop** (the user: yes). Revision 1 named the Cruizer class;
  the earlier year rules it out, so the class is open question 1.
- **The enemy is a naval gun-brig, an armed lugger and four chasse-marées** (the user: agree). The
  brig-corvette is kept for a later, harder fight.
- **No battery, shore or rocks:** the fight is in open water. Boarding against resistance stays out
  too; vessels are taken when they strike, and possession is taken by boat.
- **Working up is a prologue with another captain.** If it is played first, it is played as a post
  captain who is not the player's character.
- **The player's name is asked for at the start,** with an invented default.
- **This scenario is milestone 2's target,** replacing the French-frigate demo; the roadmap is
  revised to match.
- **The orders come from the commander-in-chief of the Channel Fleet** (invented, not a historical
  admiral), so the admiral takes a share of each prize. Later, a sound reputation brings Admiralty
  orders and special service.
- **It is a game of reputation, personal wealth and interest,** not a score. Money is read in
  pounds in letters; reputation in letters, the *Gazette* and what follows; interest in who at the
  Admiralty will help him.
- **False colours are the level's centre.**

## The narrative intro

A short chain of letters and scenes, read in the REPL with a pause between them, as working up's
letters are now. The texts follow the real ones quoted in the setting note and are presented as
period-style, never as copies.

1. **The commission, 1796.** The player was first lieutenant of a ship of the line at the Glorious
   First of June, 1794, and was promoted commander with the first lieutenants of the fleet. Like
   most new commanders he waited ashore without a ship. Two years on, the sloop's commander is made
   post and the player is appointed into the vacancy. "Commander of His Majesty's Sloop the
   *[name]*", the body in the Admiralty's form, and the attested close: "Hereof nor you nor any of
   you may fail as you will answer the contrary at your peril. And for so doing this shall be your
   Warrant." This is the title card.
2. **Joining her at Plymouth.** She lies in Cawsand Bay. The side piped, her officers on the
   quarterdeck, the commission read aloud to the ship's company ("reading himself in", which made
   the command lawful). Her officers in a sentence each: two lieutenants, the master, the surgeon,
   the purser, the boatswain, the gunner. **Her company is a good one,** worked up under the
   commander before him: the strong crew, and the game's baseline of competent officers, set in the
   story.
3. **The orders.** From the commander-in-chief of the Channel Fleet: cruise between named points of
   the Breton coast, "intercepting the enemy's armed vessels and coasting trade", "to take, sink,
   burn or otherwise destroy", gather intelligence, a cruise of some weeks, a rendezvous.
4. **The passage (optional, a few minutes).** Two days, compressed. One skippable exercise: her
   guns fired at a cask (`npm start great-guns`, in the sloop), so the player learns her reach
   before it matters.
5. **The blow and the fog.** Three days of a hard south-easter, then the wind falls and the fog
   comes down (see "Pushback", 2). An officer's line sets the mood and shows his character: "How
   are we to find anything to fight, sir, when we cannot see the jib-boom?" Then the fog lifts to
   the north, and the masthead hails: a sail, three miles to the north-east.
6. **The reckoning.** The player's letter to the admiral, written from what happened (coded now,
   drafted by the game master in milestone 4); the admiral's reply; the *Gazette* if the action
   deserves it; the prize agent's letter with what is expected and when. Defeat has its letters:
   the loss of a King's ship meant an automatic court martial.

## The fight: the scattered convoy

### The situation

- **Place.** Open water in the western Channel, north of the Breton coast and out of sight of it. A
  small convoy bound along the coast for Brest was blown out to sea and scattered by the three-day
  south-easter, and is trying to gather again at its escort's rendezvous.
- **Weather.** The gale has blown itself out. A light to moderate breeze (force 2 to 3) and an old
  sea still running, which rolls the guns. Fog patches drift with the breeze, lifting at the start
  and closing in towards evening.
- **The sloop** comes out of the fog with the vessels scattered across some miles of sea in front
  of her. They have not made her out.
- **The convoy:**
  - **A naval gun-brig** of 10 to 14 guns and about 80 men, the escort's commander.
  - **An armed lugger**, a privateer lent to the escort, 8 to 10 small guns and some 50 men; fast
    and weatherly. The two escorts keep together.
  - **Four chasse-marées** (Breton three-masted coasting luggers of about 40 tons and five men each),
    laden with stores for Brest, scattered. The seed draws each one's state: sound and sailing for
    the rendezvous; damaged in the gale (a lug yard sprung, a mast gone), so slow; or lying to,
    waiting for the escort to find her. One has soldiers aboard.
- **Forces.** Neither escort is a match for the sloop at close range, and together they are not
  enough if she closes them hard. At long range their guns tell and hers barely do, if she carries
  carronades (open question 1).
- **The end.** The fog closing in at evening: whatever is out of sight then has escaped.

### False colours

The user's centre of the level. In the period a ship could show another nation's colours to close
or escape an enemy, provided she hoisted her own before she fired: that was a lawful ruse of war,
and firing under false colours was perfidy (the setting note's addendum gives the sources and
documented cases).

- **Each vessel shows colours:** none, her own, or another nation's. The sloop carries French
  colours in her flag locker, as ships did for this purpose.
- **Each French master believes something about the sloop:** a friend (a French corvette, or a
  privateer come to join), a stranger he is not sure of, or an enemy. What moves his belief:
  - **the range,** because the closer she is, the more a seaman sees of her British build, the cut
    of her sails and her rig;
  - **her conduct:** making straight for the escort, a boat lowered and pulling for a merchant, a
    course no Frenchman would steer;
  - **a challenge:** the escort makes the private signal (the secret recognition signal of the
    day) and the sloop cannot answer it;
  - **his character,** drawn by the seed, as the coded captain's is now: a suspicious master
    challenges sooner.
- **Believing her French, the merchants come to her** for protection, and the escorts let her
  close. Believing her British, the merchants run for the fog and the escorts stand off at the
  range their guns favour. The ruse is worth what it gains before it is seen through.
- **The officers notice.** If the French have not made her out, an officer offers the ruse: "[The two nearest merchants have altered course towards us. I believe] they
  take us for one of their own, sir. Shall we show them French colours?" (who says it is open
  question 3). Before any gun is fired under false colours, the first lieutenant asks: "Our own
  colours first, sir?" A yes hoists them at once, and the guns fire after. The captain can still
  insist on firing under French colours, and it is recorded against him as perfidy, the worst stain
  of all (open question 6).
- **A hail in French.** A French master who hails the sloop is answered in French by an officer who
  speaks it well, which can hold the ruse a little longer; badly answered, it gives her away.
- **What the record shows** (the setting note's addendum, A.5): the sloop *Wolverine* closed two
  French luggers in Channel fog in 1799 under Danish colours, hoisted her own only when a lugger's
  bowsprit was in her rigging, and nearly lost the fight that followed; the frigate *Boston*'s
  French colours were seen through at three and a half miles in 1793, when she could not answer a
  recognition signal; the frigate *Diamond* in 1795 passed where the flag alone would not have
  done because she was hailed and answered in good French. So the ruse can work to contact range,
  or fail at miles, and the challenge is what decides it.
- **The moment of the change is the player's choice.** Too early and the escorts open the range;
  too late and the French see through it first, or he is too close to hoist and fire in time.

### What each French vessel does

Each vessel has her own commander from the coded opposing captain (`the-opposing-captain.md`),
extended from one opponent to a convoy: a drawn character, a plan, a belief about the sloop, and
the convoy's common aim of gathering at the rendezvous and going on to Brest.

- **The chasse-marées** sail for the rendezvous if they can, or lie to and wait. Believing the
  sloop French, they close her. Believing her British, the sound ones run for the fog. Overhauled
  and fired on in earnest, or reached by an armed boat, a master heaves to and strikes. The one with
  soldiers aboard strikes only to the sloop, not to a boat.
- **The gun-brig** gathers the convoy. Seeing an enemy, she stands between the sloop and the
  nearest merchants and fights at the range her guns favour. She fights hard: a decree of the
  Convention made the officers of a small warship who struck to less than double their force,
  unless she was sinking, liable to death as traitors (the addendum, A.1). A sloop is not double a
  gun-brig, so her commander strikes only when she is shot to pieces, or runs for the fog. Her
  people are brave and less practised than the sloop's at the sails and the guns.
- **The lugger** keeps with the gun-brig and out of the sloop's reach. If the gun-brig is beaten,
  she runs; a bold character tries to retake a prize while the sloop's boat is away.

### The boat

The user's cutter with ten men, lowered to take a merchant while the sloop goes for the escorts.
The boats' lifecycle is built (`src/crew/boats.ts`). A boat cannot catch a chasse-marée that is
sailing, so her target is one that cannot run: damaged, or lying to. She takes possession, the
boat's crew becomes the prize crew, and the prize sails in company or lies to for the sloop. The
sloop is ten men short at her guns while they are away.

Answer: Yes, and this creates a dilemma. Two french merchants close to the ship, believing it French. So it would be easy money to take them immediately. But it would make the fight with the warships harder because they will try to keep range from the ship and use their long guns. I think it's important that the captain's ship be faster or the level can't really be completed, but it should be a harder fight and maybe a long range ball can damage sails, rigging, mast or rudder, changing the fight itself. If the captain ignores the merchants, he can close to the enemy warships much closer without detection, which makes that part of the fight easier, but makes it harder to capture merchants (but not impossible - there's one merchant following one of the warships, so that one should be easy to capture in all scenarios).

### Outcomes, and what each is worth

Prize law of the 1790s from the setting note's addendum. All of it is told in letters.

- **Head money:** about £5 for every man aboard an armed enemy vessel at the start of the action,
  paid whether she is taken, sunk or burned. The gun-brig is worth some £400 of it, the lugger
  some £250.
- **A vessel taken and sent in** is condemned and sold with her cargo. A merchantman pays only this
  way; one burned or sunk earns nothing. An armed vessel taken earns her value too, and the Navy
  might buy her into the service.
- **The commander's share** of prize money: three eighths, of which the commander-in-chief takes
  one, so two eighths to the player. The rest goes to the officers and people by the period's scale,
  and his people notice what they get.
- **Par: both escorts beaten (taken, sunk or burned) and one merchant taken** (the user). The
  admiral approves, the action is gazetted, the prize agent writes.
- **Better than par** (both escorts taken rather than destroyed, most of the merchants taken, few
  of his people lost): accolades. The admiral's warm letter, his first lieutenant's promotion, the
  notice of the Admiralty and a patron's interest. The first level is generous with them, as the
  user wants.
- **Worse than par:** disrepute by degrees. One escort escaped: a cool letter. Merchants taken and
  the escorts never engaged: the prize-hunter's stain, kept in the career until a later gazetted
  action washes it out. Everything escaped: a dry letter, and no court martial.
- **Fired under false colours:** the stain of perfidy, whatever else was won (open question 6).
- **The sloop lost** (struck to the escorts): a court martial, its verdict depending on the conduct
  shown. Losing is part of the career, not the end of the game.

Every prize crew weakens the sloop and every prisoner must be guarded. Burning keeps the men and
throws the money away. Ransoming a prize back to her master, once common, was forbidden by the
prize act of 1793, so it is not offered. That is the decision behind "capture, sink, burn or destroy".

### The smart way

Following `the-smart-way.md`, the level is proven beatable before it ships: the match harness
(`src/cli/match.ts`) plays the coded sloop against the convoy, and a test proves the user's normal
playthrough reaches par on most seeds. Ideas left for a player to find beyond it: approach from
where the escorts will be slowest to see through the ruse; send the boat to the merchant the
escorts cannot cover; take the escorts rather than sink them (more money, more credit, more prize
crews to find); keep a merchant believing the sloop is French until the boat is alongside her.

Answer: The "normal way" would be to remain under false colors and close to the warships and open fire within carronade range, which is a pretty easy fight. The "smart way" would be to capture the two merchants who approach: simply firing 32 lbr ahead of them will cause them to strike and the cutter can send enough men to take both (5 men for each merchant) while the ship then sets sail towards the warships. Then having to beat the warships and capture the merchant there. The fourth merchant may be almost impossible to capture before it reaches the fog.

## What the game needs for it

Each item says whether the user's current UAT is likely to change the code under it.
"Independent" means it can start now.

### S. The shipyard (independent, except S6)

A class today is a hand-written data file (`src/ship/classes/*.ts`) whose hull and rig
coefficients are fitted by `src/trials/calibrate.ts` to targets in `src/trials/targets.ts`, then
given its sail tables by `src/trials/sail-table.ts` and checked by `test/trials/`. The shipyard
turns that craft job into a process.

- **S1. A class sheet and its checks:** every field of `ShipClass` with its source and whether it
  is an estimate; `src/ship/validate.ts` extended to check completeness and sense (sails over the
  hull and on spars that exist, guns that fit their ports, a complement that can man them).
- **S2. Targets where no trials survive,** which is every new class: scaled from a documented sister
  by Froude's law, spars and sails by Steel's rules, period judgements ("fast and weatherly") as
  bounds, every one marked as an estimate.
- **S3. Sea trials for any class:** `npm run trials` and its polar for any class in `SHIP_CLASSES`.
- **S4. The brig rig:** two masts, the main carrying square sails and a boom mainsail that plays the
  spanker's part. Needed for the gun-brig in any case, and for the player's sloop if she is the
  Albatross brig.
- **S5. The decked lug rig:** the lugger and the chasse-marée, the cutter's lugs at a larger scale.
- **S6. The crew for any rig** (after the UAT). The crew's code names the frigate's masts and sails
  in about 44 places (heaving to backs the `mizzen` yards; the master brails up the `spanker`). The
  fix names sails by role, each class saying which of hers plays each role. Its scope depends on
  open question 1: the gun-brig needs only the hands' work (tacking, wearing, heaving to, making
  and taking in sail), because French vessels have no officers who notice; a brig for the player
  also needs the master's whole repertoire (the speed keeper, laying a vessel aboard, his advice).
  Until the UAT's fixes land, the new classes run through the existing crew tests and the failures
  are written down, so S6 is a known list.
- **The classes:** the player's sloop; the French gun-brig (a scaled stand-in first, so the fight
  can be played early); the armed lugger (from the *Bon Marcel*'s museum plans); the chasse-marée.

### V. Fog and visibility (independent)

A visibility model in `src/weather/`: fog patches or a bank whose edge drifts with the wind, how
far a lookout can see at a place and time, the fog lifting at the start and closing in at the end.
Sighting reads it: a vessel beyond the visible distance is not seen, and the watch on vessels
(`the-watch-on-vessels.md`) loses her. It must not draw from the world's random-number generator
in levels without fog, or every golden hash and every par would move. It also serves signals in
poor visibility and the fall of shot later (`roadmap.md`, cross-cutting work).

### F. Colours and belief (the colours independent; the belief after the UAT)

The colours a vessel shows, as ship state, in the frame and in what the captain perceives; the
orders to hoist French colours and our own; each French master's belief about each stranger, moved
as "False colours" describes; the escort's challenge by private signal; the officers' two notices;
the stain of perfidy. The belief lives with the opposing captain's mind
(`src/orders/captain.ts`), which the sham fight's UAT may change.

### G. Real fire, striking and sinking (after the UAT)

The sham fight's umpires already rule where each ball strikes, how far it sweeps the deck and what
it hits (`src/orders/rulings.ts`, `raking-fire.md`). Real fire turns those rulings into real harm:
men killed and wounded by station, guns dismounted, the hull holed. Striking becomes the
commander's decision by damage, casualties, the odds and his character, in place of "ruled
beaten". If sinking is in (open question 4), shot holes at the waterline admit water, the pumps
fight it, and a small vessel can founder.

### E. A scattered convoy (after the UAT)

The coded captain fights one enemy. Here six French masters share an aim: gather at the rendezvous
and go on. New: the rendezvous, the gun-brig gathering the convoy, each merchant's state from the
gale, an escort's choice between covering a merchant and engaging, a merchant master who closes a
friend, runs from an enemy, lies to, or strikes. Built on `captain.ts`, `captain-rules.ts` and
`routines.ts`.

### B, P. The boat, prizes and prisoners (after G and E)

A boat sent to take a vessel; possession taken; the boat's crew as the prize crew; a prize sailing
in company; prisoners counted and guarded; head money counted at the start of the action.

### W. Sighting in stages (with V)

Inside the visible distance, a vessel is known in stages as she closes: a sail; a brig, a lugger;
French colours; her guns. The watch on vessels keeps her course and speed, as now.

### K. The career and the intro (independent)

A career save beside the progress saves (`src/cli/saves.ts`): name, rank, ship, date of seniority,
head and prize money owed and paid, the record of actions gazetted, stains and how they were washed
out, the patrons whose interest he has. Kept as facts, never as a number. The intro's letters and
scenes, the letters after the fight, a career entry in the level menu.

### O. Orders and words (after the UAT)

New orders: hoist French colours, hoist our colours, send the cutter to take her, take possession,
burn her, chase or engage a named vessel among several. Every order goes through the parser, so
each needs its intent, lexicon frame, fixtures, Jev verb, the model's kind and a paid re-record.
Written before the pending re-record, they ride in the same paid run.

### Removed by the user's answers

The coast, rocks, depths, grounding, the battery and the anchorage line; a draught for every class.
They return with the coastal levels of a commission (milestone 5).

## Work breakdown

In order, test-first, each step landed green. **Phase 1 needs nothing from the user's UAT.**

### Phase 1: the shipyard, the fog and the story (can start now)

1. **S1, S3:** the class sheet, the class checks, sea trials for any class.
2. **The player's sloop** (S2, and S4 if a brig): class data, targets, calibration, sail tables, the
   sea-trials report, her guns and quarter bill.
3. **The audit for S6:** the crew tests run against the new rig; the failures listed, not mended.
4. **S5:** the decked lug rig; the lugger and the chasse-marée.
5. **The gun-brig,** first as the scaled stand-in, then from a documented class.
6. **V:** fog and visibility, and sighting limited by it.
7. **F, first part:** colours as ship state, in the frame, the perceived view and the god view.
8. **K:** the career save and the intro's letters, playable as a chain that ends at "a sail, three
   miles to the north-east".

### Phase 2: the fight (after the UAT's fixes land)

9. **S6:** the crew by role, from the audit's list.
10. **G:** real fire, striking, and sinking if it is in.
11. **E:** the scattered convoy.
12. **F, second part:** belief, the challenge, the officers' notices, perfidy.
13. **W:** sighting in stages.
14. **B, P:** the boat, prizes and prisoners.
15. **O:** the new orders, then one paid re-record.
16. **The level:** the scenario, the user's playthrough proven to reach par by a test, the letters
    after it, a demo script played through the REPL as its acceptance test, the god view's layers
    (fog, colours, each French master's belief, prizes), the help and the player guide.

## Pushback on the user's answers

Each is short; the question it leads to is in the next section.

1. **The Cruizer class is too late for 1796.** Only three of the design were launched by 1798, and
   none before December 1797. Two classes of 1794–96 fit a new commander in the Channel (from the
   Navy's list of sloop classes and the class articles):
   - **Albatross class, brig-sloop,** 8 built 1795–96, designed by William Rule (the Cruizer's
     designer): 96 ft on the gundeck, 30 ft 6 in beam, 369 tons burthen, 121 men, sixteen 32-pounder
     carronades and two long 6-pounders. The same beam, depth, rig and guns as the Cruizer, four
     feet shorter, so the ships note's Cruizer research carries over almost whole. Three were built
     of fir, which rotted fast: a fact of a sloop's life the story can use.
   - **Cormorant class, ship-sloop,** 7 built 1794, by Rule and Henslow: 108 ft on the gundeck,
     29 ft 7 in beam, 423 tons, 121 men, sixteen long 6-pounders as built (carronades later; the
     date is not found). Ship-rigged, so the crew's code works for her as it is, and she can be made
     by scaling the Apollo as the Thames was: the quickest way to a playable first fight.
   - The others of those years were few (the Pylades, Hound, Hawk, Bittern and Diligence classes,
     two to eight ships each) or experimental (the Dart class).

   **The year goes with the ship.** The research's best year is the late spring or summer of
   1795: the promotion fresh, commanders still few (167 in 1794), the battle fleet lying in Torbay
   while sloops and frigates worked the coast, fog commonest. But an Albatross brig in 1795 would be
   new from the builder with a new company, which loses the strong crew; in 1796 she has been worked
   up for a year. A Cormorant in 1795 has had a year already.

   **The ruse favours the carronade brig.** Carronades hit hard close in and barely reach beyond
   about 500 yards, so closing under false colours is the very thing that makes her fight winnable.
   With long 6-pounders the sloop can fight at a distance, and the ruse is worth less. On the user's
   question: "sloop" was the commander's rating, not a rig. A sloop could be ship-rigged or
   brig-rigged; ship-sloops were the commoner in the 1790s, brig-sloops after 1803.

2. **Fog and a hard wind rarely go together.** Sea fog forms in light winds; above about force 4
   or 5 the result is low cloud, not fog (the addendum, A.6). That fog follows as the south-easter
   falls light is inferred from how sea fog forms; no source describes the sequence. Recommended
   sequence: three days of hard south-easter, which blew the convoy out to sea and
   scattered it; then the wind falls and the fog comes down in the calm after; then it lifts with a
   light breeze. The officer's line and the strong start stay.

3. **A boat cannot catch a sailing chasse-marée.** They were fast and weatherly; a ship's cutter
   under oars or a lug makes four or five knots. So the boat's merchant is one that cannot run,
   damaged in the gale or lying to, and the seed decides which merchants those are. That keeps the
   user's tactic and gives the scatter a reason to matter.

4. **"Sinking" was rare.** Wooden warships seldom sank from gunfire: they struck, and were burned
   afterwards if they could not be brought away. Small vessels could founder. If par means sinking
   literally, the game needs a flooding model (holes at the waterline, the pumps, foundering), which
   it does not have. Recommended: par says "beaten: taken, sunk or burned", and a simple flooding
   model is built so a holed lugger can founder.

Answer: no - it's fine to be so damaged that the ship cannot function. We do need a damage model that causes a ship to be ineffective: rigging or sails cut; or taking on water such that it sails too slow and turns very poorly.

5. **The boatswain proposing the ruse.** A warrant officer offering the captain a ruse on the
   quarterdeck would be unusual; a first lieutenant or the master would. The boatswain's character
   can still show: he brings up the French colours from the flag locker with a grin and a word.

Answer: agree

## Open questions for the user

Each with a recommendation; a one-word answer is enough.

1. **The player's sloop and the year, as a pair:** an Albatross-class brig-sloop in 1796
   (recommended: the ruse and the carronades fit, and the Cruizer research carries over), or a
   Cormorant-class ship-sloop in 1795 (the quickest build and the research's best year; long guns,
   so the ruse is worth less).
Answered above. 

2. **The weather:** the gale, then the calm, then the fog (recommended), or fog in a gale as first
   written.
Answer: Yes, gale, becalmed, fog, the light airs which causes the ship to steer to the north, when the fog breaks up at day break, yielding the sighting.
3. **Who offers the ruse:** the first lieutenant, with the boatswain's line as he brings up the
   colours (recommended), or the boatswain himself.
Answer: The boatswain becomes a named NPC and someone who will follow the captain as Bonden or Killick followed Aubrey.
4. **Sinking:** "beaten: taken, sunk or burned" as par, with a simple flooding model so small
   vessels can founder (recommended), or no sinking at all.
Answer: yes - foundering is enough. I think once a vessel is foundered, the FL could comment that the ship is inoperable and further firing is unneeded. For now that's enough; for the future roadmap, further firing would be inhumane. The crew must be rescued before the ship is burned.

5. **The boat's target:** only a merchant that cannot run, damaged or lying to (recommended).
Answer: or struck
6. **Firing under false colours:** possible only if the captain insists past the first
   lieutenant, and then a stain of perfidy (recommended), or not possible at all.
Answer: I think firing under colors is possible but means the scenario is unwinnable. No matter the outcome, the captain is discharged from the navy.
7. **The sloop's name,** once the class is settled: invented and checked against the novels and the
   Navy List. Candidates: *Whimbrel*, *Shearwater*, *Turnstone*.

## Out of scope

- The coast, rocks, depths, grounding and batteries (the user's answer); boarding a vessel that
  resists.
- Sealed orders, a sea area of days, encounters generated by the station: milestone 5.
- Officers with attributes other than par: milestone 3.
- The career beyond the first command, promotion and the next ship: in its own plan after this
  level.
