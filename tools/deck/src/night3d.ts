/**
 * The false lights drawn (docs/design/the-false-lights.md, "On the pages"): rockets, the two lanterns of a signal, a gun's flash,
 * a blue light, our casks, and the lamps of the ships laid out so that they can be counted. Points of light of a size on the
 * glass and not in the sea, as an eye in the dark has them. Lamps are hidden by our own sails and hull; a rocket, a flash or a
 * blue light lights up what is before it, and is drawn over it. Where and when is night-signals.ts's.
 */
import * as THREE from "three";
import type { NightSeen } from "../../../src/present/night-seen.ts";
import type { PovFrame } from "../../../src/present/captain-frame.ts";
import { offsetToScene } from "./geometry.ts";
import { lampPlaces, ourSignalAt, rocketAt, type Shown } from "./night-signals.ts";

const LAMP = 0xffd98a, ROCKET = 0xfff0c8, GUN = 0xffb35a, BLUE = 0x8fc4ff, WHITE = 0xfff4dc;

/** A round light, bright in the middle and soft at the edge. */
export function glow(): THREE.Texture {
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const g = c.getContext("2d")!, r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.22, "rgba(255,255,255,0.85)"); r.addColorStop(0.5, "rgba(255,255,255,0.22)"); r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

interface Dot { x: number; y: number; z: number; colour: number; light: number }

/** Points all of one size. */
class Cloud {
  readonly points: THREE.Points;
  private dots: Dot[] = [];
  private readonly tint = new THREE.Color();
  constructor(scene: THREE.Scene, map: THREE.Texture, size: number, over: boolean, private readonly strength: number) {
    const m = new THREE.PointsMaterial({ map, size, sizeAttenuation: false, fog: false, transparent: true, depthWrite: false, depthTest: !over, vertexColors: true, blending: THREE.AdditiveBlending });
    this.points = new THREE.Points(new THREE.BufferGeometry(), m);
    this.points.frustumCulled = false; this.points.renderOrder = over ? 6 : 1; this.points.visible = false;
    scene.add(this.points);
  }
  put(p: THREE.Vector3, colour: number, light: number): void { if (light > 0.01) this.dots.push({ x: p.x, y: p.y, z: p.z, colour, light }); }
  /** Shows what was put since the last time. */
  show(): void {
    const g = this.points.geometry, d = this.dots;
    this.points.visible = d.length > 0;
    if (d.length) {
      g.setAttribute("position", new THREE.Float32BufferAttribute(d.flatMap((x) => [x.x, x.y, x.z]), 3));
      g.setAttribute("color", new THREE.Float32BufferAttribute(d.flatMap((x) => { this.tint.set(x.colour).multiplyScalar(Math.min(1, x.light) * this.strength); return [this.tint.r, this.tint.g, this.tint.b]; }), 3));
    }
    this.dots = [];
  }
}

export class NightShow {
  private readonly map = glow();
  private readonly lamps: Cloud; private readonly stars: Cloud; private readonly halo: Cloud; private readonly wide: Cloud;
  private readonly right = new THREE.Vector3(); private readonly up = new THREE.Vector3();
  /** `bright`: how many times the view brightens a point of light (the new view's `plain`, 7; the old, 1): a glow so brightened is a flat white disc. */
  constructor(scene: THREE.Scene, bright = 1) {
    this.lamps = new Cloud(scene, this.map, 9, false, bright > 1 ? 0.7 / bright : 1);
    this.stars = new Cloud(scene, this.map, 9, true, bright > 1 ? 4 / bright : 1);
    this.halo = new Cloud(scene, this.map, 60, true, bright > 1 ? 0.9 / bright : 1);
    this.wide = new Cloud(scene, this.map, 240, true, bright > 1 ? 0.22 / bright : 1);
  }

  /** A lamp a little this side of its ship: her own hull and spars do not hide it, whichever side of her it hangs; our sails do. */
  private nearer(at: THREE.Vector3, camera: THREE.PerspectiveCamera): THREE.Vector3 {
    const d = at.distanceTo(camera.position);
    return at.lerp(camera.position, Math.min(25, d * 0.3) / Math.max(1, d));
  }

