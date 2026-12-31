/**
 * A damaged ship on trial (docs/design/balance-and-spares.md, B1): sails taken out of action without a
 * gun fired, and the ship steered on a course by her helmsman, to see what she can still do.
 *
 * Her figures are the last few minutes of a steady run: her speed, the ground she makes toward the wind
 * (VMG, leeway counted, from where she has got to), the helm she carries, and whether she held the
 * course at all. Lee helm is counted positive: the rudder turning her toward the wind, against her
 * falling off, as too much sail forward makes her carry. Nothing here is run during play.
 */
import * as Maths from "../core/maths.ts";
import { norm180, toRad } from "../core/angles.ts";
import { Rng } from "../core/rng.ts";
import { knots, toKnots } from "../core/units.ts";
import { createHelm, steer } from "../crew/helmsman.ts";
import { stepSailHandling } from "../crew/sail-handling.ts";
import { createBalance, stepBalance, type BalanceState } from "../crew/balance.ts";
import { createSailHandling } from "../crew/sail-handling.ts";
import { stepShip } from "../sailing/step.ts";
import { createShip } from "../ship/ship.ts";
import type { ShipClass, ShipState } from "../ship/types.ts";
import { probableWaveHeight } from "../weather/beaufort.ts";

/** Take these sails out of action: split, as a ball leaves a sail shot through, or carried away (`lost`) with its spar. */
export function outOfAction(ship: ShipState, ids: readonly string[], how: "split" | "lost" = "split"): void {
  for (const id of ids) {
    const s = ship.sails[id];
    if (!s) throw new Error(`no sail ${id} in this ship`);
    if (how === "lost") ship.sails[id] = { ...s, lost: true, stage: "furled" };
    else ship.sails[id] = { ...s, split: true, letFly: true };
  }
}

export interface DamagedTrial {
  preset: string;
  /** The sails out of action. */
  out: readonly string[];
  /** True wind angle (deg); positive with the wind on the starboard side. */
  twa: number;
  windKn: number;
  /** How the sails are put out of action. */
  how?: "split" | "lost";
  /** The master trims her for balance as she goes (crew/balance.ts). */
  balance?: boolean;
  /** Seconds sailed undamaged and settled on her course before the sails go (120). */
  settle?: number;
  /** Seconds sailed after, and the last seconds averaged. */
  seconds?: number;
  average?: number;
}

export interface DamagedResult {
  twa: number;
  speedKn: number;
  /** Ground made toward the wind (kn), leeway counted. */
  vmgKn: number;
  /** Degrees of rudder, positive turning her toward the wind (lee helm), averaged. */
  leeHelm: number;
  /** She stayed within five degrees of her course. */
  held: boolean;
  /** What the master took in for balance, in order. */
  balanced: string[];
}

const DT = 0.5;
/** Off her course by more than this (deg, mean over the average): she did not hold it. */
const OFF_COURSE = 5;

/** Steer her on the course with these sails out of action, and measure what she does. */
export function measureDamaged(cls: ShipClass, trial: DamagedTrial): DamagedResult {
  const env = { wind: { dir: trial.twa, speed: knots(trial.windKn) }, waveHeight: probableWaveHeight(trial.windKn), current: { east: 0, north: 0 } };
  const ship = createShip(cls, { name: "trial", preset: trial.preset, heading: 0, speed: knots(3) });
  const helm = createHelm({ kind: "course", heading: 0 });
  const sails = createSailHandling();
  const balance: BalanceState | null = trial.balance ? createBalance() : null;
  const rng = new Rng(1);
  const seconds = trial.seconds ?? (trial.balance ? 1500 : 900), average = trial.average ?? 240;
  const side = trial.twa >= 0 ? 1 : -1;
  let n = 0, speed = 0, rudder = 0, off = 0, x0 = 0, y0 = 0;
  const settle = trial.settle ?? 120;
  for (let t = 0; t < settle; t += DT) {
    steer(helm, ship, env, DT, rng);
    stepShip(ship, cls, env, DT, rng);
  }
  outOfAction(ship, trial.out, trial.how);
  for (let t = 0; t < seconds; t += DT) {
    if (balance) stepBalance(balance, { ship, cls, sails, env, dt: DT, steady: true, t, twa: trial.twa });
    stepSailHandling(sails, ship, DT);
    steer(helm, ship, env, DT, rng);
    stepShip(ship, cls, env, DT, rng);
    if (t >= seconds - average) {
      if (n === 0) { x0 = ship.x; y0 = ship.y; }
      n++;
      speed += toKnots(ship.u);
      rudder += ship.rudder * side;
      off += Math.abs(norm180(ship.heading));
    }
  }
  const vmg = ((ship.x - x0) * Maths.sin(toRad(trial.twa)) + (ship.y - y0) * Maths.cos(toRad(trial.twa))) / (n * DT);
  return { twa: trial.twa, speedKn: speed / n, vmgKn: toKnots(vmg), leeHelm: rudder / n, held: off / n < OFF_COURSE, balanced: balance ? balance.taken.map((s) => s.label) : [] };
}

/** A damage case: a name, and the sails out of action. */
export interface DamageCase { name: string; out: string[] }

/**
 * The damage cases a class is tried with (B2's matrix), from where her sails stand: her largest after
 * sail split; her head sails split; her foremost topsail and largest head sail split; her courses and
 * her after sail split (the *Pelican*'s day); and for a vessel of lugs, each lug in turn.
 */
export function damageCases(cls: ShipClass): DamageCase[] {
  const pivot = cls.hull.clrX;
  const level = (id: string) => cls.sections.find((x) => x.id === cls.sails.find((s) => s.id === id)?.section)?.level ?? 0;
  const after = cls.sails.filter((s) => s.kind === "fore-aft" && s.mast !== "bowsprit" && s.ceX < pivot).sort((a, b) => b.area - a.area)[0];
  const head = cls.sails.filter((s) => s.mast === "bowsprit");
  const square = cls.sails.filter((s) => s.kind === "square" && !s.studding);
  const foremost = square.length ? square.reduce((a, b) => (b.ceX > a.ceX ? b : a)).mast : null;
  const out: DamageCase[] = [];
  if (after) out.push({ name: `${after.name} split`, out: [after.id] });
  if (head.length) out.push({ name: "head sails split", out: head.map((s) => s.id) });
  const topsail = square.find((s) => s.mast === foremost && level(s.id) === 1);
  const jib = [...head].sort((a, b) => b.area - a.area)[0];
  if (topsail && jib) out.push({ name: `${topsail.name} and ${jib.name} split`, out: [topsail.id, jib.id] });
  const courses = square.filter((s) => level(s.id) === 0);
  if (courses.length && after) out.push({ name: `courses and ${after.name} split`, out: [...courses.map((s) => s.id), after.id] });
  if (!square.length) for (const s of cls.sails.filter((x) => x.kind === "fore-aft" && x.mast !== "bowsprit" && /lug$/.test(x.id))) out.push({ name: `${s.name} split`, out: [s.id] });
  return out.filter((c, i) => out.findIndex((d) => d.out.join() === c.out.join()) === i);
}
