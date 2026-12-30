/**
 * The master's answers about the ground under her and the sky (T91, from T90's fault 30): "are we aground?", "when
 * will she float?", "what is the bottom here?" and the moon. Each from what he has: the lead and its arming, the chart,
 * his tide tables and his almanac.
 *
 * Differs from a full reckoning: the time she floats is worked from the tide as it is (his tables taken as good to the
 * quarter hour). The bottom by the chart is the captain's chart's (the period chart on the Breton coast), not the truth.
 */
import { aboutTimeWords } from "../core/clock.ts";
import { moonPhase, risings, isUp } from "../core/sky.ts";
import { numberWords } from "../core/words.ts";
import { chartBottoms, tideHeight, type Bottom } from "../coast/coast.ts";
import { momentOf } from "./clarity.ts";
import { armingWords, castLead, FATHOM, feetAndInches } from "./lead.ts";
import { draughtOf } from "./lighten.ts";
import { bankSide, inFeet, waterAbout } from "./on-the-ground.ts";
import { onSand } from "./channel-sand.ts";
import { ours, type Vessel, type World } from "./world.ts";

/** How far ahead he looks for the tide to float her (s): a tide and a little more. */
const FLOAT_WITHIN = 13 * 3600;
/** The step he works the tide in (s), and the water over what she lacks that floats her (m). */
const FLOAT_STEP = 300, FLOAT_SPARE = 0.1;
/** A cast older than this is not the bottom under her now (s), as for the depth (lead.ts). */
const FRESH_S = 180;

/** The ground she lies on, as the master names it. */
export function groundWords(b: Bottom): string {
  return b === "shell" ? "sand and shell" : b === "unknown" ? "ground" : b === "weed" ? "weed over rock" : b;
}

/** A chart's bottom of one kind or two in the master's words: "fine sand and shell", "sand, shell and gravel". */
export function chartWords(kinds: readonly Bottom[]): string {
  const [main, second] = kinds;
  const first = main === "rock" ? "rock" : groundWords(main!);
  if (!second) return first;
  const then = second === "shell" ? "shell" : groundWords(second);
  return first.includes(" and ") ? `${first.replace(" and ", ", ")} and ${then}` : `${first} and ${then}`;
}

export const ENDS: Record<string, string> = { forefoot: "forward", midships: "amidships", heel: "aft" };

/** When the tide will float her where she lies (game time, s), or null: afloat, or not within a tide. */
export function floatsAt(world: World, v: Vessel): number | null {
  const a = v.ship.aground;
  if (!a) return null;
  const pt = { x: v.ship.x, y: v.ship.y }, wanted = tideHeight(world, world.t, pt) + a.lacking + FLOAT_SPARE;
  for (let t = world.t + FLOAT_STEP; t <= world.t + FLOAT_WITHIN; t += FLOAT_STEP) if (tideHeight(world, t, pt) >= wanted) return t;
  return null;
}

/** Water she wants, as he says it: "a foot", "three feet", "a fathom and more". */
function wantWords(m: number): string {
  const ft = Math.max(1, Math.round(m / 0.3048));
  return ft >= 6 ? `${numberWords(Math.round(m / FATHOM))} fathom${Math.round(m / FATHOM) === 1 ? "" : "s"} and more` : ft === 1 ? "a foot" : `${numberWords(ft)} feet`;
}

/** "Are we aground?" */
export function agroundAnswer(world: World, v: Vessel): string {
  const a = v.ship.aground;
  if (!a) {
    const last = v.sounded;
    const cast = last && world.t - last.t <= FRESH_S && last.fathoms !== null ? `, with ${numberWords(Math.round(last.fathoms))} fathoms at the last cast` : "";
    return `She's afloat, sir${cast}.`;
  }
  const bilged = a.bilged !== undefined ? ", and bilged" : "";
  const side = bankSide(world, v), w = waterAbout(world, v), ft = (m: number) => { const n = inFeet(m); return n < 1 ? "no water" : numberWords(n); };
  const about = side ? ` There's ${ft(w[side])}${inFeet(w[side]) < 1 ? "" : inFeet(w[side]) === 1 ? " foot of water" : " feet of water"} to ${side} of her, and ${ft(w[side === "starboard" ? "larboard" : "starboard"])} to ${side === "starboard" ? "larboard" : "starboard"}.` : "";
  return `Yes, sir: she's fast on the ${groundWords(a.bottom)} ${ENDS[a.at] ?? ""}${bilged}, wanting ${wantWords(a.lacking)} of water.${about}`.replace(/ ,/, ",");
}

