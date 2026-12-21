# The ship's company, first steps: nerve in action, belief in the captain, the officers' skills

Status: **go-ahead for K1 to K3 behind `--nerve`** (the user, 2026-12-19, ticket T111). K1 and K2 are built, by
session 21 ("As built: K1 and K2", below); K3 and the captain wounded are ce's, K4 is 4b's. It expands `ships-company.md`'s work breakdown into a milestone plan, brought forward into chapter 1 as
`the-full-game.md` proposes (roadmap step 4, "the officers' skills"), and built around nerve in action, the user's
"vital element". The research behind it: `docs/references/morale-in-action.md` (crews in action, 1796 to 1814) and
`docs/references/ships-company-research.md` (the station and quarter bills, discipline and punishment, cutting-out
actions, men risen from the lower deck).

## The user's direction, verbatim

> It will be the vital element and why a popular captain that the crew believes in wins fights. That's both good
> for RPG motivation and period accurate. (2026-12-18, of nerve in action)

> A game about ship "unit cohesion" -- getting to know the officers and crew, developing mutual loyalty and respect,
> and becoming an effective team. (2026-12-09)

And what the user settled for the company on 2026-12-05 (`ships-company.md`): rapport is one number per person and
per group, with a separate confidence, and a ledger keeping the causes; no numbers in the game, the player learns
the ship's mood through people whose reports are filtered by their own rapport; skill and rapport go well above
par as well as below it; named hands; cutting out planned in parts and resolved in beats.

## The plan in brief

The ship's people stop being a fixed, perfect machine. Each group of the quarter and station bill has a **quality**
(the mix of its men: able, ordinary, landsmen, drafts, foreigners), a **confidence** in itself and the ship, and a
**belief in the captain**. In action each group has a **nerve** that holds while the guns are served, wears down as
men fall around it, under a raking fire and with fatigue, and at a **shock** (the captain or most officers struck
down, an explosion or a cry of fire, a gun bursting, the enemy coming aboard, an order to board) may break, mostly
all at once: the guns served slower, men slipping below, a party that will not board, and at the end the people
looking aft for the colours to come down. A core of eight to twenty men fights on.

Where a crew breaks is set by its quality and its belief in the captain. A popular captain whose people believe in
him fights on past the point where a hated one's crew runs below. That belief is made by the captain's treatment of
his people over missions (the ledger), and shown in a fight by what the officers say and the ship does, never as a
number. The captain has the period's remedies as orders: the hatches laid and a guard posted, an officer sent to
the flagging guns, a cheer, the colours declared nailed, his own example on the quarterdeck. The enemy's crews have
nerve too, and a French captain strikes when his people will not fight on, as well as by his tallies.

Around that core come the first pieces of the company that `the-full-game.md` brings forward: the officers' skills
as modifiers either side of par, the treatment ledger that replaces the career's single numbers for spirits and
regard, confidence built by results, and the first promotions as choices between missions.

## Where it follows from

What exists, and what each step reads or replaces:

- **The quarter bill** (`src/crew/quarter-bill.ts`): every class has gun crews (one per pair of guns), the sail
  trimmers, boarders and marines, with men in each. Casualties are drawn among them by the ship's own dice
  (`damage.ts`); the first lieutenant makes up crews short of men (T19); work parties take men away (`parties.ts`).
  These are the groups nerve is kept for.
- **`CrewSkill`** (`src/ship/types.ts`): the captain's seamanship, the master's skill and the company's training,
  one set per ship, read by the sailing and gunnery models. `AVERAGE_CREW` is par.
- **The career** (`src/exercise/career.ts`): each officer's **regard** for the captain and the company's **spirits**,
  small hidden whole numbers (about -3 to +3), moved by scenes and outcomes (`standing.ts`, `scenes.ts`,
  `service.ts`), and a **ledger** of obligations and grudges ashore with their causes.
- **Officers who keep their doubts** (`raid.ts`, `flawsIn`): at the raid's council an officer whose regard is below
  -2 does not raise the flaw he sees. The first consumer of rapport, already built.
- **Fatigue** (`sweeps.ts`, ce): men back from the sweeps load slower for a time (`TIRED_LOADING`), and the first
  lieutenant reports the sweeps tiring. Nerve's first input from fatigue is here.
- **Striking** (`strike.ts`): a French captain strikes by his resolve and what he has been told of his men down and
  guns dismounted. It reads no nerve yet; `the-full-game.md` (pillar 1) adds a broadside's shock to it later.
- **The officers' findings** (`findings.ts`): every officer's report is a finding with a role, a nature and a matter;
  nerve's reports join them.

## The models

### 1. The company in groups

The groups are the quarter bill's and the station bill's (the research note, section 1): each gun crew, the sail
trimmers, the boarders, the marines, the powder division; at sea the topmen of each mast, the forecastle men, the
afterguard and the waisters. A man belongs to one quarter and one station, as he did; the game keeps groups, never
250 men.

Each group carries, hidden:
- **Quality:** from its mix of ratings (able, ordinary, landsman) and of how they came (volunteers, pressed men,
  drafts from the receiving ship, foreigners, followers of the captain). Set at commissioning, moved by losses and
  new hands. Three bands for the model, poor, ordinary and good, read from the number.
- **Confidence:** its belief in itself and the ship. Built by success (exercises well done, actions won, prizes),
  lost by failure, defeat and heavy losses.
