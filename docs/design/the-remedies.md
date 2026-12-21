# The captain's remedies (K3)

Ticket T111 (the user's go-ahead, 2026-12-18 night), step K3 of `the-ships-company-plan.md` (21's), model 3, built
by ce on 21's K2 (`src/orders/nerve.ts`). Behind `--nerve`, off by default; golden holds with it off.

## What K2 gives

- Each group at quarters (the gun crews, the sail trimmers, the marines) has a nerve from 0 to 1 and a state: holding,
  flagging, breaking or broken (`groupsAtQuarters`).
- Nerve is worn down by the group's own losses and the ship's, jolted by shocks, and raised by lifts
  (`liftNerve(world, v, group | "all", amount, until?)`).
- A broken or breaking group goes below, but for its core. `NerveState.guard` is the share of it that a guard at the
  hatchways holds at its work.
- A group lifted back above `RALLY` comes back up ("The men are coming back up to the after guns, sir.").
- `nerveShock(world, v, kind)` rolls each group's break at a shock. "captain-down" has the highest odds.

## The remedies, each an order through the parser

One new intent, `{ kind: "rally"; how; to?; who? }`, read by the lexicon; Jev's verb and the model's kind wait for the
paid re-record, as every new order does. Each is answered by the first lieutenant, and each does nothing to nerve
with `--nerve` off or before she beats to quarters (he says "Aye aye, sir" and the order is noted, so that it holds
when nerve begins at quarters, where that makes sense).

1. **The hatches** ("lay the hatches", "post a guard at the hatchways", "gratings on the hatches"): `guard` set to
   `GUARD` (0.5, ESTIMATE): half the men of a breaking group are held at their quarters by a midshipman at each ladder
   (Falconer 1780; Leech on the *Macedonian*). It stays for the fight.
2. **An officer to a group** ("Mr Lisle, to the after guns", "send a midshipman to the forward guns", "an officer to
   the waist"): the named officer, or a midshipman, stands with that group. It steadies by `OFFICER_LIFT` (0.15,
   ESTIMATE) while he is there. `officerAt` records him. Sent elsewhere, the first place loses him. An officer may
   be in one place only; "a midshipman" may be sent to several, up to her midshipmen (two in the brig-sloop, ESTIMATE).
   Not the master, who has the con, nor the surgeon or purser.
