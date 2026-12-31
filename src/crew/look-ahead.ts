/**
 * The master's eye for where a turn will carry her (ticket T56): a copy of his own ship and helm
 * run ahead under one course of action, in the wind and sea as they are now, to find how near she
 * comes to a point. He knows how his ship turns, how far she shoots up in stays and how wide she
 * goes in wearing; he does not know the gusts to come, so the copy has a steady wind and a stream
 * of chance of its own. The ship, the helm and the world's random stream are never touched.
 */
import * as Maths from "../core/maths.ts";
import type { Pt } from "../core/shapes.ts";
import { Rng } from "../core/rng.ts";
import { stepShip, type Env } from "../sailing/step.ts";
import type { ShipClass, ShipState } from "../ship/types.ts";
import { setHelmOrder, steer, type HelmOrder, type HelmState } from "./helmsman.ts";
import { stepManoeuvre, type ManoeuvreState } from "./manoeuvres.ts";

const DT = 0.5; // s: the world's step
const AHEAD_SEED = 0x5eed; // the copy's own stream of chance (the helmsman's wander, the sea): the same each time

/** A course of action to look ahead along: a manoeuvre begun now (made on the copies), or a helm order kept. */
export type Plan =
  | { kind: "manoeuvre"; begin: (ship: ShipState, helm: HelmState) => ManoeuvreState }
  | { kind: "order"; order: HelmOrder };

export interface Ahead {
  /** Her nearest approach to the point (m), her centre's. */
  nearest: number;
  /** Seconds the manoeuvre took, when it ended within the time looked ahead. */
  turned?: number;
  /** Where she is at the end. */
  at: Pt;
  /** Her track over the ground over the last TRACK_OVER seconds (deg true): what she makes good (T64). */
  track: number;
}

const TRACK_OVER = 30; // s

/**
 * Run her copy ahead for `seconds` under the plan, and say how near she comes to `point` (or the nearest of several). A
 * manoeuvre's copy runs until it is done and then `after` seconds more on the tack it leaves her
 * on, within `seconds` in all.
 */
export function lookAhead(ship: ShipState, helm: HelmState, cls: ShipClass, env: Env, plan: Plan, point: Pt | readonly Pt[], seconds: number, after = seconds): Ahead {
  const s = structuredClone(ship), h = structuredClone(helm);
  const rng = new Rng(AHEAD_SEED);
  const m = plan.kind === "manoeuvre" ? plan.begin(s, h) : undefined;
  if (plan.kind === "order") setHelmOrder(h, plan.order);
  const points: readonly Pt[] = Array.isArray(point) ? point : [point as Pt];
  const near = (x: number, y: number) => points.reduce((m, p) => Math.min(m, Maths.hypot(x - p.x, y - p.y)), Infinity);
  let nearest = near(s.x, s.y), turned: number | undefined;
  let end = seconds;
  const xs: number[] = [], ys: number[] = [];
  for (let t = 0; t < end; t += DT) {
    if (m && turned === undefined) {
      stepManoeuvre(m, s, h, env, DT, cls);
      if (m.done) { turned = t + DT; end = Math.min(seconds, turned + after); }
    }
    steer(h, s, env, DT, rng);
    stepShip(s, cls, env, DT, rng);
    nearest = Math.min(nearest, near(s.x, s.y));
    xs.push(s.x); ys.push(s.y);
  }
  const back = Math.max(0, xs.length - 1 - TRACK_OVER / DT);
  const track = xs.length ? (Maths.atan2(s.x - xs[back]!, s.y - ys[back]!) * 180) / Math.PI : ship.heading;
  return { nearest, at: { x: s.x, y: s.y }, track: (track + 360) % 360, ...(turned !== undefined ? { turned } : {}) };
}
