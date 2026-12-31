/**
 * The cases the deck fight is measured by (docs/design/boarding-while-fighting.md, "B1's figures"; the accounts, docs/references/boarding-cases.md, by the same numbers).
 * Written before the first measure. "att" is the side that goes over. A figure marked * is not in the account: where there is only a total, half of the loser's men and a third
 * of the winner's fell before; where there is nothing at all, a guess from the kind of vessel. Temper is ordinary unless the account speaks of it before the rush.
 */
export type Lie = "side" | "her-bow-on-us" | "our-bow-on-her-quarter" | "our-fore-chains" | "her-bow-on-our-quarter";
export interface Band { /** Men on deck, where the account counts them. */ onDeck?: number; company: number; before: number; beam: number; quality?: number; captain?: false; soldiers?: number; /** Gun decks under the open one: half of a frigate's people are on her open deck and 35 in 100 of a two-decker's (people(), boarding.ts). */ gundecks?: 1 | 2 }
export interface Case {
  n: number; name: string; lie: Lie;
  att: Band & { /** Men a minute over the way they took, where the account says how fast. */ perMin?: number; /** Nobody to lead them. */ unled?: true; first: number; second?: { men: number; after: number }; rushes?: number };
  /** `raked`: so many raking broadsides just before, by the account. A captain down (above) is a shock too. Each is rolled by nerve.ts's odds, and a party that breaks leaves only its core. */
  def: Band & { /** Their own rush, of so many, had just been beaten: it is played first (the plan, "Looking for the cause"). */ rushed?: number; /** Her officers down, as well as the captain. */ officers?: true; raked?: number; /** Still at their guns, and not called. */ surprised?: true; /** A gun that bears on the boarders, with grape. */ grape?: true };
  /** What happened: the first rush, and the end. */
  first: "beaten" | "carried"; end: "beaten" | "carried";
}
export const CASES: Case[] = [
  // Odd: to correct by.
  { n: 1, name: "Antelope, boarded by the Atalante", lie: "side", att: { company: 65, before: 4, beam: 6.5, first: 25, rushes: 3 }, def: { company: 26, before: 4, captain: false, raked: 1, beam: 7, soldiers: 5 }, first: "beaten", end: "beaten" },
  { n: 19, name: "Lord Nelson, by the Bellone", lie: "side", att: { company: 260, before: 10, beam: 10, first: 60, rushes: 2 }, def: { company: 102, before: 18, beam: 11 }, first: "beaten", end: "carried" },
  { n: 21, name: "Buonaparte, by the Hippomenes", lie: "her-bow-on-us", att: { company: 120, before: 4, beam: 9, first: 40, quality: -2 }, def: { company: 146, before: 10, beam: 8.5 }, first: "beaten", end: "beaten" },
  { n: 25, name: "Phaeton, by the Pique", lie: "side", att: { company: 250, before: 5, beam: 12, first: 30, second: { men: 40, after: 120 } }, def: { company: 120, before: 25, beam: 9 }, first: "beaten", end: "carried" },
  { n: 31, name: "Cherokee, by the Aimable-Nelly", lie: "side", att: { company: 60, before: 2, beam: 6.5, first: 30 }, def: { company: 75, before: 1, beam: 9.3, soldiers: 12 }, first: "beaten", end: "beaten" },
  { n: 31.5, name: "Aimable-Nelly, by the Cherokee", lie: "side", att: { company: 75, before: 2, beam: 9.3, first: 35 }, def: { company: 60, before: 2, rushed: 30, beam: 6.5 }, first: "carried", end: "carried" },
  { n: 33, name: "Barbier-de-Seville, by the Phipps", lie: "side", att: { company: 75, before: 0, beam: 9, first: 35 }, def: { company: 60, before: 11, beam: 6.5, surprised: true, captain: false, officers: true, raked: 1 }, first: "carried", end: "carried" },
  { n: 35, name: "Mamelouck, by the Rosario", lie: "side", att: { company: 75, before: 1, beam: 9, first: 35 }, def: { company: 45, before: 3, beam: 6.5 }, first: "carried", end: "carried" },
  { n: 37, name: "Guadeloupe, by the Tactique", lie: "side", att: { company: 150, before: 12, beam: 9.5, first: 50 }, def: { company: 102, before: 5, beam: 9, soldiers: 15 }, first: "beaten", end: "beaten" },
  { n: 45, name: "Frolic, by the Wasp", lie: "her-bow-on-us", att: { company: 135, before: 12, beam: 9.4, first: 40 }, def: { company: 110, before: 58, beam: 9.3, captain: false, raked: 2 }, first: "carried", end: "carried" },
  { n: 51, name: "Wasp, by the Reindeer", lie: "our-bow-on-her-quarter", att: { company: 118, before: 45, beam: 9, first: 30, unled: true }, def: { company: 173, before: 15, beam: 9.6, soldiers: 20 }, first: "beaten", end: "beaten" },
  { n: 51.5, name: "Reindeer, by the Wasp", lie: "her-bow-on-our-quarter", att: { company: 173, before: 18, beam: 9.6, first: 50 }, def: { company: 118, before: 60, beam: 9, captain: false, officers: true, raked: 1 }, first: "carried", end: "carried" },
  // Even: held back till B1 is done.
  { n: 16, name: "Gamo, by the Speedy", lie: "side", att: { company: 54, before: 8, beam: 7.8, first: 26, second: { men: 20, after: 5 } }, def: { company: 319, before: 35, beam: 10.5, captain: false, soldiers: 45 }, first: "carried", end: "carried" },
  { n: 18, name: "Virgen del Rosario, by the Pasley", lie: "her-bow-on-us", att: { company: 54, before: 5, beam: 7, first: 45, perMin: 25 }, def: { company: 94, before: 12, beam: 7 }, first: "carried", end: "carried" },
  { n: 22, name: "Lilly, by the Dame Ambert", lie: "her-bow-on-our-quarter", att: { company: 140, before: 6, beam: 8.5, first: 40, rushes: 9 }, def: { company: 80, before: 18, raked: 1, beam: 8.5 }, first: "beaten", end: "carried" },
  { n: 26, name: "Phosphorus, by a lugger", lie: "side", att: { company: 75, before: 4, beam: 6.5, first: 30, rushes: 3 }, def: { company: 24, before: 2, beam: 7.5 }, first: "beaten", end: "beaten" },
  { n: 28, name: "Windsor Castle, by the Jeune-Richard", lie: "side", att: { company: 92, before: 6, beam: 7, first: 40, rushes: 2 }, def: { company: 28, before: 4, beam: 7, grape: true }, first: "beaten", end: "beaten" },
  { n: 28.5, name: "Jeune-Richard, by the Windsor Castle", lie: "side", att: { company: 28, before: 10, beam: 7, first: 6 }, def: { company: 92, before: 50, raked: 1, beam: 7 }, first: "carried", end: "carried" },
  { n: 30, name: "Carnation, by the Palinure", lie: "side", att: { company: 100, before: 10, beam: 9, first: 25 }, def: { company: 117, before: 40, onDeck: 47, officers: true, beam: 9.3, captain: false, soldiers: 12 }, first: "carried", end: "carried" },
  { n: 32, name: "Briseis, by the Sans-Souci", lie: "side", att: { company: 55, before: 10, beam: 6.5, first: 25, rushes: 3 }, def: { company: 75, before: 5, beam: 9.3, soldiers: 12 }, first: "beaten", end: "beaten" },
  { n: 34, name: "Rinaldo, by the Maraudeur", lie: "our-fore-chains", att: { company: 85, before: 2, beam: 6.5, first: 35 }, def: { company: 65, before: 0, beam: 9.3, soldiers: 10 }, first: "beaten", end: "beaten" },
  { n: 34.5, name: "Maraudeur, by the Rinaldo", lie: "our-fore-chains", att: { company: 65, before: 0, beam: 9.3, first: 30 }, def: { company: 85, before: 2, rushed: 35, beam: 6.5, captain: false }, first: "carried", end: "carried" },
  { n: 44, name: "Laura, by the Diligent", lie: "our-bow-on-her-quarter", att: { company: 100, before: 6, beam: 7.5, first: 40, rushes: 5 }, def: { company: 41, before: 8, beam: 6.5 }, first: "beaten", end: "carried" },
  { n: 46, name: "Dominica, by the Decatur", lie: "our-bow-on-her-quarter", att: { company: 103, before: 6, beam: 7, first: 40, rushes: 3 }, def: { company: 66, before: 15, beam: 7 }, first: "beaten", end: "carried" },
];

