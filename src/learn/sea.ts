/** The sea that a lesson is played on: HMS Pelican, the brig-sloop of the first command, off Plymouth on a clear morning, with her own people aboard. */
import * as Maths from "../core/maths.ts";
import { knots } from "../core/units.ts";
import { PELICAN_PEOPLE } from "../exercise/career.ts";
import { lieTo } from "../exercise/trials.ts";
import type { SeaObject } from "../objects/objects.ts";
import { estimateWeatherliness, issueOrder } from "../orders/orders.ts";
import { createWorld, ours, type World } from "../orders/world.ts";
import { ALBATROSS } from "../ship/classes/albatross.ts";

export interface Sea {
  seed: number;
  heading: number;
  /** Where it blows from (deg), and how hard (kn). */
  wind: number;
  kn: number;
  preset?: string;
  speedKn?: number;
  /** She lies to as he comes on deck. */
  hove?: boolean;
  objects?: SeaObject[];
}

export function seaOf(o: Sea): World {
  const w = createWorld({
    cls: ALBATROSS, name: "Pelican", preset: o.preset ?? "topsails", heading: o.heading, speedKn: o.speedKn ?? 5, wind: { from: o.wind, kn: o.kn }, seed: o.seed,
    weatherliness: estimateWeatherliness(ALBATROSS, "plain sail", o.kn), objects: o.objects ?? [],
  });
  w.people = PELICAN_PEOPLE.map(({ role, name, short, french }) => ({ role, name, short, ...(french ? { french } : {}) }));
  if (o.hove) lieTo(w); else issueOrder(w, { kind: "steer", heading: o.heading });
  return w;
}
/** So many cables from where she begins, on such a bearing. */
export const at = (deg: number, cables: number): { x: number; y: number } => ({ x: Math.round(Maths.sin((deg * Math.PI) / 180) * cables * 185.2), y: Math.round(Maths.cos((deg * Math.PI) / 180) * cables * 185.2) });
export const kn = knots;
export const shipOf = ours;
