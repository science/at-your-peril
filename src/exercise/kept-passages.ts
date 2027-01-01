/**
 * The passages that he has laid off on the charts, as the game keeps them for the pages (docs/design/the-chart-book.md, 4): with a day at sea, and with the week at the chart
 * of the bay. They are his scratch work: nothing in the game reads them.
 */
import type { LatLon } from "../core/geo.ts";

/** A passage he has laid off (the-chart-book.md, 4): its name, whose it is, where it goes, and on which legs the other way round. The page reckons its hours. */
export interface KeptPassage { id: string; name: string; craft: string; of: string; points: LatLon[]; other: boolean[] }
const PASSAGES_MOST = 40;
const isPlace = (p: unknown): p is LatLon => !!p && Number.isFinite((p as LatLon).lat) && Number.isFinite((p as LatLon).lon);
/** What a page has sent as his passages, or null when it is no such thing. */
export function passagesIn(x: unknown): KeptPassage[] | null {
  const words = (w: unknown, most: number): w is string => typeof w === "string" && w.length > 0 && w.length <= most;
  const one = (p: Partial<KeptPassage> | null): p is KeptPassage => !!p && words(p.id, 8) && /^\d+$/.test(p.id) && words(p.name, 60) && words(p.craft, 80) && words(p.of, 80)
    && Array.isArray(p.points) && p.points.length > 1 && p.points.length <= 60 && p.points.every(isPlace) && Array.isArray(p.other) && p.other.length < 60 && p.other.every((o) => typeof o === "boolean");
  return Array.isArray(x) && x.length <= PASSAGES_MOST && x.every(one) ? x.map((p) => ({ id: p.id, name: p.name, craft: p.craft, of: p.of, points: p.points.map(({ lat, lon }) => ({ lat, lon })), other: [...p.other] })) : null;
}
