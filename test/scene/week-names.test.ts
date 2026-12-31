/**
 * The names on the sheet of the whole bay, in a small window and a large one (T290; the lead's look at the pictures, 2026-12-30): the six places that can be chosen are always named, close to their numbers; nothing is written over
 * anything else; and what there is no room for is left out, and shown under the pointer.
 */
import { describe, expect, it } from "vitest";
import { weekOpen, openWeek, weekLine } from "../../src/cli/week-flow.ts";
import type { District } from "../../src/exercise/week-bay.ts";
import { Sheet } from "../../tools/scene/src/week/sheet.ts";

type Heard = Record<string, (e: { clientX: number; clientY: number }) => void>;
/** A canvas of this size that draws nothing, and measures words as the page's type does, near enough. */
function sheet(w: number, h: number): { s: Sheet; heard: Heard; written: string[] } {
  const heard: Heard = {}, written: string[] = [], state: Record<string, unknown> = { font: "13px" };
  const g = new Proxy(state, { get: (t, k) => (k === "measureText" ? (x: string) => ({ width: x.length * Number(/(\d+)px/.exec(String(t.font))![1]) * (/bold/.test(String(t.font)) ? 0.62 : 0.45) }) : k === "fillText" ? (x: string) => void written.push(x) : k in t ? t[k as string] : () => undefined), set: (t, k, v) => { t[k as string] = v; return true; } });
  const canvas = { clientWidth: w, clientHeight: h, width: 0, height: 0, style: {}, getContext: () => g, getBoundingClientRect: () => ({ left: 0, top: 0 }), addEventListener: (k: string, f: Heard[string]) => { heard[k] = f; } };
  return { s: new Sheet(canvas as unknown as HTMLCanvasElement, () => undefined), heard, written };
}
const PLACES = ["brehat", "saint-quay", "saint-brieuc", "erquy", "frehel", "saint-cast"] as const;
/** The chart with her lying there, some way into the week, and with or without a plan. */
function at(station: District["id"] | "offing", planned: boolean) {
  const { flow } = openWeek(3, { hours: true }); flow.week.station = station; flow.week.weather = flow.week.weather.map(() => ({ from: 270, force: 4 }));
  flow.week.log.push(...(["erquy", "saint-brieuc", "saint-quay"] as const).map((d, i) => ({ day: i + 1, at: 24 * i + 14, until: 24 * i + 16, choice: { kind: "show" as const, district: d }, how: "reported" as const, outcome: "showed" as never, words: "" }))); flow.week.day = 4; flow.week.hours!.at = 80;
  if (planned) for (const l of ["sail to saint-quay", "wait till dark", "land", "sail to frehel"]) weekLine(flow, l);
  return weekOpen(flow)!;
}

describe("the names on the sheet of the bay", () => {
  for (const [size, w, h] of [["1280 by 720", 869, 554], ["1440 by 900", 966, 734]] as const) it(`in a window of ${size}: each place named beside its number, and nothing over anything`, () => {
    for (const station of ["offing", ...PLACES] as const) for (const planned of [false, true]) {
      const now = at(station, planned), { s } = sheet(w, h); s.show(now.chart, null, now.hours!); const where = `${station}, ${planned ? "a plan" : "no plan"}`;
      for (const p of now.chart.places) {
        const l = s.labels.find((x) => x.words.startsWith(p.name.toUpperCase())), n = s.numberAt(p.id)!; expect(l, `${where}: ${p.name}`).toBeDefined();
        const dx = Math.max(l!.box.x0 - n.px, n.px - l!.box.x1, 0), dy = Math.max(l!.box.y0 - n.py, n.py - l!.box.y1, 0); expect(Math.hypot(dx, dy), `${where}: ${p.name} from its number`).toBeLessThan(32);
      }
      s.labels.forEach((a, i) => s.labels.slice(i + 1).forEach((b) => expect(a.box.x0 < b.box.x1 && b.box.x0 < a.box.x1 && a.box.y0 < b.box.y1 && b.box.y0 < a.box.y1, `${where}: ${a.words} over ${b.words}`).toBe(false)));
    }
  });

  it("what is left out for want of room is written while the pointer is on its mark, and not after", () => {
    const now = at("saint-brieuc", true), { s, heard, written } = sheet(869, 554); s.show(now.chart, null, now.hours!);
    const out = s.leftOut[0]!; expect(out).toBeDefined(); expect(written).not.toContain(out.words);
    written.length = 0; heard.pointermove!({ clientX: out.at.px, clientY: out.at.py }); expect(written).toContain(out.words);
    written.length = 0; heard.pointermove!({ clientX: 60, clientY: 500 }); expect(written).not.toContain(out.words); expect(written.length).toBeGreaterThan(0);
  });
});
