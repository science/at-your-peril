/**
 * The ships and boats in the inn's window (T208), built by the naval view's own ship builder from the shapes in public/harbour/shapes.json, and put
 * where the timetable says at each picture.
 */
import * as THREE from "three";
import { CUTTER_SHAPE, HULK, ORDINARY } from "./hulks.ts";
import type { ShipShape } from "../../../../src/ship/shape.ts";
import { hullMaker } from "../../../deck/src/fine/hull.ts";
import { HOY, hoyTrim } from "../../../deck/src/fine/hoy.ts";
import type { Light } from "../../../deck/src/fine/light.ts";
import type { HullIn } from "../../../deck/src/fine/ocean.ts";
import { Ropes } from "../../../deck/src/fine/ropes.ts";
import { sailMaker } from "../../../deck/src/fine/sails.ts";
import { madeOf } from "../../../deck/src/fine/view.ts";
import { buildShip, type SailLook, type ShipModel } from "../../../deck/src/ship3d.ts";
import { Faces, made, swap, type Shared } from "./dress.ts";
import { placed } from "./place.ts";
import { WIND, type Kind, type Vessel } from "./timetable.ts";

export type Shapes = Record<"flagship" | "frigate" | "pelican", ShipShape>;
const RAD = Math.PI / 180, NAVAL: ReadonlySet<Kind> = new Set(["flagship", "frigate", "pelican"]);
interface Craft { kind: Kind; root: THREE.Object3D; model: ShipModel | null; shape: ShipShape | null; drawn: number; phase: number }

/** Her sides in the fashion of the seventeen-nineties: yellow ochre between black wales, no chequer; the lower deck's ports painted with it, their lids shut or triced up. */
function twoDecks(m: THREE.Material, shared: Shared, faded: number): void {
  const before = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => {
    before.call(m, sh, r); Object.assign(sh.uniforms, shared);
    sh.fragmentShader = swap(swap(sh.fragmentShader, "varying vec3 vOwn;", "varying vec3 vOwn; uniform float uShown, uLit;"), "vec3 c = mix(vec3(0.0075, 0.0072, 0.0070), vec3(0.42, 0.245, 0.060), band);", /* glsl */ `
      float lift_ = 0.85 * pow(abs(vOwn.x) / 26.0, 2.0), hy = vOwn.y - lift_, bl_ = 0.03 + 0.5 * px;
      float yellow_ = smoothstep(1.75 - bl_, 1.75 + bl_, hy) * (1.0 - smoothstep(3.75 - bl_, 3.75 + bl_, hy)) + smoothstep(4.45 - bl_, 4.45 + bl_, hy) * (1.0 - smoothstep(6.55 - bl_, 6.55 + bl_, hy));
      vec3 c = mix(vec3(0.0080, 0.0076, 0.0072), vec3(0.40, 0.235, 0.062), yellow_);
      if (vOwn.x > uPorts[19]) { for (int d_ = 0; d_ < 2; d_++) { float mid = d_ == 0 ? 2.72 : 5.50, pit = 3.0, u_ = (vOwn.x - (d_ == 0 ? 0.9 : 2.4)) / pit, k_ = floor(u_ + 0.5); if (abs(k_) > 6.5) continue;
        vec2 o_ = abs(vec2((u_ - k_) * pit, hy - mid)) - vec2(0.46, 0.42); float in_ = max(o_.x, o_.y), line_ = 1.0 - smoothstep(0.02, 0.05 + 0.6 * px, abs(in_)), open_ = step(d_ == 0 ? 0.62 : 0.25, h11(k_ * 3.7 + float(d_) * 11.0)); c = mix(c, vec3(0.012), max(0.65 * line_, open_ * (1.0 - smoothstep(-0.02, 0.02 + 0.6 * px, in_)))); } }
      else { // Her stern: the counter, two tiers of lights with their frames, and gilt about them gone to ochre.
        float z_ = abs(vOwn.z), y_ = vOwn.y; vec3 ochre = vec3(0.36, 0.215, 0.065); c = vec3(0.012, 0.013, 0.020); c = mix(c, vec3(0.40, 0.235, 0.062), smoothstep(1.7, 1.8, y_) * (1.0 - smoothstep(3.3, 3.4, y_)));
        for (int t_ = 0; t_ < 2; t_++) { float mid = t_ == 0 ? 5.35 : 7.60, tall = t_ == 0 ? 0.58 : 0.62, pit = 1.02, k_ = floor(vOwn.z / pit + 0.5); vec2 o_ = abs(vec2(vOwn.z - k_ * pit, y_ - mid)) - vec2(0.36, tall); float in_ = max(o_.x, o_.y), pane = step(in_, 0.0) * step(abs(k_), 4.5);
          vec2 bar = abs(fract(vec2((vOwn.z - k_ * pit) / 0.24 + 0.5, (y_ - mid) / 0.29)) - 0.5); float lead = smoothstep(0.40, 0.46, max(bar.x, bar.y)) * smoothstep(0.12, 0.03, px); c = mix(c, vec3(0.42, 0.38, 0.30), step(in_, 0.10) * step(abs(k_), 4.5)); c = mix(c, mix(vec3(0.010, 0.012, 0.014), vec3(0.30, 0.27, 0.21), lead), pane); fineR = mix(fineR, 0.12, pane); fineGlow += vec3(1.0, 0.52, 0.17) * pane * (1.0 - lead) * (t_ == 0 ? 0.30 : 0.62) * (0.6 + 0.4 * h11(k_ + 3.0)) * uLit / uShown; }
        float rail_ = 1.0 - smoothstep(0.04, 0.07 + px, min(min(abs(y_ - 4.55), abs(y_ - 6.12)), min(abs(y_ - 6.80), abs(y_ - 8.45)))); c = mix(c, ochre, rail_); float bal = step(6.12, y_) * step(y_, 6.80) * smoothstep(0.30, 0.20, abs(fract(vOwn.z / 0.30) - 0.5)); c = mix(c, ochre * 0.8, bal * mix(0.45, 1.0, smoothstep(0.2, 0.05, px))); vec2 ro_ = vec2((fract(z_ / 0.86) - 0.5) * 0.86, y_ - 9.0); float rr_ = length(ro_), carve = 0.8 * (1.0 - smoothstep(0.03, 0.07 + px, abs(rr_ - 0.24))) + 0.7 * (1.0 - smoothstep(0.07, 0.11 + px, rr_)); carve = step(8.45, y_) * mix(carve, 0.22, smoothstep(0.05, 0.16, px)); c = mix(c, ochre, min(carve, 0.85)); }
      c = mix(c, vec3(dot(c, vec3(0.33))) * vec3(1.02, 1.0, 0.93) * 0.62 + 0.012, ${faded.toFixed(2)});`);
    // Paint that has had two winters on it: dull, so that a low sun along her side does not turn the black to cream.
    sh.fragmentShader = swap(sh.fragmentShader, "fineR = mix(mix(0.42, 0.62, g), 0.5, cu);", "fineR = mix(mix(0.74, 0.90, g), 0.5, cu); fineF = 0.018;");
  };
  m.customProgramCacheKey = () => `${key}|two decks ${faded}`;
}

