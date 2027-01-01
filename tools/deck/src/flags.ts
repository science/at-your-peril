/**
 * A ship's flags in the deck view (docs/design/the-deck-drawn.md, model 7): her ensign on its staff
 * at the stern and her masthead pennant at the main truck, streaming to leeward with the wind over
 * her deck, rippling, and drooping in a light air. The pennant is the period's own wind instrument:
 * the captain reads the wind over the deck by looking up at it.
 *
 * Their cloth was blown beforehand in five winds, and is played here (bunting.ts). Until that has come from the server, and if it never does,
 * the flag's shape is a plain wave (`flagPoint`, pure, tested); the meshes are made in `buildFlags`.
 */
import * as THREE from "three";
import type { ShipShape } from "../../../src/ship/shape.ts";
import { bunting, Flying, swing, type Bunting, type Listed } from "./bunting.ts";

/** The blown cloth, fetched once for the page and shared by every ship's flags; null if there is none to be had. */
let blown: Promise<Bunting | null> | null = null;
const cloth = (from = "bunting/"): Promise<Bunting | null> => blown ??= Promise.all([fetch(`${from}bunting.json`).then((r) => r.json() as Promise<Listed>), fetch(`${from}bunting.bin`).then((r) => r.arrayBuffer())])
  .then(([list, bytes]) => bunting(list, bytes)).catch((e: unknown) => { console.warn(`no blown flags: ${String(e)}`); return null; });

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
  /** `peak` is the outer end of her gaff (body axes), if one stands: at sea her ensign is hoisted there, clear of the boom, and its staff is unshipped. */
  update(colours: string | null, pennantOf: string | null, windFrom: number, windSpeed: number, t: number, peak?: readonly [number, number, number] | null): void;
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
  if (fine > 1) sewn(g, 96, 48, 6);
  return c;
}

