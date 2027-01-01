/**
 * The chart book (docs/design/the-chart-book.md): the index, the close chart, and the wide sheets behind it, in the order he would lay them. Pure but for
 * `IndexPage`, which draws the index. The close chart is the page that opens, and is no different for having a book about it.
 */
import type { ChartCoast } from "../../../src/present/chart-coast.ts";
import type { LatLon } from "./chart.ts";
import { WIDE_COASTS, type WideCoast } from "./wide-coasts.ts";
import { WIDE_SHEETS, type WideId, type WideSheet } from "./wide-sheets.ts";

export type PageId = "index" | "close" | WideId;
export const PAGES: readonly PageId[] = ["index", "close", ...WIDE_SHEETS.map((w) => w.id)];

/** Lines in thousandths of a degree as the chart's segments: from and to, in degrees. */
const segments = (lines: readonly number[][]): number[] => lines.flatMap((l) => { const out: number[] = []; for (let k = 0; k + 3 < l.length; k += 2) out.push(l[k]! / 1000, l[k + 1]! / 1000, l[k + 2]! / 1000, l[k + 3]! / 1000); return out; });
const coastOf = (w: WideSheet, c: WideCoast): ChartCoast => ({
  v: 1, name: w.name, graticule: { dLat: 0, dLon: 0 }, shore: segments(c.shore), drying: segments(c.drying),
  soundings: c.soundings.map(([lat, lon, fathoms]) => ({ lat: lat! / 1000, lon: lon! / 1000, fathoms: fathoms! })), rocks: [], title: w.title,
});
/** The wide sheets with their coasts. */
export const WIDE: readonly (WideSheet & { coast: ChartCoast })[] = WIDE_SHEETS.map((w) => ({ ...w, coast: coastOf(w, WIDE_COASTS[w.id]!) }));
export const wideOf = (id: PageId): (typeof WIDE)[number] | null => WIDE.find((w) => w.id === id) ?? null;

const on = (w: WideSheet, p: LatLon | null): boolean => !!p && p.lat > w.sheet.south && p.lat < w.sheet.north && p.lon > w.sheet.west && p.lon < w.sheet.east;
const size = (w: WideSheet) => (w.sheet.north - w.sheet.south) * (w.sheet.east - w.sheet.west);

/** The book's pages in order: the index, the close chart, the sheets she is on from the nearest view to the widest, then the others. */
export function pagesFor(here: LatLon | null): PageId[] {
  const by = (list: readonly WideSheet[]) => [...list].sort((a, b) => size(a) - size(b)).map((w) => w.id);
  return ["index", "close", ...by(WIDE_SHEETS.filter((w) => on(w, here))), ...by(WIDE_SHEETS.filter((w) => !on(w, here)))];
}

/** The page so many turns on, no farther than the covers. */
export function turned(from: PageId, by: number, here: LatLon | null): PageId {
  const pages = pagesFor(here);
  return pages[Math.max(0, Math.min(pages.length - 1, pages.indexOf(from) + by))]!;
}

/** Whether she is on a sheet, for the index. */
export const onPage = (id: PageId, here: LatLon | null): boolean => { const w = wideOf(id); return id === "close" || (!!w && on(w, here)); };
