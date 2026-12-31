/**
 * The guns in a boat of ours (T292; what they are, src/ship/boat-guns.ts): the 12-pounder carronade on its slide in the launch's bow, looking over the stem,
 * and a half-pounder swivel on a post at either rail. Both views of the deck draw them so. And the rounds fired from a boat, each to be shown and heard once.
 */
import * as THREE from "three";
import type { ShipShape } from "../../../src/ship/shape.ts";
import type { PovFrame } from "../../../src/present/captain-frame.ts";
import { box, Kit, post } from "./fittings.ts";
import { halfBreadthAt } from "../../../src/core/shapes.ts";

/** The 12-pounder: her bore, and her length without the pommelion (m): 4.52 inches, and two feet two. */
const BORE = 0.115, LONG = 0.66;
/** A swivel's barrel (m): a half-pounder of three feet. */
const SWIVEL = { long: 0.9, muzzle: 0.03, breech: 0.045, above: 0.22 };

/** A barrel lying fore and aft, muzzle forward. */
function barrel(kit: Kit, x: number, y: number, z: number, long: number, muzzle: number, breech: number): void {
  const g = new THREE.CylinderGeometry(muzzle, breech, long, 12);
  g.rotateZ(-Math.PI / 2);
  kit.add("iron", g, x, y, z);
  kit.add("iron", new THREE.SphereGeometry(breech * 0.75, 8, 6), x - long / 2 - breech * 0.3, y, z);
  const lip = new THREE.TorusGeometry(muzzle * 1.05, muzzle * 0.2, 6, 12);
  lip.rotateY(Math.PI / 2);
  kit.add("iron", lip, x + long / 2, y, z);
}

export function boatGunsKit(h: ShipShape["hull"], guns: { carronade?: true; swivels?: number }): Kit {
  const kit = new Kit();
  if (guns.carronade) {
    // The muzzle at the stem head, and the slide from there aft over the two foremost thwarts, on a bed to raise it to the gunwale.
    const x = h.lwl * 0.44 - LONG / 2, z = h.rail + 0.16;
    box(kit, "darkWood", LONG * 2.2, 0.3, 0.1, x - LONG * 0.45, 0, h.rail - 0.14);
    box(kit, "wood", LONG * 0.8, 0.24, 0.14, x, 0, h.rail - 0.04);
    // Shorter than she is broad at the rail, for her side falls in below it.
    for (const s of [-1, 1]) box(kit, "darkWood", 0.12, 2 * halfBreadthAt(h.outline, x + s * LONG * 0.35) * 0.6, 0.08, x + s * LONG * 0.35, 0, h.rail - 0.22);
    barrel(kit, x, 0, z, LONG, BORE * 0.85, BORE * 1.3);
  }
  for (let i = 0; i < (guns.swivels ?? 0); i++) {
    const x = h.lwl * (0.2 - 0.42 * Math.floor(i / 2)), side = i % 2 ? -1 : 1, y = side * halfBreadthAt(h.outline, x), z = h.rail + SWIVEL.above;
    post(kit, "darkWood", 0.045, x, y, h.rail - 0.15, h.rail + 0.08);
    post(kit, "iron", 0.014, x, y, h.rail + 0.08, z);
    barrel(kit, x + 0.1, y, z, SWIVEL.long, SWIVEL.muzzle, SWIVEL.breech);
  }
  return kit;
}

type Round = NonNullable<PovFrame["boatGuns"]>[number];
/** Those of them not told before. */
export function newRounds(told: Set<string>, now: readonly Round[] | undefined): Round[] {
  const out = (now ?? []).filter((s) => !told.has(`${s.t}:${s.gun}`));
  for (const s of out) told.add(`${s.t}:${s.gun}`);
  return out;
}
