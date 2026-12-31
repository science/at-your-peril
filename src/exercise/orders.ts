/**
 * The captain's written orders for a sea trial, in the words of the service, generated from the
 * trial itself (its buoys, course, stream, sail plan and par), so a level's orders always match
 * the level. The orders are what the captain knows of the trial: they hold no true positions,
 * only bearings and distances as the Master Attendant would give them.
 */
import * as Maths from "../core/maths.ts";
import { compassName, norm180 } from "../core/angles.ts";
import type { Pt } from "../core/shapes.ts";
import { OBJECT_KINDS } from "../objects/objects.ts";
import type { World } from "../orders/world.ts";
import { waypoint } from "./course.ts";
import { PENALTY_PER_TOUCH, type Exercise, LEAD_ASTERN } from "./exercise.ts";
import { PARTS } from "./parts.ts";
import { TRIALS } from "./trials.ts";
import { ours } from "../orders/world.ts";
import { bearingTo } from "../core/relative.ts";

const MILE = 1852, CABLE = 185.2;
const NUMBERS = ["no", "a", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const ORDINALS = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth"];

/** "three cables", "a mile and a half", "two miles". */
export function distanceWords(m: number): string {
  if (m >= 0.9 * MILE) {
    const halves = Math.round((m / MILE) * 2), whole = Math.floor(halves / 2), half = halves % 2 === 1;
    const miles = whole === 1 ? "a mile" : `${NUMBERS[whole] ?? whole} miles`;
    return half ? `${miles} and a half` : miles;
  }
  const c = Math.max(1, Math.round(m / CABLE));
  return c === 1 ? "a cable" : `${NUMBERS[c] ?? c} cables`;
}

/** "1 hour 25 minutes", "20 minutes". */
export function timeWords(s: number): string {
  const m = Math.round(s / 60), h = Math.floor(m / 60), r = m % 60;
  const hours = h ? `${h} ${h === 1 ? "hour" : "hours"}` : "";
  const mins = r || !h ? `${r} ${r === 1 ? "minute" : "minutes"}` : "";
  return [hours, mins].filter(Boolean).join(" ");
}

/** "1½". */
const halfWords = (x: number) => { const h = Math.round(x * 2); return `${Math.floor(h / 2) || ""}${h % 2 ? "½" : ""}` || "0"; };

export const bearingFrom = (a: Pt, b: Pt) => bearingTo(a, b);

/** Where a point lies, plainly: "a mile and a half NE of the start". */
function where(from: Pt, to: Pt, fromWhat: string): string {
  return `${distanceWords(Maths.hypot(to.x - from.x, to.y - from.y))} ${compassName(bearingFrom(from, to))} of ${fromWhat}`;
}

/** "2½ hours", "1 hour", "half an hour", or hours and minutes when it is not a whole half hour. */
export function allowedWords(s: number): string {
  if (s % 1800 !== 0) return timeWords(s);
  const halves = s / 1800, whole = Math.floor(halves / 2), half = halves % 2 === 1;
  if (!whole) return "half an hour";
  return `${whole}${half ? "½" : ""} ${whole === 1 && !half ? "hour" : "hours"}`;
}

/** The clause that leaves the sail to the captain, and the blame with him either way. */
const DISPATCH = "You are to use all possible dispatch in this service, having at the same time a due regard for the safety of His Majesty's ship, her masts, her sails and her people, for all which you will answer.";

export function trialOrders(world: World, ex = world.exercise): string[] {
  if (!ex) return [];
  const spec = TRIALS[ex.trial];
  const number = Object.keys(TRIALS).indexOf(ex.trial);
  const ship = `His Majesty's Ship ${ours(world).ship.name}`;
  const windFrom = world.wind.meanDir;
  const obj = (id: string) => world.objects.find((o) => o.id === id)!;
  const named = (id: string) => { const o = obj(id); return `${o.name}, ${OBJECT_KINDS[o.kind].describe}`; };

  // The pilotage trial (the-coast.md, CS12) is on the Breton coast: its orders come from the station at Jersey.
  const out = ex.kind === "pilotage" ? [
    "By Philippe d'Auvergne, Prince de Bouillon, Captain in His Majesty's Navy, commanding the boats and small vessels at Jersey.",
    `To the Commander of ${ship}.`,
    `Whereas ${ship} is to learn the approaches of the bay of Saint-Brieuc, where the plateau off the Cap d'Erquy is little known and the French chart of it is not to be trusted; and whereas the tide falls there by six fathoms at springs:`,
  ] : [
    "By the Port Admiral at Plymouth.",
    `To the Captain of ${ship}.`,
    ex.kind === "engage"
      ? `Whereas ${ship}, lately commissioned, is to exercise her people at the great guns in a sham fight with blank powder before she joins the Channel Fleet, as was done off this port before His Majesty in the year 1789; and whereas His Majesty's Ship ${enemyName(world, ex.engage.enemy)} has been directed to exercise with her, ten rounds of blank for every gun have been issued to each ship for the purpose, and a lieutenant of the flagship goes aboard each ship as umpire, to rule upon the effect of every shot by the articles annexed:`
      : ex.kind === "board"
      ? `Whereas ${ship}, lately commissioned, is to exercise her people at laying a vessel aboard under way and boarding her before she joins the Channel Fleet; and whereas the Master Attendant has moored the dockyard hoy for the purpose:`
      : ex.kind === "mark"
      ? `Whereas ${ship}, lately commissioned, is to exercise her people at the great guns before she joins the Channel Fleet; and whereas the Master Attendant has moored a mark for the purpose, and I have directed a special issue of powder and shot, three rounds for every gun of one broadside besides the charge in her guns, four broadsides in all:`
      : ex.kind === "lead"
      ? `Whereas ${ship}, lately commissioned, is to exercise her people at working with her boats before she joins the Channel Fleet; and whereas the Master Attendant has laid a mark boat for the purpose, and the officer of your cutter has been given a course which is not made known to you:`
      : `Whereas ${ship}, lately commissioned, is to be tried under sail off this port before she joins the Channel Fleet, that her qualities may be known and her people exercised; and whereas the Master Attendant has laid buoys for the purpose:`,
  ];

  const trial = `${ex.unnumbered ? "one" : `the ${ORDINALS[number] ?? `${number + 1}th`}`} of her trials (${spec?.title ?? ex.title})`;
  const steps: string[] = [];
  if (ex.kind === "course") {
    const c = ex.course;
    const line = waypoint(c, world.objects, -1);
    /** Whether the course turns at leg i by more than 60° (a mark rounded, not just passed). */
    const turnsAt = (i: number) => {
      const p = waypoint(c, world.objects, i - 1), m = waypoint(c, world.objects, i), n = waypoint(c, world.objects, i + 1);
      return Math.abs(norm180(bearingFrom(m, n) - bearingFrom(p, m))) > 60;
    };
    const named = (id: string) => { const o = obj(id); return `${o.name}, ${OBJECT_KINDS[o.kind].describe} ${where(line, o, "the start")}`; };
    const gates = new Set<string>();
    steps.push(`sail between ${obj(c.start[0]).name} and ${obj(c.start[1]).name}, which mark the start;`);
    c.legs.forEach((l, i) => {
      if (l.kind === "mark") steps.push(`${turnsAt(i) ? "round" : "pass"} ${named(l.mark)}, keeping it on your ${l.side} hand;`);
      else {
        const key = l.ends.join("|");
        steps.push(gates.has(key) ? "return through the gate;" : `pass through the gate, between ${obj(l.ends[0]).name} and ${obj(l.ends[1]).name}, ${where(line, waypoint(c, world.objects, i), "the start")};`);
        gates.add(key);
      }
    });
    const same = c.finish[0] === c.start[0] && c.finish[1] === c.start[1];
    steps.push(`and finish between ${obj(c.finish[0]).name} and ${obj(c.finish[1]).name}${same ? "" : `, ${where(line, waypoint(c, world.objects, c.legs.length), "the start")}`}.`);
  } else if (ex.kind === "board") {
    const b = ex.boarding, [a, z] = [obj(b.start[0]), obj(b.start[1])], hoy = obj(b.vessel);
    steps.push(`sail between ${a.name} and ${z.name}, which mark the start;`);
    steps.push(`chase ${hoy.name}, ${OBJECT_KINDS[hoy.kind].describe}, now at her buoy ${where({ x: (a.x + z.x) / 2, y: (a.y + z.y) / 2 }, hoy, "the start")}, who will slip and stand away as you cross the start;`);
    steps.push(`lay her aboard, grapple her, and board her.`);
  } else if (ex.kind === "engage") {
    const g = ex.engage, [a, z] = [obj(g.start[0]), obj(g.start[1])], enemy = world.ships.find((v) => v.id === g.enemy)!;
    steps.push(`sail between ${a.name} and ${z.name}, which mark the start;`);
    steps.push(`engage His Majesty's Ship ${enemy.ship.name}, now lying to ${where({ x: (a.x + z.x) / 2, y: (a.y + z.y) / 2 }, enemy.ship, "the start")}, who will fill and come on as you cross the start;`);
    steps.push(`and continue the action until the umpires judge that one ship or the other must strike.`);
  } else if (ex.kind === "lead") {
    const mark = obj(ex.leading.mark);
    steps.push(`lie to by ${mark.name}, ${OBJECT_KINDS[mark.kind].describe}, hoist out your cutter and send her away;`);
    steps.push(`follow her ${distanceWords(LEAD_ASTERN)} astern, in her wake, turning where she turns, and answer her signals;`);
    steps.push(`and when she signals her course completed, recall her and hoist her in.`);
  } else if (ex.kind === "mark") {
    const cask = obj(ex.mark.target);
    steps.push(`go to ${cask.name}, ${OBJECT_KINDS[cask.kind].describe}, ${where(ours(world).ship, cask, "you")};`);
    steps.push(`bring to with it on your lee beam, some ${Math.round(ex.mark.range / 0.9144 / 50) * 50} yards off, where you will drift down upon it as you fire, or as you judge fit;`);
    steps.push(`and fire at it four rounds for every gun of one broadside, the charge in her guns and the powder issued for the purpose; no shot beyond these will be counted.`);
  } else if (ex.kind === "pilotage") {
    const b = ex.pilotage.berth;
    steps.push(`go to ${b.name}, ${where(ours(world).ship, b, "you")}, by what way you judge safe;`);
    steps.push(`and there bring her to an anchor, within ${distanceWords(ex.pilotage.within)} of it, where she will lie afloat at low water.`);
  } else {
    const s = ex.station, o = obj(s.object), hold = Math.round(s.hold / 60);
    if (s.start) {
      const [a, b] = [obj(s.start[0]), obj(s.start[1])];
      steps.push(`sail between ${a.name} and ${b.name}, which mark the start;`);
      steps.push(`work up to ${o.name}, ${OBJECT_KINDS[o.kind].describe}, ${where({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, o, "the start")};`);
    } else steps.push(`go to ${o.name}, ${OBJECT_KINDS[o.kind].describe}, ${where(ours(world).ship, o, "you")};`);
    steps.push(`and there bring to within ${distanceWords(s.within)} of her and hold her there ${NUMBERS[hold] ?? hold} minutes.`);
  }
  // The task, as one paragraph of numbered lines.
  out.push([ex.kind === "pilotage" ? "You are hereby required and directed to:" : `You are hereby required and directed, for ${trial}, to:`, ...steps.map((x, i) => `  ${i + 1}. ${x}`)].join("\n"));

  const terms: string[] = [];
  // A trial that keeps the master to a sail plan (`sailTerms`) says so. Every other leaves the sail to the
  // captain in the Admiralty's way (the user, 2026-12-08): dispatch is required of him and care of the ship
  // too, so that he answers for it whether he carried too little or too much. The sail the master's own
  // run is made under (par's) is not named, and is no rule for the captain.
  if (ex.kind !== "board" && ex.kind !== "mark" && ex.kind !== "engage" && ex.kind !== "pilotage" && ex.parSail !== "plain sail") terms.push(`You are to sail it under ${ex.parSail}.`);
  else if (ex.kind !== "mark") terms.push(DISPATCH);
  if (ex.kind === "mark") {
    // A trial of aim, not of speed (the user's UAT, 2026-12-10): no call for dispatch, which would urge the opposite.
    terms.push(`This is a trial of the accuracy of your fire, not of its speed: your time, from your first gun to the fall of your last shot, is not judged${ex.limit !== null ? `, only that it be under ${allowedWords(ex.limit)}` : ""}; nor are you bound to fire all your rounds from the one station.`);
    terms.push("You will have at the same time a due regard for the safety of His Majesty's ship, her masts, her sails and her people, for all which you will answer.");
    terms.push("Every shot that would have struck the hull of a frigate lying where the cask lies, broadside to you, is close enough to be called effective; a quarter of your rounds so will pass the exercise.");
    terms.push(`Every shot through the canvas or into the cask will be counted to your credit besides, as Captain Broke's people cut theirs to pieces; but none fired from nearer than ${Math.round(ex.mark.minRange / 0.9144 / 50) * 50} yards.`);
  } else if (ex.kind === "engage") {
    terms.push(`Your time runs from crossing the start until she strikes${ex.limit !== null ? `, and is to be under ${allowedWords(ex.limit)}` : ""}.`);
    terms.push(`The ships are not to close within ${Math.abs(ex.engage.foul - CABLE / 2) < 1 ? "half a cable" : distanceWords(ex.engage.foul)} of each other: the umpires will count every closer approach a foul, adding ${PENALTY_PER_TOUCH / 60} minutes to your time.`);
    // The user, 2026-12-08: no chase guns in the sham fight; the service would see the ships fight
    // with their broadsides (chasers are on the roadmap, "Bow and stern chasers").
    terms.push("No guns are to be shifted to the bow or stern ports for chasing: their Lordships would see the ships fight with their broadsides.");
    terms.push("Every ruling is lifted when your people are dismissed from quarters.");
  } else if (ex.kind === "lead") {
    terms.push(`Your time runs from the order to hoist her out until she is stowed again${ex.limit !== null ? `, and is to be under ${allowedWords(ex.limit)}` : ""}.`);
    terms.push(`Every second the ship is out of her station while the boat leads is added to it, and ${PENALTY_PER_TOUCH / 60} minutes for running foul of her or touching ${obj(ex.leading.mark).name}.`);
  } else if (ex.limit !== null) terms.push(`You are to complete it in under ${allowedWords(ex.limit)} from crossing the start.`);
  if (ex.kind === "course") terms.push(`Touching any buoy or boat adds ${PENALTY_PER_TOUCH / 60} minutes to your time.`);
  const stream = Maths.hypot(world.current.east, world.current.north);
  if (stream > 0.05) terms.push(`You will find the stream running ${halfWords(stream / (MILE / 3600))} knots toward the ${compassName(bearingFrom({ x: 0, y: 0 }, { x: world.current.east, y: world.current.north }))}.`);
  if (terms.length) out.push(terms.join(" "));
  out.push("Hereof nor you nor any of you may fail, as you will answer the contrary at your peril.");
  return out;
}

/**
 * What is said aboard as a trial opens, after the orders: for the sham fight, the second lieutenant's
 * rumour of her people (gunnery.md, demo step 1; D7, settled: it is true, her people are raw).
 */
export function trialOpening(world: World, ex = world.exercise): string[] {
  if (ex?.kind !== "engage") return [];
  const her = enemyName(world, ex.engage.enemy);
  return [`The second lieutenant comes aft: "Begging your pardon, sir. One of our prime seamen was drinking with the ${her}'s people last night, and he says they are lubbers to a man: pressed this month past, and scarcely had the guns cast loose. We should outsail her and outgun her, sir, so long as we don't close where even they can hardly miss."`];
}

/** A ship's name by her id, or the id. */
function enemyName(world: World, id: string): string {
  return world.ships.find((v) => v.id === id)?.ship.name ?? id;
}

/** Where a station lies: the middle of its start line, or the object it is kept by. */
export function stationPoint(world: World, ex: Exercise): Pt {
  const at = (id: string) => world.objects.find((o) => o.id === id)!;
  if (ex.kind === "lead") return at(ex.leading.mark);
  if (ex.kind === "mark") return at(ex.mark.target);
  if (ex.kind === "pilotage") return { x: ex.pilotage.berth.x, y: ex.pilotage.berth.y };
  const line = ex.kind === "course" ? ex.course.start : ex.kind === "board" ? ex.boarding.start : ex.kind === "engage" ? ex.engage.start : ex.station.start;
  if (!line) return at((ex as Exercise & { kind: "station" }).station.object);
  const [a, b] = [at(line[0]), at(line[1])];
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

/**
 * The Port Admiral's orders for working up: every exercise on the board, where its start lies
 * from the rendezvous, what is to be done and the time allowed, to be done in such order as the
 * captain thinks fit. Exercises already performed to his satisfaction are marked so.
 */
export function boardOrders(world: World, done: readonly string[] = []): string[] {
  const b = world.board;
  if (!b) return [];
  const ship = `His Majesty's Ship ${ours(world).ship.name}`;
  const out = [
    "By the Port Admiral at Plymouth.",
    `To the Captain of ${ship}.`,
    `Whereas ${ship}, lately commissioned, is ${PARTS[b.part]!.orders}:`,
  ];
  const lines = b.stations.map((s, i) => {
    const spec = TRIALS[s.id];
    const allowed = s.exercise.limit !== null ? ` Time allowed, ${allowedWords(s.exercise.limit)}.` : "";
    const performed = done.includes(s.id) ? " (Performed to my satisfaction.)" : "";
    return `  ${i + 1}. ${s.title}, its start ${where(b.rendezvous, stationPoint(world, s.exercise), "the rendezvous")}: ${spec?.describe ?? ""}${allowed}${performed}`;
  });
  out.push(["You are hereby required and directed to perform the following exercises, in such order as you think fit:", ...lines].join("\n"));
  out.push(`Touching any buoy or boat in the course of an exercise adds ${PENALTY_PER_TOUCH / 60} minutes to your time. When you have done, or at the close of the day, you are to return to the rendezvous and report to me.`);
  out.push("Hereof nor you nor any of you may fail, as you will answer the contrary at your peril.");
  return out;
}
