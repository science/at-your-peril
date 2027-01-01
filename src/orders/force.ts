/**
 * What the master makes of a vessel's force as she closes (the user's UAT of the first command, 2026-12-17: "what do
 * you make of her" should give her type and strength once within a reasonable range). One sentence after her bearing,
 * range, course and speed, growing by the stages of sighting (stages.ts) and the rule of sight (clarity.ts):
 *
 * - **Hull down, or her rig not made out:** nothing of her force.
 * - **Her rig made out:** "She's brig-rigged", "a lugger".
 * - **Her ports counted,** within two miles in the usual four-mile air (less in haze, fog or the dusk: the air must be
 *   as plain at her range as it is at two miles then), and her force made out by the stages' rule: her ports a side,
 *   and whether she looks a man-of-war or a merchantman.
 * - **Within a mile, by the same rule:** a guess at her guns' weight from their look, the true weight and the next heavier
 *   of her nation's sizes ("sixes or eights"), a fixed rule that never says less than the truth; carronades told apart
 *   only within four cables ("carronades, thirty-twos by the look of them"); between, "short guns among them".
 *
 * What is told is her class's real armament (SHIP_CLASSES), only as far as it can be seen. No class here shows false
 * painted ports; a vessel that did would be counted by what she shows.
 */
import * as Maths from "../core/maths.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import { airClarity, USUAL_VISIBILITY } from "../weather/visibility.ts";
import { GUN_KINDS, type GunSpec } from "../ship/guns.ts";
import { seeing, vesselTarget } from "./clarity.ts";
import { knownOf, toldByNight } from "./known.ts";
import { canMakeOut, kindWord, rigWord, stageWords, type Detail } from "./stages.ts";
import { supposedWords } from "./character.ts";
import type { Vessel, World } from "./world.ts";

/** Her ports counted within this (m), her guns' weight guessed within this, carronades told apart within this. */
export const PORTS_WITHIN = 2 * NAUTICAL_MILE, WEIGHT_WITHIN = NAUTICAL_MILE, CARRONADES_WITHIN = 0.4 * NAUTICAL_MILE;

const RIGGED: Readonly<Record<string, string>> = { ship: "She's ship-rigged", brig: "She's brig-rigged", lugger: "She's a lugger", cutter: "She's cutter-rigged" };
const NUMBERS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"];
const SIZES = { english: [3, 4, 6, 9, 12, 18, 24, 32], french: [4, 6, 8, 12, 18, 24, 36] } as const;
const PLURAL: Readonly<Record<number, string>> = {
  3: "threes", 4: "fours", 6: "sixes", 8: "eights", 9: "nines", 12: "twelves", 18: "eighteens", 24: "twenty-fours", 32: "thirty-twos", 36: "thirty-sixes",
};
/** Kinds the officers know for a King's or a national ship of war at sight. */
const MEN_OF_WAR = new Set(["frigate", "brig-sloop", "gun-brig", "brig-corvette"]);

