/**
 * Her anchor gear seen from the deck (anchoring.md, A11): each cable hanging from her hawse (or a stern port) on the
 * bearing it leads, into the water toward its anchor; a slipped cable's buoy afloat; the launch laying an anchor out
 * with its hawser paid out astern of her back to the ship, and a pale ring on the water where she was sent. All of it
 * from the captain's frame (`PovFrame.anchors`), which holds what he knows and nothing more.
 */
import * as THREE from "three";
import type { SeenThing } from "../../../src/present/captain-frame.ts";
import type { AnchorSeen } from "../../../src/present/anchors-seen.ts";
import { bodyToScene, yawOf } from "./geometry.ts";
import { buildMarkModel, floatOn, type MarkModel } from "./marks3d.ts";

export interface V3 { x: number; y: number; z: number }

const RAD = Math.PI / 180;
/** The hawse and a stern port stand this high above the water (m). */
const HAWSE_UP = 2.6;
const SEGMENTS = 24;

/**
 * A cable from `from` (scene m) on `bearing` (deg true), `out` m of it in `depth` m of water. Slack, it hangs nearly
 * straight down from the hawse and lies along the bottom to the anchor; `taut` (0 to 1, the strain on it as the
 * master judges it) straightens it, so a cable straining in a gale is seen in the water well ahead of her bow.
 * Scene axes: x east, y up, z south.
 */
export function cablePoints(from: V3, bearing: number, out: number, depth: number, taut = 0): V3[] {
  const run = Math.sqrt(Math.max(0, out * out - depth * depth));
  const ex = Math.sin(bearing * RAD), ez = -Math.cos(bearing * RAD), drop = from.y + depth;
  const k = 0.9 * Math.max(0, Math.min(1, taut));
  return Array.from({ length: SEGMENTS + 1 }, (_, i) => {
    const u = i / SEGMENTS, along = run * u, hang = 1 - (1 - u) ** 4;
    return { x: from.x + ex * along, y: from.y - drop * (k * u + (1 - k) * hang), z: from.z + ez * along };
  });
}

/** A hawser paid out from a boat back to the ship: sagging a fathom below the water between its two ends. */
export function hawserPoints(from: V3, to: V3): V3[] {
  const sag = Math.max(from.y, to.y) + 1.8;
  return Array.from({ length: SEGMENTS + 1 }, (_, i) => {
    const u = i / SEGMENTS;
    return { x: from.x + (to.x - from.x) * u, y: from.y + (to.y - from.y) * u - sag * 4 * u * (1 - u), z: from.z + (to.z - from.z) * u };
  });
}

/** A boat's painter, from our taffrail to her stem: slack between the two, and just touching the water at the most (T289). */
export function painterPoints(from: V3, to: V3): V3[] {
  const sag = Math.max(0, Math.min(1.2, (from.y + to.y) / 2 - 0.05));
  return Array.from({ length: SEGMENTS + 1 }, (_, i) => {
    const u = i / SEGMENTS;
    return { x: from.x + (to.x - from.x) * u, y: from.y + (to.y - from.y) * u - sag * 4 * u * (1 - u), z: from.z + (to.z - from.z) * u };
  });
}

interface Rope { mesh: THREE.Mesh; key: string }

/** The painters' ends stand this high above the water (m): our taffrail, and a boat's stem. */
const TAFFRAIL_UP = 2.6, STEM_UP = 0.6;

/** The gear in the scene, kept from frame to frame and rebuilt only when it moves. */
export class AnchorGear {
  private readonly ropes = new Map<string, Rope>();
  private readonly buoys = new Map<string, MarkModel>();
  private readonly rings = new Map<string, THREE.Mesh>();
  private readonly cableMat = new THREE.MeshLambertMaterial({ color: 0x4a3a26, fog: false });
  private readonly ringMat = new THREE.MeshBasicMaterial({ color: 0xf2efe6, transparent: true, opacity: 0.45, side: THREE.DoubleSide, fog: false });

  constructor(private readonly scene: THREE.Scene) {}