  /** A place in the picture so many points across and up from `at`. */
  private beside(at: THREE.Vector3, camera: THREE.PerspectiveCamera, across: number, up: number, tall: number): THREE.Vector3 {
    const m = (at.distanceTo(camera.position) * 2 * Math.tan((camera.fov * Math.PI) / 360)) / tall;
    return at.clone().addScaledVector(this.right, across * m).addScaledVector(this.up, up * m);
  }

  /** `night` and the lights are the drawn frame's; `shown`, the flashes being shown at this moment; `tall`, the picture's height (px). */
  update(f: PovFrame, night: NightSeen | undefined, shown: readonly (Shown & { age: number })[], camera: THREE.PerspectiveCamera, tall: number, seaAt: (x: number, z: number) => number): void {
    if (night) {
      camera.updateMatrixWorld(true);
      this.right.setFromMatrixColumn(camera.matrixWorld, 0); this.up.setFromMatrixColumn(camera.matrixWorld, 1);
      for (const l of f.lights ?? []) {
        if (l.kind !== "ship") continue;
        const t = l.id ? f.things.find((x) => x.id === l.id) : undefined, o = offsetToScene(t?.dx ?? l.dx, t?.dy ?? l.dy), at = this.nearer(new THREE.Vector3(o[0], o[1] + l.height + 2, o[2]), camera);
        const did = l.id ? night.did[l.id] : undefined;
        for (const [x, y] of lampPlaces(l.id ? night.lamps[l.id] : undefined, did === "light" || did === "asks")) this.lamps.put(this.beside(at, camera, x, y, tall), LAMP, 0.55 + 0.45 * l.clarity);
      }
      for (const k of night.casks) { const o = offsetToScene(k.dx, k.dy); this.lamps.put(new THREE.Vector3(o[0], Math.max(0, seaAt(o[0], o[2])) + 1.5, o[2]), LAMP, 0.9); }
      for (const s of shown) this.flash(s.of === "ours" ? { ...s, ...ourSignalAt(f) } : s, camera, tall);
    }
    for (const c of [this.lamps, this.stars, this.halo, this.wide]) c.show();
  }

  private flash(s: Shown & { age: number }, camera: THREE.PerspectiveCamera, tall: number): void {
    const o = offsetToScene(s.dx, s.dy), at = new THREE.Vector3(o[0], 0, o[2]);
    const high = (h: number) => at.clone().setY(h);
    if (s.what === "rocket") {
      const r = rocketAt(s.age), p = high(r.height + 6);
      if (!r.stars.length) {
        this.halo.put(p, ROCKET, r.light);
        for (let i = 1; i <= 7; i++) this.stars.put(high(6 + r.height * (1 - i * 0.09)), GUN, 0.8 - i * 0.1);
        return;
      }
      this.wide.put(p, ROCKET, 0.75 * r.light); this.halo.put(p, WHITE, r.light);
      // Its stars, about the burst: so many metres there, and never so few points of the picture that they cannot be told from a lamp.
      const px = Math.max(1, (0.9 * at.distanceTo(camera.position) * 2 * Math.tan((camera.fov * Math.PI) / 360)) / tall);
      for (const x of r.stars) this.stars.put(p.clone().addScaledVector(this.right, x.across * px).add(new THREE.Vector3(0, x.up * px, 0)), WHITE, 0.4 + r.light);
      return;
    }
    if (s.what === "lanterns") { const p = high(25), k = s.age > 8 ? 9 - s.age : 1; for (const x of [-6, 6]) { const q = this.beside(p, camera, x, 0, tall); this.stars.put(q, WHITE, k); this.halo.put(q, WHITE, 0.55 * k); } return; }
    if (s.what === "blue") { const p = high(8), k = (0.85 + 0.15 * Math.sin(s.age * 23)) * Math.min(1, 14 - s.age); this.wide.put(p, BLUE, 0.8 * k); this.halo.put(p, BLUE, k); this.stars.put(p, WHITE, k); return; }
    if (s.what === "light") { const p = high(5); this.stars.put(p, WHITE, 1); this.halo.put(p, WHITE, 0.4); return; }
    // Only heard, a gun shows nothing: its words stand on the bearing.
    if (s.heard) return;
    const p = high(4), k = s.age < 0.18 ? 1 : Math.max(0, 1 - (s.age - 0.18) / 1.1) ** 2;
    this.wide.put(p, GUN, 0.8 * k); this.halo.put(p, WHITE, k); this.stars.put(p, WHITE, k);
  }
}
