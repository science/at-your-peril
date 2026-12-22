/**
 * A ship's flags in the deck view (docs/design/the-deck-drawn.md, model 7): her ensign on its staff
 * at the stern and her masthead pennant at the main truck, streaming to leeward with the wind over
 * her deck, rippling, and drooping in a light air. The pennant is the period's own wind instrument:
 * the captain reads the wind over the deck by looking up at it.
 *
 * The flag's shape is worked out here (`flagPoint`, pure, tested); the meshes are made in `buildFlags`.
 */
import * as THREE from "three";
import type { ShipShape } from "../../../src/ship/shape.ts";

/**
 * A point of a flag at (u along the fly from the hoist, v down the hoist; both 0 to 1), in body axes
 * from the head of its staff: streaming along the air's flow over the deck (`windFrom`, deg off the
 * bow, + starboard), drooping by `droop` (rad below level), rippling with time.
 */
export function flagPoint(u: number, v: number, len: number, hoist: number, windFrom: number, droop: number, ripple: number, t: number): [number, number, number] {
  const flow = ((windFrom + 180) * Math.PI) / 180; // the way the air goes, off the bow
  const fx = Math.cos(flow), fy = Math.sin(flow);
  const along = u * len;
  // The ripple runs from the hoist to the fly, growing toward the fly.
  const wave = ripple * u * Math.sin(8 * u - 7 * t) * len * 0.06;
  const x = fx * along * Math.cos(droop) - fy * wave;
  const y = fy * along * Math.cos(droop) + fx * wave;
  const z = -v * hoist - along * Math.sin(droop);
  return [x, y, z];
}

/** How far the flags droop (rad) in a wind of `speed` m/s over the deck: streaming above six metres a second, hanging in a calm. */
export function droopOf(speed: number): number {
  return (Math.PI / 2) * 0.92 * Math.max(0, Math.min(1, 1 - speed / 6)) ** 1.5;
}

export interface Flags {
  root: THREE.Group;
  /** The ensign she shows and the nation of the pennant she wears (none for either). */
  update(colours: string | null, pennantOf: string | null, windFrom: number, windSpeed: number, t: number): void;
}

/** The ensign of a nation, drawn: the British red ensign with the union in the canton, or the tricolour. */
export function ensignCanvas(nation: string, fine = 1): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 96 * fine; c.height = 48 * fine;
  const g = c.getContext("2d")!;
  g.scale(fine, fine);
  if (nation === "french") {
    ["#1d2f7a", "#f4f1ea", "#c8102e"].forEach((col, i) => { g.fillStyle = col; g.fillRect(i * 32, 0, 32, 48); });
  } else {
    g.fillStyle = "#c8102e"; g.fillRect(0, 0, 96, 48);
    g.fillStyle = "#1d2f7a"; g.fillRect(0, 0, 44, 24);
    g.strokeStyle = "#f4f1ea"; g.lineWidth = 6;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(44, 24); g.moveTo(44, 0); g.lineTo(0, 24); g.moveTo(22, 0); g.lineTo(22, 24); g.moveTo(0, 12); g.lineTo(44, 12); g.stroke();
    g.strokeStyle = "#c8102e"; g.lineWidth = 3;
    g.beginPath(); g.moveTo(22, 0); g.lineTo(22, 24); g.moveTo(0, 12); g.lineTo(44, 12); g.stroke();
  }
  return c;
}

/** A pennant: the British with St George's cross at the hoist and a red fly; the French a tricolour flame. */
function pennantCanvas(nation: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 16;
  const g = c.getContext("2d")!;
  if (nation === "french") {
    ["#1d2f7a", "#f4f1ea", "#c8102e"].forEach((col, i) => { g.fillStyle = col; g.fillRect(0, (i * 16) / 3, 256, 16 / 3 + 1); });
  } else {
    g.fillStyle = "#c8102e"; g.fillRect(0, 0, 256, 16);
    g.fillStyle = "#f4f1ea"; g.fillRect(0, 0, 24, 16);
    g.fillStyle = "#c8102e"; g.fillRect(9, 0, 6, 16); g.fillRect(0, 5, 24, 6);
  }
  return c;
}

const COLS_ = 14, ROWS_ = 3;

interface Flag { fine: number; mesh: THREE.Mesh; len: number; hoist: number; taper: number; nation: string; at: [number, number, number] }

