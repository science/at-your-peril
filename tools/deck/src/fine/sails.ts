/**
 * Sails cut and filled as sails are (docs/design/the-naval-view.md): a square sail held at its yard and its two clews, its foot arching
 * between; a fore-and-aft one with its hollow forward and its leech nearly straight. Finer than the page's own by some ten times, and it
 * breathes. Only the shape of the cloth is here; its seams, bands and creases are drawn on it in the light (light.ts).
 */
import * as THREE from "three";

import type { Ladder } from "../rigging.ts";

type P3 = readonly [number, number, number];
const N = 26;
const sub = (p: P3, q: P3): P3 => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
const len = (p: P3) => Math.hypot(p[0], p[1], p[2]);
const quadOf = (p: readonly P3[]): [P3, P3, P3, P3] => (p.length >= 4 ? [p[0]!, p[1]!, p[2]!, p[3]!] : [p[1]!, p[1]!, p[2]!, p[0]!]);

export interface SailMaker {
  geometry(kind: string, id: string, pts: readonly P3[]): THREE.BufferGeometry;
  write(g: THREE.BufferGeometry, pts: readonly P3[], windFrom: number, flogging: boolean, time: number, seed: number): void;
}

export const sailMaker: SailMaker = {
  geometry(kind, id, pts) {
    const g = new THREE.BufferGeometry(), n = (N + 1) ** 2, [a, b, c, d] = quadOf(pts), gaff = kind === "fore-aft" && pts.length >= 4;
    const width = Math.max(len(sub(a, b)), len(sub(d, c))), height = Math.max(len(sub(a, d)), len(sub(b, c)));
    const on: number[] = [], size: number[] = [], uv: number[] = [], idx: number[] = [];
    // The seams run parallel to the leech, and down the cloth of a square sail.
    const e = kind !== "fore-aft" ? sub(d, a) : gaff ? sub(d, c) : sub(c, b), el = len(e) || 1, from = kind !== "fore-aft" ? a : c;
    const what = kind === "fore-aft" ? 2 : /topsail/.test(id) ? 1 : 0;
    for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
      const u = j / N, v = i / N, p = between(a, b, c, d, u, v), q = sub(p, from), along = (q[0] * e[0] + q[1] * e[1] + q[2] * e[2]) / el;
      // How far (m) from the leech, square to it; for a square sail, across it.
      const off = kind === "fore-aft" ? Math.sqrt(Math.max(0, len(q) ** 2 - along * along)) : u * width;
      on.push(u, v, off, what); size.push(width, height); uv.push(u * width / 4.88, (1 - v) * height / 4.88);
    }
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const k = i * (N + 1) + j, m = k + N + 1; idx.push(k, m, k + 1, k + 1, m, m + 1); }
    g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute("aSail", new THREE.Float32BufferAttribute(on, 4));
    g.setAttribute("aSize", new THREE.Float32BufferAttribute(size, 2));
    g.setIndex(idx);
    g.userData = { kind, gaff };
    return g;
  },
  write(g, pts, windFrom, flogging, time, seed) {
    const [a, b, c, d] = quadOf(pts), own = g.userData as { kind: string; gaff: boolean; bears?: Ladder[]; cut?: Cut }, fore = own.kind === "fore-aft";
    let n = cross(sub(b, a), sub(d, a));
    if (len(n) < 1e-9) n = cross(sub(c, a), sub(d, a));
    const l = len(n) || 1, w = (windFrom * Math.PI) / 180, press = (-Math.cos(w) * n[0] - Math.sin(w) * n[1]) / l, side = press >= 0 ? 1 : -1;
    const width = Math.max(len(sub(a, b)), len(sub(d, c))), breath = 1 + 0.05 * Math.sin(time * 0.8 + seed) + 0.03 * Math.sin(time * 1.9 + seed * 2);
    // Edge on to the wind there is less in it.
    const full = Math.min(1, 0.45 + 1.1 * Math.abs(press)) * breath * side, nx = n[0] / l, ny = n[1] / l, nz = n[2] / l;
    const pos = g.getAttribute("position") as THREE.BufferAttribute, at = pos.array as Float32Array, { depth, rise, shake, high } = own.cut ??= cutOf(fore, own.gaff);
    // Every sail of every ship is written for every picture: no small lists are made in here, and what does not change is kept in its cut.
    for (let i = 0, m = 0; i <= N; i++) {
      const v = i / N, x0 = a[0] + (d[0] - a[0]) * v, y0 = a[1] + (d[1] - a[1]) * v, z0 = a[2] + (d[2] - a[2]) * v;
      const dx = b[0] + (c[0] - b[0]) * v - x0, dy = b[1] + (c[1] - b[1]) * v - y0, dz = b[2] + (c[2] - b[2]) * v - z0;
      for (let j = 0; j <= N; j++, m++) {
        const u = j / N, quiver = shake[m]!;
        const k = flogging ? width * (0.055 * Math.sin(time * 9 + u * 7 + v * 3 + seed) + 0.025 * Math.sin(time * 15 - v * 9 + u * 4)) * Math.min(1, 6 * u * (1 - u) + v) * (fore ? 1 : Math.min(1, 3 * v)) : width * (depth[m]! + (quiver > 1e-5 ? quiver * Math.sin(time * 9 + high[m]! * 11 + seed) : 0)) * full;
        at[m * 3] = x0 + dx * u + nx * k; at[m * 3 + 1] = z0 + dz * u + nz * k + rise[m]! * width; at[m * 3 + 2] = y0 + dy * u + ny * k;
      }
    }
    if (own.bears?.length) bear(pos, own.bears, fore);
    pos.needsUpdate = true;
    faced(g, at);
  },
};

