# The ship's company: skills, rapport, named hands and scenes

Status: **designed; its first steps planned in `the-ships-company-plan.md`** (K0, 2026-12-18, built around nerve
in action, for the user's go-ahead), the rest after milestone 6 (design discussion with the user, 2026-12-05). This
records what the user settled, the concepts proposed, the requirements it puts on earlier
milestones, and a first work breakdown. Before building, expand it into a milestone plan in the
format of `working-up.md` and get the user's go-ahead. It expands the roadmap's "Long-term
direction: a crew RPG" (the user's direction, 2026-12-03).

## Why

The game is in part a role-playing game with a twist: the captain does not level himself up. He
develops his officers and men, and how he treats them decides how they grow (`roadmap.md`). Some
pieces exist already:

- `CrewSkill` in `src/ship/types.ts` (the captain's seamanship, the master, the company's
  training; one set per ship) changes sail-handling times, trim and the canvas's flogging limit.
- The captain's replies to the officers' advice (yes, no, "noted", "say no more of it", "don't
  trouble me with such things") are recorded in `src/orders/officers.ts`, and can silence a kind
  of report until the captain says the officers may speak freely.
- `captains-chart.md` defines rapport per officer: "skill spots things, rapport passes them on"
  (requirement CR6).

What was missing is the user's "big thing": the **mechanisms** by which skill and rapport rise
and fall, the full range of skills a ship needs, groups as well as named people, sailors who
distinguish themselves and become known to the captain, and RPG scenes such as cutting out and
going ashore. This document sets those out.

## What the user settled (2026-12-05)

1. **Rapport is one number per person and per group, plus a separate confidence.** Not separate
   values for trust, fear and resentment. A ledger keeps the causes, so the people who report on
   the ship's mood can say why (section 3).
2. **No numbers in the game.** The player learns skill and mood through people: the first
   lieutenant, the coxswain, the surgeon, the muster book's remarks. Those reports are filtered by
   each reporter's own rapport. The god view shows the true numbers and the ledger for UAT.
3. **Cutting out is planned in parts and resolved in beats.** The plan is a set of choices that
   answer risks found by intelligence. Officers point out flaws only as far as their rapport lets
   them speak. The attempt is resolved out of sight as seeded beats, and reported in writing. The
   captain may go himself; the ship is then left to the first lieutenant, the Admiralty frowns on
   it, and the captain plays the beats (section 7).
4. **Skill and rapport can go well above par,** for crew and officers alike, not just a little.
   That leaves room for losses that sting: an admiral takes an officer or some of the crew, and
   getting them back can become a thread of its own (section 5).
5. **Named hands.** A sailor who distinguishes himself becomes known to the captain by name. He
   brings his group something unique (skill, or spirit), the captain places him where he does the
   most good, his loss is felt deeply, and he is a little harder to kill than an ordinary seaman,
   and much harder than a landsman (section 6).
6. **Built after milestone 6,** like the first-person view and the captain's chart. Its
   requirements on earlier milestones (KR1 to KR7) apply earlier.

## 1. Who carries state: named people and groups

The period grouped the people by the **watch, quarter and station bill**. Every man had a watch
(larboard or starboard), a station for sail work (a top, the forecastle, the afterguard, the
waist), a gun (his quarter), and often a boat. The game's groups are lines in that bill:

- **Sail stations:** foretopmen, maintopmen, mizzentopmen, forecastle men, afterguard, waisters.
  Sail handling already works this way implicitly: one sail per mast aloft, all deck jobs at
  once.
- **Gun crews:** one per pair of guns (a crew fought both sides), led by a captain of the gun.
- **Departments:** the carpenter's crew, the boatswain's mates, the gunner's mates and powder
  boys, the surgeon's mates, the marines, the boats' crews.

A group has a size, a mix of ratings (landsmen, ordinary seamen, able seamen), and its own skill.
Its skill is a property of the group, not an average over simulated men, so the game never
simulates 250 individuals. When a group loses men (casualties, prize crews, desertion, a draft to
another ship) its size and skill drop together, more when the men lost were able seamen.

Named people are the commissioned and warrant officers, the midshipmen, the clerk, the coxswain,
the petty officers, and the named hands of section 6.

### Men put into a group, and why groups (T138, roadmap only; the user, 2026-12-20)

T138 built the numbers: a boat's crew at quarters takes marines and prime seamen from the tops, and a
gun crew thinned by any party, or by men struck, is made up from the idlers and then the hands to spare
(`src/orders/parties.ts`, `makeUpGuns`). The idlers work the guns as well as the men they replace for
now. What is not built, and belongs here:

- **Quality falls by the men put in.** A group's quality (`src/crew/company.ts`, K1) would become the
  weighted mean of its men's ratings: a gun crew of four seamen made up with two idlers or landsmen
  falls by the share they make of it times the gap in rating (an idler perhaps two points below an able
  seaman, ESTIMATE). The men taken away matter too: prime seamen sent in a boat take the best of the
  tops with them, the trade section 4 names for prize crews.
- **It rises back as they are worked up.** Drill and action (section 4) raise the newcomers' share
  toward the group's own, over days of exercise and faster in action, so a crew made up in the morning
  fights a little worse that afternoon and as well as before after a week of exercising the guns.
- **Why groups, not men.** The game keeps skill by group because every model that reads skill reads a
  group: a gun crew's pace, the trimmers' hands, a boat's pull. A group needs one number and a mix of
  ratings; a man-by-man record needs each man's station in the watch, quarter and station bill, his
  ratings for gun and tops, and the bookkeeping of every draw, return, wound and death against named
  men. For a brig-sloop of 121 that is about 120 records moved by every party; for a frigate 260. The
  cost is less the memory than the rules: every draw (T131's order, the boats, the pumps, the make-up)
  would have to choose which men, and the choice would show in nothing the player sees unless a model
  read individual skill. **What a person-level record would buy** is named hands (section 6) and
  stories ("Barlow from the maintop went in the cutter"); the plan keeps those few men named and lets
  the group carry the rest. It is not near: it would follow K-steps that give the groups their skills
  (`the-ships-company-plan.md`), and the mix of ratings per group is the step before it.

## 2. Skills: each must change a number the simulation uses

Rule: **no skill without a consumer.** A skill is added only when some model reads it. That keeps
the list honest and testable. Proposed skills, with the model each one feeds:

- **Topmen (per mast):** speed aloft (the aloft steps in `workInHand()`), care (the risk of a
  split or fouled sail), nerve in heavy weather (how much slower they get as the wind rises).
- **Deck groups:** hauling speed (the deck steps: braces, sheets, halliards).
- **Helmsmen and quartermasters:** steering accuracy (how far she wanders off a course).
- **Gun crews:** loading speed, laying (aim, including firing on the roll, judging the range and
  correcting from the fall of shot, `fall-of-shot.md`), and **safety**:
  misfires, a gun run out unsecured, a burst gun, a powder accident. Safety is kept separate on
  purpose: a crew drilled only for speed gets faster and more dangerous.
- **The gunner:** care of powder and shot (damp powder, short weight), the magazine's safety.
- **The carpenter and his crew:** speed and quality of repair: shot plugs, fishing a sprung spar,
  the pumps. Quality matters: a quick, poor fish of a spar fails sooner.
- **The boatswain and his mates:** rigging repair, setting up stays, bending new sails.
- **The surgeon:** survival of the wounded, sickness rates. Also the period's other roles for him:
  naturalist, and intelligence work ashore (`game-concept.md`, item 10).
- **Lookouts and the signal midshipman:** spotting and reading hoists (`first-person-view.md`,
  and the signals thread in `roadmap.md`).
- **The lookouts as a team, and the watch on vessels** (the user, 2026-12-07;
  `the-watch-on-vessels.md`): the lookouts are one of the ship's company's teams, with skill like
  the others. Their numbers: how soon a vessel is first seen, and how soon her alteration is seen
  (she makes sail, bears up, heaves to). The deck's numbers, the officer who works her course and
  speed from bearings and the quadrant: how coarse a bearing and a range are, and so how long a
  first figure takes and how good it is. The watch is built (2026-12-07), and until the company
  is, these are one fixed standard, as skilled as is feasible and not perfect. Their hooks in
  the code are the constants of `src/crew/estimate.ts`: `SIGHT_EVERY` (a sighting every 5 s),
  `BEARING_TO` and `RANGE_SHARE` (a bearing to half a degree, a range to a hundredth of
  itself), `SIGHT_WINDOW` (the 90 s a track is fitted through, which is how long an alteration
  takes to show) and `FIX_SPANS` (the time to a first figure at each range). A vessel is first
  seen at the range `sightRange` gives for her height (`src/orders/tracked.ts`).
- **The master:** pilotage, judgement of sail (built), reckoning accuracy (milestone 5). **How
  reliably he reads his tables** (the user, 2026-12-07; `the-con.md`, K2): every ship has a full
  table of what each sail plan gives, and of which sails to spill for each speed, on every point
  of sail in every force. A perfect master reads the right cell. A poorer one takes a
  neighbouring cell or a figure some way off, and so carries the wrong sail or spills the wrong
  one. Until the company is built he reads it perfectly.
- **The lieutenants:** watch-keeping (when to call the captain), leading a division, leading a
  party (boarding, cutting out, a landing).
- **The officers of the quarters (each deck's gunnery lieutenant):** knowing the guns' true reach.
  A less skilled one trusts the printed tables, which overstate the carronade's range (Adye's,
  against Douglas's measurements: `docs/references/gunnery.md`, and the printed tables kept in
  `src/ship/guns.ts`). He advises opening fire, or opens it himself, with carronades beyond their
  reach, and the broadside falls short. Also how well he reads a broadside's fall and corrects it
  (`fall-of-shot.md`, F3). The user's decision, 2026-12-06: left out of gunnery, to come here.
  **Drawing the sea charges** (the user, 2026-12-07; `every-order-understood.md`): the guns are
  kept loaded at sea, and the sea air damps the charge. A skilled officer of the quarters draws the
  stale charges and loads fresh while she clears for action; an unskilled one leaves them in and
  fires them, and stale powder misfires more often (the gun crews' safety, above, and the gunner's
  care of powder). Until the company is built the officers of the quarters are highly skilled and
  always reload fresh, so no stale charge is fired and there is no misfire model yet. Its consumer,
  when built: the misfire chance of a stale charge, and the time reloading adds to clearing.
- **The company at quarters (clearing for action)** (the user, 2026-12-07): the time to clear for
  action, casting the guns loose included, is **6 minutes for a skilled company, 8 for an average
  one, 12 for a raw one**. Until the company is built this ship's company is skilled at it: a
  fixed 6 minutes. The hook is `CLEAR_FOR_ACTION` in `src/orders/quarters.ts`.
- **The first lieutenant: foresight in clearing for action** (the user, 2026-12-13, at the UAT of the
  first command): a skilled and willing first lieutenant offers to get the spare topsails up into the
  tops when she beats to quarters (finding `spares-below`, `balance-and-spares.md` C5); a sullen or
  incompetent one does not, and the captain must think of it himself ("get the spare topsails up").
  Its consumer: whether `spares-below` is raised. Striking them below again after the retreat (T33,
  finding `spares-aloft`) is offered by every first lieutenant, whatever his skill. Until the company
  is built he always offers both.
- **The marines:** musketry, boarding and repelling boarders.
- **The boats' crews:** pulling speed, and a quiet approach (muffled oars) for cutting out.

`CrewSkill` stays as what the sailing model reads, but becomes **derived** from the company (for
example `training` from the deck and top groups). Gate: a company at par derives exactly
`AVERAGE_CREW`, so every existing test and replay hash is unchanged.

## 3. Rapport and confidence

Two values for every person and group:

- **Rapport:** how the person or group stands with the captain. It is the chart's rapport (CR6)
  unchanged: whether and how soon they speak, and how fully. It also colours how willingly orders
  are carried out, and whether men desert when ashore.
- **Confidence:** not about the captain. Their belief in themselves and the ship ("a crack
  ship"). Built by success, lost by failure and defeat. It feeds nerve under fire and in a gale.
  This is where the early successes of working up build morale.

Rapport is one number, but its **causes are kept**. A **treatment ledger** records each event
(praise, blame, a punishment, a fair or unfair call, a victory, a promise kept, a man taken away,
a named hand lost) once, with who saw it, when, and what kind of event it was. Rapport is computed
from the ledger with decay, the same pattern as the first lieutenant's memory per matter (`REASK`
in `first-lieutenant.md`). The kinds let the people who report on the ship's mood say why ("the
people think the flogging of Hart was unjust"), and let the god view answer "why is the boatswain
sullen?" with the entries. Whether a man is afraid of the captain or resents him lives in the
words, not in separate numbers.

## 4. How skill, rapport and confidence develop

### Skill

- **Drill.** The captain orders exercise ("exercise the great guns", "exercise the topmen at
  reefing"). It costs time and fatigue, and for gunnery, powder and shot. The Admiralty's
  allowance of powder for practice was small, and a captain who wanted a crack gun crew bought
  more himself. Returns diminish as skill rises.
- **Doing it for real.** Every sail job, tack and action gives experience to the groups that did
  the work, and more when it is done under stress.
- **Decay.** Skill slips slowly without practice, so drill stays worth doing on a long cruise.
- **People in and out.** A commissioning crew mixes followers from the captain's last ship,
  volunteers, pressed landsmen and drafts from the receiving ship. Prize crews take the best men
  away, a real trade between prize money and the ship's fighting skill. Casualties, sickness and
  desertion remove men; new hands dilute a group.
- **Teaching and rating.** The captain rates a good hand up to captain of the top, or a
  midshipman to acting lieutenant. A strong petty officer or a named hand raises his group
  faster.

### Rapport and confidence

The captain's levers, each a ledger event:

- replies to advice (built)
- praise and blame, in public on the quarterdeck or in private in the cabin
- punishment (flogging, stopping grog, disrating), judged for fairness against the Articles of
  War and against what the men saw
- leave and liberty ashore (good for rapport, a risk of desertion)
- food, grog and fresh provisions, including those bought from the captain's own pocket
- prizes and luck ("a lucky captain" is period language and a real asset)
- sharing danger, leading boarders
- dinners: officers and midshipmen invited to the cabin (the gunroom's social life)
- recommendations for promotion
- results: exercises well done and actions won build trust and confidence; needless casualties
  and failures cost them

### How the player sees it

**No numbers in the game.** The captain learns the mood of the ship as a period captain did: from
the first lieutenant's report on the people, the coxswain's gossip, the surgeon's frank talk, and
the muster book's remarks ("prime seaman", "landsman, willing"). Those reports are filtered by
each reporter's own rapport, so a feared captain is told the ship is happy. The god view shows the
true values, the ledger, and what each reporter held back.

## 5. Par, and how far above it

Par is the calibrated figure for a properly worked-up ship: today's `AVERAGE_CREW`, and the
officers' present behaviour (competent, unafraid, respectful). A new commission starts below par,
working up brings it to par, and long service under a good captain takes it **well above**:
noticeably faster sail work and reloading, officers who report sooner and more fully than they do
today, a brief on deck shorter than five minutes.

This revises the roadmap's guard rail, which said every attribute only degrades the baseline.
Now **attributes move performance either way around a pinned par**, still through modifiers and
seeded rolls, never through separate code paths. Tests pin par and test each attribute's effect
above and below it. Each modifier's upper bound gets a sourced period figure where one exists (the
rates of fire of the best gun crews, for example).

A ship well above par has a lot to lose, and the losses are RPG beats:

- **Taken from above.** An admiral takes the first lieutenant for his flagship, or turns the best
  topmen over to a ship fitting out; men are pressed out of a returning crew; a protégé is
  promoted into another ship. Each loss lowers the group's skill and goes in the ledger.
- **Getting them back.** A favour asked of a patron (spending interest), a trade with another
  captain, a scene ashore, or the man applying to follow his old captain at the next commission.

## 6. Named hands

As in the period's memoirs and the novels the game is themed on, an ordinary sailor sometimes
distinguishes himself and becomes known to the captain by name. From then on he is an individual,
drawn out of his group (`officer-agents.md`: "individuals are drawn out of a group when a moment
needs them, and they remain individuals from then on").

**How a man becomes named.** A deed that reaches the captain:

- in action: first on the enemy's deck, serving a gun alone with its crew down, cutting away
  wreckage under fire
- in weather: first aloft to secure a sail splitting in a gale, saving a man overboard
- in a scene: the cutting out's hero, the man who found the water ashore
- in working up: the captain of the best gun crew, the topman who was always first out on the yard

Two gates, as for everything the captain learns: the deed must happen (a seeded event at a moment
of stress, weighted by the man's group and its skill), and it must **reach the captain**. An
officer of low rapport may not mention it, so a feared captain notices fewer of his own good men.
The captain can also notice a deed himself when he is on deck to see it (`first-person-view.md`).

**What he brings.** Each named hand has one or two traits, and each trait, like each skill, has a
consumer in the simulation. Traits act on the group he is placed in, or on the party he goes with:

- **Skill:** a captain of the gun who raises his crew's laying; a topman who cuts the time aloft;
  a boat's coxswain who brings the boat in quiet.
- **Spirit:** a forecastle wit who keeps his group's confidence up on short rations; a steady man
  who keeps his gun crew from breaking under fire.
- **Teaching:** his group's skill grows faster.
- **Rapport:** he speaks for the men, so the captain hears the lower deck's mood more truly, and
  his group's rapport recovers faster after a hard call.

**Placing him.** The captain decides where each named hand serves, through the station bill: rate
him captain of the foretop, give him a gun, make him coxswain of the barge, put him in the cutting
out party. Some traits count only at some stations: a steady man helps most at a gun, a quiet
coxswain only in the boats. Where he goes is a strategic choice, because he cannot be everywhere.

**Few of them.** A handful at a time (a working figure: five to ten in a frigate), so each one
matters and is remembered.

**Harder to kill.** Casualties are drawn from the people at the place struck, weighted by how
exposed each kind of man is. A landsman, new to the ship, stands in the wrong place and is the
likeliest to fall; an ordinary seaman less; an able seaman less again; a named hand **a little**
less than an able seaman, and more often wounded than killed. He is never immune: a named hand can
die, and that is the point of the next paragraph.

**His loss is felt.** When a named hand dies, is taken by an admiral, deserts or is lost in a
cutting out, his trait goes, and his group's confidence and rapport take a ledger entry heavier
than an ordinary man's death. His messmates and the officers speak of him. If he was taken rather
than killed, getting him back is a thread like any other in section 5.

**What he can become.** A named hand can be rated petty officer, rise to a warrant (boatswain,
gunner), or, rarely and as in the period, to the quarterdeck as a midshipman and then a
lieutenant. He can follow the captain to his next ship.

## 7. Scenes: the RPG layer

A **scene** is a structured episode outside the sailing simulation: a situation drawn from the
world, the people in it with their skills, rapport and traits, the captain's choices, and
consequences written to the world and to the ledger. Coded scene scripts come first and play
offline. The language model adds the officers' voices and reads free-text intent, by the
roadmap's rule "coded first, AI second".

### The cutting-out expedition, in four phases

1. **Intelligence.** The anchorage seen from the masthead, a fisherman questioned, the surgeon's
   contacts ashore. Each finding reveals a risk: a guard boat, a boom across the entrance, a
   shore battery, the moon's rising, the tide, a wind that will not carry her out.
2. **The council of war in the cabin.** An RPG conversation. The captain sets the plan's parts:
   who leads, which boats and which men (drawn from groups, so their skill, rapport and named
   hands come with them), the hour, the approach, who boards where, who cuts the cable, who goes
   aloft to loose sail, what the ship does meanwhile (a diversion), and the signals. **Officers
   raise the flaws they see, as far as their rapport lets them:** a lieutenant at ease with his
   captain says "the moon rises at two, sir"; one who fears him keeps quiet. Rapport therefore
   decides the quality of the plan directly.
3. **The attempt, out of sight.** Resolved as a sequence of beats: the approach, discovery, the
   boom, boarding, the fight on deck, cutting the cable, bringing her out. Each beat is a seeded
   roll, modified by whether the plan answered that beat's risk, the party's skill and
   confidence, the named hands with it, and the leader's qualities. The ship hears the firing and
   sees the rockets; the captain waits.
4. **The report.** The leader's letter to the captain, in the form that went to the Gazette,
   written from the beats. Consequences: the prize, casualties, experience and confidence for the
   party, the leader's name made, perhaps a new named hand, and trust in the captain's planning.

**When the captain goes.** A post-captain was expected not to leave his ship, but some did. He may
go. The ship is left to the first lieutenant, whose judgement then matters; the Admiralty frowns
on it; and the beats are played with the captain's choices at each one instead of resolved out of
sight.

### Other scenes, the same structure

- **Ashore:** watering and wooding parties (desertion risk, the local people), a landing to spike
  a battery or burn a signal station, buying provisions, the press gang, the prize court, dinner
  with the Port Admiral (interest), a consul or governor with news and requests.
- **Aboard:** a theft, a fight between men, a man overboard, fire, an outbreak in the sick bay, a
  midshipman's misconduct, a petition of grievances, a seaman's court-martial. Small choice scenes
  that move the ledger.

## 8. Named NPCs

- **Aboard:** the officers and warrant officers, the clerk, the coxswain, the steward, and the
  named hands. All original, generated for each commission (the language model as author,
  `officer-agents.md`), persisting across commissions as followers.
- **The friend:** one person aboard who speaks frankly whatever his rapport, by default the
  surgeon, who is also naturalist and intelligence agent. He is the player's one honest window
  into the ship's mood and a source of missions ashore. An original character, not O'Brian's.
- **Ashore and above:** the Port Admiral (exists, as a writer of letters), the station's admiral,
  patrons who carry interest, the prize agent (and debt), consuls and governors, merchants, and a
  recurring enemy captain. Invented by default; historical people only if the user wants them.

## 9. Fit with the architecture

- A new `company` folder at rank 1, beside `ship`: groups, ratings, people, named hands and their
  traits, skills, the ledger, rapport and confidence. Pure data and functions. `crew` (rank 3)
  reads skills from it; `orders` (rank 4) writes ledger entries.
- A new `scenes` folder at rank 4, beside `exercise`: scene scripts and their resolution, driven
  by the CLI and the command system.
- Growth is deterministic accumulation. Only events (a deed, a casualty, desertion, a beat in a
  cutting out) draw from the world's `Rng`.
- Every attribute and trait acts through a modifier around par, never a separate code path. Par
  stays pinned by tests, and each modifier is tested above and below it.

## Requirements on earlier milestones

The company is built after milestone 6, but these must be in place earlier so it does not mean
rewriting what came before:

- **KR1. Skills per group, with `CrewSkill` derived.** Applies when milestone 3 brings officer
  stats, or earlier if gunnery in working up (Part D) needs gun crews' loading, laying and safety.
  Gate: par derives `AVERAGE_CREW` exactly.
- **KR2. A record of who did the work.** Exercises, sail jobs and actions note which groups did
  them, so experience can be credited later. Applies to working up now (cheap to record) and to
  milestone 2.
- **KR3. The treatment ledger,** starting from the replies to advice already recorded. The same
  ledger serves the chart's CR6. Applies to milestone 3.
- **KR4. Casualties drawn by exposure and rating** (landsman, ordinary, able), with a slot for
  named hands' lower weight. Applies to milestone 2's damage model (step 2.7).
- **KR5. Modifiers either way around par.** Every modifier built in milestones 2 to 6 is written
  to go above par as well as below it, with tests on both sides.
- **KR6. Groups that can lose and gain men** (prize crews, drafts, desertion). Applies to
  milestone 5 (prizes).
- **KR7. A scene contract** (situation, participants, choices, beats, consequences) that the game
  master can voice. Applies to milestone 4, whose adjudication of boarding and surrender is the
  first user of beats.

## Work breakdown (after milestone 6, test-first)

Each step is red/green and ends with a green `./scripts/test.sh` and a push, with its god-view
panel, help topic and player-guide page, and the test counts in `CLAUDE.md` kept current.

- **K0.** Expand this document into a milestone plan and get the user's go-ahead. Research into
  `docs/references/`: station and quarter bills, period discipline and punishment, cutting-out
  actions (for example *Hermione*, 1799, and *Chevrette*, 1801) for the beats and their risks,
  men risen from the lower deck. All sourced.
- **K1. The company:** groups from the station bill with ratings and skills; `CrewSkill` derived;
  the suite and replay hashes unchanged. God view: a Company panel.
- **K2. Growth:** experience from work and exercises, drill as an order, decay, confidence from
  results and letters.
- **K3. Rapport from the ledger,** used by every officer's speaking up, above and below par; the
  reports on the ship's mood, filtered by the reporters' rapport.
- **K4. Named hands:** deeds, the two gates, traits with their consumers, placing them in the
  station bill, the weight in casualty draws, the loss in the ledger.
- **K5. Losses from above and threads to recover them.**
- **K6. The scene engine** and the first aboard scenes.
- **K7. The cutting out:** intelligence, the council of war, beats, the report; then the captain
  going himself.
- **K8. Scenes ashore** and the NPC cast.

### Demo script (a first draft of the acceptance test)

1. A new commission works up. The first lieutenant reports the people as "willing, but green".
2. Gunnery practice day after day; the captain buys powder; the gun crews' reloading reaches par.
3. In a gale a topman secures the splitting fore topsail. The officer of the watch reports it; the
   captain names him and rates him captain of the foretop. The foretop's time aloft improves.
4. A cutting out is planned. The second lieutenant points out the moon; the plan is changed. The
   beats run out of sight; the report names the new captain of the foretop among the boarders.
5. The admiral takes the first lieutenant for his flagship. The officers' brief slows until the
   new first lieutenant earns his place.
6. The same game with a captain who silenced his officers: the moon is never mentioned, the
   cutting out is discovered, and the captain of the foretop is killed. The god view shows the
   doubt the second lieutenant held and never spoke.

## Out of scope

- Simulating every man aboard as an individual
- Numbers on screen for skill, rapport or confidence (the god view only)
- The captain's own skills as a levelling character (see open questions)

## Open questions

- `game-concept.md` gives the captain stats that grow over a career; the roadmap says he does not
  level up. Proposal: his "stats" are reputation (with the Admiralty, with the lower deck) and
  interest, not skills.
- Whether groups (the lower deck) and officers answer to the same levers, or partly different
  ones (prize money and grog against praise and promotion).
- Whether a mock cutting out against the guardship's boats, at night in the working-up ground,
  should be brought forward into working up as a first slice of the scene loop.
- How explicit the Articles of War and punishment are, and whether flogging is shown or reported.
- Mutiny as an outcome, and desertion rates.
- Whether shore scenes need a map or stay in text.
- Family and life ashore, large in the novels: in or out of scope.
- How many named hands at once, and whether the captain can lose track of one.
