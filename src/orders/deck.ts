/**
 * Orders given on deck that run alongside the helm order in force, as sail orders do
 * (docs/design/the-hoy.md): shivering a sail, so its yards are braced to the wind and it spills
 * what it would draw, and filling it again. Ranging up alongside another vessel, a ship matched
 * her speed this way ("shivers her sails": Steel, Seamanship, 1794, p. 341).
 */
import { orderSailWork, sailsInHand } from "../crew/sail-handling.ts";
import { toKnots } from "../core/units.ts";
import { apparentWind } from "../sailing/apparent.ts";
import { isSet } from "../ship/ship.ts";
import { TRIM_GROUPS, type TrimGroupId } from "../ship/types.ts";
import { envOf, type World, ours } from "./world.ts";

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
  if (ours(world).crew.manoeuvre) return { ok: false, why: "busy" };
  const trim = ours(world).ship.trim[group];
  if (trim.mode === "aback") return { ok: false, why: "already" };
  trim.mode = "aback";
  return { ok: true };
}

/** Shiver a sail (`on`), or fill it again (from shivering or aback). Refused while a manoeuvre has the yards. */
export function shiver(world: World, group: ShiverGroup, on: boolean): DeckResult {
  if (ours(world).crew.manoeuvre) return { ok: false, why: "busy" };
  const trim = ours(world).ship.trim[group];
  const want = on ? "luff" : "auto";
  if (trim.mode === want) return { ok: false, why: "already" };
  trim.mode = want;
  return { ok: true };
}

/**
 * "Spill the sails": every set sail spilled at once and kept set, to stop her now and decide
 * later (docs/design/working-the-sails.md, section 5). The yards are braced to the wind and the
 * sheets of the fore-and-aft sails eased, as a shivered sail is. Running, a square yard reaches
 * its stops with the sail still full, so the square sails are clewed up into their gear instead,
 * to be set again by "fill the sails". Returns what was done.
 */
export function spill(world: World): DeckResult & { clewed?: string[] } {
  if (ours(world).crew.manoeuvre) return { ok: false, why: "busy" };
  const { ship, cls } = ours(world);
  const set = cls.sails.filter((x) => isSet(ship.sails[x.id]!));
  if (!set.length) return { ok: false, why: "nothing" };
  const env = envOf(world);
  const awa = apparentWind(ship, env.wind, env.current).awa;
  const running = Math.abs(awa) > 180 - cls.rig.squareLimit;
  const toLuff = TRIM_GROUPS.filter((g) => !(running && ["fore", "main", "mizzen"].includes(g)) && ship.trim[g].mode !== "luff");
  const clewed = running ? set.filter((x) => x.kind === "square").map((x) => x.id) : [];
  if (!toLuff.length && !clewed.length) return { ok: false, why: "already" };
  for (const g of toLuff) ship.trim[g].mode = "luff";
  if (clewed.length) {
    const target = sailsInHand(ours(world).crew.sails, ship, cls);
    for (const id of clewed) target[id] = { stage: "gear", reef: target[id]!.reef };
    orderSailWork(ours(world).crew.sails, ship, cls, target, toKnots(env.wind.speed));
    ours(world).spilled = [...new Set([...(ours(world).spilled ?? []), ...clewed])];
  }
  return { ok: true, clewed };
}

/**
 * "Fill the sails": every sail shivered, spilled or aback draws again, and square sails clewed up
 * by a spill on a run are set again from their gear. Returns the trim groups filled and the
 * sails set, or why there was nothing to do.
 */
export function fillAll(world: World): DeckResult & { groups?: TrimGroupId[]; set?: string[] } {
  if (ours(world).crew.manoeuvre) return { ok: false, why: "busy" };
  const { ship, cls } = ours(world);
  const groups = TRIM_GROUPS.filter((g) => ship.trim[g].mode === "luff" || ship.trim[g].mode === "aback");
  const again = (ours(world).spilled ?? []).filter((id) => !ship.sails[id]!.split && !ship.sails[id]!.lost && ship.sails[id]!.stage !== "furled");
  if (!groups.length && !again.length) return { ok: false, why: "already" };
  for (const g of groups) ship.trim[g].mode = "auto";
  if (again.length) {
    const target = sailsInHand(ours(world).crew.sails, ship, cls);
    for (const id of again) target[id] = { stage: "set", reef: target[id]!.reef };
    orderSailWork(ours(world).crew.sails, ship, cls, target, toKnots(envOf(world).wind.speed));
  }
  ours(world).spilled = [];
  return { ok: true, groups, set: again };
}
