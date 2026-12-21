/**
 * The missions in order (the-career-frame.md, "The mission graph"): what follows each outcome of a
 * mission. Branches fold back (the-full-game.md, section 7): an outcome chooses the scenes' variants and
 * what is written to the career, not a different map of missions. A mission not yet built has no level,
 * and the career waits at it.
 */

export type MissionId = "first-command" | "a-particular-service";

/** The scenes between missions (interlude.ts). */
export type SceneId = "letters" | "dockyard" | "flagship" | "jersey" | "passengers" | "council" | "service-close" | "carrow-answer" | "gold-lost";

/** A step of the career: a mission or a scene. */
export type StepId = MissionId | SceneId;

/**
 * How a mission came out. The first command's (the-career-frame.md, "The mission graph"): distinguished,
 * gazetted (par), driven off, the prize-hunter's stain, empty (nothing struck, nothing taken), the sloop
 * lost and he acquitted, dismissed, superseded (fired under false colours), and skipped (counted as par).
 */
export type Outcome = "distinguished" | "gazetted" | "gazetted-below" | "approved" | "driven-off" | "prize-hunter" | "empty" | "lost" | "dismissed" | "superseded" | "skipped"
  /** The service lost with the gold (T175): let stand, the career goes on with the secret failure. */
  | "failed";

/** Where an outcome leads: the steps that follow, whether it passed the mission, and why the career ended if it did. */
export interface Route {
  passed: boolean;
  /** The steps after this mission; for a mission not passed, the mission itself again. */
  next: StepId[];
  ends?: string;
}

export interface Mission {
  id: MissionId;
  title: string;
  /** The level that plays it; null while it is not yet built. */
  level: string | null;
  route(outcome: Outcome): Route;
}

/** The scenes after the first command, then mission 2. */
/** Mission 2's opening scenes (T84): Jersey, the passengers, and the council on the pilot and the night. */
export const BEFORE_SERVICE: StepId[] = ["jersey", "passengers", "council"];
const AFTER_FIRST: StepId[] = ["letters", "dockyard", "flagship", ...BEFORE_SERVICE, "a-particular-service"];

export const MISSIONS: Record<MissionId, Mission> = {
  "first-command": {
    id: "first-command",
    title: "The first command: a sloop and a scattered convoy, 1796",
    level: "first-command",
    route(outcome) {
      switch (outcome) {
        case "dismissed": return { passed: false, next: [], ends: "dismissed the service for giving up the sloop without a fight" };
        case "superseded": return { passed: false, next: [], ends: "superseded in the command for firing under false colours" };
        // The gate (the user, 2026-12-16): the first command must be won, or skipped after an honest attempt.
        case "empty": return { passed: false, next: ["first-command", ...AFTER_FIRST] };
        default: return { passed: true, next: [...AFTER_FIRST] };
      }
    },
  },
  "a-particular-service": {
    id: "a-particular-service",
    title: "A particular service: four passengers for the Breton coast, 1796",
    // The landing night first; the week that follows is played in the career's own pages (mission-2-joined.md).
    level: "landing",
    // Closed at Gorey and Mont Orgueil, then by Sir Edmund's answer to d'Auvergne's letter (T110), then nothing more yet.
    // Failed with the gold lost on the 28th (T175): the scene of it, and nothing more yet.
    route: (outcome) => ({ passed: true, next: outcome === "failed" ? ["gold-lost"] : ["service-close", "carrow-answer"] }),
  },
};

/** Whether a step is a mission (else a scene). */
export function isMission(id: StepId): id is MissionId {
  return id in MISSIONS;
}
