/**
 * What the chart's passages go by (docs/design/the-chart-book.md, 4): how near the wind a vessel lies, what she makes good there, and her speed on each point of
 * sailing, in the wind as the captain has it. Our own by the master's table of her, less what she has lost aloft. Another's by what the officers
 * take her for, which may be wrong: never by what she is. Nothing here is the truth of another ship, and none of it says which way to go.
 */
import { norm360 } from "../core/angles.ts";
import { POINT } from "../core/angles.ts";
import { toKnots } from "../core/units.ts";
import { stationOf } from "../orders/cabin.ts";
import { judgeSail } from "../orders/judgement.ts";
import { tagShown, type Known } from "../orders/known.ts";
import { tableSpeed } from "../orders/objectives.ts";
import { kindWord } from "../orders/stages.ts";
import { ours, type World } from "../orders/world.ts";
import { SHIP_CLASSES } from "../ship/classes/index.ts";
import { planSailArea, presetPlan } from "../ship/ship.ts";
import type { ShipClass, ShipState } from "../ship/types.ts";
import { clockTime } from "./text.ts";

/** One vessel's sailing: angles from the wind in degrees, speeds through the water in knots. */
export interface Craft {
  id: string;
  name: string;
  /** Who says so, of a vessel not our own. */
  by?: string;
  /** She is hurt aloft, and this is how she goes as she is. */
  hurt?: true;
  lies: number; made: number;
  /** From full and by round to before the wind. */
  speeds: [number, number][];
}
export interface SailingFrame { wind: { from: number; kn: number; /** When he last had it; null, he is on deck in it. */ when: string | null }; craft: Craft[]; /** A passage laid off may be ordered to be carried out (the road home with the news, level-3-the-news.md). */ carries?: true }

const HALF_POINT = POINT / 2;
/** Hurt aloft, she lies this much farther from the wind. ESTIMATE. */
const HURT_OFF = HALF_POINT;
/** Less lost than this of her speed is not worth the saying. */
const HURT_FROM = 0.98;

/** What a vessel of each kind is taken to sail as: a class of ours that we have the figures of. A kind not here the officers will not answer for. */
export const SAILS_AS: Readonly<Record<string, string>> = {
  frigate: "thames", "ship-sloop": "albatross", "brig-sloop": "albatross", corvette: "brig-corvette", "brig-corvette": "brig-corvette", "gun-brig": "gun-brig", lugger: "lugger", "chasse-marée": "chasse-maree",
  // The game has no cutter of eighty tons: a lugger of that size, a little closer to the wind (`toldOf`). ESTIMATE.
  "mail cutter": "lugger", "privateer cutter": "lugger",
  "merchant brig": "gun-brig", coaster: "chasse-maree", merchantman: "gun-brig",
};
/** How near each lies and what she makes good (deg), by her trials in sixteen knots (`estimateWeatherliness`, which takes too long to be asked in play). */
export const LIES: Readonly<Record<string, readonly [number, number]>> = {
  thames: [61.875, 66.2], albatross: [67.5, 71.1], "brig-corvette": [67.5, 70.7], "gun-brig": [67.5, 71.9], lugger: [50.625, 58.2], "chasse-maree": [56.25, 63.5],
};

/** Her speed at an angle under the sail the master would carry there (kn); null where there is no figure. */
function speedAt(cls: ShipClass, kn: number, twa: number, closeHauledTwa: number): { kn: number; preset: string } | null {
  const preset = judgeSail(cls, { windKn: kn, twa, closeHauledTwa }).preset, v = tableSpeed(cls, preset, kn, twa);
  return v === null ? null : { kn: v, preset };
}

/** What is left of her speed by the canvas she has lost: its push grows with the canvas, and the water's hold on her as the square of her speed. ESTIMATE. */
function leftAloft(ship: ShipState, cls: ShipClass, preset: string): number {
  const plan = presetPlan(cls, preset);
  let whole = 0, left = 0;
  for (const s of cls.sails) { const area = planSailArea(s, plan[s.id]!), now = ship.sails[s.id]; whole += area; if (now && !now.lost && !now.split) left += area * (1 - (now.holes ?? 0)); }
  return whole ? Math.sqrt(left / whole) : 1;
}

/** The share of her speed across the wind that is left to a vessel by what she has lost aloft, in a wind of so many knots (1, whole). */
export function speedLeft(v: { cls: ShipClass; ship: ShipState; crew: { weatherliness: { closeHauledTwa: number } } }, kn: number): number {
  const at = speedAt(v.cls, kn, 90, v.crew.weatherliness.closeHauledTwa);
  return at ? leftAloft(v.ship, v.cls, at.preset) : 1;
}

