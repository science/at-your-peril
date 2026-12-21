/**
 * Edge markers that keep still (T123, the user's UAT, 2026-12-19: "a rapid flashing/toggling of different labels as
 * they apparently swap position with each other"). Before this, every picture sorted the markers afresh by range, so
 * two ships at like ranges changed places whenever their ranges crossed; a sail at the edge of sight went from seen to
 * "last seen" and back, her marker leaving its place each time; and nothing held a marker for a moment.
 *
 * The keeper remembers each marker from one picture to the next:
 * 1. One marker for each thing, kept by its id whether it is seen or a ghost: its words change, never its place.
 * 2. Slow to come and slow to go: a marker comes once its thing has been out of the picture `APPEAR_S` (gone from the
 *    frame for moments or not), and when the thing is gone from the frame it stays `LINGER_S` more as last known,
 *    then fades over `FADE_S`. In the picture, the thing is named there and its marker is not drawn, but a shown
 *    marker keeps its place `LINGER_S`, and is back at once if the thing leaves the picture in that time.
 * 3. Places that hold: on each edge the markers stand in the order they came, a new one at the end; an edge is put in
 *    order by bearing, nearest the picture first, at most once every `RESORT_S`, and only to change the order of
 *    markers more than `RESORT_DEG` apart.
 * 4. Edges that hold: a marker changes edge only once its thing is `EDGE_DEG` past the line between them.
 * 5. Words that hold (T157): once changed, a marker's words stand `WORDS_S`, unless her stage changes.
 *
 * Pure, so tested in test/deck/edge-hold.test.ts; `main.ts` feeds it each picture and places what it gives.
 */
import { edgeOf, type Edge, type Projected } from "./edges.ts";

/** Out of the picture this long (real s) before its marker comes. */
export const APPEAR_S = 1;
/** Gone from the frame, a marker stays this long (real s), then fades over `FADE_S`. */
export const LINGER_S = 5;
export const FADE_S = 1;
/** An edge is put in order at most this often (real s), and only for markers more than `RESORT_DEG` apart. */
export const RESORT_S = 5;
export const RESORT_DEG = 10;
/** A marker changes edge only this far (deg) past the line between edges. */
export const EDGE_DEG = 10;

/** A marker's words are held this long (real s) once changed, unless her stage changes (T157). */
export const WORDS_S = 5;

/**
 * A thing the page would mark this picture: its id, its bearing from where the eye looks (deg), how it projects; and
 * `stage`, how far she is made out (a stage gained, her name read): a change of it changes the words at once (T157).
 */
export interface Sighted<T> { id: string; off: number; p: Projected; inPicture: boolean; x: number; data: T; stage?: string }
/** A marker to draw, in order: its edge, the x of its bearing (px, for the top and bottom), its words, how strongly drawn. */
export interface Held<T> { id: string; edge: Edge; x: number; data: T; opacity: number }

interface Kept<T> { outSince: number; shown: boolean; edge: Edge | null; seq: number; off: number; x: number; data: T; goneAt: number | null; inPictureAt: number | null; wordsAt: number; stage: string | undefined; said: string }

const EDGES: readonly Edge[] = ["left", "right", "top", "bottom"];

/** The angle (deg) of a point in front of the eye from the picture's centre, in pixels, y up: 0 to the right, 90 up. */
function angleOf(p: Projected, w: number, h: number): number {
  return (Math.atan2((p.y * h) / 2, (p.x * w) / 2) * 180) / Math.PI;
}
/** The angles (deg) at the middle of each edge, as `angleOf` measures; each edge's sector is 45 degrees either side. */
const MIDDLE: Record<Edge, number> = { right: 0, top: 90, left: 180, bottom: -90 };
const apart = (a: number, b: number) => Math.abs(((((a - b) % 360) + 540) % 360) - 180);

/**
 * The edge a thing is pinned to, kept on `was` until she is `EDGE_DEG` past the line. Behind the eye the line between
 * the left and right edges is dead astern; in front of it, the lines are the picture's diagonals.
 */
export function heldEdge(was: Edge | null, off: number, p: Projected, w: number, h: number): Edge {
  const now = edgeOf(off, p, w, h);
  if (was === null || now === was) return now;
  if (p.z > 1) {
    if ((was === "left" || was === "right") && 180 - Math.abs(off) < EDGE_DEG) return was;
    return now;
  }
  // In front, the half-width of an edge's sector (45 degrees, near enough) and the margin past it.
  return apart(angleOf(p, w, h), MIDDLE[was]) <= 45 + EDGE_DEG ? was : now;
}

