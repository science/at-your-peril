/**
 * Stores expended in the service (anchoring.md, M9 and A13; the-coast.md, lightening): an anchor cut or slipped
 * and not recovered, a cable parted, guns thrown overboard to lighten her. Each is written on the vessel when it
 * happens, with why and the circumstance in words, for the level's close to carry into the career, the letters to
 * name, and the judgement on the accounts to read (the 1731 Regulations: the boatswain's and the gunner's expense
 * books, vouched by the captain; a loss of necessity passes, one by neglect is the Navy Board's to charge). Water
 * started is not an entry: it is the purser's, and she waters at the next port.
 */
import type { Vessel, World } from "./world.ts";

/** Why: of necessity (the enemy, the weather, getting her off), by neglect (against advice, with time to save it), or by accident. */
export type ExpendedWhy = "necessity" | "neglect" | "accident";

export interface Expended {
  /** What, by kind: "anchor:best-bower", "cable:best-bower", "carronade-32". */
  kind: string;
  count: number;
  why: ExpendedWhy;
  /** The circumstance, in words the letter can use: "thrown overboard to lighten her, aground". */
  what: string;
  /** When the first of them went (s). */
  t: number;
}

/**
 * Write stores expended (`t` defaults to now). The same kind expended for the same reason and circumstance is one
 * entry, its count added to: a gun at a time over the side is one line in the book.
 */
export function expend(world: World, v: Vessel, e: Omit<Expended, "t"> & { t?: number }): void {
  const book = (v.expended ??= []);
  const same = book.find((x) => x.kind === e.kind && x.why === e.why && x.what === e.what);
  if (same) { same.count += e.count; return; }
  book.push({ kind: e.kind, count: e.count, why: e.why, what: e.what, t: e.t ?? world.t });
}

/** What she has expended so far, in order. */
export function expendedOf(v: Vessel): readonly Expended[] {
  return v.expended ?? [];
}
