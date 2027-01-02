/**
 * A harbour looked into from the sea (docs/design/the-captain-aloft.md, 6; T312): HMS Pelican hove to in the forenoon off Bréhat, or any other harbour of the bay, out of the reach of its guns, and the captain to see for
 * himself what is there. A level by name, `look-in` and `look-in-<harbour>`, in no menu; and the same look from a morning of mission 2's week, with what the week has there.
 */
import { chartedDepth, tideHeight, type Coast } from "../coast/coast.ts";
import { place } from "../coast/places.ts";
import { norm360 } from "../core/angles.ts";
import { Rng } from "../core/rng.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import { bearingTo } from "../core/relative.ts";
import { PELICAN_PEOPLE, pilotOf, type Career } from "../exercise/career.ts";
import { roused, turnedOut, type LookPlayed } from "../exercise/week-day.ts";
import { harbourLook, LOOK_PLACES, type LookContents } from "../exercise/look-places.ts";
import { mastsOnly } from "../orders/harbour-look.ts";
import { dayEpoch, MEAN_FROM, TWO_POINTS } from "../exercise/week.ts";
import { DISTRICTS } from "../exercise/week-bay.ts";
import { createAlarm } from "../orders/alarm.ts";
import { tackleOf } from "../orders/anchors.ts";
import { placeBattery } from "../orders/battery.ts";
import { knownPoint } from "../orders/dead-reckoning.ts";
import { createOfficers } from "../orders/officers.ts";
import { estimateWeatherliness, issueOrder } from "../orders/orders.ts";
import { shipPilot } from "../orders/pilot-aboard.ts";
import { createWorld, ours, seedFor, stepWorld, type World } from "../orders/world.ts";
import { ALBATROSS } from "../ship/classes/albatross.ts";
import { forceToKnots } from "../weather/beaufort.ts";
import { windSea } from "../weather/sea-state.ts";
import { loadCoast } from "./coast-file.ts";
import { COVE_FETCH } from "./landing-level.ts";

/** The harbours that can be looked into, Bréhat first. */
export const LOOK_HARBOURS: readonly string[] = Object.keys(LOOK_PLACES);

/** What the look brings from the week: the day, the hour (s after eight), the wind, and what is there. By itself, drawn. */
export interface LookDay { day: number; t: number; wind: { from: number; kn: number }; contents: LookContents; /** In the career: her name, the week's first date in November, and the pilot, if he is aboard. */ ship?: string; first?: number; pilot?: true }

/** By itself: the third day of the week at ten in the forenoon, with the tide half down and falling. */
const DAY = 3, AT_TEN = 2 * 3600;
/** So long after she heaves to the post ashore gives the alarm, between these (s). ESTIMATE. */
const SEEN_AFTER = [360, 900] as const;
/** It is a clear forenoon (m): nobody stands in to look at a harbour that he cannot see. */
const CLEAR = 10 * NAUTICAL_MILE;
/** The warm-up, which settles her hove to (steps). */
const SETTLES = 600;

/** A day of its own: the wind about its mean, a moderate or a fresh breeze, and what is there by the dice, something oftener than not. */
export function drawLook(seed: number): LookDay {
  const dice = new Rng(seedFor(new Rng(seed), "look-in")), lying = (["privateer", "gun-boat", "convoy", undefined] as const)[Math.floor(dice.next() * 4)], soldiers = Math.floor(dice.next() * 3) as 0 | 1 | 2;
  return { day: DAY, t: AT_TEN, wind: { from: Math.round(norm360(MEAN_FROM + dice.range(-TWO_POINTS, TWO_POINTS))), kn: Math.round(forceToKnots(3) + dice.next() * (forceToKnots(4) - forceToKnots(3))) }, contents: { guns: true, soldiers, ...(lying ? { lying } : {}) } };
}

/** Which battery stands at each harbour that has one. */
const BATTERY_AT: Readonly<Record<string, string>> = { brehat: "brehat", "saint-quay": "saint-quay", "le-legue": "roselier", erquy: "erquy", "saint-cast": "la-latte" };
/** The look that he has in hand from the week (T312): its day, its hour and its wind, and what the week has there; null if he has none. */
export function lookDayOf(c: Career | null): LookDay | null {
  const week = c?.service?.week, p = c?.service?.pending?.choice; if (!week || p?.kind !== "look") return null;
  const at = week.hours?.at ?? (24 * (week.day - 1) + 10), day = Math.floor(at / 24) + 1, w = week.weather[week.day - 1]!, lying = week.temptations.find((t) => t.harbour === p.harbour && t.state === "there")?.kind, patrols = week.patrols[p.district] ?? [];
  return {
    day, t: Math.round((at - 24 * (day - 1) - 8) * 3600), wind: { from: w.from, kn: Math.round(forceToKnots(w.force)) },
    contents: { guns: week.targets[BATTERY_AT[p.harbour] ?? ""] !== "destroyed", soldiers: turnedOut(roused(week, p.district)), ...(lying ? { lying } : {}), ...(patrols.length ? { patrols: [...patrols] } : {}) },
    ship: c!.ship.name, ...(week.first !== undefined && week.first !== 30 ? { first: week.first } : {}), ...pilotOf(c),
  };
}
/** What he made out, for the week. */
export function lookResult(world: World): LookPlayed {
  const l = world.look!, made = (id: string) => l.found.includes(id), lies = l.things.some((t) => t.id === "vessel") ? made("vessel") : made("boats");
  const masts = lies ? [] : [...new Set(l.things.flatMap((t) => (/^vessel/.test(t.id) ? mastsOnly(l, t) ?? [] : [])))];
  return { lies, ...(masts.length ? { masts: masts.join(" ") } : {}), guns: l.things.filter((t) => t.kind === "works" && made(t.id)).reduce((n, t) => n + (t.many ?? 0), 0), soldiers: made("soldiers") ? "counted" : l.glimpsed.includes("soldiers") ? "some" : "none" };
}