/**
 * The check (the plan, "The new check"): the larger ships, set up after the model was closed and run once. Numbered by the second list of boarding-cases.md, with .5 for the other side's rush.
 * The Warren Hastings (25) is out: she had struck before the ships touched (2026-12-31).
 * Where the account is silent: 40 in a frigate's first party and 60 in a ship of the line's; losses before as above. Left out, with why: the plan.
 */
export const LARGE: Case[] = [
  { n: 1, name: "Cleopatre, by the Nymphe", lie: "side", att: { gundecks: 1, company: 240, before: 45, beam: 11.6, first: 40 }, def: { gundecks: 1, company: 320, before: 60, beam: 11.6, captain: false, officers: true }, first: "carried", end: "carried" },
  { n: 2, name: "Thames, by the Uranie", lie: "our-bow-on-her-quarter", att: { gundecks: 1, company: 320, before: 15, beam: 12, first: 40 }, def: { gundecks: 1, company: 184, before: 28, beam: 10.8, raked: 2, grape: true }, first: "beaten", end: "beaten" },
  { n: 4, name: "Blanche, by the Pique", lie: "our-bow-on-her-quarter", att: { gundecks: 1, company: 279, before: 60, beam: 11.6, first: 40, rushes: 3 }, def: { gundecks: 1, company: 198, before: 10, beam: 10.8, soldiers: 25, grape: true }, first: "beaten", end: "beaten" },
  { n: 5, name: "Dido, by the Minerve", lie: "our-bow-on-her-quarter", att: { gundecks: 1, company: 330, before: 5, beam: 12, first: 40 }, def: { gundecks: 1, company: 193, before: 5, beam: 10.2, soldiers: 25 }, first: "beaten", end: "beaten" },
  { n: 6, name: "Andromache, by an Algerine", lie: "side", att: { gundecks: 1, company: 300, before: 20, beam: 11.5, first: 60 }, def: { gundecks: 1, company: 215, before: 5, beam: 10.8, soldiers: 30 }, first: "beaten", end: "beaten" },
  { n: 7, name: "San Nicolas, by the Captain", lie: "our-bow-on-her-quarter", att: { gundecks: 2, company: 590, before: 60, beam: 14, first: 60, second: { men: 60, after: 60 } }, def: { gundecks: 2, company: 650, before: 140, beam: 15, raked: 1 }, first: "carried", end: "carried" },
  { n: 9, name: "Mars, by the Hercule", lie: "side", att: { gundecks: 2, company: 680, before: 120, beam: 14.5, first: 40, rushes: 2 }, def: { gundecks: 2, company: 634, before: 45, beam: 14.6, soldiers: 60, captain: false }, first: "beaten", end: "beaten" },
  { n: 12, name: "Leander, by the Genereux", lie: "side", att: { gundecks: 2, company: 936, before: 100, beam: 14.5, first: 60, rushes: 2 }, def: { gundecks: 2, company: 282, before: 45, beam: 12.4, soldiers: 30 }, first: "beaten", end: "beaten" },
  { n: 13, name: "Ambuscade, by the Bayonnaise", lie: "our-bow-on-her-quarter", att: { company: 250, before: 40, beam: 10, first: 60 }, def: { company: 190, before: 40, onDeck: 50, beam: 10.8, captain: false, officers: true }, first: "carried", end: "carried" },
  { n: 15, name: "San Fiorenzo, by the Psyche", lie: "side", att: { gundecks: 1, company: 240, before: 60, beam: 11, first: 40 }, def: { gundecks: 1, company: 253, before: 13, beam: 12, soldiers: 30 }, first: "beaten", end: "beaten" },
  { n: 15.5, name: "Psyche, by the San Fiorenzo", lie: "side", att: { gundecks: 1, company: 253, before: 13, beam: 12, first: 40 }, def: { gundecks: 1, company: 240, before: 60, beam: 11 }, first: "beaten", end: "beaten" },
  { n: 16, name: "Cleopatra, by the Ville de Milan", lie: "our-bow-on-her-quarter", att: { gundecks: 1, company: 350, before: 10, beam: 12.2, first: 40, rushes: 2 }, def: { gundecks: 1, company: 200, before: 29, beam: 10.8, soldiers: 25 }, first: "beaten", end: "carried" },
  { n: 17, name: "Phoenix, by the Didon", lie: "our-bow-on-her-quarter", att: { gundecks: 1, company: 330, before: 20, beam: 12.2, first: 80 }, def: { gundecks: 1, company: 245, before: 13, beam: 11.3, soldiers: 40 }, first: "beaten", end: "beaten" },
  { n: 19, name: "Fougueux, by the Temeraire", lie: "our-fore-chains", att: { gundecks: 2, company: 660, before: 110, beam: 15.6, first: 29 }, def: { gundecks: 2, company: 680, before: 200, beam: 14.8, captain: false, raked: 1 }, first: "carried", end: "carried" },
  { n: 20, name: "Tonnant, by the Algesiras", lie: "our-bow-on-her-quarter", att: { gundecks: 2, company: 755, before: 110, beam: 15, first: 60 }, def: { gundecks: 2, company: 688, before: 35, beam: 15.8, soldiers: 60, captain: false }, first: "beaten", end: "beaten" },
  { n: 21, name: "Aigle, by the Defiance", lie: "side", att: { gundecks: 2, company: 577, before: 30, beam: 14.4, first: 60 }, def: { gundecks: 2, company: 755, before: 135, beam: 14.8, soldiers: 100 }, first: "beaten", end: "beaten" },
  { n: 22, name: "San Augustin, by the Leviathan", lie: "her-bow-on-us", att: { gundecks: 2, company: 623, before: 9, beam: 14.6, first: 60 }, def: { gundecks: 2, company: 711, before: 190, beam: 14.6, raked: 2 }, first: "carried", end: "carried" },
  { n: 26, name: "Centaur, by the Sevolod", lie: "our-bow-on-her-quarter", att: { gundecks: 2, company: 600, before: 130, beam: 14.6, first: 60 }, def: { gundecks: 2, company: 590, before: 10, beam: 14.7, soldiers: 80 }, first: "beaten", end: "beaten" },
  { n: 27, name: "Amethyst, by the Thetis", lie: "side", att: { gundecks: 1, company: 436, before: 80, beam: 12, first: 60, soldiers: 60 }, def: { gundecks: 1, company: 261, before: 23, beam: 11.8, soldiers: 45, grape: true }, first: "beaten", end: "beaten" },
  { n: 27.5, name: "Thetis, by the Amethyst", lie: "side", att: { gundecks: 1, company: 261, before: 60, beam: 11.8, first: 40 }, def: { gundecks: 1, company: 436, before: 210, beam: 12, soldiers: 50, raked: 1, captain: false, officers: true }, first: "carried", end: "carried" },
  { n: 28, name: "Junon, by the Clorinde", lie: "our-bow-on-her-quarter", att: { gundecks: 1, company: 360, before: 6, beam: 12, first: 40 }, def: { gundecks: 1, company: 224, before: 30, beam: 12, captain: false, officers: true }, first: "beaten", end: "beaten" },
  { n: 32, name: "Chesapeake, by the Shannon", lie: "side", att: { gundecks: 1, company: 330, before: 28, beam: 12.2, first: 50, second: { men: 50, after: 60 } }, def: { gundecks: 1, company: 386, before: 75, beam: 12.5, captain: false, officers: true, raked: 1 }, first: "carried", end: "carried" },
  { n: 33.5, name: "Alcmene, by the Venerable", lie: "side", att: { gundecks: 2, company: 590, before: 2, beam: 14.6, first: 60 }, def: { gundecks: 1, company: 319, before: 41, beam: 12, captain: false }, first: "carried", end: "carried" },
];

