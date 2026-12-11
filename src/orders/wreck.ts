/**
 * The wreck of a fallen mast (docs/design/the-wreck.md): a lower mast, topmast or bowsprit lost for
 * real goes over the side, still fast to her by its rigging, and drags in the water (a drag over the
 * side, `ShipState.dragging`, which the sailing step reads) until the boatswain's party has cut it
 * away with axes.
 *
 * - **Real only:** carried away by the wind, or shot away when the level's damage is real. A mast
 *   the umpires rule away is notional, and leaves nothing in the water.
 * - **To leeward,** the side she heels to (by the wind's side when she lies upright); the bowsprit's
 *   under her bows. It lies aft from its mast, along her side.
 * - **Its drag** is a share of the canvas lost with it, wet and in the water, and a little for each
 *   spar, as a flat plate (ESTIMATES).
 * - **Cut away** at once, unasked, by a party drawn off the sail trimmers at quarters (the watch
 *   otherwise, `parties.ts`): a topmast's wreck in 5 minutes, a lower mast's in 10, longer with fewer
 *   men (ESTIMATES).
 * - **It masks the guns** of its side that it lies across (`maskedByWreck`).
 *
 * No chance is drawn. A fallen topgallant mast hangs in the rigging and drags nothing.
 */
import { mastSections } from "../ballistics/strike.ts";
import { norm180 } from "../core/angles.ts";
import { mastStation } from "../ship/ship.ts";
import type { MastId } from "../ship/types.ts";
import { noticed } from "./findings.ts";
import type { Seen } from "./officers.ts";
import { drawParty, drawSurplus, partyMen, partyOf, releaseParty } from "./parties.ts";
import { atQuarters } from "./quarters.ts";
import { rulingsOf } from "./rulings.ts";
import { sparesOf } from "../crew/bending.ts";
import { isSet } from "../ship/ship.ts";
import { ours, type GameEvent, type Vessel, type World } from "./world.ts";

export interface Wreck {
  id: string;
  mast: MastId;
  /** The sections that went, from the lowest. */
  sections: string[];
  /** The side it lies on; "ahead" for the bowsprit's. */
  side: "starboard" | "larboard" | "ahead";
  /** Its fore and aft extent along her (m, forward of midships): from `aft` to `fore`. */
  aft: number;
  fore: number;
  since: number;
  /** When the boatswain's party will have it cut away (s). */
  clearAt: number;
  /** Whether her people have been told it is over the side. */
  told?: boolean;
  /** Being got aboard by order, in place of cut away (the-convoy-orders.md, 12): `clearAt` is when it is aboard. */
  saving?: true;
  /** When it last stove a plank in a seaway (12b). */
  pounded?: number;
}

/** The share of the lost canvas that drags as a plate in the water (ESTIMATE). */
export const WRECK_SHARE = 0.05;
/** A flat plate's drag coefficient, broadside to the flow. */
const PLATE_CD = 1.2;
/** Each spar's own drag area in the water, its yards with it (m², ESTIMATE). */
const SPAR_AREA = 2;
/** The men of the boatswain's party, and how long they take to cut away a topmast's wreck and a lower mast's (s): ESTIMATES. */
export const CUT_MEN = 12;
export const CUT_AWAY_S = { top: 300, lower: 600 } as const;
/** Getting a topmast's wreck aboard, and a lower mast's or the bowsprit's (s; "an hour or more": ESTIMATES). */
export const SAVE_S = { top: 3600, lower: 5400 } as const;
/** In a seaway of this (m) or more, a wreck alongside stoves a plank near her waterline every POUND_S (s; ESTIMATES). */
export const POUND_SEA = 2, POUND_S = 240;
/** The hole it stoves: its height above the water (m) and its breadth (m; ESTIMATES). */
const POUND_HOLE = { z: -0.3, d: 0.2 };

/** How far forward of its mast a wreck lies across the ports (m): its tops and yards (ESTIMATE). */
const FORE_OF_MAST = 3;
/** Heel this far either way (deg) decides her lee side; nearer upright, the wind's side does. */
const HEELED = 2;

/** The wrecks over her side now. */
export const wrecksOf = (v: Vessel): Wreck[] => v.wrecks ?? [];