export class EdgeHold<T> {
  private kept = new Map<string, Kept<T>>();
  private seq = 0;
  private sortedAt: Record<Edge, number> = { left: -Infinity, right: -Infinity, top: -Infinity, bottom: -Infinity };

  /** The markers to draw at real time `now` (s), given what the page would mark this picture: by edge, then in their places. */
  update(now: number, sighted: readonly Sighted<T>[], w: number, h: number): Held<T>[] {
    const here = new Set<string>();
    for (const s of sighted) {
      if (here.has(s.id)) continue; // the first of a thing's names this picture (a vessel before her light)
      here.add(s.id);
      let k = this.kept.get(s.id);
      if (s.inPicture) {
        // Named in the picture: its marker is not drawn, but a shown one keeps its place LINGER_S, so that a thing
        // passing briefly into the picture (the eye turning across her, the glass raised) does not blink its marker.
        if (!k?.shown) this.kept.delete(s.id);
        else { k.inPictureAt ??= now; k.goneAt = null; if (now - k.inPictureAt >= LINGER_S) this.kept.delete(s.id); }
        continue;
      }
      if (!k) { k = { outSince: now, shown: false, edge: null, seq: 0, off: s.off, x: s.x, data: s.data, goneAt: null, inPictureAt: null, wordsAt: now, stage: s.stage, said: JSON.stringify(s.data) }; this.kept.set(s.id, k); }
      k.goneAt = null;
      k.inPictureAt = null;
      k.off = s.off;
      k.x = s.x;
      // Her words held WORDS_S once changed (T157: a stranger at the edge of sight, seen and lost by turns, changed them
      // with every picture), unless a stage is gained or her name read.
      const said = JSON.stringify(s.data);
      if (said !== k.said && (s.stage !== k.stage || now - k.wordsAt >= WORDS_S - 1e-9)) { k.data = s.data; k.said = said; k.wordsAt = now; k.stage = s.stage; }
      const edge = heldEdge(k.edge, s.off, s.p, w, h);
      if (edge !== k.edge) { k.edge = edge; k.seq = ++this.seq; }
      // Shown, with its words as they are now, held from now.
      if (!k.shown && now - k.outSince >= APPEAR_S - 1e-9) { k.shown = true; k.data = s.data; k.said = JSON.stringify(s.data); k.wordsAt = now; k.stage = s.stage; }
    }
    for (const [id, k] of this.kept) {
      if (here.has(id)) continue;
      // Not yet shown, it is remembered as long, so a sail blinking out of the frame still comes after APPEAR_S.
      k.goneAt ??= now;
      if (now - k.goneAt >= LINGER_S + FADE_S) this.kept.delete(id);
    }
    const out: Held<T>[] = [];
    for (const edge of EDGES) {
      const on = [...this.kept].filter(([, k]) => k.shown && k.edge === edge && k.inPictureAt === null).sort((a, b) => a[1].seq - b[1].seq);
      if (on.length > 1 && now - this.sortedAt[edge] >= RESORT_S && this.putInOrder(on)) this.sortedAt[edge] = now;
      for (const [id, k] of on) {
        const fade = k.goneAt === null ? 1 : Math.max(0, Math.min(1, 1 - (now - k.goneAt - LINGER_S) / FADE_S));
        out.push({ id, edge, x: k.x, data: k.data, opacity: fade });
      }
    }
    // The first showing on each edge starts its clock: no putting in order sooner than RESORT_S after markers came.
    for (const edge of EDGES) if (this.sortedAt[edge] === -Infinity && out.some((m) => m.edge === edge)) this.sortedAt[edge] = now;
    return out;
  }

  /**
   * Put one edge's markers in order by bearing, nearest the picture first, swapping neighbours only when they are more
   * than `RESORT_DEG` apart; `on` is reordered in place and given new places. Whether anything moved.
   */
  private putInOrder(on: [string, Kept<T>][]): boolean {
    let moved = false;
    for (let pass = true; pass;) {
      pass = false;
      for (let i = 0; i + 1 < on.length; i++) {
        if (Math.abs(on[i]![1].off) - Math.abs(on[i + 1]![1].off) > RESORT_DEG) {
          [on[i], on[i + 1]] = [on[i + 1]!, on[i]!];
          pass = moved = true;
        }
      }
    }
    if (moved) for (const [, k] of on) k.seq = ++this.seq;
    return moved;
  }

  /** Forget every marker (the names put away). */
  clear(): void {
    this.kept.clear();
    this.sortedAt = { left: -Infinity, right: -Infinity, top: -Infinity, bottom: -Infinity };
  }
}
