/**
 * The town between the inn and the water (T208): Plymouth Dock's back streets going down to the dockyard's wall, the yard with its storehouses,
 * stacks of timber and wharves, and Torpoint over the water. Nothing of it is a survey: the streets are of the kind that stood there, laid out
 * by chances from a seed, and no higher than leaves the harbour in sight. Heights are metres above the water.
 */
import * as THREE from "three";
import type { Light } from "../../../deck/src/fine/light.ts";
import { chances, Faces, made, type Shared } from "./dress.ts";
import { groundAt, on } from "./land.ts";
import { placed, QUAY, quay } from "./place.ts";

const WALL = 0, SLATE = 1, BRICK = 2, POT = 3, GROUND = 4, WOOD = 5, STONE = 6, TILE = 7, LIME = 8, DORMER = 9, CLOTH = 10, LEAD = 11;
type P = readonly [number, number, number];

/** How high the ground is `d` m out from the inn (m above the water). */
const HILL: readonly (readonly [number, number])[] = [[-60, 25], [10, 23.5], [30, 19.5], [60, 14.6], [100, 9.6], [150, 5.8], [200, 3.6], [240, 2.8], [2000, 2.7]];
export function hill(d: number): number { for (let i = 1; i < HILL.length; i++) { const p = HILL[i - 1]!, q = HILL[i]!; if (d <= q[0]) return p[1] + ((q[1] - p[1]) * Math.max(0, d - p[0])) / (q[0] - p[0]); } return 2.7; }
/** The highest a roof may stand at a place, and leave the water in sight from the table: lowest before the flagship's mooring. */
export function mayStand(a: number, d: number): number { const e = (Math.atan2(a, d) * 180) / Math.PI, clear = e > -3 && e < 12 ? 5.75 : e >= 12 ? 4.9 : 4.7; return 34.2 - d * Math.tan((clear * Math.PI) / 180); }

export interface Chimney { x: number; y: number; z: number; seed: number }
export interface Town { root: THREE.Group; chimneys: Chimney[] }

