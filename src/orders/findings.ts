/**
 * The kinds of finding: everything an officer may notice and raise with the captain
 * (docs/design/officers-who-notice.md, first-lieutenant.md; docs/design/people-aboard.md, M1).
 *
 * **One entry for each kind, and everything that is true of a kind whatever the day is said here
 * and nowhere else:** who speaks of it, its nature, what it is about, and what closes a question
 * about it. The lists of kinds the rest of the code uses are drawn from this table, so a new kind
 * is one new entry, a check that sees it (officers.ts, lieutenant.ts, midshipman.ts) and its words
 * (present/text.ts, where the compiler asks for them). A kind cannot exist without its entry:
 * `FindingKind` is the table's keys.
 *
 * What changes from one finding to the next (its facts, the order proposed, how bad it is, a
 * grace period worked out from a forecast) stays with the check that sees it.
 */
import type { Seen } from "./officers.ts";

/** Danger: a forecast contact. Objective: a threat to what the captain wants. */
export type Nature = "danger" | "harm" | "objective" | "strain" | "opportunity";
export type OfficerRole = "master" | "officer-of-the-watch" | "first-lieutenant" | "signal-midshipman" | "lookout" | "pilot";
/** What a kind is about: the kinds about one thing are seen by the same checks and treated alike. */
export type About = "sail" | "canvas" | "course" | "board" | "quarters" | "signals" | "handling" | "boats" | "convoy" | "pilotage";

export interface FindingSpec {
  /** Who speaks of it. */
  role: OfficerRole;
  /** What is at stake: sets its grace period, and when he may raise it again (GRACE, REASK in officers.ts). */
  nature: Nature;
  about: About;
  /**
   * What closes a question of this kind that the captain has not answered. `conditions`: a change
   * of the course, the wind or the sail set, for the question was about the sail as things stood
   * and no longer fits. `cause`: only its cause going, the captain's answer or another order of
   * his; a wind shift or a sail set does not answer it.
   */
  closedBy: "conditions" | "cause";
  /** Gone this long (s) it is forgotten, and new if it comes back; where that differs from its nature's (REASK). */
  forget?: number;
  /** When he may raise it again after a no, where that differs from its nature's (REASK): first `after` (s), then `factor` times as long each time, up to `cap`. */
  reask?: { after: number; factor: number; cap: number };
  /**
   * Normal auto-pause stops the clock for a question of this kind (T115): one that cannot wait, the moment for it
   * passing if the clock runs on. A danger's does (`decidesNow`, stops.ts) unless this is false; any other is told and
   * stays open. False, it does not stop a fast run either.
   */
  stops?: boolean;
  /**
   * What he says of this kind, asking nothing, is a word for the helm: run on fast (`next`, `wait`, above x5) the clock stops at it, as at a question, for in a
   * minute it is too late to act on. In real time it is told as she runs on, like any remark. It is said over
   * another's question left open, which otherwise holds the rest of them silent.
   */
  helm?: true;
  /** News, which wants no order: it stands among the open alerts for so long after it was said (s), and no longer, though the thing be so still. */
  news?: number;
  /**
   * A matter that will not wait upon another's question: of the night's work, its moment passing; or the fight's, the captain's guns or his chase being at fault. It is
   * heard over an open question as a danger is, and gives way to a danger (heard.ts).
   */
  presses?: true;
  /**
   * A question that can wait for more than a danger: it gives way to any other of this nature come due, or of a graver one, and whatever asks nothing is said over it
   * (heard.ts). Put again after.
   */
  waits?: Nature;
  /** Of the ship's routine: among the open alerts it stands after every danger, and is not asked with an enemy close at hand (`foeAtHand`, officers.ts). */
  routine?: true;
}

/** Raised again 3, 6 and then every 12 minutes: a boat waiting on the ship (recalling-the-boat.md, R2 and R3). */
const BOAT_REASK = { after: 180, factor: 2, cap: 720 };
/** Told no to turning from a rake, the master waits five minutes, then longer (playtest 2026-12-11: asked every minute), and then only says it (T261, `onlySaid`). */
const RAKE_REASK = { after: 300, factor: 2, cap: 900 };
/** Told no, never raised again while the matter stands. */
const ONCE = { after: Infinity, factor: 1, cap: Infinity };

