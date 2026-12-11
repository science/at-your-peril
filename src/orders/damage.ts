/**
 * Real damage (docs/design/real-damage.md): what is known of the harm a ship has taken, and when. With
 * the world's damage "real" no umpire speaks. Each ruling (rulings.ts) becomes findings, each told by the
 * officer whose matter it is when he would know it:
 * - seen from the quarterdeck, told at once (SEEN_S): sails holed or shot away and a mast shot away (the
 *   master), braces, sheets and stays cut (the boatswain), the wheel (the master), a gun dismounted in the
 *   captain's sight (the first lieutenant);
 * - a gun dismounted out of his sight: the lieutenant of that deck sends a messenger (MESSENGER_S);
 * - shot below the water and a mast wounded but standing: the carpenter, on his rounds (CARPENTER_S).
 * Men put out of action are the surgeon's count and the first lieutenant's word (step 3), not told here.
 * The harm itself acts at once, whatever is known of it (rulings.ts `enforce`).
 */
import type { ShipClass } from "../ship/types.ts";
import type { GameEvent, Vessel, World } from "./world.ts";
import type { Ruling, Rulings } from "./rulings.ts";

/** Seen from the quarterdeck: told within this (s), a broadside's harm together. */
export const SEEN_S = 5;
/** A gun out of the captain's sight: the deck's lieutenant sends a midshipman aft (s; 30 to 90 s, ESTIMATE: docs/references/damage-reports.md, section 1). */
export const MESSENGER_S = 60;
/** Found by the carpenter on his rounds of the wings: shot holes, a wounded mast (s; 2 to 5 minutes a hole, ESTIMATE: damage-reports.md, section 2). */
export const CARPENTER_S = 180;
/** Findings for one officer coming due within this of the first are told with it (s). */
const GATHER_S = 5;

/** The quarterdeck and forecastle reach this far (m) beyond their foremost and aftmost guns (ESTIMATE). */
const CASTLE_PAD = 2;

/** The stretches of her length (m forward of midships) that the quarterdeck and forecastle cover; all of her if she has neither. */
export function castles(cls: ShipClass): [number, number][] {
  const half = cls.hull.lwl / 2, arm = cls.armament ?? [];
  const xs = (d: string) => arm.filter((g) => g.deck === d).map((g) => g.x);
  const qd = xs("quarterdeck"), fc = xs("forecastle");
  if (!qd.length && !fc.length) return [[-half, half]];
  const out: [number, number][] = [];
  if (qd.length) out.push([-half, Math.max(...qd) + CASTLE_PAD]);
  if (fc.length) out.push([Math.min(...fc) - CASTLE_PAD, half]);
  return out;
}

/**
 * Whether the captain on his quarterdeck sees this gun: every gun on the quarterdeck and forecastle, and
 * every gun of a flush-decked vessel (a brig-sloop: all on the open deck); of a frigate's upper deck, only
 * those in the open waist, not those under the quarterdeck and forecastle.
 */
export function gunInSight(cls: ShipClass, id: string): boolean {
  const g = cls.armament?.find((x) => x.id === id);
  if (!g) return false;
  if (g.deck !== "upper") return true;
  const arm = cls.armament ?? [];
  if (!arm.some((x) => x.deck === "quarterdeck" || x.deck === "forecastle")) return true;
  return !castles(cls).some(([a, b]) => g.x >= a && g.x <= b);
}

/** Who tells a finding. */
export type FindingBy = "master" | "boatswain" | "first-lieutenant" | "deck-lieutenant" | "carpenter";

export interface Finding {
  what: "sail" | "braces" | "stay" | "wheel" | "gun" | "leak" | "mast";
  by: FindingBy;
  /** How long after the harm it is told (s). */
  after: number;
  /** When it is told (s), once noted. */
  due?: number;
  sail?: string;
  away?: boolean;
  group?: string;
  mast?: string;
  gun?: string;
}

/** The findings of these rulings on a ship of this class, in order. */
export function findingsOf(cls: ShipClass, rulings: readonly Ruling[]): Finding[] {
  const out: Finding[] = [];
  for (const r of rulings) {
    if (r.kind === "sail" && r.sail) out.push({ what: "sail", by: "master", after: SEEN_S, sail: r.sail, away: !!r.away });
    if (r.cut) out.push({ what: "braces", by: "boatswain", after: SEEN_S, group: r.cut });
    if (r.stay) out.push({ what: "stay", by: "boatswain", after: SEEN_S, mast: r.stay });
    if (r.wheel) out.push({ what: "wheel", by: "master", after: SEEN_S });
    for (const g of r.guns ?? (r.gun ? [r.gun] : [])) {
      out.push(gunInSight(cls, g) ? { what: "gun", by: "first-lieutenant", after: SEEN_S, gun: g } : { what: "gun", by: "deck-lieutenant", after: MESSENGER_S, gun: g });
    }
    if (r.leak) out.push({ what: "leak", by: "carpenter", after: CARPENTER_S });
    if (r.kind === "mast" && r.mast) out.push(r.away ? { what: "mast", by: "master", after: SEEN_S, mast: r.mast, away: true } : { what: "mast", by: "carpenter", after: CARPENTER_S, mast: r.mast, away: false });
  }
  return out;
}

/** The rulings just made on her, noted as findings to be told. */
export function noteFindings(world: World, v: Vessel, rulings: readonly Ruling[]): void {
  const r = (v.rulings ??= { out: {}, dismounted: [], cut: [], leaks: 0, log: [], touched: { sails: [], sections: [] } }) as Rulings;
  for (const f of findingsOf(v.cls, rulings)) (r.found ??= []).push({ ...f, due: world.t + f.after });
}

/**
 * The findings come due on her, told: one report for each officer, gathering his findings due within
 * GATHER_S of his first, in the order the officers first have something to say.
 */
export function tellFindings(world: World, v: Vessel): GameEvent[] {
  const r = v.rulings;
  if (!r?.found?.length) return [];
  const firstDue = new Map<FindingBy, number>();
  for (const f of r.found) if (f.due! <= world.t + 1e-9 && !firstDue.has(f.by)) firstDue.set(f.by, f.due!);
  if (!firstDue.size) return [];
  const told: GameEvent[] = [];
  for (const [by, due] of firstDue) {
    const items: Finding[] = r.found.filter((f: Finding) => f.by === by && f.due! <= due + GATHER_S + 1e-9);
    r.found = r.found.filter((f: Finding) => !items.includes(f));
    const heavy = items.some((f) => f.what === "wheel" || f.what === "gun" || (f.what === "mast" && f.away));
    told.push({ t: world.t, type: "DamageReported", significance: heavy ? 2 : 1, data: { on: v.id, name: v.ship.name, by, items: items.map(({ due: _d, after: _a, by: _b, ...rest }) => rest) } });
  }
  return told;
}