export class Builder {
  readonly f = new Faces(); readonly chimneys: Chimney[] = [];
  constructor(readonly r: () => number) {}
  /** A box: its middle, half its sizes, turned by `turn`; its corners at `y0` and `y1`. */
  box(at: (u: number, v: number, y: number) => P, u: number, v: number, y0: number, y1: number, what: number, seed: number, top = what): void {
    const c = [[-u, -v], [u, -v], [u, v], [-u, v]] as const;
    c.forEach((p, i) => { const q = c[(i + 1) % 4]!, w = Math.hypot(q[0] - p[0], q[1] - p[1]); this.f.face([at(q[0], q[1], y0), at(p[0], p[1], y0), at(p[0], p[1], y1), at(q[0], q[1], y1)], [[0, y0], [w, y0], [w, y1], [0, y1]], what, seed); });
    this.f.face([at(-u, v, y1), at(u, v, y1), at(u, -v, y1), at(-u, -v, y1)], [[0, 0], [2 * u, 0], [2 * u, 2 * v], [0, 2 * v]], top, seed);
  }
  /** A house: `w` along its ridge and `v` deep, its eaves and its ridge above the ground. */
  house(at: (u: number, v: number, y: number) => P, w: number, v: number, y0: number, eaves: number, ridge: number, seed: number, o: { hip?: number; stacks?: number; smoke?: number; wall?: number; tall?: number; dormers?: number; ends?: number } = {}): void {
    this.f.top = eaves - y0; const u = w / 2, h = v / 2, over = 0.28, wall = o.wall ?? WALL, slope = Math.hypot(h, ridge - eaves), hip = o.hip ?? 0, low = eaves - ((ridge - eaves) * over) / h;
    // An old roof sags between its trusses, and its ridge with it.
    const n_ = w > 7 && !hip ? 6 : 4, sag = hip ? 0 : (0.05 + 0.16 * this.r()) * Math.min(1.4, w / 6), dip = (p: number) => -sag * (1 - (p / u) ** 2) * (1 + 0.35 * Math.sin(p * 1.7 + seed));
    const out = (ps: P[], t: [number, number][], what: number, k: number): void => this.f.face(ps.slice().reverse(), t.slice().reverse(), what, k);
    for (const s of [1, -1]) {
      out(s > 0 ? [at(u, h, y0), at(-u, h, y0), at(-u, h, eaves), at(u, h, eaves)] : [at(-u, -h, y0), at(u, -h, y0), at(u, -h, eaves), at(-u, -h, eaves)], [[0, 0], [w, 0], [w, eaves - y0], [0, eaves - y0]], wall, seed);
      for (let i = 0; i < n_; i++) for (let j = 0; j < (hip ? 1 : 2); j++) {
        const q = (k: number) => -1 + (2 * k) / n_, half = hip ? 1 : 0.5, pt = (k: number, m: number): [P, [number, number]] => { const x = q(k) * (u - hip * m), z = s * (h + over) * (1 - m), y = low + (ridge - low) * m + dip(q(k) * u) * (0.35 + 0.65 * m) - (m === 0.5 ? sag * 0.35 : 0); return [at(x, z, y), [x + u, (slope + over) * m]]; };
        const c = [pt(i, j * half), pt(i + 1, j * half), pt(i + 1, (j + 1) * half), pt(i, (j + 1) * half)]; if (s < 0) c.reverse(); this.f.face(c.map((x) => x[0]), c.map((x) => x[1]), SLATE, seed);
      }
      // The ends: gables up to the ridge, or hipped back.
      const e = s * u;
      if (hip) { out(s > 0 ? [at(e, -h, y0), at(e, h, y0), at(e, h, eaves), at(e, -h, eaves)] : [at(e, h, y0), at(e, -h, y0), at(e, -h, eaves), at(e, h, eaves)], [[0, 0], [v, 0], [v, eaves - y0], [0, eaves - y0]], wall, seed); const q: P[] = [at(e + s * over, -h - over, low), at(e + s * over, h + over, low), at(e - s * hip, 0, ridge)], g: [number, number][] = [[0, 0], [v, 0], [h, slope]]; out(s > 0 ? q : [q[1]!, q[0]!, q[2]!], s > 0 ? g : [g[1]!, g[0]!, g[2]!], SLATE, seed); }
      else out(s > 0 ? [at(e, -h, y0), at(e, h, y0), at(e, h, eaves), at(e, 0, ridge), at(e, -h, eaves)] : [at(e, h, y0), at(e, -h, y0), at(e, -h, eaves), at(e, 0, ridge), at(e, h, eaves)], [[0, 0], [v, 0], [v, eaves - y0], [h, ridge - y0], [0, eaves - y0]], o.ends ?? wall, seed);
    }
    this.f.top = 99;
    // The ridge's own tiles, and the stacks with their pots.
    if (hip) this.box((p, q, y) => at(p, q, y), u - hip, 0.10, ridge - 0.12, ridge + 0.05, TILE, seed);
    else for (let i = 0; i < n_; i++) { const m = -u + (w * (i + 0.5)) / n_, hl = w / n_ / 2, y1 = dip(m - hl), y2 = dip(m + hl); this.box((p, q, y) => at(m + p, q, y + (y1 + y2) / 2 + ((y2 - y1) * p) / (2 * hl)), hl, 0.11, ridge - 0.14, ridge + 0.045, TILE, seed); }
    // A dormer or two on the side toward the inn, and on the other.
    if (!hip && w > 5 && ridge - eaves > 2.0 && this.r() < (o.dormers ?? 0.42)) for (const s of [-1, 1]) for (let i = 0, k = w > 6.6 && this.r() < 0.6 ? 2 : 1; i < k; i++) {
      const x = k === 1 ? (this.r() - 0.5) * (w - 3.4) : (i - 0.5) * w * 0.46, m = 0.30, yb = low + (ridge - low) * m - 0.1, zf = (h + over) * (1 - m) + 0.05, c = (p: number, q: number, y: number) => at(x + p, s * (zf - q), y), wd = 0.62, up = Math.min(1.25, ridge - sag * 1.35 - yb - 0.68), back = Math.min(zf - 0.42, (up + 0.5) * h / (ridge - eaves)), g = (ps: P[], t: [number, number][], what: number) => this.f.face(s < 0 ? ps.slice().reverse() : ps, s < 0 ? t.slice().reverse() : t, what, seed + 0.5 + i);
      if (up < 0.8) continue; // no room for one under so low a ridge
      g([c(-wd, 0, yb), c(wd, 0, yb), c(wd, 0, yb + up), c(0, 0, yb + up + 0.45), c(-wd, 0, yb + up)], [[-wd, 0], [wd, 0], [wd, up], [0, up + 0.45], [-wd, up]], DORMER);
      g([c(wd, 0, yb), c(wd, back, yb + up), c(wd, 0, yb + up)], [[0, 0], [back, up], [0, up]], SLATE); g([c(-wd, back, yb + up), c(-wd, 0, yb), c(-wd, 0, yb + up)], [[back, up], [0, 0], [0, up]], SLATE);
      g([c(wd + 0.12, -0.12, yb + up - 0.05), c(wd + 0.12, back, yb + up - 0.05), c(0, back + 0.35, yb + up + 0.5), c(0, -0.12, yb + up + 0.5)], [[0, 0], [back, 0], [back, 0.8], [0, 0.8]], LEAD); g([c(-wd - 0.12, back, yb + up - 0.05), c(-wd - 0.12, -0.12, yb + up - 0.05), c(0, -0.12, yb + up + 0.5), c(0, back + 0.35, yb + up + 0.5)], [[0, 0], [back, 0], [back, 0.8], [0, 0.8]], LEAD);
    }
    const n = o.stacks ?? 1, r = this.r;
    for (let i = 0; i < n; i++) {
      const pots = 1 + Math.floor(r() * 4), long = 0.22 + 0.155 * pots, x = n === 1 ? (r() < 0.5 ? -1 : 1) * (u - hip - 0.42) : -u + hip + 0.42 + ((w - 2 * hip - 0.84) * i) / (n - 1), top = Math.min(ridge + 1.1 + 1.0 * r(), Math.max(ridge + 0.7, (o.tall ?? 99) - 0.6)), pick = r(), what = pick < 0.24 ? BRICK : pick < 0.60 ? STONE : LIME, z = (r() - 0.5) * 0.5;
      const lx = (r() - 0.5) * 0.09, lz = (r() - 0.5) * 0.07, foot = Math.max(eaves + 0.3, ridge - 2.0), c = (p: number, q: number, y: number) => at(x + p + lx * (y - foot), z + q + lz * (y - foot), y);
      this.box(c, 0.27, long, Math.max(eaves + 0.3, ridge - 2.0), top, what, seed + i * 3.1); this.box(c, 0.33, long + 0.06, top - 0.22, top - 0.06, what, seed + i * 5.7);
      for (let k = 0; k < pots; k++) {
        const q = (k - (pots - 1) / 2) * 0.31, tall = 0.45 + 0.4 * r(), base = c((r() - 0.5) * 0.05, q, top), g = new THREE.CylinderGeometry(0.095, 0.13, tall, 8, 1); g.translate(base[0], base[1] + tall / 2, base[2]); this.f.add(g, POT, seed + k);
        const l = new THREE.CylinderGeometry(0.125, 0.125, 0.07, 8, 1); l.translate(base[0], base[1] + tall - 0.05, base[2]); this.f.add(l, POT, seed + k);
        if (k === 0 && r() < (o.smoke ?? 0)) this.chimneys.push({ x: base[0], y: base[1] + tall, z: base[2], seed: r() });
      }
    }
  }
}
/** A place turned: `u` along the ridge, `v` across it, from a middle at (a, d), the ridge lying `turn` degrees off the way out of the window. */
export function frame(a: number, d: number, turn: number): (u: number, v: number, y: number) => P { const t = (turn * Math.PI) / 180, s = Math.sin(t), c = Math.cos(t); return (u, v, y) => { const p = placed(a + u * s + v * c, d + u * c - v * s, y); return [p.x, p.y, p.z]; }; }

