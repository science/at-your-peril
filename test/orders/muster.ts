/** Every man of a ship's company found: at his station, in a party, or struck (T297). For a property held over whole fights. */
import { expect } from "vitest";
import { billFor } from "../../src/crew/quarter-bill.ts";
import { GUN_CREWS, MADE_UP, menAt } from "../../src/orders/parties.ts";
import { menOut } from "../../src/orders/rulings.ts";
import type { Vessel, World } from "../../src/orders/world.ts";

export interface Muster { stations: number; parties: number; out: number; killed: number; wounded: number; company: number }

/** Where her men are now. The hands put into gun crews are counted at the guns, and those of the watch at work are at no station of the quarter bill's. */
export function musterOf(v: Vessel): Muster {
  const stations = billFor(v.cls).groups.reduce((n, g) => n + menAt(v, g.id), 0);
  const parties = (v.parties ?? []).filter((p) => p.id !== GUN_CREWS && p.id !== MADE_UP)
    .reduce((n, p) => n + Object.entries(p.from).reduce((s, [id, x]) => s + (id === "watch" ? 0 : x), 0), 0);
  return { stations, parties, out: menOut(v), killed: v.rulings?.killed ?? 0, wounded: v.rulings?.wounded ?? 0, company: v.cls.complement };
}

/** What is wrong with a ship's muster, or null: her men and the killed and wounded must be the company she began with. */
export function musterWrong(w: World, v: Vessel): string | null {
  const m = musterOf(v), fit = m.stations + m.parties;
  if (fit + m.out !== m.company) return `${v.id} at ${w.t}: ${fit} fit (${m.stations} at stations, ${m.parties} in parties) and ${m.out} struck are not ${m.company}`;
  if (w.damage === "real" && m.killed + m.wounded !== m.out) return `${v.id} at ${w.t}: ${m.killed} killed and ${m.wounded} wounded, and ${m.out} struck`;
  return null;
}

export const expectOneCompany = (w: World): void => { for (const v of w.ships) expect(musterWrong(w, v)).toBeNull(); };
