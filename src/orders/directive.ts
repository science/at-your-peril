/**
 * The Directive: an order as the game understands it, whatever words the captain used.
 * Every interpreter (the lexicon, Jev, the language model) produces one of these, and the
 * engine compiles it into the `OrderSpec`s the crew executes. See docs/design/command-system.md.
 *
 * Only things the captain perceives can be referred to: marks are named by their object id.
 */
import type { PrizeStep } from "./prizes.ts";
import type { SweepsWork } from "./types.ts";
import type { ColoursOrder } from "./colours.ts";
import type { Hand } from "../core/marks.ts";
import type { SailChange } from "../ship/plans.ts";
import type { SailWork } from "../ship/groups.ts";
import type { StationMode } from "../crew/station.ts";
import type { GunSide, ShotKind } from "../ship/guns.ts";
import type { Aim } from "../crew/laying.ts";
import type { ShiverGroup } from "./deck.ts";
import type { AnchorId } from "../ship/ground-tackle.ts";
import type { GunHandsFrom } from "./guns.ts";
import type { WaitThing } from "./waits.ts";

/** A station on a vessel as the captain names it: her quarter, her lee beam, two cables astern. */
export type StationPart = "astern" | "ahead" | "bow" | "beam" | "quarter";
export interface StationPosition { part: StationPart; side?: Hand | "lee" | "weather"; range?: number }

/** Who the order is addressed to. Defaulted by the order when the captain names no one. */
export type Role = "master" | "first-lieutenant" | "officer-of-the-watch" | "helmsman";

/**
 * A course to steer.
 * - absolute: degrees true.
 * - relative: degrees off the present heading, + = to starboard ("two points to starboard").
 * - wind: degrees off the present heading relative to the wind, + = towards it ("luff a point"),
 *   - = away from it ("keep her away two points"). Resolved against the wind when compiled.
 */
export type Course =
  | { kind: "absolute"; deg: number }
  | { kind: "relative"; deg: number }
  | { kind: "wind"; deg: number }
  /** So many degrees nearer the east or the west, as the captain calls it from the glass: "a little more to the west". */
  | { kind: "toward"; side: "east" | "west"; deg: number };

/** The questions answered at once ("ask"): who has the ship, the master's intentions and advice, the last signal, what the guns hold, the men lost. */
export const ASK_ABOUT = ["con", "intentions", "advice", "signal", "guns", "losses", "well", "damage", "sight", "prizes", "position", "work", "boats", "boat", "which", "sail", "depth", "anchor", "tide", "bearing", "aground", "float", "moon", "bottom", "draught", "speed", "gun-range", "guns-bear", "guns-ready", "people", "quarters", "struck", "first", "surf", "task", "light", "party", "hidden", "arrival", "how-close", "hour", "weather", "snubbing", "pilot", "beat", "sweeps", "heading"] as const;
export type AskAbout = (typeof ASK_ABOUT)[number];
/** The work asked about (T61): a mast (a section, or any), the leak, the rigging, the sails, the pumps. */
export interface AskJob { what: "mast" | "leak" | "rigging" | "sails" | "pumps"; section?: string }