const OUT = placed(0, 1), SHOWN = /* glsl */ `
  int w_ = int(aWhat + 0.5); vec2 q = vM; float px = length(fwidth(q)), s1 = h11(aSeed * 17.0 + 1.0), s2 = h11(aSeed * 31.0 + 7.0), s3 = h11(aSeed * 53.0 + 3.0); vec3 c = vec3(0.2); float ridge_ = 0.0;
  float soot = f2s(q * 0.7 + aSeed), fine_ = f2s(q * 3.1 + aSeed * 3.0);
  if (w_ == 1) { // Slates from Delabole and the Tamar: laid in courses, no two of a colour, mossed and streaked, a slipped one here and there.
    float row = q.y / 0.21, r_ = floor(row), col = q.x / (0.24 + 0.05 * h11(r_ + aSeed)) + 0.5 * mod(r_, 2.0) + 0.2 * h11(r_ * 3.0), near_ = smoothstep(0.17, 0.03, px); vec2 id = vec2(floor(col), r_); float t = h11(id.x * 3.7 + id.y * 11.3 + aSeed);
    c = mix(vec3(0.150, 0.146, 0.138), vec3(0.205, 0.186, 0.158), s1); c = mix(c, vec3(0.190, 0.138, 0.100), 0.55 * step(0.60, s2)); c *= mix(vec3(1.0), mix(vec3(0.94, 0.99, 1.04), vec3(1.10, 1.0, 0.86), h11(t * 37.0)) * (0.78 + 0.44 * t), near_ * 0.9 + 0.1) * (0.74 + 0.50 * soot);
    float edge = max(1.0 - smoothstep(0.0, 0.10 + 2.0 * px, fract(row)), 0.7 * (1.0 - smoothstep(0.0, 0.05 + 2.0 * px, min(fract(col), 1.0 - fract(col))))); c *= 1.0 - 0.55 * edge * near_;
    c = mix(c, vec3(0.30, 0.255, 0.130), 0.62 * smoothstep(0.52, 0.66, f2s(q * vec2(3.4, 2.6) + aSeed * 9.0)) * smoothstep(0.42, 0.62, f2s(q * vec2(0.6, 0.45) + aSeed * 4.0)) * smoothstep(0.35, 0.6, f2s(q * 11.0))); c = mix(c, vec3(0.110, 0.125, 0.050), 0.85 * smoothstep(0.55, 0.75, f2s(q * vec2(0.35, 1.3) + aSeed * 5.0)) * s3);
    c *= vec3(1.16, 1.0, 0.78); fineR = 0.70 + 0.2 * soot; fineF = 0.030; fineN = normalize(fineN + 0.10 * near_ * (vec3(t, 0.5, h11(t * 91.0)) - 0.5)); }
  else if (w_ == 0) { // Walls: grey stone in rubble, limewash gone yellow, or slates hung on the weather side; and their windows.
    float hung = step(0.80, s1), wash = step(0.42, s1) * (1.0 - hung); vec2 b = q / vec2(0.36, 0.19); b.x += 0.5 * mod(floor(b.y), 2.0) + 0.3 * h11(floor(b.y)); vec2 e = min(fract(b), 1.0 - fract(b)) * vec2(0.36, 0.19); float near_ = smoothstep(0.14, 0.02, px), joint = (1.0 - smoothstep(0.012, 0.03 + px, min(e.x, e.y))) * near_, st = h11(floor(b.x) * 5.1 + floor(b.y) * 9.7);
    vec3 stone = mix(vec3(0.155, 0.150, 0.138), vec3(0.205, 0.180, 0.145), s2) * mix(1.0, 0.80 + 0.4 * st, near_); stone = mix(stone, vec3(0.24, 0.23, 0.20), 0.28 * joint);
    vec3 lime = mix(vec3(0.42, 0.40, 0.34), vec3(0.40, 0.31, 0.19), step(0.6, s3)) * (0.80 + 0.30 * soot); vec3 hang = vec3(0.115, 0.120, 0.125) * (0.7 + 0.6 * mix(0.5, h11(floor(q.x / 0.22 + 0.5 * mod(floor(q.y / 0.16), 2.0)) + floor(q.y / 0.16) * 7.0), smoothstep(0.10, 0.03, px)));
    c = wash > 0.5 ? lime : hung > 0.5 ? hang : stone; c *= 0.76 + 0.40 * soot; c = mix(c, c * vec3(0.55, 0.56, 0.52), smoothstep(1.4, 0.0, q.y) * 0.7);
    // Sashes: two or three floors of them, not every bay with one.
    vec2 g = vec2(q.x / (2.3 + 0.8 * s2), (q.y - 0.75) / 2.75), i_ = floor(g), f_ = fract(g); float pane = h11(i_.x * 13.7 + i_.y * 41.3 + aSeed * 7.0); vec2 o = abs(vec2(f_.x - 0.5, f_.y - 0.36)) * vec2(2.3 + 0.8 * s2, 2.75) - vec2(0.46, 0.74);
    float in_ = max(o.x, o.y); if (pane > 0.24 && g.y > 0.0 && (i_.y + 1.0) * 2.75 + 0.30 < aTop) { float frame = 1.0 - smoothstep(0.0, 0.02 + px, in_), glass = 1.0 - smoothstep(-0.09 - px, -0.07, in_); vec2 bar = abs(fract(vec2((o.x + 0.46) / 0.30, (o.y + 0.74) / 0.36)) - 0.5); c = mix(c, vec3(0.36, 0.34, 0.30), frame);
      vec3 dark = vec3(0.010, 0.011, 0.012); glass *= 1.0 - 0.8 * smoothstep(0.44, 0.48, max(bar.x, bar.y)) * near_; c = mix(c, dark, glass); fineR = mix(0.9, 0.14, glass); fineF = mix(0.02, 0.05, glass);
      float lit_ = step(pane, 0.24 + 0.36 * uLit) * uLit; fineGlow += vec3(1.0, 0.50, 0.15) * (0.10 + 0.55 * h11(pane * 77.0)) * lit_ * glass * (0.55 + 0.45 * smoothstep(0.74, -0.74, o.y)) / uShown; }
    else fineR = 0.93; }
  else if (w_ == 2) { vec2 b = q / vec2(0.235, 0.078); b.x += 0.5 * mod(floor(b.y), 2.0); float near_ = smoothstep(0.06, 0.01, px); vec2 e = min(fract(b), 1.0 - fract(b)) * vec2(0.235, 0.078); c = vec3(0.150, 0.080, 0.056) * mix(1.0, 0.7 + 0.6 * h11(floor(b.x) * 3.0 + floor(b.y) * 7.0), near_) * (0.62 + 0.55 * soot); c = mix(c, vec3(0.25, 0.23, 0.19), 0.7 * near_ * (1.0 - smoothstep(0.004, 0.012 + px, min(e.x, e.y)))); c *= 0.75 + 0.25 * fine_; fineR = 0.92; fineF = 0.02; }
  else if (w_ == 3) { c = mix(vec3(0.20, 0.105, 0.065), vec3(0.23, 0.20, 0.15), step(0.5, s1)) * (0.7 + 0.5 * soot); c *= mix(0.35, 1.0, smoothstep(1.0, 0.72, vM.y)); fineR = 0.85; fineF = 0.02; }
  else if (w_ == 4) { // Streets, courts and the yard's ground: setts, mud and ash, wet after rain, the wheels' tracks in it.
    q = vOwn.xz; px = length(fwidth(q)); float m = f2s(q * 0.11), n = f2s(q * 0.9 + 7.0), near_ = smoothstep(0.22, 0.04, px); vec2 b = q / vec2(0.26, 0.17); b.x += 0.5 * mod(floor(b.y), 2.0); vec2 e = min(fract(b), 1.0 - fract(b)); float sett = h11(floor(b.x) * 3.1 + floor(b.y) * 17.7), gap_ = (1.0 - smoothstep(0.04, 0.16, min(e.x, e.y))) * near_;
    c = mix(vec3(0.062, 0.056, 0.047), vec3(0.108, 0.100, 0.088), m) * (0.70 + 0.6 * n) * mix(1.0, 0.7 + 0.6 * sett, near_) * (1.0 - 0.5 * gap_); float wet = smoothstep(0.47, 0.70, f2s(q * 0.23 + 31.0) + 0.25 * (n - 0.5) + 0.10 * gap_) * 0.8; c *= 1.0 - 0.45 * wet; fineR = mix(0.95, 0.38, wet); fineF = mix(0.02, 0.022, wet); fineN = normalize(fineN + 0.16 * near_ * (vec3(sett, 0.5, h11(sett * 71.0)) - 0.5)); }
  else if (w_ == 5) { float b = floor(q.y / 0.32), k = h11(b * 7.0 + aSeed); c = mix(vec3(0.17, 0.125, 0.080), vec3(0.20, 0.185, 0.160), k) * (0.65 + 0.6 * fine_); c *= 1.0 - 0.6 * (1.0 - smoothstep(0.0, 0.12 + px * 3.0, fract(q.y / 0.32))) * smoothstep(0.3, 0.05, px); fineR = 0.85; fineF = 0.02; }
  else if (w_ == 6) { vec2 z_ = vec2(0.31, 0.155) * (0.8 + 0.5 * s2), b = q / z_; b.x += 0.5 * mod(floor(b.y), 2.0) + 0.3 * h11(floor(b.y) + aSeed); vec2 e = min(fract(b), 1.0 - fract(b)) * z_; float near_ = smoothstep(0.16, 0.03, px); c = vec3(0.205, 0.193, 0.172) * (0.62 + 0.55 * soot) * mix(1.0, 0.8 + 0.4 * h11(floor(b.x) + floor(b.y) * 7.0), near_); c *= 1.0 - 0.30 * near_ * (1.0 - smoothstep(0.006, 0.02 + px, min(e.x, e.y))); c = mix(vec3(0.030, 0.034, 0.022), c, smoothstep(0.3, 1.5, vAt.y + 0.5 * soot)); fineR = 0.9; fineF = 0.02; }
  else if (w_ == 8) { c = mix(vec3(0.30, 0.28, 0.24), vec3(0.24, 0.20, 0.15), s2) * (0.55 + 0.65 * soot) * (0.8 + 0.3 * fine_); fineR = 0.95; fineF = 0.02; }
  else if (w_ == 9) { vec2 o = abs(q - vec2(0.0, 0.62)) - vec2(0.40, 0.46); float in_ = max(o.x, o.y), near_ = smoothstep(0.12, 0.03, px); vec2 bar = abs(fract(vec2((q.x + 0.40) / 0.267, (q.y - 0.16) / 0.307)) - 0.5); c = mix(vec3(0.30, 0.285, 0.25), vec3(0.16, 0.16, 0.155), step(0.5, s2)) * (0.7 + 0.5 * soot); float glass = 1.0 - smoothstep(-0.01 - px, 0.0, in_); glass *= 1.0 - 0.8 * smoothstep(0.42, 0.46, max(bar.x, bar.y)) * near_; c = mix(mix(c, vec3(0.36, 0.34, 0.30), 1.0 - smoothstep(0.05, 0.07 + px, in_)), vec3(0.012), glass); fineR = mix(0.9, 0.14, glass); fineF = mix(0.02, 0.05, glass); fineGlow += vec3(1.0, 0.50, 0.15) * 0.4 * step(s3, 0.55 * uLit) * uLit * glass / uShown; }
  else if (w_ == 10) { c = mix(vec3(0.50, 0.48, 0.43), mix(vec3(0.10, 0.12, 0.20), vec3(0.26, 0.07, 0.05), step(0.5, s2)), step(0.74, s1)) * (0.85 + 0.3 * soot); fineR = 0.95; fineF = 0.01; }
  else if (w_ == 11) { c = mix(vec3(0.115, 0.108, 0.096), vec3(0.120, 0.092, 0.066), s2) * (0.65 + 0.6 * soot) * (1.0 - 0.45 * (1.0 - smoothstep(0.02, 0.05 + px, abs(fract(q.x / 0.55) - 0.5) * 0.55)) * smoothstep(0.3, 0.05, px)); fineR = 0.85; fineF = 0.02; }
  else { c = mix(vec3(0.150, 0.145, 0.130), vec3(0.170, 0.095, 0.060), step(0.5, s1)) * (0.65 + 0.7 * soot) * (1.0 - 0.30 * (1.0 - smoothstep(0.01, 0.03 + px, abs(fract(q.x / 0.42) - 0.5) * 0.42)) * smoothstep(0.2, 0.05, px)); fineR = 0.9; }
  { float d_ = dot(vAt.xz, vec2(${OUT.x.toFixed(5)}, ${OUT.z.toFixed(5)})), up_ = vAt.y - (d_ < 60.0 ? mix(23.5, 14.6, clamp((d_ - 10.0) / 50.0, 0.0, 1.0)) : d_ < 150.0 ? mix(14.6, 5.8, (d_ - 60.0) / 90.0) : mix(5.8, 2.8, clamp((d_ - 150.0) / 90.0, 0.0, 1.0))), town_ = smoothstep(246.0, 226.0, d_);
    fineHid = mix(1.0, w_ == 4 ? 0.42 : mix(0.38, 1.0, smoothstep(-0.5, 9.0, up_)), town_ * step(-60.0, d_)) * mix(1.0, uFill, smoothstep(400.0, 330.0, d_)); }
  diffuseColor.rgb = c;`;