/** A flag is sewn of breadths of bunting: a seam along each, darker where the cloth is doubled; a canvas heading at the hoist and a hem at the fly; and it is weathered. */
function sewn(g: CanvasRenderingContext2D, w: number, h: number, breadth: number): void {
  g.lineWidth = 0.35;
  for (let y = breadth; y < h - 1; y += breadth) { g.strokeStyle = "rgba(20,10,10,0.30)"; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); g.strokeStyle = "rgba(255,240,225,0.10)"; g.beginPath(); g.moveTo(0, y + 0.45); g.lineTo(w, y + 0.45); g.stroke(); }
  g.fillStyle = "rgba(30,15,10,0.22)"; g.fillRect(w - 1.1, 0, 1.1, h); g.fillRect(0, 0, w, 0.6); g.fillRect(0, h - 0.6, w, 0.6);
  g.fillStyle = "#cfc6b0"; g.fillRect(0, 0, 1.3, h);
  // Sun and soot: paler toward the fly, and faintly uneven. The same for every flag, by a small fixed run of numbers.
  const fade = g.createLinearGradient(0, 0, w, 0); fade.addColorStop(0.4, "rgba(255,235,215,0)"); fade.addColorStop(1, "rgba(255,235,215,0.10)"); g.fillStyle = fade; g.fillRect(0, 0, w, h);
  let n = 1801; const next = () => (n = (n * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < 70; i++) { const x = next() * w, y = next() * h, r = 3 + next() * 12, a = 0.02 + 0.03 * next(), s = g.createRadialGradient(x, y, 0, x, y, r), c = next() < 0.6 ? "30,20,15" : "255,240,225"; s.addColorStop(0, `rgba(${c},${a})`); s.addColorStop(1, `rgba(${c},0)`); g.fillStyle = s; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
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

interface Flag { cols: number; rows: number; flying: Flying | null; shape: Float32Array | null; way: number; mesh: THREE.Mesh; len: number; hoist: number; taper: number; nation: string; at: [number, number, number] }

/** A flag's cloth, flat till it is flown: its picture on a net of so many columns and rows. */
export function flagMesh(canvas: HTMLCanvasElement, keep: <M extends THREE.Material & { color: THREE.Color }>(m: M) => M, COLS: number, ROWS: number): THREE.Mesh {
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
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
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
  let staff: THREE.Mesh | null = null;
  if (!h.open) {
    staff = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.07, staffTop[2] - top + 0.3, 6), keep(new THREE.MeshLambertMaterial({ color: 0x3b2a1b, fog: false })));
    staff.position.set(staffTop[0], (staffTop[2] + top - 0.3) / 2, 0);
    root.add(staff);
  }
  const main = shape.masts.find((m) => m.id === "main") ?? shape.masts[0];
  const pennantAt: [number, number, number] = main ? [main.x - (main.tops.at(-1)! - h.deck) * Math.tan((main.rake * Math.PI) / 180), 0, main.tops.at(-1)! + 0.1] : [0, 0, truck];
  let ensign: Flag | null = null, pennant: Flag | null = null, cut: Bunting | null = null, last = 0;
  // When the blown cloth has come, the flags already up are struck, and hoisted again in it.
  void cloth().then((b) => { cut = b; if (b) { ensign = drop(ensign); pennant = drop(pennant); } });
  const seed = (h.lwl * 1.37 + h.beam * 5.11 + truck) % 9;
  const hoisted = (canvas: HTMLCanvasElement, kind: "ensign" | "pennant", f: Pick<Flag, "len" | "hoist" | "taper" | "nation" | "at">, way: number): Flag => {
    const clips = cut?.[kind], one = clips?.[0], cols = one ? one.cols - 1 : COLS_ * fine, rows = one ? one.rows - 1 : ROWS_ * fine;
    const flying = clips?.length ? new Flying(clips, seed + (kind === "pennant" ? 3.1 : 0)) : null;
    const made: Flag = { ...f, cols, rows, flying, shape: flying && new Float32Array(flying.size), way, mesh: flagMesh(canvas, keep, cols, rows) };
    root.add(made.mesh);
    return made;
  };
  const drop = (f: Flag | null) => { if (f) { root.remove(f.mesh); f.mesh.geometry.dispose(); } return null; };
  const write = (f: Flag, windFrom: number, droop: number, t: number, ripple: number) => {
    const pos = f.mesh.geometry.getAttribute("position") as THREE.BufferAttribute, COLS = f.cols, ROWS = f.rows;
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
  /** The blown cloth at its own size, turned to the wind. A small flag moves quicker than the one that was blown, as small things do. */
  const fly = (f: Flag, clips: number, windFrom: number, speed: number, t: number, dt: number) => {
    const pos = f.mesh.geometry.getAttribute("position") as THREE.BufferAttribute, to = pos.array as Float32Array, s = f.len / clips, a = f.shape!;
    f.way = swing(f.way, windFrom, dt, speed);
    f.flying!.fly(t * Math.min(1.5, 1 / Math.sqrt(s)), speed, a);
    const flow = ((f.way + 180) * Math.PI) / 180, fx = Math.cos(flow) * s, fy = Math.sin(flow) * s;
    for (let i = 0; i < a.length; i += 3) { to[i] = f.at[0] + fx * a[i]! - fy * a[i + 1]!; to[i + 1] = f.at[2] + s * a[i + 2]!; to[i + 2] = f.at[1] + fy * a[i]! + fx * a[i + 1]!; }
    pos.needsUpdate = true;
    f.mesh.geometry.computeVertexNormals();
  };
  return {
    root,
    update(colours, pennantOf, windFrom, windSpeed, t, peak) {
      if (ensign && ensign.nation !== colours) ensign = drop(ensign);
      if (pennant && pennant.nation !== pennantOf) pennant = drop(pennant);
      if (h.open) return;
      if (!ensign && colours) ensign = hoisted(ensignCanvas(colours, cut ? Math.max(fine, 6) : fine), "ensign", { len: 2 * hoist, hoist, taper: 0, nation: colours, at: staffTop }, windFrom);
      if (!pennant && pennantOf && main) pennant = hoisted(pennantCanvas(pennantOf), "pennant", { len: Math.max(4, 0.3 * h.lwl), hoist: 0.08 * hoist + 0.25, taper: 0.85, nation: pennantOf, at: pennantAt }, windFrom);
      const droop = droopOf(windSpeed), dt = Math.max(0, Math.min(0.25, t - last));
      last = t;
      if (staff) staff.visible = !peak;
      // On the halyard a little to leeward of the peak, so that in a calm it hangs beside the sail and not through it.
      if (ensign) { const lee = peak ? 0.45 * -Math.sin((windFrom * Math.PI) / 180) : 0; ensign.at = peak ? [peak[0] - 0.15, peak[1] + lee, peak[2] - 0.35] : staffTop; }
      if (ensign) { if (ensign.flying) fly(ensign, cut!.ensign[0]!.length, windFrom, windSpeed, t, dt); else write(ensign, windFrom, droop, t, 1); }
      if (pennant) { if (pennant.flying) fly(pennant, cut!.pennant[0]!.length, windFrom, windSpeed, t, dt); else write(pennant, windFrom, droop * 0.8, t * 1.3, 1.6); }
    },
  };
}
