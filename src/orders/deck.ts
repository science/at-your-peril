/**
 * Orders given on deck that run alongside the helm order in force, as sail orders do
 * (docs/design/the-hoy.md): shivering a sail, so its yards are braced to the wind and it spills
 * what it would draw, and filling it again. Ranging up alongside another vessel, a ship matched
 * her speed this way ("shivers her sails": Steel, Seamanship, 1794, p. 341).
 */
import { orderSailWork, sailsInHand } from "../crew/sail-handling.ts";
import { norm180 } from "../core/angles.ts";
import { KNOT, toKnots } from "../core/units.ts";
import { apparentWind } from "../sailing/apparent.ts";
import { sailsToTakeIn } from "../sailing/rig-loads.ts";
import { effectiveSailArea, isSet } from "../ship/ship.ts";
import { TRIM_GROUPS, type TrimGroupId } from "../ship/types.ts";
import type { GameEvent } from "./types.ts";
import { envOf, type Vessel, type World, ours } from "./world.ts";

/** The sails the captain may shiver by name: a mast's square sails together, or the spanker. */
export type ShiverGroup = Extract<TrimGroupId, "fore" | "main" | "mizzen" | "spanker">;
export const SHIVER_GROUPS: readonly ShiverGroup[] = ["fore", "main", "mizzen", "spanker"];

export type DeckResult = { ok: true } | { ok: false; why: string };

/** A mast's yards that may be backed by name. */
export type BackGroup = Exclude<ShiverGroup, "spanker">;

/**
 * Yards waiting to be laid aback (docs/design/laying-aback.md, L2): `sails` are coming in first,
 * because with them set a mast would not stand it; or (`instead`) the yards are shivering in
 * place of being backed, because the topmast would not stand even the topsail.
 */
export interface Backing { groups: BackGroup[]; sails: string[]; instead?: boolean }

/** The course on each of these masts, if it is set: hauled up before the mast is backed, as the period did. */
function coursesOf(v: Vessel, groups: readonly BackGroup[]): string[] {
  return v.cls.sails
    .filter((x) => x.kind === "square" && groups.includes(x.trim as BackGroup) && v.cls.sections.find((sec) => sec.id === x.section)!.level === 0 && isSet(v.ship.sails[x.id]!))
    .map((x) => x.id);
}

/** Haul these sails up into their gear, kept ready: "fill the sails" sets them again. */
function haulUp(world: World, ids: readonly string[]): void {
  const v = ours(world);
  if (!ids.length) return;
  const target = sailsInHand(v.crew.sails, v.ship, v.cls);
  for (const id of ids) target[id] = { stage: "gear", reef: target[id]!.reef };
  orderSailWork(v.crew.sails, v.ship, v.cls, target, toKnots(envOf(world).wind.speed));
  v.spilled = [...new Set([...(v.spilled ?? []), ...ids])];
}

/**
 * Back a topsail, or several: the yards braced round until the wind is on the forward side, so
 * they push her astern. With the mizzen topsail backed a faster ship keeps station on a slower one
 * (Totten, Naval Text-Book, 1862: docs/references/boarding-under-way.md). Filled again with
 * `shiver(…, false)`. The mast's course is hauled up.
 *
 * A mast is weaker against a load from ahead (laying-aback.md, L2). Where the sails above the
 * topsail would put one over its limit, they are taken in first (`first`) and the yards backed
 * when they are in (`stepBacking`); where the topmast would not stand even the topsail, the yards
 * are shivered instead (`over`). `atOnce` backs them now, whatever is set.
 */
export function back(world: World, groups: readonly BackGroup[], atOnce = false): DeckResult & { first?: string[]; over?: string[] } {
  const v = ours(world);
  if (v.crew.manoeuvre) return { ok: false, why: "busy" };
  const todo = groups.filter((g) => v.ship.trim[g].mode !== "aback" && (atOnce || !v.backing?.groups.includes(g)));
  if (!todo.length) return { ok: false, why: "already" };
  if (windAbaft(world)) return { ok: false, why: "abaft" }; // braced round, the wind would still be behind them
  const need = atOnce ? { sails: [], over: [] } : sailsToTakeIn(v.cls, v.ship, envOf(world, v.ship), todo);
  haulUp(world, [...coursesOf(v, todo), ...need.sails]);
  if (need.over.length) {
    for (const g of todo) v.ship.trim[g].mode = "luff";
    v.backing = { groups: [...todo], sails: [], instead: true };
    return { ok: true, over: need.over };
  }
  if (need.sails.length) {
    v.backing = { groups: [...todo], sails: need.sails };
    return { ok: true, first: need.sails };
  }
  for (const g of todo) v.ship.trim[g].mode = "aback";
  if (v.backing) notBacking(v, todo);
  return { ok: true };
}

/** The after yards, laid aback to stop her; the rest are spilled. */
const AFTER: readonly BackGroup[] = ["main", "mizzen"];
/** Further off the wind than this no yard will lie aback (the brake of heaving to has the same bound). */
export const ABACK_TWA = 100;
/** Her way is off her: under half a knot. */
const WAY_OFF_KN = 0.5;

/** The wind is too far aft for any yard to lie aback: she must shorten sail to slow, or come to the wind. */
export function windAbaft(world: World): boolean {
  return Math.abs(norm180(envOf(world).wind.dir - ours(world).ship.heading)) > ABACK_TWA;
}

/** What would have to come in before these yards were laid aback, as she is now (`sailsToTakeIn`). */
export function abackNeeds(world: World, groups: readonly BackGroup[]): { sails: string[]; over: string[] } {
  const v = ours(world);
  return sailsToTakeIn(v.cls, v.ship, envOf(world, v.ship), groups.filter((g) => v.ship.trim[g].mode !== "aback"));
}