export type Intent =
  /** With a distance, hold the course until the log shows it run, then ask for orders. */
  | { kind: "steer"; course: Course; distanceNm?: number }
  | { kind: "full-and-by"; tack?: Hand; distanceNm?: number; minutes?: number }
  /** "Proceed 1 mile", "carry on for ten minutes" (T266): as she is, for one or the other. `hold`: he named the course or the tack she is on. */
  | { kind: "keep-on"; distanceNm?: number; minutes?: number; hold?: "course" | "tack" }
  | { kind: "tack" }
  | { kind: "wear" }
  | { kind: "heave-to" }
  /** "Haul off and refit" (balance-and-spares.md, C6): out of her reach, hove to, the rig put right. */
  | { kind: "refit" }
  /** "Round her up into the wind" (round-up.ts, T273). */
  | { kind: "round-up" }
  /** "Stand out to sea" (T187, 3): the master's own course clear of the land, for an offing. */
  | { kind: "stand-out" }
  /** "Take us in closer" (T218): nearer the place the orders name, by half what is left, as near as the master will lie. */
  | { kind: "stand-in" }
  /** "Wait for the light" (T218): she lies to, and time runs on to it; `at` with "hour", as said. */
  | { kind: "wait-for"; what: "light" | "dark" | "daylight" | "boat" | "hour" | WaitThing; at?: string; /** Said to wait where she is, and not on the way to the place where the light will show. */ here?: true }
  | { kind: "make-sail"; preset: string }
  /** "Make all sail she can carry": a standing order; the master keeps the sail he judges best set. */
  | { kind: "carry-sail" }
  /**
   * A step from the sail she carries: "shorten sail" (less), "make more sail" (more), "take
   * another reef" (reef), "shake out a reef" (unreef). Resolved to a plan when compiled, against
   * the plan she is making or has set, as a relative course is against her heading.
   */
  | { kind: "shift-sail"; by: SailChange }
  /**
   * Work on named sails, not a whole plan: "clew up the topgallants", "furl the courses", "set the
   * courses", "let fly the topgallant sheets", "reef the fore topsail". `sails` is the canonical
   * name of a kind or a single sail (ship/groups.ts), resolved against her sails when compiled.
   */
  | { kind: "handle-sail"; work: SailWork; sails: string }
  | { kind: "beat-to"; bearing: number; distanceNm: number }
  | { kind: "sail-course" }
  | { kind: "round"; mark: string; side?: Hand }
  /** `off`: a point that far (nm) on that true bearing from the target ("a mile north of the cove", J6's UAT). */
  | { kind: "make-for"; target: string; off?: { bearing: number; nm: number } }
  /** Steer to meet a vessel under way where she will be (make-for-and-intercept.md). */
  | { kind: "intercept"; target: string }
  /** Take the weather gauge of a vessel: station directly to windward of her, `range` m off (the-masters-close-orders.md). */
  | { kind: "gauge"; target: string; range?: number }
  /** Cross her stern and rake her: the master crosses her wake close under her stern, the guns firing as they bear (the-masters-close-orders.md). */
  | { kind: "rake"; target: string }
  | { kind: "bring-to"; target: string }
  /** Lay her aboard a vessel under way: "lay her aboard", "lay alongside the hoy, larboard side to". */
  /** `side` is the side of HER the ship is laid on; `of`, that side named by the wind ("on her weather side"), settled when compiled. */
  /** `at`: the part of an enemy to be boarded (laying-on.ts). */
  | { kind: "lay-aboard"; target: string; side?: Hand; of?: "lee" | "weather"; at?: "quarter" | "waist" | "bow" }
  /**
   * Keep station on a vessel: "match speed with the hoy", "keep station two cables astern of her",
   * "close on the hoy at a knot until a cable off", "separate from her until three cables off".
   * Distances in metres; `rateKn` none: as best he can. `position` is the station as named ("on her
   * lee beam"), resolved against the wind and where we lie when compiled.
   */
  | { kind: "keep-station"; target: string; mode: StationMode; position?: StationPosition; rateKn?: number; until?: number;
      /** "Follow her motions": a station astern in her wake, the helm the officer of the watch's. */
      follow?: true;
      /** Matching her speed with so much over (or under, less than 0), in knots: "give us a knot on the hoy". No distance is held. */
      gainKn?: number }
  /** A speed of our own through the water, held by the master with the sails: "make four knots". */
  | { kind: "keep-speed"; kn: number }
  /**
   * Steer a vessel's course: "match course with the hoy", "steer her course". With `speed`, match her
   * speed as well ("match course and speed with the hoy"): the two orders together.
   */
  | { kind: "match-course"; target: string; speed?: true }
  | { kind: "belay" }
  /**
   * A question to the master about who has the ship (docs/design/the-con.md, C2 and C4): "who has the
   * helm?" (`con`) or "what are your intentions?" (`intentions`); or what he would advise (`advice`,
   * under-way.md, U6); or, of the signal midshipman, what the last signal was (`signal`); or, of the first
   * lieutenant, what the guns hold and the powder left (`guns`, one side if named). Answered at once; it
   * changes nothing.
   */
  /** `of`, with "bearing": the place asked after ("where is the cove?", T89): a place's name, "land", "light". */
  | { kind: "ask"; about: AskAbout; side?: GunSide | "lee" | "weather"; job?: AskJob; of?: string; /** The guns asked after by their crews: "how are the guns manned?" (T147). */ crews?: true; /** Of a boat: who is in her, and then where she is. */ who?: true }
  /**
   * Get her under way (docs/design/under-way.md, U1): the master has the ship until she is under
   * command, on the tack named if one is. "Get her under way and steer west" is this and a course.
   */
  | { kind: "under-way"; tack?: Hand }
  | DeckIntent;