function flagMesh(canvas: HTMLCanvasElement, keep: <M extends THREE.Material & { color: THREE.Color }>(m: M) => M, fine: number): THREE.Mesh {
  const COLS = COLS_ * fine, ROWS = ROWS_ * fine;
  const g = new THREE.BufferGeometry();
  const n = (COLS + 1) * (ROWS + 1);
  g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
  const uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= ROWS; i++) for (let j = 0; j <= COLS; j++) uv.push(j / COLS, 1 - i / ROWS);
  for (let i = 0; i < ROWS; i++) for (let j = 0; j < COLS; j++) {
    const a = i * (COLS + 1) + j, b = a + 1, c = a + COLS + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = keep(new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide, fog: false, color: 0xffffff, emissive: 0x222222 }));
  const mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false;
  return mesh;
}

export function buildFlags(shape: ShipShape, keep: <M extends THREE.Material & { color: THREE.Color }>(m: M) => M, fine = 1): Flags {
  const root = new THREE.Group();
  const h = shape.hull, top = h.raised?.rail ?? h.rail;
  const truck = Math.max(...shape.masts.map((m) => m.tops.at(-1)!));
  const hoist = truck >= 40 ? 2.9 : truck >= 30 ? 2 : truck >= 15 ? 1.4 : 0.7;
  // The ensign staff at the taffrail, a little more than the ensign's hoist above it.
  const staffTop: [number, number, number] = [-h.lwl / 2 - 0.3, 0, top + 0.6 + 1.25 * hoist];
  if (!h.open) {
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.07, staffTop[2] - top + 0.3, 6), keep(new THREE.MeshLambertMaterial({ color: 0x3b2a1b, fog: false })));
    staff.position.set(staffTop[0], (staffTop[2] + top - 0.3) / 2, 0);
    root.add(staff);
  }
  const main = shape.masts.find((m) => m.id === "main") ?? shape.masts[0];
  const pennantAt: [number, number, number] = main ? [main.x - (main.tops.at(-1)! - h.deck) * Math.tan((main.rake * Math.PI) / 180), 0, main.tops.at(-1)! + 0.1] : [0, 0, truck];
  let ensign: Flag | null = null, pennant: Flag | null = null;
  const drop = (f: Flag | null) => { if (f) { root.remove(f.mesh); f.mesh.geometry.dispose(); } return null; };
  const write = (f: Flag, windFrom: number, droop: number, t: number, ripple: number) => {
    const pos = f.mesh.geometry.getAttribute("position") as THREE.BufferAttribute, COLS = COLS_ * f.fine, ROWS = ROWS_ * f.fine;
    for (let i = 0; i <= ROWS; i++) for (let j = 0; j <= COLS; j++) {
      const u = j / COLS, v = i / ROWS;
      // A pennant narrows to its fly.
      const vv = f.taper ? 0.5 + (v - 0.5) * (1 - f.taper * u) : v;
      const [x, y, z] = flagPoint(u, vv, f.len, f.hoist, windFrom, droop, ripple, t);
      pos.setXYZ(i * (COLS + 1) + j, f.at[0] + x, f.at[2] + z, f.at[1] + y);
    }
    pos.needsUpdate = true;
    f.mesh.geometry.computeVertexNormals();
  };
  return {
    root,
    update(colours, pennantOf, windFrom, windSpeed, t) {
      if (ensign && ensign.nation !== colours) ensign = drop(ensign);
      if (pennant && pennant.nation !== pennantOf) pennant = drop(pennant);
      if (h.open) return;
      if (!ensign && colours) {
        ensign = { fine, mesh: flagMesh(ensignCanvas(colours, fine), keep, fine), len: 2 * hoist, hoist, taper: 0, nation: colours, at: staffTop };
        root.add(ensign.mesh);
      }
      if (!pennant && pennantOf && main) {
        pennant = { fine, mesh: flagMesh(pennantCanvas(pennantOf), keep, fine), len: Math.max(4, 0.3 * h.lwl), hoist: 0.08 * hoist + 0.25, taper: 0.85, nation: pennantOf, at: pennantAt };
        root.add(pennant.mesh);
      }
      const droop = droopOf(windSpeed);
      if (ensign) write(ensign, windFrom, droop, t, 1);
      if (pennant) write(pennant, windFrom, droop * 0.8, t * 1.3, 1.6);
    },
  };
}
