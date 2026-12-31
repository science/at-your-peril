/**
 * Mission 2's opening scenes (tickets.md, T84, and T219; a-particular-service.md, "The interlude before it", items 4 to 7; docs/design/the-jersey-scenes.md): Jersey, where Captain d'Auvergne gives
 * the captain the cove, the nights and the signals, and a pilot if he asks for one; the four passengers coming aboard by night; and the council at the chart, on the pilot and the tide. Each is played
 * from a book for the lightbox (books/castle.ts, passengers.ts, council.ts). What he chooses is written to `Career.service`, for the landing level and the odds ashore.
 *
 * The passengers, the pilot and their words are invented. The dates are the research note's (docs/references/particular-service.md, section 8): new moon 29 November 1796, full moon 14 December, so
 * the half moon (first quarter) about 7 December.
 */
import type { Acquaintance, Career } from "./career.ts";
import { paragraphs } from "./intro.ts";
import type { SceneScript } from "./scenes.ts";
import { grudgesAt, yardFavour } from "./yards.ts";

/** Captain d'Auvergne, as he first stands with the captain, which is by what Sir Edmund has written of him. */
export const dauvergneAs = (regard: number): Acquaintance => ({ id: "dauvergne", name: "Captain Philippe d'Auvergne, Prince de Bouillon", short: "Captain d'Auvergne", who: "commanding the armed vessels at Jersey, on a Secretary of State's instructions", regard });

/** The four passengers (invented; decided 7: a risk, not a traitor). */
export const PASSENGERS: Acquaintance[] = [
  { id: "kerhallec", name: "the Comte de Kerhallec", short: "the count", who: "a passenger, who has the direction of the party", regard: 0 },
  { id: "armand", name: "the Chevalier Armand de Kerhallec", short: "the chevalier", who: "a passenger, the count's nephew, who would sooner fight than be landed", regard: 0 },
  { id: "le-moal", name: "the Abbé Le Moal", short: "the abbé", who: "a passenger and a priest, who has the charge of the bag", regard: 0 },
  { id: "corlay", name: "Mademoiselle Jeanne Corlay", short: "Mademoiselle Corlay", who: "a passenger, who knows the coast as it is now", regard: 0 },
];

/** The Jersey pilot offered (invented). */
export const RENOUF: Acquaintance = { id: "renouf", name: "Jean Renouf", short: "Renouf", who: "a Gorey smuggler, shipped as pilot for the bay of Saint-Brieuc", regard: 0 };

/** Gorey roads, and the note from the castle; then Mont Orgueil, where d'Auvergne gives him the service (books/castle.ts). */
export function jersey(c: Career): SceneScript {
  const ship = c.ship.name, favour = yardFavour(c, "plymouth"), enemies = grudgesAt(c, "plymouth").map((p) => p.short);
  const yard = favour < 0
    ? [`The yard was slow with the ${ship}.${enemies.length ? ` ${enemies.join(" and ")} ${enemies.length > 1 ? "have" : "has"} friends in it.` : ""} Her stores came down a fortnight after they were promised, and you have had to carry sail all the way to be here by the day.`]
    : favour > 0 ? [`The yard was quick with the ${ship}. Her stores came down on the day that they were asked for, and she has lain a week in Cawsand Bay with nothing to do but exercise her guns.`] : [];
  return {
    id: "jersey", place: "Gorey roads, Jersey, November 1796",
    beats: [
      { title: "Gorey", lines: paragraphs(
          ...yard,
          `The ${ship} comes to an anchor in Gorey roads, under the castle, on the 24th of November, which is the day that she was ordered for. None of the vessels lying there belongs to the Navy, and you take them to be the castle's: two Dutch hoys with a gun apiece, a lugger with her name painted out, and a fishing boat which goes out as it grows dark, and which nobody hails.`,
          `A boy brings off a note before the cable is bitted. Captain d'Auvergne will be glad to see the commander of the ${ship} at the castle, and to see him alone.`) },
      { title: "Mont Orgueil", lines: [], book: "castle" },
    ],
  };
}

/** The passengers come aboard by night, seen before they are known; the supper; the nephew's wish; and what the gunroom is told (books/passengers.ts). */
export const passengers = (c: Career): SceneScript => ({ id: "passengers", place: `The ${c.ship.name}, Gorey roads, November 1796`, beats: [{ title: "The passengers", lines: [], book: "passengers" }] });

/** The council in the cabin: the pilot or the master and his chart, and when the boat goes in (books/council.ts). */
export const council = (c: Career): SceneScript => ({ id: "council", place: `The ${c.ship.name}'s cabin, Gorey roads, November 1796`, beats: [{ title: "The chart", lines: [], book: "council" }] });