/**
 * "Lay all aback": the quick stop (laying-aback.md, L4). The main and mizzen yards are laid aback
 * and every other sail spilled. When her way is off her the backed yards are brought to shivering,
 * so that every sail is left spilled and she neither forges ahead nor gathers sternway
 * (`stepStopping`). "Fill the sails" gets her under way again.
 *
 * The after yards are backed as `back` backs them: where a mast would not stand it, the sails above
 * the topsails come in first, and the yards shiver until they are in. With the wind abaft the beam
 * nothing will lie aback (`why: "abaft"`, from `back` as well): she must shorten sail, or round
 * to, which is heaving to.
 */
export function stop(world: World, atOnce = false): DeckResult & { first?: string[]; over?: string[] } {
  const v = ours(world);
  if (v.crew.manoeuvre) return { ok: false, why: "busy" };
  if (v.stopping) return { ok: false, why: "already" };
  if (!v.cls.sails.some((x) => isSet(v.ship.sails[x.id]!))) return { ok: false, why: "nothing" };
  if (windAbaft(world)) return { ok: false, why: "abaft" };
  const r = back(world, AFTER, atOnce);
  for (const g of TRIM_GROUPS) if (!AFTER.includes(g as BackGroup)) v.ship.trim[g].mode = "luff";
  // Waiting for sail to come in, the after yards shiver: she is slowed by that meanwhile.
  if (r.ok && r.first) for (const g of AFTER) if (v.ship.trim[g].mode !== "aback") v.ship.trim[g].mode = "luff";
  v.stopping = true;
  return { ok: true, ...(r.ok && r.first ? { first: r.first } : {}), ...(r.ok && r.over ? { over: r.over } : {}) };
}

/** One step of the quick stop: when her way is off her, the backed yards are brought to shivering and the captain told. */
export function stepStopping(world: World): GameEvent[] {
  const v = ours(world);
  if (!v.stopping) return [];
  const mode = (g: TrimGroupId) => v.ship.trim[g].mode;
  // Given up: a manoeuvre begun, or a sail filled by order.
  if (v.crew.manoeuvre || TRIM_GROUPS.some((g) => mode(g) === "auto" || mode(g) === "hold")) { delete v.stopping; return []; }
  if (v.ship.u > WAY_OFF_KN * KNOT) return [];
  for (const g of AFTER) v.ship.trim[g].mode = "luff";
  v.backing = null;
  delete v.stopping;
  return [{ t: world.t, type: "WayOff", significance: 2 }];
}

/** These yards are no longer waiting to be backed. */
function notBacking(v: Vessel, groups: readonly TrimGroupId[]): void {
  if (!v.backing) return;
  const left = v.backing.groups.filter((g) => !groups.includes(g));
  v.backing = left.length ? { ...v.backing, groups: left } : null;
}

/** One step of the yards waiting to be backed: they are laid aback when the sails that had to come in draw no more. */
export function stepBacking(world: World): GameEvent[] {
  const v = ours(world), b = v.backing;
  if (!b) return [];
  if (v.crew.manoeuvre) { v.backing = null; return []; }
  if (b.instead) {
    // Shivering in place of aback: the matter is over when the captain fills them or backs them.
    if (b.groups.some((g) => v.ship.trim[g].mode !== "luff")) v.backing = null;
    return [];
  }
  if (b.sails.some((id) => effectiveSailArea(v.cls.sails.find((x) => x.id === id)!, v.ship.sails[id]!) > 0)) return [];
  for (const g of b.groups) v.ship.trim[g].mode = "aback";
  v.backing = null;
  return [{ t: world.t, type: "LaidAback", significance: 1, data: { groups: b.groups } }];
}

/** Shiver a sail (`on`), or fill it again (from shivering or aback). Refused while a manoeuvre has the yards. */
export function shiver(world: World, group: ShiverGroup, on: boolean): DeckResult {
  if (ours(world).crew.manoeuvre) return { ok: false, why: "busy" };
  const trim = ours(world).ship.trim[group];
  const want = on ? "luff" : "auto";
  const waiting = ours(world).backing?.groups.includes(group as BackGroup) ?? false;
  if (trim.mode === want && !(waiting && !on)) return { ok: false, why: "already" };
  trim.mode = want;
  notBacking(ours(world), [group]); // a yard filled or shivered by order is no longer waiting to be backed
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
  const env = envOf(world, ship);
  const awa = apparentWind(ship, env.wind, env.current).awa;
  const running = Math.abs(awa) > 180 - cls.rig.squareLimit;
  const toLuff = TRIM_GROUPS.filter((g) => !(running && ["fore", "main", "mizzen"].includes(g)) && ship.trim[g].mode !== "luff");
  const clewed = running ? set.filter((x) => x.kind === "square").map((x) => x.id) : [];
  if (!toLuff.length && !clewed.length) return { ok: false, why: "already" };
  ours(world).backing = null;
  delete ours(world).stopping;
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
  if (!groups.length && !again.length && !ours(world).backing) return { ok: false, why: "already" };
  ours(world).backing = null;
  delete ours(world).stopping;
  for (const g of groups) ship.trim[g].mode = "auto";
  if (again.length) {
    const target = sailsInHand(ours(world).crew.sails, ship, cls);
    for (const id of again) target[id] = { stage: "set", reef: target[id]!.reef };
    orderSailWork(ours(world).crew.sails, ship, cls, target, toKnots(envOf(world).wind.speed));
  }
  ours(world).spilled = [];
  return { ok: true, groups, set: again };
}