/** Her speeds from full and by to before the wind, a point of the compass apart. */
function speedsOf(cls: ShipClass, kn: number, lies: number, said: (v: number, preset: string) => number): [number, number][] {
  const out: [number, number][] = [];
  for (let twa = lies; ; twa = Math.min(180, (Math.floor(twa / POINT + 1e-6) + 1) * POINT)) {
    const s = speedAt(cls, kn, twa, lies);
    if (s) out.push([twa, said(s.kn, s.preset)]);
    if (twa >= 180) return out;
  }
}

/** Her kind as our officers have it: by her look once her force is made out or she is known, else as they have judged her; null while they have said nothing. */
function takenFor(k: Known, cls: ShipClass): { kind: string; sure: boolean } | null {
  if (k.named || k.made?.force !== undefined) return { kind: kindWord(cls), sure: true };
  return k.judged ? { kind: k.judged.cls, sure: false } : null;
}

const article = (w: string) => (/^[aeiou]/i.test(w) ? "an" : "a");

function another(id: string, name: string, kind: string, by: string, kn: number, closer = 0, left = 1): Craft | null {
  const cls = SHIP_CLASSES.find((c) => c.id === SAILS_AS[kind]), lies = cls && LIES[cls.id];
  if (!cls || !lies) return null;
  const half = (x: number) => Math.round(x / HALF_POINT) * HALF_POINT, hurt = left < HURT_FROM, near = lies[0] - closer + (hurt ? HURT_OFF : 0);
  return { id, name, ...(hurt ? { hurt: true as const } : {}), by: `${by}: ${article(kind)} ${kind}`, lies: near, made: Math.max(near, half(lies[1]) - closer + (hurt ? HURT_OFF : 0)), speeds: speedsOf(cls, kn, lies[0], (v) => Math.max(0.5, Math.round(v * left * 2) / 2)).filter(([a], i) => !i || a > near).map(([a, v], i): [number, number] => [i ? a : near, v]) };
}

/** Every vessel that a passage can be laid off for, our own first. */
export function craftOf(world: World, wind: { kn: number }): Craft[] {
  const v = ours(world), w = v.crew.weatherliness;
  let hurt = false;
  if (speedLeft(v, wind.kn) < HURT_FROM) hurt = true;
  const off = hurt ? HURT_OFF : 0;
  const own: Craft = {
    id: "ship", name: v.ship.name, ...(hurt ? { hurt: true as const } : {}), lies: w.closeHauledTwa + off, made: Math.round((w.madeGoodTwa + off) * 10) / 10,
    speeds: speedsOf(v.cls, wind.kn, w.closeHauledTwa + off, (kn, preset) => Math.round(kn * (hurt ? leftAloft(v.ship, v.cls, preset) : 1) * 10) / 10),
  };
  const others = Object.values(v.known?.list ?? {}).flatMap((k) => {
    const her = k.kind === "vessel" ? world.ships.find((s) => s.id === k.id) : undefined, as = her && takenFor(k, her.cls);
    if (!her || !as) return [];
    const tag = tagShown(k), c = another(k.id, k.named ? `the ${her.ship.name}` : `the ${as.kind}${tag ? ` ${tag}` : ""}`, as.kind, as.sure ? "by what can be seen of her" : "by the officers' judgement of her", wind.kn);
    return c ? [c] : [];
  });
  const told = (world.toldOf ?? []).flatMap((o) => another(o.id, o.name, o.kind, `by what ${o.by} says of her`, wind.kn, o.closer, o.left) ?? []);
  return [own, ...others, ...told];
}

/** Our own ship alone, and whole, where there is no world to ask of her: at the chart of the bay, in the wind of the day (src/cli/week-flow.ts). */
export function sailingOf(cls: ShipClass, name: string, wind: { from: number; kn: number }): SailingFrame {
  const [lies, made] = LIES[cls.id]!;
  return { wind: { ...wind, when: null }, craft: [{ id: "ship", name, lies, made: Math.round(made * 10) / 10, speeds: speedsOf(cls, wind.kn, lies, (kn) => Math.round(kn * 10) / 10) }] };
}

/** The same with the wind as the captain has it: on deck what he feels, below as he last had it. Null where there is no book, or while the wind is not known. */
export function sailingFrame(world: World): SailingFrame | null {
  const st = stationOf(world), below = st.at === "below", had = below ? st.wind : { from: world.wind.meanDir, kn: toKnots(world.wind.meanSpeed), t: null };
  if (!had || world.wounded) return null;
  const wind = { from: norm360(Math.round(had.from / HALF_POINT) * HALF_POINT), kn: Math.round(had.kn) };
  return { wind: { ...wind, when: had.t === null ? null : clockTime(had.t) }, craft: craftOf(world, wind), ...(world.road ? { carries: true as const } : {}) };
}
