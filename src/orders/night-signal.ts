/**
 * The word sent ashore when the boat is not to come tonight (T225; the user's UAT, 2026-12-25: "we'll need to signal to shore
 * 'next night' via prearranged code"). The code agreed at Jersey: one light toward the shore, the boat is on its way; two, not
 * tonight, look for us tomorrow. With no word at all by nine they go home till the next night (`Lantern.until`; the user, 2026-12-26). Shown one
 * light and sent no boat, they wait on the beach all night (`Service.unsignalled`), and what comes of that is the career's (exercise/service.ts). The first lieutenant offers the
 * two lights before the night is left, and once more before it is too late.
 */
import * as Maths from "../core/maths.ts";
import { LANTERN_RANGE } from "./clarity.ts";
import { reckonedOf } from "./dead-reckoning.ts";
import { ofKind } from "./findings.ts";
import { onErrand } from "./landing.ts";
import { LATE } from "./feel-in.ts";
import { lyingOff } from "./landing-aims.ts";
import { friendsHome } from "./patrol-watch.ts";
import { lastSeenLantern, NOT_TONIGHT, showLight, toldTomorrow } from "./lanterns.ts";
import { landingToMake, leaveForTonight, mayComeAgain, oneNight, takingOffToMake } from "./surf-counsel.ts";
import { tackleOf } from "./anchors.ts";
import { inPoolTillDark } from "./channel.ts";
import { ours, type GameEvent, type World } from "./world.ts";
import { LEAST_WAIT } from "./call-offer.ts";
import { eveningHour } from "../core/clock.ts";
import { CABLE, toKnots } from "../core/units.ts";


/** Whether the friends ashore have seen our two lights, and gone home till tomorrow. */
export { NOT_TONIGHT, toldTomorrow };

/**
 * Whether the friends would be left on the beach tonight looking for a boat: a landing still to make and our one light shown them, or those to be fetched, who keep
 * their light showing till day whatever they have seen of us and may come again tomorrow; not told tomorrow, and not gone home at an alarm we know of.
 */
export function owedWord(world: World): boolean {
  const waiting = landingToMake(world) ? !!world.lanterns?.some((l) => l.expecting || l.answer === 1) : !!takingOffToMake(world) && !!world.lanterns?.length && mayComeAgain(world);
  return waiting && !toldTomorrow(world) && !world.service!.unsignalled && !onErrand(world, "land") && !onErrand(world, "take-off") && !friendsHome(world);
}

/** So much nearer the cove (m) the two lights are worth showing again. ESTIMATE. */
const NEARER = 3 * CABLE;

/** The first lieutenant's offer to show them two lights before the night is left: whether he asked. */
export function offerToSignal(world: World): boolean {
  const o = world.officers;
  if (!owedWord(world) || oneNight(world) || !o.enabled || o.silenced.includes("no-word-ashore")) return false;
  const l = world.lanterns![0]!, seen = lastSeenLantern(world);
  // At the pickup he is asked once: he has said that he will stay to show them, and orders her away after all (2026-12-29).
  if (world.service!.tellTomorrow && takingOffToMake(world)) { world.service!.unsignalled = true; return false; }
  // He has lain here for it already, and it is overdue: told again to leave the night he does not ask to lie here for it once more (T224).
  if (world.service!.tellTomorrow && !seen && world.t >= l.from + LATE) { world.service!.unsignalled = true; return false; }
  // The two shown from about here already, and their light not seen since: told again to leave the night he leaves it, and does not offer them once more (2026-12-28).
  const un = world.service!.twoUnseen;
  if (un && !((seen?.watch?.at ?? 0) > un.t) && offThem(world) > un.off - NEARER) { world.service!.unsignalled = true; return false; }
  const facts: Record<string, string> = seen ? { seen: "yes" } : {};
  o.inquiry = { ...ofKind("no-word-ashore"), facts, proposal: { kind: "tell-tomorrow" }, at: world.t, matter: "our friends on the beach", offered: true };
  return true;
}

/** His offer taken: the lights shown now if theirs has been seen, else when it shows. What came of it. */
export function tellTomorrow(world: World): "told" | "wait" | ReturnType<typeof showLight> {
  if (!lastSeenLantern(world)) { world.service!.tellTomorrow = true; return "wait"; }
  const r = showLight(world, NOT_TONIGHT);
  if (toldTomorrow(world)) return "told";
  world.service!.twoUnseen = { t: world.t, off: offThem(world) };
  world.service!.tellTomorrow = true; // tried again as their light shows again
  return r;
}

/** Each step: the two lights the captain has agreed to, shown as theirs is seen; and the night left when they have been. */
export function watchTomorrow(world: World): GameEvent[] {
  const sv = world.service;
  if (!sv?.tellTomorrow || sv.ended || lastSeenLantern(world)?.watch?.at !== world.t) return [];
  const r = showLight(world, NOT_TONIGHT), told = toldTomorrow(world);
  if (told) delete sv.tellTomorrow;
  // He had given the night up already, and was waiting only for this: they are told, and she stands out.
  const left = told ? leaveForTonight(world) : null;
  return [{ t: world.t, type: "ToldTomorrow", significance: 2, data: { told, ...(r.shown && r.unseen ? { why: r.unseen } : {}) } }, ...(left ? [left] : [])];
}

/** Lying quiet off the cove with their light not yet due: the plan of the night, told once. */
export function tellPlan(world: World): GameEvent[] {
  const sv = landingToMake(world), l = world.lanterns?.[0], cove = world.shorePlaces?.find((p) => p.id === "cove"), me = ours(world);
  if (!sv || sv.planTold || !l || !cove || !world.officers.enabled || world.t >= l.from) return [];
  const anchored = tackleOf(me).some((a) => a.where === "down" && (a.bitten || a.upTold)), slow = Maths.hypot(toKnots(me.ship.u), toKnots(me.ship.v)) < 1.5;
  if (!anchored && !(slow && lyingOff(world, cove))) return [];
  sv.planTold = true;
  const h = eveningHour(l.from);
  return [{ t: world.t, type: "NightPlan", significance: 1, data: { hour: `${h.hour} ${h.part}`, ...(inPoolTillDark(world) ? { dark: true } : {}), near: offThem(world) <= LANTERN_RANGE, ...(l.until === undefined ? {} : { leave: true, until: eveningHour(l.until).hour }), ...(mayComeAgain(world) ? {} : { last: oneNight(world) ? "only" : true }), ...(world.t > l.from - LEAST_WAIT ? { soon: true } : {}) } }];
}

/** How far off the friends' light the master has her (m), by the cove he knows. */
export function offThem(world: World): number {
  const r = reckonedOf(world), p = world.shorePlaces?.find((q) => q.id === world.service?.place) ?? r;
  return Maths.hypot(p.x - r.x, p.y - r.y);
}