/**
 * The last check (the plan, "The cases kept aside", 2026-12-31): the American war, from Allen's *Naval History of the American Revolution* (1913) and Clowes, volume 4, books not opened till the model was
 * closed, and run once. By the rules above; a figure marked * is not in the account.
 */
export const ASIDE: Case[] = [
  // "Six of us jumped on her quarter deck"; nine of ours were down, her captain mortally wounded. Both crews * at forty.
  { n: 101, name: "Margaretta, by the Unity", lie: "our-bow-on-her-quarter", att: { company: 40, before: 9, beam: 6, first: 6 }, def: { company: 40, before: 5, beam: 6, captain: false }, first: "carried", end: "carried" },
  // Early in the action, on the weather quarter.
  { n: 102, name: "Bonhomme Richard, by the Serapis", lie: "our-bow-on-her-quarter", att: { gundecks: 1, company: 284, before: 5, beam: 11.5, first: 40 }, def: { gundecks: 1, company: 322, before: 20, beam: 12 }, first: "beaten", end: "beaten" },
  // Two hours later: "a superior number laying under cover with pikes". Her people had come up from the guns below, which were silent.
  { n: 103, name: "The same, the second time", lie: "side", att: { gundecks: 1, company: 284, before: 100, beam: 11.5, first: 40 }, def: { company: 322, before: 130, beam: 12 }, first: "beaten", end: "beaten" },
  { n: 104, name: "Jack, by the Observer", lie: "her-bow-on-our-quarter", att: { company: 173, before: 10, beam: 8.5, first: 40 }, def: { company: 60, before: 10, beam: 7, captain: false }, first: "beaten", end: "beaten" },
  { n: 105, name: "Flora, by the Nymphe", lie: "side", att: { gundecks: 1, company: 291, before: 68, beam: 11.5, first: 40, unled: true }, def: { gundecks: 1, company: 259, before: 9, beam: 11.6, soldiers: 30 }, first: "beaten", end: "beaten" },
  { n: 105.5, name: "Nymphe, by the Flora", lie: "side", att: { gundecks: 1, company: 259, before: 15, beam: 11.6, first: 40 }, def: { gundecks: 1, company: 291, before: 68, rushed: 40, beam: 11.5, captain: false }, first: "carried", end: "carried" },
];
