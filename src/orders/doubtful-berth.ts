/**
 * The anchor about to be let go at a place that the lead says she is not at (played 2027-01-02: twenty-eight fathoms by the deep-sea lead where the chart gave nine, and the
 * anchor down in the same minute, a mile and a quarter short of the berth). The master says what he has, once, and asks: to anchor here, or to stand on by the lead. The user's
 * rulings: "we never punish the captain badly with false information", and "obey, and warn once". The order repeated is obeyed.
 */
import { norm180, norm360 } from "../core/angles.ts";
import { tideHeight } from "../coast/coast.ts";
import { FATHOM } from "../ship/ground-tackle.ts";
import { easySail, isSet } from "../ship/ship.ts";
import type { ComingTo } from "./anchors.ts";
import { lieIn, meansToLieOut } from "./channel-lie-outside.ts";
import { reckonedOf } from "./dead-reckoning.ts";
import { noticed } from "./findings.ts";
import { LINE_FATHOMS } from "./lead.ts";
import type { ReplyKind, Seen } from "./officers.ts";
import { issueOrder } from "./orders.ts";
import { chartDepth } from "./pilotage.ts";
import { ours, type Vessel, type World } from "./world.ts";

/** The last cast and the chart where he reckoned it taken differ by so much (fathoms), and she is not there. ESTIMATE: more than three cables' error makes on these coasts. */
const AGAINST = 3;
/** A cast this old (s) says nothing of where she is now. */
const CAST_WITHIN = 600;

/** What the lead gives (fathoms, null for no bottom with the hand line), and the chart there with the tide on it. */
export interface Against { got: number | null; chart: number }

/** What the last cast, no older than `within` (s), has against his reckoning; "agrees" with nothing against it; null with no such cast. */
export function castAgainst(world: World, within = CAST_WITHIN): Against | "agrees" | null {
  const casts = (ours(world).casts ?? []).filter((x) => x.reckoned && world.t - x.t <= within), last = casts.at(-1);
  // No bottom with the hand line, and the deep-sea lead has had it since she came there: that depth is what he knows.
  const c = last?.fathoms === null ? casts.filter((x) => x.fathoms !== null && x.fathoms >= LINE_FATHOMS && last.t - x.t <= CAST_WITHIN).at(-1) ?? last : last;
  if (!c?.reckoned || !world.reckoned) return null;
  const chart = (chartDepth(world, c.reckoned) + tideHeight(world, c.t, c)) / FATHOM;
  const out = c.fathoms === null ? LINE_FATHOMS - chart : Math.abs(c.fathoms - chart);
  return out >= AGAINST ? { got: c.fathoms, chart: Math.round(chart) } : "agrees";
}
/** The last thing that the lead had to say was against the master's place for her, and nothing has put it right. */
export function stillAgainst(world: World): boolean { const a = castAgainst(world, Infinity); return !!a && a !== "agrees"; }

/** She is brought to where his reckoning has a place, and not simply where she lies. */
const byReckoning = (world: World, c: ComingTo): boolean => !!c.place || !!c.berth || meansToLieOut(world);

/** Her way off and the anchor ready: whether he waits before he lets go, for a cast on its way down or for the captain's answer. */
export function waitsToLetGo(world: World, v: Vessel, c: ComingTo): boolean {
  if (v !== ours(world) || !world.officers.enabled || world.forecast || c.anyway || !byReckoning(world, c)) return false;
  if (v.deepSea) return true;
  const now = castAgainst(world);
  if (now === "agrees" || (!now && !c.against)) { delete c.against; return false; }
  if (now) c.against = now;
  // Asked, and passed over by the captain: the order that he gave stands.
  if (world.officers.inquiry?.kind === "doubtful-berth") c.asked = true;
  else if (c.asked) { c.anyway = true; return false; }
  return true;
}

/** The master's question. */
export function berthChecks(world: World): Seen[] {
  const c = ours(world).comingTo, a = c?.against;
  if (!c || !a || c.anyway) return [];
  const seek = looksFor(world, c);
  return [noticed("doubtful-berth", { grace: 0, matter: `doubtful berth ${c.at}`, facts: { ...(a.got === null ? {} : { got: String(a.got) }), chart: String(a.chart), seek: String(seek), ...(a.got !== null && a.got < seek ? { inshore: "yes" } : {}) }, proposal: { kind: "anchor", deck: { kind: "anchor", what: "come-to" } } })];
}

/** An order for the anchor while he asks, or a yes: it is let go where she lies. Whether that is what was asked. */
export function anchorsAnyway(world: World): boolean {
  const c = ours(world).comingTo;
  if (!c?.against || c.anyway) return false;
  c.anyway = true;
  return true;
}

/** The water he looks for by the lead (fathoms): what the chart gives at the berth she was brought to, whatever the lead has moved her by since, and no less than she can lie in at low water. */
const looksFor = (world: World, c: ComingTo): number => (meansToLieOut(world) ? lieIn(world) : Math.max(c.sought ?? 0, lieIn(world)));
/** What the chart gives now where he has her, with the tide (fathoms): kept as he begins to bring her up. */
export const soughtHere = (world: World): number => Math.round((chartDepth(world, reckonedOf(world)) + tideHeight(world, world.t, ours(world).ship)) / FATHOM);

/** His answer to the question, when it is not yes: no, and she stands on by the lead (off, if she is in too little) till it gives that water. Any other leaves his order as it was. */
export function answeredBerth(world: World, asked: { kind: string }, answer: ReplyKind): void {
  const v = ours(world), c = v.comingTo;
  if (asked.kind !== "doubtful-berth" || !c?.against || answer === "yes") return;
  c.anyway = true;
  if (answer !== "no") return;
  const depth = looksFor(world, c) * FATHOM, inshore = c.against.got !== null && c.against.got < depth / FATHOM;
  // The way she came in to the place, or back from it, as near as she will lie.
  const want = norm360((c.course ?? v.ship.heading) + (inshore ? 180 : 0)), wind = norm360(world.wind.meanDir + world.wind.veer), close = v.crew.weatherliness.closeHauledTwa, off = norm180(want - wind);
  const heading = Math.round(Math.abs(off) >= close ? want : norm360(wind + (off < 0 ? -close : close)));
  Object.assign(c, { phase: "standing-on", depth, side: inshore ? -1 : 1 });
  for (const k of ["berth", "hove", "aback", "wayOn"] as const) delete c[k];
  if (!Object.values(v.ship.sails).some(isSet)) issueOrder(world, { kind: "make-sail", preset: easySail(v.cls), own: true }, v);
  issueOrder(world, { kind: "steer", heading }, v);
  c.since = world.nextOrderId;
}