/** The master's sentence on her force, or null when nothing of it can be made out. */
export function forceWords(world: World, me: Vessel, target: Vessel): string | null {
  const cls = target.cls;
  if (cls.boat) return null;
  if (toldByNight(world, target.id)) return "That's as much as I can make of her in the dark.";
  const made = knownOf(me, target.id)?.made;
  const sees = (d: Detail) => (["deck", "masthead"] as const).some((p) => canMakeOut(world, me, p, target, d));
  if (made?.rig === undefined && !sees("rig")) return null;
  const rigged = RIGGED[rigWord(cls)] ?? `She's ${rigWord(cls)}-rigged`;
  const range = Maths.hypot(target.ship.x - me.ship.x, target.ship.y - me.ship.y);
  const air = seeing(world, me, "deck", vesselTarget(target)).air;
  // Within `m`, and the air as plain as it is at `m` in the usual four-mile air: less in haze, fog or the dusk.
  const within = (m: number) => range <= m && air >= airClarity(m, USUAL_VISIBILITY);
  // Her colours as last read (T147, 12): said with what else is known of her. A prize of ours flies ours, whatever she flew when they were read.
  const nation = made?.colours?.nation, shows = target.prize ? ", our colours over hers" : nation ? `, showing ${stageWords(cls, "colours", nation)}` : "";
  if (!within(PORTS_WITHIN) || (made?.force === undefined && !sees("force"))) {
    // Her ports counted before, too far to count them now (T147, 12): what they made of her.
    if (made?.force !== undefined) return `${rigged}: ${stageWords(cls, "force")}, by her ports counted${shows}.`;
    // Her character supposed, before her ports are counted (T133): what the officers last judged her.
    const j = knownOf(me, target.id)?.judged;
    return j ? `${rigged}, and ${supposedWords(j)}${shows}.${j.band === 0 ? " It's guess-work yet." : ""}` : `${rigged}${shows}.`;
  }
  const side = (cls.armament ?? []).filter((g) => g.side === "starboard");
  const merchant = world.convoy?.vessels.some((x) => x.id === target.id && x.role === "merchant") ?? false;
  if (!side.length) return `${rigged}, and shows no guns: a merchantman, by her look${shows}.`;
  const what = merchant ? "a merchantman, by her look, armed for her own defence"
    : MEN_OF_WAR.has(kindWord(cls)) ? "a man-of-war, by her ports and the crowd on her deck"
    : "armed, with a crowd on deck: a privateer or a national vessel, I can't say which";
  const ports = `${rigged}, with ${portWords(side)}: ${what}${shows}.`;
  if (!within(WEIGHT_WITHIN)) return ports;
  return `${ports} ${weightWords(side, within(CARRONADES_WITHIN))}`;
}

/** Her ports a side: "nine ports a side"; on more decks than one, "thirteen ports a side, and nine above". */
function portWords(side: readonly GunSpec[]): string {
  const upper = side.filter((g) => g.deck === "upper").length, above = side.length - upper;
  const n = (k: number) => NUMBERS[k] ?? String(k);
  if (!upper || !above) return `${n(side.length)} ports a side`;
  return `${n(upper)} ports a side, and ${n(above)} more on her quarterdeck and forecastle`;
}

/** His guess at her guns' weight: the long guns as a pair, the carronades told apart close in. */
function weightWords(side: readonly GunSpec[], close: boolean): string {
  const kinds = side.map((g) => GUN_KINDS[g.kind]!).filter(Boolean);
  const long = kinds.filter((k) => !k.carronade), short = kinds.filter((k) => k.carronade);
  const parts: string[] = [];
  if (long.length) {
    const heaviest = long.reduce((a, b) => ((b.nominalLb ?? b.shotLb) > (a.nominalLb ?? a.shotLb) ? b : a));
    parts.push(`I'd guess ${pair(heaviest.nominalLb ?? heaviest.shotLb, heaviest.id.startsWith("french-"))}, long guns`);
  }
  if (short.length) {
    const lb = Math.max(...short.map((k) => k.shotLb));
    parts.push(close ? `carronades, ${PLURAL[lb] ?? `${lb}-pounders`} by the look of them` : "short guns among them: carronades, I should think");
  }
  return `${parts.join(", and ")}.`.replace(/^./, (c) => c.toUpperCase());
}

/** The true weight and the next heavier of her nation's sizes: "sixes or nines". */
function pair(lb: number, french: boolean): string {
  const sizes: readonly number[] = french ? SIZES.french : SIZES.english;
  const i = sizes.findIndex((s) => s >= Math.round(lb));
  const a = sizes[Math.max(0, i)] ?? Math.round(lb), b = sizes[i + 1];
  return b ? `${PLURAL[a] ?? `${a}-pounders`} or ${PLURAL[b] ?? `${b}-pounders`}` : `${PLURAL[a] ?? `${a}-pounders`}`;
}

