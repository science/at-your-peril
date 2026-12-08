/**
 * The parts of working up and the stations of each (docs/design/working-up.md; the second part,
 * boarding, docs/design/the-hoy.md). Kept apart from board.ts so that the letters and the orders
 * can name the parts without importing the board.
 */
import { Rng } from "../core/rng.ts";
import type { Progress } from "./progress.ts";

/**
 * Where each station lies from the rendezvous, in the day's wind frame (m: `up` to windward,
 * `across` to the right looking upwind), in the order of the Port Admiral's orders. They lie across
 * and down the wind, so the passage out to each is a reach or a run, and are spaced so no station's
 * buoys come within half a mile of another's course, whatever the wind. Bring to, which begins with
 * a beat of its own, lies a little to windward.
 */
export const BOARD_STATIONS: readonly { trial: string; short: string; called: string; across: number; up: number; part: number }[] = [
  { trial: "windward-leeward", short: "windward and leeward", called: "the windward and leeward", across: -4000, up: -1000, part: 1 },
  { trial: "out-and-back", short: "out and back", called: "the out and back", across: 2500, up: -1000, part: 1 },
  { trial: "triangle", short: "triangle", called: "the triangle", across: -4000, up: -7500, part: 1 },
  { trial: "narrows", short: "narrows", called: "the narrows", across: 2500, up: -6000, part: 1 },
  { trial: "bring-to", short: "bring to", called: "bringing to by the mark boat", across: 0, up: 3000, part: 1 },
  // The second part: the hoy's buoy a mile and a half down the wind, so the chase has the open sea to leeward.
  { trial: "hoy", short: "hoy", called: "boarding the hoy", across: 0, up: -2800, part: 2 },
  // Following the cutter: its mark boat across the wind and a little to windward, so her reaches (two miles of
  // them at most, across the wind) keep half a mile clear of the rendezvous and of the hoy's buoys.
  { trial: "boat", short: "boat", called: "following the cutter", across: 4500, up: 800, part: 2 },
  // The third part (docs/design/gunnery.md, decision 2): the mark across the wind and to windward, so she
  // fires clear of the other stations; the sham fight's line across the wind and to leeward, the Circe two
  // miles beyond it, so the fight has the open sea.
  { trial: "great-guns", short: "great guns", called: "the great guns at a mark", across: -3500, up: 1500, part: 3 },
  { trial: "sham-fight", short: "sham fight", called: "the sham fight", across: 2500, up: -1500, part: 3 },
];

/** What each part of working up is, as the letters and orders name it. */
export const PARTS: Record<number, { name: string; orders: string }> = {
  1: { name: "the exercises under sail", orders: "to be exercised under sail off this port before she joins the Channel Fleet, that her qualities may be known and her people exercised; and whereas the Master Attendant has laid buoys for the purpose" },
  2: { name: "boarding, and working with her boats", orders: "now to exercise her people at laying a vessel aboard under way and boarding her, and at working with her boats, before she joins the Channel Fleet; and whereas the Master Attendant has moored the dockyard hoy for the purpose, her people to slip and stand away as you come down on her, and has laid a mark boat by which your cutter is to be hoisted out" },
  3: { name: "exercising the great guns", orders: "now to exercise her people at the great guns before she joins the Channel Fleet; and whereas the Master Attendant has moored a mark for the purpose, for which I have directed a special issue of powder and shot, and His Majesty's Ship Circe is directed to exercise with her in a sham fight with blank powder, a lieutenant of the flagship going aboard each ship as umpire" },
};
const LAST_PART = Math.max(...BOARD_STATIONS.map((s) => s.part));

/** The part a day's board holds: the first with an exercise not yet accomplished in `progress`; the last when all are. */
export function partFor(progress: Progress): number {
  for (let part = 1; part <= LAST_PART; part++) {
    if (BOARD_STATIONS.some((s) => s.part === part && !progress.tasks[s.trial]?.accomplished)) return part;
  }
  return LAST_PART;
}

/** Every exercise of every part accomplished in `progress`. */
export function allPartsDone(progress: Progress): boolean {
  return BOARD_STATIONS.every((s) => progress.tasks[s.trial]?.accomplished);
}

/** The hoy's angle to the wind on a day: 80 to 150 degrees, on either tack, from the seed and the day. */
export function hoyOffWind(seed: number, day: number): number {
  const r = new Rng(seed * 1000 + day + 500);
  const off = 80 + Math.floor(r.next() * 15) * 5; // 80, 85 … 150
  return r.next() < 0.5 ? -off : off;
}

/** The part of working up a station belongs to, by its trial or short name ("hoy", "narrows"); null if none. */
export function partOfStation(name: string): number | null {
  const key = name.trim().toLowerCase().replace(/^the /, "");
  return BOARD_STATIONS.find((s) => s.trial === key || s.short === key)?.part ?? null;
}

