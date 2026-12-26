/** The few words written on the sheet itself (sheet.ts), kept short: what is told in full stands beside it. Pure: test/scene/week-sheet.test.ts. */
import type { Mark, WeekChart } from "../../../../src/exercise/week-chart.ts";

/** The hours, short: "4 hours", "7½ hours", "½ hour"; "here" when she lies there. */
export function hoursShort(h: number): string {
  if (h === 0) return "she is here";
  const halves = Math.max(1, Math.round(h * 2)), whole = Math.floor(halves / 2);
  return `${whole || ""}${halves % 2 ? "½" : ""} hour${halves > 2 ? "s" : ""}`;
}

/** What stands at a mark: "post, battery, harbour". */
export const captionOf = (m: Pick<Mark, "post" | "battery" | "harbour">): string => [m.post && "lookout post", m.battery && "battery", m.harbour && "harbour"].filter(Boolean).join(", ");

/** "Wednesday 30 November" as it is pencilled: "Wed 30 Nov". */
export const dayShort = (date: string): string => date.split(" ").map((w, i) => (i === 1 ? w : w.slice(0, 3))).join(" ");

/** The days beside where she lay, one note for each place however often she was there: "Wed 30, Fri 2". */
export function trackNotes(track: WeekChart["track"]): { at: { lat: number; lon: number }; words: string }[] {
  const out = new Map<string, { at: { lat: number; lon: number }; days: string[] }>();
  for (const t of track) { const n = out.get(t.station) ?? { at: t.at, days: [] }; n.days.push(dayShort(t.date).split(" ").slice(0, 2).join(" ")); out.set(t.station, n); }
  return [...out.values()].map((n) => ({ at: n.at, words: n.days.join(", ") }));
}

/** The soundings that can be read at this size: each clear of those kept before it by so many pixels. */
export function soundingsApart<T>(all: readonly T[], at: readonly { px: number; py: number }[], apart = 34): T[] {
  const kept: { px: number; py: number }[] = [];
  return all.filter((_, i) => { const p = at[i]!; if (kept.some((k) => Math.hypot(k.px - p.px, k.py - p.py) < apart)) return false; kept.push(p); return true; });
}
