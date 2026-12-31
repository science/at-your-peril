/**
 * What a Jersey pilot pencils on the captain's chart (T219; the user, 2026-12-25: "we get better data on our charts"). The
 * council's scene has him do it: "he puts in the rocks that it wants, and rubs out one that is not there".
 *
 * Each note is a true thing of the ground (the survey, or the fixture bay's own figures) that a man who had run cargoes in
 * there for twenty years would carry in his head, laid down by eye: to the nearest `BY_EYE` metres. It is his, and is shown
 * as his, in pencil; the print beneath it is left as it is. The master heeds it as he does the print: the rocks put in and
 * rubbed out are in `Coast.pencilled`, which `chartSays` and `chartDangers` read before the printed chart.
 *
 * At the cove, by the chart against the survey (2026-12-25): the chart prints the west point's ledge in blocks of a hundred
 * metres, and gives eleven metres over its outer hundred, where there are two fathoms at low water; it does not say that
 * the rock under the eastern cliffs covers at half tide, how far the beach dries, nor where the clear water is. In the real
 * bay it is the rocks near where the service works that the period chart left off, moved, doubted or printed twice.
 */
import * as Maths from "../core/maths.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import type { Coast, Danger } from "./coast.ts";
import { EAST_ROCK, LEDGE } from "./fixture-bay.ts";
import type { ChartedRock, PeriodChart } from "./period-chart.ts";

export interface PilotNote {
  id: string;
  /** Ground he puts in or explains (`rock`, `ledge`), a rock he rubs out (`no-rock`), the low-water line (`dries`), the clear water in (`channel`). */
  kind: "rock" | "ledge" | "no-rock" | "dries" | "channel";
  /** As he speaks of it: "the ledge off the west point". */
  name: string;
  /** As it is written beside the mark. */
  words: string;
  /** Where it lies, in the coast's own plane (m): a point, or the two ends of a line. */
  at: { x: number; y: number }[];
  /** Its least water at low water (m; negative, it dries), where it is a danger. */
  least?: number;
}

/** He lays a thing down by eye, to the nearest so many metres. ESTIMATE. */
const BY_EYE = 25;
const eye = (n: number): number => Math.round(n / BY_EYE) * BY_EYE;

/** How far from where the service works he puts rocks in and rubs them out (m), and how many at the most: a man's talk over a chart, not a survey. ESTIMATES. */
const WORKED = 1.5 * NAUTICAL_MILE, MOST_ROCKS = 8;
/** Ground this deep at low water (m) is no matter to a brig-sloop, and he does not speak of it. */
const NO_MATTER = 6;

/** The cove of the landing and the pickup. */
function coveNotes(): PilotNote[] {
  return [
    { id: "ledge", kind: "ledge", name: "the ledge off the west point", words: "ledge, 2 fathoms, to here", least: LEDGE.least, at: [{ x: LEDGE.x, y: LEDGE.from }, { x: LEDGE.x, y: eye(LEDGE.from + LEDGE.length) }] },
    { id: "covers", kind: "rock", name: "the rock under the eastern cliffs", words: "covers at half tide", least: -EAST_ROCK.dries, at: [{ x: EAST_ROCK.x, y: EAST_ROCK.y }] },
    { id: "low-water", kind: "dries", name: "how far the beach dries", words: "dries to here, springs", at: [{ x: -700, y: 0 }, { x: 700, y: 0 }] },
    { id: "clear", kind: "channel", name: "the clear water up the middle", words: "clear, sand", at: [{ x: 0, y: 2400 }, { x: 0, y: 200 }] },
  ];
}

/** The rocks he would set right near where the service works, the nearest first. */
function rockNotes(rocks: readonly ChartedRock[], works: readonly { x: number; y: number }[]): PilotNote[] {
  const off = (p: { x: number; y: number }) => Math.min(...works.map((w) => Maths.hypot(p.x - w.x, p.y - w.y)));
  return rocks
    .filter((r) => r.fate !== "kept" && r.least < NO_MATTER && off(r) <= WORKED)
    .sort((a, b) => off(a) - off(b)).slice(0, MOST_ROCKS)
    .flatMap((r, k): PilotNote[] => {
      const here = { x: eye(r.x), y: eye(r.y) }, out: PilotNote[] = [];
      const shows = r.least < 0 ? "covers and uncovers" : "always covered";
      if (r.fate === "left-off") out.push({ id: `rock-${k}`, kind: "rock", name: "a rock the chart has not", words: `rock, ${shows}`, least: r.least, at: [here] });
      if (r.fate === "moved") out.push({ id: `rock-${k}`, kind: "rock", name: "a rock the chart has in the wrong place", words: `it lies here, ${shows}`, least: r.least, at: [here] });
      if (r.fate === "doubtful") out.push({ id: `rock-${k}`, kind: "rock", name: "a rock the chart doubts", words: `it is there, ${shows}`, least: r.least, at: [here] });
      if ((r.fate === "moved" || r.fate === "doubled") && r.to) out.push({ id: `none-${k}`, kind: "no-rock", name: "a rock that is not there", words: "no rock", at: [r.to] });
      return out;
    });
}

/** What he pencils on this coast, `works` being where the service is to be done (in the coast's plane). */
export function pilotNotes(coast: Coast, works: readonly { x: number; y: number }[]): PilotNote[] {
  if (coast.name === "the fixture bay") return coveNotes();
  const chart = coast.chart as PeriodChart | undefined;
  return chart && works.length ? rockNotes(chart.rocks, works) : [];
}

/** A ledge is put in as a chain of soundings, each good for this much about it (m); a rock is given its own room and the error of his eye. */
const LINK = 45, ROCK = 40;

/** The captain's chart as he has pencilled it: the rocks put in and rubbed out. None where there is no period chart to mend. */
export function pencilledChart(coast: Coast, notes: readonly PilotNote[]): Coast | undefined {
  const chart = coast.chart;
  if (!chart) return undefined;
  const gone = notes.filter((n) => n.kind === "no-rock").map((n) => n.at[0]!);
  const put: Danger[] = notes.flatMap((n) => {
    if (n.least === undefined) return [];
    if (n.at.length === 1) return [{ ...n.at[0]!, least: n.least, radius: ROCK, bottom: "rock" as const }];
    const [a, b] = n.at as [{ x: number; y: number }, { x: number; y: number }], length = Maths.hypot(b.x - a.x, b.y - a.y), links = Math.max(1, Math.ceil(length / LINK));
    return Array.from({ length: links }, (_, k) => ({ x: a.x + ((b.x - a.x) * (k + 0.5)) / links, y: a.y + ((b.y - a.y) * (k + 0.5)) / links, least: n.least!, radius: LINK, bottom: "rock" as const }));
  });
  const { chart: _none, ...paper } = chart;
  return { ...paper, dangers: [...chart.dangers.filter((d) => !gone.some((g) => Maths.hypot(g.x - d.x, g.y - d.y) < 1)), ...put] };
}
