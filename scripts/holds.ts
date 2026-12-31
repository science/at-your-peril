/**
 * How long two brigs stay together once they meet (docs/design/boarding-while-fighting.md, B4): by what fouls of itself, with
 * grapnels thrown, and with a lashing passed too.
 *
 *   npx tsx scripts/holds.ts [--seeds 1-8] [--speeds 1,2,4] [--sail topsails | "bare poles"] [--then keep | part] [--wind 14] [--into albatross] [--by albatross] [-v]
 *
 * One lies stopped, heading north; the other comes in at the speed asked and is let go as they meet. The wind's direction is drawn by the seed.
 * With sail set and `--then keep` both go on steering the course they were on; so one that came in slantwise goes on pressing on the other, and
 * that keeps them together as much as any rope. `--then part`: as they meet each puts her helm over and steers sixty degrees away from the other,
 * which tries the holds. Nobody backs a sail or cuts anything.
 * Together is: something holds them, or a bowsprit lies over the other's rail, or there is less than a metre between the hulls. The grapnels
 * and the lashing are begun as they meet. No service is called.
 */
import { KNOT } from "../src/core/units.ts";
import { norm360 } from "../src/core/angles.ts";
import { setHelmOrder } from "../src/crew/helmsman.ts";
import { Rng } from "../src/core/rng.ts";
import { addVessel, createWorld, stepWorld, type World } from "../src/orders/world.ts";
import { across, gapBetween } from "../src/orders/solids.ts";
import { holdsOf, lash, throwGrapnels } from "../src/orders/holds.ts";
import { bodyToWorld } from "../src/ship/outline.ts";
import { SHIP_CLASSES } from "../src/ship/classes/index.ts";
import type { ShipClass } from "../src/ship/types.ts";
import type { Weatherliness } from "../src/crew/master.ts";

const args = process.argv.slice(2);
const opt = (name: string, or: string) => { const i = args.indexOf(`--${name}`); return i < 0 ? or : args[i + 1] ?? or; };
const [from, to] = opt("seeds", "1-8").split("-").map(Number) as [number, number | undefined];
const seeds = Array.from({ length: (to ?? from) - from + 1 }, (_, i) => from + i), speeds = opt("speeds", "1,2,4").split(",").map(Number);
const cls = (id: string): ShipClass => { const c = Object.values(SHIP_CLASSES).find((x) => x.id === id); if (!c) throw new Error(`no class ${id}`); return c; };
const struck = cls(opt("into", "albatross")), striker = cls(opt("by", "albatross")), sail = opt("sail", "topsails"), then = opt("then", "keep"), wind = Number(opt("wind", "14"));
const MINUTES = [1, 3, 5, 10], WEATHERLY: Weatherliness = { closeHauledTwa: 62, madeGoodTwa: 68 };

const WAYS = [
  { name: "square into her main shrouds", x: -0.45, y: -1, angle: 90 },
  { name: "at sixty degrees into her quarter", x: -0.7, y: -1, angle: 60 },
  { name: "at thirty degrees along her side", x: -0.2, y: -1, angle: 30 },
  { name: "nearly alongside, at ten degrees", x: 0.3, y: -1, angle: 10 },
];
const MEANS = ["what fouls of itself", "grapnels", "grapnels and a lashing"] as const;

interface Run { minutes: number; ends: string[]; kinds: Set<string> }

function run(way: (typeof WAYS)[number], kn: number, seed: number, means: (typeof MEANS)[number]): Run {
  const w: World = createWorld({ cls: struck, name: "Struck", preset: sail, heading: 0, speedKn: 0, wind: { from: Math.floor(new Rng(seed * 7919).next() * 360), kn: wind }, seed, weatherliness: WEATHERLY });
  w.boarding = true;
  const at = bodyToWorld({ x: 0, y: 0, heading: 0 }, (way.x * struck.hull.lwl) / 2, (way.y * struck.hull.beam) / 2), back = bodyToWorld({ x: 0, y: 0, heading: way.angle }, striker.hull.lwl / 2 + 20, 0);
  const us = w.ships[0]!, her = addVessel(w, { id: "striker", cls: striker, name: "Striker", preset: sail, heading: way.angle, speedKn: kn, x: at.x - back.x, y: at.y - back.y, weatherliness: WEATHERLY });
  const kinds = new Set<string>(), ends: string[] = [];
  const pose = { x: us.ship.x, y: us.ship.y };
  let met = -1, last = -1, lashed = false;
  for (let i = 0; i < 2 * 900; i++) {
    // Till they meet the one lies still and the other comes on straight, whatever the wind would do.
    if (met < 0) { Object.assign(us.ship, { ...pose, heading: 0, u: 0, v: 0, r: 0 }); Object.assign(her.ship, { heading: way.angle, u: kn * KNOT, v: 0, r: 0 }); }
    for (const e of stepWorld(w)) {
      if (e.type === "HoldParted") ends.push(`${String(e.data!.kind)} parted`);
      if (e.type === "BlowHarm") for (const h of e.data!.items as { what: string }[]) if (h.what === "bowsprit" || h.what === "shrouds") ends.push(h.what === "bowsprit" ? "bowsprit broke" : "shrouds parted");
    }
    if (met < 0 && (Object.keys(w.solids!.touching).length || w.holds?.list.length)) {
      met = i;
      if (then === "part") { setHelmOrder(us.crew.helm, { kind: "course", heading: 60 }); setHelmOrder(her.crew.helm, { kind: "course", heading: norm360(way.angle - 60) }); }
      if (means !== "what fouls of itself") throwGrapnels(w, us, her);
    }
    if (met < 0) { if (i > 240) break; continue; }
    if (means === "grapnels and a lashing" && !lashed && i % 10 === 0) lashed = lash(w, us, her).ok;
    if (w.holds && !w.holds.work.some((x) => x.what === "lash") && !holdsOf(w, "striker").some((h) => h.kind === "lashing")) lashed = false;
    for (const h of holdsOf(w, "striker")) kinds.add(h.kind);
    if (holdsOf(w, "striker").length || gapBetween(us, her) < 1 || across(w).some((x) => x.bridge)) last = i;
    if (i - last > 60 || i - met >= 1200) break;
  }
  return { minutes: met < 0 ? 0 : (last - met) / 120, ends, kinds };
}

console.log(`A ${striker.id} into a ${struck.id}, ${sail}, wind ${wind} knots, ${then === "part" ? "both steering away as they meet" : "both keeping their courses"}; ${seeds.length} seeds. Still together after ${MINUTES.join(", ")} minutes, in the hundred.`);
for (const kn of speeds) for (const means of MEANS) {
  const all: Run[] = [], lines: string[] = [];
  for (const way of WAYS) {
    const runs = seeds.map((s) => run(way, kn, s, means));
    all.push(...runs);
    lines.push(`      ${way.name}: ${MINUTES.map((m) => Math.round((100 * runs.filter((r) => r.minutes >= m - 0.02).length) / runs.length)).join(", ")}`);
  }
  const count = new Map<string, number>();
  for (const r of all) for (const x of [...[...r.kinds].map((k) => `had ${k}`), ...new Set(r.ends)]) count.set(x, (count.get(x) ?? 0) + 1);
  console.log(`  ${kn} kn, ${means}: ${MINUTES.map((m) => Math.round((100 * all.filter((r) => r.minutes >= m - 0.02).length) / all.length)).join(", ")}   (${[...count].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}/${all.length}`).join("; ")})`);
  if (args.includes("-v")) for (const l of lines) console.log(l);
}
