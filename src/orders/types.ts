/** The captain's orders as the simulation executes them. */
import type { Hand } from "../core/marks.ts";
import type { SailWork } from "../ship/groups.ts";
import type { TrimGroupId } from "../ship/types.ts";
import type { GunSide, ShotKind } from "../ship/guns.ts";
import type { ColoursOrder } from "./colours.ts";
import type { DeckIntent } from "./directive.ts";
import type { StationAt, StationMode } from "../crew/station.ts";

/** What the sweeps can be ordered to (sweeps.ts). */
export type SweepsWork = "out" | "half" | "in" | "relieve" | "ready" | "stop";

export type OrderSpec =
  /**
   * Steer a compass course (degrees true). With a distance, hold it until the log shows that
   * distance run, then report and wait for orders, holding the course.
   */
  | { kind: "steer"; heading: number; distanceNm?: number;
    /** The master's own course clear of the land, ordered as "stand out to sea" (T187, 3). */
    seaward?: true;
      /** Hold it this long (s), then the order queued after it: the turn from a rake, for the minute (T83). */
      forS?: number;
      /** The turn from this vessel's rake: she is kept abeam, and it is held past `forS` while on the course it goes back to she would rake us (dodge.ts). */
      rake?: string;
      /**
       * Under the sweeps alone (sweeps.ts, T271). "run": they make the distance and stop her there, backing water. "turn":
       * they bring her head round to it where she lies, and hold it there on their oars.
       */
      sweeps?: "run" | "turn";
      /** The sweeps lie ready and she has no sail set: they are got out for it first (T273). */
      getOut?: true;
      /** The captain has heard the master say she will not lie it (under-way.md, U4), and means it: not questioned again. */
      regardless?: boolean }
  /** Close-hauled on the present tack, or the one named. */
  /** `nearest`: the course she lies at that, when the captain ordered one that rounds to it (T91): said as it is taken. */
  | { kind: "full-and-by"; tack?: "starboard" | "larboard"; nearest?: number; /** The course he ordered, when she would not lie so near as that. */ wanted?: number;
      /** For so far by the log (nm), or so long (s), and then he reports, holding it (T266). */
      distanceNm?: number; forS?: number }
  /**
   * Whatever she is doing, for so far (nm) or so long (s), and then he reports (T266): "proceed 1 mile". It is measured beside the helm order in
   * force (`Vessel.keepOn`), which it neither changes nor ends.
   */
  | { kind: "keep-on"; distanceNm?: number; forS?: number }
  /**
   * Go about. `regardless`: the captain has heard the master's doubt that she will stay, and means
   * it (out-of-irons.md); he does not question it again.
   */
  | { kind: "tack"; regardless?: boolean }
  | { kind: "wear" }
  /** `atOnce`: the yards are backed with everything set, not waiting for sail to come in (laying-aback.md). */
  | { kind: "heave-to"; atOnce?: boolean }
  /** The sail clewed up and the helm put down with the way she has, till the turn into the wind has taken it off her (round-up.ts, T273). */
  | { kind: "round-up" }
  /** Haul off out of the enemy's reach, heave to and put the rig right (balance-and-spares.md, C6): the master's until refitted. */
  | { kind: "refit" }
  /**
   * Set a sail plan (runs alongside the helm order). The captain's is the master's to keep, the plan his ceiling (T160);
   * `own`: the master's own, in his work on the ship (bringing her to an anchor, shortening for a tow), no plan of the
   * captain's, and it ends any he named.
   */
  | { kind: "make-sail"; preset: string; own?: true }
  /**
   * A standing sail order: "make all sail she can carry". The master keeps set the plan he judges
   * best (orders/judgement.ts), shifting sail himself as the course and wind change, and reports
   * what he does. It runs alongside the helm order and never completes.
   */
  | { kind: "carry-sail" }
  /**
   * Work on the sails named, the rest left as they are or as the change in hand leaves them
   * (runs alongside the helm order; done when the sails are). `sails` are ids; `name` is how the
   * officer says them ("the courses").
   */
  | { kind: "handle-sail"; work: SailWork | "shake-out"; sails: string[]; name: string; /** An officer's offer taken: a station kept goes on (orders.ts). */ byOfficer?: true }
  /**
   * Fill sails shivered, spilled or aback: their yards trimmed to draw again, at once (the master's
   * proposal for canvas shaking itself to pieces). `name` is how the officer says them.
   */
  | { kind: "fill"; groups: TrimGroupId[]; name: string }
  /** Work up to a point this far away on this bearing from where she is now. */
  /** `at`: the point itself, taken up again after a run on one tack (T266). */
  | { kind: "beat-to"; bearing: number; distanceNm: number; at?: { x: number; y: number } }
  /** Sea trials: the master sails what is left of the course. */
  | { kind: "sail-course" }
  /** Round a buoy (by id), leaving it to the side given, or the side the course asks. */
  | { kind: "round"; mark: string; name: string; side?: Hand }
  /** Make for an object (by id): beating up to it if it lies to windward. */
  /** `off`: a point that far (nm) on that true bearing from the target, its name "a mile north of the cove". */
  | { kind: "make-for"; target: string; name: string; off?: { bearing: number; nm: number } }
  /** Go after a vessel under way (by id): steer for her ("pursue") or for where the two would meet ("intercept"), until up with her (make-for-and-intercept.md). */
  /** "rake": crossing her wake close under her stern, the guns firing as they bear (the-masters-close-orders.md). */
  | { kind: "chase"; target: string; name: string; how: "pursue" | "intercept" | "rake" }
  /** Work up to an object and heave to close to windward of it. */
  | { kind: "bring-to"; target: string; name: string }
  /** Lay her aboard a vessel under way (by id): chase her and come alongside at her speed, on the side given or her lee side. */
  /** `at`: the part of an enemy he is to lay our waist against (laying-on.ts). */
  | { kind: "lay-aboard"; target: string; name: string; side?: Hand; at?: "quarter" | "waist" | "bow" }
  /** Shiver sails (by trim group: fore, main, mizzen, spanker), at once: their yards braced to spill the wind (the master's proposal to take the way off her). */
  | { kind: "shiver"; groups: ("fore" | "main" | "mizzen" | "spanker")[]; name: string }
  /**
   * Keep station on a vessel (by id; docs/design/keeping-station.md): "match" her speed, a sail order
   * alongside the captain's helm; or, conned by the master, keep a "station" on her, "close" on her
   * or "separate" from her at `rateKn` (none: as best he can) to `until` metres. Standing: it holds
   * until another order ends it.
   */
  | { kind: "keep-station"; target: string; name: string; mode: StationMode; at?: StationAt; rateKn?: number; until?: number;
      /** A coded captain's: with less way than this (kn), far from her, the keeper stands on for way before going about (crew/station.ts). */
      tackWayKn?: number;
      /** Taking the weather gauge: the station kept directly to windward of her, its bearing worked again from the wind (the-masters-close-orders.md). */
      weather?: true;
      /** Engaging her (ticket T6): closed to gun range on her quarter, he then keeps her on our beam for the guns. */
      engage?: true;
      /** "Follow her motions": the officer of the watch cons her in the vessel's wake, a little late with the helm. */
      follow?: true;
      /** Matching her speed (mode "match") with so much over, or under (less than 0), in knots: he holds no distance, and the frigate gains or drops back at that rate. */
      gainKn?: number }
  /**
   * Hold a speed of our own through the water (kn): the master works the sails for it, as he does to
   * match a vessel's speed. A sail order, standing until another sail order ends it.
   */
  | { kind: "keep-speed"; kn: number }
  /**
   * Steer a vessel's course (by id; docs/design/alongside-by-hand.md, A5): the master keeps the helm on the
   * course he makes her to be steering, and follows her when she alters. A helm order, standing until
   * another helm order; it holds no station, and runs alongside "match her speed".
   */
  | { kind: "match-course"; target: string; name: string }
  /** Beat to quarters, or beat the retreat (orders/quarters.ts): done at once, alongside the orders in force. */
  | { kind: "quarters"; beat: "to" | "retreat"; then?: { how: "as-they-bear" | "broadside" | "by-broadside" | "held"; side?: GunSide } }
  /**
   * Work a side's guns (orders/guns.ts), done at once alongside the orders in force: for now, run them
   * out and then fire as they bear or a broadside, the first lieutenant's offer accepted
   * (every-order-understood.md, O1).
   */
  | { kind: "guns"; work: "run-out"; side: GunSide; then?: "as-they-bear" | "broadside" | "by-broadside" | "held" }
  /**
   * Cease firing (orders/firing.ts, ceaseFiring), done at once alongside the orders in force: the first
   * lieutenant's offer accepted when the shot allowed at the mark have been fired. The captain's own
   * "cease firing" is an order on deck (cli/deck.ts).
   */
  | { kind: "cease-fire" }
  /**
   * Men to the pumps, or the pumps secured (orders/water.ts), done at once alongside the orders in force:
   * the first lieutenant's offer when the carpenter asks for men (real-damage.md, step 4b).
   */
  | { kind: "pumps"; men?: number; from?: "guns" | "trimmers"; stop?: true }
  /** The sweeps out, half, in, or fresh men to them (sweeps.md): an officer's proposal, carried out at once. "ready": made ready to go out; "stop": water backed till the way is off her (T271). */
  /** `turn`: got out at an anchor to bring her head round to this and hold it there (deg true; the-pilots-channel.md, PC6). */
  /** `guns`: with it, that her broadside may bear on the field-piece: laid in again as soon as she is round, for their men are wanted at the guns (field-broadside.ts). */
  | { kind: "sweeps"; work: SweepsWork; turn?: number; guns?: true }
  /** A repair by a party of men (repairs.ts): the leak fothered, a mast section fished. */
  | { kind: "repair"; what?: "holes" | "leak" | "rigging" | "sails" | "mast"; section?: string; men?: number; from?: "guns" | "trimmers" | "idlers" }
  /** Take a vessel in tow (tow.ts): the first lieutenant's offer for one that cannot make sail, carried out as the order on deck. */
  | { kind: "tow"; what: "take"; vessel: string }
  /** An officer sent to a group at quarters (remedies.ts; T139, 3): the first lieutenant's offer, carried out as the order on deck. */
  | { kind: "rally"; deck: Extract<DeckIntent, { kind: "rally" }> }
  /** An order at the anchors (anchors.ts, anchor-watch.ts): an officer's offer, carried out as the order on deck. */
  | { kind: "anchor"; deck: Extract<DeckIntent, { kind: "anchor" }> }
  /** A cast of the deep-sea lead (deep-sea.ts): the master's offer, carried out as the order on deck. */
  | { kind: "deep-sea-lead" }
  /** The captain's leadsman out of the chains, she riding to her anchor (anchor-watch.ts): the master's offer, carried out as "stop the lead". */
  | { kind: "leadsman-out" }
  /** Sail shortened to this speed (kn) and a man in each chains, standing in unsure of her place (T206): the master's offer. */
  | { kind: "sound-in"; kn: number }
  /** The right ship gone for (T184, wrong-ship.ts): the orders given for `from` moved to her; with no `from`, the guns laid on her. */
  | { kind: "go-for"; target: string; name: string; from?: string; briefed?: string; lines?: string[] }
  /** The anchorage's day left to the officers (T109): the level over as the gale blown out. */
  | { kind: "leave-the-day" }
  /** The boat risked in the surf (T178 part 2, surf-counsel.ts): the order to land waiting on the answer, if one was given. */
  | { kind: "risk-boat"; order?: Extract<DeckIntent, { kind: "land" | "take-off" }> }
  /** The passengers ordered in with no light seen (T187, 2): the order waiting on whether to wait for it. */
  | { kind: "send-early"; order: Extract<DeckIntent, { kind: "land" | "take-off" }>; /** The other boats, sent by the same order. */ also?: Extract<DeckIntent, { kind: "take-off" }>[] }
  /** M. de Kergoat's men taken as he sends them, the hurt first (kergoat-leave.ts): it is he who asks. */
  | { kind: "take-his-men" }
  | { kind: "wait-for-light"; order: Extract<DeckIntent, { kind: "land" | "take-off" }> }
  /** Both boats in the water before the light (boats-ready.ts): the first lieutenant's offer. */
  | { kind: "boats-ready" }
  /** The passengers down into the boat before their light shows (seats.ts): the first lieutenant's offer. */
  | { kind: "embark"; boat: string; party: string; /** She was ordered in with nothing said of them, and goes with them or without (seats.ts). */ then?: Extract<DeckIntent, { kind: "land" | "take-off" }> }
  /** The four to go in with the cutter now that a boat of ours has met their friends (before-light.ts). */
  | { kind: "four-in"; boat: string }
  /** The captain called when the friends' light shows (call-offer.ts): the first lieutenant's offer, with nothing else in hand; carried out as "wait for the light". */
  | { kind: "call-for-light" }
  /** Every light in the ship out (T218, surf-counsel.ts): the first lieutenant's offer, carried out as "darken ship". */
  | { kind: "darken" }
  | { kind: "answer-light" }
  /** The jolly boat sent down the pilot's channel with a dark lantern (channel-lead.ts): the master's suggestion. */
  | { kind: "guide"; want: "lie" | "lead" }
  /** The ship made ready to lie on the sand, and got off on the morning tide (channel-sand.ts): the evening told to its end. */
  | { kind: "morning-tide" }
  /** Two lights shown to the friends ashore, for tomorrow night, before this one is left (T225, night-signal.ts). */
  | { kind: "tell-tomorrow" }
  /** The landing left for another night (surf-counsel.ts): the master's question on a fair one. */
  | { kind: "another-night" }
  /** The first command's day ended, both escorts struck (T132): the first lieutenant's offer to make for the rendezvous. */
  | { kind: "make-for-port"; /** The day of working up, and no convoy's. */ day?: true }
  /** Yawing to fire beyond the guns' best work, the captain's yes (T107 part 3): held until the range changes band. */
  | { kind: "yaw-beyond" }
  /** A gun fired with no shot (signal-gun.ts): the signal midshipman's offer with a recall unread (T147, 6). */
  | { kind: "signal-gun"; to: "leeward" | "windward" }
  /** Hail a struck vessel to send her own boat (her-boat.ts, T62): the first lieutenant's offer, carried out as the order on deck. */
  | { kind: "hail-boat"; vessel: string }
  /** Draw the charges in the guns and load with this shot (guns.ts, drawAndLoad): the first lieutenant's offer (T91). */
  | { kind: "draw"; shot: ShotKind; side?: GunSide }
  /** Her people mustered to repel boarders (T82, repel.ts): an officer's offer answered yes gives it too. */
  | { kind: "repel-boarders" }
  /**
   * Shift split sails for the spares in the sail room (orders/spares.ts), done at once alongside the orders in
   * force: these sails, or every split sail. The master's offer when a sail splits (balance-and-spares.md, S4).
   */
  /** Bend new sails for split ones (balance-and-spares.md, S4); with `up`, get the spare topsails up into the tops before action (C5). */
  | { kind: "bend"; sails?: string[]; name?: string; up?: true; down?: true; storm?: boolean }
  /**
   * Show these colours, done at once (orders/colours.ts), and then fire as ordered: the first lieutenant's
   * offer when the captain orders fire under false colours (the-first-command.md, "False colours").
   */
  | { kind: "colours"; show: ColoursOrder; then?: { how: "as-they-bear" | "broadside" | "by-broadside" | "held" | "warning"; side?: GunSide; target?: string } | { how: "chasers"; port?: "bow" | "stern"; target?: string } | { how: "possess"; target: string; boat: string } | { how: "lay-aboard"; target: string; name: string } | { how: "hail"; target: string; strike?: true } }
  /**
   * When the hands hook on to a boat being hoisted in (crew/boats.ts, BoatWork.hookOn): once the way is off
   * the ship, or at once. Done as said, alongside the orders in force: the first lieutenant's question
   * answered (recovering-the-boat.md).
   */
  | { kind: "hook-on"; boat: string; when: "way-off" | "now" }
  /**
   * Recall a boat away (orders/boat-officer.ts, recallBoat): by flag, or within hail by trumpet. Done at once,
   * alongside the orders in force: the first lieutenant's offer accepted (recalling-the-boat.md, R2 and R7).
   * Not an order the captain types: he says "recall the cutter", an order on deck.
   */
  | { kind: "recall-boat"; boat: string }
  /**
   * The answer to the master's question before a mast is laid aback in too much wind
   * (laying-aback.md, L2): "sail-in", the sails that endanger it come in first (`name`); "shiver",
   * the yards shiver in place of being backed; "now", they are backed at once. Done at once,
   * alongside the orders in force. Not an order the captain types.
   */
  | { kind: "back-sails"; groups: TrimGroupId[]; when: "sail-in" | "shiver" | "now"; name?: string }
  /**
   * Get her under way (docs/design/under-way.md): the master has the ship until she is under command,
   * on the tack named, or onto the course given, or close-hauled on the tack he chooses.
   */
  | { kind: "under-way"; tack?: Hand; heading?: number; about?: boolean; standOff?: boolean };

