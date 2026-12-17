/**
 * The favour of a dockyard (T76; the-career-frame.md, "The beef"): how readily a yard refits his ship and grants
 * what he asks of it. Kept hidden in the career as a small whole number, 0 ordinary, and lowered by one for each
 * person ashore who holds a grudge against him and has friends in that yard, for as long as the grudge stands.
 * The scenes and refits to come read it through refitDays and requestChance; the papers tell it in words.
 */
import type { Career, Yard } from "./career.ts";

export const YARDS: Record<Yard, { name: string }> = {
  plymouth: { name: "The yard at Plymouth Dock" },
};

/** How much longer, or shorter, a refit takes for each step of the yard's favour (ESTIMATE). */
export const REFIT_STEP = 0.2;
/** How much likelier, or less likely, a request is granted for each step of the yard's favour (ESTIMATE). */
export const REQUEST_STEP = 0.15;

/** The people ashore with a standing grudge against him who have friends in the yard. */
export function grudgesAt(c: Career, yard: Yard): Career["ashore"] {
  const grudges = new Set(c.ledger.filter((e) => e.kind === "grudge").map((e) => e.who));
  return c.ashore.filter((p) => p.friendsAt?.includes(yard) && grudges.has(p.id));
}

/** The yard's favour: its own, less one for each enemy of his with friends there. */
export function yardFavour(c: Career, yard: Yard): number {
  return (c.yards[yard] ?? 0) - grudgesAt(c, yard).length;
}

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

/** The days a refit of `days` takes at the yard: a fifth longer for each step against him, a fifth shorter for each for him, at most two steps. */
export function refitDays(c: Career, yard: Yard, days: number): number {
  return Math.round(days * (1 - REFIT_STEP * clamp(yardFavour(c, yard), -2, 2)));
}

/** The chance the yard grants a request whose ordinary chance is `chance`, never certain either way. */
export function requestChance(c: Career, yard: Yard, chance: number): number {
  return clamp(chance + REQUEST_STEP * yardFavour(c, yard), 0.05, 0.95);
}
