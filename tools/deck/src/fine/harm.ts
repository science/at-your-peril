/**
 * Harm that shows (docs/design/the-naval-view.md), from the captain's frame and nothing else. The frame shows each strike of a ball that he
 * can see: where, how high, and what it struck. The holes in a hull are the page's own (holes.ts). Here the rest is kept in the struck
 * ship's own axes: canvas holed, a mast wounded, rope parted, the deck scored. The frame says nothing yet of repairs, so a rope's end is
 * left flying ten minutes, as long as the boatswain might be about it, and a hole in a sail or a wound in a spar stays.
 */
import * as THREE from "three";
import { stands } from "./wreck.ts";
import type { ShipShape } from "../../../../src/ship/shape.ts";
import type { HullAt, Strike } from "../holes.ts";
import { sheerAt } from "../rail.ts";
import { mastAt, shroudsBy } from "../rigging.ts";
import { sideAt, type ShipModel } from "../ship3d.ts";

type Part = "sail" | "rigging" | "mast" | "deck";
const PARTS = new Set<string>(["sail", "rigging", "mast", "deck"]);
/** A strike in her own axes: m forward of midships, to starboard, above the water; when (s); and a number to draw it by. */
export interface Blow { part: Part; x: number; y: number; z: number; t: number; seed: number }
const FRESH = 1.5, SAME_M = 1.2, MOST = 48, FLYING_S = 600;

export class HarmBook {
  private readonly blows = new Map<string, Blow[]>();
  private seen: { t: number; x: number; y: number; z: number }[] = [];

  see(t: number, falls: readonly Strike[], own: Omit<HullAt, "dx" | "dy"> & { east: number; north: number }, others: readonly (HullAt & { id: string })[]): void {
    this.seen = this.seen.filter((s) => t - s.t < 2 * FRESH);
    for (const f of falls) {
      if (f.kind !== "strike" || !f.part || !PARTS.has(f.part) || f.z === undefined || f.age > FRESH) continue;
      const at = { t: t - f.age, x: f.dx + own.east, y: f.dy + own.north, z: f.z };
      if (this.seen.some((s) => Math.abs(s.t - at.t) < 0.3 && Math.hypot(s.x - at.x, s.y - at.y, s.z - at.z) < SAME_M)) continue;
      this.seen.push(at);
      const hit = [{ id: "own", dx: 0, dy: 0, ...own }, ...others].map((s) => ({ s, d: Math.hypot(f.dx - s.dx, f.dy - s.dy) })).filter(({ s, d }) => d < s.lwl * 0.5 + 9).sort((a, b) => a.d - b.d)[0]?.s;
      if (!hit) continue;
      const h = (hit.heading * Math.PI) / 180, ex = f.dx - hit.dx, ey = f.dy - hit.dy, list = this.blows.get(hit.id) ?? [];
      if (list.length >= MOST) continue;
      list.push({ part: f.part as Part, x: ex * Math.sin(h) + ey * Math.cos(h), y: ex * Math.cos(h) - ey * Math.sin(h), z: f.z, t: at.t, seed: Math.abs(Math.round(at.t * 10) * 37 + Math.round(f.z * 100)) % 9973 });
      this.blows.set(hit.id, list);
    }
  }
  of(id: string): readonly Blow[] { return this.blows.get(id) ?? []; }
  clear(): void { this.blows.clear(); this.seen = []; }
}

/** The cloth nearest to where a ball passed, of the sails set, and where on it (0 to 1 across and down); null if it passed wide of all. */
export function nearestCloth(b: { x: number; y: number; z: number }, sails: readonly THREE.BufferGeometry[]): { sail: number; u: number; v: number } | null {
  let best: { sail: number; u: number; v: number } | null = null, near = 3.5;
  sails.forEach((g, sail) => {
    const p = g.getAttribute("position"), on = g.getAttribute("aSail");
    for (let i = 0; i < p.count; i++) {
      const d = Math.hypot(p.getX(i) - b.x, p.getY(i) - b.z, p.getZ(i) - b.y);
      if (d < near) { near = d; best = { sail, u: on.getX(i), v: on.getY(i) }; }
    }
  });
  return best;
}

