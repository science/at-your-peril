/**
 * The master keeps a damaged ship balanced (docs/design/balance-and-spares.md, B3): the rule is the
 * crew's (`src/crew/balance.ts`); here the world decides, each step and for each ship, whether he takes
 * the steps himself or asks the captain first, and says what he did.
 *
 * - Our ship, with the sails his by the con (`conOf(world).sails === "master"`): he takes each step and
 *   says so. With the sails the captain's he asks: the step is left pending for the officers' finding
 *   `out-of-balance` (officers.ts).
 * - Every other ship's crew takes the steps as our master would with his own sails.
 * - Only steady on a course or by the wind, with no manoeuvre in hand, no speed or station kept (those
 *   keep the helm in balance by their own ladders), no yard laid aback or shivered by order.
 * - Nothing is made or done for a ship that has never been damaged aloft, so a game without damage is
 *   unchanged.
 */
import { createBalance, damageAloft, stepBalance, type BalanceStep } from "../crew/balance.ts";
import { desiredHeading } from "../crew/helmsman.ts";
import { norm180 } from "../core/angles.ts";
import type { Env } from "../sailing/step.ts";
import { TRIM_GROUPS, type ShipClass, type ShipState } from "../ship/types.ts";
import { conOf } from "./con.ts";
import type { GameEvent } from "./types.ts";
import { DT, type Vessel, type World } from "./world.ts";

/** The sails split or carried away on the other side of her pivot from a step: what put her out of balance. */
export function causeOf(cls: ShipClass, ship: ShipState, side: BalanceStep["side"]): string[] {
  const pivot = cls.hull.clrX;
  return cls.sails.filter((s) => (ship.sails[s.id]?.split || ship.sails[s.id]?.lost) && (side === "fore" ? s.ceX < pivot : s.ceX > pivot)).map((s) => s.name);
}

/** Whether she is steady on her course for the purpose: the helm she carries means her balance. */
function steady(v: Vessel): boolean {
  const { crew, ship } = v;
  const order = crew.helm.order;
  if (crew.manoeuvre || crew.underWay || crew.speed || crew.station || crew.task?.kind === "alongside") return false;
  if (order.kind !== "course" && order.kind !== "wind") return false;
  if (v.backing || v.stopping) return false;
  return TRIM_GROUPS.every((g) => ship.trim[g].mode === "auto");
}

/** One step of the master's watch on her balance, before the crew's step. What he says, for our ship. */
export function keepBalance(world: World, v: Vessel, env: Env): GameEvent[] {
  const { crew, ship, cls } = v;
  if (crew.boat || (!crew.balance && !damageAloft(ship))) return [];
  const b = (crew.balance ??= createBalance());
  const mine = v === world.ships[0];
  const ask = mine && conOf(world, v).sails === "captain";
  const twa = norm180(env.wind.dir - desiredHeading(crew.helm.order, env, ship.heading));
  const before = [...b.taken];
  const took = stepBalance(b, { ship, cls, sails: crew.sails, env, dt: DT, t: world.t, steady: steady(v), ask, twa });
  if (!mine) return [];
  if (took) return [{ t: world.t, type: "SailBalanced", significance: 1, data: { role: "master", sail: took.sail, name: took.label, kind: took.kind, side: took.side, reef: took.reef, cause: causeOf(cls, ship, took.side) } }];
  const restored = before.filter((s) => !b.taken.includes(s));
  if (restored.length) return [{ t: world.t, type: "BalanceRestored", significance: 1, data: { role: "master", names: [...new Set(restored.map((s) => s.label))] } }];
  return [];
}

