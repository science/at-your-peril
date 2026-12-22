/**
 * Which bones a man's clothes go by (docs/design/the-naval-view.md). The tailor (tools/deck/fine/people) gave each point of the cloth the bones of the nearest
 * skin; but his arms hang by his sides as he was cut, so the hip of his trousers and the side of his shirt were nearest to his hand and his elbow, and flew off
 * after them when he reached out. Here cloth that is not a sleeve is given back to his trunk and legs, and the change from one bone to the next is spread, so
 * that nothing is drawn out. It changes the arrays it is given, and gives back which points are of a sleeve.
 */
interface Bone { name: string; at: readonly [number, number, number] }
/** Below this height as he was cut (m), a sleeve hangs clear of the body of the garment: the hollow of his arm. */
const ARMPIT = 1.24;
const SLEEVED = new Set(["shirt", "rolled", "jacket", "coat", "redcoat"]), BODY = new Set(["trousers", "petticoat", "breeches", "gaiters", "waistcoat", "vest", "linen", "front"]), LOWER = new Set(["trousers", "petticoat", "breeches", "gaiters"]);

export function rebound(piece: string, at: Float32Array, bone: Uint8Array, hold: Uint8Array, idx: ArrayLike<number>, bones: readonly Bone[]): Uint8Array {
  const isSleeve = new Uint8Array(at.length / 3), sleeved = SLEEVED.has(piece); if (!sleeved && !BODY.has(piece)) return isSleeve;
  const of = (n: string) => bones.findIndex((b) => b.name === n), B = bones.length, n = at.length / 3, arm = [["uarmL", "farmL", "handL", "fingL", "tipsL", "thumL"], ["uarmR", "farmR", "handR", "fingR", "tipsR", "thumR"]].map((a) => a.map(of));
  const armed = new Uint8Array(B); for (const a of arm) for (const b of a) armed[b] = 1;
  // Points that lie together are one point of the cloth, however many triangles' corners meet there.
  const first = new Map<string, number>(), who = new Int32Array(n); let m = 0; const px: number[] = [], py: number[] = [], pz: number[] = [];
  for (let i = 0; i < n; i++) { const x = at[i * 3]!, y = at[i * 3 + 1]!, z = at[i * 3 + 2]!, k = `${Math.round(x * 1250)},${Math.round(y * 1250)},${Math.round(z * 1250)}`; let g = first.get(k); if (g === undefined) { first.set(k, g = m++); px.push(x); py.push(y); pz.push(z); } who[i] = g; }
  const near: Set<number>[] = Array.from({ length: m }, () => new Set<number>());
  for (let t = 0; t + 2 < idx.length; t += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]] as const) { const p = who[idx[t + a]!]!, q = who[idx[t + b]!]!; if (p !== q) { near[p]!.add(q); near[q]!.add(p); } }
  let w = new Float32Array(m * B); const seen = new Uint8Array(m);
  for (let i = 0; i < n; i++) { const g = who[i]!; if (seen[g]) continue; seen[g] = 1; for (let k = 0; k < 4; k++) w[g * B + bone[i * 4 + k]!]! += hold[i * 4 + k]! / 255; }

  // The sleeves: below the hollow of his arm, those pieces of the cloth that go round the arm's bones.
  const sleeve = new Int8Array(m).fill(-1);
  if (sleeved) {
    const joints = arm.map((a) => a.slice(0, 3).map((b) => bones[b]!.at)), off = (g: number, s: number) => { // how far from the arm's line, and to which side of it
      const j = joints[s]!, y = py[g]!, k = y > j[1]![1] ? 0 : 1, a = j[k]!, b = j[k + 1]!, t = Math.max(0, Math.min(1.15, (a[1] - y) / (a[1] - b[1]))); return { d: Math.hypot(px[g]! - a[0] - t * (b[0] - a[0]), pz[g]! - a[2] - t * (b[2] - a[2])), z: pz[g]! - a[2] - t * (b[2] - a[2]) }; };
    const done = new Uint8Array(m);
    for (let g0 = 0; g0 < m; g0++) {
      if (done[g0] || py[g0]! >= ARMPIT) continue;
      const part = [g0]; done[g0] = 1; for (let k = 0; k < part.length; k++) for (const q of near[part[k]!]!) if (!done[q] && py[q]! < ARMPIT) { done[q] = 1; part.push(q); }
      for (const s of [0, 1]) {
        const o = part.map((g) => off(g, s)), far = o.reduce((v, x) => Math.max(v, x.d), 0), lo = o.reduce((v, x) => Math.min(v, x.z), 9), hi = o.reduce((v, x) => Math.max(v, x.z), -9), held = part.reduce((v, g) => v + arm[s]!.reduce((u, b) => u + w[g * B + b]!, 0), 0) / part.length;
        if ((far < 0.16 && lo < -0.02 && hi > 0.02) || (part.length < 60 && far < 0.10 && held > 0.6)) for (const g of part) sleeve[g] = s;
      }
    }
  }
  const root = of("root"), spine = of("spine"), chest = of("chest"), legs = [[of("thigL"), of("shinL")], [of("thigR"), of("shinR")]];
  const step = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let g = 0; g < m; g++) {
    const o = g * B, y = py[g]!, s = sleeve[g]!, side = pz[g]! < 0 ? 0 : 1; let loose = 0;
    if (s >= 0) { for (let b = 0; b < B; b++) if (!arm[s]!.includes(b)) { loose += w[o + b]!; w[o + b] = 0; } w[o + arm[s]![y > bones[arm[s]![1]!]!.at[1] ? 0 : 1]!]! += loose; continue; }
    // The body of it: no arm has hold of it but at the shoulder, and there only the upper arm.
    const shoulder = sleeved && y >= ARMPIT;
    for (let b = 0; b < B; b++) if (armed[b] && !(shoulder && b === arm[side]![0])) { loose += w[o + b]!; w[o + b] = 0; }
    if (!loose) continue;
    if (shoulder && Math.abs(pz[g]!) > 0.17) w[o + arm[side]![0]!]! += loose;
    else if (LOWER.has(piece)) { const l = step(0.95, 0.78, y), k = step(0.56, 0.44, y); w[o + root]! += loose * (1 - l); w[o + legs[side]![0]!]! += loose * l * (1 - k); w[o + legs[side]![1]!]! += loose * l * k; }
    else { const c = step(1.02, 1.18, y), r = step(1.02, 0.92, y); w[o + chest]! += loose * c; w[o + root]! += loose * r; w[o + spine]! += loose * Math.max(0, 1 - c - r); }
  }
  // Spread: each point goes partly as its neighbours do. The coarser the cloth the further one pass reaches, so the fewer.
  const passes = m > 1500 ? 14 : m > 500 ? 8 : 4;
  for (let pass = 0; pass < passes; pass++) { const v = w.slice(); for (let g = 0; g < m; g++) { const a = near[g]!; if (!a.size) continue; for (let b = 0; b < B; b++) { let t = 0; for (const q of a) t += w[q * B + b]!; v[g * B + b] = 0.4 * w[g * B + b]! + (0.6 * t) / a.size; } } w = v; }
  for (let i = 0; i < n; i++) {
    isSleeve[i] = sleeve[who[i]!]! >= 0 || (sleeved && at[i * 3 + 1]! >= ARMPIT && Math.abs(at[i * 3 + 2]!) > 0.175) ? 1 : 0;
    const o = who[i]! * B, best = Array.from({ length: B }, (_, b) => b).sort((a, b) => w[o + b]! - w[o + a]!).slice(0, 4), sum = best.reduce((t, b) => t + w[o + b]!, 0) || 1; let left = 255;
    for (let k = 3; k >= 0; k--) { const h = k ? Math.round((255 * w[o + best[k]!]!) / sum) : left; bone[i * 4 + k] = best[k]!; hold[i * 4 + k] = h; left -= h; }
  }
  return isSleeve;
}
