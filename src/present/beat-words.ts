/** The master, asked how to beat up to a place (docs/design/the-chart-instruments.md, T243): the boards that the Tacks tool lays, in words. */
import * as Maths from "../core/maths.ts";
import { compassWords } from "../core/angles.ts";
import { beatTo, type Board, type Boards } from "../core/beating.ts";
import { numberWords } from "../core/words.ts";
import { orderedDistanceWords } from "../orders/bearing-words.ts";
import { ENTRY, ENTRY_NOWHERE, entryUnlaid } from "../orders/channel-entry.ts";
import { reckonedOf } from "../orders/dead-reckoning.ts";
import { orderedPlace } from "../orders/level-orders.ts";
import { ours, type World } from "../orders/world.ts";
import { draughtOf } from "../orders/lighten.ts";
import { believedDepth, UNDER_KEEL } from "../orders/pilotage.ts";
import { beatOf } from "./beat-frame.ts";

/** Nearer than this (m) there is nothing to beat up to. */
const THERE = 100;

export function beatAnswer(world: World, of: string): string {
  if (of === ENTRY && entryUnlaid(world)) return ENTRY_NOWHERE;
  const to = orderedPlace(world, of) ?? world.objects.find((o) => o.id === of) ?? null, by = beatOf(world), at = reckonedOf(world);
  if (!to) return "Beat up to what place, sir? I've nothing of that name on the chart.";
  if (!by) return "I must know the wind first, sir.";
  const d = { x: to.x - at.x, y: to.y - at.y }, name = to.name;
  if (Maths.hypot(d.x, d.y) < THERE) return "We're there, sir, by my reckoning.";
  return beatWords(world, beatTo(by, d), name);
}

/** The boards from where he reckons her to a place; null with no wind to go by. */
export function boardsTo(world: World, to: { x: number; y: number }): Boards | null {
  const by = beatOf(world), at = reckonedOf(world);
  return by && beatTo(by, { x: to.x - at.x, y: to.y - at.y });
}

/** The step along a board in looking at the chart under it (m). */
const LOOK = 50;
/** The first way round that lies all over water enough for her, by the chart and the casts and the tide as it is; null if neither does. The place itself is where he was told to go. */
export function clearWay(world: World, r: Boards): Board[] | null {
  const at = reckonedOf(world), v = ours(world), need = draughtOf(v) + UNDER_KEEL;
  const enough = (x: number, y: number) => believedDepth(world, v, { x: at.x + x, y: at.y + y }).depth >= need;
  return r.ways.find((way) => way.every((b, i) => {
    const from = i ? way[i - 1]!.to : { x: 0, y: 0 }, n = Math.max(1, Math.ceil(Maths.hypot(b.to.x - from.x, b.to.y - from.y) / LOOK));
    for (let k = 0; k <= n; k++) if (!enough(from.x + ((b.to.x - from.x) * k) / n, from.y + ((b.to.y - from.y) * k) / n)) return false;
    return true;
  })) ?? null;
}

/** The boards in words, the way round that keeps clear of shoal water; or that neither does, and what he would do. */
export function beatWords(world: World, r: Boards, name: string): string {
  const by = beatOf(world)!, way = r.lies ? null : clearWay(world, r), [one, two] = way ?? r.ways[0] ?? [];
  if (r.lies) return `She can lie it, sir: there's no need to beat. (make for ${name})`;
  if (!one || !two) return "We'd not get up to it against this set, sir: we'd lose more to the stream than we made.";
  if (!way) return `Not in two boards, sir: whichever we began on, one of them would lay us over the sand. I'd work her up in short boards, and keep her in deep water. (make for ${name})`;
  return `Full and by on the ${one.tack} tack, sir, ${boardWords(one)}; then about, and ${boardWords(two)} on the ${two.tack} tack. That's by the wind as it is${by.when ? "" : " now"}, and says nothing of what we lose in stays. (full and by on the ${one.tack} tack)`;
}

const boardWords = (b: Board) => `${orderedDistanceWords(Math.max(0.05, b.miles))} ${compassWords(b.bearing)}, about ${minutesWords(b.minutes)}`;
const minutesWords = (m: number) => { const n = Math.max(1, m < 10 ? Math.round(m) : Math.round(m / 5) * 5); return n === 1 ? "a minute" : `${numberWords(n)} minutes`; };
