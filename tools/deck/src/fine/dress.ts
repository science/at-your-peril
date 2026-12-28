/**
 * What each man wears (docs/design/the-naval-view.md, "The people"). Seamen had no uniform in 1796 and bought or made what they wore, so no
 * two beside each other are dressed alike; officers and marines had theirs. Pure (test/deck/fine-dress.test.ts).
 */
import type { Post, Role } from "../crew.ts";
import type { Kind } from "./pose.ts";

/** What a thing is made of, as the tailor numbers it (tools/deck/fine/people/tailor.py). */
export const STUFFS = ["skin", "hair", "top", "legs", "hat", "shoe", "neck", "vest", "brass", "hose", "eye", "belt", "wood", "steel", "shirt", "ribbon"] as const;
export type StuffName = (typeof STUFFS)[number];
/** A colour as it is by daylight (linear, 0 to 1), and how it is woven: 0 plain, 1 checked, 2 striped, 3 spotted, 4 a marine's crossbelts. */
export type Tone = readonly [number, number, number, number];

export const SEAMEN: readonly (readonly string[])[] = [
  ["shirt", "trousers", "shoes", "hands", "head-young", "neckerchief"],
  ["jacket", "vest", "linen", "trousers", "shoes", "hands", "head-hard", "roundhat", "neckerchief"],
  ["rolled", "petticoat", "feet", "hands", "head-old", "kerchief"],
  ["shirt", "waistcoat", "trousers", "feet", "hands", "head-dark", "cap", "neckerchief"],
  ["rolled", "trousers", "feet", "hands", "head-gaunt", "widehat", "neckerchief"],
  ["jacket", "vest", "linen", "trousers", "shoes", "hands", "head-stout", "cap", "neckerchief"],
  ["rolled", "trousers", "feet", "hands", "head-hard"],
  ["shirt", "trousers", "shoes", "hands", "head-gaunt", "roundhat", "neckerchief"],
  ["jacket", "vest", "linen", "trousers", "feet", "hands", "head-dark", "kerchief", "neckerchief"],
  ["shirt", "waistcoat", "trousers", "shoes", "hands", "head-old", "neckerchief"],
  ["rolled", "petticoat", "feet", "hands", "head-stout", "widehat", "neckerchief"],
  ["jacket", "vest", "linen", "trousers", "shoes", "hands", "head-young", "roundhat", "neckerchief"],
];
export const OTHERS: Partial<Record<Role, readonly string[]>> = {
  officer: ["coat", "vest", "front", "breeches", "shoes", "hands", "head-gaunt", "cocked", "stock", "telescope"],
  master: ["coat", "vest", "front", "breeches", "shoes", "hands", "head-old", "foreaft", "stock"],
  midshipman: ["coat", "vest", "front", "breeches", "shoes", "hands", "head-young", "marinehat", "stock"],
  marine: ["redcoat", "vest", "front", "gaiters", "shoes", "hands", "head-hard", "marinehat", "stock", "musket"],
};

/**
 * The men brought off the beach (T252): countrymen in arms, in undyed wool, wide hats and gaiters, nothing of a seaman's about them and no two together
 * alike. ESTIMATE: nothing read describes the dress of the north Breton royalists in 1796 (the-pilots-channel.md, "Not verified").
 */
export const COUNTRYMEN: readonly (readonly string[])[] = [
  ["jacket", "vest", "linen", "gaiters", "shoes", "hands", "head-hard", "widehat"],
  ["jacket", "vest", "linen", "breeches", "shoes", "hands", "head-gaunt", "widehat", "neckerchief"],
  ["shirt", "waistcoat", "gaiters", "shoes", "hands", "head-young", "widehat"],
  ["jacket", "vest", "linen", "gaiters", "shoes", "hands", "head-old", "cap"],
  ["jacket", "vest", "linen", "breeches", "shoes", "hands", "head-stout", "widehat"],
];
const WOOLS: Tone[] = [[0.30, 0.27, 0.215, 0], [0.105, 0.095, 0.080, 0], [0.065, 0.044, 0.028, 0], [0.17, 0.145, 0.110, 0], [0.040, 0.034, 0.028, 0]];
const COUNTRY_LEGS: Tone[] = [[0.27, 0.245, 0.195, 0], [0.085, 0.070, 0.052, 0], [0.15, 0.130, 0.100, 0]];

const SHIRTS: Tone[] = [[0.050, 0.095, 0.210, 1], [0.36, 0.335, 0.28, 0], [0.060, 0.100, 0.200, 2], [0.19, 0.036, 0.026, 0], [0.20, 0.25, 0.32, 0], [0.33, 0.29, 0.22, 0], [0.17, 0.030, 0.026, 1]];
const JACKETS: Tone[] = [[0.017, 0.022, 0.040, 0], [0.050, 0.036, 0.024, 0], [0.034, 0.045, 0.040, 0], [0.036, 0.042, 0.055, 0]];
const TROUSERS: Tone[] = [[0.31, 0.28, 0.215, 0], [0.050, 0.070, 0.125, 2], [0.25, 0.215, 0.150, 0], [0.036, 0.046, 0.075, 0], [0.34, 0.315, 0.255, 0], [0.105, 0.085, 0.060, 0]];
const VESTS: Tone[] = [[0.17, 0.028, 0.022, 0], [0.42, 0.40, 0.33, 0], [0.045, 0.060, 0.105, 2], [0.22, 0.16, 0.075, 0]];
const NECKS: Tone[] = [[0.012, 0.012, 0.014, 0], [0.21, 0.022, 0.018, 3], [0.030, 0.050, 0.125, 3], [0.29, 0.19, 0.050, 0]];
const SKINS: Tone[] = [[0.43, 0.245, 0.165, 1], [0.36, 0.190, 0.115, 1], [0.47, 0.285, 0.205, 1], [0.27, 0.140, 0.082, 0.8], [0.40, 0.215, 0.135, 1]];
const HAIRS: Tone[] = [[0.045, 0.024, 0.012, 0], [0.012, 0.009, 0.008, 0], [0.13, 0.070, 0.030, 0], [0.075, 0.036, 0.016, 0]];
const HATS: Record<string, Tone[]> = { cap: [[0.15, 0.022, 0.018, 0], [0.028, 0.040, 0.075, 0], [0.12, 0.105, 0.085, 0]], kerchief: [[0.20, 0.025, 0.020, 3], [0.035, 0.055, 0.12, 3], [0.36, 0.33, 0.27, 0]], widehat: [[0.30, 0.215, 0.105, 0]], roundhat: [[0.011, 0.011, 0.012, 0], [0.025, 0.023, 0.022, 0]] };

