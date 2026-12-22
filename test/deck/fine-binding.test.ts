/** His clothes keep to his body, and do not fly off after his arms (tools/deck/src/fine/binding.ts), measured on the clothes as they were cut. */
import { readFileSync } from "node:fs";
import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { rebound } from "../../tools/deck/src/fine/binding.ts";
import { BONES, Bones, pose, type Stance } from "../../tools/deck/src/fine/pose.ts";

const from = (n: string) => new URL(`../../tools/deck/public/people/${n}`, import.meta.url);
const made = JSON.parse(readFileSync(from("people.json"), "utf8")) as { stride: number; bones: { name: string; parent: number; at: [number, number, number] }[]; pieces: Record<string, [number, number, number, number][]> };
const raw = readFileSync(from("people.bin")), bytes = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer, bones = new Bones(made.bones);
const easy: Stance = { kind: "gun", t: 3, seed: 0.4, up: new Vector3(0, 1, 0), stride: 0, phase: 0, low: 0, work: 0, look: 0, hands: null, curl: 0.4 };

/** How many corners of a piece's triangles are drawn out more than `by` metres beyond their length as cut, and the most. */
function drawnOut(piece: string, far: 0 | 1 | 2, s: Partial<Stance>, bind: boolean): { n: number; most: number } {
  const [o, n, io, ni] = made.pieces[piece]![far]!, d = new DataView(bytes), ix = new Uint16Array(bytes, io, ni), at = new Float32Array(n * 3), bone = new Uint8Array(n * 4), hold = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { const q = o + i * made.stride; for (let c = 0; c < 3; c++) at[i * 3 + c] = d.getInt16(q + c * 2, true) / 16000; for (let c = 0; c < 4; c++) { bone[i * 4 + c] = d.getUint8(q + 10 + c); hold[i * 4 + c] = d.getUint8(q + 14 + c); } }
  if (bind) rebound(piece, at, bone, hold, ix, made.bones);
  const m = new Float32Array(BONES * 12); pose(bones, { ...easy, ...s }, m, 0); const to = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const h = hold[i * 4 + k]! / 255, b = bone[i * 4 + k]! * 12; if (h) for (let r = 0; r < 3; r++) to[i * 3 + r]! += h * (m[b + r * 4]! * at[i * 3]! + m[b + r * 4 + 1]! * at[i * 3 + 1]! + m[b + r * 4 + 2]! * at[i * 3 + 2]! + m[b + r * 4 + 3]!); }
  const long = (p: Float32Array, a: number, b: number) => Math.hypot(p[a * 3]! - p[b * 3]!, p[a * 3 + 1]! - p[b * 3 + 1]!, p[a * 3 + 2]! - p[b * 3 + 2]!);
  let bad = 0, most = 0; for (let t = 0; t < ni; t += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]] as const) { const e = long(to, ix[t + a]!, ix[t + b]!) - long(at, ix[t + a]!, ix[t + b]!); most = Math.max(most, e); if (e > 0.06) bad++; }
  return { n: bad, most };
}
const clothes = ["shirt", "rolled", "trousers", "petticoat", "breeches", "waistcoat", "vest", "jacket", "coat", "redcoat"].filter((p) => made.pieces[p]);

describe("the people's clothes", () => {
  // Before this they were drawn out by up to 0.6 m. A knee or a hip bent double still draws the cloth, and the coarse making, seen from 17 m and more, the furthest.
  it("keep to him whatever his arms do", () => {
    const out: Record<string, string> = {};
    for (const p of clothes) for (const far of [0, 1, 2] as const) for (const [name, s] of Object.entries({ hauling: { work: 1, t: 0.75 }, ready: { ready: 1 }, folded: { kind: "folded" as const }, crouched: { low: 1 } })) {
      const was = drawnOut(p, far, s, false), now = drawnOut(p, far, s, true); if (now.most > (name === "crouched" ? (far === 2 ? 0.27 : 0.15) : 0.10)) out[`${p} ${far} ${name}`] = `${was.n} ${was.most.toFixed(2)} -> ${now.n} ${now.most.toFixed(2)}`;
    }
    expect(out).toEqual({});
  });
});