/**
 * The orders on deck (docs/design/every-order-understood.md, section 1): carried out at once,
 * alongside the order in force. They never replace the helm or sail order, and never end a
 * sequence. Each is answered by the officer who carries it out (src/cli/deck.ts).
 */
/**
 * With an enemy fast alongside (boarding-while-fighting.md, B1): the boarders called, sent, held and recalled, `who` being the second party or the marines where he names them, and `at`
 * the part of her deck; grape and muskets at a part of it; the lashings kept or cut; and how they do.
 */
export interface DeckFightIntent {
  kind: "deck-fight";
  what: "stand-by" | "lie-down" | "stand-up" | "away" | "hold" | "recall" | "grape" | "cease" | "muskets" | "how" | "keep-fast" | "cut-clear" | "lead" | "post" | "strike" | "rally" | "tops" | /** Soldiers alone (B8): sent below, or asked to do a seaman's work. */ "below" | "work";
  who?: "first" | "second" | "marines" | "soldiers";
  at?: "forecastle" | "waist" | "quarterdeck";
  /** Muskets: they are to wait for her officers. */
  officers?: true;
  /** The tops: down from them. */
  down?: true;
}

export type DeckIntent =
  /** `quietly`: without the drum and fife, the word passed (the-convoy-and-the-summons.md, 3b). */
  | { kind: "quarters"; beat: "to" | "retreat"; quietly?: true }
  /** Cast loose, run out, or house and secure the guns; one side if named. */
  | { kind: "guns"; work: "cast-loose" | "run-out" | "run-in" | "secure"; side?: GunSide; port?: "bow" | "stern" }
  /** Load with a shot if named; one side if named. `fresh`: draw any stale charge and load fresh powder. */
  | { kind: "load"; shot?: ShotKind; side?: GunSide; fresh?: true }
  /** Fire as they bear, or a broadside; a side and the target if named ("fire on the cask as they bear"). */
  /** "engage" (ticket T6): fire as they bear, closing her on her quarter to gun range first if she is beyond it. */
  | { kind: "fire"; how: "as-they-bear" | "broadside" | "by-broadside" | "held" | "warning" | "engage"; side?: GunSide; target?: string; /** As they bear on any armed enemy (T96 item 4). */ any?: true; /** Only within effective range (T96 item 4). */ within?: "effective" }
  /** "Fire the bow chasers" (ticket T14): the chase guns at that port, or every chase port, as they bear; the broadside holds. */
  | { kind: "fire"; how: "chasers"; port?: "bow" | "stern"; target?: string }
  | { kind: "aim"; aim: Aim }
  | { kind: "cease-fire" }
  | { kind: "grapple"; boat?: string; /** Another vessel named ("throw the grapnels into the brig"; holds.ts). */ target?: string } // `boat`: one of our own boats, named ("grapple the cutter"): not done, and the recall offered (recalling-the-boat.md, R7)
  /** Let go the grapnels. */
  | { kind: "cast-off" }
  /** "Lash her bowsprit to the mainmast", "lash her alongside" (holds.ts): with no `what`, whichever can be done. */
  | { kind: "lash"; what?: "bowsprit" | "side"; mast?: "fore" | "main" | "mizzen"; target?: string }
  /** "Cut her clear": the grapnels, lashings and fouled gear between us cut (holds.ts). */
  | { kind: "cut-clear"; target?: string }
  /** Boarders away, or the question whether they are mustered ("prepare boarders"). */
  /** `target`: the vessel named ("board the Vigilante"); one that has struck is taken possession of, not boarded (T62). */
  | { kind: "boarders"; what: "away" | "muster"; target?: string }
  /** "Prepare to repel boarders" (T82): the people mustered at the side with pikes and cutlasses (repel.ts). */
  | { kind: "repel-boarders" }
  /**
   * "Send the marines to man the guns", "put the sail trimmers on the guns" (T82): the first lieutenant may make up the gun
   * crews from the marines, or from the sail trimmers past the hands to spare, as well (rulings.ts, `enforce`).
   */
  | { kind: "man-guns"; from: GunHandsFrom; side?: GunSide }
  /** The sweeps (docs/design/sweeps.md): out (all of them), half of them, in, or fresh men to them (src/orders/sweeps.ts). */
  | { kind: "sweeps"; work: SweepsWork; /** By them alone: what sail she has is taken in. */ alone?: true; /** At anchor, her head turned to this (deg), or to the way out of the pilot's channel. */ turn?: number | "out" | "about"; /** So far (nm) under them, and stopped there (T271); `course`: on this course, or turned to it. */ run?: number; course?: Course; /** Pulled up under them to the line of the pilot's marks, on her way out (to-the-line.ts). */ to?: "line" }
  /** Hoist a boat out or in, by her id in the ship's class. */
  /**
   * Hoisted out or in; or, in advance, cleared away ready to hoist out, and secured again (T37). `tow`: hoisted
   * out and veered astern on her painter, or veered astern if she is in the water already (T36).
   */
  | { kind: "hoist"; way: "out" | "in" | "clear" | "secure"; boat: string; tow?: true }
  /** Send a boat away under her own officer, or recall her. */
  /** `named`: a vessel the captain named that none in sight answers to, in his words (T60), for the first lieutenant to say so. */
  /** Recalling her, `quietly`: nothing heard or seen from far off (loudness.ts); `gun`: a gun fired with the recall at once (T247). */
  | { kind: "boat"; what: "away" | "recall" | "possess"; boat: string; vessel?: string; named?: string; quietly?: true; gun?: true; /** "Keep the cutter alongside": called back, if she is away, to lie there and be asked about no more (T313); `her`, the boat last called back or ordered. */ keep?: "named" | "her" }
  /** Our signals to a boat away: answer hers, or ask her to repeat it. */
  | { kind: "signal"; what: "answer" | "repeat" | "stall"; ruse?: "wrong" | "foul" | "muddle" }
  /** A question to the watch about a vessel ("what do you make of the hoy?"): answered at once, and no order. */
  /** `sail`: what sail she carries is asked too (T27). `flag`: what colours she shows. */
  | { kind: "make-of"; vessel: string; sail?: true; flag?: true; /** "Ask her to show her flag". */ asked?: true }
  /**
   * Shiver, fill or back sails by hand, spill them all, or stop her ("lay all aback": the after yards
   * aback and the rest spilled until the way is off her; laying-aback.md, L4). No `groups`: every sail
   * (fill, spill, stop). `atOnce` (back, stop): with everything set, the master not waiting to take in sail.
   */
  | { kind: "trim-sail"; work: "shiver" | "fill" | "back" | "spill" | "stop"; groups?: ShiverGroup[]; atOnce?: boolean }
  /**
   * Hoist colours (the-first-command.md, F): a nation's, our own, or haul the French down ("none"). With `any`,
   * whatever colours fly are hauled down ("show no colours", "haul down our colours"): our own, in sight of an
   * enemy, is to strike, and is refused on deck (playtest 2026-12-11).
   */
  | { kind: "colours"; show: ColoursOrder; any?: true }
  /** Men to the pumps (real-damage.md, step 4b): so many, or enough to work them all; from the guns or the sail trimmers; or secure them. */
  | { kind: "pumps"; men?: number; from?: "guns" | "trimmers" | "spare" | "idlers"; side?: GunSide; stop?: true }
  /** Take a vessel in tow, or cast off the tow (towing.md). */
  | { kind: "tow"; what: "take"; vessel: string }
  | { kind: "tow"; what: "cast-off" }
  /** Hail a struck vessel to send her own boat across, with her captain and papers (her-boat.ts, T62). No vessel named: the one struck. */
  /** Hail a struck vessel to send her boat (T62); with `strike`, hail one not struck and summon her to strike (T155). */
  | { kind: "hail-boat"; vessel?: string; strike?: true; /** "Hail her", and nothing said of what for: of a vessel, or of a `boat` of ours. */ only?: true; boat?: string }
  /**
   * Repairs (the-convoy-orders.md, 7): asked after, answered by whoever's work it is; the leak fothered or a
   * mast section fished by a party of men. Nothing named: every repair.
   */
  | { kind: "repair"; what?: "holes" | "leak" | "rigging" | "sails" | "mast"; section?: string; men?: number; from?: "guns" | "trimmers" | "idlers" }
  /** The wreck of a fallen mast (the-convoy-orders.md, 12): got aboard, or cut away with more hands. */
  | { kind: "wreck"; how: "save" | "cut" }
  /** A gun fired with no shot to leeward (friendship) or to windward (a challenge) (the-convoy-orders.md, 6). */
  | { kind: "gun"; to: "leeward" | "windward" }
  /** Yaw to bring the broadside to bear on a vessel, the guns firing as they bear, and come back (T97; src/orders/yaw.ts). */
  | { kind: "yaw"; target?: string; /** Each time the broadside is ready, as a standing order (T107 part 3; yaw-fire.ts). */ each?: true }
  /** Shift the chase guns to the bow or stern ports, or back to their broadside ports (chasers.md). */
  | { kind: "chasers"; port: "bow" | "stern" | "back" }
  /** The hand lead (the-coast.md, section 4): kept going with a man in the chains or one in each, a single cast, or stopped. */
  | { kind: "lead"; what: "keep" | "both" | "cast" | "stop" | "deep" }
  /** Darken ship (every light out) or show lights again (night-and-boats.md, model 4). */
  | { kind: "lights"; on: boolean }
  /** Wet the sails (T137, Q8; wet-sails.ts): buckets hoisted to the tops, so the guns' flash is less likely to set a course alight. */
  | { kind: "wet-sails" }
  /** Take a departure (night-and-boats.md, E2): the master's reckoning set from the captain's fix; null, none given. */
  | { kind: "departure"; by: DepartureBy | null }
  /** Answer a lantern signal from the shore: `count` lights shown over the side toward it (night-and-boats.md, model 5). */
  | { kind: "show-light"; count: number; /** One of our own boats, coming back, shown where the ship lies: no answer to anybody ashore. */ to?: string }
  /** The jolly boat sent along the shore to draw off whoever is on the cliff (the-cliff-path.md; the prototype level alone): to which side, and whether she is to lie there till she is shown a light. */
  /** The marks on the land measured by the captain (marks.ts): a bearing, the angle between two, an angle waited for, or how the marks of the line stand. And in the pilot's channel: whether there is water on the bar, how far the pool is, where the jolly boat is. */
  | { kind: "measure"; what: "bearing" | "angle" | "wait" | "line" | "bar" | "bar-place" | "weigh-by" | "lie-out" | "meet-out" | "pool" | "pool-marks" | "jolly-boat"; of?: string; and?: string; deg?: number }
  /** The jolly boat in the pilot's channel with a dark lantern: to lie at the bar as a mark, or to lead the ship; or how the two lights stand (channel-lead.ts). */
  | { kind: "guide"; want: "lie" | "lead"; boat?: "cutter" | "launch" }
  /** To float higher: her fresh water started, or so many guns hove overboard (lighten.ts); with nothing named, what may go is asked. */
  | { kind: "lighten"; what?: "water" | "guns"; count?: number }
  /** The pilot's entry laid off on the chart (channel-entry.ts): marked by the captain at a point or by two bearings, laid off by the master, or how it is done. */
  | { kind: "lay-off"; what: "mark" | "master" | "how"; at?: DepartureBy; /** The entry, unless he names another part of the way in, or the whole of it. */ part?: "line" | "pool" | "way" | "bar" }
  /** A place of the captain's own on his chart (waypoints.ts): marked at a point, or where she is; `tack`, where she is to go about on to that tack; or named again. */
  | { kind: "waypoint"; what: "mark" | "name"; at?: DepartureBy; which?: string; name?: string; tack?: Hand }
  | { kind: "draw-off"; side?: "east" | "west"; ready?: true }
  /** Turn away from the fire of a ship raking us, or about to (T261): the master's offer taken, whether or not it stands open. */
  | { kind: "turn-away" }
  /** The boats at work ashore are to meet the ship outside the pilot's bar, and not where they left her (channel-meet.ts). */
  | { kind: "meet-outside" }
  /** The sound men of the soldiers to be brought off before the hurt (hurt-first.ts): not the captain's to order, and he is told so. */
  | { kind: "sound-first" }
  /** A word passed to one who does it already: the surgeon to be ready, or the boat's officer to wait for Mademoiselle Corlay's hand (present/word-passed-words.ts). Nothing is changed by it. */
  | { kind: "word"; to: "surgeon" | "her-hand" }
  /** M. de Kergoat's men taken as he sees fit to send them (kergoat-leave.ts): his leave, or word sent him that he has it after all. */
  | { kind: "take-his-men" }
  | { kind: "rock-light"; mill?: true }
  /**
   * The French fleet's night signals counterfeited (the-false-lights.md; the prototype level alone): a call and so many guns, or the signal
   * whose meaning is on the slate (`means`); guns added to one just made; a cask put over with a lantern; or a question,
   * what the slate says, and who would take us for their admiral. "between": the master to work her in between a ship named, or as
   * many as may be, and their admiral, and keep her there.
   */
  | { kind: "night-signal"; what: "make" | "add" | "cask" | "slate" | "who" | "between"; target?: string; call?: "rocket" | "lanterns"; guns?: number; means?: "hold" | "starboard" | "larboard" | "bring-to" }
  /**
   * Land people on a beach, or take them off it, by boat (night-and-boats.md, model 7): the boat, and the party and
   * the place as they were said (matched to the level's on deck; left out, the only one there is). `named`: he said the
   * cutter, and she is not only the boat meant when none is named: no other is put in her place (T305; `boatMeant`).
   */
  | { kind: "land"; boat: string; named?: true; party?: string; place?: string }
  /** People for the shore down into a boat alongside, and not sent yet (seats.ts); `out`, had up out of her again. */
  | { kind: "embark"; boat: string; named?: true; party?: string; out?: true; /** Manned with her own crew, and nobody for the shore let down into her. */ crew?: true; /** Of the four, and of no boat: they are to stay aboard, or come up again out of the boat they are in. */ stay?: true }
  /**
   * Take a battery from the land side (batteries.md, model 8): the council opened on the battery named (as said;
   * left out, the nearest), the guns to be spiked unless "destroy" was said.
   */
  | { kind: "storm"; battery?: string; work?: "spike" | "destroy"; place?: string; /** How many of the royalists aboard go with them (the-royalists.md, R4). */ royalists?: number | "all" | "half" }
  /** The 12-pounder carronade put in the launch's bow for a raid, or (`out`) taken out of her again (boat-guns.ts, T292); `boat`, the boat that he named. */
  | { kind: "boat-gun"; boat: string; out?: true }
  | DeckFightIntent
  /** Recall the raiding party: they give up what they are about and fall back to the boats (model 8). */
  | { kind: "withdraw" }
  /** The captain below wounded hands the fight back to the first lieutenant: "fight her as you see fit" (the-captain-wounded.md, W3). */
  | { kind: "discretion" }
  /**
   * The captain's remedies for his people's nerve in action (the-remedies.md, K3): the hatches laid with a guard at them,
   * a cheer, the colours declared to stay, or an officer sent to steady a group (`to`, the group as said: "after guns";
   * `who`, the officer as said: "mr lisle", "midshipman"; absent, the first lieutenant chooses).
   */
  | { kind: "rally"; how: "hatches" | "cheer" | "colours" | "officer"; to?: string; who?: string }
  /**
   * Disguise under false colours (T120; the-merchant-masters.md, "Disguise"): the people to wave and cheer, the people
   * sent below, a hail in French, or a slack ship; "up" brings the people up from below, "end" ends every disguise.
   */
  | { kind: "disguise"; how: "wave" | "below" | "hail-french" | "slack" | "up" | "end" }
  /**
   * The first command's day ended, both escorts struck (T132, the user's UAT: "mopping up seems like it should be an
   * optional activity"): make for the rendezvous with what prizes she has, and let the rest go.
   */
  | { kind: "make-port" }
  /** The landing left for tonight, to come back tomorrow (T178 part 2, surf-counsel.ts). */
  | { kind: "another-night" }
  /** An officer sent aloft with a glass, or called down (T133, aloft.ts). */
  | { kind: "glass-aloft"; down?: true }
  /** The captain himself to the crosstrees, or down from them (T312, captain-aloft.ts). */
  | { kind: "go-aloft"; down?: true }
  | { kind: "take-off"; boat: string; named?: true; party?: string; place?: string; /** With her crew alone: the four stay in the ship, or are had up out of her first (before-light.ts). */ without?: true; /** With the four, who are landed first: the captain's yes to it (seats.ts). */ four?: true }
  /**
   * A flag signal to prizes of ours (signalling-prizes.md, PS6): to the vessels named (by id) or to all
   * prizes, the steps they know by heart. A `keep-from` vessel "us" is our own ship.
   */
  | { kind: "signal-vessel"; to: string[] | "prizes"; steps: PrizeStep[] }
  /**
   * Bend new sails from the sail room in place of split ones (balance-and-spares.md, S4): the sails named, by
   * their canonical words (ship/groups.ts), or every split sail. With `up`, get the spare topsails up into the
   * tops before action (C5), answered by the first lieutenant.
   */
  | { kind: "bend"; sails?: string; up?: true; down?: true; storm?: boolean }
  /**
   * The anchors (anchoring.md, "The orders, each through the parser"): bend the cables; come to an anchor here or
   * in `fathoms`, with a spring; let go; veer to `fathoms`, the long service or more; heave in to `fathoms` or a
   * short stay; weigh; slip; cut; a spring rigged, hove on, or a broadside brought to bear on `target`; an anchor
   * laid out by boat (the kedge, the stream or a bower, `astern` or `ahead`); a slipped anchor recovered; the ship laid
   * back on a slack cable till the anchor bites, or the cable made fast at what is out (T223).
   * `anchor`: the one named, else the one the work is about.
   */
  | {
    kind: "anchor"; what: AnchorWhat; anchor?: AnchorId; fathoms?: number; scope?: "long" | "short" | "more"; spring?: true;
    how?: "rig" | "heave" | "bear"; target?: string; astern?: true; ahead?: true;
    /** An anchor laid out on a point of the compass (deg true), or up the wind. */
    toward?: number; windward?: true;
    /** `come-to` alone: outside the sands of the pilot's bay for the night, the boats to do it from there (channel-lie-outside.ts). */
    outside?: true;
    /** `moor` alone (moor.ts, T273): where her head is to be turned once she is at anchor, the way out of the pilot's channel or a heading (deg true). */
    head?: "out" | number;
  };