/** "When will she float?" */
export function floatAnswer(world: World, v: Vessel): string {
  if (!v.ship.aground) return "She's afloat, sir.";
  const sand = v === ours(world) ? onSand(world) : null, t = sand ? sand.at ?? null : floatsAt(world, v);
  // On the pilot's sand, as the pilot has it (T284).
  if (sand?.near) return `She may lift at the top of the tide, sir, at about ${aboutTimeWords(sand.at!)}, and I'd not promise it: she wants about as much water as it has yet to give her.`;
  if (sand && !sand.lifts) return "Not on this tide, sir: there's not the rise left in it to lift her.";
  if (sand && t === null) return "On this tide, sir. I'll give you the hour when she has done running up the sand.";
  if (t === null) return "Not on this tide, sir: the flood won't give her the water she wants. She must be lightened, or hove off.";
  return `On the flood, sir: about ${aboutTimeWords(t)}, by my tables.`;
}

/** "What is the bottom here?": the arming of a fresh cast, else the chart, and a cast got to make sure. */
/**
 * Her draught (T93): fore and aft, in feet and inches, as the master keeps it. The hull is modelled on an even keel
 * (one mean draught, less what she has been lightened), so he gives the same figure at both ends.
 */
export function draughtAnswer(v: Vessel): string {
  return `She draws ${feetAndInches(draughtOf(v))} fore and aft, sir: she's on an even keel.`;
}

export function bottomAnswer(world: World, v: Vessel): string {
  if (!world.coast) return "There's no bottom to be had here, sir: we're off soundings.";
  const last = v.sounded;
  if (last && world.t - last.t <= FRESH_S) {
    if (last.fathoms === null) return "No bottom with the hand line, sir.";
    if (last.bottom) return armingWords(last.bottom);
  }
  const kinds = chartBottoms(world, v.ship);
  castLead(world, v);
  if (kinds[0] === "unknown") return "The chart doesn't say, sir. I'll have the lead armed to make sure.";
  const words = chartWords(kinds);
  return `${words.charAt(0).toUpperCase()}${words.slice(1)}, by the chart, sir. I'll have the lead armed to make sure.`;
}

/** The moon's age and phase in words: "a waxing moon, nine days old". */
function phaseWords(ms: number): string {
  const p = moonPhase(ms), age = Math.round(p.age);
  if (p.fraction < 0.03) return "the dark of the moon";
  if (p.fraction > 0.97) return "a full moon";
  const shape = p.fraction < 0.35 ? "crescent" : p.fraction < 0.65 ? "half moon" : "gibbous moon";
  const said = shape === "half moon" ? `a half moon, ${p.waxing ? "waxing" : "waning"}` : `a ${p.waxing ? "waxing" : "waning"} ${shape}`;
  return `${said}, ${numberWords(age)} day${age === 1 ? "" : "s"} old`;
}

/** "What is the moon?", "when is moonrise?": her age and phase from the almanac, and when she next rises or sets. */
export function moonAnswer(world: World): string {
  const ms = momentOf(world), place = world.origin;
  const gameT = (at: number) => world.t + (at - ms) / 1000;
  const { rise, set } = risings("moon", ms, ms + 26 * 3600_000, place);
  const phase = phaseWords(ms);
  const cap = `${phase.charAt(0).toUpperCase()}${phase.slice(1)}`;
  if (isUp("moon", ms, place)) {
    return set[0] !== undefined ? `${cap}, sir, and up: she sets about ${aboutTimeWords(gameT(set[0]))}.` : `${cap}, sir, and up all night.`;
  }
  return rise[0] !== undefined ? `${cap}, sir: she rises about ${aboutTimeWords(gameT(rise[0]))}.` : `${cap}, sir: she does not rise today.`;
}
