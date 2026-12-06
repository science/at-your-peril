/**
 * Sail handling: an order to change the sail plan becomes jobs aloft, one queue per mast
 * (each mast has its own topmen, the forecastle men work the headsails), worked in parallel.
 * Shortening sail goes from the top down; making sail from the deck up.
 *
 * Job times are estimates for an average ship's company in moderate weather, scaled by
 * training and slowed in strong winds. A crack crew in drill did far better; period accounts
 * of reefing topsails range from a couple of minutes (drilled, in harbour) to a quarter of an
 * hour (at sea in a gale). To be refined from period drill records.
 */
import { beaufortForce } from "../weather/beaufort.ts";
import { handlingModifiers } from "../sailing/modifiers.ts";
import { resolvePreset } from "../ship/ship.ts";
import type { SailSpec, ShipClass, ShipState } from "../ship/types.ts";
import type { CrewEvent, SailOp } from "./events.ts";

export interface SailAction {
  sail: string;
  lane: string;
  op: SailOp;
  /** Reef to leave the sail at when done. */
  reef: number;
  duration: number;
  elapsed: number;
  /** For a furl: whether the sail has been clewed up (stopped drawing) yet. */
  clewedUp: boolean;
}

export interface SailHandling {
  target: string | null;
  lanes: Record<string, SailAction[]>;
}

type Category = "course" | "topsail" | "topgallant" | "staysail" | "spanker" | "studding";

/** Seconds for an average crew in moderate weather. */
const BASE: Record<Category, { set: number; furl: number; reefBand: number; shakeBand: number }> = {
  course: { set: 180, furl: 240, reefBand: 300, shakeBand: 150 },
  topsail: { set: 150, furl: 240, reefBand: 240, shakeBand: 120 },
  topgallant: { set: 90, furl: 150, reefBand: 0, shakeBand: 0 },
  staysail: { set: 45, furl: 60, reefBand: 0, shakeBand: 0 },
  spanker: { set: 60, furl: 90, reefBand: 120, shakeBand: 60 },
  // A pair: booms rigged out along the yard, the sails sent up and hauled out; in again faster.
  studding: { set: 150, furl: 90, reefBand: 0, shakeBand: 0 },
};
/** A furled sail stops drawing once clewed up, this far into the job. */
const CLEW_UP_FRACTION = 0.25;

function category(spec: SailSpec, cls: ShipClass): Category {
  if (spec.studding) return "studding";
  if (spec.kind === "fore-aft") return spec.trim === "spanker" ? "spanker" : "staysail";
  const level = cls.sections.find((s) => s.id === spec.section)?.level ?? 0;
  return level === 0 ? "course" : level === 1 ? "topsail" : "topgallant";
}

/** How much longer work aloft takes in strong winds. */
function weatherFactor(windKn: number): number {
  return 1 + 0.15 * Math.max(0, beaufortForce(windKn) - 5);
}

export function createSailHandling(): SailHandling {
  return { target: null, lanes: {} };
}

/** The jobs needed to go from the present sails to a preset, in working order per lane. */
export function planSailChange(ship: ShipState, cls: ShipClass, preset: string, windKn: number): SailAction[] {
  const plan = resolvePreset(cls, preset);
  const scale = weatherFactor(windKn) / handlingModifiers(ship.crew).handling;
  const reduce: { a: SailAction; z: number }[] = [];
  const increase: { a: SailAction; z: number }[] = [];
  for (const spec of cls.sails) {
    const now = ship.sails[spec.id]!;
    const want = plan[spec.id]!;
    if (now.lost) continue;
    const b = BASE[category(spec, cls)];
    const job = (op: SailOp, seconds: number, reef: number): SailAction =>
      ({ sail: spec.id, lane: spec.mast, op, reef, duration: seconds * scale, elapsed: 0, clewedUp: false });
    if (now.set && !want.set) reduce.push({ a: job("furl", b.furl, want.reef), z: spec.ceZ });
    else if (!now.set && want.set) increase.push({ a: job("set", b.set + b.reefBand * want.reef, want.reef), z: spec.ceZ });
    else if (now.set && want.reef > now.reef) reduce.push({ a: job("reef", b.reefBand * (want.reef - now.reef), want.reef), z: spec.ceZ });
    else if (now.set && want.reef < now.reef) increase.push({ a: job("shake", b.shakeBand * (now.reef - want.reef), want.reef), z: spec.ceZ });
    else if (!now.set) now.reef = want.reef; // tie or shake reefs in a furled sail: no time at sea
  }
  reduce.sort((p, q) => q.z - p.z);
  increase.sort((p, q) => p.z - q.z);
  return [...reduce, ...increase].map((x) => x.a);
}

/**
 * Order a new sail plan. Work already under way is kept where the new plan still wants it: a
 * job on the same sail doing the same thing keeps its time, and a sail clewed up for a furl
 * is still stowed if the new plan wants it in. Such a job goes to the head of its lane, since
 * the men are already at it. Any other job not yet done is dropped, and its sail left as it is.
 */
export function orderSailPlan(h: SailHandling, ship: ShipState, cls: ShipClass, preset: string, windKn: number): void {
  const started = Object.values(h.lanes).flatMap((q) => q.filter((a) => a.elapsed > 0));
  const plan = resolvePreset(cls, preset);
  const jobs = planSailChange(ship, cls, preset, windKn);
  const kept: SailAction[] = [];
  for (const old of started) {
    const same = jobs.find((a) => a.sail === old.sail && a.op === old.op);
    if (same) {
      same.elapsed = Math.min(old.elapsed, same.duration);
      same.clewedUp = old.clewedUp;
      kept.push(same);
    } else if (old.op === "furl" && old.clewedUp && !plan[old.sail]!.set) {
      // Clewed up already, so the new plan sees it as in: finish stowing it.
      old.reef = plan[old.sail]!.reef;
      kept.push(old);
    }
  }
  h.target = preset;
  h.lanes = {};
  for (const a of [...kept, ...jobs.filter((j) => !kept.includes(j))]) (h.lanes[a.lane] ??= []).push(a);
}

/** Leave these sails as they are: drop any jobs on them from the plan in hand. */
export function leaveSails(h: SailHandling, ids: string[]): void {
  for (const lane of Object.keys(h.lanes)) h.lanes[lane] = h.lanes[lane]!.filter((a) => !ids.includes(a.sail));
}

export function sailPlanDone(h: SailHandling): boolean {
  return Object.values(h.lanes).every((q) => q.length === 0);
}

export function stepSailHandling(h: SailHandling, ship: ShipState, dt: number): CrewEvent[] {
  if (h.target === null) return [];
  const events: CrewEvent[] = [];
  for (const queue of Object.values(h.lanes)) {
    const a = queue[0];
    if (!a) continue;
    const s = ship.sails[a.sail]!;
    if (s.lost) { queue.shift(); continue; }
    a.elapsed += dt;
    if (a.op === "furl" && !a.clewedUp && a.elapsed >= a.duration * CLEW_UP_FRACTION) {
      a.clewedUp = true;
      s.set = false;
    }
    if (a.elapsed >= a.duration) {
      if (a.op === "set") s.set = true;
      if (a.op === "furl") s.set = false;
      s.reef = a.reef;
      queue.shift();
      events.push({ type: "SailHandled", sail: a.sail, op: a.op });
    }
  }
  if (sailPlanDone(h)) {
    events.push({ type: "SailPlanSet", preset: h.target });
    h.target = null;
  }
  return events;
}