3. **A cheer** ("give them a cheer", "three cheers", "let them cheer"): every group lifted by `CHEER_LIFT` (0.08) for
   `CHEER_S` (3 minutes), half as much if the last cheer was within ten minutes (ESTIMATES; Leech: "Our men kept
   cheering with all their might").
4. **The colours stay** ("nail the colours to the mast", "the colours stay", "we'll not strike"): a lift for the rest
   of the fight by the group's belief in the captain: `COLOURS_LIFT` (0.2) at belief 3, nothing at belief -1 or
   below, in proportion between (ESTIMATE; Troude in the *Formidable*, 1801). Said once; a second time does nothing
   more.
5. **His example** (no order): while she is at quarters and the captain is on deck, every group is steadied by
   `EXAMPLE_LIFT` (0.05). Below in action, of his own choice, every group loses `BELOW_COST` (0.1) while he is there.
   Struck down: the "captain-down" shock (`nerveShock`), once, from `strikeCaptain`; after it, no example either way.

## Steps

- **R1.** The captain struck down shocks every group (`nerveShock(world, me, "captain-down")` in `strikeCaptain`).
- **R2.** The intent and its lexicon, the fixture group, the re-record entry.
- **R3.** The hatches and the cheer.
- **R4.** An officer to a group, his lift, and moving him.
- **R5.** The colours stay, by belief.
- **R6.** His example on deck and the cost of going below.
- **R7.** Help topic and the guide; the measure: the first command with `--nerve`, a poor crew (quality -2), with and
  without the remedies played, reported.

## Decided here (overnight, for the user to overrule)

1. **The figures are ESTIMATES** chosen so that a remedy is felt but no remedy alone saves a crew already broken by its
   losses: a cheer lifts less than a shock jolts; an officer at a group is worth about one shock; nailed colours, to a
   crew that loves him, about two.
2. **The ledger events** the plan names (the hatches as firm, and fair if needed) wait for K5's ledger.
3. **An officer sent is not yet exposed** more than the men there: the officers are not struck down by name (as the
   captain is) until a later step. Reported as not built.
4. **No remedy is offered** by the first lieutenant yet: he says the people are flagging (K2's words), and the remedy
   is the captain's to think of. An offer ("Shall I go to the after guns myself, sir?") can follow the UAT.

## As built (2026-12-19)

R1 to R7 are built as planned above, with these details:
- `src/orders/remedies.ts`: `orderRally` answers each order and records it on `Vessel.remedies`; `refreshRemedies` (each
  step from `stepRemedies`, after `stepNerve`, and at once when an order is given) posts the guard, writes `officerAt`,
  and keeps one lift per group marked `of: "remedies"` holding his example, the officers' and the colours' share. A
  cheer is a lift of its own with `until`. Orders before quarters are kept and take hold when her nerve begins.
- `groupsNamed` reads "the after guns" back to the quarter bill's groups by K2's thirds; the answer names the groups
  by K2's `whereOf` ("the guns in the waist").
- The officer: named inside the order ("send Mr Lisle to the after guns") he goes; named by address ("Mr Lisle, to the
  after guns") the normaliser drops the name, and the first lieutenant chooses (second lieutenant, a midshipman, the
  gunner). The master, the surgeon and the purser are refused, each with his reason.
- The captain's fall: `woundCaptain` calls `nerveShock(world, ours, "captain-down")`.
- Tests: `test/orders/remedies.test.ts`, `test/cli/remedies.test.ts`.

## R7, the measure (2026-12-19): VOID, the measure gave no orders (see "The real measure" below)

`./scripts/test.sh escorts ruse straight --seeds 1-10 --damage real --escorts coordinated --nerve [--quality -2]
[--remedies]`. With `--remedies` the plan lays the hatches and nails the colours at quarters, and gives a cheer and
sends an officer to each crew the first lieutenant says is flagging (one group at a time).
- **A poor crew (quality -2):** without and with the remedies, every one of the 20 games came out the same to the last
  figure: a group broke in 5 of 10 (ruse) and 6 of 10 (straight); won 9 and 9; our men out 27.2 and 32.5.
- **An ordinary crew (quality 0):** likewise the same, game for game: a group broke in 4 and 3 of 10; won 9 and 10.
- **Why:** the remedies reach the game (each group carries its lift), but a crew that flags falls fast under its own
  losses, from about 0.6 to 0.15 within a few minutes, and a flagging crew holds again only above K2's `STEADY` (0.5).
  The remedies together lift 0.1 to 0.3, so no flagging crew came back to holding, and flagging is what slows the
  guns. A shock's roll moves with nerve as (1 - nerve)², and no roll in these 40 games fell differently.
- **The levers, for the user's choice, not turned:** larger lifts (an officer 0.3, nailed colours to a loving crew 0.4);
  a lift that also slows the wearing down (a share off the strain rather than an amount added); or remedies that rally
  a group outright at a shock (a guard at the hatches turning back men already going). The plan's default was that no
  remedy alone saves a crew broken by its losses; as built, none saves a flagging one either.

## The coordinator's default, built (2026-12-19, later the same night; for the user to overrule)

The fixed lifts changed no fight, so the coordinator set a default after the period's record (guards at the hatches
stopped men going below; officers' presence rallied men):
- **An officer with a group** (`OFFICER_SLOWS` 0.5, `STEADY_WITH` 0.35): while he stands there, the group feels half of
  each rise in its wear (`wearOf`, K2's strain over what it will bear plus the jolts; a jolt passing off gives back what
  it saved), the saving kept when he goes. The group holds again above 0.35 in place of K2's STEADY 0.5, and flags only
  below 0.30. `OFFICER_LIFT` is gone.
- **The hatches:** as built (the core plus half of a breaking group held at its guns), and a breaking or broken group
  rallies above 0.35 in place of RALLY 0.6: the men turned back can steady again.
- **The cheer and the colours:** as built.
- **His example on deck:** not built as the default had it. Slowing the wear of the after and quarterdeck guns whenever
  the captain is on deck changed every `--nerve` game whatever the player did: four of K2's tests failed, the after
  guns no longer flagging first under raking fire, the baseline K2 and K4 were tuned against. The captain on deck is K2's
  baseline (`NEAR_HIM` empty); below in action still costs `BELOW_COST`. `EXAMPLE_LIFT` is gone (its +0.05 on deck was
  what ejected the first landing: 21's struck forward guns did not flag).
- K2 gains `wearOf` (21's rest out of action is inside it) and `GroupNerve.steadyAt` and `rallyAt`, read by `stepNerve`
  in place of STEADY and RALLY when set; unset, K2 is unchanged. 21 agreed both.

### The measure again: VOID, the measure gave no orders (see "The real measure" below)

`./scripts/test.sh escorts ruse straight --seeds 1-10 --damage real --escorts coordinated --nerve [--quality -2]
[--remedies]`, on main with K4 and 21's victory lift and rest. With `--remedies` the measure lays the hatches and nails
the colours at quarters, and gives a cheer and sends an officer to every place the first lieutenant names flagging,
while there are officers to send (the second lieutenant, two midshipmen, the gunner).
- **Ordinary crew:** with and without, the same 20 games to the last figure: a group broke in 5 and 4 of 10, won 10 and
  10.
- **Poor crew (quality -2):** the same 20 games to the last figure: won 8 (lost seeds 2 and 6, ruse) and 9 (lost seed 9,
  straight).
- **The measure can see flagging:** with `FLAG_SKILL` set to 0.5 for one run (a check, restored), the poor crew's
  results moved (ruse lost seed 6 only; straight lost 8 and 9).

Why the remedies still move nothing, from traces of single games:
1. **Crews break only when they are already destroyed.** A crew breaks at a shock, nearly always its own gun struck
   (`gun-struck`), by which time most of its men are down: in straight seed 5 the three crews that broke had 2, 0 and 0
   men left. The guard holds its share of the men going (0.6 of the crew at work instead of 0.2), but there is no one to
   hold; two men are too few to work a gun either way.
2. **A poor crew's wear runs away.** With breakShare 0.15 a few men lost carry a group's wear from 0 past 2 in about six
   minutes (ruse seed 6: the waist 0.87 to 0 between minutes 117 and 123 with an officer there). Halving its rise still
   leaves nerve at 0, below any bar.
3. **Officers do steady crews,** but not where the fight is decided: in ruse seed 6 crews with an officer held again at
   minutes 119 to 133, as she was being boarded and taken. Where an officer kept a group holding earlier (at 0.40, minute
   92), its guns' laying is the only thing that changes, and in these games no result turned on it.
4. **Flagging costs the laying only, not the loading (a gap in K2, for 21):** the guns' step works out the drill's pace
   once for the ship with `gunSkill(v)`, no gun given (`guns.ts`, `stepGuns`), so a flagging crew serves its guns no
   slower; only the laying (`firing.ts`, `fire`) reads its skill. Mended, flagging would cost more, and the remedies that
   stop it would show.

**The levers, for the user, not turned:** the drill's pace by crew (point 4, K2's); a shock breaking a crew that still
has men (point 1); a poor crew's breakShare (point 2); or remedies that act before the wear, not on it (an officer
sent where the raking will come). The coordinator said to report rather than tune.

## Proposal: an officer sent where the raking will come (for the user; not built)

**The idea.** The remedies as built act on wear that has already happened, and in the measure that was always too late.
The raking shot is the shock that breaks crews in these fights, and the end it will strike is known about a minute
before: the master already warns of it ("rake-coming", `lieutenant.ts` `rakeComing`, with the end in `rake` and the
time "within the minute"). An officer sent to that end before the shot lands meets the shock with the crew, rather than
arriving after it has gone below.

**What the player sees.**
- When the master warns that she will rake us, and the end she will rake has no officer with it, the first lieutenant
  asks straight after, as his own matter: "She'll rake us from astern, sir. Shall I send Mr Lisle to the after guns?"
  ("...from ahead, sir. Shall I send a midshipman to the forward guns?"). "Yes" sends him; "no" closes it for that ship
  until she comes to rake again from the other end. His officers are the remedies' own (the second lieutenant, two
  midshipmen, the gunner). If none is free, he asks to move the one furthest from the raked end.
- The player can do it unasked, as now: "send Mr Lisle aft", "a midshipman to the forward guns".

**The model, two parts.**
1. As built: from the moment he arrives, the crew feels half of each rise in its wear, and holds again above 0.35.
2. New: at a shock, a crew with an officer standing with it breaks at lower odds, scaled by `OFFICER_SLOWS` (half).
   This is what makes arriving first matter: the raking shot's roll is the one that breaks crews, and it comes before
   the wear has risen.

**How it would be built.**
- One kind of finding in `findings.ts` ("rake-officer": the first lieutenant, a danger to quarters, closed by its
  cause), raised beside `rakeComing` when its end has no officer, its proposal a rally intent (`how: "officer"`).
  No new order words: "yes" answers it, and the orders it proposes are the remedies' own.
- `nerveShock` multiplies its odds by `OFFICER_SLOWS` where `officerAt` names the group (one line in K2, 21's).
- The measure: the same 40 games, the remedies' policy against one that also says yes to the offer, after 21's K2
  mends (a shock breaking a crew that still has its men, and the guns' pace by crew).

**Questions for the user.**
1. Should the first lieutenant offer it, or should it be the player's alone to think of? Recommended: offer it, once
   for each rake. The player learns that it can be done, and can then do it unasked.
2. Should an officer present lower the odds of breaking at a shock, as well as halving the wear? Recommended: yes.
   Without it, arriving before the shot changes little.
3. In the period, lieutenants already commanded divisions of guns. Is K2's baseline a crew with its divisional officer
   in place, so that "sending" one means the captain concentrating his officers where the pressure will fall?
   Recommended: yes. The words then say "Mr Lisle to the after guns as well" when that end is already a lieutenant's
   division.

## The real measure (2026-12-19, later): the earlier "no change" was a fault in the measure

**The fault.** The measure's remedies policy (`scripts/escorts.ts`) gave each order inside `tell?.(x, execute(s, x))`.
The measure's own loop passes no `tell`, and an optional call with nothing to call does not work out its arguments, so
`execute` never ran: every `--remedies` figure above was a second run without them. The traces of single games passed a
callback and did give the orders, so what they found stands (crews breaking with 2, 0 and 0 men left; nerve running to
0; the drill's pace ignoring a flagging crew), and 21's K2 mends of them stand. Mended: each order is given, then told.

**The figures,** on main with 21's mends (the guns' pace by crew; wear that saturates; a shock's odds by its kind and
the crew's temper), `./scripts/test.sh escorts ruse straight --seeds 1-10 --damage real --escorts coordinated --nerve
[--quality -2] [--remedies]`, untuned:
- **Ordinary crew:** won 19 of 20 without the remedies (lost straight seed 2, by nerve), 20 of 20 with them. Our men
  out: ruse 31.4 to 26.1 mean, straight 24.9 to 24.5. A group broke: straight in 4 of 10 without, 2 with.
- **Poor crew (quality -2):** won 17 of 20 without (lost ruse 7 and 9, straight 9), 16 of 20 with (lost ruse 6,
  straight 6, 9 and 10). With them it won ruse 7 and 9, and lost ruse 6, straight 6 and straight 10. Our men out: ruse
  34.5 to 26.0, straight 20.2 to 26.1.
- **The remedies changed the run in 19 of the 20 poor-crew games** (minute by minute, every group's nerve), and the
  result in 5.

**The three fights the remedies lost** (the coordinator asked what in the policy cost them). Each was played again with
no remedies, with all, and with each left out in turn (the hatches, the colours, the cheer, the officers):
- **Each was lost the same way:** the captain struck down at the very end (at minute 49 of a 50-minute fight, 42 of 42,
  54 of 55), his fall breaking 6 to 11 crews at once, and the sloop beaten by her people's nerve in that step with her
  enemy nearly done. Without the remedies he was not hit in any of the three.
- **No one remedy is the cause.** Which remedy left out wins the fight back differs from game to game: in ruse 6 the
  cheer or the officers; in straight 6 the colours or the officers; in straight 10 the hatches or the officers. With
  most of them left out the captain is still struck down. That is the mark of chance, not of a remedy's work: the
  remedies change the order of shots, and with it whether the captain's wound (6.5% of a ship's harm reaching the
  quarterdeck, `CAPTAIN_SHARE`) falls on him before the enemy strikes.
- **None of the three costs the coordinator named shows:** no officer was taken from where he was needed (leaving the
  officers out wins two and loses one); no men held at the guns by the hatches were shot in numbers (our men out were 14
  and 25 in the straight losses, 6 in ruse 6); no cheer was spent early (leaving out the cheer wins ruse 6 and loses
  the other two).

**What the fights do show, for the user:**
1. **The captain's fall decides fights now,** with 21's odds for a shock to a fresh crew: every poor-crew loss in all
   four runs had the captain struck down. The levers are `CAPTAIN_SHARE` (how often) and the captain-down odds (21's).
2. **The hatches cannot save the ship from the loss they exist for.** She is beaten by her people's nerve when half
   her men are in broken crews (4b's `goneBelow`, by `brokenShare`), and that counts every man of a broken crew, even
   the half the hatches hold at their guns. Counting the held men as standing would let the hatches do their work at the
   captain's fall. (4b's and 21's code: a one-line change, for their agreement.)
3. **A remedy for the captain's fall itself:** the first lieutenant taking the deck at once ("I have the ship! Stand to
   your guns!") as a remedy that softens the captain-down shock where he is seen. The period has it: the first
   lieutenant's place is to take command visibly. A proposal, for the user's choice.

**For the officers' advice:** nothing in these losses is advice a player could take; they were the captain's luck.
Point 2 is the one a player would feel as unfair ("I laid the hatches and she was still given up"), and it is the
first to mend.

### The held men standing (the coordinator's decision, 2026-12-19): the poor crew measured again

Built: `brokenShare` (nerve.ts) counts a broken or breaking group less the share the hatches hold at the guns,
`(1 - CORE) x guard`, 0.4 of the group; with no guard, unchanged. It is read by `goneBelow` (the sloop given up for her
people's nerve), the boarders' refusal, the repel factor and the first lieutenant's words.

The poor crew with the remedies, the same 20 games, untuned: won 17 of 20, as without them (lost ruse 6, straight 9 and
10; without the remedies, ruse 7 and 9 and straight 9). Straight 6 is won back. Ruse 6 and straight 10 are still lost at
the captain's fall: 11 and 8 crews broke at once, and with that many broken even the held men leave half her people
below. Straight 9 is lost either way: the captain falls 26 minutes in and ten crews break with almost no men lost.
The ordinary crew, which the change reaches only where the hatches are laid and crews break, was not run again.

## T139 part 3, built: an officer to the guns a rake will reach (2026-12-20, session ce)

The proposal above, accepted by the user in the interview, with its three answers taken as recommended.
- **The offer.** With the master's warning that she will rake us, and no officer sent to that end, the first
  lieutenant asks: "She'll rake us from astern, sir. Shall I send Mr Lisle to the after guns as well?" Yes sends him.
  Asked once for each ship and each end (finding `rake-officer`).
- **The shock.** An officer standing with a crew halves its odds of breaking at a shock (`groupShockOdds`), as well as
  halving its wear.
- **"As well".** Each division has its own officer already (K2's baseline); the one sent goes in addition.
- **Not built:** with no officer free he does not offer. The plan's "move the one furthest from the raked end" is left.

**The measure,** poor crew, the remedies' policy (`scripts/escorts.ts --remedies`, which now says yes to the offer),
`ruse straight --seeds 1-20 --damage real --escorts coordinated --nerve --quality -2 --remedies`. Before is the code
without T139 parts 2 and 3; after has both, so the captain also falls less often:
- **Won** 37 of 40 before (ruse 18, straight 19) and 37 after (ruse 17, straight 20).
- **Lost** 3 before (ruse 2 and 8, straight 8, all after the captain's fall) and 1 after (ruse 18, after his fall).
- **Unfinished** 0 before and 2 after (ruse 2 and 20): the fog came down with the fight still going. Not looked into yet.
- **The captain fell** in 9 games before and 6 after.
- **Where he fell, far fewer crews broke:** ruse 2, 8 crews before and none after; straight 8, 11 before and 3 after
  (lost before, won after); ruse 18, 8 before and 2 after (won before, lost after, by the dice of the fight).
- **What this says:** with the officers sent and the softened fall together, the captain's fall no longer breaks most
  of a poor crew when the remedies are in use. Without the remedies (the-captain-wounded.md, "T139 part 2") it still
  does.

