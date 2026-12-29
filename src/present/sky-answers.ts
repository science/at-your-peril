/**
 * "Will the wind hold?", "how long till high water?", "when does it get light?" (docs/review/pilots-channel-newcomer.md): the master's answers, by the glass and
 * the sky, his tide tables and his almanac. By docs/references/period-language.md. Invented.
 *
 * **The glass** is the marine barometer, and goes as one does: it falls before a great deal more wind and rises before a great deal less, for some hours. It
 * says nothing of a small change, nor of a shift, and he never says that it does.
 */
import { aboutTimeWords } from "../core/clock.ts";
import { risings } from "../core/sky.ts";
import { aboutWords } from "../core/words.ts";
import { toKnots } from "../core/units.ts";
import { momentOf } from "../orders/clarity.ts";
import { masterTides } from "../orders/pilotage.ts";
import { nextDark, nextDay } from "../orders/raid-council.ts";
import { wouldStay } from "../orders/officers.ts";
import { ours, type World } from "../orders/world.ts";

/** The glass feels a change this long before it (s), of so much wind (kn). ESTIMATES. */
const FELT_BEFORE = 6 * 3600, FELT_KN = 8;

export type Glass = "falling" | "rising" | "steady";
/** How the glass stands. */
export function glassNow(world: World): Glass {
  const w = world.wind, now = toKnots(w.meanSpeed), coming = w.pending.filter((c) => c.at - world.t <= FELT_BEFORE && c.toSpeed !== undefined).map((c) => toKnots(c.toSpeed!));
  if (w.ramp) coming.unshift(toKnots(w.ramp.toSpeed));
  const great = coming.find((kn) => Math.abs(kn - now) >= FELT_KN);
  return great === undefined ? "steady" : great > now ? "falling" : "rising";
}

/** What he sees of the sky. */
function skyWords(world: World): string {
  if (world.overcast) return "it's thick overhead, and I can read nothing in it";
  return world.sky?.dark ? "the stars are clear" : "there's nothing in the sky to windward";
}

/** "Can we tack at this speed?" (the user's UAT, 2026-12-28). */
export function staysAnswer(world: World): string {
  const v = ours(world), slow = toKnots(v.ship.u) < 2;
  if (v.crew.moored) return "She's at anchor, sir. She must be under way first.";
  if (v.ship.aground) return "She's aground, sir. She'll do nothing till she's afloat.";
  if (v.crew.manoeuvre && !v.crew.manoeuvre.done) return v.crew.manoeuvre.kind === "tack" ? "We're about it now, sir." : "Not till she's done with what she's at, sir.";
  if (toKnots(world.wind.meanSpeed) < 1) return "There's no wind to do it with, sir.";
  switch (wouldStay(world)) {
    case "yes": return "She'll stay, sir. (tack)";
    case "doubt": return "She may, sir, and she may not. I'd sooner give her more way first. (make all sail; or tack)";
    case "no": return slow ? "I'd not try it, sir: she'd miss stays. She wants more way on her first, or I can wear her. (make all sail; or wear ship)" : "I'd not try it, sir: she'd miss stays. I can wear her, if there's room to leeward. (wear ship)";
  }
}

/** "Will the wind hold?" */
export function windHoldAnswer(world: World): string {
  if (toKnots(world.wind.meanSpeed) < 1) return "There's none to hold, sir, and I see no sign of any.";
  switch (glassNow(world)) {
    case "falling": return "I doubt it, sir. The glass is falling, and I look for more wind before long. I'd have her ready for it.";
    case "rising": return "Not at this strength, sir. The glass is rising, and I look for less of it before long.";
    default: return `I think so, sir. The glass is steady, and ${skyWords(world)}. But I'd not answer for the wind till morning: no man could.`;
  }
}

/** "How long till high water?", "how long till the tide turns?" */
export function tideInAnswer(world: World, what: "high" | "low" | "turn"): string {
  const his = masterTides(world);
  if (!his) return "There's no tide to speak of here, sir.";
  const kind = what === "turn" ? (his.high < his.low ? "high" : "low") : what, t = his[kind], left = t - world.t;
  const then = kind === "high" ? "the ebb makes after it" : "the flood makes after it";
  if (left < 600) return `It's upon us, sir: ${kind} water's about now, by my tables, and ${then}.`;
  const long = aboutWords(Math.round(left / 900) * 900 || 900);
  return `${long.charAt(0).toUpperCase()}${long.slice(1)}, sir. It's ${kind} water about ${aboutTimeWords(t)}, by my tables, and ${then}.`;
}

/** When day breaks next (game time): this night's, or the one after the day it is; null if the almanac has none within a day. */
export function dayBreaks(world: World): number | null {
  const dark = nextDark(world);
  return nextDay({ ...world, t: (dark ?? world.t) + 600 } as World);
}

/** "When does it get light?" */
export function dayAnswer(world: World): string {
  const ms = momentOf(world), dark = nextDark(world), now = dark === null || dark > world.t;
  const from = now ? dark ?? world.t : world.t, day = nextDay({ ...world, t: from + 600 } as World);
  if (day === null) return "It's day now, sir.";
  const rise = risings("sun", ms, ms + 30 * 3600_000, world.origin).rise.map((x) => world.t + (x - ms) / 1000).find((t) => t > from), sun = rise === undefined ? "" : `, and the sun's up about ${aboutTimeWords(rise).replace(/ in the morning$/, "")}`;
  return now ? `It's day yet, sir, and will be till about ${aboutTimeWords(from)}. It breaks again about ${aboutTimeWords(day)}${sun}.` : `Day breaks about ${aboutTimeWords(day)}, sir${sun}.`;
}
