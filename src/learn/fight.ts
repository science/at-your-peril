/**
 * The book in a fight (docs/design/learning-the-ropes.md, "The advisor"): what the coded captain (the-opposing-captain.md), who wins the sham fight, would order at
 * this moment if he had her, in words the captain may give. He is put in command of a copy of the world and looks once; nothing he does is done in the game.
 */
import { norm180 } from "../core/angles.ts";
import { CABLE } from "../core/units.ts";
import { captainOf, createCaptain, commandShip, lookOf, planOptions, startPlan, type Captain, type PlanKind } from "../orders/captain.ts";
import { codedPlan, codedStrategy } from "../orders/captain-rules.ts";
import { wantedOut } from "../orders/firing.ts";
import { gunsOf } from "../orders/guns.ts";
import { cloneWorld, envOf, ours, type World } from "../orders/world.ts";
import { presetArea, setSailArea } from "../ship/ship.ts";

/** He is asked afresh when his last answer is so old (s). */
const LOOK = 10;
/** A course within this of the one ordered will do (deg), and a station within this share of its range, and sail within this of the area. */
const COURSE = 12, RANGE = 0.25, SAIL = 0.12;

export interface Mind { captain: Captain | null; at: number; said: Counsel | null }
export interface Counsel { why: string; line: string }

/** What each plan is for, to one who has never fought a ship. */
const WHY: Readonly<Record<PlanKind, string>> = {
  close: "She is hurt more by your guns than you by hers when you are near. Go in.",
  "engage-abeam": "Lie alongside her, a little way off, where all your guns on that side bear on her and go on bearing.",
  "stand-off": "Keep her at long gunshot. Yours carry further than hers.",
  "weather-gauge": "Get to windward of her. The ship to windward chooses when to come down, and how near.",
  rake: "She has shown you her end, where she has no guns. Cross it, and every shot goes the length of her.",
  "bring-to-bear": "Your guns do not point at her. Turn until they do.",
  "haul-off": "You are too near her. Open a little, before you foul each other.",
};
const NUMBERS = ["", "a cable", "two cables", "three cables", "four cables", "five cables", "six cables", "seven cables", "eight cables"];
/** A distance in cables, to the half. */
function cables(m: number): string {
  const half = Math.max(1, Math.round((m / CABLE) * 2)), whole = Math.floor(half / 2);
  if (half === 1) return "half a cable";
  if (half === 3) return "a cable and a half";
  return half % 2 ? `${NUMBERS[whole]!.replace(/ cables?$/, "")} and a half cables` : NUMBERS[whole] ?? `${whole} cables`;
}
const three = (deg: number): string => String(((Math.round(deg) % 360) + 360) % 360).padStart(3, "0");
const part = (rel: number): string => { const r = norm180(rel), a = Math.abs(r), side = r >= 0 ? "starboard" : "larboard"; return a < 20 ? "ahead" : a > 160 ? "astern" : `${side} ${a < 65 ? "bow" : a <= 115 ? "beam" : "quarter"}`; };

/** The next order he would give that has not been given; null when all is as he would have it. */
export function counsel(w: World, mind: Mind): Counsel | null {
  if (mind.said && w.t - mind.at < LOOK && w.t >= mind.at && !given(w, mind)) return mind.said;
  if (!mind.said && w.t - mind.at < LOOK && w.t >= mind.at) return null;
  mind.at = w.t;
  return (mind.said = ask(w, mind));
}
/** An order has been given since he was asked: he is asked again. */
const given = (w: World, mind: Mind): boolean => (ours(w).order?.issuedAt ?? -1) >= mind.at;

function ask(w: World, mind: Mind): Counsel | null {
  const ex = w.exercise;
  if (ex?.kind !== "engage") return null;
  const now = ours(w), copy = cloneWorld(w), me = ours(copy);
  const c = (me.officer = structuredClone(mind.captain) ?? createCaptain(ex.engage.enemy, { temperament: "eager", believes: "smart" }));
  const l = lookOf(copy, me, c);
  if (!l) return null;
  c.nextLook = copy.t;
  // He has thought already: his answers come at once.
  c.strategy ??= codedStrategy(l);
  if (!c.plan) startPlan(l, codedPlan(l, planOptions(l.f)));
  if (c.pending) c.pending.due = copy.t;
  delete c.plan!.issued;
  const before = me.order;
  commandShip(copy, me, envOf(copy, me.ship));
  mind.captain = structuredClone(captainOf(me));
  const plan = c.plan;
  if (!plan) return null;
  const why = WHY[plan.kind], line = helmWords(now, me.order === before ? null : me.order?.spec ?? null, me) ?? sailWords(now, me) ?? gunWords(now, me);
  return line ? { why, line } : null;
}
type V = ReturnType<typeof ours>;
type Spec = NonNullable<V["order"]>["spec"];

function helmWords(now: V, want: Spec | null, then: V): string | null {
  const have = now.order?.spec;
  if (now.crew.manoeuvre && !now.crew.manoeuvre.done) return null;
  if (want?.kind === "keep-station" && want.at && "bearing" in want.at) {
    const { bearing, range } = want.at, at = have?.kind === "keep-station" ? have.at : undefined, where = part(bearing);
    if (at && "bearing" in at && part(at.bearing) === where && Math.abs(at.range - range) < RANGE * range) return null;
    return /ahead|astern/.test(where) ? `keep station ${cables(range)} ${where} of the ${want.name.replace(/^(?:HMS|the) /i, "")}` : `keep station on her ${where}, ${cables(range)} off`;
  }
  const to = want?.kind === "steer" ? want.heading : null;
  if (to === null) return null;
  const going = have?.kind === "steer" ? have.heading : now.crew.helm.order.kind === "course" ? now.crew.helm.order.heading : now.ship.heading;
  if (have?.kind !== "keep-station" && Math.abs(norm180(to - going)) <= COURSE) return null;
  const m = then.crew.manoeuvre;
  return `${m && !m.done && m !== now.crew.manoeuvre ? `${m.kind}, then ` : ""}steer ${three(to)}`;
}
function sailWords(now: V, then: V): string | null {
  const plan = then.crew.sails.target;
  if (!plan || plan === now.crew.sails.target) return null;
  // Set already, near enough: he is not to be told of a staysail in the middle of a fight.
  const has = now.crew.sails.target ? presetArea(now.cls, now.crew.sails.target) : setSailArea(now.ship, now.cls);
  return Math.abs(presetArea(now.cls, plan) / has - 1) <= SAIL ? null : `set ${plan}`;
}
function gunWords(now: V, then: V): string | null {
  for (const side of ["starboard", "larboard"] as const) if (wantedOut(then, side) && !wantedOut(now, side)) return `run out the ${side} guns and fire as they bear`;
  if (gunsOf(then).fire === "as-they-bear" && gunsOf(now).fire !== "as-they-bear") return "fire as they bear";
  return null;
}
