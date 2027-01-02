/**
 * Chance by place, for the pages that draw (the deck, the scenes' harbour, the cutter): for the same numbers always the same one between 0 and 1, and for the next place quite another. It is not
 * the game's chance, which is the seeded `Rng` and is never asked by a page.
 *
 * It is our own (2027-01-01), in place of the sine hash that goes about everywhere and whose author nobody knows. Each number is made whole, in 4096ths; then 32 bits are stirred: the upper bits are
 * laid over the lower (the shifts), and a multiplication carries the lower into the upper, twice, so that a change in any bit of a place changes half the bits of the answer. The multipliers must be
 * odd, and with no pattern in their bits; these are the first 32 bits after the point of the square roots of 2 and 3, and what sets one number apart from the next are those of 5 and 7. Whole
 * numbers and not the sine, so that every graphics card gives the same; `CHANCE` is the same steps for the shaders (test/deck/chance.test.ts).
 */
const ROOT2 = 0x6a09e667, ROOT3 = 0xbb67ae85, ROOT5 = 0x3c6ef372, ROOT7 = 0xa54ff53a;
const stir = (h: number): number => { h ^= h >>> 15; h = Math.imul(h, ROOT2); h ^= h >>> 13; h = Math.imul(h, ROOT3); return h ^ (h >>> 16); };
const whole = (v: number): number => Math.round(v * 4096) | 0;

/** The chance at a place, or of a thing by its number; `c` another throw at the same place. */
export function chance(a: number, b = 0, c = 0): number { return (stir(stir(whole(a) + (c ? stir(whole(c) + ROOT3) : ROOT5)) + whole(b) + ROOT7) >>> 8) / 16777216; }

/** The same for a shader (GLSL ES 3.0, whole numbers of 32 bits): `chance_(p)` for a place in whole numbers, as the corners of a square are. */
export const CHANCE = /* glsl */ `
  uint stir_(uint h) { h ^= h >> 15u; h *= ${ROOT2}u; h ^= h >> 13u; h *= ${ROOT3}u; h ^= h >> 16u; return h; }
  float chance_(vec2 p) { uvec2 k = uvec2(ivec2(floor(p))) << 12u; return float(stir_(stir_(k.x + ${ROOT5}u) + k.y + ${ROOT7}u) >> 8u) / 16777216.0; }
`;
