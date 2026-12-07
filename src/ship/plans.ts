/**
 * Relative sail orders: one step from the sail she has to another of her class's plans.
 *
 * - "Shorten sail" and "make more sail" walk the class's ladder (`sailLadder`), the order in
 *   which a ship of war reduced canvas as the wind rose, after Beaufort's 1806 scale. From a plan
 *   off the ladder, or sails that match no plan, the step is to the nearest plan by canvas that
 *   takes in sail without setting any (shorten), or keeps every sail she has (more).
 * - "Take another reef" and "shake out a reef" change the topsails' reef: to the plan with the
 *   next reef that sets no sail to do it (or takes none in), and otherwise takes in (or sets) least.
 *
 * - Under sails that are no plan on the ladder, with topsails set, "shorten sail" and "make more
 *   sail" are a reef in the topsails or one shaken out, and nothing else (`reefStep`): under
 *   topsails, headsails and spanker the nearest smaller plan is close-reefed topsails, three reefs
 *   and two sails away.
 *
 * Whole plans otherwise: a step that has no plan to go to is refused, with the reason.
 */
import { planSailArea, resolvePreset } from "./ship.ts";
import type { ShipClass } from "./types.ts";

export type SailChange = "less" | "more" | "reef" | "unreef";

/** Every sail's state, by id: a plan resolved, or the sails as they stand. */
export type SailMap = Record<string, { set: boolean; reef: number }>;

export type Refusal = "no-sail" | "all-set" | "no-topsails" | "close-reefed" | "no-reef";
export type NextPlan = { preset: string } | { none: Refusal };

const area = (cls: ShipClass, m: SailMap) =>
  cls.sails.reduce((sum, s) => sum + planSailArea(s, m[s.id]!), 0);

const same = (cls: ShipClass, a: SailMap, b: SailMap) =>
  cls.sails.every((s) => a[s.id]!.set === b[s.id]!.set && (!a[s.id]!.set || a[s.id]!.reef === b[s.id]!.reef));

/** Every sail `inner` sets is set in `outer`, reefed at least as deep. */
const within = (cls: ShipClass, inner: SailMap, outer: SailMap) =>
  cls.sails.every((s) => !inner[s.id]!.set || (outer[s.id]!.set && inner[s.id]!.reef >= outer[s.id]!.reef));

/** The topsails: square sails on the second spar of a mast. */
const isTopsail = (cls: ShipClass, id: string) => {
  const s = cls.sails.find((x) => x.id === id)!;
  return s.kind === "square" && !s.studding && cls.sections.find((x) => x.id === s.section)?.level === 1;
};

/** The topsails' reef (the deepest of those set), or null if none is set. */
function topsailReef(cls: ShipClass, m: SailMap): number | null {
  const reefs = cls.sails.filter((s) => isTopsail(cls, s.id) && m[s.id]!.set).map((s) => m[s.id]!.reef);
  return reefs.length ? Math.max(...reefs) : null;
}

export function nextPlan(cls: ShipClass, now: SailMap, change: SailChange): NextPlan {
  const plans = Object.keys(cls.presets).map((name) => ({ name, map: resolvePreset(cls, name) }));
  const canvas = area(cls, now);
  if (change === "less" || change === "more") {
    const ladder = cls.sailLadder;
    const at = ladder.findIndex((name) => same(cls, resolvePreset(cls, name), now));
    if (change === "less") {
      if (canvas === 0) return { none: "no-sail" };
      if (at >= 0) return at + 1 < ladder.length ? { preset: ladder[at + 1]! } : { none: "no-sail" };
      const smaller = plans.filter((p) => area(cls, p.map) < canvas && within(cls, p.map, now));
      smaller.sort((a, b) => area(cls, b.map) - area(cls, a.map));
      return smaller[0] ? { preset: smaller[0].name } : { none: "no-sail" };
    }
    if (at === 0) return { none: "all-set" };
    if (at > 0) return { preset: ladder[at - 1]! };
    const larger = plans.filter((p) => area(cls, p.map) > canvas && within(cls, now, p.map));
    larger.sort((a, b) => area(cls, a.map) - area(cls, b.map));
    return larger[0] ? { preset: larger[0].name } : { none: "all-set" };
  }
  const reef = topsailReef(cls, now);
  if (reef === null) return { none: "no-topsails" };
  const reefing = change === "reef";
  const fits = plans.filter((p) => {
    const r = topsailReef(cls, p.map);
    if (r === null) return false;
    return reefing ? r > reef && within(cls, p.map, now) : r < reef && within(cls, now, { ...p.map, ...ignoreTopsails(cls, now) });
  });
  if (!fits.length) return { none: reefing ? "close-reefed" : "no-reef" };
  // The next reef: the nearest to hers; then the plan that takes in least (reefing) or sets least (shaking out).
  const step = (p: { map: SailMap }) => Math.abs(topsailReef(cls, p.map)! - reef);
  const sign = reefing ? -1 : 1;
  fits.sort((a, b) => step(a) - step(b) || sign * (area(cls, a.map) - area(cls, b.map)));
  return { preset: fits[0]!.name };
}

/**
 * One step of sail under sails that are no plan on the ladder: the topsails' reef changed by one
 * and every other sail left as it is. `sails` are the topsails to change (each by its own reef),
 * `by` one reef more or one fewer. Null when the ladder has the step (her sails are a plan on it),
 * no topsail is set, or there is no reef left to take or to shake out: the caller then steps by
 * plan (`nextPlan`).
 */
export function reefStep(cls: ShipClass, now: SailMap, change: "less" | "more"): { sails: string[]; by: 1 | -1 } | null {
  if (cls.sailLadder.some((name) => same(cls, resolvePreset(cls, name), now))) return null;
  const topsails = cls.sails.filter((s) => isTopsail(cls, s.id) && now[s.id]!.set);
  const sails = topsails.filter((s) => (change === "less" ? now[s.id]!.reef < s.reefFactors.length - 1 : now[s.id]!.reef > 0)).map((s) => s.id);
  return sails.length ? { sails, by: change === "less" ? 1 : -1 } : null;
}

/** Her topsails as they are, laid over a plan: so "keeps every sail she has" passes over the reef being shaken out. */
function ignoreTopsails(cls: ShipClass, now: SailMap): SailMap {
  return Object.fromEntries(cls.sails.filter((s) => isTopsail(cls, s.id)).map((s) => [s.id, now[s.id]!]));
}
