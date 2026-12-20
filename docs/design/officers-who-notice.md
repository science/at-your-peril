# Officers Who Notice: the Master and the Officer of the Watch Speak Up

Status: approved and built (2026-12-03), N0 to N5. Jev and Claude have since been taught the
standing order (2026-12-04). Since 2026-12-04 a matter is raised again only by the re-raise rule
(`first-lieutenant.md`, "After review"), which replaced "once between material changes" below. The user approved all four
recommendations under "Decisions needed". Where the build refined the plan, the decision log
(2026-12-03, officers who notice: built) says what and why. Builds on `command-system.md`
Part 3 (concerns raised when an order is given) and on the officer of the watch's reports in
`src/orders/world.ts` (`watchFor`).

## The idea (the user's direction)

A competent sailing master watches how the ship is sailing. When the course or the wind
changes and the sails set no longer suit, he gives the captain time to order the change
himself. If the captain does not, the master asks: "The wind's on the beam now, sir. The
studding sails are doing no good and the booms won't stand it long. Shall I take them in?"

The user's example: running before the wind with studding sails set, the captain orders a
course that puts the wind on the beam. After about five minutes, if no sail order has come,
the master asks about shifting sail.

This is a different thing from the appraisal planned in `command-system.md` Part 3, and the
two complement each other:

- **Appraisal** checks an order at the moment it is given: "She won't lie closer than six
  points, sir."
- **Noticing** watches the ship over time. Nothing was wrong when the order was given; the
  situation went stale later, through a new course, a wind shift, or the wind rising or
  falling.

## What is noticed today, and what is not

The officer of the watch already reports, through `watchFor`:

- a wind shift of a point or more (`WindShift`);
- the wind rising or falling a force (`WindRising`, `WindFalling`);
- a spar loaded past its rating (`Overpressed`), once, then again after it has eased;
- the ship taken aback outside a manoeuvre (`TakenAback`).

These are reports of facts. None of them says what to do about it, and nothing watches whether
the sail plan suits the point of sail. Studding sails left set when she hauls her wind just stop
drawing, silently (decision log, 2026-12-03, studding sails).

## The competent baseline