export interface Man { /** Which dress: the same number, the same clothes. */ dress: number; pieces: readonly string[]; tones: Record<StuffName, Tone>; head: string; tall: number; stout: number; beard: number; seed: number; kind: Kind }

/** A small fixed hash of a post's id: the same man is the same every time. */
function hash(s: string): number { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); return (h ^ (h >>> 13)) >>> 0; }

/** Everyone aboard, dressed: `posts` in the order the game gives them, which keeps the watch on deck first whether at quarters or not. */
export function muster(posts: readonly Post[]): Man[] {
  let k = 0, c = 0;
  return posts.map((p) => {
    const h = hash(p.id), at = (n: number, s: number) => (h >>> s) % n, country = p.role === "countryman" ? c++ : -1, own = OTHERS[p.role], i = own || country >= 0 ? -1 : k++;
    // Every fifth dress in turn: twelve men pass before one comes again, and those beside each other are far apart in the list.
    const n = country >= 0 ? SEAMEN.length + Object.keys(OTHERS).length + (country * 2) % COUNTRYMEN.length : i < 0 ? SEAMEN.length + Object.keys(OTHERS).indexOf(p.role) : (i * 5) % SEAMEN.length, pieces = country >= 0 ? COUNTRYMEN[(country * 2) % COUNTRYMEN.length]! : own ?? SEAMEN[n]!;
    const head = pieces.find((x) => x.startsWith("head-"))!, hat = pieces.find((x) => x in HATS), dark = head === "head-dark", j = i < 0 ? 0 : i + Math.floor(i / 12);
    const tones: Record<StuffName, Tone> = {
      skin: dark ? [0.085, 0.042, 0.026, 0.4] : SKINS[at(SKINS.length, 2)]!, hair: dark ? [0.008, 0.007, 0.007, 0] : head === "head-old" ? [0.19, 0.175, 0.155, 0] : HAIRS[at(HAIRS.length, 5)]!,
      shirt: SHIRTS[(j * 3 + 1) % SHIRTS.length]!, top: JACKETS[j % JACKETS.length]!, legs: TROUSERS[j % TROUSERS.length]!, vest: VESTS[(j + at(2, 9)) % VESTS.length]!, neck: NECKS[(j + at(3, 11)) % NECKS.length]!,
      hat: hat ? HATS[hat]![at(HATS[hat]!.length, 14)]! : [0.011, 0.011, 0.012, 0], shoe: [0.010, 0.009, 0.008, 0], brass: [0.62, 0.43, 0.16, 0], hose: [0.46, 0.44, 0.40, 0], eye: [0.5, 0.47, 0.44, 0], belt: [0.011, 0.010, 0.010, 0], wood: [0.090, 0.040, 0.018, 0], steel: [0.30, 0.30, 0.31, 0], ribbon: [0.010, 0.010, 0.011, 0],
    };
    if (country >= 0) Object.assign(tones, {
      top: WOOLS[at(WOOLS.length, 3)]!, vest: WOOLS[at(WOOLS.length, 9)]!, legs: COUNTRY_LEGS[at(COUNTRY_LEGS.length, 6)]!, shirt: [0.40, 0.375, 0.31, 0], neck: NECKS[at(2, 12)]!, hat: hat === "widehat" ? [0.022, 0.019, 0.017, 0] : WOOLS[1]!,
    } satisfies Partial<Record<StuffName, Tone>>);
    if (own) {
      Object.assign(tones, { shirt: [0.50, 0.49, 0.45, 0], vest: [0.47, 0.455, 0.41, 0], legs: [0.46, 0.44, 0.385, 0], top: p.role === "marine" ? [0.30, 0.022, 0.016, 4] : [0.0125, 0.0155, 0.031, 0], neck: p.role === "marine" ? [0.012, 0.012, 0.013, 0] : [0.50, 0.49, 0.46, 0] } satisfies Partial<Record<StuffName, Tone>>);
      if (p.role !== "master") tones.skin = SKINS[at(3, 2)]!;
    }
    const stand: Kind[] = ["easy", "folded", "easy", "hips", "behind", "easy", "folded"];
    const kind: Kind = p.role === "helmsman" ? "wheel" : p.role === "marine" ? "musket" : p.role === "officer" ? "glass" : p.role === "master" || p.role === "midshipman" ? "behind" : p.role === "lookout" ? "aloft" : p.role === "gunner" ? (at(3, 6) ? "easy" : "hips") : stand[i % stand.length]!;
    return { dress: n, pieces, tones, head, tall: (p.role === "midshipman" ? 0.93 : 0.955) + at(13, 11) / 130, stout: 0.96 + at(11, 17) / 110, beard: p.role === "midshipman" ? 0 : own ? 0.35 : 0.35 + at(6, 21) / 8, seed: (h % 1000) / 1000, kind };
  });
}