- **Belief in the captain** (the design's rapport): how it stands with him, from the ledger of his treatment
  (model 5). The career's company `spirits` becomes the average of the groups' belief; each officer's `regard`
  becomes his own rapport.

Par is today's ship: every group ordinary in quality, confidence and belief, and `CrewSkill` derived from the groups
equals `AVERAGE_CREW` exactly. Golden and every replay are unchanged at par.

### 2. Nerve in action

Each group at quarters has a **nerve**, started when she beats to quarters from its confidence and its belief in the
captain, by its quality:
- **Worn down** by the share of the group struck down at its own guns, by a raking fire along its deck (raking-fire.md
  already knows which guns a raking shot sweeps), by fatigue, and by being plainly outgunned ("she's too heavy for
  us").
- **Broken at a shock,** by a seeded roll whose odds rise as nerve falls: the captain struck down, most of the
  officers down, an explosion or a cry of fire, a gun bursting, the enemy boarding, an order to board.
- **The breaking points** (the research note's rough figures, ESTIMATES): a poor group may break at 5 to 25% of its
  men struck down, an ordinary one at 25 to 40%, a good one seldom before 40 to 60%, and there the decision to strike
  is the officers', not the men's. Length of action alone does not lower it.

**How it shows,** in what the ship does:
- **Flagging:** the group's guns served slower and laid worse (`gunPace` and the laying error read it).
- **Breaking:** men leave the guns for the hatchways; a crew's guns fall silent; the sail trimmers do not answer the
  braces; boarders ordered away do not stir.
- **Broken:** the group is gone below, but for a core (eight to twenty men in a ship, a man or two at a gun) that
  fights on. When most groups have broken, the people look aft for the colours to come down.

**How it is told,** never as a number: the first lieutenant and the officers of the quarters say it as they see it,
filtered by their own rapport (a feared captain hears it late): "The men at the after guns are flagging, sir." "The
waist is thinning, sir: men going below." "They'll not board, sir. Not twenty will follow." "They're running below,
sir!" These are findings like the others, with the auto-pause's rules.

**Nerve at the boats and ashore** uses the same model for a party: a party in the boats or ashore is a group, and a
landing's or a raid's beats read its nerve.

### 3. The captain's remedies

The period's remedies are the captain's orders, each read by the parser like any order (lexicon, Jev, the model, a
re-record):
- **"Lay the hatches" / "post a guard at the hatchways":** the hatches laid at quarters with a midshipman posted at
  each ladder (Falconer 1780, "Engagement"; Leech on the *Macedonian*, 1812). Breaking then costs fewer men below.
  Afterwards a ledger event of its kind: firm, and fair if it was needed.
- **"Mr Hale, to the after guns":** an officer sent to a flagging group steadies it, by his own rapport with the men,
  and is exposed there.
- **"Give them a cheer":** a lift to every group's nerve, small and short (Leech: "Our men kept cheering with all
  their might").
- **"The colours stay"** (or "nail the colours"): his resolve made visible, as Troude did in the *Formidable* (1801),
  a large lift to a faltering crew that believes in him, and nothing to one that does not.
- **His own example:** the captain on the quarterdeck in sight of the men steadies them; it also exposes him, and his
  fall is the worst shock of all. A captain who goes below in action costs every group's nerve.
- **Afterwards:** a court martial for a lost ship asks whether the people did their utmost (the 1749 Act kept a
  captured crew's pay only if they had); the captain's letter and the court's findings go in the ledger.

Before a fight, the captain's treatment over the weeks before decides more than any remedy: a crew that believes in
him starts with nerve to spare.

### 4. The enemy's nerve

Every ship's groups have nerve by the same rules. The French crews of 1796 are often poor (the *Unité*'s conscripts
and Vendéens, the *Sensible*'s galley oarsmen): their nerve starts low, and a raking broadside or a boarding breaks
them. `strike.ts` reads her people's nerve as well as her tallies: a French captain whose people have gone below
strikes. The coded opposing captain's choices read it too (close to board a crew that is wavering). Here the
broadside's shock of `the-full-game.md`'s pillar 1 reaches the decision to strike.

### 5. The treatment ledger, and belief

One ledger for the company and the officers, beside the career's ledger ashore (the same shape: who, kind, cause,
when), as `ships-company.md` section 3 has it: each event once, with who saw it and what kind it was. Belief and
rapport are computed from it with decay. The kinds, first: praise and blame (public or private), a punishment and
whether it was fair, a fair or unfair call (the officers' advice taken or brushed off, already recorded), a victory,
a defeat, needless losses, a promise kept or broken, the captain's conduct in action (on deck, below, the remedies
used), prizes and luck, food and grog, liberty. The career's single numbers become views of it: `spirits` the
groups' belief, `regard` the officers' rapport, so the scenes and outcomes already written keep their effects.

Reports on the ship's mood (the first lieutenant's, the surgeon's frank talk, the coxswain's gossip) say why, from
the ledger's causes, filtered by each reporter's rapport. The god view shows the true values and the ledger.

**Treatment cuts both ways** (the research note, section 2). In 1797 the men resented pay, short-weighted food, the
sick neglected, no leave and particular oppressive officers more than flogging itself; arbitrary punishment was the
spark of the one extreme case (the *Hermione*, whose captain threatened to flog the last man off the yard); and
Brenton, an officer at the Nore, held that slack captains lost their ships as often as cruel ones. So belief is not
"punish less": the men like a smart captain who is fair, despise a slack one, and hate a tyrant. The ledger's kinds
carry that: a punishment for a real fault, given within the rules, is firm and fair; one for nothing, or past them,
is a grudge; a fault let pass is slackness, noticed by the good men first.

**Punishment** is the captain's, between missions and at sea in reports, never shown: the period's limit was twelve
lashes without a court martial (the 1790 Regulations), widely exceeded; lieutenants could not flog; stopping grog
and disrating were the lesser punishments, and disrating cost a man nothing in health and much in the men's eyes.
Desertion in port, a complaint to the admiral and, at the extreme, the officers turned ashore (Spithead) are where a
bad record shows outside a fight.

**Belief and fighting.** The user's direction is that the crew who believes in its captain wins fights. The record
supports the other half of it directly: crews new to their captain broke twice in the morale note (*Formidable*'s at
first, until Troude showed his resolve, and *Chesapeake*'s, whose captain "was but very slightly acquainted with his
crew"), and belief shows in the period's own signs: volunteers for the boats, cheers before an enterprise, plate given
at paying-off. No period source measures that a popular captain's crew fought better; the game takes it as its
premise, and keeps its weight modest beside the crew's quality, which the record shows decides most.

### 6. The officers' skills as modifiers

`ships-company.md` section 2's rule, "no skill without a consumer". The first skills are those whose consumers are
already in the game and today fixed at a perfect standard:
- **The first lieutenant's foresight:** whether he offers the spare topsails at quarters (`spares-below`), whether
  he makes up the crews himself; his leading of a party (nerve's lift when he leads it).
- **The officers of the quarters:** knowing the guns' true reach (a poorer one trusts the printed tables and
  advises opening fire with carronades beyond their range), reading the fall of shot.
- **The master:** how reliably he reads his tables (`the-con.md`, K2), his pilotage (the coast's errors).
- **The surgeon:** the share of the wounded who die (`damage.ts`'s killed-and-wounded draw).
Each is a modifier either side of par, with a test above and below it, and par unchanged. Each officer's skill is
hidden and told in words: by what he does, by the muster book's remarks, and by his messmates.

### 7. Confidence and growth

Confidence rises by success and falls by failure, from the missions' outcomes (`standing.ts` already moves the
company's spirits by outcome) and from exercises: working up's trials and the mark scored become a group's
experience. Drill becomes an order ("exercise the great guns"), costing time and, for the guns, powder. Skill
decays slowly without it. Kept small in this milestone: results and drill, not the full growth of section 4 of
`ships-company.md`.

### 8. The first promotions

Between missions (the interludes, `the-career-frame.md`), the captain decides who rises: rate a man captain of a
top or of a gun; give a midshipman an acting order; recommend his first lieutenant for promotion (and lose him to
another ship); and, rarely, take a man from the lower deck onto the quarterdeck (the research note, section 4). The
first named hand comes from nerve itself: a man of the core who fought on when his group broke, if an officer who
saw it tells the captain (the two gates of `ships-company.md` section 6). Named hands in full (traits, placing them,
their weight in the casualty draw) stay in the later steps.

The period's gates (the research note, section 4): ordinary needs a year at sea, able three years, a midshipman's
or master's mate's rating three years; petty officers' ratings are the captain's to give and the cheapest reward he
has; a boatswain's or gunner's warrant follows a year as a petty officer and the captain's word; the captain cannot
appoint an officer himself, and only a commander-in-chief abroad fills a vacancy with an acting order. A rise from
the lower deck to a commission took years, a patron and a deed (O'Byrne's eight cases took eight to sixteen years),
and the gunroom might slight the man afterwards. Followers (coxswain, favoured petty officers, midshipmen) move with
the captain from ship to ship, which the career already has for the coxswain.

## Steps, each ending playable

Each step is test-first, lands green, and comes with its god-view layer, help topic, guide page and demo script.
Nothing that changes a fight's difficulty is turned on before the user's playtest of the first command (the
overnight plan's rule): nerve comes behind an option, `--nerve on|off` (as `--damage` and `--escorts` came), off
by default until the user turns it on.

- **K0. This plan and the research note.** (Tonight.)
- **K1. The company in groups.** Groups from the quarter and station bill, with quality, confidence and belief,
  hidden; the career's spirits and regard read from them; `CrewSkill` derived; golden and every replay unchanged at
  par. The first lieutenant answers "how are the people?" in words. God view: a Company panel. **Playable:** the
  first command's sloop, her people as the career has them, told by the first lieutenant.
- **K2. Our nerve in action.** Nerve per group at quarters, worn down and broken at shocks; flagging, breaking and
  the core; the officers' reports; behind `--nerve`. **Playable:** the first command with nerve on: a fight in which
  a poor crew's after guns flag under a raking fire and the waist runs below when the *Vigilante*'s people board.
  Demo script and a strategies test on seeds.
- **K3. The remedies.** The orders (hatches and guard, an officer to the guns, a cheer, the colours stay, the
  captain's example), each through the parser (intents, lexicon, fixtures; Jev verbs and model kinds queued for the
  re-record). **Playable:** the same fight rallied by the captain's orders.
- **K4. The enemy's nerve.** Every ship's groups; the French crews by their quality; `strike.ts` reading nerve; the
  coded captain's choices reading it. **Playable:** the first command with French crews that break at a raking
  broadside or a boarding; the 20-seed measure, nerve on and off, reported for the user's playtest.
- **K5. The treatment ledger.** Events written by missions 1 and 2, the interludes and the fight; belief and
  rapport computed with decay; spirits and regard as its views; the reports on the ship's mood saying why, filtered.
  **Playable:** the career through missions 1 and 2, the first lieutenant's report and the papers telling the
  people's mood and its causes; the same fight fought by a loved and a hated captain, side by side in the harness.
- **K6. The officers' skills.** The first four (model 6), above and below par, from the career's people (each
  officer's character line gains a skill). **Playable:** mission 1 with a first lieutenant who does not think of the
  spare topsails, and an officer of the quarters who would open fire with the carronades at long range.
- **K7. Confidence and drill.** Results and exercises raising confidence; "exercise the great guns" as an order;
  slow decay. **Playable:** working up's trials and the mark raising the gun crews' confidence, told.
- **K8. The first promotions.** Interlude choices: rating, an acting order, a recommendation, a man from the lower
  deck; the first named hand from the core who stood. A man from the lower deck to the quarterdeck when earned, with
  no fixed limit (T140), but each beyond the first (the coordinator's default) costs regard with the Admiralty and the
  service (the career's hidden standing), the cost rising with each, and it shows in later letters and scenes: the
  user, "if the captain promotes too many it cuts reputation with admirality and other captains so has consequences
  in future missions". **Playable:** the interlude after mission 2 with a man to rate and an officer to recommend,
  and the next mission played with the change.

Later, as `ships-company.md` has them: named hands in full, losses from above and threads to recover them, the
scene engine's aboard scenes, the cutting out, scenes ashore and the NPC cast. The cutting out's research is now in
the note (section 3: the *Hermione* retaken in 1799, the *Chevrette* in 1801, the *Cerbère* in 1800 and the
*Gamo* in 1801), with its beats and the risk each answered: leave from the admiral, secrecy, dress and password,
boats in tow and arriving together, discovery, each boat's task (cables, sails, helm), the fight on deck, getting
out, and the rewards. Nerve is what those beats read for the boats' parties, which is why it comes first.

## As built: K1 and K2 (2026-12-19, session 21)

Both are behind `--nerve` where they could change a fight, and golden is unchanged with it off.

**K1, the company in groups.**
- Where it lives. The pure rules are in `src/crew/company.ts`, not a new `company` folder at rank 1 (see "Fit with
  the architecture"): the groups are the quarter bill's, which is in `crew`, and nothing below rank 3 needs them.
- The model. `Temper {quality, confidence, belief}` for each group, 0 ordinary, about -3 to +3. `standingOf` and
  `bandOf` are the K1 functions; `breakShare` is the share of a group struck at which it breaks: poor about 15%,
  ordinary 32%, good 50%. `Vessel.company` is absent at par, and `companyOf(v)` reads par without setting it.
- Belief from the career. The career's company spirits (and a work-up's) become every group's belief when a level
  starts. The command log's header keeps `spirits`, so a replay gets the same company.
- Not done as written. `CrewSkill` is not yet derived from the groups, and regard is not read from them; both wait
  for K5's ledger, which is where they would come from.
- The player sees it through "how are the people?" (intent ask, about people; lexicon only, Jev and the model queued).
  The first lieutenant gives the company's quality and how they stand toward the captain. If his own regard for the
  captain is low, he gives only the quality. At quarters he says which guns stand and which do not.

**K2, our nerve in action** (`src/orders/nerve.ts`, stepped in `stepWorld` after the rulings).
- Who has it. Our ship, and any ship whose company has been set. K4 will set the French crews'. Boats never have
  it, and it is cleared at the retreat.
- What a group's nerve is made of. `1 - strain / breakShare - jolts + lifts`, from 0 to 1.
  - Strain is mostly the ship's losses (0.65), less the group's own (0.35). A gun crew is four to ten men, and the
    research's breaking points are the ship's losses.
  - Fatigue at the sweeps adds to the strain.
  - A shock jolts each group it reaches, and the jolt fades over five minutes.
  - Lifts are K3's remedies (`liftNerve`).
- The states.
  - Flagging below 0.45: guns served slower and laid worse (skill × 0.8).
  - Breaking only at a shock, never by losses alone. The odds are `shockOdds`: the shock's own odds, times
    (1 - nerve) squared, times an ordinary crew's breakShare over the group's own.
  - Broken after a minute: a core of a fifth stays, so the guns are silent (fewer than half a crew) and the trimmers'
    work is short.
  - Rallied when nerve comes back above 0.6.
- The shocks.
  - A raking shot that struck men shakes the guns at the end it came in at.
  - A gun dismounted with men struck about it shakes its own crew.
  - A third of the officers down shakes every group.
  - The captain struck down is ce's (`captainDown`, `src/orders/wounded.ts`).
  - Laid aboard (`boardedShock`, from `press.ts`): every group, once for each vessel boarding her, raised as she comes
    within a cable with her boarders mustered, not as they cross. The muster to repel boarders (`repel.ts`) runs from
    her coming alongside, so people breaking then cut short the time it buys: `takenAfter` scales the repel factor by
    the share of men still standing.
  - Boarders ordered away (`boardOrdered`, from `grapnels.ts`): a shock to every group, and with half her people
    broken they do not stir ("They'll not board, sir. Not twenty will follow."). Only our own boarding of the hoy and
    of prizes reaches it today.
  - Fire and a gun bursting are typed, but nothing raises them yet.
  - Each ship rolls on her own dice (`seedFor(world.rng, "<id>:nerve")`), so nobody else's chance moves.
- What the player hears. The first lieutenant tells changes of state (`NerveChanged`), including a break caused by a
  shock between steps.
- God view: `ShipFrame.nerve` (the standing, each group's nerve, state and share at work, the guard, the shocks) and
  a nerve line in the damage panel.
- Help and guide: help topic `nerve`, guide page `docs/player/nerve.md`. The REPL test is
  `test/cli/nerve-words.test.ts`.
- The measure is `./scripts/test.sh escorts straight --seeds 1-10 --damage real --escorts coordinated --nerve
  [--quality N] [--belief N]`: the first command's straight plan, ten seeds. In every set all ten fights were won,
  and crews flagged in every fight. A group broke in this many of the ten:
  - a good crew (quality 2): 1;
  - an ordinary crew: 2;
  - a poor crew (quality -2): 5;
  - a poor crew under a hated captain (belief -3): 9;
  - a poor crew under a loved captain (belief 3) fights as an ordinary one, belief at 3 being one band (Q7).
- The demo script is `test/cli/nerve-demo.test.ts`: the first command at seed 1 with a poor crew under a hated
  captain, played straight at the *Vigilante*. The after guns flag first, crews break at the raking shots and run
  below, and when the *Vigilante* lays her aboard the waist, the after guns and the marines leave for the hatchways.
  The muster to repel buys almost nothing, and she is taken.
- Not met as written: a strategies test on seeds. The measure (below) stands in for it.

### After the agent playtest (2026-12-19)

The playtest is `docs/review/nerve-playtest-2026-12-19.md`. Its word mends are listed there. The coordinator's defaults
on its first two questions are built, for the user to overrule:
- **Victory lifts.** An enemy newly beaten lifts every group by VICTORY_LIFT (0.1, about a shock's size), and broken
  or breaking groups rally ("coming back up").
- **Rest.** `Vessel.felt` keeps when the fight last touched her: the last man struck or shock. After QUIET_S (ten
  minutes) out of action, the strain of her losses passes off over RECOVER_S (an hour). It is kept across the retreat.
- **The braces.** Flagging trimmers work the braces at FLAG_SKILL (0.8), as flagging gunners serve the guns.
- **Not reported.** The marines' flagging, which changes nothing, is not reported; they are reported when they give
  way.

### The shock breaks them, not the dead (2026-12-19, later; the coordinator's direction after ce's measure)

ce's measure of the remedies (`the-remedies.md`) found two things in K2, both mended behind `--nerve`:
- **Flagging crews loaded no slower.** `stepGuns` worked out the drill's pace once for the ship, with no gun given, so
  a flagging crew only laid its guns worse. The pace is now worked out for each crew.
- **Crews broke only when they were already destroyed.** The breaking shock was nearly always the crew's own gun
  struck, with 2, 0 and 0 men left in one trace. A poor crew's wear ran to zero within minutes. The research says
  the opposite: crews broke at a shock with most men standing. So:
  - **The wear saturates** (`wearCurve`, HALF_WEAR 0.45). Nerve is 1 / (1 + x / 0.45), where x is the strain over
    what the group will bear. A crew flags at the same losses as before (x = 0.55), then sinks slowly: 0.31 at x = 1,
    0.18 at x = 2, never 0.
  - **A shock's odds come from its kind and the crew's temper,** with the wear weighed lightly. FRESH_ODDS of the odds
    hold at full nerve: 0.3 for the research's triggers (the captain or officers down, boarded, ordered to board, fire,
    a gun burst), 0 for gunfire (raked, a gun struck). The rest rise with (1 - nerve), no longer squared.
  - **A gun crew with fewer than half its men left is not rolled for:** it cannot work its gun in any case.
- **The measure** (`./scripts/test.sh escorts straight --seeds 1-10 --damage real --escorts coordinated --nerve`, with
  ce's K3 and W4 on main, no remedies given; not tuned toward a figure):
  - ordinary crew: a group broke in 4 of 10; won 9, lost 1 (seed 2), our men out 24.9 on average; the captain struck
    down in 2 (won 1, lost 1);
  - poor (`--quality -2`): broke in 5 of 10; won 9, lost 1 (seed 9), men out 20.2; the captain struck down in 1 (lost);
  - poor and hated (`--quality -2 --belief -3`): broke in 8 of 10; won 7, lost 3 (seeds 1, 3, 9), men out 23.1; the
    captain struck down in 4 (won 1, lost 3).
  - Before this change, and before K3 and the pace mend: broke in 3, 7 and 9 of 10, and all 30 won.
  - **Every fight lost was one in which the captain was struck down.** His fall now breaks fresh crews (odds about
    0.21 for each holding crew of an ordinary company, more for a poor one). In poor seed 9 ten groups broke at his fall
    26 minutes in, with only 6 men out, and she was lost by nerve. That is the research's pattern (poor crews broke
    with few losses, at a shock). If it is too heavy, the levers are W4's CAPTAIN_SHARE (how often he falls, ce's) or
    the captain-down odds here. Neither is turned: the user's to weigh.

## As built: K4, the enemy's nerve (2026-12-19, session 4b)

Behind `--nerve`, and golden is unchanged with it off. The measure is `docs/review/enemy-nerve-measure-2026-12-19.md`.

- **The French companies.** Each first-command escort's company is set from her drawn crew (T98) when the level is made
  (`crewCompany`, `src/crew/enemy-company.ts`): every group of her quarter bill takes a quality from her drill, 0 at an
  average crew's, two points (a band, poor) at the worst French crew drawn; confidence and belief ordinary. Her
  gunnery is not read: James says of the *Réunion*'s people that they lacked skill, not courage. With the company set,
  K2's `stepNerve` gives her nerve at quarters, and the shocks we deal her (raking, a gun dismounted) are K2's own.
- **Striking** (`strike.ts`). Not as written: the plan had her strike when most of her groups had broken. In a first
  trial French groups broke in most fights but she always struck first by her tally of men, as a gun-brig has a group
  for each pair of guns and half her people below comes far later than a third of her men down. So the men gone below
  with their groups (`menBelow`, but for each group's core) count with the men her captain is told are down, and if
  they tip him past his resolve he strikes for nerve (`Rulings.beaten.why` "nerve"). His temperament still moves it:
  an eager captain holds on with more of them below. Measured: 36 of 78 French strikes for nerve at our ordinary
  company.
- **What our deck sees** (`seen.ts`): within three cables, as a glass shows men on her deck, the first lieutenant marks
  her people leaving their guns (a group of hers breaking) and her deck emptying (half her people below).
- **Boarding** (`press.ts`), on K2's boarding shocks: an escort calling her boarders away to lay the beaten sloop aboard
  raises `boardOrdered` on her own people; her boarders do not cross while half her people are below; and a sloop with
  half her people below is beaten ("nerve"), so the escorts press and board her. Measured: decided no game of 80, with
  our company ordinary or poor under a hated captain.
- **The coded captain's choices.** Not built as a new rule: in the first command an escort already presses a sloop
  whose guns fall silent (`press.ts`'s slack rule), which is how a French captain sees our people breaking, and now a
  sloop half below is beaten. The sham fight has no boarding.
- **The playable form:** `npm start first-command -- --nerve`: her crews break at a raking broadside,
  her guns fall silent, the first lieutenant sees it, and she strikes the sooner. Not met as written: a demo script of
  its own; the measure and K2's demo (`test/cli/nerve-demo.test.ts`) stand in for it.
- **Not built:** our boarding an escort that has not struck (`compile.ts`'s BOARD_ARMED); prisoners' nerve (below).

## As built: T139 parts 1 and 5 (2026-12-20, session 21; the user's interview)

- **A crew that ran counts only if she was lost** (part 1). The nerve keeps each of our groups that broke, once, with
  its place (`World.ran`, kept past the retreat; `stepNerve`). In the first command, the sloop taken, the court on
  his exchange names them ("The court notes that the men at the after guns ran from their quarters ...") and the career
  takes a stain, "his people ran from their guns in the action in which he lost his ship", unless the captain had been
  carried below (`captainDown`) or more than half the officers' group was struck, when "the court finds no fault in
  him for it" and there is no stain. Not lost, a line after the letter says it and that "nothing more is said of it";
  nothing is recorded. Only the first command has a court and a lost ship today; mission 2's levels carry no verdict
  of loss, so they say nothing of it.
- **Rest when disengaged** (part 5, the user's test taken as the default). The strain of her losses begins to pass off
  `DISENGAGED_S` (two minutes) after the last of: a man of hers struck, a shock, or a gun fired by any ship within
  `DISENGAGED_RANGE` (five cables), hers included (`GunsState.lastFired`, set by `stepFiring`). It was ten minutes
  with no man struck and no shock, whatever guns were firing. So a lull in a fight now rests the people, and guns
  firing close without hitting hold them. **Proposed, not built:** count also an enemy's shot falling within a cable of
  her, so a ship cannonaded from beyond five cables (long guns reach a mile) is not counted disengaged.

## K5 revised: the treatment ledger, in five pieces (2026-12-20, session 21; T140)

The user's answers (T140) add the punishment scene to K5 and leave the rest of section 5 as it was. Defaults taken
here, for the user to overrule, are marked **(default)**.

- **K5a. The ledger, and spirits as its view.** `Career.treatment`: one entry for each thing done to or seen by the
  people, `{ kind, cause, by, at }`: what kind (a victory, a defeat, heavy losses, a punishment, a kindness, slackness,
  the captain's conduct, prizes), the cause in words ("the day off the Breton coast"), its weight on their belief
  (`by`, whole numbers as spirits are), and the mission count when it was written (`at`). The spirits become its
  view, `spiritsOf(career)`: the spirits the career began with (or had when this version loads it) plus every entry's
  weight, an entry's weight halved for each mission finished since it was written **(default: a half each mission;
  ESTIMATE)**, rounded, held within -3 to +3. Every place that moves spirits today (the first command lost, the
  service distinguished, the week's losses, the interlude's two choices about the people's money and their victuals)
  writes an entry with its cause instead. Everything that reads spirits reads the view. `career.ts show` lists the
  entries with their weights now.
- **K5b. What the missions write.** Besides the outcomes above: heavy losses (a fifth of her people killed and
  wounded, as the Admiral's letter judges it) -1 "the men lost off ..."; prizes taken +1 "prize money from ..."
  **(default)**; the captain carried below wounded and come back +1 "he was struck down on his own quarterdeck"
  **(default)**; a crew that ran in a fight she lost -1 for the company's own shame **(default)**.
- **K5c. Punishment, a choice in a scene** (the user's answer): in the dockyard at Plymouth, the first lieutenant
  brings a man found drunk on watch to the captain. A dozen lashes: firm and within the rules, 0 with the company
  ("most of the people think it fair; he knew the price") **(default)**; stopped grog for a week: fair and mild, 0;
  let off with a word: slack, -1 "a drunk on watch let off", noticed by the good men first. Each told in words, never
  shown. Writes the entry and the first lieutenant's regard (+1 for the lashes or the grog, -1 let off).
- **K5d. The reports say why.** "How are the people?" away from quarters, and the papers' line on the company, name
  the weightiest of the recent causes ("They still speak of the prize money, sir"), by the first lieutenant's regard:
  under 0 he answers shortly and gives no cause.
- **K5e. The harness: a loved and a hated captain.** The first command's coded fight over 20 seeds with the company's
  belief at +2 and at -2 (`--company 0,2` and `0,-2`), nerve on, reported side by side; nothing tuned before the
  user's playtest.

## K6 revised: the officers' skills, in four pieces (2026-12-20, session 21; T140)

Section 6's four skills, each a whole number either side of par (-1, 0, +1), hidden, told in words. Defaults taken
here, for the user to overrule, are marked **(default)**.

- **K6a. Skills in the career and aboard.** `Person.skill` (absent is par). The Pelican's officers have them by their
  characters **(default)**: the second lieutenant, "eager for a fight", -1 as an officer of the quarters (he trusts the
  printed ranges and would open fire too soon); the surgeon, "dry and exact", +1; the first lieutenant and the master
  par. They come aboard as `World.skills` (by role), kept in the command log, and **only with the ship's company in
  action on (`--nerve`) (default)**, so nothing in a fight changes before the user's playtest; `--skills
  role=n,...` sets them for UAT. `career.ts show` prints them.
- **K6b. The surgeon.** The share of the men put out of action who are killed (`KILLED_SHARE`, 0.27 at par): a good
  surgeon saves some of the wounded, a poor one loses them, ±0.05 a step **(default; ESTIMATE)**. The draw is the
  same dice, so only who is killed changes.
- **K6c. The first lieutenant's foresight.** At par he offers the spare topsails up at quarters (`spares-below`); a
  poor one (-1) does not think of it until a topsail is split; a good one (+1) has them sent up without asking and
  says so.
- **K6d. The officers of the quarters.** A poor one (-1) advises opening fire when the enemy is within the printed
  range of the carronades (about twice their true reach), "She's within range of the carronades, sir; shall we open
  fire?"; at par he says nothing until she is within their true reach; a good one (+1) also says when she is.
  The master's table-reading is left for later: its consumer, the tables, is still being mended (the found list).

## As built: K5 and K6 (2026-12-20, session 21)

K5a to K5d and K6a to K6d are built as "K5 revised" and "K6 revised" above have them; the handoff log has where each
lives. Nothing in a fight changes unless the career's ledger has moved the spirits (as the spirits did before) or
`--nerve` brings the officers' skills aboard. Golden unchanged.

**K5e, the measure: a loved and a hated captain** (`./scripts/test.sh escorts straight --seeds 1-20 --damage real
--escorts coordinated --nerve`, with `--belief 2`, none, and `--belief -2`; before T144's strangers):
- **Loved (+2):** won 19 of 20, lost 1 (seed 7); a crew broke in 5 games, flagged in 18; our men out 30.9 on average;
  won fights' median 52.7 minutes; the captain struck down in 5.
- **Ordinary:** won 19, lost 1 (seed 7); a crew broke in 3, flagged in 19; men out 31.3; median 44.5 minutes; struck
  down in 3.
- **Hated (-2):** won 19, lost 1 (seed 7); a crew broke in 7, flagged in 19; men out 34.5; median 58.7 minutes; struck
  down in 3.

What it says: belief moves the fight a little (a hated captain's crews break more and the fight is longer and
bloodier) but far less than the dice. A loved crew broke more often than an ordinary one here, because its captain
was struck down in five games, not three: each game's dice part as soon as anything differs. Question 7 (how much
belief weighs beside quality) is still open for the interview; the measure gives it figures, and nothing was tuned.

## T139 part 4: the French the same, where feasible (2026-12-20, session 21; the plan)

The user: "the enemy ships should have the same options if feasible." Built on ce's parts 2 and 3 and on K4's French
groups. All behind `--nerve`.

- **4a. An officer standing with a French crew halves its odds of breaking at a shock.** Already so: ce's
  `groupShockOdds` reads each ship's own `officerAt`. Nothing to build but the officers' being sent (4b).
- **4b. Her captain sends an officer to the guns a rake will reach.** In his routine at quarters (`workGuns`), when his
  facts say we rake her or will (`sheRakes`, `sheWillRake`): her second lieutenant, else a midshipman, else her gunner
  to the after guns for a rake from astern, the forward guns for one from ahead, once for each end (`orderRally` with
  her as the vessel). The remedies are refreshed for every ship with nerve, not only ours.
- **4c. Her captain struck down, his second taking the deck.** Our captain's draw (`strikeCaptain`: a man struck near
  his place on her quarterdeck, `CAPTAIN_SHARE`, by her own dice) for a French ship fighting us; then the captain-down
  shock to her people, softened by `FIRST_TAKES_DECK` unless her officers are down already, as ours. Her second fights
  her by the same coded rules: the coded captain has no mind to lose. Within three cables our first lieutenant sees it
  ("They've carried her captain below, sir.").
- **Not feasible, or not the same:**
  - *Orders sent up from below.* Ours are the player's; a coded captain has no player to send them, so her second
    simply fights her.
  - *Her second fighting worse, or striking sooner.* No rule tells a second's judgement from his captain's yet; it waits
    on the officers' skills for the French (K6 is ours only).
  - *The master's warning, and the first lieutenant's offer.* The French have no officers who speak to us; her
    captain's routine reads the same rake from his own facts and acts at once, without being asked.
  - *The hatches, a cheer and the colours nailed.* Feasible as routines, and not asked for here. Each would make her
    harder to beat; proposed for the user, not built.
- **The measure:** `./scripts/test.sh escorts straight ruse --seeds 1-20 --damage real --escorts coordinated --nerve`,
  before (main with ce's parts 2 and 3) and after, with how often a French captain fell and how many French crews broke.

### As built (2026-12-20, session 21)

Built as planned above (the handoff log has where). Golden unchanged. The measure, 20 seeds a plan, real damage,
escorts coordinated, nerve on, before and after (French counted over both escorts, 40 a plan):
- **Ordinary crew, straight:** won 17 -> 19 (lost 6, 7, 10 -> 6); ours broke in 9 -> 7; men out 37.8 -> 34.1; French
  groups broke 8 -> 6, strikes for nerve 7 -> 9 of 37 -> 39; her captain down 10 of 40; an officer to the rake in 40.
- **Ordinary crew, ruse:** won 19 -> 20; ours broke in 8 -> 8; French groups broke 7 -> 7, strikes for nerve 5 -> 6;
  captain down 7; officers 40.
- **Poor crew (`--quality -2`), straight:** won 19 (1 unfinished) -> 20; ours broke in 10 -> 8; French broke 7 -> 6;
  captain down 10.
- **Poor crew, ruse:** won 19 -> 19; ours broke in 12 -> 10; French broke 13 -> 3; captain down 6.

What it says: the fight is no harder for us. Her officers sent to the raked guns steady her crews there (fewer French
groups broke where they had broken most); her captain's fall, about one French ship in four, is a shock her people
mostly take with her second on deck. Every French ship sends an officer at some point, since a rake is foreseen in
nearly every fight. A French captain falls more often than ours (about one first command in ten) because her
quarterdeck is swept more: the sloop rakes her, and she seldom rakes the sloop.

## What mission 3 needs (proposals for the interview)

Mission 3 (`the-fleet-is-out.md`) needs nothing from K for its phases 1 and 2. Its later phases lean on the company
in these ways:

- **Before its phase 4, K5, the treatment ledger.** Six men sent away in a small boat in December is a ledger event,
  and a grief if they are lost; a transport's prize money is another. Today the company carried over from mission 2
  is only the career's spirits, read at the start (K1). K5 would carry each group's temper in the save.
- **K6's additions, with its phase 4.**
  - A navigation skill for the junior officers (the midshipman, the master's mate). It decides whether a dispatch
    sent in a prize gets through, and how fast.
  - The lookout's eye, for the count of the fleet.
  - The ship working without the officer sent away, his duties falling to the next man.
- **K2b, with its phase 3: nerve aloft and fatigue over days.** A winter gale needs topmen who are slow, or refuse to
  go aloft, when tired and afraid (the nearest the research has: the Spanish landmen at St Vincent). That needs the
  station bill's groups (topmen by mast, the afterguard, the waisters) beside the quarter bill's. It also needs
  fatigue that builds over days of weather, where today fatigue comes only from the sweeps. Men hurt aloft are struck
  from those groups too.
- **A K4 extension, for its phase 5: prisoners' nerve.** A transport taken with six hundred soldiers to guard is the
  enemy's nerve applied to prisoners: whether they rise. That is not in K4's scope as planned; 4b has the note.
- **The ruse with rockets** (the first lieutenant asking first) needs nothing from K: it is the pattern of asking
  before firing under false colours.

## Fit with the architecture

As `ships-company.md` section 9: a `company` folder at rank 1 (groups, quality, confidence, belief, nerve's pure
rules, the ledger's shape), read by `crew` (rank 3) and `orders` (rank 4), which writes ledger events and runs nerve
in the world step. Every chance through the world's `Rng`, nerve's shocks by the ship's own dice as casualties are
now (so the umpires' are not moved). The career save carries the company between missions.

## The normal way and the smart way (proposed)

- **The normal way:** fight as now. A crew of ordinary nerve holds through a fair fight, and the first command's
  par is unchanged.
- **The smart way:** keep your people's nerve and break the enemy's. Lay the hatches before she boards; send an
  officer to the guns being raked; rake the enemy where her poor crew will break, and board her when her waist is
  thinning; and over the missions before, treat the people so that they believe in you.

## What makes it fun, and the risks to that

- **What should be fun:** the moment a fight turns on people, not timber: the after guns falling silent, the
  first lieutenant's "they're running below, sir!", and the captain's answer; a crew he built over two missions
  holding where the enemy's breaks; the man who stood, rated captain of the gun afterwards.
- **Risk: hidden numbers feel like bad luck.** Answer: nerve breaks at shocks the player sees (the captain struck,
  the boarding), is told as it wears down, and the papers say afterwards why the people stood or broke.
- **Risk: the player's crew breaking feels unfair.** Answer: an ordinary crew holds through a fair fight; breaking
  needs a poor crew, a bad treatment record or a disaster; the remedies are his.
- **Risk: difficulty moves under the user's playtest.** Answer: `--nerve`, off until the user turns it on.
- **Risk: punishment as play.** How flogging is shown is a question below; the plan keeps it in reports and ledger
  entries, not on screen.

## Decided here (defaults taken overnight, for the user to overrule)

1. **Nerve per group, not per man,** with a core that fights on when the group breaks; the groups are the quarter
   bill's.
2. **The breaking points from the research note's rough figures** (poor 5 to 25%, ordinary 25 to 40%, good 40 to
   60% struck down), as ESTIMATES to tune after play.
3. **Shocks drive breaking; length of action does not,** as the record shows.
4. **The career's spirits and regard become views of the ledger,** so everything already written keeps its effect.
5. **Behind `--nerve`, off by default,** until the user's playtest of the first command.
6. **"A guard at the hatchways"** names midshipmen, not marines: the research note found marines there only in a
   1905 writer.
7. **The first skills are those with consumers fixed today** (first lieutenant, officers of the quarters, master,
   surgeon); the rest of `ships-company.md`'s list waits for its consumers.
8. **Treatment cuts both ways:** fair and firm builds belief, a tyrant and a slack captain both lose it (Brenton,
   the 1797 petitions).
9. **The popular captain's edge is the game's premise,** modest beside the crew's quality, since no period source
   measures it; a crew new to its captain starts with less, which the record does show.
10. **(Built K1 and K2.) The company's rules live in `src/crew/company.ts`,** not a new folder: the groups are the
    quarter bill's, and nothing below `crew` needs them.
11. **Nerve only for our ship and ships whose company is set,** so the French fight as they did until K4 sets theirs.
12. **A raking shot shakes the guns at the end it came in at,** not every crew aboard; a gun dismounted with men
    struck shakes its own crew. These are the shocks that come in the first command as built.
13. **A raw crew is likelier to break at a shock, not only sooner worn** (`shockOdds`). Without that factor, a poor
    crew broke no more often than an ordinary one (2 of 10 fights each): its nerve was lower, but the few shocks of a
    fight came early, before losses told.

## Questions for the user (for the morning interview)

1. **Is the order of steps right?** Proposed: the company (K1), our nerve (K2), the remedies (K3), the enemy's
   nerve (K4), then the ledger (K5). Alternative: the ledger first, so belief has causes before it is tested.
   **Answered (the user, 2026-12-20, T140):** K1 to K4 as built, then K5, the ledger, then K6, the officers' skills.
2. **How hard a breaking crew:** should the player's own crew ever run below in a fair fight at par, or only with a
   poor crew, bad treatment or a disaster? Recommended: only then.
3. **Punishment:** is flogging an order the captain gives (with its ledger cost), something reported only, or out?
   Recommended: an order between missions, reported, never shown.
   **Answered (T140):** an order between missions, a choice in a scene (a man drunk on watch: a dozen lashes, stopped
   grog, or let off), reported in words and never shown, written to the ledger. Mission 4 needs it.
4. **The captain struck down:** if the captain is hit, does the game go on with the first lieutenant fighting her,
   end the mission, or wound him only? Recommended: wounded and carried below, the first lieutenant fighting her
   by his skill, the player giving orders "from below" through him.
   **Answered and built** (`the-captain-wounded.md`); how often he falls is T139 part 2.
5. **Mutiny and desertion:** out of scope for this milestone? Recommended: out; desertion when liberty is given,
   later.
   **Answered (T140):** out for now. Mutiny belongs to mission 4's design; desertion comes later, with liberty in
   port.
6. **A man from the lower deck to the quarterdeck:** how rare? Recommended: once in a career at most, from a named
   hand with a deed told and an officer's recommendation.
   **Answered (T140):** when earned, with no fixed limit: each from a named hand with a deed told and an officer's
   recommendation. The user: "if the captain promotes too many it cuts reputation with admirality and other captains
   so has consequences in future missions." Written into K8.
7. **How much does belief weigh beside quality?** No period source measures a popular captain's edge (the research
   note, section 2), so it is the game's premise. Recommended: a loved captain moves a crew about one band (an
   ordinary crew breaks like a good one), a hated one about one band down; quality stays the larger part.