For now every officer is perfectly competent, unafraid of the captain, and respectful (the
user's direction). That means:

- **He always notices** a finding that is real, and never raises one that is not.
- **His judgement of sail is the best the model allows:** the master's choice below.
- **He always speaks up** once the grace period has passed, in a respectful form: a question
  with a proposal, never a lecture.
- **He takes no for an answer,** and asks again only as the re-raise rule allows: after a cooldown
  for its kind of threat that doubles with each no, or sooner if it has grown worse. (Until
  2026-12-04: not until something material changed.)

This is the 100% reference. Later, each officer's attributes will lower it in specific places:
noticing late or not at all, a longer or shorter grace, a worse proposal, not daring to speak.
That is the crew RPG in `roadmap.md`. The baseline stays testable on its own, so that every
degradation is measured against it.

## How noticing works

### Findings

A **finding** is something an officer would notice about the ship's sailing. Each check is
coded and pure, and reads the world as the officer knows it: his own ship exactly, the wind as
a mean direction and force (not each gust), and the orders in force.

Each finding has:

- **a kind:** for example `studding-sails-forward-of-beam`, `could-carry-more`,
  `pressed-hard`, `headed`;
- **who notices it:** the master for the sail plan, trim and course against the wind; the
  officer of the watch for the existing wind and strain reports;
- **whether it is harm or opportunity.** Harm costs something if left: strained spars,
  flogging canvas, a ship losing way. Opportunity is speed left unused;
- **facts:** qualitative words for the officer's line ("the wind on the beam", "force 6"), not
  raw numbers, as Part 3 of the command-system plan requires;
- **a proposal:** the order he would suggest, as a typed `Directive` (for example
  `make-sail all plain sail`), so the captain's "yes" resolves in code.

### The grace period

The officer waits before speaking, to give the captain the chance to order it himself. The
clock does not start when the finding first appears. It starts at the latest **material
change**:

- the course steered changes by two points or more, or moves into another point of sail
  (close-hauled, reaching, large, running);
- the mean wind shifts two points or more from where he last judged it, or rises or falls a
  force (as built: a one-point shift, which the officer of the watch reports, is not enough);
- a sail order completes.

The finding must then hold without a break for its grace period. The proposed defaults:

- **harm:** 2 minutes (studding sails forward of the beam; headed and shivering);
- **strain near the limit:** 1 minute;
- **opportunity:** 5 minutes, the user's figure (she could carry more sail).

Nothing is raised while a sail order is still being carried out, or during a tack, wear or
heave-to. Grace periods are game time, so time compression shortens them in wall time. At
×10 a five-minute grace passes in thirty seconds.

To keep gusts and yaw from flickering a finding on and off, the checks read the mean wind and
the course being steered, not the instantaneous heading, and use a small margin either side of
each threshold.

### Speaking: the inquiry

When a finding has held for its grace period, the officer asks. This is a new event,
`Inquiry`, at significance 2 ("a decision may be wanted"). At the usual rates it stops the clock
through the existing auto-pause, and the prompt names the question:

    [08:31] Master: The wind's on the beam now, sir. The studding sails are doing no good, and
            the booms won't stand it long. Shall I take them in and leave her under all plain sail?
    ⚑ Shall I take in the studding sails? (yes; no; or a new order)

Only one inquiry is open at a time. If two findings come due together, harm goes first.

### The captain's answer

- **Yes:** "yes", "aye", "make it so", "very well", "do so". The proposal is issued as if the
  captain had ordered it, and the officer acknowledges: "Aye aye, sir."
- **No:** "no", "leave them", "not now", "as you were", or `resume`. The officer says "Aye aye,
  sir", and the finding is **declined**. He does not raise that kind again until the next
  material change.
- **Anything else** is read as a new order, which also closes the inquiry.

This is the "try the line as an answer first" step that `command-system.md` lists as still to
build. The session already does a small version for `next` ("yes" on the very next line).
Here it becomes general: a pending question with typed answers, offered to the parser before
the line is read as an order.

A declined harm finding is not the end of safety. The officer of the watch's existing reports
still fire if the strain passes the spar's limit or a spar carries away, whatever the captain
said.

### Not nagging

A respectful officer does not repeat himself. The rules:

- each matter (a kind of finding plus what it is about, such as the sail plan proposed) is raised
  again only by the re-raise rule (`REASK` in `officers.ts`): 10 minutes after a no for harm to
  her sailing, 5 for strain, 15 for more sail she could carry, each doubling with a further no.
  A course change and back no longer undoes a no;
- a sail plan the captain ordered under the same conditions is the captain's choice. Order-time
  appraisal (Part 3) may say so once, when the order is given; noticing then leaves it alone
  until something changes;
- no inquiry interrupts a manoeuvre or a sail order in hand.

## The master's judgement of sail

Most findings come down to one question: what sail would a competent master carry here? The
answer is one function, `recommendSail(world)`, and it serves three uses:

- the findings above: the plan set differs from the recommendation;
- the proposal in the inquiry: the recommendation itself;
- the captain's discretionary order "make all sail she can carry". The master keeps the
  recommendation set himself and reports what he does (step N5 below).

How he chooses:

1. **The design wind is the top of the present Beaufort force.** Beaufort's 1806 scale defined
   each force by the canvas a well-conditioned man-of-war could just carry full and by. The spar
   ratings are already set from those rules (`test/sailing/rig.test.ts`). So the master carries
   what holds at the top of the present force, which leaves room for the gusts within it.
2. **Of the plans that keep every spar within its rating at that wind, on this point of sail,
   he takes the fastest.** If a larger plan is no faster (within 0.1 kn), he takes the smaller.
   This one rule covers studding sails that do no work forward of the beam, and canvas that adds
   strain but no speed.
3. **He respects the terms of a sea trial,** where a trial names its sail ("You are to sail it
   under topsails").
4. **He knows his ship from her trials.** Speed and stress for each plan come from the same
   steady-state runs the calibration uses (`measureSteady`), with their own fixed seed, never the
   world's RNG. The answer is remembered for each wind band and point of sail. Measured on
   2026-12-03: 0.3 to 0.6 s to judge all twelve plans for one new wind band and point of sail.
   That is affordable whenever something material changes, but not every step. If it proves too
   slow, the table can be generated per class ahead of time and checked in, like calibration.

Sail plans are whole presets for now. A finer judgement, such as hauling down the staysails and
brailing up the spanker on a dead run, needs orders for single sails. That comes later.

## First checks (step N3)

1. **Studding sails forward of the beam** (harm, the master). Studding sails set with the
   apparent wind forward of about 95°: the weather side alone no longer draws, and the booms are
   at risk. Proposal: the recommendation, usually all plain sail.
2. **She could carry more** (opportunity, the master). The recommendation is faster than the
   plan set by a margin, say half a knot, for example after bearing away onto a run under plain
   sail, or when the wind falls a force with reefs in. Proposal: the recommendation.
3. **Pressed hard** (strain, the master). The busiest spar holds above about 0.85 of its rating
   (smoothed over the gusts), or the plan set would be overpressed at the top of the present
   force: an earlier warning than the officer of the watch's `Overpressed` (above 1), and with a
   fix attached. Proposal: the recommendation, which is smaller.
4. **Headed** (harm, the master). Under a steer order, a wind shift has put the course inside
   the closest she will lie: the sails shiver and she loses way. Proposal: full and by on the
   same tack. This is the watch-time partner of Part 3's dead-angle check.

## Later checks

- **Losing way** for no visible reason, against the speed her trials say she should make: a foul
  bottom, poor trim, or trim held by hand (`hold`) after the reason has passed.
- **Pilotage in the sea trials:** standing too far past the lay line; a mark about to be passed on
  the wrong hand; standing into a mark or object. Some of these exist as exercise events and need
  only a proposal attached.
- **Forecasts** ("you'll not fetch No. 1 on this tack, sir") need the run-ahead of
  `command-system.md` C9.
- **The first lieutenant:** threats to the objectives, from his own forecast (standing into
  danger, a mark on the wrong hand, the time allowed), and later his department: watches, gun
  crews, the boats. Planned in `first-lieutenant.md`. (The Royal Navy had a first lieutenant, not
  a "first officer".)

## Who speaks

The game has no named officers yet, so each line is prefixed with the role: "Master:",
"Officer of the watch:". Names arrive with the generated crew (roadmap milestone 6). The
officer of the watch keeps his present reports. The master raises the sailing findings above.

## The god view

The user does UAT in the god view, so this lands with its layer:

- **An officers panel:** every open finding, who noticed it, its grace clock ("master:
  studding sails forward of the beam, 1:40 of 2:00"), its proposal, and its state (watching,
  asked, declined, done).
- **A flag on the chart** where each inquiry was raised, as other events have now.
- **The master's recommendation** for the present wind and point of sail, beside the plan set.

## Fit with the command system, and where the code goes

- **`orders/` (rank 4):** the findings, their clocks and their memory of what was declined,
  stepped with the world beside `watchFor`; the `Inquiry` event; `recommendSail`. `orders` may
  read the trials' `measureSteady` (both rank 4).
- **The `Concern` type of Part 3 is reused** with a new severity, `inquiry`: the same kind,
  raisedBy, facts and alternatives fields, so the wording and answering code is shared between
  order-time and watch-time.
- **`present/`:** the words, as templates per kind, with variants chosen by game time, as the
  reports are now. With a key, the language model may write the line later; the options offered
  stay the typed proposal.
- **`cli/` and `command/`:** the pending question and its answers, tried before the line is read
  as an order.
- **Replays stay exact.** Findings come only from the world state and the clock. The captain's
  answers are lines in the command log like any other.

## Demo (UAT)

Built and played by `test/cli/officers-demo.test.ts`. In the REPL (`npm start`, or with
`--viz` to watch the officers panel), from the demo scenario (hove to, wind north-east force 4):

    make sail all sail
    steer SW
    next
    next                  sail set: running under all sail, nothing to remark
    steer SE              the wind abeam, studding sails still out
    wait 15               two minutes on, the master asks:
        Master: The wind's on the beam now, sir. The studding sails are doing no good, and the
        booms won't stand it long. Shall I take them in and leave her under all plain sail?
        ⚑ Shall I take in the studding sails? (yes; no; or a new order)
    make it so            Aye aye, sir: all plain sail.
    next
    steer SW              a run, under plain sail
    wait 15               five minutes on:
        Master: She'd carry her studding sails, sir, with the wind aft: half a knot more, I make
        it. Shall I set them?
    no                    Aye aye, sir.
    wait 30               the wind veers a point; the officer of the watch reports it; the
                          master stays silent

## Work breakdown (test-first, in order)

Each step lands green with its god-view layer, and with a REPL demo script.

- **N0, the master's judgement (built).** `recommendSail` and its memo. Tests: in a moderate breeze he
  carries all sail running, and no studding sails on a beam reach or close-hauled; at the top of
  each force from 5 to 9 he carries no more than Beaufort's canvas rules allow; a trial's sail
  terms cap him.
- **N1, findings and their clocks (built).** The findings list, material changes, grace periods, the
  memory of declines, and the rules against nagging. No speech yet. Tests on a world fixture:
  the clock restarts on a course change of two points, holds through a gust, and does not run
  while a sail order is in hand. God view: the officers panel.
- **N2, the inquiry and its answers (built).** The `Inquiry` event, the auto-pause, the prompt, and yes,
  no and a new order as answers. Tests: "yes" issues the proposal; "no" silences that kind until
  the next material change; a fresh order closes the inquiry; replaying a command log reproduces
  the inquiry at the same moment.
- **N3, the first four checks (built).** Demo: `steer SW`, `make all sail`, `next`; then `steer SE`, and
  two minutes later the master asks to take in the studding sails; `make it so`. Then `steer SW`
  under all plain sail, and five minutes later he offers the studding sails; `no`; he stays
  silent until the wind shifts.
- **N4, the god view in full (built):** the recommendation shown beside the plan set, and the flags.
- **N5, "make all sail she can carry" (built, offline phrases only).** A standing sail order (it already sits in
  `world.sailOrder`'s place) under which the master keeps the recommendation set himself and
  reports it: "Taking in the studding sails, sir, now she's on a reach." While it is in force
  he does not ask about the sail plan. Phrases: "make all sail she can carry", "carry all she
  will bear", "crack on". Offering it to Jev changes Jev's question, so it needs a paid live
  re-record (`./scripts/test.sh live`). That re-record can also correct "all plain sail"'s
  description, which overlaps with `all sail` (decision log, 2026-12-03).
  As built: a new order kind, `carry-sail`, which the lexicon understands ("make all sail she can
  carry", "master, make all sail she can handle", "carry all she will bear", "crack on" and
  variants). Jev's and the model's option lists are unchanged, so no recorded request changed and
  no re-record was needed to build it. Until the re-record, a phrasing the lexicon does not know
  goes to Jev, which will most likely pick "all plain sail". The master judges the sail when the
  order is given and again 30 seconds after each material change, never in between, so he does
  not chop and change with the wind's wandering (tested over an hour). His report:
  "Master: Taking in the studding sails, sir, now we've the wind on the beam." (T128, 2026-12-19: he judges again
  also while the hands are making the last plan, and the words are now "now the wind's come forward to the beam:
  they'll do no good there"; close-hauled, "now we're close-hauled: they'll not draw with the wind forward".)

## The captain's reply (added 2026-12-04)

Besides yes and no, the captain can say he knows of it ("I know it"), tell the officer to say no
more of this matter, or tell him not to report that kind of thing at all until "speak freely".
`answerInquiry` takes a `ReplyKind`; the reading of his words is in `src/command/replies.ts`;
`first-lieutenant.md` and decisions.md have the rules.

## Hooks for the crew RPG (roadmap, milestone 3 onward)

Nothing below is built now; the design leaves a place for each.

- **Noticing:** a seeded roll against the officer's seamanship, each check. A green master may
  miss that she is headed.
- **The grace period:** temperament. An anxious officer asks early and often; a sluggish one late.
- **The proposal's quality:** a lesser master's judgement of sail is cruder: a smaller design
  margin, or blind to studding sails.
- **Speaking up:** nerve, candour, and the relationship with the captain, including how the
  captain answered the last few inquiries. A captain who snaps hears less. This becomes a Jev
  decision with this coded behaviour as its fallback.
- **Accountability:** each inquiry and its answer goes in the decision journal, so a court of
  inquiry can later say "the master advised you to take in sail".

## Decisions needed

1. **The grace periods:** 2 minutes for harm, 1 for strain near the limit, 5 for opportunity
   (the user's figure). Confirm or adjust.
2. **The design wind for the master's judgement:** the top of the present Beaufort force,
   following Beaufort's 1806 canvas rules. Recommended.
3. **Standing orders on discretion.** Period captains often wrote "the officer of the watch may
   shorten sail on his own judgement, but is to call me before making sail". Should a harm finding
   left unanswered (with auto-pause off) be acted on after a while, under such an order? Proposed:
   not in the first version, where the officer always asks and waits; add it with N5 as a standing
   order the captain chooses.
4. **The par times of the sea trials** are computed under plain sail, and studding sails can now
   beat them on the downwind legs. Proposed: leave par as it is. Carrying the right sail is part
   of the captain's skill, and the master's advice now helps the player find it.

## Risks

- **Nagging is the failure that matters most.** An officer who asks too often is worse than one
  who never asks. The rules above, a test for each, and UAT at ×10 and ×100.
- **The judgement's cost.** Measured at 0.3 to 0.6 s per new wind band and point of sail.
  Remembered per band, so it is paid rarely. Precompute if UAT shows a stall.
- **Whole presets are coarse.** A recommendation may differ from the plan set in sails that
  hardly matter. The half-knot margin for opportunity keeps that quiet.