const FURLED: SailLook = { shown: false, reef: 0, gear: false, flogging: false };
/** How a sail partly set is drawn: in its gear until it is let fall, then hoisted or sheeted home. */
const setting = (k: number, flogging = false): SailLook => (k <= 0.03 ? FURLED : k < 0.25 ? { shown: false, reef: 0, gear: true, flogging: false } : { shown: true, reef: 3.4 * (1 - (k - 0.25) / 0.75), gear: false, flogging: flogging || k < 0.92 });

export class Fleet {
  readonly root = new THREE.Group(); private readonly all = new Map<string, Craft>(); private readonly ropes: Ropes; private readonly models = new Map<string, () => Craft>(); private frame = 0;
  /** Where lanterns hang on what is drawn now: place and strength. */
  lamps: [number, number, number, number][] = [];
  constructor(private readonly light: Light, private readonly shared: Shared, private readonly shapes: Shapes) { this.ropes = new Ropes(light); }

  private ship(kind: Kind, shape: ShipShape, o: { two?: boolean; /** What the light is still to dress, and what it need not. */ flag?: THREE.Object3D; extra?: THREE.Object3D } = {}): Craft {
    const model = buildShip(shape, { sails: sailMaker, hull: hullMaker }), root = model.root; if (o.flag) root.add(o.flag);
    if (NAVAL.has(kind)) model.update({ braces: {}, sails: {}, lost: [], windFrom: 0, time: 0, colours: "british", pennant: "british" }); // so that her flags are made, and dressed with her
    this.light.dress(root, madeOf); for (const f of model.flagsRoot.children) this.dressed.add(f); model.glow(0); if (o.extra) root.add(o.extra);
    if (o.two) root.traverse((x) => { const m = (x as THREE.Mesh).material as THREE.Material | undefined; if (m?.userData?.hull && !m.userData.hull.inside) twoDecks(m, this.shared, 0); });
    if (NAVAL.has(kind)) root.traverse((x) => { const m = (x as THREE.Mesh).material as THREE.MeshLambertMaterial | undefined; if (!m?.color) return; if (m.color.getHex() === 0xe2dac6) x.scale.set(1.7, 1.55, 1); else if (m.color.getHex() === 0x2e2419 && x.children.length) x.scale.set(1.4, 1.4, 1); });
    if (kind === "flagship") { const k = 1.55, h = shape.hull; model.flagsRoot.scale.setScalar(k); model.flagsRoot.position.set((-h.lwl / 2 - 0.3) * (1 - k) - 1.2, (h.rail + 0.6) * (1 - k) + 2.6, 0); }
    if (kind === "flagship" || kind === "frigate" || kind === "sheerhulk") root.traverse((x) => { const h = x as THREE.Mesh; if ((h.material as THREE.Material | undefined)?.userData?.hull) tuck(h, shape.hull.lwl, kind === "frigate" ? 3.4 : 4.6); });
    this.ropes.make(root, (l) => (l.geometry.drawRange.count < Infinity ? 0.013 : l.parent === root ? 0.028 : 0.008), false);
    return { kind, root, model, shape, drawn: -1, phase: 0 };
  }
  private build(v: Vessel): Craft {
    const s = this.shapes;
    switch (v.kind) {
      case "flagship": return this.ship("flagship", s.flagship, { two: true, flag: this.flag(s.flagship), extra: this.galleries(s.flagship) });
      case "frigate": return this.ship("frigate", s.frigate);
      case "pelican": return this.ship("pelican", s.pelican);
      case "ordinary": { const h = ORDINARY(s.flagship); return { kind: "ordinary", root: this.laidUp(h), model: null, shape: h, drawn: 0, phase: 0 }; }
      case "sheerhulk": return this.ship("sheerhulk", HULK(s.flagship), { extra: this.sheers(s.flagship) });
      case "hoy": return this.ship("hoy", HOY);
      case "lighter": return this.ship("lighter", { ...HOY, id: "lighter", sails: [], masts: [{ id: "main", x: 2.4, rake: 1.5, tops: [9.5], radius: 0.15 }] });
      case "boat": return this.boat();
      case "buoy": return { kind: "buoy", root: this.buoy(), model: null, shape: null, drawn: 0, phase: 0 };
    }
  }