/**
 * The sections just lost go over the side, unless they hang in the rigging (a topgallant mast) or
 * were ruled away by the umpires (the caller says which: `real`).
 */
export function overTheSide(world: World, v: Vessel, sections: string[], real: boolean): Wreck | null {
  if (!real || !sections.length) return null;
  const cls = v.cls, ship = v.ship;
  const secs = sections.map((id) => cls.sections.find((s) => s.id === id)!).filter(Boolean).sort((a, b) => a.level - b.level);
  const lowest = secs[0];
  if (!lowest || (lowest.mast !== "bowsprit" && lowest.level >= 2)) return null;
  const mast = lowest.mast;
  const half = cls.hull.lwl / 2;
  const canvas = cls.sails.filter((s) => sections.includes(s.section)).reduce((a, s) => a + s.area, 0);
  const cdA = PLATE_CD * (WRECK_SHARE * canvas + SPAR_AREA * secs.length);
  let side: Wreck["side"], aft: number, fore: number, y: number, x: number;
  if (mast === "bowsprit") {
    side = "ahead"; aft = half; fore = half + 0.2 * cls.hull.lwl; x = fore; y = 0;
  } else {
    const spans = mastSections(cls).filter((s) => sections.includes(s.id));
    const length = spans.length ? Math.max(...spans.map((s) => s.z1)) - Math.min(...spans.map((s) => s.z0)) : 0.3 * cls.hull.lwl;
    const at = mastStation(cls, mast);
    const lee = Math.abs(ship.heel) >= HEELED ? Math.sign(ship.heel) : norm180(world.wind.meanDir - ship.heading) > 0 ? -1 : 1;
    side = lee > 0 ? "starboard" : "larboard";
    fore = at + FORE_OF_MAST; aft = Math.max(-half, at - length);
    x = (at + aft) / 2; y = lee * cls.hull.beam / 2;
  }
  const id = `${mast}-${Math.round(world.t * 2)}`;
  const party = drawParty(world, v, `wreck:${id}`, CUT_MEN, "trimmers");
  const men = party.ok ? party.men : 1;
  const base = lowest.level === 0 && mast !== "bowsprit" ? CUT_AWAY_S.lower : CUT_AWAY_S.top;
  const wreck: Wreck = { id, mast, sections: secs.map((s) => s.id), side, aft, fore, since: world.t, clearAt: world.t + base * (CUT_MEN / Math.max(1, Math.min(CUT_MEN, men))) };
  (v.wrecks ??= []).push(wreck);
  (ship.dragging ??= []).push({ id, x, y, cdA });
  return wreck;
}

/** Each step: a wreck newly over the side is told; one whose time has come is cut away (or got aboard), and its party goes back. */
export function stepWrecks(world: World, v: Vessel): GameEvent[] {
  if (!v.wrecks?.length) return [];
  const out: GameEvent[] = [];
  for (const w of [...v.wrecks]) {
    if (!w.told) {
      w.told = true;
      out.push({ t: world.t, type: "WreckOverSide", significance: 3, data: { vessel: v.id, mast: w.mast, section: w.sections[0], side: w.side } });
    }
    // In a seaway the butt of the spar pounds her side (the-wreck.md; the-convoy-orders.md, 12b).
    if (world.sea.waveHeight >= POUND_SEA && w.side !== "ahead" && world.t + 1e-9 >= (w.pounded ?? w.since) + POUND_S) {
      w.pounded = world.t;
      const r = rulingsOf(v);
      r.real = true;
      (r.holes ??= []).push({ z: POUND_HOLE.z, side: w.side, d: POUND_HOLE.d, at: world.t });
      out.push({ t: world.t, type: "WreckPounding", significance: 2, data: { vessel: v.id, mast: w.mast, side: w.side } });
    }
    if (world.t + 1e-9 < w.clearAt) continue;
    v.wrecks.splice(v.wrecks.indexOf(w), 1);
    v.ship.dragging = (v.ship.dragging ?? []).filter((d) => d.id !== w.id);
    if (!v.ship.dragging.length) delete v.ship.dragging;
    releaseParty(v, `wreck:${w.id}`);
    if (w.saving) {
      // Aboard: the spars on the booms, the sails that came with them in the sail room.
      const sails = v.cls.sails.filter((s) => w.sections.includes(s.section));
      for (const s of sails) (v.ship.locker ??= {})[s.id] = sparesOf(v.cls, v.ship, s.id) + 1;
      (v.spars ??= []).push(...w.sections);
      out.push({ t: world.t, type: "WreckSaved", significance: 1, data: { vessel: v.id, mast: w.mast, section: w.sections[0], sails: sails.map((s) => s.name) } });
      continue;
    }
    out.push({ t: world.t, type: "WreckCutAway", significance: 1, data: { vessel: v.id, mast: w.mast, side: w.side } });
  }
  if (!v.wrecks.length) delete v.wrecks;
  return out;
}

