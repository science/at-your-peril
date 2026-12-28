/**
 * What he has found on the land, and cannot see for our own sails (the agent's play of the pilot's channel from the page, 2026-12-28: "steering south by
 * east, the rock and the mill are behind the foot of the mainsail. He must cross to the rail, and nothing says so"). Rays from the eye to a few points on
 * the mark, by `main.ts`, from where he stands and from each of the other places on deck: every one stopped, the mark is hidden, and its name says by
 * what, with the key that takes him to where it can be seen. Nothing here is the game's: only what is drawn on the page.
 *
 * She rolls, and a sail's edge goes across a mark and off it: so each place's reckoning is an average over a few seconds, and what is said changes only
 * when that has gone well over to the other side. Pure, so it is tested in test/deck/hidden.test.ts.
 */
import type { ShipShape } from "../../../src/ship/shape.ts";
import { stationKey } from "./stations.ts";

/** What stops the eye on its way to each point of a mark (null, nothing), from each place on deck (stations.ts), by the mark's id. */
export type Looks = ReadonlyMap<string, readonly (readonly (string | null)[])[]>;
/** A mark hidden from where he is: by what of ours, and the place on deck it can be seen from, if there is one. */
export interface Hid { by: string; go: number | null }

/** Averaged over this long (real s): about half her roll. */
const OVER = 3;
/** Hidden once so much of it has been, and to be seen again once so little is (0 to 1). */
const HIDDEN = 0.85, SEEN = 0.5;
/** The places in the order he would try them: the other side of the quarterdeck, the taffrail, the shrouds, the forecastle. */
const NEAREST = [0, 1, 2, 4, 3];

interface Kept { from: { share: number; hidden: boolean; by: string }[]; go: number | null }

/** The marks hidden, kept from one look to the next. */
export class HiddenMarks {
  private kept = new Map<string, Kept>();
  private at: number | null = null;

  /** Looked again at real time `now` (s): every mark in the frame, from every place. */
  look(now: number, looks: Looks): void {
    const k = this.at === null ? 1 : 1 - Math.exp(-Math.max(0, now - this.at) / OVER);
    this.at = now;
    for (const id of this.kept.keys()) if (!looks.has(id)) this.kept.delete(id);
    for (const [id, from] of looks) {
      const was = this.kept.get(id);
      this.kept.set(id, { go: was?.go ?? null, from: from.map((points, i) => {
        const x = points.length ? points.filter((p) => p !== null).length / points.length : 0, old = was?.from[i];
        const share = old ? old.share + (x - old.share) * k : x;
        return { share, hidden: old?.hidden ? share > SEEN : share >= HIDDEN, by: x > 0 ? commonest(points) : old?.by ?? "" };
      }) });
    }
    for (const m of this.kept.values()) m.go = this.placeFor(m);
  }

  /** Whether a mark is hidden from the place he is at, or null: also when there is no such mark. */
  of(id: string, here: number): Hid | null {
    const m = this.kept.get(id), h = m?.from[here];
    return h?.hidden ? { by: h.by, go: m!.go } : null;
  }

  /** Where a mark can be seen from: kept while it holds; or else where the most of the others can be too, and of those the nearest. */
  private placeFor(m: Kept): number | null {
    if (m.go !== null && !m.from[m.go]!.hidden) return m.go;
    const others = (i: number) => [...this.kept.values()].filter((o) => !o.from[i]!.hidden).length;
    const open = NEAREST.filter((i) => m.from[i] && m.from[i]!.share <= SEEN);
    return open.length ? open.reduce((a, b) => (others(b) > others(a) ? b : a)) : null;
  }
}

function commonest(points: readonly (string | null)[]): string {
  const n = new Map<string, number>();
  for (const p of points) if (p !== null) n.set(p, (n.get(p) ?? 0) + 1);
  return [...n].reduce((a, b) => (b[1] > a[1] ? b : a))[0];
}

/**
 * The line under the name of a mark that is hidden: "behind the mainsail · Alt+A to see it". Short, for the rock and the mill are named side by side: with
 * the place in words as well, the second name found nowhere clear to stand and was laid over the marks. Where the key takes him he is told as he goes.
 */
export function hidWords(h: Hid): string {
  return `behind the ${h.by}${h.go === null ? "" : ` · ${stationKey(h.go)} to see it`}`;
}

/** A sail as it is named aboard: her courses the foresail and the mainsail, and a brig's spanker the boom mainsail. */
export function sailWord(shape: ShipShape, id: string): string {
  if (id.endsWith("-course")) return `${id.slice(0, -"-course".length)}sail`;
  if (id === "spanker" && shape.sails.find((s) => s.id === id)?.mast === "main") return "boom mainsail";
  return `${id.replace(/-/g, " ")}${id.endsWith("-studding") ? " sail" : ""}`;
}
