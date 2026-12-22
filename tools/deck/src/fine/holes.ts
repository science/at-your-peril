/**
 * A shot hole in her planks (docs/design/the-naval-view.md). Oak closes on a ball: going in it leaves a hole little wider than itself, and coming out
 * it bursts the plank along the grain. `fit` gives each hole its own size and turn, always the same for the same place; `holeCloth` is the picture of it.
 */
import * as THREE from "three";

// The sine hash: its author is not known (smoke.ts).
const at = (n: number) => { const s = Math.sin(n) * 43758.5453; return s - Math.floor(s); };
/** How large to draw the hole at a place on her side, for its outer (1) or inner (-1) face, against a square of 0.42 m; and whether to turn it end for end. */
export function fit(h: { x: number; z: number }, face: 1 | -1): { wide: number; high: number; turn: 0 | 1; tilt: number } {
  const k = h.x * 12.9898 + h.z * 78.233 + (face > 0 ? 0 : 4.1), size = at(k), long = at(k + 1.7);
  return face > 0 ? { wide: 0.75 + 0.35 * size, high: 0.72 + 0.22 * size, turn: at(k + 3.1) > 0.5 ? 1 : 0, tilt: 0.16 * (at(k + 5.3) - 0.5) }
    : { wide: 1.25 + 0.55 * size + 0.65 * long, high: 0.95 + 0.45 * size, turn: at(k + 3.1) > 0.5 ? 1 : 0, tilt: 0.10 * (at(k + 5.3) - 0.5) };
}

/** Raw wood ripped along the grain about a dark hole. */
export function holeCloth(): THREE.CanvasTexture {
  const c = document.createElement("canvas"), n = 256; c.width = c.height = n; const g = c.getContext("2d")!; let s = 11;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 150; i++) {
    const y = (r() + r() + r()) / 1.5 - 1, reach = Math.sqrt(Math.max(0, 1 - y * y)) * (0.35 + 0.65 * r() ** 1.6), l = 0.47 * n * reach, side = r() > 0.5 ? 1 : -1, w = 1.5 + 5 * r(), k = 0.30 + 0.62 * r();
    g.fillStyle = `rgb(${Math.round(214 * k)},${Math.round(172 * k)},${Math.round(122 * k)})`; const y0 = n / 2 + y * 0.30 * n;
    g.beginPath(); g.moveTo(n / 2 - side * 12, y0 - w); g.lineTo(n / 2 + side * l, y0 + (r() - 0.5) * 5); g.lineTo(n / 2 - side * 12, y0 + w); g.fill();
  }
  g.beginPath(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2, q = n * (0.155 + 0.05 * r()); g.lineTo(n / 2 + 1.15 * q * Math.cos(a), n / 2 + q * Math.sin(a)); } g.fillStyle = "rgb(9,7,5)"; g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
