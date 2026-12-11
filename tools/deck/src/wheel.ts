/**
 * The quick-order wheel (first-person-view.md, P9): eight common orders on a ring, opened by holding
 * the right button on the picture; let go over one to give it. Each is sent as its words through the
 * order line, exactly as if typed, so the parser reads it and the officers answer as usual.
 *
 * The orders are in words the lexicon reads offline (test/deck/wheel.test.ts checks them).
 */

/** The ring, the first straight up and the rest clockwise: what is shown, and the words sent. */
export const WHEEL: readonly { label: string; order: string }[] = [
  { label: "Tack", order: "tack" },
  { label: "Make more sail", order: "make more sail" },
  { label: "Bear away", order: "bear away" },
  { label: "Shorten sail", order: "shorten sail" },
  { label: "Heave to", order: "heave to" },
  { label: "Beat to quarters", order: "beat to quarters" },
  { label: "Wear", order: "wear" },
  { label: "Your intentions?", order: "what are your intentions?" },
];

/** The ring's centre (px), where letting go gives nothing. */
export const WHEEL_DEAD = 28;

/** The slice of the ring the pointer is over, `dx`, `dy` px from where it opened (screen y down), or null at the centre. */
export function wheelChoice(dx: number, dy: number): number | null {
  if (Math.hypot(dx, dy) < WHEEL_DEAD) return null;
  // Clockwise from straight up.
  const deg = ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360;
  const n = WHEEL.length;
  return Math.round(deg / (360 / n)) % n;
}