const chance = (seed: number) => { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

/**
 * Raw splinters standing about a hole: `n` of them in a ring `wide` across, leaning out along `out`, up to `long`. Most are short; one in five hangs by the
 * grain, broken over and down. `close`: lying along the wood, as on a mast, and not standing out to its sides. Each its own shade, darker at the tip.
 */
export interface Splintered { at: THREE.Vector3; out: THREE.Vector3; /** The run of the grain, if they lie along it. */ grain?: THREE.Vector3; n: number; long: number; wide: number; seed: number; close?: boolean }
export function splinters(all: readonly Splintered[]): THREE.BufferGeometry {
  const pos: number[] = [], col: number[] = [];
  for (const s of all) {
    const r = chance(s.seed + 1), grain = s.grain ?? new THREE.Vector3(1, 0, 0), up = new THREE.Vector3().crossVectors(s.out, grain).normalize(), flat = s.out.y > 0.5;
    for (let i = 0; i < s.n; i++) {
      const a = r() * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), root = s.at.clone().addScaledVector(grain, ca * s.wide * (0.7 + 0.8 * r())).addScaledVector(up, sa * s.wide * (0.5 + 0.35 * r()));
      // Wood breaks along its grain: the longest lie nearly along the plank.
      const way = grain.clone().multiplyScalar(Math.sign(ca || 1) * (0.5 + 1.1 * Math.abs(ca))).addScaledVector(up, sa * (s.close ? 0.08 : 0.35)).addScaledVector(s.out, s.close ? 0.05 + 0.28 * r() ** 2 : 0.22 + 1.0 * r() ** 1.4).normalize();
      const l = s.long * (0.18 + 0.82 * r() ** 2.6), w = Math.min(0.022, 0.006 + 0.09 * l * r()), side = new THREE.Vector3().crossVectors(way, s.out).normalize(), thick = new THREE.Vector3().crossVectors(side, way).normalize();
      const hangs = !flat && !s.close && r() < 0.2, bend = root.clone().addScaledVector(way, l * (0.45 + 0.2 * r())), tip = hangs ? bend.clone().add(new THREE.Vector3(way.x * 0.15, -1, way.z * 0.35 + 0.1 * s.out.z).multiplyScalar(0.07 + 0.6 * l)) : bend.clone().addScaledVector(way, l * 0.45).addScaledVector(s.out, (r() - 0.35) * 0.12 * l);
      const ring = (at: THREE.Vector3, k: number) => [side, thick, side.clone().negate(), thick.clone().negate()].map((d, q) => at.clone().addScaledVector(d, (q % 2 ? w * 0.35 : w) * k)), c = ring(root, 1), d = ring(bend, 0.72), shade = 0.30 + 0.62 * r(), dark = shade * 0.62;
      const put = (p: THREE.Vector3, k: number) => { pos.push(p.x, p.y, p.z); col.push(k, k * 0.96, k * 0.90); };
      for (let k = 0; k < 4; k++) { const m = (k + 1) % 4; put(c[k]!, shade); put(c[m]!, shade); put(d[m]!, shade); put(c[k]!, shade); put(d[m]!, shade); put(d[k]!, shade); put(d[k]!, shade); put(d[m]!, shade); put(tip, dark); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); if (pos.length) g.computeVertexNormals();
  return g;
}

/** Half a mast's thickness at a height (m), as ship3d.ts turns it. */
function thickAt(m: ShipShape["masts"][number], z: number, deck: number): number {
  const level = Math.max(0, m.tops.findIndex((top) => z <= top)), from = level ? m.tops[level - 1]! : deck, k = Math.max(0, Math.min(1, (z - from) / Math.max(1, m.tops[level]! - from)));
  return m.radius * (1 - 0.28 * level) * (1 - 0.22 * k);
}

const LINKS = 14;
/** A parted rope hanging from her rigging near where it was struck: points from its fast end to its loose one, in the scene's body axes. */
export function ropeEnd(shape: ShipShape, b: { x: number; y: number; z: number; seed: number }, wind: { x: number; z: number }, time: number): [number, number, number][] {
  const mast = [...shape.masts].sort((p, q) => Math.abs(p.x - b.x) - Math.abs(q.x - b.x))[0]!, r = chance(b.seed), s = b.y < 0 ? -1 : 1, long = 2.2 + 2.6 * r();
  const all = shroudsBy(shape, mast.id), l = all.find((x) => b.z < x.z1) ?? all.at(-1), t = l ? (b.z - l.z0) / (l.z1 - l.z0) : 2, fast: [number, number, number] = l && t < 0.97
    ? (() => { const k = Math.max(0.35, t), q = 0.2 + 0.6 * r(), aft = l.aft0 + (l.aft1 - l.aft0) * k, fore = l.fore0 + (l.fore1 - l.fore0) * k; return [aft + (fore - aft) * q, l.z0 + (l.z1 - l.z0) * k, s * (l.y0 + (l.y1 - l.y0) * k)]; })()
    : (() => { const z = Math.min(b.z, Math.max(...mast.tops) - 0.6); return [mastAt(shape, mast, z) - 0.1 - 0.2 * r(), z, s * 0.6]; })();
  const out: [number, number, number][] = [], blow = Math.min(1.1, Math.hypot(wind.x, wind.z) * 0.07), wl = Math.hypot(wind.x, wind.z) || 1, ph = r() * 9;
  for (let i = 0; i <= LINKS; i++) {
    const q = i / LINKS, bend = 0.16 * Math.sin(q * 7 + ph) * q + 0.10 * Math.sin(q * 15 + ph * 2) * q * q, away = long * blow * q ** 1.7 * (1 + 0.16 * Math.sin(time * 2.1 + ph - q * 2)), sway = 0.13 * long * q * q * Math.sin(time * 1.35 + ph) + 0.05 * q * Math.sin(time * 5.3 + ph - q * 6) + bend;
    out.push([fast[0] + (wind.x / wl) * away - (wind.z / wl) * sway, fast[1] - long * q * Math.sqrt(Math.max(0.1, 1 - (0.75 * blow * q) ** 2)), fast[2] + (wind.z / wl) * away + (wind.x / wl) * sway]);
  }
  return out;
}

/** The harm drawn on one ship. */
const COLS = 12, ROWS = 48;
export class Harm {
  private readonly torn = new Float32Array(COLS * ROWS * 4); private readonly tex: THREE.DataTexture; private readonly rows = new Map<string, number>(); private readonly full = new Map<number, number>();
  private readonly wood = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshLambertMaterial({ color: 0xc2a277, vertexColors: true, side: THREE.DoubleSide, fog: false }));
  private readonly ends: { b: Blow; line: THREE.LineSegments }[] = []; private readonly tar = new THREE.LineBasicMaterial({ color: 0x1a140f, fog: false });
  private lost = ""; private done = 0; private holed = -1; private raw: Splintered[] = [];
  constructor(private readonly model: ShipModel, private readonly own: boolean) {
    this.tex = new THREE.DataTexture(this.torn, COLS, ROWS, THREE.RGBAFormat, THREE.FloatType);
    this.wood.frustumCulled = false; this.wood.visible = false; model.root.add(this.wood);
  }

  show(blows: readonly Blow[], holes: readonly { x: number; side: 1 | -1; z: number; scar?: true }[], t: number, time: number, wind: { x: number; z: number }, lost: readonly string[] = []): void {
    const shape = this.model.shape, deck = shape.hull.deck; let more = false;
    // What was struck on a mast now gone went with it.
    if (lost.join() !== this.lost) { this.lost = lost.join(); this.raw = this.raw.filter((s) => stands(shape, lost, [s.at.x, s.at.z, s.at.y])); more = true; }
    if (this.done === 0 && this.holed <= 0 && !blows.length && !holes.length) return;
    for (; this.done < blows.length; this.done++) {
      const b = blows[this.done]!, r = chance(b.seed);
      if (b.part === "sail") this.hole(b, r);
      else if (b.part === "rigging") { if (this.ends.length < 10 && t - b.t < FLYING_S) this.end(b); }
      else if (b.part === "mast") {
        const m = [...shape.masts].sort((p, q) => Math.abs(p.x - b.x) - Math.abs(q.x - b.x))[0]!, s = b.y < 0 ? -1 : 1, a = (r() - 0.5) * 1.2, out = new THREE.Vector3(Math.sin(a), 0, s * Math.cos(a));
        this.raw.push({ at: new THREE.Vector3(mastAt(shape, m, b.z), b.z, 0).addScaledVector(out, thickAt(m, b.z, deck) * 0.96), out, grain: new THREE.Vector3(0, 1, 0), n: 20 + Math.round(12 * r()), long: 0.30 + 0.25 * r(), wide: 0.06, seed: b.seed, close: true }); more = true;
      } else {
        const half = Math.max(0.5, sideAt(shape, b.x, deck) - 0.6);
        this.raw.push({ at: new THREE.Vector3(b.x, deck + 0.02, Math.max(-half, Math.min(half, b.y))), out: new THREE.Vector3(0, 1, 0), n: 18 + Math.round(16 * r()), long: 0.24 + 0.2 * r(), wide: 0.08 + 0.06 * r(), seed: b.seed }); more = true;
      }
    }
    if (holes.length !== this.holed) {
      for (const h of holes.slice(Math.max(0, this.holed))) {
        const x = Math.max(-shape.hull.lwl / 2 + 0.5, Math.min(shape.hull.lwl / 2 - 0.5, h.x)), z = Math.max(0.25, Math.min((shape.hull.raised?.rail ?? shape.hull.rail) + sheerAt(shape.hull.lwl, x) - 0.2, h.z)), y = sideAt(shape, x, z), seed = Math.abs(Math.round(h.x * 131 + h.z * 977)), r = chance(seed);
        if (h.scar) { this.raw.push({ at: new THREE.Vector3(x, z, h.side * (y + 0.01)), out: new THREE.Vector3(0, 0, h.side), n: 7, long: 0.22, wide: 0.10, seed }); continue; }
        this.raw.push({ at: new THREE.Vector3(x, z, h.side * (y - 0.01)), out: new THREE.Vector3(0, 0, h.side), n: 5 + Math.round(7 * r()), long: 0.09, wide: 0.06, seed });
        // Within, where the ball breaks out, the plank is burst inboard and its chips lie about the deck.
        if (this.own && z > deck + 0.15) {
          this.raw.push({ at: new THREE.Vector3(x, z, h.side * (y - 0.16)), out: new THREE.Vector3(0, 0, -h.side), n: 16 + Math.round(22 * r()), long: 0.16 + 0.20 * r(), wide: 0.075 + 0.05 * r(), seed: seed + 1 });
          for (let i = 0; i < 9; i++) this.raw.push({ at: new THREE.Vector3(x + (r() - 0.5) * 2.4, deck + 0.02, h.side * Math.max(0.3, y - 0.6 - 2.2 * r())), out: new THREE.Vector3(0, 0.15, 0).addScaledVector(new THREE.Vector3(r() - 0.5, 0, r() - 0.5), 1).normalize(), n: 1, long: 0.10 + 0.22 * r() ** 2, wide: 0.02, seed: seed + 10 + i });
        }
      }
      this.holed = holes.length; more = true;
    }
    if (more) { this.wood.geometry.dispose(); this.wood.geometry = splinters(this.raw); this.wood.visible = this.raw.length > 0; }
    for (let i = this.ends.length - 1; i >= 0; i--) {
      const e = this.ends[i]!;
      if (t - e.b.t > FLYING_S) { this.model.root.remove(e.line.parent!); this.ends.splice(i, 1); continue; }
      const pts = ropeEnd(shape, e.b, wind, time), at = e.line.geometry.getAttribute("position") as THREE.BufferAttribute;
      for (let k = 0; k < LINKS; k++) { at.setXYZ(2 * k, ...pts[k]!); at.setXYZ(2 * k + 1, ...pts[k + 1]!); }
      at.needsUpdate = true;
    }
  }

  private end(b: Blow): void {
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(LINKS * 6), 3));
    const line = new THREE.LineSegments(g, this.tar), held = new THREE.Group(); line.frustumCulled = false; held.add(line); this.model.root.add(held); this.ends.push({ b, line });
  }

  /** A hole through the sail nearest the ball: told to the cloth's own light (light.ts) by a row of the sail's in a small table. */
  private hole(b: Blow, r: () => number): void {
    const set = this.model.canvas().filter((c) => c.mesh.visible), at = nearestCloth(b, set.map((c) => c.mesh.geometry)); if (!at) return;
    const { id, mesh } = set[at.sail]!, g = mesh.geometry, size = g.getAttribute("aSize"); let row = this.rows.get(id);
    if (row === undefined) { row = this.rows.size + 1; if (row >= ROWS) return; this.rows.set(id, row); g.setAttribute("aRow", new THREE.BufferAttribute(new Float32Array(size.count).fill(row), 1)); }
    const n = this.full.get(row) ?? 0; if (n >= COLS) return; this.full.set(row, n + 1);
    this.torn.set([at.u * size.getX(0) + (r() - 0.5) * 0.3, at.v * size.getY(0) + (r() - 0.5) * 0.2, 0.13 + 0.13 * r() ** 2, r() + 0.01], (row * COLS + n) * 4);
    const m = mesh.material as THREE.Material; (m.userData.torn ??= { value: this.tex }).value = this.tex; this.tex.needsUpdate = true;
  }
  dispose(): void { this.tex.dispose(); this.wood.geometry.dispose(); (this.wood.material as THREE.Material).dispose(); this.tar.dispose(); for (const e of this.ends) e.line.geometry.dispose(); }
}