/** What an anchoring order does. */
export type AnchorWhat = "bend" | "come-to" | "let-go" | "veer" | "heave-in" | "weigh" | "slip" | "cut" | "buoy" | "spring" | "kedge" | "recover" | "lay-back" | "make-fast" | "moor" | "shift";

export type DeckKind = DeckIntent["kind"];
/**
 * A fix the captain gives the master to take his departure from (src/orders/departure.ts): a place's true bearing
 * from her and its distance (nm), two places' bearings crossed, or her latitude and longitude (degrees, north and
 * east positive). Places are named by their ids in the level's orders.
 */
export type DepartureBy =
  | { kind: "bearing"; place: string; bearing: number; nm: number }
  | { kind: "cross"; a: { place: string; bearing: number }; b: { place: string; bearing: number } }
  | { kind: "position"; lat: number; lon: number };

// Every kind of DeckIntent, as a record so that a new one left out is a type error (the chase guns and the tow,
// 2026-12-11, were left out of a list and never reached the deck through the session).
const DECK_SET: Record<DeckKind, true> = {
  quarters: true, guns: true, load: true, fire: true, aim: true, "cease-fire": true, grapple: true, "cast-off": true, lash: true, "cut-clear": true, boarders: true,
  hoist: true, boat: true, signal: true, "make-of": true, "trim-sail": true, colours: true, pumps: true, "signal-vessel": true,
  bend: true, chasers: true, tow: true, gun: true, repair: true, wreck: true, "hail-boat": true, lead: true, lights: true, "repel-boarders": true,
  "man-guns": true, sweeps: true, yaw: true,
  "show-light": true, embark: true, "boat-gun": true, "deck-fight": true, "night-signal": true, "draw-off": true, "turn-away": true, "sound-first": true, "take-his-men": true, word: true, "meet-outside": true, "rock-light": true, measure: true, guide: true, lighten: true, "lay-off": true, waypoint: true, anchor: true, land: true, "take-off": true, storm: true, withdraw: true, departure: true, discretion: true, rally: true, disguise: true,
  "make-port": true, "another-night": true,
  "glass-aloft": true, "go-aloft": true, "wet-sails": true,
};
export const DECK_KINDS: readonly DeckKind[] = Object.keys(DECK_SET) as DeckKind[];
export const isDeckIntent = (i: Intent): i is DeckIntent => (DECK_KINDS as readonly string[]).includes(i.kind);

export type IntentKind = Intent["kind"];

export interface Directive {
  to?: Role;
  intent: Intent;
  /** The next order in a sequence: "tack, then make for No. 1". */
  then?: Directive;
  /** It waits till what goes before it in the line is done, and was not to be put in hand with it: the captain's words for it, to be said over (in-turn.ts). */
  turn?: string;
}