export type OrderStatus = "active" | "completed" | "belayed";

export interface Order {
  id: number;
  spec: OrderSpec;
  issuedAt: number;
  status: OrderStatus;
  /** Why an order was done as soon as given, with nothing to do: "under-command", "calm", "fast", "about-it" (get her under way). */
  why?: string;
  /** Make for: the point the route ends at, which may be short of the place for room to leeward (leeRoomPoint). */
  end?: { x: number; y: number };
  /** A chase: the master has said she is out of sight (make-for-and-intercept.md). */
  lostTold?: boolean;
  /** Hauling off to refit (refit.ts): opening the range, or lying to while the rig is put right. */
  refit?: "opening" | "lying-to";
  /** When he began standing away (s): kept to tell when she cannot get clear (T26). */
  refitFrom?: number;
  /** Rounding her up (round-up.ts): the side the wind is on (1 starboard), how far on he meant to put the helm down (m), when he did, no room for it known; and her way off. */
  up?: { side: 1 | -1; on: number; down?: number; foul?: true; done?: true };
  /** An intercept: the master has said the meeting point is dead to windward (the user, 2026-12-11). */
  windwardTold?: boolean;
  /** A chase: the range (m) when the master last said she draws ahead with no meeting point left. */
  aheadAt?: number;
  /** A chase: a vessel lying in the way that he is passing, and on which side of his track he passes her (`clear-way.ts`). */
  clearing?: { vessel: string; side: 1 | -1 };
  /** Intercepting, he has begun to turn onto her own course to meet her (chase.ts, `ontoHerCourse`). */
  onto?: boolean;
  /** Raking her: the side of her we began on (1 starboard, -1 larboard); whether the guns were set to fire as they bear, or why not. */
  rake?: { from: number; guns: "firing" | "colours" | "not ready"; across?: boolean; done?: boolean };
}

/**
 * Something that happened, for the log, the officers' reports and the time controller.
 * Significance: 0 log only; 1 worth a report; 2 a decision may be wanted; 3 the captain must know now.
 */
export interface GameEvent {
  t: number;
  type: string;
  significance: 0 | 1 | 2 | 3;
  data?: Record<string, unknown>;
}
