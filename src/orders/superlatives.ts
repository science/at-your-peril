/**
 * The period's words for one sail of several (T150, docs/design/strange-sails-lettered.md; the Nile logs: "the
 * headmost of which struck her colours"; Howe's signals; Hall's "the largest of them"; "the chase"): worked out from
 * our book, the sails in sight as last seen, when the order is given.
 *
 * - headmost and sternmost: along their mean course, by the watch's figures; none without a figure.
 * - weathermost and leewardmost: along the wind, from where it blows.
 * - largest and smallest: by her length.
 * - the chase: the sail we are chasing or intercepting.
 *
 * A pick needs two or more to choose from, and the first clear of the second by `CLEAR`, else there is none.
 */
import * as Maths from "../core/maths.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import { isOurBoat } from "./boats.ts";
import type { Known } from "./known.ts";
import { envOf, isOurs, type Vessel, type World } from "./world.ts";

export const SUPERLATIVES = ["headmost", "sternmost", "weathermost", "leewardmost", "largest", "smallest"] as const;
export type Superlative = (typeof SUPERLATIVES)[number];

/** The first must lie this much beyond the second (m) to be picked (ESTIMATE): half a cable. */
export const CLEAR = NAUTICAL_MILE / 20;

/** The sails in our book in sight, not ours. */
export function inSight(world: World, me: Vessel): Known[] {
  return Object.values(me.known?.list ?? {}).filter((k) => {
    const v = world.ships.find((x) => x.id === k.id);
    return !!v && v !== me && k.kind === "vessel" && k.lostAt === undefined && (k.deck || k.masthead) && !isOurBoat(world, k.id) && !isOurs(world, v)
      && !world.convoy?.vessels.some((c) => c.id === k.id && c.state === "taken");
  });
}

/** The sail the word picks out of `among` (default every sail in sight), or null when it picks none clearly. */
export function pickBy(world: World, me: Vessel, word: Superlative, among: Known[] = inSight(world, me), clear = CLEAR): Known | null {
  if (among.length < 2) return null;
  let measure: (k: Known) => number;
  if (word === "headmost" || word === "sternmost") {
    const figured = among.filter((k) => k.figure);
    if (figured.length < among.length) return null;
    const e = figured.reduce((a, k) => a + Maths.sin((k.figure!.course * Math.PI) / 180), 0), n = figured.reduce((a, k) => a + Maths.cos((k.figure!.course * Math.PI) / 180), 0);
    const len = Maths.hypot(e, n);
    if (len < 1e-6) return null;
    measure = (k) => (k.last.x * e + k.last.y * n) / len;
  } else if (word === "weathermost" || word === "leewardmost") {
    const from = (envOf(world).wind.dir * Math.PI) / 180;
    measure = (k) => k.last.x * Maths.sin(from) + k.last.y * Maths.cos(from);
  } else {
    measure = (k) => world.ships.find((v) => v.id === k.id)!.cls.hull.lwl * NAUTICAL_MILE;
  }
  const sign = word === "headmost" || word === "weathermost" || word === "largest" ? 1 : -1;
  const ranked = [...among].sort((a, b) => sign * (measure(b) - measure(a)));
  return sign * (measure(ranked[0]!) - measure(ranked[1]!)) >= clear ? ranked[0]! : null;
}

/** The sail we are chasing or intercepting: "the chase". */
export function theChase(world: World, me: Vessel): string | null {
  const o = me.order;
  return o?.spec.kind === "chase" && o.status === "active" ? o.spec.target : null;
}
