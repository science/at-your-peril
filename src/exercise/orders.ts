/**
 * The captain's written orders for a sea trial, in the words of the service, generated from the
 * trial itself (its buoys, course, stream, sail plan and par), so a level's orders always match
 * the level. The orders are what the captain knows of the trial: they hold no true positions,
 * only bearings and distances as the Master Attendant would give them.
 */
import { compassName, norm180 } from "../core/angles.ts";
import type { Pt } from "../core/shapes.ts";
import { OBJECT_KINDS } from "../objects/objects.ts";
import type { World } from "../orders/world.ts";
import { waypoint } from "./course.ts";
import { TRIALS } from "./trials.ts";

const MILE = 1852, CABLE = 185.2;
const NUMBERS = ["no", "a", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const ORDINALS = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth"];

/** "three cables", "a mile and a half", "two miles". */
function distanceWords(m: number): string {
  if (m >= 0.9 * MILE) {
    const halves = Math.round((m / MILE) * 2), whole = Math.floor(halves / 2), half = halves % 2 === 1;
    const miles = whole === 1 ? "a mile" : `${NUMBERS[whole] ?? whole} miles`;
    return half ? `${miles} and a half` : miles;
  }
  const c = Math.max(1, Math.round(m / CABLE));
  return c === 1 ? "a cable" : `${NUMBERS[c] ?? c} cables`;
}

/** "1 hour 25 minutes", "20 minutes". */
function timeWords(s: number): string {
  const m = Math.round(s / 60), h = Math.floor(m / 60), r = m % 60;
  const hours = h ? `${h} ${h === 1 ? "hour" : "hours"}` : "";
  const mins = r || !h ? `${r} ${r === 1 ? "minute" : "minutes"}` : "";
  return [hours, mins].filter(Boolean).join(" ");
}

/** "1½". */
const halfWords = (x: number) => { const h = Math.round(x * 2); return `${Math.floor(h / 2) || ""}${h % 2 ? "½" : ""}` || "0"; };

const bearingFrom = (a: Pt, b: Pt) => (Math.atan2(b.x - a.x, b.y - a.y) * 180) / Math.PI;

/** Where a point lies from another, as the orders put it: "a mile and a half to windward, bearing NE from the line". */
function lies(from: Pt, to: Pt, windFrom: number, fromWhat: string): string {
  const b = bearingFrom(from, to), off = Math.abs(norm180(b - windFrom));
  const d = distanceWords(Math.hypot(to.x - from.x, to.y - from.y));
  const where = `bearing ${compassName(b)} from ${fromWhat}`;
  if (off <= 22.5) return `${d} to windward, ${where}`;
  if (off >= 157.5) return `${d} to leeward, ${where}`;
  return off >= 67.5 && off <= 112.5 ? `${d}, ${where}, across the wind` : `${d}, ${where}`;
}

export function trialOrders(world: World): string[] {
  const ex = world.exercise;
  if (!ex) return [];
  const spec = TRIALS[ex.trial];
  const number = Object.keys(TRIALS).indexOf(ex.trial);
  const ship = `His Majesty's Ship ${world.ship.name}`;
  const windFrom = world.wind.meanDir;
  const obj = (id: string) => world.objects.find((o) => o.id === id)!;
  const named = (id: string) => { const o = obj(id); return `${o.name}, ${OBJECT_KINDS[o.kind].describe}`; };

  const out = [
    "By the Port Admiral at Plymouth.",
    `To the Captain of ${ship}.`,
    `Whereas ${ship}, lately commissioned, is to be tried under sail off this port before she joins the Channel Fleet, that her qualities may be known and her people exercised; and whereas the Master Attendant has laid buoys for the purpose:`,
  ];

  const trial = `for the ${ORDINALS[number] ?? `${number + 1}th`} of her trials (${spec?.title ?? ex.title})`;
  if (ex.kind === "course") {
    const c = ex.course;
    const line = waypoint(c, world.objects, -1);
    /** Whether the course turns at leg i by more than 60° (a mark rounded, not just passed). */
    const turnsAt = (i: number) => {
      const p = waypoint(c, world.objects, i - 1), m = waypoint(c, world.objects, i), n = waypoint(c, world.objects, i + 1);
      return Math.abs(norm180(bearingFrom(m, n) - bearingFrom(p, m))) > 60;
    };
    const steps = [`to cross the line between ${obj(c.start[0]).name} and ${obj(c.start[1]).name}`];
    c.legs.forEach((l, i) => {
      if (l.kind === "mark") steps.push(`to ${turnsAt(i) ? "round" : "pass"} ${named(l.mark)}, laid ${lies(line, obj(l.mark), windFrom, "the line")}, leaving it on your ${l.side} hand`);
      else steps.push(`to pass between ${obj(l.ends[0]).name} and ${obj(l.ends[1]).name}, which make a gate ${lies(line, waypoint(c, world.objects, i), windFrom, "the line")}`);
    });
    const same = c.finish[0] === c.start[0] && c.finish[1] === c.start[1];
    const finish = same ? "to cross the line again to finish"
      : `to finish by crossing the line between ${obj(c.finish[0]).name} and ${obj(c.finish[1]).name}, ${lies(line, waypoint(c, world.objects, c.legs.length), windFrom, "the start")}`;
    out.push(`You are hereby required and directed, ${trial}, ${steps.join("; then ")}; and ${finish}.`);
  } else {
    const s = ex.station;
    const hold = Math.round(s.hold / 60);
    out.push(`You are hereby required and directed, ${trial}, to work up to ${named(s.object)}, lying ${lies(world.ship, obj(s.object), windFrom, "you")}; to bring to within ${distanceWords(s.within)} of her; and to lie there ${NUMBERS[hold] ?? hold} minutes by the glass, keeping your station.`);
  }

  const extra: string[] = [];
  if (ex.parSail !== "plain sail") extra.push(`You are to perform it under ${ex.parSail}.`);
  const stream = Math.hypot(world.current.east, world.current.north);
  if (stream > 0.05) extra.push(`You will find the stream running ${halfWords(stream / (MILE / 3600))} knots toward the ${compassName(bearingFrom({ x: 0, y: 0 }, { x: world.current.east, y: world.current.north }))}.`);
  if (ex.kind === "course") extra.push("Your time is to be taken from your crossing the line. You are to take care to touch no buoy nor boat: two minutes shall be added to your time for every one touched.");
  if (ex.par) extra.push(`The Master Attendant's own sailing master has performed it in ${timeWords(ex.par)}.`);
  out.push(extra.join(" "));
  out.push("Hereof nor you nor any of you may fail, as you will answer the contrary at your peril.");
  return out;
}
