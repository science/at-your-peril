/**
 * The first lieutenant's situation in words, as Jev reads it (docs/design/first-lieutenant.md,
 * "Where Jev fits"; the rules in docs/design/officer-agents.md, "Decision specs"): compact, only what
 * he knows, and qualitative. No figures at all: Jev is not a calculator, and officers do not think in
 * decimals (docs/references/jev.md). Each field is one short sentence or two.
 */
import * as Maths from "../core/maths.ts";
import { ROLE_OF } from "../orders/lieutenant.ts";
import { toKnots } from "../core/units.ts";
import { estimateFinish, nextWaypoint } from "../orders/objectives.ts";
import type { Finding } from "../orders/officers.ts";
import { steeredTwa } from "../orders/judgement.ts";
import { presetSet } from "../ship/ship.ts";
import type { World } from "../orders/world.ts";
import { inquiryWords } from "./text.ts";
import { describeOrder, pointOfSail } from "./view.ts";
import { ours } from "../orders/world.ts";

export interface Situation {
  role: string;
  situation: string;
  orders: string;
  ship: string;
  noticed: string;
  captain: string;
}

const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"];

/** "a moment", "a few minutes", "about a quarter of an hour": a time as an officer would put it. */
export function aboutWords(seconds: number): string {
  const m = seconds / 60;
  if (m < 1) return "a moment";
  if (m < 2.5) return "a minute or two";
  if (m < 4.5) return "a few minutes";
  if (m < 12.5) return `about ${WORDS[Math.round(m / 5) * 5]} minutes`;
  if (m < 22.5) return "about a quarter of an hour";
  if (m < 37.5) return "about half an hour";
  if (m < 52.5) return "about three quarters of an hour";
  if (m < 75) return "about an hour";
  return "over an hour";
}

/** Figures that slipped into words (a buoy's number, a count of minutes) spelled out. */
export function noFigures(s: string): string {
  return s.replace(/\d+/g, (d) => WORDS[Number(d)] ?? "many");
}

const ago = (world: World, t: number) => `${aboutWords(world.t - t)} ago`;

/**
 * What the first lieutenant knows, for Jev: the finding he has in mind (or none), how the captain has
 * taken advice lately. A matter already put to the captain is not described: whether to raise it again is
 * the re-raise rule's (officers.ts, REASK).
 */
export function describeSituation(world: World, finding: Pick<Finding, "kind" | "facts"> | null, opts: { declined: number }): Situation {
  const ex = world.exercise;
  let situation = "At sea; no trial or other objective in hand.";
  if (ex) {
    const p = ex.progress;
    const next = nextWaypoint(world);
    const started = p.started;
    const clock = started ? `the clock started ${aboutWords(world.t - (p.startT ?? 0))} ago` : "the clock not yet started";
    let time = "";
    if (ex.limit !== null && started) {
      const est = estimateFinish(world);
      time = ex.expired ? " The time allowed has run out." : est === null ? "" : est > ex.limit ? " At this rate she will be outside the time allowed." : est > ex.limit * 0.85 ? " The time allowed is getting close." : " Well inside the time allowed so far.";
    }
    const penalty = p.penalties > 0 ? " Penalties for touching marks have been added to her time." : "";
    situation = `A sea trial, ${ex.title.toLowerCase()}; ${clock}; ${next ? `next: ${next.name}${next.side ? `, to be left to ${next.side}` : ""}` : "finished"}.${penalty}${time}`;
  }
  const o = ours(world).order;
  const conning = ours(world).crew.route !== null || ours(world).crew.task !== null;
  const last = world.officers.lieutenant.helm;
  const orders = o === null ? (last ? `The captain ordered ${describeOrder(last.spec)} ${ago(world, last.at)}; it is carried out.` : "No order in force: she holds the course last given.")
    : conning ? `The master is ${o.spec.kind === "sail-course" ? "sailing the course" : `carrying out the order to ${describeOrder(o.spec)}`} at the captain's order.`
    : `The captain ordered ${describeOrder(o.spec)} ${ago(world, o.issuedAt)}.`;
  const close = ours(world).crew.weatherliness.closeHauledTwa;
  const kn = Math.round(toKnots(Maths.hypot(ours(world).ship.u, ours(world).ship.v)));
  // A tack or a wear in hand is said, with its stage: in stays at a knot is a tack, not a ship stopped (T15).
  const m = ours(world).crew.manoeuvre, point = pointOfSail(steeredTwa(world), close);
  const how = m?.kind === "heave-to" ? "Hove to" : m ? `${m.kind === "tack" ? "Going about" : "Wearing"}, at ${m.phase}, ${point}` : capital(point);
  const plan = presetSet(ours(world).ship, ours(world).cls);
  const ship = `${how}, making ${kn < 1 ? "almost no way" : `about ${WORDS[kn] ?? "many"} ${kn === 1 ? "knot" : "knots"}`}${plan ? `, under ${plan}` : ""}.`;
  const noticed = finding ? inquiryWords({ kind: finding.kind, facts: finding.facts, proposal: null }, world) : "Nothing out of the way.";
  const lately = opts.declined === 0 ? "The captain has not had to answer any advice lately."
    : `The captain has declined his officers' advice ${opts.declined === 1 ? "once" : opts.declined === 2 ? "twice" : "several times"} lately.`;
  const captain = lately;
  // The officer whose matter it is (ROLE_OF): the master for the ship's track, the first lieutenant for the captain's aims.
  const who = finding && ROLE_OF[finding.kind] === "master" ? "Master" : "First lieutenant";
  const role = `${who} of a frigate; a competent officer who trusts and respects his captain.`;
  const all = { role, situation, orders, ship, noticed, captain };
  return Object.fromEntries(Object.entries(all).map(([k, v]) => [k, noFigures(v)])) as unknown as Situation;
}

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
