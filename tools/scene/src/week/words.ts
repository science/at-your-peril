/** The few words written on the sheet itself (sheet.ts), kept short: what is told in full stands beside it. Pure: test/scene/week-sheet.test.ts. */
import type { WeekAt } from "../../../../src/cli/week-flow.ts";
import type { ChartPlace, Mark, WeekChart } from "../../../../src/exercise/week-chart.ts";

/** The hours, short: "4 hours", "7½ hours", "½ hour"; "here" when she lies there. */
export function hoursShort(h: number): string {
  if (h === 0) return "she is here";
  const halves = Math.max(1, Math.round(h * 2)), whole = Math.floor(halves / 2);
  return `${whole || ""}${halves % 2 ? "½" : ""} hour${halves > 2 ? "s" : ""}`;
}

/** What is written under a place's name: the hours to it; for one she can be off only at daylight tomorrow, that; and no nearer than that, too far. */
export const reachShort = (p: Pick<ChartPlace, "reach" | "hours" | "things">): string => (p.reach ? hoursShort(p.hours) : tomorrow(p) ? "tomorrow" : "too far");
/** Whether something may be done there tomorrow that cannot be today. */
export const tomorrow = (p: Pick<ChartPlace, "things">): boolean => p.things.some((t) => t.note);

/** What stands at a mark: "post, battery, harbour". */
export const captionOf = (m: Pick<Mark, "post" | "battery" | "harbour">): string => [m.post && "lookout post", m.battery && "battery", m.harbour && "harbour"].filter(Boolean).join(", ");

/** "Wednesday 30 November" as it is pencilled: "Wed 30 Nov". */
export const dayShort = (date: string): string => date.split(" ").map((w, i) => (i === 1 ? w : w.slice(0, 3))).join(" ");

/** The days beside where she lay, one note for each place however often she was there: "Wed 30, Fri 2". */
export function trackNotes(track: WeekChart["track"]): { at: { lat: number; lon: number }; words: string }[] {
  const out = new Map<string, { at: { lat: number; lon: number }; days: string[] }>();
  for (const t of track) { const n = out.get(t.station) ?? { at: t.at, days: [] }; const day = dayShort(t.date).split(" ").slice(0, 2).join(" "); if (!n.days.includes(day)) n.days.push(day); out.set(t.station, n); }
  return [...out.values()].map((n) => ({ at: n.at, words: n.days.join(", ") }));
}

/** The soundings that can be read at this size: each clear of those kept before it by so many pixels. */
export function soundingsApart<T>(all: readonly T[], at: readonly { px: number; py: number }[], apart = 34): T[] {
  const kept: { px: number; py: number }[] = [];
  return all.filter((_, i) => { const p = at[i]!; if (kept.some((k) => Math.hypot(k.px - p.px, k.py - p.py) < apart)) return false; kept.push(p); return true; });
}

/** The morning, and what stands settled on it: a place kept open is kept for this and no longer. */
export const stampOf = (now: WeekAt): string => `${now.chart.day} ${now.settled ?? ""}`;

/**
 * The place that lies open: the one he pressed, for as long as nothing new is settled; and when the council has settled something, or a plan of theirs stands
 * on a new morning, the place it is to be done at, chosen already (a newcomer's play, 2026-12-28). `was` is what the page drew before, and `kept` what the
 * browser's tab remembers, for a page loaded afresh.
 */
export function openedAt(now: WeekAt, was: WeekAt | null, chosen: string | null, kept: { stamp: string; id: string } | null): string | null {
  const stamp = stampOf(now);
  if (was && stampOf(was) === stamp) return chosen;
  if (!was && kept?.stamp === stamp) return kept.id || null;
  // The plan off, or done, in the same morning: whatever he was looking at stays open.
  return now.plan?.at ?? (was && was.chart.day === now.chart.day ? chosen : null);
}

/** What else may be done at a place: not what was settled over again, which has its own button. */
export const thingsBeside = (now: WeekAt, p: ChartPlace): ChartPlace["things"] => p.things.filter((t) => t.label !== now.plan?.as);

/** "The second of three choices. "; nothing in a week that has one every morning, or on a morning with none. */
export const choiceWords = ({ choice: c }: Pick<WeekChart, "choice">): string => (c ? `The ${["first", "second", "third"][c.n - 1]} of ${["no", "one", "two", "three"][c.of]} choices. ` : "");
