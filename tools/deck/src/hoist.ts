/**
 * A signal flying in any vessel (docs/design/level-3-the-fight.md): a string of flags on a halyard from the end of her topgallant yard, on the side nearer
 * the eye and clear of her sails, one under another. It is run up when it is first told of, flies with the wind over her deck, and comes down when it is told
 * of no more. In a boat, or where there is no such yard, it is at the masthead. What it means is nobody's to read off the picture.
 */
import * as THREE from "three";
import type { ShipShape } from "../../../src/ship/shape.ts";
import type { HoistSeen } from "../../../src/present/captain-frame.ts";
import { flagParts } from "../../../src/core/flag-parts.ts";
import { droopOf, flagMesh, flagPoint } from "./flags.ts";
import { swingSquare, type P3 } from "./geometry.ts";

/** Run up in so long, and down (s). ESTIMATES: smartly done, and let go by the run. */
const UP_S = 9, DOWN_S = 4;
/** A flag's height in a ship and in a boat (m), and the gap under it, as a share of it. */
const TALL = 1.9, BOAT_TALL = 0.6, GAP = 0.12;

/** Where a hoist's halyard runs (body axes): from its block to the rail. `near`: the side it is on, +1 starboard. */
export function halyardOf(shape: ShipShape, place: string, braces: Partial<Record<string, number>>, near: 1 | -1): { top: P3; foot: P3 } {
  const main = shape.masts.find((m) => m.id === "main") ?? shape.masts[0]!, h = shape.hull, rail = h.raised?.rail ?? h.rail;
  // A brig has no mizzen: what would go there goes to her fore yard.
  const mast = place.startsWith("mizzen") ? (shape.masts.some((m) => m.id === "mizzen") ? "mizzen" : "fore") : "main";
  const yards = place === "masthead" || h.open ? [] : shape.sails.filter((s) => s.kind === "square" && s.mast === mast && s.yard);
  const s = yards.sort((a, b) => b.yard!.z - a.yard!.z).find((x) => /topgallant/.test(x.id)) ?? yards[0];
  if (!s) { const truck = main.tops.at(-1)!; return { top: [main.x, 0.35 * near, truck - 0.1], foot: [main.x - 0.5, (near * h.beam) / 2.4, rail] }; }
  const pivot = s.pivot ?? s.points[0]![0], top = swingSquare([[pivot, near * s.yard!.length * 0.49, s.yard!.z - 0.15]], pivot, braces[s.group] ?? 90)[0]!;
  return { top, foot: [pivot - 1.5, (near * h.beam) / 2.1, rail] };
}

/** The head of each flag along the halyard (body axes), `up` of the way up (0 at the rail, 1 close up). */
export function headsOf(line: { top: P3; foot: P3 }, flags: number, tall: number, up: number): P3[] {
  const { top, foot } = line, long = Math.hypot(top[0] - foot[0], top[1] - foot[1], top[2] - foot[2]) || 1, step = tall * (1 + GAP), down = (1 - up) * Math.max(0, long - flags * step);
  return Array.from({ length: flags }, (_, i) => { const k = Math.min(1, (down + i * step) / long); return [0, 1, 2].map((a) => top[a]! + (foot[a]! - top[a]!) * k) as P3; });
}

const INK: Record<string, string> = { red: "#c1182c", white: "#f2efe6", blue: "#1f3a8a", yellow: "#e8b923", black: "#1a1a1a" };
function picture(look: HoistSeen["looks"][number]): HTMLCanvasElement {
  const c = document.createElement("canvas"), w = look.pendant ? 128 : 64, g = (c.width = w, c.height = 64, c.getContext("2d")!);
  for (const part of flagParts(look, 64, 64)) {
    g.fillStyle = INK[part.color] ?? part.color; g.beginPath();
    for (let i = 0; i < part.poly.length; i += 2) g.lineTo(part.poly[i]!, part.poly[i + 1]!);
    g.fill();
  }
  return c;
}

const COLS = 8, ROWS = 3;
interface Up { key: string; place: string; near: 1 | -1; meshes: THREE.Mesh[]; longs: number[]; line: THREE.Line; up: number; going: boolean }
export interface Hoists { root: THREE.Group; /** How many flags are drawn. */ drawn(): number; update(now: readonly HoistSeen[], braces: Partial<Record<string, number>>, near: 1 | -1, windFrom: number, windSpeed: number, t: number): void }

export function buildHoists(shape: ShipShape, keep: <M extends THREE.Material & { color: THREE.Color }>(m: M) => M): Hoists {
  const root = new THREE.Group(), tall = shape.hull.open ? BOAT_TALL : TALL;
  let list: Up[] = [], last: number | null = null;
  const bend = (h: HoistSeen, key: string, near: 1 | -1): Up => {
    const meshes = h.looks.map((l) => { const m = flagMesh(picture(l), keep, COLS, ROWS); (m.material as THREE.MeshLambertMaterial).alphaTest = 0.5; root.add(m); return m; });
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(6), 3));
    const line = new THREE.Line(g, keep(new THREE.LineBasicMaterial({ color: 0x4a4034, fog: false }))); line.frustumCulled = false; root.add(line);
    return { key, place: h.place, near, meshes, longs: h.looks.map((l) => tall * (l.pendant ? 2 : 1.08)), line, up: 0, going: false };
  };
  const strike = (u: Up) => { for (const m of [...u.meshes, u.line]) { root.remove(m); m.geometry.dispose(); const x = m.material as THREE.MeshLambertMaterial; x.map?.dispose(); x.dispose(); } };
  return {
    root,
    drawn: () => list.reduce((n, u) => n + u.meshes.length, 0),
    update(now, braces, near, windFrom, windSpeed, t) {
      const dt = last === null ? 0 : Math.max(0, Math.min(1, t - last)), keys = now.map((h) => `${h.place}:${h.flags.join(",")}`); last = t;
      for (const u of list) u.going = !keys.includes(u.key);
      now.forEach((h, i) => { if (!list.some((u) => u.key === keys[i])) list.push(bend(h, keys[i]!, near)); });
      for (const u of list) u.up = Math.max(0, Math.min(1, u.up + (u.going ? -dt / DOWN_S : dt / UP_S)));
      list = list.filter((u) => { if (!u.going || u.up > 0) return true; strike(u); return false; });
      const droop = droopOf(windSpeed);
      for (const u of list) {
        const line = halyardOf(shape, u.place, braces, u.near), heads = headsOf(line, u.meshes.length, tall, u.up);
        const l = u.line.geometry.getAttribute("position") as THREE.BufferAttribute;
        l.setXYZ(0, line.top[0], line.top[2], line.top[1]); l.setXYZ(1, line.foot[0], line.foot[2], line.foot[1]); l.needsUpdate = true;
        u.meshes.forEach((m, n) => {
          const pos = m.geometry.getAttribute("position") as THREE.BufferAttribute, at = heads[n]!;
          for (let i = 0; i <= ROWS; i++) for (let j = 0; j <= COLS; j++) { const [x, y, z] = flagPoint(j / COLS, i / ROWS, u.longs[n]!, tall, windFrom, droop, 1, t * 1.4 + n * 1.7); pos.setXYZ(i * (COLS + 1) + j, at[0] + x, at[2] + z, at[1] + y); }
          pos.needsUpdate = true; m.geometry.computeVertexNormals();
        });
      }
    },
  };
}