/** A line of washing: sheets and shirts between two poles. */
function washing(b: Builder, a: number, d: number, y: number, r: () => number): void {
  const at = frame(a, d, r() * 180), long = 2.2 + 1.6 * r(); for (const s of [-1, 1]) b.box((u, v, h) => at(u + s * long, v, h), 0.04, 0.04, y - 0.5, y + 2.5, WOOD, 5);
  for (let x = -long + 0.25; x < long - 0.7;) { const w = 0.5 + 1.1 * r(), h = 0.7 + 0.8 * r(), k = r() * 50, n = 3; for (let i = 0; i < n; i++) { const x0 = x + (w * i) / n, x1 = x + (w * (i + 1)) / n, bow = (q: number) => 0.10 * Math.sin(q * 5 + k), l = y + 2.35, ps = [at(x0, bow(x0) * 2.2, l - h), at(x1, bow(x1) * 2.2, l - h), at(x1, 0, l), at(x0, 0, l)], t = [[x0, 0], [x1, 0], [x1, h], [x0, h]] as [number, number][]; b.f.face(ps, t, CLOTH, k); b.f.face(ps.slice().reverse(), t.slice().reverse(), CLOTH, k); } x += w + 0.12; if (r() < 0.25) x += 0.6; }
}

export function buildTown(light: Light, shared: Shared, heights: Int16Array): Town {
  const r = chances(20), one = chances(77), b = new Builder(r), root = new THREE.Group(); let seed = 1;
  // The ground, in one sheet down to the quays, and the quay's face.
  { const as = [-520, -260, ...Array.from({ length: 41 }, (_, i) => -200 + i * 12), 300, 340, 420, 560], ds = [-30, 0, 10, 20, 30, 45, 60, 80, 100, 125, 150, 175, 200, 220]; const pts = [...new Set([...as, ...QUAY.map((q) => q[0])])].sort((x, y) => x - y);
    for (let i = 1; i < pts.length; i++) { const a0 = pts[i - 1]!, a1 = pts[i]!; const row = (a: number) => [...ds, quay(a)].map((d) => { const p = placed(a, d, hill(d)); return [p.x, p.y, p.z] as P; }), l = row(a0), m = row(a1); for (let k = 1; k < l.length; k++) b.f.face([l[k - 1]!, m[k - 1]!, m[k]!, l[k]!], [[0, 0], [1, 0], [1, 1], [0, 1]], GROUND, 1);
      // The face of the quay, seen from the water only, and its coping.
      const c = (a: number, d: number, y: number): P => { const p = placed(a, d, y); return [p.x, p.y, p.z]; }, w = Math.hypot(a1 - a0, quay(a1) - quay(a0)); b.f.face([c(a1, quay(a1), -3), c(a0, quay(a0), -3), c(a0, quay(a0), 2.95), c(a1, quay(a1), 2.95)], [[0, -3], [w, -3], [w, 3], [0, 3]], STONE, 2); b.f.face([c(a0, quay(a0) - 0.9, 2.95), c(a1, quay(a1) - 0.9, 2.95), c(a1, quay(a1), 2.95), c(a0, quay(a0), 2.95)], [[0, 0], [w, 0], [w, 0.9], [0, 0.9]], STONE, 2); }
  }
  // Streets run down to the yard's wall; between them blocks of houses back to back, and across them others whose slopes face the inn.
  const wide = (d: number) => 34 + 0.95 * d, F = (a: number, d: number) => a > 92 + d * 0.02 && d > 214; // the yard's gate and its ground, to the right
  // Under the window: the inn's own yard and its neighbours', with their walls, sheds and washing.
  for (let a = -44; a < 44; a += 6.5 + 2.5 * r()) { const y = hill(16); b.box(frame(a, 15.5, 0), 6.5, 0.19, y - 2, y + 2.1, STONE, seed += 1.618); if (r() < 0.75) b.house(frame(a + 2.6, 11 + 9 * r(), r() < 0.5 ? 0 : 90), 3 + 1.6 * r(), 2.6, y - 2, y + 2.1, y + 3.2, seed += 1.618, { stacks: r() < 0.3 ? 1 : 0, smoke: 0.4, tall: 26, dormers: 0 }); if (r() < 0.8) washing(b, a + 3.4, 13 + 6 * r(), hill(16), r); }
  b.box(frame(0, 23.6, 90), 60, 0.2, 14, hill(23) + 2.0, STONE, 9.1);
  for (let d = 25.5; d < 238;) {
    const deep = 8.4 + 2.6 * r(), gap = d < 60 ? 4.6 + 2 * r() : 3.6 + 3.4 * r(), across = r() < 0.74;
    // A near row was built as one, and its houses share a ridge but for a hand or two; farther off nobody can tell.
    const row = d < 85 ? { e: one(), p: one(), v: one() } : null;
    for (let a = -wide(d) - 6 * r(); a < wide(d);) {
      const w = 4.6 + 3.2 * r(), g = hill(d + deep / 2);
      if (Math.abs(((a + 412) % 62) - 31) < 1.9 || r() < 0.03) { a += 3.8; continue; } // a street going down, or a court
      if (F(a, d) || d + deep > quay(a) - 14 || d + deep > quay(a + w) - 14) { a += w; continue; }
      const may = mayStand(a, d + deep / 2), e_ = [r(), r(), r()] as const, turned = !across || r() < 0.2, as = turned ? null : row, eaves0 = as ? 4.8 + 1.1 * Math.floor(as.e * 4) + 0.35 * e_[1] : 4.8 + 1.1 * Math.floor(e_[0] * 4) + e_[1], pitch = 0.44 + 0.13 * (as?.p ?? e_[2]), v = turned ? w + 1.2 : deep * (0.88 + 0.22 * (as?.v ?? r())), long = turned ? deep : w;
      let ridge = g + eaves0 + v * pitch; if (ridge > may - 0.8) ridge = Math.max(g + 4.4, may - 0.8 - 1.5 * r()); const eaves = Math.max(g + 2.4, ridge - v * pitch);
      // In a row, what stands above the next house's roof is hung with slates against the weather.
      b.house(frame(a + w / 2, d + deep / 2 + (r() - 0.5) * (as ? 0.25 : 1.2), (turned ? 0 : 90) + (r() - 0.5) * (as ? 0.8 : 5)), long + (turned ? 0 : 0.05), v, g - 2.5, eaves, Math.max(eaves + 1.2, ridge), seed += 1.618, { ...(turned ? {} : { ends: SLATE }), stacks: r() < 0.62 ? 1 : 2, smoke: d > 90 ? 0.05 : 0.15, hip: r() < 0.10 ? 1.8 : 0, tall: may + 0.9 });
      // What stands behind it: a lean-to or a shed, a wall, and lines of washing.
      if (r() < 0.66 && ridge - g > 5) { const h = 2.4 + 2.2 * r(), dd = 2.2 + 1.6 * r(); b.house(frame(a + w / 2 + (r() - 0.5) * 1.5, d - dd / 2 + 0.4, 90), w * (0.45 + 0.4 * r()), dd, g - 2.5, g + h, g + h + 1.1, seed += 1.618, { stacks: r() < 0.22 ? 1 : 0, smoke: 0.2, tall: may, dormers: 0 }); }
      if (r() < 0.55) b.box(frame(a, d - gap * 0.5, 0), gap * 0.42, 0.2, g - 2.5, g + 2.0, STONE, seed += 1.618);
      if (d < 130 && r() < 0.24) washing(b, a + w / 2, d - gap * 0.5, g + (r() < 0.3 ? 2.2 : 0), r);
      a += w;
    }
    d += deep + gap;
  }
  // The dockyard, to the right: its wall, storehouses, the mast house, timber in stacks, a crane on the wharf.
  const yard = (a: number, d: number, w: number, v: number, h: number, up: number, turn: number, o: Parameters<Builder["house"]>[7] = {}) => b.house(frame(a, d, turn), w, v, 1.2, 2.7 + h, 2.7 + h + up, seed += 1.618, { stacks: 0, wall: STONE, hip: 3.5, ...o });
  b.box(frame(94, 246, 0), 34, 0.4, 1.5, 5.6, STONE, 3.3); b.box(frame(240, 214, 90), 146, 0.4, 1.5, 6.4, STONE, 4.4);
  yard(114, 246, 40, 10, 4.2, 3.2, 0, { stacks: 2, smoke: 0.5 }); yard(166, 252, 56, 12, 7.2, 4.4, 0); yard(204, 262, 70, 13, 9.5, 4.8, 0); yard(250, 270, 84, 13, 9.5, 4.8, 0); yard(136, 292, 22, 8, 3.0, 2.6, 90); yard(300, 280, 80, 14, 10, 5, 0); yard(182, 316, 24, 9, 3.4, 2.8, 0);
  const stack = (a: number, d: number, n: number) => { for (let i = 0; i < n; i++) { const t = r() * 20 + (r() < 0.5 ? 0 : 80), at = frame(a + i * 5 - n * 2.5 + r(), d + 3 * r(), t), long = 3.2 + 2.8 * r(), rows = 3 + Math.floor(3 * r()), across = 4 + Math.floor(3 * r()); for (let j = 0; j < rows; j++) for (let k = 0; k < across - Math.floor(j / 2); k++) { const x = (r() - 0.5) * 0.9, z = (k - (across - 1) / 2) * 0.52 + 0.13 * j; b.box((u, v, y) => at(u + x, v + z, y), long * (0.86 + 0.14 * r()), 0.22, 2.7 + j * 0.47, 2.7 + j * 0.47 + 0.43, WOOD, seed += 1.618); } } };
  for (const [a, d, n] of [[104, 288, 3], [112, 304, 4], [102, 318, 3], [126, 318, 4], [150, 304, 4], [158, 326, 3], [214, 318, 4], [40, 264, 2], [-8, 258, 2]] as const) stack(a, d, n);
  // The landing at North Corner: a few old houses on the quay, boats drawn up, a crane, casks.
  for (const [a, d, w] of [[-250, 232, 40], [-190, 238, 30], [-128, 240, 26]] as const) yard(a, d, w, 9, 5, 3.4, 90, { stacks: 2, smoke: 0.5, hip: 0, wall: WALL });
  for (let i = 0; i < 26; i++) { const a = -100 + 178 * r(), d = quay(a) - 2.5 - 6 * r(), g = new THREE.CylinderGeometry(0.36, 0.36, 0.95, 9); const p = placed(a, d, 3.2); g.translate(p.x, p.y, p.z); b.f.add(g, WOOD, i); }
  { const at = frame(70, 268, 20), q = (u: number, v: number, y: number) => at(u, v, y); b.box(q, 0.22, 0.22, 2, 8.4, WOOD, 11); for (let i = 0; i < 9; i++) b.box((u, v, y) => q(u + i * 0.62, v, y + i * 0.42), 0.36, 0.14, 7.0, 7.4, WOOD, 12); b.box((u, v, y) => q(u - 1.2, v, y), 1.0, 1.0, 2.7, 5.0, WOOD, 13); }
  // Torpoint: a few score of white and grey houses about the landing over the water, and farms up the hill.
  for (let i = 0; i < 74; i++) {
    const farm = i > 58, e = farm ? -34 + 70 * r() : 21.5 + 7 * r() ** 0.8 * (r() < 0.5 ? 1 : 0.6) - 0.6, d0 = farm ? 1900 * (1 + 1.1 * r()) : 0; let d = d0;
    if (!farm) { d = 1300; while (d < 2600 && groundAt(heights, e, d) < 3) d += 15; d += 12 + 170 * r() ** 1.6; }
    const y = groundAt(heights, e, d); if (y < 2) continue; const p = on(e, d), w = 7 + 7 * r(), t = r() * 6.28, h = 4.5 + 2.5 * Math.floor(r() * 2.2), at = (u: number, v: number, yy: number): P => [p.x + u * Math.cos(t) - v * Math.sin(t), yy, p.z + u * Math.sin(t) + v * Math.cos(t)];
    b.house((u, v, yy) => at(u, -v, yy), w, 7, y - 4, y + h, y + h + 3, seed += 1.618, { stacks: 2, smoke: 0.25 });
  }
  const m = made(light, "town", shared, SHOWN, { attributes: ["aWhat", "aSeed", "aTop"], more: "uniform float uFill;" }), mesh = new THREE.Mesh(b.f.geometry(), m); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; root.add(mesh);
  return { root, chimneys: b.chimneys };
}