/** What of a sail's shape is the same from picture to picture, at each point: how deep it hangs, how its foot rises, and how its edge shakes. */
interface Cut { depth: Float32Array; rise: Float32Array; shake: Float32Array; high: Float32Array }
function cutOf(fore: boolean, gaff: boolean): Cut {
  const n = (N + 1) ** 2, t: Cut = { depth: new Float32Array(n), rise: new Float32Array(n), shake: new Float32Array(n), high: new Float32Array(n) };
  for (let i = 0, m = 0; i <= N; i++) for (let j = 0; j <= N; j++, m++) {
    const u = j / N, v = i / N;
    if (!fore) {
      const across = (1 - (2 * u - 1) ** 2) ** 0.85, down = Math.sin(Math.PI * 0.86 * v);
      t.depth[m] = 0.115 * across * down + 0.018 * Math.sin(Math.PI * v);
      t.rise[m] = 0.055 * across * v ** 7;
    } else {
      const chord = gaff ? v : u, h = gaff ? u : 1 - v, long = gaff ? 1 : Math.max(0.05, v);
      t.depth[m] = 0.30 * long * chord ** 0.75 * (1 - chord) * (gaff ? 0.35 + 0.65 * Math.sin(Math.PI * h) : 0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, h * 1.15)));
      t.shake[m] = 0.006 * chord ** 5; t.high[m] = h;
    }
  }
  return t;
}

/** Which way the cloth faces at each point, and the ball it lies in: as three.js reckons them, and some ten times sooner. */
function faced(g: THREE.BufferGeometry, p: Float32Array): void {
  let normal = g.getAttribute("normal") as THREE.BufferAttribute | undefined;
  if (!normal) g.setAttribute("normal", normal = new THREE.BufferAttribute(new Float32Array(p.length), 3));
  const to = normal.array as Float32Array, idx = g.getIndex()!.array; to.fill(0);
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i]! * 3, b = idx[i + 1]! * 3, c = idx[i + 2]! * 3;
    const ux = p[c]! - p[b]!, uy = p[c + 1]! - p[b + 1]!, uz = p[c + 2]! - p[b + 2]!, vx = p[a]! - p[b]!, vy = p[a + 1]! - p[b + 1]!, vz = p[a + 2]! - p[b + 2]!;
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    to[a]! += x; to[a + 1]! += y; to[a + 2]! += z; to[b]! += x; to[b + 1]! += y; to[b + 2]! += z; to[c]! += x; to[c + 1]! += y; to[c + 2]! += z;
  }
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
  for (let i = 0; i < p.length; i += 3) {
    const x = to[i]!, y = to[i + 1]!, z = to[i + 2]!, s = 1 / (Math.sqrt(x * x + y * y + z * z) || 1); to[i] = x * s; to[i + 1] = y * s; to[i + 2] = z * s;
    const X = p[i]!, Y = p[i + 1]!, Z = p[i + 2]!;
    if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; if (Z < z0) z0 = Z; if (Z > z1) z1 = Z;
  }
  normal.needsUpdate = true;
  const ball = g.boundingSphere ??= new THREE.Sphere(); ball.center.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); ball.radius = Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2;
}

/**
 * Canvas that would lie through the shrouds bears against them instead, and is dented by them: a square sail lies before the foremost, a
 * fore-and-aft one abaft the aftmost, and either comes back to its own line within a fathom or so. Positions are x forward, y up, z to starboard.
 */
export function bear(pos: THREE.BufferAttribute, by: readonly Ladder[], abaft: boolean): void {
  const p = pos.array as Float32Array;
  for (const l of by) for (let i = 0; i < p.length; i += 3) {
    const t = (p[i + 1]! - l.z0) / (l.z1 - l.z0);
    if (t < -0.15 || t > 1) continue;
    const off = Math.abs(p[i + 2]!) - (l.y0 + (l.y1 - l.y0) * t);
    if (off > 6 || off < -5) continue; // nothing is left of the dent so far away
    const x = p[i]!, edge = abaft ? l.aft0 + (l.aft1 - l.aft0) * t - 0.15 : l.fore0 + (l.fore1 - l.fore0) * t + 0.15;
    if (abaft ? x <= edge || x >= edge + 6 : x >= edge || x <= edge - 6) continue;
    const r = Math.max(0, Math.abs(off) - 0.3) / (off > 0 ? 1.7 : 1.3);
    p[i] = x + (edge - x) * Math.exp(-r * r) * Math.min(1, (t + 0.15) / 0.15) * Math.min(1, (1 - t) * 8);
  }
}

function between(a: P3, b: P3, c: P3, d: P3, u: number, v: number): P3 {
  const f = (i: 0 | 1 | 2) => (1 - v) * ((1 - u) * a[i] + u * b[i]) + v * ((1 - u) * d[i] + u * c[i]);
  return [f(0), f(1), f(2)];
}
function cross(p: P3, q: P3): P3 { return [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]; }
