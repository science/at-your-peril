/**
 * What the guns do from a cable down to no range at all (docs/design/boarding-while-fighting.md, B5): one broadside of a brig-sloop into another, held as they lie, by the shot
 * and by how the two lie. How many guns bear, how many balls strike, and the men, guns and leaks it costs.
 *
 *   scripts/gate.sh --mb 500 --cores 1 --label "guns close" -- npx tsx scripts/guns-close.ts [--seeds 30] [--boarding]
 */
import { fireBroadside, setGunTarget } from "../src/orders/firing.ts";
import { drawAndLoad, runOut } from "../src/orders/guns.ts";
import { beatToQuarters, clearingTime } from "../src/orders/quarters.ts";
import { rulingsOf } from "../src/orders/rulings.ts";
import { addVessel, createWorld, ours, stepWorld, type World } from "../src/orders/world.ts";
import { ALBATROSS } from "../src/ship/classes/albatross.ts";
import type { ShotKind } from "../src/ship/guns.ts";
import { estimateWeatherliness } from "../src/orders/orders.ts";

const i = process.argv.indexOf("--seeds"), seeds = i < 0 ? 30 : Number(process.argv[i + 1]);
const lie = estimateWeatherliness(ALBATROSS, ALBATROSS.sailLadder[0]!, 12);
const L = ALBATROSS.hull.lwl, B = ALBATROSS.hull.beam;
/** Where she lies from us (m ahead, m to starboard) and her head from ours, with so much water between. */
const LIES: Record<string, (gap: number) => { x: number; y: number; dh: number }> = {
  "side by side": (g) => ({ x: 0, y: B + g, dh: 0 }),
  "a third ahead, side to side": (g) => ({ x: L / 3, y: B + g, dh: 0 }),
};
function hold(w: World, at: { x: number; y: number; dh: number }): void {
  const me = ours(w).ship, v = w.ships[1]!.ship, h = (me.heading * Math.PI) / 180;
  me.heading = 20; v.heading = 20 + at.dh;
  v.x = me.x + at.x * Math.sin(h) + at.y * Math.cos(h); v.y = me.y + at.x * Math.cos(h) - at.y * Math.sin(h);
  me.u = v.u = 0; me.v = v.v = 0;
}
for (const [name, lies] of Object.entries(LIES)) for (const shot of ["round", "grape"] as ShotKind[]) for (const gap of [0.5, 5, 30, 90, 185]) {
  let guns = 0, hits = 0, men = 0, off = 0, leaks = 0;
  for (let seed = 1; seed <= seeds; seed++) {
    const w = createWorld({ cls: ALBATROSS, name: "Pelican", preset: "topsails", heading: 20, speedKn: 0, wind: { from: 300, kn: 12 }, seed, weatherliness: lie });
    const v = addVessel(w, { id: "hermine", cls: ALBATROSS, name: "Hermine", preset: "topsails", heading: 20, speedKn: 0, x: 5000, y: 0, weatherliness: lie });
    v.nation = "french"; w.damage = "real"; if (process.argv.includes("--boarding")) w.boarding = true; w.officers.enabled = false;
    beatToQuarters(w); beatToQuarters(w, v);
    for (let t = 0; t < 2 * (clearingTime(w, ours(w)) + 2); t++) stepWorld(w);
    drawAndLoad(w, shot, "starboard");
    for (let t = 0; t < 240; t++) stepWorld(w);
    runOut(w, "starboard"); setGunTarget(w, "hermine");
    for (let t = 0; t < 120; t++) stepWorld(w);
    fireBroadside(w, "starboard");
    for (let t = 0; t < 40; t++) { hold(w, lies(gap)); for (const e of stepWorld(w)) { if (e.type === "ShotsFired") guns += Number(e.data?.guns); if (e.type === "ShotStruck") hits++; } }
    const r = rulingsOf(v);
    men += Object.values(r.out).reduce((n, x) => n + x, 0); off += r.dismounted.length; leaks += r.leaks;
  }
  const av = (x: number) => (x / seeds).toFixed(1).padStart(5);
  console.log(`${name.padEnd(36)} ${shot.padEnd(6)} ${String(gap).padStart(5)} m: ${av(guns)} guns fired, ${av(hits)} strikes told, ${av(men)} men, ${av(off)} guns off their carriages, ${av(leaks)} leaks`);
}
