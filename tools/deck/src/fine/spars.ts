/**
 * The spars a fore-and-aft sail is set on (docs/design/the-naval-view.md): the gaff along the head of a spanker and the boom under its
 * foot, and the yard a lug hangs from. Taken from the sail's own corners as they stand, so they swing with it. Body x, y, z in metres.
 */
type P3 = [number, number, number];
export interface Spar { from: P3; to: P3; /** Its radius at the thickest (m). */ r: number }

const beyond = (a: P3, b: P3, by: number): P3 => { const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, k = 1 + by / l; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
const long = (a: P3, b: P3) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);

/** The corners in the game's own order: tack, throat, peak, clew. A sail of three corners is set on a stay and has none. */
export function sparsOf(id: string, corners: readonly (readonly [number, number, number])[]): Spar[] {
  if (corners.length < 4) return [];
  const [tack, throat, peak, clew] = corners.map((p) => [...p] as P3) as [P3, P3, P3, P3], head = long(throat, peak), foot = long(tack, clew);
  if (/lug/.test(id)) return [{ from: beyond(peak, throat, 0.05 * head), to: beyond(throat, peak, 0.05 * head), r: Math.max(0.03, head / 110) }];
  const under = 0.018 * foot, a: P3 = [tack[0], tack[1], tack[2] - under], b: P3 = [clew[0], clew[1], clew[2] - under];
  return [{ from: throat, to: beyond(throat, peak, 0.06 * head), r: Math.max(0.05, head / 95) }, { from: a, to: beyond(a, b, 0.05 * foot), r: Math.max(0.07, foot / 105) }];
}

/** The outer end of a gaff, where a ship under sail hoists her ensign; null for a sail that has none (a lug, a staysail). */
export function peakOf(id: string, corners: readonly (readonly [number, number, number])[]): P3 | null {
  const s = sparsOf(id, corners);
  return s.length > 1 ? s[0]!.to : null;
}