export const FINDINGS = {
  // The master's: how she is sailing, and his judgement of the sail she should carry (judgement.ts).
  "studding-forward-of-beam": { role: "master", nature: "harm", about: "sail", closedBy: "conditions" },
  headed: { role: "master", nature: "harm", about: "sail", closedBy: "conditions" },
  // A stream against her on the way to a place, and more sail would stem it (tide-set.ts, `streamAgainst`): asked darkened too.
  "sail-for-stream": { role: "master", nature: "objective", about: "pilotage", closedBy: "cause", reask: ONCE, forget: Infinity, stops: true },
  // Told no, he does not offer it again while things stand: the matter is the plan, the wind's force and the captain's
  // orders, so a force more or less or a new order of his is a new matter (T89: offered all night at the landing).
  "could-carry-more": { role: "master", nature: "opportunity", about: "sail", closedBy: "conditions", reask: ONCE },
  "pressed-hard": { role: "master", nature: "strain", about: "sail", closedBy: "conditions" },
  // The master's: canvas flogging in a wind that will split it (working-the-sails.md, R6). A change of
  // sail or course does not make it safe: the question closes when the canvas is.
  "shaking-canvas": { role: "master", nature: "harm", about: "canvas", closedBy: "cause" },
  "flogging-in-gear": { role: "master", nature: "harm", about: "canvas", closedBy: "cause" },
  // The course and the objectives: whether this will get the captain what he wants (lieutenant.ts).
  // The 1808 Regulations (Master, art. XXVI) make it the master's duty to "represent to the Captain
  // every possible danger" on the course "and the way to avoid it": the ship's track is his. The
  // first lieutenant speaks for the captain's purpose: ground made toward it, and the time allowed
  // (docs/references/first-lieutenant-duties.md; decisions.md, 2026-12-04).
  "standing-into-danger": { role: "master", nature: "danger", about: "course", closedBy: "cause" },
  "wrong-side": { role: "master", nature: "objective", about: "course", closedBy: "cause", stops: true },
  "finish-early": { role: "master", nature: "objective", about: "course", closedBy: "cause", stops: true },
  overstood: { role: "master", nature: "objective", about: "course", closedBy: "cause" },
  "not-making-ground": { role: "first-lieutenant", nature: "objective", about: "course", closedBy: "cause" },
  // The time allowed is one matter for the whole trial, and his estimate of it wavers: never forgotten.
  "time-at-risk": { role: "first-lieutenant", nature: "objective", about: "course", closedBy: "cause", forget: Infinity },
  "losing-station": { role: "master", nature: "objective", about: "course", closedBy: "cause" },
  // The first lieutenant's, on the working-up board: every exercise performed, and the next station.
  // Rules, not judgement, so outside the calibration corpus.
  "board-done": { role: "first-lieutenant", nature: "objective", about: "board", closedBy: "cause" },
  "next-station": { role: "first-lieutenant", nature: "objective", about: "board", closedBy: "cause" },
  // Quarters (quarters.md): the first lieutenant's, to beat to quarters for the action in hand or the
  // retreat with none; and the master's, that she will run aboard of the vessel engaged hard. Rules too.
  "to-quarters": { role: "first-lieutenant", nature: "objective", about: "quarters", closedBy: "cause" },
  "stand-down": { role: "first-lieutenant", nature: "objective", about: "quarters", closedBy: "cause" },
  // The first lieutenant's (T82): an enemy's boarders mustering to lay us aboard, and ours not mustered to repel them.
  "repel-offered": { role: "first-lieutenant", nature: "danger", about: "quarters", closedBy: "cause" },
  // Before a battery (batteries.md, model 7), each said once while the matter stands: the first lieutenant's, that a
  // battery on a height and alarmed has the advantage of us; the master's, that one low or without works can be
  // knocked about. Remarks, with no order proposed.
  "battery-height": { role: "first-lieutenant", nature: "danger", about: "quarters", closedBy: "cause", reask: ONCE },
  "battery-low": { role: "master", nature: "opportunity", about: "quarters", closedBy: "cause", reask: ONCE },
  // The field-piece brought down to her in the pilot's pool (field-broadside.ts): the first lieutenant would turn her broadside to it. Once.
  "broadside-offered": { role: "first-lieutenant", nature: "harm", about: "quarters", closedBy: "cause", reask: ONCE, forget: Infinity, stops: true, presses: true },
  "coming-up-hard": { role: "master", nature: "danger", about: "quarters", closedBy: "cause" },
  // The first lieutenant's offer when the captain orders fire with no gun run out (every-order-understood.md, O1).
  "run-out": { role: "first-lieutenant", nature: "objective", about: "quarters", closedBy: "cause" },
  // The first lieutenant's, when a shot is ordered and the guns hold another (T91, fault 13): shall he draw it?
  "draw-shot": { role: "first-lieutenant", nature: "objective", about: "quarters", closedBy: "cause" },
  // The first lieutenant's at the mark (the user's UAT, 2026-12-10): the last shot allowed is fired; with
  // the guns still firing he offers to cease fire. Closed once they have ceased.
  "allowance-fired": { role: "first-lieutenant", nature: "objective", about: "quarters", closedBy: "cause" },
  // The first lieutenant's, when the captain orders fire under false colours (the-first-command.md, "False
  // colours"): our own colours first? Told no, he fires as ordered.
  "false-colours": { role: "first-lieutenant", nature: "objective", about: "quarters", closedBy: "cause", stops: true },
  // The first lieutenant's, for the carpenter (real-damage.md, step 4b): the well gaining at a sounding and
  // the pumps not fully manned. Each sounding is a matter of its own, so he asks again at the next.
  "pumps-wanted": { role: "first-lieutenant", nature: "harm", about: "quarters", closedBy: "cause" },
  // The first lieutenant's (T131, the user: "spare hands, and ask"): men ordered to the pumps, the hands to spare and the
  // sail trimmers all at work, he asks before he takes the rest from the guns. Yes takes them; no leaves the guns manned.
  "men-from-guns": { role: "first-lieutenant", nature: "objective", about: "quarters", closedBy: "cause" },
  // The first lieutenant's, for the carpenter (the-convoy-orders.md, 7): a shot hole he cannot come at and no
  // sail fothered over it, or a mast wounded and not fished; he begs for hands. Closed when the work is in hand.
  "hands-wanted": { role: "first-lieutenant", nature: "harm", about: "quarters", closedBy: "cause", reask: ONCE }, // declined, again only when worse (T81, 11)
  // The master's, in a fight (gunnery.md, section 8; D10): the ship we fight, or any enemy able
  // to (T171), will rake us or rakes us now; and her heel keeps the guns of the side engaged from reaching her.
  "rake-coming": { role: "master", nature: "danger", about: "quarters", closedBy: "cause", reask: RAKE_REASK },
  // The first lieutenant's, behind --nerve (T139, 3): the master warns that she will rake us and that end has no officer
  // sent to it; shall he send one there as well? One matter for each ship and each end, once in a fight; the master's
  // warning has stopped the clock already, and this does not stop it again (T261).
  "rake-officer": { role: "first-lieutenant", nature: "danger", about: "quarters", closedBy: "cause", reask: ONCE, forget: Infinity, stops: false },
  "heel-against": { role: "master", nature: "harm", about: "quarters", closedBy: "cause" },
  // The master's (T125, fighting sail; docs/references/fighting-sail.md): at quarters, an armed enemy within a mile and
  // closing, the courses set: shall he haul them up and take in the topgallants? Once a fight: told no, he lets it be.
  "fighting-sail": { role: "master", nature: "harm", about: "quarters", closedBy: "cause", reask: ONCE, stops: true },
  // The first lieutenant's (T96, item 4; the user's fight with the Vigilante): firing as they bear at a vessel beyond the
  // range at which most of our broadside does good work; he says how close to go. Each ten minutes it holds is a matter.
  "beyond-good-work": { role: "first-lieutenant", nature: "harm", about: "quarters", closedBy: "cause" },
  // The first lieutenant's (T107 part 3): yawing to fire as the broadside is ready, she lies beyond the guns' best
  // work; shall the master yaw her and fire at this range? Asked once in each spell in that band.
  // "harm", as beyond-good-work: an "opportunity" is never raised at quarters (the agent's UAT, 2026-12-19).
  "yaw-beyond": { role: "first-lieutenant", nature: "harm", about: "quarters", closedBy: "cause", reask: ONCE },
  // The signal midshipman's (midshipman.ts): a hoist he cannot read, lying where he could not read
  // one, and our recall unanswered. A change of sail or course does not answer them.
  "signal-unread": { role: "signal-midshipman", nature: "objective", about: "signals", closedBy: "cause" },
  "signals-blind": { role: "signal-midshipman", nature: "objective", about: "signals", closedBy: "cause" },
  // Our own boat not answering, with a station proposed: told no, asked again after a quarter of an hour, then half an
  // hour, then each hour while she has not answered (T147, 6: at seed 1 nothing was said for 86 minutes).
  "recall-unanswered": { role: "signal-midshipman", nature: "objective", about: "signals", closedBy: "cause", reask: { after: 900, factor: 2, cap: 3600 } },
  // The master's (out-of-irons.md): a tack the captain orders that he judges she will not stay
  // through, asked when the order is given and closed only by an answer or another order; and her
  // lying in irons, told the captain ten minutes after she missed stays.
  "will-miss-stays": { role: "master", nature: "harm", about: "handling", closedBy: "cause" },
  "in-irons": { role: "master", nature: "harm", about: "handling", closedBy: "cause" },
  // The master's (laying-aback.md, L2), put when the captain orders a topsail backed in a wind where a
  // mast would not stand it from ahead: he takes in what endangers it first, or shivers the yard in
  // place of backing it, and asks. Closed when the yards are backed or the order given up.
  "aback-strain": { role: "master", nature: "harm", about: "handling", closedBy: "cause" },
  // The master's (laying-aback.md, L4), on "lay all aback" with the wind abaft the beam: nothing will lie
  // aback there, and he offers to round to (heave to). Dropped when she is no longer so, or another order comes.
  "nothing-aback": { role: "master", nature: "objective", about: "handling", closedBy: "cause" },
  // The ship's way and her boat (recovering-the-boat.md), both put when the captain's order is given, by
  // rule: the master's, that a boat recalled will not come alongside with this way on (he offers to heave
  // to); and the first lieutenant's, whose evolution hoisting is, that she may be stove if they hook on
  // with this way on (he asks whether to wait for it to come off).
  "way-on-for-boat": { role: "master", nature: "objective", about: "boats", closedBy: "cause", reask: BOAT_REASK },
  // The first lieutenant's (recalling-the-boat.md, R2): the boat lies waiting at the end of her course and
  // has not been recalled; he offers to recall her. Offered too when the captain orders her hoisted in, laid
  // aboard or grappled while she is away (R7).
  "boat-waiting": { role: "first-lieutenant", nature: "objective", about: "boats", closedBy: "cause", reask: BOAT_REASK },
  // The first lieutenant's (recalling-the-boat.md, R8): the boat recalled and the ship not hove to for her. He
  // names the side she will come to, where he must have the boat rope ready, and offers to heave to.
  "boat-coming-back": { role: "first-lieutenant", nature: "objective", about: "boats", closedBy: "cause", reask: BOAT_REASK, presses: true },
  // The first lieutenant's (leaving-boat.ts, 2026-12-29): a boat sent in and the ship running from where she left us; he offers to heave to, or to stand back. Told no, said
  // again when she has run a good deal further.
  "leaving-boat": { role: "first-lieutenant", nature: "objective", about: "boats", closedBy: "cause", reask: ONCE, stops: true, presses: true },
  // The first lieutenant's (T247): she is coming back to us and has got no nearer for some minutes; he offers to heave to for her, or run down to her.
  // Said once: a boat lying dry behind the sands was told of thirty-three times in one night (2026-12-28), and at longer and longer times it was still the same words (2026-12-30).
  "boat-no-nearer": { role: "first-lieutenant", nature: "objective", about: "boats", closedBy: "cause", reask: ONCE },
  // The master's (under-way.md, U3 and U5), the captain conning her: she lies stalled under orders that
  // mean her to sail, and he offers to get her under way; or, the sails the captain's, she gripes up and
  // carries her helm hard a-weather, and he asks to brail up the spanker.
  stalled: { role: "master", nature: "harm", about: "handling", closedBy: "cause" },
  // The sweeps (sweeps.md, S6): the master's, becalmed with no way on and her sweeps in, and when the sails draw again
  // with them out; the first lieutenant's, at quarters in a calm with an enemy's long guns reaching us and ours not her,
  // and when the men at the sweeps tire.
  becalmed: { role: "master", nature: "harm", about: "handling", closedBy: "cause" },
  "sails-drawing": { role: "master", nature: "harm", about: "handling", closedBy: "cause" },
  "out-ranged": { role: "first-lieutenant", nature: "objective", about: "quarters", closedBy: "cause" },
  "sweeps-tiring": { role: "first-lieutenant", nature: "harm", about: "quarters", closedBy: "cause" },
  // The master's (U4): a course the captain orders inside the closest she will lie, asked when it is given.
  "cannot-lie": { role: "master", nature: "harm", about: "handling", closedBy: "cause" },
  griping: { role: "master", nature: "harm", about: "handling", closedBy: "cause" },
  // The master's (balance-and-spares.md, B3): damaged aloft, with the sails the captain's, she carries her
  // helm hard one way, and he asks to take in a sail on the side that overpowers her, one at a time.
  "out-of-balance": { role: "master", nature: "harm", about: "handling", closedBy: "cause" },
  // The master's: a stay shot away, the mast standing on its shrouds alone until a preventer is set up (the-wreck.md, model 6).
  "stay-gone": { role: "master", nature: "harm", about: "handling", closedBy: "cause" },
  // The first lieutenant's (towing.md Q7): a prize of ours, or a ship under our colours, that cannot make sail,
  // within a mile and nothing pressing us; shall we take her in tow? Asked once for each.
  "tow-offered": { role: "first-lieutenant", nature: "opportunity", about: "handling", closedBy: "cause" },
  // At anchor and aground (anchoring.md, A9; anchor-watch.ts): the master's anchor watch, riding hard (a strain
  // near what the anchor will hold) and dragging (driving, the lead showing it); the first lieutenant's offer of
  // the stream anchor carried out the way she came on, when she is fast aground.
  "riding-hard": { role: "master", nature: "harm", about: "handling", closedBy: "cause", reask: ONCE },
  "anchor-driving": { role: "master", nature: "danger", about: "handling", closedBy: "cause" },
  // The master's, aground (on-the-ground.ts; the user, 2026-12-28): sail made to press her off with the wind off the bank, or taken in with it on.
  "press-off": { role: "master", nature: "harm", about: "handling", closedBy: "cause", reask: ONCE },
  "stream-offered": { role: "first-lieutenant", nature: "harm", about: "handling", closedBy: "cause", reask: ONCE },
  // A9b: the master's, the cables not bent in soundings; the first lieutenant's at anchor, to slip with an enemy in
  // sight, and a spring on the cable with a battery bearing on her.
  "cables-unbent": { role: "master", nature: "objective", about: "handling", closedBy: "cause", reask: ONCE },
  "slip-offered": { role: "first-lieutenant", nature: "danger", about: "handling", closedBy: "cause", reask: ONCE },
  "spring-offered": { role: "first-lieutenant", nature: "harm", about: "handling", closedBy: "cause", reask: ONCE },
  // T178 part 3: hove to by order near the coast to wait for a boat, the master offers to anchor; at anchor in the open
  // with the wind on the land, the first lieutenant to buoy the cable, ready to slip. Objectives, for an opportunity is not spoken of with a boat away.
  "anchor-to-wait": { role: "master", nature: "objective", about: "handling", closedBy: "cause", reask: ONCE },
  "buoy-offered": { role: "first-lieutenant", nature: "objective", about: "handling", closedBy: "cause", reask: ONCE },
  "leadsman-at-anchor": { role: "master", nature: "opportunity", about: "handling", closedBy: "cause", reask: ONCE },
  // The master's (T93, item 4): sail or helm ordered while she rides to an anchor. He offers to weigh first; asked
  // once for the anchors she lies to (anchors.ts, `sailAsked`).
  "riding-sail": { role: "master", nature: "danger", about: "handling", closedBy: "cause" },
  // The master's (T254): ordered to weigh while she lies head to wind with no room to leeward, he offers to turn her with the sweeps first (turn-first.ts).
  // Rounded up into the wind, her way off her (round-up.ts); at anchor with sail still on her (anchors-next.ts): asked once of each.
  "let-go-here": { role: "master", nature: "danger", about: "handling", closedBy: "cause", reask: ONCE },
  "sail-at-anchor": { role: "master", nature: "danger", about: "handling", closedBy: "cause", reask: ONCE },
  "turn-first": { role: "master", nature: "danger", about: "handling", closedBy: "cause", reask: ONCE },
  // The first lieutenant's (T62): a vessel struck, not yet ours, and no boat of ours to send to her; shall we hail
  // her to send her own boat? Asked once for each vessel; offered too when the captain's order needs a boat.
  "her-boat-offered": { role: "first-lieutenant", nature: "opportunity", about: "boats", closedBy: "cause" },
  // The first lieutenant's (T83 d): the day's object. A struck vessel left ten minutes with no boat sent, and each hour
  // more; the convoy out of sight an hour, and each hour more (career-parson-1: five hours, and six).
  "prize-waiting": { role: "first-lieutenant", nature: "objective", about: "convoy", closedBy: "cause", waits: "harm" },
  // The first lieutenant's (T185): the master having said the chase can't be caught, shall we go back for the escort struck?
  "give-up-chase": { role: "first-lieutenant", nature: "objective", about: "convoy", closedBy: "cause", reask: ONCE },
  "convoy-lost": { role: "first-lieutenant", nature: "objective", about: "convoy", closedBy: "cause" },
  // Nothing seen of them for an hour and a half: shall we give up the search and go home (going-home.ts; the user, 2027-01-01: "he should offer once")? Told no, never again
  // that day, unless one of them has been in sight since for five minutes (an objective's `forget`) and lost again.
  "give-up-search": { role: "first-lieutenant", nature: "objective", about: "convoy", closedBy: "cause" },
  // The first lieutenant's (T109): the anchorage's gale blown out, an hour quiet, shall he leave the rest of the day to
  // the officers? Told no, asked again each hour by its level.
  "leave-the-day": { role: "first-lieutenant", nature: "objective", about: "convoy", closedBy: "cause" },
  // The first lieutenant's (T132): both escorts struck and no struck vessel waiting for a boat, shall we make for the
  // rendezvous and let the rest go? A question that can wait; told no, asked again in half an hour, then each hour.
  "make-for-port": { role: "first-lieutenant", nature: "objective", about: "convoy", closedBy: "cause", reask: { after: 1800, factor: 2, cap: 3600 } },
  // The master's (T62): a struck vessel hailed for her boat lies beyond hail; shall he close her?
  "close-to-hail": { role: "master", nature: "objective", about: "boats", closedBy: "cause" },
  // The first lieutenant's (T178 part 2; surf-counsel.ts): closing the beach on a night too rough for the boat, shall we risk
  // her or come back tomorrow? The clock stops for it. And the master's, on a fair night the captain would give up.
  // The officer of the watch's and the first lieutenant's (T184; wrong-ship.ts): the ship the captain named is another sail than
  // the one his orders went to; an enemy firing on us with no gun of ours ordered to answer her. Each once for that ship.
  "wrong-ship": { role: "officer-of-the-watch", nature: "objective", about: "convoy", closedBy: "cause", reask: ONCE, stops: true, presses: true },
  "guns-idle": { role: "first-lieutenant", nature: "objective", about: "quarters", closedBy: "cause", reask: ONCE, stops: true, presses: true },
  "surf-counsel": { role: "first-lieutenant", nature: "objective", about: "boats", closedBy: "cause", reask: ONCE, stops: true, presses: true },
  // The first lieutenant's (T225; night-signal.ts): the night to be left, and the friends on the beach with no word of it.
  "no-word-ashore": { role: "first-lieutenant", nature: "objective", about: "boats", closedBy: "cause", stops: true, presses: true },
  // M. de Kergoat's, put to the captain by himself (the user, 2026-12-31; kergoat-leave.ts): may he bring his men aboard, the hurt first?
  "leave-aboard": { role: "first-lieutenant", nature: "objective", about: "boats", closedBy: "cause", reask: ONCE, stops: true, waits: "harm" },
  "early-for-men": { role: "first-lieutenant", nature: "objective", about: "boats", closedBy: "cause", reask: ONCE, stops: true },
  "four-next": { role: "first-lieutenant", nature: "objective", about: "boats", closedBy: "cause", reask: ONCE, forget: Infinity, stops: true },
  "no-light": { role: "first-lieutenant", nature: "objective", about: "boats", closedBy: "cause", reask: ONCE, stops: true },
  // The first lieutenant's (T218; surf-counsel.ts): dark, on a coast where she is not to be seen, and her lights showing.
  "light-unanswered": { role: "first-lieutenant", nature: "objective", about: "boats", closedBy: "cause", reask: ONCE, stops: true, presses: true },
  "lights-showing": { role: "first-lieutenant", nature: "objective", about: "boats", closedBy: "cause", reask: ONCE, stops: true, waits: "opportunity" },
  // The master's, at the start of a night off the cove (stand-in-offer.ts): shall he make for it? Once; an order for the helm answers it.
  // Nothing to do but wait (call-offer.ts): once for each wait, whatever he is told.
  "call-offered": { role: "first-lieutenant", nature: "objective", about: "boats", closedBy: "cause", reask: ONCE, forget: Infinity, stops: true },
  // Time in hand before their light, and the jolly boat still aboard (boats-ready.ts): once in the night.
  "boats-ready": { role: "first-lieutenant", nature: "objective", about: "boats", closedBy: "cause", reask: ONCE, forget: Infinity },
  // The cutter cast off with the four, and the launch idle (launch-offer.ts): once in the night.
  "launch-offered": { role: "first-lieutenant", nature: "objective", about: "boats", closedBy: "cause", reask: ONCE, forget: Infinity, stops: true },
  // A boat made ready by order, alongside and manned, or ordered in with nothing said of them (seats.ts): are the four to go in her? Once for each time she is made ready.
  "seats-offered": { role: "first-lieutenant", nature: "objective", about: "boats", closedBy: "cause", reask: ONCE, forget: Infinity, stops: true },
  // A boat back with no orders, and men on the beach yet (seats.ts): once for each boat.
  "boat-idle": { role: "first-lieutenant", nature: "objective", about: "boats", closedBy: "cause", reask: ONCE, forget: Infinity, stops: true },
  "stand-in-offered": { role: "master", nature: "objective", about: "pilotage", closedBy: "cause", reask: ONCE, stops: true },
  // The first lieutenant's (2026-12-26; surf-counsel.ts): nine o'clock, and the friends gone home with no light from us.
  "friends-gone": { role: "first-lieutenant", nature: "objective", about: "boats", closedBy: "cause", reask: ONCE, stops: true, presses: true },
  "leave-the-night": { role: "master", nature: "objective", about: "boats", closedBy: "cause", stops: true },
  "hook-on-with-way": { role: "first-lieutenant", nature: "harm", about: "boats", closedBy: "cause" },
  // The master's (balance-and-spares.md, S4): a sail split with a spare in the sail room, and the sails the
  // captain's or the ship at quarters, where the topmen would come off the sails: he asks to bend it.
  "spare-wanted": { role: "master", nature: "harm", about: "canvas", closedBy: "cause", reask: ONCE }, // another sail is another matter (T81, 11)
  // The master, a gale come on or gone by: storm canvas bent in its places, or the ordinary again (balance-and-spares.md, C8).
  "storm-canvas": { role: "master", nature: "strain", about: "canvas", closedBy: "cause" },
  // The first lieutenant clearing for action with an enemy in sight: the spare topsails got up (balance-and-spares.md, C5). Once a commission at quarters.
  // The first lieutenant, the rig badly cut and the enemy not pressing: haul off and refit (balance-and-spares.md, C6).
  "refit-wanted": { role: "first-lieutenant", nature: "harm", about: "quarters", closedBy: "cause" },
  // The master's while he refits (T26): hove to, an enemy come within her reach, and he offers to stand away
  // again; standing away and not getting clear of her, he says so.
  "refit-in-reach": { role: "master", nature: "danger", about: "quarters", closedBy: "cause" },
  "refit-followed": { role: "master", nature: "harm", about: "quarters", closedBy: "cause" },
  "spares-below": { role: "first-lieutenant", nature: "objective", about: "quarters", closedBy: "cause", reask: ONCE, waits: "harm", routine: true },
  // The first lieutenant, the retreat beaten with spare topsails still in the tops: strike them below (T33). Once each retreat.
  "spares-aloft": { role: "first-lieutenant", nature: "objective", about: "quarters", closedBy: "cause", reask: ONCE, waits: "harm", routine: true },
  // The first lieutenant's (T106): the enemy's shot or aim changed, as it arrives (grape, chain, bar; at our rigging or
  // decks; or back to round shot at our hull). Told once for each change (enemy-fire.ts).
  "enemy-shot": { role: "first-lieutenant", nature: "harm", about: "quarters", closedBy: "cause", reask: ONCE },
  // The master's pilotage (the-coast.md, section 5; CS7): shoal water on the bow, by what he believes of the depth;
  // the lead finding less than the chart; the falling tide leaving her short where she lies (pilotage.ts).
  // Told no, he asks again about that shoal only once she is within a cable of it (T91; level 1 there).
  "shoal-water": { role: "master", nature: "danger", about: "pilotage", closedBy: "cause", reask: ONCE },
  "less-than-chart": { role: "master", nature: "danger", about: "pilotage", closedBy: "cause", reask: ONCE, forget: Infinity, news: 300 },
  "no-bottom-where-chart": { role: "master", nature: "danger", about: "pilotage", closedBy: "cause", reask: ONCE, forget: Infinity },
  "shoaling-fast": { role: "master", nature: "danger", about: "pilotage", closedBy: "cause", reask: ONCE },
  // Less than a fathom under her by the last cast: the cast beside what she draws, in feet; again with under two feet (the user's UAT, 2026-12-26).
  "little-under": { role: "master", nature: "danger", about: "pilotage", closedBy: "cause", reask: ONCE },
  "losing-water": { role: "master", nature: "danger", about: "pilotage", closedBy: "cause", reask: ONCE }, // again only when sooner (T89)
  // Hove to or with little way, her drift setting her onto the land: once for each shoal, again within ten minutes of it.
  "setting-down": { role: "master", nature: "danger", about: "pilotage", closedBy: "cause", reask: ONCE },
  // Standing in unsure of her place and too fast for the lead (T206, the user, 2026-12-22): shall he shorten sail and sound
  // his way in? Told no, asked again only when he is less sure still (a level worse).
  "sound-in": { role: "master", nature: "danger", about: "pilotage", closedBy: "cause", reask: ONCE, forget: Infinity, waits: "danger" },
  // Losing ground on a lee shore (T100): with room to veer, he offers to bring her to an anchor; too close in for it
  // (a level worse, so said after a no), he says letting go won't hold her and clawing off is the only course.
  "lee-shore": { role: "master", nature: "danger", about: "pilotage", closedBy: "cause", reask: ONCE },
  // The pilot's, with one aboard (T219; pilot-counsel.ts), each said once: that he has pencilled the chart, the ground he
  // knows that she draws near, the stream taking her off her course, and the tide about to turn against what she is doing.
  "pilot-chart": { role: "pilot", nature: "opportunity", about: "pilotage", closedBy: "cause", reask: ONCE, forget: Infinity },
  "pilots-ground": { role: "pilot", nature: "strain", about: "pilotage", closedBy: "cause", reask: ONCE, forget: Infinity },
  "set-off-course": { role: "pilot", nature: "strain", about: "pilotage", closedBy: "cause", reask: ONCE, forget: Infinity },
  "tide-against": { role: "pilot", nature: "strain", about: "pilotage", closedBy: "cause", reask: ONCE, forget: Infinity },
  // In his own channel (channel.ts): the marks open, each time they have been closed and open again; the bar before its water, and as it goes.
  "off-the-line": { role: "pilot", nature: "strain", about: "pilotage", closedBy: "cause", reask: ONCE, forget: 45, helm: true },
  // Somewhere near the entry by his eye: how it is found, and never that she is there (the user, 2026-12-29). Once.
  "near-entry": { role: "pilot", nature: "strain", about: "pilotage", closedBy: "cause", reask: ONCE, forget: Infinity, stops: true, presses: true },
  // She crosses on to the line and will run past it: the course to keep on it, told in time to turn her (the user's game, 2026-12-28).
  "coming-in-one": { role: "pilot", nature: "strain", about: "pilotage", closedBy: "cause", reask: ONCE, forget: 45, helm: true },
  "pool-near": { role: "pilot", nature: "strain", about: "pilotage", closedBy: "cause", reask: ONCE, forget: Infinity, helm: true, stops: true },
  // Coming on to the bar: that it is the bar, and how far on the pool is; and the anchor ordered down short of it (the user's game, 2026-12-27).
  "on-the-bar": { role: "pilot", nature: "strain", about: "pilotage", closedBy: "cause", reask: ONCE, forget: Infinity, presses: true },
  "short-of-pool": { role: "pilot", nature: "strain", about: "pilotage", closedBy: "cause", reask: ONCE, forget: Infinity },
  // Outside the bar (channel-lie-outside.ts): the master, the anchor ordered down where the ebb would leave her; the first lieutenant, whether the captain means to do it from there.
  "dries-here": { role: "master", nature: "danger", about: "pilotage", closedBy: "cause", reask: ONCE },
  // About to let go where his reckoning has the berth, and the lead gives other water (doubtful-berth.ts). Once.
  "doubtful-berth": { role: "master", nature: "danger", about: "pilotage", closedBy: "cause", reask: ONCE, stops: true },
  "lie-outside": { role: "first-lieutenant", nature: "objective", about: "pilotage", closedBy: "cause", reask: ONCE, stops: true },
  // The master's (T267; channel-set.ts): lying off the entry, she is set to leeward of it. Once, and once more when she can no longer fetch it; and that it is too late.
  "set-to-leeward": { role: "master", nature: "objective", about: "pilotage", closedBy: "cause", reask: ONCE, stops: true, presses: true },
  "bar-water": { role: "pilot", nature: "danger", about: "pilotage", closedBy: "cause", reask: ONCE, forget: Infinity, helm: true },
  // The master's, at anchor in the pilot's pool: her head to be turned to the way out.
  // And his of the way out by night (channel-lead.ts): the jolly boat suggested, once; and the two lights called each time they open.
  // PC8 (channel-sand.ts): the pilot on what the tide will do for her on the sand; the first lieutenant, tonight's tide lost.
  "on-the-sand": { role: "pilot", nature: "strain", about: "pilotage", closedBy: "cause", reask: ONCE, forget: Infinity, presses: true },
  "tide-lost": { role: "first-lieutenant", nature: "objective", about: "pilotage", closedBy: "cause", reask: { after: 1800, factor: 1, cap: 1800 }, presses: true },
  // And before that, with the pilot gone to the bar: that it is time to weigh.
  /** Out over the pilot's bar and running on, with a boat of ours still to come out after her (channel-sand.ts). */
  "boats-to-come": { role: "first-lieutenant", nature: "objective", about: "pilotage", closedBy: "cause", reask: ONCE, stops: true, presses: true },
  "time-to-weigh": { role: "first-lieutenant", nature: "objective", about: "pilotage", closedBy: "cause", reask: { after: 600, factor: 1, cap: 600 }, stops: true, presses: true },
  "jolly-offered": { role: "master", nature: "strain", about: "pilotage", closedBy: "cause", reask: ONCE },
  "lights-open": { role: "master", nature: "strain", about: "pilotage", closedBy: "cause", reask: ONCE, forget: 45, helm: true },
  // Sail ordered in the channel with no way on her and the lee sand close: he would pull her to the line under the sweeps first (to-the-line.ts).
  // A move ordered with no sail on her and the sweeps in, near the ground (sweeps-moves.ts, T273).
  "row-her": { role: "master", nature: "danger", about: "handling", closedBy: "cause" },
  "line-first": { role: "master", nature: "danger", about: "pilotage", closedBy: "cause", reask: ONCE },
  // Her head turned out, her stern lies up toward the bank (shift-berth.ts): once for each time she anchors, and the clock stops, for the tide has turned.
  "stern-bank": { role: "master", nature: "danger", about: "pilotage", closedBy: "cause", reask: ONCE, forget: Infinity, stops: true, presses: true },
  // The master's, heading down into the channel with too much way on her (the user, 2026-12-26): once. The clock stops: the bar is five minutes off.
  "channel-pace": { role: "master", nature: "strain", about: "pilotage", closedBy: "cause", reask: ONCE, forget: Infinity, stops: true, presses: true },
  // Clear of what he turned her from with the captain's yes: back to what the captain had ordered? (course-again.ts)
  "course-again": { role: "master", nature: "objective", about: "pilotage", closedBy: "cause", reask: ONCE, stops: true },
  // She is at the captain's own mark to go about (waypoints.ts): asked there, and not again of the same coming to it.
  "go-about": { role: "master", nature: "objective", about: "pilotage", closedBy: "cause", reask: ONCE, stops: true },
} as const satisfies Record<string, FindingSpec>;