  // ---------------------------------------------------------------- what the ship builder does not make

  private stuff: THREE.Material | null = null;
  /** Wood, boards, cloth and rope for what is made here: 0 grey boards, 1 dark spar, 2 iron and tar, 3 a blue coat, 4 skin, 5 white shirt, 6 red. */
  private get woods(): THREE.Material {
    return (this.stuff ??= made(this.light, "woods", this.shared, /* glsl */ `
      int w_ = int(aWhat + 0.5); float g = f2s(vOwn.xy * vec2(0.9, 3.1) + vOwn.z), px = length(fwidth(vM)); vec3 c = vec3(0.12);
      if (w_ == 0) { float b = vM.y / 0.30, near_ = smoothstep(0.35, 0.06, px); c = mix(vec3(0.150, 0.140, 0.122), vec3(0.090, 0.080, 0.066), h11(floor(b) + aSeed)) * (0.7 + 0.6 * g); c *= 1.0 - 0.5 * near_ * (1.0 - smoothstep(0.0, 0.12, fract(b))); fineR = 0.9; }
      else if (w_ == 1) { c = vec3(0.135, 0.092, 0.052) * (0.7 + 0.6 * g); fineR = 0.7; }
      else if (w_ == 2) { c = vec3(0.022, 0.020, 0.018); fineR = 0.6; }
      else if (w_ == 3) { c = vec3(0.022, 0.028, 0.050); fineR = 0.95; } else if (w_ == 4) { c = vec3(0.30, 0.17, 0.11); fineR = 0.7; } else if (w_ == 5) { c = vec3(0.40, 0.37, 0.31); fineR = 0.95; }
      else if (w_ == 7) { float y_ = vM.y; vec3 ochre = vec3(0.36, 0.215, 0.065); c = vec3(0.012, 0.013, 0.020); if (y_ < 8.3) for (int t_ = 0; t_ < 2; t_++) { float mid = t_ == 0 ? 5.35 : 7.60, k_ = floor(vM.x / 0.92 + 0.5); vec2 o_ = abs(vec2(vM.x - k_ * 0.92, y_ - mid)) - vec2(0.31, 0.55); float in_ = max(o_.x, o_.y), pane = step(in_, 0.0); c = mix(c, vec3(0.42, 0.38, 0.30), step(in_, 0.10)); c = mix(c, vec3(0.010, 0.012, 0.014), pane); fineR = mix(fineR, 0.12, pane); fineGlow += vec3(1.0, 0.52, 0.17) * pane * 0.35 * uLit / uShown; }
        float px2 = fwidth(vM.y), rail_ = 1.0 - smoothstep(0.05, 0.08 + px2, min(min(abs(y_ - 4.45), abs(y_ - 6.2)), min(abs(y_ - 6.75), abs(y_ - 8.4)))); vec2 ro_ = vec2((fract(vM.x / 0.86) - 0.5) * 0.86, y_ - 9.0); float rr_ = length(ro_), carve = 0.8 * (1.0 - smoothstep(0.03, 0.07 + px, abs(rr_ - 0.24))) + 0.7 * (1.0 - smoothstep(0.07, 0.11 + px, rr_)); carve = step(8.45, y_) * mix(carve, 0.22, smoothstep(0.05, 0.16, px2)); c = mix(c, ochre, max(rail_, min(carve, 0.85))); }
      else if (w_ == 11 || w_ == 12) { // An old ship's side: black gone grey, ochre gone to putty, rust under the bolts, green where the wet lies.
        float hy = vM.y - 1.0, x_ = vM.x, st_ = f2s(vec2(x_ * 1.9, hy * 0.35)), run_ = f2s(vec2(x_ * 3.7 + 9.0, hy * 0.22)), pl_ = fract(hy / 0.30), near_ = smoothstep(0.25, 0.05, px); vec3 blk = vec3(0.036, 0.034, 0.031), old = vec3(0.185, 0.150, 0.092);
        float y1 = smoothstep(1.9, 2.0, hy) * (1.0 - smoothstep(3.7, 3.8, hy)) + smoothstep(4.6, 4.7, hy) * (1.0 - smoothstep(6.3, 6.4, hy)); c = mix(blk, old, y1 * (0.55 + 0.45 * st_)); c *= 0.62 + 0.75 * st_; c = mix(c, vec3(0.15, 0.075, 0.035), 0.55 * smoothstep(0.58, 0.78, run_)); c = mix(c, vec3(0.055, 0.068, 0.030), 0.8 * smoothstep(0.50, 0.70, f2s(vec2(x_ * 0.55, hy * 0.8)) + 0.12 * (1.0 - smoothstep(0.0, 3.0, hy)))); c = mix(vec3(0.026, 0.034, 0.016), c, smoothstep(0.1, 0.9, hy + 0.7 * (st_ - 0.5)));
        for (int d_ = 0; d_ < 2; d_++) { float mid = d_ == 0 ? 2.8 : 5.45, u_ = (x_ - 4.0 + (d_ == 0 ? 0.0 : 1.5)) / 3.0, k_ = floor(u_ + 0.5); if (w_ == 12) { u_ = x_ / 1.3; k_ = floor(u_ + 0.5); mid = d_ == 0 ? 5.2 : 7.4; } vec2 o_ = abs(vec2((u_ - k_) * (w_ == 12 ? 1.3 : 3.0), hy - mid)) - vec2(0.46, w_ == 12 ? 0.55 : 0.44); float in_ = max(o_.x, o_.y); if (w_ == 11 && (k_ < 0.5 || k_ > 12.5)) continue; c = mix(c, vec3(0.011), max(0.6 * (1.0 - smoothstep(0.03, 0.06 + 0.6 * px, abs(in_))), (w_ == 12 ? 0.85 : step(0.7, h11(k_ * 3.1 + float(d_) * 7.0))) * (1.0 - smoothstep(0.0, 0.04 + 0.6 * px, in_)))); }
        c *= 1.0 - 0.40 * near_ * (1.0 - smoothstep(0.0, 0.10, min(pl_, 1.0 - pl_))); float wale = smoothstep(1.35, 1.45, hy) * (1.0 - smoothstep(1.8, 1.9, hy)) + smoothstep(3.9, 4.0, hy) * (1.0 - smoothstep(4.4, 4.5, hy)); c *= 1.0 - 0.25 * wale; fineN = normalize(fineN + vec3(0.0, 0.35 * wale * near_, 0.0)); fineR = 0.85; }
      else if (w_ == 9) { c = vec3(0.010, 0.0098, 0.0095) * (0.8 + 0.5 * g); fineR = 0.5; } else if (w_ == 10) { c = vec3(0.30, 0.18, 0.055); fineR = 0.6; }
      else if (w_ == 8) { c = vec3(0.10, 0.09, 0.06); fineR = 0.2; fineGlow += vec3(1.0, 0.55, 0.20) * 0.9 * uLit / uShown; } else { c = vec3(0.20, 0.030, 0.022); fineR = 0.95; }
      diffuseColor.rgb = c; fineF = 0.02;`, { attributes: ["aWhat", "aSeed"], parameters: { side: THREE.DoubleSide } }));
  }
  private spar(f: Faces, a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, what = 1): void {
    const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r1, r0, d.length(), 10, 1), m = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)); f.add(g, what, r0 * 9, m);
  }
  private lines(pts: number[]): THREE.LineSegments { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3)); return new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x1a140f })); }
  private hulk: THREE.BufferGeometry | null = null;
  /** A ship in ordinary: her masts out, roofed over with boards from end to end; her sides as three winters have left them, weed at the water, moss in the seams. */
  private laidUp(s: ShipShape): THREE.Object3D {
    const root = new THREE.Group(), g = (this.hulk ??= (() => {
      const f = new Faces(), L = s.hull.lwl * 0.94, B = s.hull.beam * 0.47, n = 26, m = 11;
      // Her lines: full amidships, fine under the counter and round in the bow, tumbling home above the wale, with a deep sheer.
      const top = (u: number) => 8.3 + 2.3 * Math.max(0, -u) ** 2.1 + 1.1 * Math.max(0, u) ** 2.4, pt = (i: number, j: number, z: number): [number, number, number] => { const u = -1 + (2 * i) / n, t = j / m, y = -1.0 + (top(u) + 1.0) * t, low = Math.max(0, 1 - (y + 1) / 5), aft = Math.max(0, -u - 0.72) / 0.28, fore = Math.max(0, u - 0.45) / 0.55, w = (u > 0 ? Math.sqrt(Math.max(0, 1 - fore ** 2.3)) : 1 - 0.20 * aft - 0.62 * aft * low) * (1 - 0.17 * Math.max(0, (y - 2.6) / 6) ** 1.2) * (1 - 0.10 * low); return [u * L / 2 + (u > 0.6 ? ((u - 0.6) / 0.4) * 0.16 * y : 0) - (u < -0.8 ? ((-u - 0.8) / 0.2) * 0.20 * Math.max(0, y - 3) : 0), y, z * B * w]; };
      for (const z of [1, -1]) for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const c = [pt(i, j, z), pt(i + 1, j, z), pt(i + 1, j + 1, z), pt(i, j + 1, z)], t = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, k]) => [(a! / n) * L, (k! / m) * 9.3] as [number, number]); f.face(z > 0 ? c : c.slice().reverse(), z > 0 ? t : t.slice().reverse(), 11, 1); }
      for (let j = 0; j < m; j++) { const a = pt(0, j, 1), b = pt(0, j, -1), c = pt(0, j + 1, -1), d = pt(0, j + 1, 1); f.face([b, a, d, c], [[b[2], (j / m) * 9.3], [a[2], (j / m) * 9.3], [d[2], ((j + 1) / m) * 9.3], [c[2], ((j + 1) / m) * 9.3]], 12, 1); }
      // The housing: boards on a frame, following her sheer, in lengths; a stove's pipe; a guard-boat's stage at her side.
      for (let i = 1; i < n - 3; i++) for (const z of [1, -1]) { const e = (k: number, r: boolean): [number, number, number] => { const u = -1 + (2 * k) / n, p = pt(k, m, z); return r ? [p[0], top(u) + 3.9 - 0.25 * Math.sin(k * 0.9), 0] : [p[0], top(u) + 0.9, p[2] * 0.98]; }, q = [e(i, false), e(i + 1, false), e(i + 1, true), e(i, true)], t: [number, number][] = [[i * 2, 0], [i * 2 + 2, 0], [i * 2 + 2, 7], [i * 2, 7]]; f.face(z > 0 ? q : q.slice().reverse(), z > 0 ? t : t.slice().reverse(), 0, 3 + Math.floor(i / 4)); const p0 = pt(i, m, z), p1 = pt(i + 1, m, z), w = [p0, p1, q[1]!, q[0]!], wt: [number, number][] = [[0, 0], [2, 0], [2, 0.9], [0, 0.9]]; f.face(z > 0 ? w : w.slice().reverse(), wt, 0, 9); }
      for (const [k, s_] of [[1, -1], [n - 3, 1]] as const) { const u = -1 + (2 * k) / n, a = pt(k, m, 1), b = pt(k, m, -1), y = top(u); const q: [number, number, number][] = [[a[0], y, a[2]], [b[0], y, b[2]], [b[0], y + 0.9, b[2]], [b[0], y + 3.9, 0], [a[0], y + 0.9, a[2]]], t: [number, number][] = [[a[2], 0], [b[2], 0], [b[2], 0.9], [0, 3.9], [a[2], 0.9]]; f.face(s_ > 0 ? q : q.slice().reverse(), s_ > 0 ? t : t.slice().reverse(), 0, 7); }
      const pipe = new THREE.CylinderGeometry(0.18, 0.18, 2.2, 8); pipe.translate(-8, 13.0, 0.6); f.add(pipe, 2, 4); const box = new THREE.BoxGeometry(2.4, 1.6, 2.2); box.translate(4, 12.4, 0); f.add(box, 0, 8);
      this.spar(f, new THREE.Vector3(L / 2 + 0.2, 7.6, 0), new THREE.Vector3(L / 2 + 6.5, 10.4, 0), 0.34, 0.30, 1);
      for (const x of [-15, 9]) this.spar(f, new THREE.Vector3(x, -1, B + 0.3), new THREE.Vector3(x, 7.5, B - 0.2), 0.16, 0.16, 1); return f.geometry();
    })()), p: number[] = []; root.add(new THREE.Mesh(g, this.woods)); p.push(23, 5.6, 0, 40, -0.6, 3, 23, 5.6, 0, 40, -0.6, -3); const lines = this.lines(p); root.add(lines); this.ropes.make(root, () => 0.09, false); return root;
  }
  /** The sheers: two great spars with their heels on her side, leaning out over it, and a third behind, stayed from her mast; with them the masts of ships are lifted in and out. */
  private sheers(s: ShipShape): THREE.Object3D {
    const f = new Faces(), root = new THREE.Group(), y = s.hull.rail - 2.2, B = s.hull.beam * 0.42, V = (x: number, yy: number, z: number) => new THREE.Vector3(x, yy, z), head = V(3, 37, 13.5), mast = V(-2, 34, 0);
    this.spar(f, V(-5.5, y, B), head.clone().add(V(-0.5, 1.4, 0.4)), 0.46, 0.30); this.spar(f, V(11.5, y, B), head.clone().add(V(0.5, 1.4, 0.4)), 0.46, 0.30); this.spar(f, V(-2, y - 1, 0), mast, 0.55, 0.32); this.spar(f, V(1.5, y, -B * 0.5), head.clone().add(V(0, -1.5, -0.6)), 0.36, 0.26);
    for (let i = 0; i < 4; i++) this.spar(f, head.clone().add(V(-0.9, 0.4 + i * 0.12, 0)), head.clone().add(V(0.9, 0.4 + i * 0.12, 0.1)), 0.07, 0.07, 2);
    const p: number[] = [], line = (a: THREE.Vector3, b: THREE.Vector3) => p.push(a.x, a.y, a.z, b.x, b.y, b.z);
    for (let i = -2; i <= 2; i++) line(head.clone().add(V(0.12 * i, 0, 0)), mast.clone().add(V(0.1 * i, -0.4 * Math.abs(i), 0))); for (const x of [-14, -8, 8, 14]) for (const k of [0, 3]) line(mast.clone().add(V(0, -k, 0)), V(x, y, -B)); for (const x of [-20, 20]) line(mast, V(x, y, 0));
    for (let i = 0; i < 4; i++) line(head.clone().add(V(0.14 * (i - 1.5), 0, 0.3)), V(3 + 0.08 * (i - 1.5), 9.5, 13.8)); line(V(3, 9.5, 13.8), V(3, 7.8, 13.8));
    const b = new THREE.BoxGeometry(0.8, 1.2, 0.5); b.translate(3, 9.2, 13.8); f.add(b, 2, 1); for (const x of [-16, -11, 16]) { const h = new THREE.BoxGeometry(4, 2.6, 6); h.translate(x, y + 0.6, 0); f.add(h, 0, x); }
    root.add(new THREE.Mesh(f.geometry(), this.woods), this.lines(p)); return root;
  }
  /** Her quarter galleries, standing out from each side abreast of the cabins, with the carved work over her stern. */
  private galleries(s: ShipShape): THREE.Object3D {
    const f = new Faces(), L = s.hull.lwl, plan = [[-L / 2 + 5.9, -0.25], [-L / 2 + 5.0, 0.62], [-L / 2 + 0.6, 0.92], [-L / 2 - 0.75, 0.75], [-L / 2 - 0.75, -1.2]] as const, half = 5.15;
    for (const z of [1, -1]) {
      const tiers = [[3.0, 0.15], [4.35, 0.95], [6.25, 1.0], [6.75, 1.0], [8.35, 0.98], [9.0, 0.45], [9.35, 0.05]] as const; const pt = (i: number, k: number): [number, number, number] => { const [x, o] = plan[i]!, [y, g] = tiers[k]!; return [x + (1 - g) * (i === 0 ? -1.2 : i > 2 ? 0.4 : 0), y, z * (half + (o + 0.1) * g)]; };
      for (let k = 0; k + 1 < tiers.length; k++) { let run = 0; for (let i = 0; i + 1 < plan.length; i++) { const w = Math.hypot(plan[i + 1]![0] - plan[i]![0], plan[i + 1]![1] - plan[i]![1]), q = [pt(i, k), pt(i + 1, k), pt(i + 1, k + 1), pt(i, k + 1)], u = [[run, tiers[k]![0]], [run + w, tiers[k]![0]], [run + w, tiers[k + 1]![0]], [run, tiers[k + 1]![0]]] as [number, number][]; f.face(z > 0 ? q.reverse() : q, z > 0 ? u.reverse() : u, 7, 1); run += w; } }
    }
    // The poop: her sides a deck higher abaft the mizzen, black, with its rail.
    const poop = (x: number) => 5.35 + 0.75 * Math.min(1, (x + L / 2) / 14), hi = 10.75; for (const z of [1, -1]) for (let i = 0; i < 8; i++) { const x0 = -L / 2 - 0.5 + i * 1.75, x1 = x0 + 1.75, e = (x: number) => 9.05 + 0.25 * ((-x) / 26) ** 2, q: [number, number, number][] = [[x0, e(x0) - 0.2, z * poop(x0)], [x1, e(x1) - 0.2, z * poop(x1)], [x1, hi + 0.1 * (1 - i / 8), z * (poop(x1) - 0.18)], [x0, hi + 0.1 * (1 - i / 8), z * (poop(x0) - 0.18)]], t: [number, number][] = [[x0, 0], [x1, 0], [x1, 1], [x0, 1]]; f.face(q, t, 9, 1); f.face(q.slice().reverse(), t, 9, 1); this.spar(f, new THREE.Vector3(...q[3]!), new THREE.Vector3(...q[2]!), 0.09, 0.09, 10); }
    f.face([[-L / 2 + 13.5, 9.9, 5.9], [-L / 2 + 13.5, 9.9, -5.9], [-L / 2 - 0.4, 9.9, -5.2], [-L / 2 - 0.4, 9.9, 5.2]], [[0, 0], [12, 0], [12, 14], [0, 14]], 0, 3);
    { const r = new THREE.BoxGeometry(1.5, 6.6, 0.42); r.translate(-L / 2 - 0.7, 1.9, 0); f.add(r, 9, 2); }
    // The taffrail, arched, on the head of the stern; and three lanterns over it.
    const n = 14, arch = (i: number) => { const u = (i / n) * 2 - 1; return [-L / 2 - 0.62, 10.7 + 0.9 * (1 - u * u) + 0.12, u * 5.15] as [number, number, number]; };
    for (let i = 0; i < n; i++) { const a = arch(i), b = arch(i + 1); f.face([[a[0], 8.6, a[2]], [b[0], 8.6, b[2]], b, a], [[a[2], 8.6], [b[2], 8.6], [b[2], b[1]], [a[2], a[1]]], 7, 2); }
    for (const z of [-2.6, 0, 2.6]) { const k = z ? 1 : 1.25, g = new THREE.CylinderGeometry(0.30 * k, 0.20 * k, 0.95 * k, 6); g.translate(-L / 2 - 1.1, 12.5, z); f.add(g, 8, z); const c = new THREE.ConeGeometry(0.34 * k, 0.35, 6); c.translate(-L / 2 - 1.1, 12.5 + 0.62 * k, z); f.add(c, 2, z); this.spar(f, new THREE.Vector3(-L / 2 - 0.6, 11.1, z), new THREE.Vector3(-L / 2 - 1.1, 12.1, z), 0.05, 0.05, 2); }
    return new THREE.Mesh(f.geometry(), this.woods);
  }
  private buoy(): THREE.Object3D { const f = new Faces(), g = new THREE.LatheGeometry([[0, -0.6], [0.5, -0.5], [0.95, 0], [0.9, 0.5], [0.45, 0.95], [0, 1.0]].map(([x, y]) => new THREE.Vector2(x!, y!)), 14); f.add(g, 0, 3); const t = new THREE.TorusGeometry(0.28, 0.06, 6, 14); t.translate(0, 1.2, 0); f.add(t, 2, 1); return new THREE.Mesh(f.geometry(), this.woods); }

  private crew: THREE.BufferGeometry | null = null;
  /** A ship's boat with her people sitting to their oars. */
  private boat(): Craft {
    const c = this.ship("boat", CUTTER_SHAPE), g = (this.crew ??= (() => {
      const f = new Faces(); const man = (x: number, y: number, z: number, coat: number) => { const b = new THREE.CapsuleGeometry(0.17, 0.42, 3, 8); b.scale(0.85, 1, 1.15); b.translate(x, y + 0.42, z); f.add(b, coat, x); const h = new THREE.SphereGeometry(0.115, 8, 6); h.translate(x, y + 0.92, z); f.add(h, 4, x); const t = new THREE.CylinderGeometry(0.11, 0.13, 0.13, 8); t.translate(x, y + 1.03, z); f.add(t, 2, x); };
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) man(2.0 - i * 1.05, 0.10, s * 0.42, i % 3 === 1 ? 6 : i % 2 ? 5 : 3); man(-2.85, 0.18, 0, 3); man(-2.2, 0.15, -0.4, 3); return f.geometry(); })());
    c.root.add(new THREE.Mesh(g, this.woods)); return c;
  }

  /** Those of the ships' flags that have been lit. */
  private readonly dressed = new WeakSet<THREE.Object3D>();
  private flags: { mesh: THREE.Mesh; at: THREE.Vector3; len: number; hoist: number }[] = [];
  /** A rear-admiral's flag at her mizzen truck: he is of the red, as her ensign says. */
  private flag(s: ShipShape): THREE.Object3D {
    const z = s.masts.find((m) => m.id === "mizzen")!, top = z.tops.at(-1)!, len = 5.6, hoist = 3.7, g = new THREE.PlaneGeometry(1, 1, 16, 6), mesh = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0xc8102e, side: THREE.DoubleSide, map: blank(), fog: false })); mesh.frustumCulled = false;
    this.flags.push({ mesh, at: new THREE.Vector3(z.x - (top - 6.9) * Math.tan(z.rake * RAD), top + 0.1, 0), len, hoist }); return mesh;
  }

  // ---------------------------------------------------------------- each picture

  private rig(c: Craft, v: Vessel, t: number): void {
    const s = c.shape!, off = ((WIND.from - v.heading + 540) % 360) - 180, looks: Record<string, SailLook> = {}, q = v.sails;
    for (const x of s.sails) {
      const n = x.id; let k = 0;
      if (q) k = n.includes("topgallant") || n.includes("royal") ? (n.includes("royal") ? 0 : q.topgallants) : n.includes("staysail") ? 0 : n.endsWith("topsail") ? q.topsails * (n[0] === "m" ? 1 : 0.94) : n === "jib" ? q.jib : n === "fore-course" ? q.foresail : n === "foresail" ? q.jib : n === "spanker" || n === "mainsail" ? q.spanker : 0;
      looks[n] = setting(k, c.kind === "flagship" && t < 26 && k > 0.3 && x.kind === "square");
    }
    const lee = off >= 0 ? 1 : -1, br = q ? (c.kind === "hoy" ? { ...hoyTrim(off) } : { fore: q.fore, main: q.main, mizzen: q.main, head: lee * 14, spanker: lee * 20, stay: lee * 16 }) : { fore: 90, main: 90, mizzen: 90, head: 0, spanker: 0, stay: 0 };
    // The wind she feels is the true one less her own way.
    const wx = -Math.sin(WIND.from * RAD) * WIND.speed - Math.sin(v.heading * RAD) * v.speed, wy = -Math.cos(WIND.from * RAD) * WIND.speed - Math.cos(v.heading * RAD) * v.speed, from = (Math.atan2(-wx, -wy) / RAD + 360) % 360, felt = ((from - v.heading + 540) % 360) - 180;
    const naval = NAVAL.has(c.kind);
    c.model!.update({ braces: br, sails: looks, lost: [], windFrom: felt, windSpeed: Math.hypot(wx, wy), time: t, colours: naval ? "british" : null, pennant: naval && c.kind !== "flagship" ? "british" : null });
    // Her blown flags come from the server when she is made and lit already: they are lit as they come, or they are black.
    for (const f of c.model!.flagsRoot.children) if (!this.dressed.has(f)) { this.dressed.add(f); this.light.dress(f, madeOf); }
    c.model!.flagsRoot.visible = this.colours; // hauled down at sunset; and not unmade, or they would come back undressed
    if (c.kind === "flagship") for (const f of this.flags) wave(f, felt, Math.hypot(wx, wy), t);
  }
  /** Flown by day; they come down with the sun. */
  colours = true;

  update(vs: readonly Vessel[], t: number, height: (x: number, z: number) => number, eye: THREE.Vector3, close: boolean): void {
    this.frame++; const seen = new Set<string>(); this.lamps = [];
    for (const v of vs) {
      seen.add(v.id); let c = this.all.get(v.id); if (!c) { c = this.build(v); c.phase = this.all.size; this.all.set(v.id, c); this.root.add(c.root); }
      c.root.visible = true; const p = placed(v.a, v.d), a = v.heading * RAD, big = v.kind === "flagship" || v.kind === "frigate" || v.kind === "ordinary" || v.kind === "sheerhulk", y = big ? 0.2 * height(p.x, p.z) : v.kind === "pelican" ? 0.4 * height(p.x, p.z) : height(p.x, p.z);
      c.root.position.set(p.x, y + (v.kind === "boat" ? 0.10 : 0), p.z); c.root.rotation.set(v.heel * RAD + (v.kind === "boat" ? 0.03 * Math.sin(t * 1.3 + c.phase) : v.kind === "buoy" ? 0.12 * Math.sin(t * 0.9 + c.phase) : 0), Math.PI / 2 - a, v.kind === "boat" ? 0.012 * Math.sin(t * 2.3 + c.phase) : 0);
      const far = Math.hypot(p.x - eye.x, p.z - eye.z);
      if (c.model) {
        if (v.kind === "boat") c.model.oars(v.going ?? "lying", 8, t);
        c.model.detail(close ? 100 : far); const steady = !v.sails && v.kind !== "flagship", idle = v.kind === "ordinary" || v.kind === "sheerhulk" || v.kind === "lighter" || v.kind === "boat";
        if (c.drawn < 0 || Math.abs(t - c.drawn) > 5 || (!idle && (!steady || (this.frame + c.phase) % 3 === 0))) { this.rig(c, v, t); c.drawn = t; }
      }
      const hang = (x: number, yy: number, z: number, k: number) => { const q = new THREE.Vector3(x, yy, z).applyEuler(c!.root.rotation).add(c!.root.position); this.lamps.push([q.x, q.y, q.z, k]); };
      if (c.shape && big) { const h = c.shape.hull; hang(h.lwl * 0.5, h.rail + 1.6, 0, v.kind === "ordinary" ? 0.5 : 1); if (v.kind === "flagship" || v.kind === "frigate") { hang(-h.lwl / 2 - 0.8, h.rail + 2.2, 0, 1.2); for (let i = 0; i < (v.kind === "flagship" ? 9 : 4); i++) for (const z of [1, -1]) if (Math.sin(i * 7.1 + z * 2.0) > -0.4) hang(h.lwl * (0.32 - i * 0.075) , v.kind === "flagship" ? (i % 2 ? 5.5 : 2.8) : 2.5, z * h.beam * 0.5, 0.16); } } else if (v.kind === "pelican") hang(-13, 4, 0, 0.8); else if (v.kind === "boat") hang(2.9, 1.0, 0, 0.35); else if (v.kind === "hoy") hang(-7, 3.2, 0, 0.7);
    }
    for (const [id, c] of this.all) if (!seen.has(id)) c.root.visible = false;
  }
  ropesTo(camera: THREE.PerspectiveCamera, high: number): void { this.ropes.update(camera, high); }
  /** What the sea needs to know of them: the one that is under way first. */
  hulls(vs: readonly Vessel[]): HullIn[] {
    const rank: Kind[] = ["flagship", "pelican", "frigate", "sheerhulk", "hoy", "ordinary", "lighter", "boat"];
    return vs.filter((v) => v.kind !== "buoy").sort((p, q) => rank.indexOf(p.kind) - rank.indexOf(q.kind)).map((v) => { const p = placed(v.a, v.d), s = this.all.get(v.id)?.shape?.hull, set = v.sails && v.sails.topsails + v.sails.spanker > 0.6; return { x: p.x, z: p.z, heading: v.heading, length: s?.lwl ?? 10, beam: s?.beam ?? 3, speed: v.speed * (v.kind === "flagship" ? 1.45 : 1), rail: s?.rail ?? 1, tall: set ? (v.kind === "flagship" ? 36 : 14) : (s?.rail ?? 1) + 0.5 }; });
  }
}