export type WreckOrder = { ok: true; how: "save" | "cut"; men: number; seconds: number } | { ok: false; why: "no wreck" | "no men" };

/** A wreck's own time to cut away, or to get aboard. */
function wreckSeconds(v: Vessel, w: Wreck, save: boolean): number {
  const lower = w.mast !== "bowsprit" && (v.cls.sections.find((s) => s.id === w.sections[0])?.level ?? 1) === 0;
  return save ? (lower || w.mast === "bowsprit" ? SAVE_S.lower : SAVE_S.top) : lower ? CUT_AWAY_S.lower : CUT_AWAY_S.top;
}

/**
 * The captain's orders for the wreck (the-convoy-orders.md, 12): "save the wreck" has the boatswain's party
 * get its spars and sails aboard in place of cutting it away (it drags the while); "cut away the wreck"
 * sends as many hands again to cut it away the sooner, and ends any saving. The hands to spare first at
 * quarters, then the sail trimmers; not at quarters, the watch.
 */
export function orderWreck(world: World, v: Vessel, how: "save" | "cut"): WreckOrder {
  const wrecks = wrecksOf(v);
  if (!wrecks.length) return { ok: false, why: "no wreck" };
  let men = 0, seconds = 0;
  for (const w of wrecks) {
    const id = `wreck:${w.id}`;
    if (how === "save") {
      w.saving = true;
      w.clearAt = world.t + wreckSeconds(v, w, true);
    } else {
      if (w.saving) { delete w.saving; w.clearAt = world.t + wreckSeconds(v, w, false); }
      const had = Math.max(1, partyMen(partyOf(v, id)));
      const spare = atQuarters(world, v) ? drawSurplus(world, v, id, CUT_MEN) : 0;
      const rest = CUT_MEN - spare, more = rest > 0 ? drawParty(world, v, id, rest, atQuarters(world, v) ? "trimmers" : "watch") : null;
      const got = spare + (more?.ok ? more.men : 0);
      men += got;
      w.clearAt = world.t + (w.clearAt - world.t) * had / (had + got);
    }
    seconds = Math.max(seconds, w.clearAt - world.t);
  }
  if (how === "cut" && !men) return { ok: false, why: "no men" };
  return { ok: true, how, men, seconds };
}

/** Whether a wreck lies across the port of a gun of this side at this station (m forward of midships). */
export function maskedByWreck(v: Vessel, side: "starboard" | "larboard", x: number): boolean {
  return wrecksOf(v).some((w) => w.side === side && x >= w.aft && x <= w.fore);
}

/**
 * The master on a mast whose stay is gone (the-wreck.md, model 6): until the preventer is set up it
 * stands on its shrouds alone, and he asks to take in its light sails (its topgallant mast's) to ease it.
 */
export function stayChecks(world: World): Seen[] {
  const v = ours(world), un = v.ship.unstayed;
  if (!un) return [];
  const out: Seen[] = [];
  for (const mast of Object.keys(un) as MastId[]) {
    const light = v.cls.sails.filter((s) => s.mast === mast && !s.studding && (v.cls.sections.find((x) => x.id === s.section)?.level ?? 0) >= 2 && isSet(v.ship.sails[s.id]!));
    if (!light.length) continue;
    const names = light.map((s) => s.name);
    out.push(noticed("stay-gone", { facts: { mast }, matter: mast, proposal: { kind: "handle-sail", work: "clew-up", sails: light.map((s) => s.id), name: `the ${names.join(" and ")}` } }));
  }
  return out;
}
