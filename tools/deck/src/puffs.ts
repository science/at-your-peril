/**
 * The guns' smoke (docs/design/the-deck-drawn.md, "As built"): a flash and a puff of smoke where a
 * gun fires, drawn where a ball is first seen. Decoration only: thin (never more than half opaque),
 * gone in `PUFF_LIFE` seconds of game time, drifting downwind. Smoke that hides things is a matter for
 * the rule of sight and is not drawn (the plan's "Out of scope").
 */
import * as THREE from "three";

/** How long a puff lasts (s of game time). */
export const PUFF_LIFE = 14;

/** A puff `age` s old in a wind of `wind` m/s: the flash (0 to 1), its radius (m), how far it has risen and drifted (m), and how opaque it is. */
export function puffAt(age: number, wind: number): { flash: number; radius: number; rise: number; drift: number; opacity: number } {
  if (age < 0 || age >= PUFF_LIFE) return { flash: 0, radius: 0, rise: 0, drift: 0, opacity: 0 };
  const flash = age < 0.25 ? 1 - age / 0.25 : 0;
  const radius = 1.5 + 6 * (1 - Math.exp(-age / 1.2)) + 0.35 * age;
  const rise = 0.25 * age;
  const drift = 0.6 * wind * age;
  const opacity = 0.5 * Math.min(1, age / 0.2) * (1 - age / PUFF_LIFE) ** 1.5;
  return { flash, radius, rise, drift, opacity };
}

/** A musket's smoke is spent so many times sooner than a gun's. ESTIMATE. */
export const SMALL_QUICK = 2.2;
/** A puff of a small arm: its breadth and its rise by its size. */
export function smaller(p: ReturnType<typeof puffAt>, size: number): ReturnType<typeof puffAt> { return size >= 1 ? p : { ...p, radius: p.radius * size, rise: p.rise * 0.5, drift: p.drift / SMALL_QUICK }; }

/**
 * Where the gun was, from where its ball is first seen (m east, m north of our ship) and the ships
 * near (their centres and half-breadths): at the side of a ship within 80 m, toward the ball; else
 * where the ball was seen.
 */
export function muzzleOf(ball: { dx: number; dy: number }, ships: readonly MuzzleShip[]): { dx: number; dy: number } {
  let best: { d: number; s: MuzzleShip } | null = null;
  for (const s of ships) {
    const d = Math.hypot(ball.dx - s.dx, ball.dy - s.dy);
    if (d < 80 + (s.length ?? 0) / 2 && (!best || d < best.d)) best = { d, s };
  }
  if (!best || best.d < 1e-6) return { dx: ball.dx, dy: ball.dy };
  const s = best.s, ex = ball.dx - s.dx, ey = ball.dy - s.dy;
  // Her outline as an ellipse along her heading, half her length by half her breadth: a ball seen ahead
  // came from her bow chasers, one seen abeam from her broadside (T17). With no heading, a circle.
  let reach = s.half;
  if (s.length !== undefined && s.heading !== undefined) {
    const h = (s.heading * Math.PI) / 180;
    const along = (ex * Math.sin(h) + ey * Math.cos(h)) / best.d, across = (ex * Math.cos(h) - ey * Math.sin(h)) / best.d;
    reach = 1 / Math.hypot(along / (s.length / 2), across / s.half);
  }
  const k = (reach * 1.1) / best.d;
  return { dx: s.dx + ex * k, dy: s.dy + ey * k };
}

/** A ship near a ball: her centre (m east, m north of ours), half her breadth, and her length and heading (deg) if known. */
export interface MuzzleShip { dx: number; dy: number; half: number; length?: number; heading?: number }

