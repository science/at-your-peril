/** What the crew reports as it works: the raw material for the orders layer's events. */
/** What a sail job does: set or furl it, reef or shake out, clew it up into its gear, or let it fly (and clew it up). */
export type SailOp = "set" | "furl" | "reef" | "shake" | "clew" | "let-fly";
export type ManoeuvreKind = "tack" | "wear" | "heave-to";

export type CrewEvent =
  | { type: "SailHandled"; sail: string; op: SailOp }
  /** The sails are as ordered: the plan named, or null for sails ordered by name. */
  | { type: "SailPlanSet"; preset: string | null }
  | { type: "ManoeuvrePhase"; kind: ManoeuvreKind; phase: string; quiet?: true }
  | { type: "ManoeuvreCompleted"; kind: ManoeuvreKind; quiet?: true }
  | { type: "MissedStays" }
  /** Heaving to, sails that would put a mast over its limit aback are taken in first (crew/manoeuvres.ts; laying-aback.md, L3). */
  | { type: "TakenInToBack"; sails: string[] }
  /** Heaving to at once, the yards are backed with sail set that should have come in first: no time for it. */
  | { type: "BackedAtOnce" }
  /** She has gathered sternway outside any manoeuvre: the helm is put amidships (crew/master.ts). */
  | { type: "HelmAmidships" }
  /** The master wears where he meant to tack, judging she would not stay (manoeuvres.ts, goAbout). */
  | { type: "WearsInstead" }
  /**
   * Wearing with no way on her, more than a point inside the closest she lies: the helm will not pay her off, and going
   * astern it works the other way. He casts her head with the head yards aback (T128).
   */
  | { type: "NoWayOn" }
  /** Wearing, her head has come through the wind instead: she is round on the other tack the tacking way (T128). */
  | { type: "CameRoundTacking" }
  | { type: "MarkReached" }
  /** Laying her aboard: close alongside the vessel at her speed (crew/alongside.ts). */
  | { type: "Alongside"; side: "larboard" | "starboard" }
  /** Laying her aboard: he has come to a new stage of it (`crossed`: he has passed under her stern on the way). */
  | { type: "AlongsidePhase"; phase: "crossing" | "ranging" | "dropping" | "closing" | "alongside" | "chasing"; side: "larboard" | "starboard"; crossed: boolean }
  /** Keeping a speed (crew/speed-keeper.ts): she cannot make it ("heels": she is faster than all she can carry) or lose it ("overrun"). */
  /** `handy`: by his table's ladder she cannot be held so slow with the helm in balance; `leastKn` is the slowest he can hold her (the-con.md, K5). */
  | { type: "SpeedBeyond"; why: "heels" | "overrun" | "handy"; leastKn?: number;
      /** She has the heels of us under the most sail that draws on this course, less than the most she may carry (T83). */
      course?: true }
  /** She has come to the speed of our own he was given (T222): `down`, down to it, else up to it. Told once for each order. */
  | { type: "SpeedMade"; kn: number; down: boolean }
  /** Keeping a speed, he changes the sail plan by his table: the plan, and whether it is more sail. */
  | { type: "SailForSpeed"; preset: string; more: boolean }
  /** Keeping station (crew/station.ts): he has her course and speed, his first figure. */
  | { type: "VesselJudged"; speedKn: number; course: number }
  /** On the station ordered (closed or opened to the distance), at her speed: range (m) from her. */
  | { type: "OnStation"; mode: "match" | "station" | "close" | "separate"; range: number; lying?: boolean }
  /** By a vessel making less way than he can hold his own ship to, he heaves to and lets her draw ahead (T177). */
  | { type: "HeavesToBy" }
  /** Hove to by a ship lying to, he has dropped away from his station and stands back to it; `often`: he cannot keep it lying to (T191). */
  | { type: "DroppedAway"; often?: true; again?: true }
  /**
   * Steering a vessel's course (crew/match-course.ts): his first figure for her course, or an alteration of hers
   * he has followed ("up": she has hauled her wind; "away": she has borne away).
   */
  | { type: "CourseMatched"; course: number; first: boolean; change?: "up" | "away" }
  /** Her course lies closer to the wind than the frigate will: he keeps her full and by on that side, `steering` as the wind now stands. */
  | { type: "CourseBeyond"; course: number; steering: number }
  /** Getting her under way (crew/under-way.ts): she is under command, or he has given up. */
  | { type: "UnderCommand" }
  | { type: "UnderWayFailed" }
  | { type: "RouteLegDone"; index: number }
  | { type: "RouteDone" };
