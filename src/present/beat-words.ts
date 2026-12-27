/** The master, asked how to beat up to a place (docs/design/the-chart-instruments.md, T243): the boards that the Tacks tool lays, in words. */
import { compassWords } from "../core/angles.ts";
import { beatTo, type Board } from "../core/beating.ts";
import { numberWords } from "../core/words.ts";
import { orderedDistanceWords } from "../orders/bearing-words.ts";
import { ENTRY, ENTRY_NOWHERE, entryUnlaid } from "../orders/channel-entry.ts";
import { reckonedOf } from "../orders/dead-reckoning.ts";
import { orderedPlace } from "../orders/level-orders.ts";
import type { World } from "../orders/world.ts";
import { beatOf } from "./beat-frame.ts";

/** Nearer than this (m) there is nothing to beat up to. */
const THERE = 100;

export function beatAnswer(world: World, of: string): string {
  if (of === ENTRY && entryUnlaid(world)) return ENTRY_NOWHERE;
  const to = orderedPlace(world, of) ?? world.objects.find((o) => o.id === of) ?? null, by = beatOf(world), at = reckonedOf(world);
  if (!to) return "Beat up to what place, sir? I've nothing of that name on the chart.";
  if (!by) return "I must know the wind first, sir.";
  const d = { x: to.x - at.x, y: to.y - at.y }, name = to.name;
  if (Math.hypot(d.x, d.y) < THERE) return "We're there, sir, by my reckoning.";
  const r = beatTo(by, d), [one, two] = r.ways[0] ?? [];
  if (r.lies) return `She can lie it, sir: there's no need to beat. (make for ${name})`;
  if (!one || !two) return "We'd not get up to it against this set, sir: we'd lose more to the stream than we made.";
  return `Full and by on the ${one.tack} tack, sir, ${boardWords(one)}; then about, and ${boardWords(two)} on the ${two.tack} tack. That's by the wind as it is${by.when ? "" : " now"}, and says nothing of what we lose in stays. (full and by on the ${one.tack} tack)`;
}

const boardWords = (b: Board) => `${orderedDistanceWords(Math.max(0.05, b.miles))} ${compassWords(b.bearing)}, about ${minutesWords(b.minutes)}`;
const minutesWords = (m: number) => { const n = Math.max(1, m < 10 ? Math.round(m) : Math.round(m / 5) * 5); return n === 1 ? "a minute" : `${numberWords(n)} minutes`; };
