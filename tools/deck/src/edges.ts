/**
 * Markers at the edge of the picture (the user's UAT of the first command, 2026-12-17): a vessel the
 * ship knows that is out of the picture is not named over her, so a marker pinned to the edge nearest
 * her says where she is: an arrow toward her, her name as known and her range as the deck judges it.
 * Vessels behind or beside the eye go on the left and right edges; one above or below the picture
 * (the eye looking aloft or down at the deck) on the top or bottom. Pure, so it is unit tested
 * (test/deck/edges.test.ts); `main.ts` measures the boxes and draws them.
 */
import { layoutLabels, type LabelView } from "../../../src/core/labels.ts";

export type Edge = "left" | "right" | "top" | "bottom";

/** A point as Three projects it: x and y from −1 to 1 across the picture (y up), z over 1 behind the eye. */
export interface Projected { x: number; y: number; z: number }

/** How far round from the centre of the glass's field it is clear, as a share of the window's height (style.css, `#glass-ring`). */
export const GLASS_CLEAR = 0.38;

/** A bearing's offset from where the eye looks (deg, −180 to 180, + to the right), the short way round. */
export function offView(bearing: number, centre: number): number {
  const d = ((((bearing - centre) % 360) + 540) % 360) - 180;
  return d === -180 ? 180 : d;
}

/** Whether a point projected at `p` is in the picture of a `w` by `h` window; with the glass up, within its round field. */
export function inPicture(p: Projected, glass: boolean, w: number, h: number): boolean {
  if (p.z > 1 || Math.abs(p.x) > 1 || Math.abs(p.y) > 1) return false;
  return !glass || Math.hypot((p.x * w) / 2, (p.y * h) / 2) <= GLASS_CLEAR * h;
}

/**
 * The edge a vessel out of the picture is pinned to. Behind the eye her projection is turned about,
 * so she goes by her bearing `off` from where the eye looks: to the side she lies on, the nearer by
 * bearing when she is nearly astern (dead astern, the right). In front of it, the edge her point lies
 * toward from the picture's centre, compared in pixels.
 */
export function edgeOf(off: number, p: Projected, w: number, h: number): Edge {
  if (p.z > 1) return off < 0 ? "left" : "right";
  const dx = (p.x * w) / 2, dy = (p.y * h) / 2;
  if (Math.abs(dx) >= Math.abs(dy)) return dx < 0 ? "left" : "right";
  return dy < 0 ? "bottom" : "top";
}

/**
 * How high above the water a thing's name is marked (m): over her masthead, at least 5 m; our own boat alongside at her
 * gunwale, just over our rail where she lies (the agent's UAT, 2026-12-19: in a brig-sloop the cutter's masthead mark
 * stood above the picture, and her marker said ▲ for a boat in the water beside us); and so one towed astern, her mast
 * not stepped (T289).
 */
export function markHeight(t: { height: number; alongside?: string; towed?: true }): number {
  return t.alongside ? 1.5 : t.towed ? 2 : Math.max(t.height, 3) + 2;
}

const ARROW: Record<Edge, string> = { left: "◀", right: "▶", top: "▲", bottom: "▼" };

/** A marker's words: the arrow toward her on the side she lies, her name, and her range or how long since she was seen. */
export function edgeText(edge: Edge, name: string, words: string): string {
  return edge === "right" ? `${name} ${words} ${ARROW.right}` : `${ARROW[edge]} ${name} ${words}`;
}

/** A marker to place: its edge, its size as drawn (px), and for the top and bottom edges the x of her bearing. */
export interface EdgeMarker { key: string; edge: Edge; x: number; w: number; h: number }
export interface Box { x: number; y: number; w: number; h: number }

/**
 * Where each marker goes (its left and top, px). Give them nearest first. The left and right ones
 * stand at the horizon (`horizonY`, kept within the view), the top and bottom ones at the edge under
 * or over her bearing; each is moved up or down clear of those placed before it and of the `panels`
 * (the slate, the officers' words, the binnacle and the order line), as the names in the picture are.
 */
export function placeMarkers(markers: readonly EdgeMarker[], view: LabelView, panels: readonly Box[], horizonY: number): Map<string, { x: number; y: number }> {
  const wanted = markers.map((m) => {
    switch (m.edge) {
      case "left": return { key: m.key, x: view.left, y: horizonY - m.h / 2, w: m.w, h: m.h };
      case "right": return { key: m.key, x: view.right - m.w, y: horizonY - m.h / 2, w: m.w, h: m.h };
      case "top": return { key: m.key, x: m.x - m.w / 2, y: view.top, w: m.w, h: m.h };
      case "bottom": return { key: m.key, x: m.x - m.w / 2, y: view.bottom - m.h, w: m.w, h: m.h };
    }
  });
  return layoutLabels(wanted, view, 3, panels);
}
