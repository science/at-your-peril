/**
 * The quarter bill (docs/design/gunnery.md, model 1; docs/design/ships-company.md, section 1): where
 * every man of the ship's company goes when she beats to quarters. A list of groups with their sizes,
 * not individual men.
 *
 * - **Gun crews:** one for each pair of guns, one on either side of the deck, because one crew fought
 *   both ("the 2d captain of each gun became acting captain of the opposite piece", Douglas, of the
 *   Shannon). Its size is the gun's kind's crew, the powder-man included.
 * - **Marines** and **officers and idlers** (the officers, the warrant officers and their mates at
 *   their own stations, the surgeon's people, the servants and boys): fixed shares of the complement,
 *   ESTIMATES (about 40 and 30 in a 36 of 264).
 * - **Sail trimmers:** the rest, at the braces, the sheets and the helm. In action the boarders and
 *   more sail trimmers were drawn from the gun crews' ablest men (Douglas), which a later step uses.
 */
import { GUN_KINDS } from "../ship/guns.ts";
import type { ShipClass } from "../ship/types.ts";

export type GroupKind = "gun-crew" | "sail-trimmers" | "marines" | "officers";

export interface QuarterGroup {
  /** A gun crew is named for its deck and its guns' number ("upper-5"). */
  id: string;
  kind: GroupKind;
  men: number;
  /** A gun crew's guns, larboard first. */
  guns?: string[];
}

export interface QuarterBill {
  groups: QuarterGroup[];
  /** The crew of each gun, by the gun's id. */
  crewOf: Record<string, string>;
}

/** ESTIMATES: the marines' and the officers' and idlers' shares of the complement. */
const MARINES = 0.15;
const OFFICERS = 0.115;

/** A class's quarter bill, made once and frozen, for reading (T16): what every ship of the class shares. */
export function billFor(cls: ShipClass): QuarterBill {
  let bill = BILLS.get(cls);
  if (!bill) BILLS.set(cls, bill = frozenBill(quarterBill(cls)));
  return bill;
}

const BILLS = new WeakMap<ShipClass, QuarterBill>();

function frozenBill(bill: QuarterBill): QuarterBill {
  for (const g of bill.groups) { if (g.guns) Object.freeze(g.guns); Object.freeze(g); }
  Object.freeze(bill.groups);
  Object.freeze(bill.crewOf);
  return Object.freeze(bill);
}

export function quarterBill(cls: ShipClass): QuarterBill {
  const groups: QuarterGroup[] = [];
  const crewOf: Record<string, string> = {};
  for (const gun of cls.armament ?? []) {
    const id = `${gun.deck}-${gun.number}`;
    let crew = groups.find((g) => g.id === id);
    if (!crew) groups.push((crew = { id, kind: "gun-crew", men: GUN_KINDS[gun.kind]!.crew, guns: [] }));
    crew.guns!.push(gun.id);
    crew.guns!.sort();
    crewOf[gun.id] = id;
  }
  const atGuns = groups.reduce((n, g) => n + g.men, 0);
  const armed = !!cls.armament?.length;
  const marines = armed ? Math.round(MARINES * cls.complement) : 0;
  const officers = Math.max(1, Math.round(OFFICERS * cls.complement));
  const trimmers = cls.complement - atGuns - marines - officers;
  if (trimmers < 0) throw new Error(`${cls.name}: the quarter bill wants more men than her complement`);
  if (marines) groups.push({ id: "marines", kind: "marines", men: marines });
  groups.push({ id: "officers", kind: "officers", men: officers }, { id: "sail-trimmers", kind: "sail-trimmers", men: trimmers });
  return { groups, crewOf };
}
