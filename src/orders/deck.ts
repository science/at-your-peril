/**
 * Orders given on deck that run alongside the helm order in force, as sail orders do
 * (docs/design/the-hoy.md): shivering a sail, so its yards are braced to the wind and it spills
 * what it would draw, and filling it again. Ranging up alongside another vessel, a ship matched
 * her speed this way ("shivers her sails": Steel, Seamanship, 1794, p. 341).
 */
import type { TrimGroupId } from "../ship/types.ts";
import type { World } from "./world.ts";

/** The sails the captain may shiver by name: a mast's square sails together, or the spanker. */
export type ShiverGroup = Extract<TrimGroupId, "fore" | "main" | "mizzen" | "spanker">;
export const SHIVER_GROUPS: readonly ShiverGroup[] = ["fore", "main", "mizzen", "spanker"];

export type DeckResult = { ok: true } | { ok: false; why: string };

/**
 * Back a topsail: its yards braced round until the wind is on its forward side, so it pushes her
 * astern. With the mizzen topsail backed a faster ship keeps station on a slower one (Totten,
 * Naval Text-Book, 1862: docs/references/boarding-under-way.md). Filled again with `shiver(…, false)`.
 */
export function back(world: World, group: Exclude<ShiverGroup, "spanker">): DeckResult {
  if (world.crew.manoeuvre) return { ok: false, why: "busy" };
  const trim = world.ship.trim[group];
  if (trim.mode === "aback") return { ok: false, why: "already" };
  trim.mode = "aback";
  return { ok: true };
}

/** Shiver a sail (`on`), or fill it again (from shivering or aback). Refused while a manoeuvre has the yards. */
export function shiver(world: World, group: ShiverGroup, on: boolean): DeckResult {
  if (world.crew.manoeuvre) return { ok: false, why: "busy" };
  const trim = world.ship.trim[group];
  const want = on ? "luff" : "auto";
  if (trim.mode === want) return { ok: false, why: "already" };
  trim.mode = want;
  return { ok: true };
}
