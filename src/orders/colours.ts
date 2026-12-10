/**
 * Colours (the-first-command.md, F, first part): the national flag a vessel shows. None, her own, or
 * another nation's: a ship might show false colours to close or escape an enemy, provided she hoisted
 * her own before she fired (the setting note's addendum, A.5). Kept as plain state on the vessel; who
 * makes them out and what they believe is the captain's view (CV10) and the French masters' belief
 * (F, second part).
 */
import type { Vessel } from "./world.ts";

/** The nations whose colours a vessel may show. */
export type Nation = "british" | "french";
export const NATIONS: readonly Nation[] = ["british", "french"];
export const NATION_NAMES: Record<Nation, string> = { british: "British", french: "French" };

/** What the captain orders shown: a nation's colours, her own, or none. */
export type ColoursOrder = Nation | "own" | "none";

/** Her own nation: British unless set (every ship of the game until the first command's French vessels). */
export function nationOf(v: Vessel): Nation {
  return v.nation ?? "british";
}

/** The colours she shows, or null for none. */
export function colours(v: Vessel): Nation | null {
  return v.colours ?? null;
}

/** Whether she is showing colours not her own. */
export function falseColours(v: Vessel): boolean {
  const c = colours(v);
  return c !== null && c !== nationOf(v);
}

/** Show colours: a nation's, her own, or none (hauled down). */
export function showColours(v: Vessel, show: ColoursOrder): void {
  v.colours = show === "none" ? null : show === "own" ? nationOf(v) : show;
}