/** The tide is well down, below this (m). */
const WELL_DOWN = 5.5;

export function lookInLevel(harbour: string, seed = 1, of: LookDay = drawLook(seed), coast: Coast = loadCoast()): World {
  const p = LOOK_PLACES[harbour]!, origin = coast.origin, waves = Math.max(0.3, windSea(of.wind.kn, of.wind.from, COVE_FETCH)), to = bearingTo(p.ship, p.houses);
  // Hove to on the tack that keeps the harbour the more nearly abeam, where no mast of hers is before it.
  const abeam = (h: number) => Math.abs(Math.abs(((to - h + 540) % 360) - 180) - 90), tacks = [norm360(of.wind.from + 65), norm360(of.wind.from - 65)], heading = Math.round(abeam(tacks[0]!) <= abeam(tacks[1]!) ? tacks[0]! : tacks[1]!);
  const world = createWorld({ cls: ALBATROSS, name: of.ship ?? "Pelican", preset: "topsails", heading, speedKn: 2, wind: of.wind, seed, waveHeight: waves, weatherliness: estimateWeatherliness(ALBATROSS, ALBATROSS.sailLadder[0]!, of.wind.kn), origin, coast, t: of.t - SETTLES / 2, epoch: dayEpoch(of.day, of.first) });
  const me = ours(world);
  const lies = p.shipLow && tideHeight(world, of.t, p.ship) < WELL_DOWN ? p.shipLow : p.ship;
  Object.assign(me.ship, lies);
  for (const a of tackleOf(me)) a.bent = true; // on this coast they are never unbent
  world.people = PELICAN_PEOPLE.map(({ role, name, short, french }) => ({ role, name, short, ...(french ? { french } : {}) }));
  world.damage = "real"; // a King's ship on the enemy's coast: no umpires (real-damage.md)
  world.sea.fetch = COVE_FETCH;
  world.visibility = { clear: CLEAR };
  world.closeSight = true; // the land shuts in what is behind it
  issueOrder(world, { kind: "heave-to" });
  for (let i = 0; i < SETTLES; i++) stepWorld(world);
  Object.assign(me.ship, lies);
  world.t = of.t;
  delete world.sky; delete world.reckoned; delete world.tideSet;
  knownPoint(world, 185, { kind: "fix" }); // the land in sight since daylight, the master has his place within a cable
  world.alarm = createAlarm(world);
  const dice = new Rng(seedFor(world.rng, "look-in:seen")), district = DISTRICTS.find((d) => d.harbours.includes(harbour))!;
  world.look = harbourLook(harbour, of.contents, Math.round(of.t + dice.range(...SEEN_AFTER)));
  // The guns are there to be kept out of the reach of, and not only to be looked at.
  for (const w of p.works) if (of.contents.guns) placeBattery(world, {
    id: w.id, name: w.many === 1 ? "the gun above the town" : `the battery at ${place(harbour === "le-legue" ? "roselier" : harbour === "saint-cast" ? "fort-la-latte" : harbour).name}`, aliases: [], x: w.x, y: w.y, platform: Math.max(8, -chartedDepth(world, w)),
    facing: w.facing, arc: 60, works: "earthwork", guns: Array.from({ length: w.many }, (_, i) => ({ id: `g${i + 1}`, kind: "french-long-24" as const, along: 10 * i - 5 * (w.many - 1) })), gunners: 11 * w.many, district: district.id,
  });
  const name = place(harbour).name;
  world.levelOrders = {
    id: "look-in",
    from: of.ship ? "yourself, as you settled it at the chart" : "Captain Philippe d'Auvergne, Prince de Bouillon, at Jersey",
    heads: [`To look into ${name}`, "Keeping out of reach"],
    lines: [
      `You are to look into ${name}, and to see what lies there and how it is guarded: what vessels, and of what force; what guns, and which way they look; and whether there are soldiers.`,
      "You are to lie out of the reach of the guns ashore while you do it. You need not hide yourself, for they cannot fail to see you, and will give the alarm along the coast as soon as they do.",
      // Another's orders close with the warning (T169). His own, settled at the chart, warn him of nothing.
      ...(of.ship ? [] : ["Hereof nor you nor any of you may fail, as you will answer the contrary at your peril."]),
    ],
    places: [{ id: harbour, name, x: p.houses.x, y: p.houses.y }],
  };
  if (!of.ship || of.pilot) shipPilot(world);
  world.officers = createOfficers(world);
  return world;
}
