/**
 * Issuing orders: the captain's intent becomes work for the sailing master and crew.
 * A helm or manoeuvre order replaces the one in force; a sail order runs alongside it.
 * "Belay" cancels the order in force and steadies her on her present heading.
 */
import { norm180, toRad } from "../core/angles.ts";
import { NAUTICAL_MILE, toKnots } from "../core/units.ts";
import type { ShipClass } from "../ship/types.ts";
import { bestUpwind, measurePolar } from "../trials/sea-trials.ts";
import { beatTo, makeSail, orderHelm, orderManoeuvre, type Weatherliness } from "../crew/master.ts";
import { TRIM_GROUPS } from "../ship/types.ts";
import { envOf, type World } from "./world.ts";
import type { Order, OrderSpec } from "./types.ts";

export function issueOrder(world: World, spec: OrderSpec): Order {
  const order: Order = { id: world.nextOrderId++, spec, issuedAt: world.t, status: "active" };
  const { crew, ship } = world;
  const env = envOf(world);
  if (spec.kind === "make-sail") {
    if (world.sailOrder) world.sailOrder.status = "belayed";
    world.sailOrder = order;
    makeSail(crew, ship, world.cls, spec.preset, toKnots(env.wind.speed));
    return order;
  }
  if (world.order) world.order.status = "belayed";
  world.order = order;
  world.watch.steadyFor = 0;
  const close = crew.weatherliness.closeHauledTwa;
  const side = norm180(env.wind.dir - ship.heading) >= 0 ? 1 : -1;
  // A helm order ends any manoeuvre (hove to included): the yards go back to normal trimming.
  if (crew.manoeuvre && spec.kind !== "tack" && spec.kind !== "wear" && spec.kind !== "heave-to") {
    for (const g of TRIM_GROUPS) ship.trim[g].mode = "auto";
  }
  switch (spec.kind) {
    case "steer":
      orderHelm(crew, { kind: "course", heading: spec.heading });
      break;
    case "full-and-by": {
      const s = spec.tack === "starboard" ? 1 : spec.tack === "larboard" ? -1 : side;
      orderHelm(crew, { kind: "wind", twa: s * close });
      break;
    }
    case "tack":
    case "wear":
    case "heave-to":
      crew.task = null;
      orderManoeuvre(crew, ship, env, spec.kind);
      break;
    case "beat-to": {
      const d = spec.distanceNm * NAUTICAL_MILE;
      const b = toRad(spec.bearing);
      crew.manoeuvre = null;
      beatTo(crew, { x: ship.x + d * Math.sin(b), y: ship.y + d * Math.cos(b) });
      break;
    }
  }
  return order;
}

/** Belay the order in force: cancel it and steady her on her present heading. */
export function belay(world: World): Order | null {
  const o = world.order;
  if (o) o.status = "belayed";
  world.order = null;
  for (const g of TRIM_GROUPS) world.ship.trim[g].mode = "auto";
  orderHelm(world.crew, { kind: "course", heading: world.ship.heading });
  return o;
}

const cache = new Map<string, Weatherliness>();

/** How close she lies and what she makes good, from a slice of her polar (memoised). */
export function estimateWeatherliness(cls: ShipClass, preset: string, windKn: number): Weatherliness {
  const key = `${cls.id}|${preset}|${Math.round(windKn)}`;
  let w = cache.get(key);
  if (!w) {
    const twas = [50.625, 56.25, 61.875, 67.5, 73.125, 78.75, 84.375];
    const best = bestUpwind(measurePolar(cls, { windKn, preset, twas }));
    w = { closeHauledTwa: best.twa, madeGoodTwa: best.madeGoodAngle };
    cache.set(key, w);
  }
  return w;
}
