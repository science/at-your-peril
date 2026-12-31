/**
 * Standing moved by a mission's outcome (the-career-frame.md, "Standing moved by outcomes"), and the
 * outcome written into the career: the attempt counted, the letter kept, the path moved on by the mission
 * graph, or the career ended. Pure: each returns a new career and leaves the one given as it was.
 */
import { GOLD_LOST_COST } from "./gold-lost.ts";
import type { Career, Letter, Treatment } from "./career.ts";
import { treated } from "./treatment.ts";
import { MISSIONS, type MissionId, type Outcome } from "./missions.ts";
import { firstCommandPar } from "./first-command.ts";
import { happened, moveRegard } from "./career-log.ts";
import { settlePromises } from "./promises.ts";

/** What an outcome moves: the admiral's regard, his seamanship stature, his officers' regard, and a stain. ESTIMATE, to tune in UAT. */
export interface OutcomeStanding {
  admiral?: number;
  seamanship?: number;
  officers?: number;
  /** What it writes to the people's treatment ledger (T83, S3: the sloop lost; K5a). */
  people?: Omit<Treatment, "at">;
  stain?: string;
  /** Others' regard moved besides the admiral's, by id (T110: d'Auvergne's, who saw the service). */
  regard?: Record<string, number>;
  /** Spoken of within the service, never printed (T110): written to `Career.esteem`. */
  esteem?: string;
}

/** The first command's table (the-career-frame.md). The skip moves what par does, and nothing better. */
export const FIRST_COMMAND_STANDING: Partial<Record<Outcome, OutcomeStanding>> = {
  // Seamanship: a gazetted day (and the skip, which counts as one) +1, distinguished +2 (T83, S1, the default taken).
  distinguished: { admiral: 2, seamanship: 2, officers: 1 },
  gazetted: { admiral: 1, seamanship: 1 },
  // One escort beaten and a prize taken (T149, the user: "a gazette write up but mediocre accolades"): gazetted, a small
  // rise in the admiral's regard, and nothing to his seamanship. ESTIMATE, to tune in UAT.
  "gazetted-below": { admiral: 1 },
  skipped: { admiral: 1, seamanship: 1 },
  "prize-hunter": { admiral: -1, stain: "the prize-hunter" },
  lost: { admiral: -1, seamanship: -1, people: { kind: "defeat", cause: "the sloop lost to the French", by: -1 } },
};

/** The admiral whose regard a mission's outcome moves. */
const ADMIRAL: Record<MissionId, string> = { "first-command": "carrow", "a-particular-service": "carrow" };

/** Mission 2 spoken of in the service (T110). */
export const SERVICE_ESTEEM = "a particular service on the Breton coast, 1796";

const STANDING: Record<MissionId, Partial<Record<Outcome, OutcomeStanding>>> = {
  "first-command": FIRST_COMMAND_STANDING,
  // Esteem in the service in place of the Gazette (T110; ESTIMATE): Sir Edmund's regard and the seamanship standing as
  // a gazetted action's (+2, +1, 0), d'Auvergne's own opinion of the service as before (+2, +1, -1).
  "a-particular-service": {
    distinguished: { admiral: 2, seamanship: 2, people: { kind: "victory", cause: "the particular service on the Breton coast, well done", by: 1 },
      regard: { dauvergne: 2 }, esteem: SERVICE_ESTEEM },
    approved: { admiral: 1, seamanship: 1, regard: { dauvergne: 1 }, esteem: SERVICE_ESTEEM },
    empty: { regard: { dauvergne: -1 } },
    // The gold lost and the service failed (T175): d'Auvergne's displeasure, Sir Edmund told privately, her seamanship.
    failed: { admiral: GOLD_LOST_COST.carrow, seamanship: GOLD_LOST_COST.seamanship, regard: { dauvergne: GOLD_LOST_COST.dauvergne } },
  },
};

/** One honest attempt counted (the-career-frame.md, "The skip"), with nothing else moved: a game quit after 30 minutes. */
export function recordAttempt(c: Career, mission: MissionId): Career {
  const out = structuredClone(c);
  const r = out.missions[mission] ?? { attempts: 0, honest: false };
  out.missions[mission] = { ...r, attempts: r.attempts + 1, honest: true };
  return out;
}

/**
 * A mission's outcome written into the career: the attempt counted, standing moved by the table, a heavy
 * loss costing his officers' regard, the letter kept, and the path moved on (or the career ended). `standing`: what is reckoned otherwise
 * than by the table (the channel's night, esteem.ts), in the place of the table's.
 */
export function recordOutcome(c: Career, mission: MissionId, outcome: Outcome, o: { letter?: Letter; heavyLoss?: boolean; attempt?: false; people?: readonly Omit<Treatment, "at">[]; standing?: Pick<OutcomeStanding, "seamanship" | "regard"> & { esteem?: string | undefined } }): Career {
  let out = o.attempt === false ? structuredClone(c) : recordAttempt(c, mission);
  out.missions[mission] = { ...out.missions[mission]!, outcome, ...(outcome === "skipped" ? { skipped: true as const } : {}) };
  const s: Omit<OutcomeStanding, "esteem"> & { esteem?: string | undefined } = { ...STANDING[mission][outcome], ...o.standing };
  const ended = happened(out, { when: mission, kind: "mission-ended", facts: { outcome, ...(o.heavyLoss ? { heavyLoss: true } : {}) } });
  if (s.admiral) moveRegard(out, ADMIRAL[mission], s.admiral, ended, "heard");
  for (const [id, by] of Object.entries(s.regard ?? {})) moveRegard(out, id, by, ended, "heard");
  settlePromises(out, mission);
  if (s.esteem && !(out.esteem ??= []).includes(s.esteem)) out.esteem.push(s.esteem);
  if (s.seamanship) out.standing.seamanship += s.seamanship;
  for (const e of [...(s.people ? [s.people] : []), ...(o.people ?? [])]) out = treated(out, e);
  const officers = (s.officers ?? 0) - (o.heavyLoss ? 1 : 0);
  if (officers) for (const p of out.people) moveRegard(out, p.role, officers, ended, "saw");
  if (s.stain && !out.stains.includes(s.stain)) out.stains.push(s.stain);
  if (o.letter) out.letters.push(o.letter);
  const route = MISSIONS[mission].route(outcome);
  out.path = route.next;
  if (route.ends) out.ended = route.ends;
  return out;
}

/** What skipping each mission writes beyond its outcome: par's action gazetted, and par's letter. */
const PAR: Partial<Record<MissionId, (c: Career) => { gazetted?: string; letter: Letter }>> = { "first-command": firstCommandPar };

/**
 * A mission skipped after one honest attempt (the-full-game.md, decided 7): counted as par, with the par
 * letter and nothing better. The skip is not itself an attempt.
 */
export function skipMission(c: Career, mission: MissionId): Career {
  if (!c.missions[mission]?.honest) throw new Error(`${MISSIONS[mission].title} may be skipped only after one honest attempt.`);
  const par = PAR[mission]?.(c);
  const out = recordOutcome(c, mission, "skipped", { attempt: false, ...(par ? { letter: par.letter } : {}) });
  if (par?.gazetted && !out.gazetted.includes(par.gazetted)) out.gazetted.push(par.gazetted);
  return out;
}