  /**
   * Draw the gear as the frame gives it: `lwl` her length on the waterline (m), `heading` hers, `things` what is in
   * sight (for the launch), `heightAt` the sea's height under a point of the scene.
   */
  update(gear: readonly AnchorSeen[], things: readonly SeenThing[], lwl: number, heading: number, heightAt: (x: number, z: number) => number, lengthOf: (shape: string) => number = () => 7): void {
    const yaw = yawOf(heading), ropes = new Set<string>(), buoys = new Set<string>(), rings = new Set<string>();
    const end = (lead: "bow" | "stern" | undefined): V3 => {
      const [x, y, z] = bodyToScene(((lead === "stern" ? -1 : 1) * lwl) / 2, 0, HAWSE_UP, yaw);
      return { x, y, z };
    };
    for (const g of gear) {
      if ((g.state === "riding" || g.state === "laid-out") && g.bearing !== undefined && g.out !== undefined) {
        const from = end(g.lead);
        this.rope(g.name, `${from.x.toFixed(1)},${from.z.toFixed(1)},${g.bearing.toFixed(1)},${g.out.toFixed(1)},${(g.depth ?? 0).toFixed(1)},${(g.taut ?? 0).toFixed(2)}`,
          () => cablePoints(from, g.bearing!, g.out!, g.depth ?? 0, g.taut ?? 0), 0.09);
        ropes.add(g.name);
      } else if (g.state === "slipped" && g.dx !== undefined && g.dy !== undefined) {
        let b = this.buoys.get(g.name);
        if (!b) { b = buildMarkModel("cask", 0.9); this.scene.add(b.root); this.buoys.set(g.name, b); }
        const x = g.dx, z = -g.dy!, lie = floatOn(heightAt, x, z, 0.6);
        b.root.position.set(x, lie.y, z);
        b.root.rotation.set(lie.rx, 0, lie.rz);
        buoys.add(g.name);
      } else if (g.state === "laying-out") {
        if (g.dx !== undefined && g.dy !== undefined) {
          let r = this.rings.get(g.name);
          if (!r) { r = new THREE.Mesh(new THREE.RingGeometry(3.2, 4, 32).rotateX(-Math.PI / 2), this.ringMat); this.scene.add(r); this.rings.set(g.name, r); }
          r.position.set(g.dx, heightAt(g.dx, -g.dy) + 0.15, -g.dy);
          rings.add(g.name);
        }
        const boat = g.boat ? things.find((t) => t.id === g.boat) : undefined;
        if (boat) {
          const from = end(g.lead), to = { x: boat.dx, y: 0.4, z: -boat.dy };
          this.rope(g.name, `${from.x.toFixed(1)},${from.z.toFixed(1)},${to.x.toFixed(1)},${to.z.toFixed(1)}`, () => hawserPoints(from, to), 0.06);
          ropes.add(g.name);
        }
      }
    }
    // Our boats astern, each on a painter of her own: led side by side from the taffrail, so that one is told from another.
    const towed = things.filter((t) => t.towed);
    towed.forEach((t, i) => {
      const [fx, fy, fz] = bodyToScene(-lwl / 2, (i - (towed.length - 1) / 2) * 0.8, TAFFRAIL_UP, yaw), [bx, by, bz] = bodyToScene(lengthOf(t.shape) / 2, 0, STEM_UP, yawOf(t.heading)), key = `painter-${t.id}`;
      const from = { x: fx, y: fy, z: fz }, to = { x: t.dx + bx, y: by + heightAt(t.dx, -t.dy), z: -t.dy + bz };
      this.rope(key, [from.x, from.z, to.x, to.y, to.z].map((n) => n.toFixed(1)).join(","), () => painterPoints(from, to), 0.035);
      ropes.add(key);
    });
    for (const [k, r] of this.ropes) if (!ropes.has(k)) { this.scene.remove(r.mesh); r.mesh.geometry.dispose(); this.ropes.delete(k); }
    for (const [k, b] of this.buoys) if (!buoys.has(k)) { this.scene.remove(b.root); b.dispose(); this.buoys.delete(k); }
    for (const [k, r] of this.rings) if (!rings.has(k)) { this.scene.remove(r); r.geometry.dispose(); this.rings.delete(k); }
  }

  private rope(name: string, key: string, points: () => V3[], radius: number): void {
    const had = this.ropes.get(name);
    if (had?.key === key) return;
    if (had) { this.scene.remove(had.mesh); had.mesh.geometry.dispose(); }
    const curve = new THREE.CatmullRomCurve3(points().map((p) => new THREE.Vector3(p.x, p.y, p.z)));
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, SEGMENTS * 2, radius, 6, false), this.cableMat);
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    this.ropes.set(name, { mesh, key });
  }
}
