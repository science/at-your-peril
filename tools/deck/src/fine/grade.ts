/**
 * How fine a picture the card can draw (docs/design/the-naval-view.md): full, medium or plain. Left to itself the view begins at full and
 * steps down when it cannot keep up, and does not go up again by itself, so that it never hunts. Pure.
 */
export type Grade = "full" | "medium" | "plain";
export const GRADES: Record<Grade, { scale: number; samples: number; corners: boolean; shadow: number }> = {
  full: { scale: 1, samples: 4, corners: true, shadow: 4096 },
  medium: { scale: 0.8, samples: 4, corners: true, shadow: 2048 },
  plain: { scale: 0.6, samples: 2, corners: false, shadow: 1024 },
};
/** Slower than this between pictures (s), in the middle of the run, is too slow. */
export const SLOW = 1 / 42;
/** Pictures looked at before it is judged. */
export const LOOKS = 240;

/** The grade to go to, by how long lay between the last pictures: the same, or one down. Halts (a hidden page, a load) are left out of it. */
export function judge(now: Grade, gaps: readonly number[]): Grade {
  if (gaps.length < LOOKS || now === "plain") return now;
  const g = gaps.filter((x) => x < 0.25).sort((a, b) => a - b);
  if (g.length < LOOKS / 2 || g[g.length >> 1]! <= SLOW) return now;
  return now === "full" ? "medium" : "plain";
}