export type FindingKind = keyof typeof FINDINGS;

/**
 * The master's matters that a pilot aboard speaks of in his place (T219): the ground she stands or drives into, and the tide
 * leaving her. The lead, the reckoning and the anchor stay the master's.
 */
export const PILOTS_MATTERS: ReadonlySet<FindingKind> = new Set<FindingKind>(["shoal-water", "setting-down", "losing-water"]);

/** A kind's entry. */
export function specOf(kind: FindingKind): FindingSpec {
  return FINDINGS[kind];
}

/** The kinds about one thing, in the table's order. */
export function kindsAbout(about: About): FindingKind[] {
  return (Object.keys(FINDINGS) as FindingKind[]).filter((k) => specOf(k).about === about);
}

/** A kind, with who speaks of it and its nature from the table: how every finding and every question begins. */
export function ofKind(kind: FindingKind): { kind: FindingKind; role: OfficerRole; nature: Nature } {
  const { role, nature } = specOf(kind);
  return { kind, role, nature };
}

/** Something of this kind as a check sees it: the kind, and whatever the check adds (its facts, the order proposed, its timing). */
export function noticed(kind: FindingKind, rest: Omit<Seen, "kind" | "role" | "nature">): Seen {
  return { ...ofKind(kind), ...rest };
}

/** The findings about the course and the objectives (lieutenant.ts): the ones the calibration corpus covers. */
export const COURSE_KINDS: FindingKind[] = kindsAbout("course");
/** The first lieutenant's findings on the working-up board, between exercises. */
export const BOARD_KINDS: FindingKind[] = kindsAbout("board");
/** The findings about quarters. */
export const QUARTERS_KINDS: FindingKind[] = kindsAbout("quarters");
/** The signal midshipman's matters. */
export const SIGNAL_KINDS: FindingKind[] = kindsAbout("signals");

/**
 * Who speaks of each finding about the course, the board and quarters. The words (present/text.ts)
 * also ask this map whether a kind is one of those: it holds them and no others.
 */
export const ROLE_OF: Record<string, OfficerRole> = Object.fromEntries([...COURSE_KINDS, ...BOARD_KINDS, ...QUARTERS_KINDS].map((k) => [k, specOf(k).role]));