let smokeTexture: THREE.Texture | null = null;
function smoke(): THREE.Texture {
  if (smokeTexture) return smokeTexture;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  let s = 11;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  // Several soft blobs make a billow rather than a disc.
  for (let i = 0; i < 14; i++) {
    const x = 64 + (r() - 0.5) * 50, y = 64 + (r() - 0.5) * 40, rad = 22 + r() * 24;
    const grad = g.createRadialGradient(x, y, 0, x, y, rad);
    grad.addColorStop(0, "rgba(255,255,255,0.7)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
  }
  smokeTexture = new THREE.CanvasTexture(c);
  return smokeTexture;
}

/** The puffs in the scene: started where a gun fires, moved on each picture, gone when spent. */
export class Puffs {
  private readonly live: { sprite: THREE.Mesh; flash: THREE.Mesh; at: { dx: number; dy: number; z: number }; born: number; size: number }[] = [];
  private readonly plane = new THREE.PlaneGeometry(1, 1);
  /** Drawn as squares turned to face the eye (`camera`). */
  constructor(private readonly scene: THREE.Scene, private readonly camera: THREE.Camera) {}

  /** `size`: of a gun's puff, for a musket's or a pistol's, which is gone the sooner. */
  fire(at: { dx: number; dy: number; z: number }, t: number, size = 1): void {
    const sprite = new THREE.Mesh(this.plane, new THREE.MeshBasicMaterial({ map: smoke(), color: 0xd6d2ca, transparent: true, depthWrite: false, fog: false }));
    const flash = new THREE.Mesh(this.plane, new THREE.MeshBasicMaterial({ map: smoke(), color: 0xffc46b, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
    sprite.renderOrder = flash.renderOrder = 2;
    this.scene.add(sprite, flash);
    this.live.push({ sprite, flash, at, born: t, size });
    if (this.live.length > 60) this.drop(Math.max(0, this.live.findIndex((p) => p.size < 1)));
  }

  /**
   * Move them on: game time `t`, the wind (m/s and the way it blows toward, rad in the scene's x-z
   * plane), where an offset is in the scene, and the air's fade at a distance.
   */
  update(t: number, wind: number, toward: { x: number; z: number }, place: (dx: number, dy: number) => [number, number, number], fade: (d: number) => number): void {
    for (let i = this.live.length - 1; i >= 0; i--) {
      const p = this.live[i]!, age = t - p.born;
      if (age >= PUFF_LIFE || age < -1) { this.drop(i); continue; }
      const s = smaller(puffAt(p.size < 1 ? age * SMALL_QUICK : age, wind), p.size), at = place(p.at.dx, p.at.dy), air = fade(Math.hypot(p.at.dx, p.at.dy));
      p.sprite.position.set(at[0] + toward.x * s.drift, at[1] + p.at.z + s.rise + s.radius * 0.4, at[2] + toward.z * s.drift);
      p.sprite.scale.setScalar(s.radius * 2);
      p.sprite.quaternion.copy(this.camera.quaternion);
      p.flash.quaternion.copy(this.camera.quaternion);
      (p.sprite.material as THREE.MeshBasicMaterial).opacity = s.opacity * air;
      p.flash.position.set(at[0], at[1] + p.at.z, at[2]);
      p.flash.scale.setScalar(2.5 * Math.max(0.25, p.size));
      p.flash.visible = s.flash > 0;
      (p.flash.material as THREE.MeshBasicMaterial).opacity = s.flash * air;
    }
  }

  /** Each puff's place in the scene, size and opacity: for the browser test. */
  seen(): { x: number; y: number; z: number; size: number; opacity: number }[] {
    return this.live.map((p) => ({ ...p.sprite.position, size: p.sprite.scale.x, opacity: (p.sprite.material as THREE.MeshBasicMaterial).opacity }));
  }

  clear(): void { while (this.live.length) this.drop(0); }

  /** The meshes now in the scene (the graphics bench hides them to see what they cost). */
  meshes(): THREE.Object3D[] { return this.live.flatMap((p) => [p.sprite, p.flash]); }

  private drop(i: number): void {
    const p = this.live[i]!;
    this.scene.remove(p.sprite, p.flash);
    (p.sprite.material as THREE.Material).dispose();
    (p.flash.material as THREE.Material).dispose();
    this.live.splice(i, 1);
  }
}
