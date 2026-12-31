/**
 * Two brigs run together, measured (docs/design/boarding-while-fighting.md, B3): what way each loses, how each is turned, the
 * energy lost in blows (what shrouds take up is not in it) against the plan's figures, and what is broken.
 *
 *   npx tsx scripts/collide.ts [--seeds 1-20] [--into albatross] [--by albatross] [--speeds 1,2,3,4]
 *
 * One ship lies stopped, heading north, and the other comes in under bare poles in a light air, her stem set at the same place of
 * the other's side each time, at an angle between their heads: 90 square into her, 30 nearly alongside, 0 up her stern. The plan's
 * figure is for two of 400 tonnes meeting straight: half their common mass by the square of the speed. The seeds change only
 * the strength of what is struck. No service is called; it takes some seconds.
 */
import { KNOT } from "../src/core/units.ts";
import { norm180 } from "../src/core/angles.ts";
import { addVessel, createWorld, stepWorld, type World } from "../src/orders/world.ts";
import { across, touching, type HarmItem } from "../src/orders/solids.ts";
import { bodyToWorld } from "../src/ship/outline.ts";
import { SHIP_CLASSES } from "../src/ship/classes/index.ts";
import type { ShipClass } from "../src/ship/types.ts";
import type { Weatherliness } from "../src/crew/master.ts";

const args = process.argv.slice(2);
const opt = (name: string, or: string) => { const i = args.indexOf(`--${name}`); return i < 0 ? or : args[i + 1] ?? or; };
const [from, to] = opt("seeds", "1-20").split("-").map(Number) as [number, number | undefined];
const seeds = Array.from({ length: (to ?? from) - from + 1 }, (_, i) => from + i);
const cls = (id: string): ShipClass => { const c = Object.values(SHIP_CLASSES).find((x) => x.id === id); if (!c) throw new Error(`no class ${id}: ${Object.values(SHIP_CLASSES).map((x) => x.id).join(", ")}`); return c; };
const struck = cls(opt("into", "albatross")), striker = cls(opt("by", "albatross"));
const speeds = opt("speeds", "1,2,3,4").split(",").map(Number);

/** Where on the struck ship the other's stem is set, as shares of her half length and half beam, and the angle between their heads. */
const WAYS = [
  { name: "square into her side, abreast the main chains", x: -0.45, y: -1, angle: 90 },
  { name: "at sixty degrees into her quarter", x: -0.7, y: -1, angle: 60 },
  { name: "at thirty degrees along her side", x: -0.2, y: -1, angle: 30 },
  { name: "straight up her stern", x: -1, y: 0, angle: 0 },
];

/** A bowsprit in the shrouds brings her up over some ten seconds, and may then lie there: so long after they meet (s). */
const AFTER = 45;

interface Run { kn: number; hersAfter: number; oursAfter: number; hersTurned: number; oursTurned: number; joules: number; harm: string[]; across: string }

function run(way: (typeof WAYS)[number], kn: number, seed: number): Run {
  const w: World = createWorld({ cls: struck, name: "Struck", preset: "bare poles", heading: 0, speedKn: 0, wind: { from: 180, kn: 2 }, seed, weatherliness: {} as Weatherliness });
  w.boarding = true;
  const { lwl, beam } = striker.hull, at = bodyToWorld({ x: 0, y: 0, heading: 0 }, (way.x * struck.hull.lwl) / 2, (way.y * struck.hull.beam) / 2);
  const back = bodyToWorld({ x: 0, y: 0, heading: way.angle }, lwl / 2 + 22, 0);
  void beam;
  // The way she loses in coming up is made up, so that she strikes at about the speed asked.
  addVessel(w, { id: "striker", cls: striker, name: "Striker", preset: "bare poles", heading: way.angle, speedKn: kn, x: at.x - back.x, y: at.y - back.y, weatherliness: {} as Weatherliness });
  const us = w.ships[0]!, her = w.ships[1]!, harm: string[] = [];
  let met = 0;
  for (let i = 0; i < 2 * 120; i++) {
    if (!met) her.ship.u = kn * KNOT;
    for (const e of stepWorld(w)) if (e.type === "BlowHarm") for (const h of e.data!.items as HarmItem[]) harm.push(`${h.ship === us.id ? "hers struck" : "striker"}: ${h.mast ? `${h.mast} ` : ""}${h.what}${h.sprung ? " sprung" : ""}`);
    if (!met && (Object.keys(w.solids!.lost).length || w.holds?.list.length)) met = i + 1;
    if (met && i > met + 2 * AFTER) break;
  }
  const speed = (v: typeof us) => Math.hypot(v.ship.u, v.ship.v) / KNOT, over = across(w).map((x) => `${x.spar} over her ${x.enters.place}${x.against ? `, in the ${x.against} shrouds` : ""}`);
  return {
    kn, hersAfter: speed(her), oursAfter: speed(us), hersTurned: norm180(her.ship.heading - way.angle), oursTurned: norm180(us.ship.heading),
    joules: Object.values(w.solids!.lost).reduce((a, b) => a + b, 0), harm, across: [touching(w).length ? "still touching" : "clear", ...over].join("; "),
  };
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const m1 = struck.hull.displacement, m2 = striker.hull.displacement, common = (m1 * m2) / (m1 + m2);
console.log(`A ${striker.id} (${Math.round(m2 / 1000)} t) into a ${struck.id} (${Math.round(m1 / 1000)} t) lying stopped; ${seeds.length} seeds. Way and turn ${AFTER} seconds after they met.`);
for (const way of WAYS) {
  console.log(`\n${way.name}:`);
  for (const kn of speeds) {
    const runs = seeds.map((s) => run(way, kn, s)), count = new Map<string, number>();
    for (const r of runs) for (const h of new Set(r.harm)) count.set(h, (count.get(h) ?? 0) + 1);
    const f = (g: (r: Run) => number, d = 1) => mean(runs.map(g)).toFixed(d);
    console.log(`  ${kn} kn: ${f((r) => r.joules / 1000, 0)} kJ lost in blows (the plan's, met straight: ${((common * (kn * KNOT) ** 2) / 2 / 1000).toFixed(0)}); the striker left with ${f((r) => r.hersAfter)} kn, turned ${f((r) => r.hersTurned, 0)} deg; the other given ${f((r) => r.oursAfter)} kn, turned ${f((r) => r.oursTurned, 0)} deg; ${runs[0]!.across}`);
    const list = [...count].sort((a, b) => b[1] - a[1]).map(([h, n]) => `${h} ${n}/${runs.length}`);
    console.log(`        ${list.length ? list.join(", ") : "nothing broken"}`);
  }
}