/** Her run: below the counter a ship's stern is drawn in to the sternpost, and what is seen from astern is a wine-glass and not a box. */
function tuck(m: THREE.Mesh, L: number, counter: number): void {
  const g = m.geometry = m.geometry.clone(), p = g.getAttribute("position") as THREE.BufferAttribute; g.computeBoundingBox(); const b = g.boundingBox!, up = Math.abs(b.min.y + b.max.y) < 0.2 ? 2 : 1, side = 3 - up;
  for (let i = 0; i < p.count; i++) { const aft = Math.max(0, Math.min(1, (13 - (p.getX(i) + L / 2)) / 13)), low = Math.max(0, Math.min(1, (counter - p.getComponent(i, up)) / counter)); p.setComponent(i, side, p.getComponent(i, side) * (1 - 0.93 * aft ** 1.5 * low ** 0.75)); }
  p.needsUpdate = true; g.computeVertexNormals();
}

let blankMap: THREE.Texture | null = null;
function blank(): THREE.Texture { if (!blankMap) { blankMap = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); blankMap.needsUpdate = true; } return blankMap; }
function wave(f: { mesh: THREE.Mesh; at: THREE.Vector3; len: number; hoist: number }, from: number, speed: number, t: number): void {
  const p = f.mesh.geometry.getAttribute("position") as THREE.BufferAttribute, a = (from + 180) * RAD, fx = Math.cos(a), fy = Math.sin(a), droop = 1.4 * Math.max(0, Math.min(1, 1 - speed / 7)) ** 1.5;
  for (let i = 0; i < p.count; i++) { const u0 = (i % 17) / 16, u = u0 * (0.95 + 0.04 * Math.sin(4.3 * t + 2.2 * Math.floor(i / 17) / 6)), v = Math.floor(i / 17) / 6, w = u * Math.sin(7 * u - 6.3 * t + 0.8 * v) * f.len * 0.055, l = u * f.len; p.setXYZ(i, f.at.x + fx * l * Math.cos(droop) - fy * w, f.at.y - v * f.hoist - l * Math.sin(droop) + 0.055 * f.len * u * Math.sin(5.1 * u - 5.2 * t + 1.1 + 0.9 * v) - 0.10 * f.len * u * u, f.at.z + fy * l * Math.cos(droop) + fx * w); }
  p.needsUpdate = true; f.mesh.geometry.computeVertexNormals();
}
