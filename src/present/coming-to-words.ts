/** What the master says of coming to an anchor by the helm (T273; orders/round-up.ts, orders/moor.ts): rounding her up, letting go, and her head turned out. */
import { compassWords, courseWords } from "../core/angles.ts";
import { CABLE } from "../core/units.ts";
import { cablesWords } from "./view.ts";
import { yardsWords } from "../orders/sweeps.ts";
import { byTheSands } from "../orders/channel.ts";
import { carriesHoveTo, runsAhead, shoalOn } from "../orders/round-up.ts";
import { ours, type World } from "../orders/world.ts";
import { countWords } from "../core/words.ts";

const hand = (side: number): string => (side > 0 ? "starboard" : "larboard");
/** What lies there, as they name it: the sand in the pilot's channel, else shoal water. */
const shoalName = (world: World): string => (world.channel && byTheSands(world) ? "the sand" : "shoal water");

/** "Round her up into the wind", taken: at once, or as soon as there is room; and how far she will carry. */
export function roundUpAnswer(world: World): string {
  const v = ours(world), up = v.order?.up;
  if (!up) return "Aye aye, sir.";
  const it = shoalName(world), close = `${it === "the sand" ? "the sand's" : "there's shoal water"} close to ${hand(up.side)}`;
  if (up.down === undefined) return `Round her up, aye aye, sir. But ${close} here: I'll stand on ${yardsWords(up.on)}, and put the helm down as soon as there's room for her to come round.`;
  if (up.foul) return `Down with the helm, aye aye, sir. But ${close}, inside the turn, and she may not come round clear of it. The anchor would hold her. (let go the anchor)`;
  return `Down with the helm, aye aye, sir, and clew up. She'll carry her way about ${yardsWords(runsAhead(v))} ahead as she comes to the wind, and I'll tell you when it's off her.`;
}

/** Her way off her: how her head lies, and what comes of leaving her so. */
export function roundedUpWords(d: Record<string, unknown>): string {
  const head = compassWords(Number(d.head));
  const anchor = typeof d.fathoms === "number" ? ` ${letGoWords({ fathoms: String(d.fathoms) })} (let go the anchor)` : "";
  return Number(d.off) <= 23 ? `Her way's off, sir, and she's head to wind, ${head}. She won't lie so for long: with nothing ordered she'll fall off, or gather sternway.${anchor}`
    : `Her way's off, sir, and she's come no nearer the wind than ${head}. With nothing ordered she'll fall off again.${anchor}`;
}

export const letGoWords = (f: Record<string, string>): string => `There's ${countWords(Number(f.fathoms))} fathom${f.fathoms === "1" ? "" : "s"} here, sir, and the anchor would hold her.`;

export const helmDownWords = (world: World, d: Record<string, unknown>): string => (d.foul ? `There's no better room ahead, sir: down with the helm here. ${shoalName(world) === "the sand" ? "The sand's" : "There's shoal water"} close.` : "There's room for her now, sir: down with the helm, and clew up.");

/** "The sand's", in the pilot's channel; "there's shoal water". */
export const sandOr = (world: World): string => (shoalName(world) === "the sand" ? "the sand's" : "there's shoal water");
export const fallingOffWords = (d: Record<string, unknown>, it: string): string => (typeof d.ahead === "number" ? `She's creeping ahead yet, sir, and ${it} ${yardsWords(d.ahead)} under her bows, with no way on her to steer by. (let go the anchor)` : `${d.astern ? "She's going astern" : `She's falling off to ${String(d.side)}`}, sir, with no way on her to steer by${typeof d.shoal === "number" ? `, and ${it} ${yardsWords(d.shoal)} to leeward` : ""}. (let go the anchor; or give me a course)`);
export const sailAtAnchorWords = (): string => "She has sail on her yet, sir, and will sheer about her anchor with it.";

/**
 * At anchor, her head round where it was ordered; or as far as the sweeps could bring it. What stops it is the cable, which leads from her bow: beside the wind or the tide she
 * hangs by it, short of the course. What serves is the cable coming in: measured, her head went from north-west to north in the three minutes of heaving up (2026-12-28).
 */
export function headTurnedWords(d: Record<string, unknown>): string {
  const lies = `${d.only ? "Her" : "She's at her anchor with the sail in, sir, and her"} head's ${compassWords(Number(d.heading))}${d.only ? ", sir" : ""}`;
  return d.short ? `${lies}, and the sweeps can bring it no nearer ${courseWords(Number(d.to))} while she rides to her cable: it has her by the bow. They'll bring it farther round as the cable comes in, and not before.`
    : `${lies}. The sweeps will hold it there. (in sweeps, to let her swing)`;
}

/**
 * Told to heave to where she will carry on to shoal ground before she stops (T273; the user: "Obey, and warn once"): how far she will carry, and what is there,
 * by the chart, the lead and the pilot. Nothing in open water.
 */
export function heaveToWarning(world: World): string {
  const v = ours(world), runs = carriesHoveTo(world, v);
  if (!v.cls.hull || v.crew.moored || v.ship.aground || runs < 1) return "";
  const at = shoalOn(world, v, runs + v.cls.hull.lwl / 2);
  if (at === null) return "";
  const it = shoalName(world) === "the sand" ? "there's the sand" : "there's shoal water";
  return ` She'll carry her way ${rangeSaid(runs)} yet, and ${it} ${rangeSaid(at)} ahead. The anchor would hold her. (let go the anchor)`;
}
const rangeSaid = (m: number): string => (m < 0.75 * CABLE ? yardsWords(m) : cablesWords(Math.round((m / CABLE) * 2) / 2 * CABLE, true));
