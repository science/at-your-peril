/**
 * The wind dial (the user's UAT of the first command, 2026-12-17: "a wind indicator that is accurate
 * to show where the wind is coming from while on deck"). A small round dial with her outline seen
 * from above, bow always up, so the wind is read against the ship as for trimming sail: an arrow
 * flying in from where the true wind comes, a pale wedge for where the captain is looking (as wide as
 * the picture, or the glass), and a tick on the rim for north. Pure, so it is unit tested
 * (test/deck/wind.test.ts); `main.ts` draws it.
 */

const RAD = Math.PI / 180;

/** Where a true bearing lies on the dial: degrees clockwise from its top, her bow (0 to 360). */
export function onDial(bearing: number, heading: number): number {
  return (((bearing - heading) % 360) + 360) % 360;
}

/** A point on the dial at `angle` (deg clockwise from the top) and `r` from its centre, in the picture's axes (x right, y down). */
export function dialPoint(angle: number, r: number): { x: number; y: number } {
  return { x: Math.sin(angle * RAD) * r, y: -Math.cos(angle * RAD) * r };
}

/**
 * The wind's arrow on a dial of radius `r`: from the rim where the true wind comes from, flying in
 * across her toward the far side, as it blows over her.
 */
export function windArrow(from: number, heading: number, r: number): { tail: { x: number; y: number }; head: { x: number; y: number } } {
  const a = onDial(from, heading);
  return { tail: dialPoint(a, r), head: dialPoint(a, -0.45 * r) };
}

/** The wedge of what the captain sees: from and to (deg clockwise from her bow), centred on the bearing he looks along, `field` degrees wide. */
export function viewWedge(view: number, heading: number, field: number): { from: number; to: number } {
  const c = onDial(view, heading), half = Math.min(180, Math.max(0, field)) / 2;
  return { from: c - half, to: c + half };
}

/**
 * The points she cannot sail (T121, the user's UAT, 2026-12-19: the view's wedge read as a no-go zone): from and to
 * (deg clockwise from her bow), centred on where the true wind comes from, each side `close` degrees off it, as close
 * as she lies to the wind under the sail she carries (the master's figure). Null in a calm (`close` 0).
 */
export function noGoZone(from: number, heading: number, close: number): { from: number; to: number } | null {
  if (!(close > 0)) return null;
  const c = onDial(from, heading);
  return { from: c - close, to: c + close };
}

/** The picture's width as an angle (deg) from its height's (`fov`, deg) and its shape (width over height). */
export function horizontalField(fov: number, aspect: number): number {
  return (2 * Math.atan(Math.tan((fov * RAD) / 2) * aspect)) / RAD;
}

/** The words under the dial, with the slate's figures: "14 kn, force 4". */
export function windWords(kn: number, force: number): string {
  return `${Math.round(kn)} kn, force ${force}`;
}
