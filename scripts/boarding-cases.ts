/**
 * The cases the deck fight is measured by (docs/design/boarding-while-fighting.md, "B1's figures"; the accounts, docs/references/boarding-cases.md, by the same numbers).
 * Written before the first measure. "att" is the side that goes over. A figure marked * is not in the account: where there is only a total, half of the loser's men and a third
 * of the winner's fell before; where there is nothing at all, a guess from the kind of vessel. Temper is ordinary unless the account speaks of it before the rush.
 */
export type Lie = "side" | "her-bow-on-us" | "our-bow-on-her-quarter" | "our-fore-chains" | "her-bow-on-our-quarter";
export interface Band { company: number; before: number; beam: number; quality?: number; captain?: false; soldiers?: number }
export interface Case {
  n: number; name: string; lie: Lie;
  att: Band & { first: number; second?: { men: number; after: number }; rushes?: number };
  /** `raked`: so many raking broadsides just before, by the account. A captain down (above) is a shock too. Each is rolled by nerve.ts's odds, and a party that breaks leaves only its core. */
  def: Band & { raked?: number; /** Still at their guns, and not called. */ surprised?: true; /** A gun that bears on the boarders, with grape. */ grape?: true };
  /** What happened: the first rush, and the end. */
  first: "beaten" | "carried"; end: "beaten" | "carried";
}
export const CASES: Case[] = [
  // Odd: to correct by.
  { n: 1, name: "Antelope, boarded by the Atalante", lie: "side", att: { company: 65, before: 4, beam: 6.5, first: 25, rushes: 3 }, def: { company: 26, before: 2, beam: 7, soldiers: 5 }, first: "beaten", end: "beaten" },
  { n: 19, name: "Lord Nelson, by the Bellone", lie: "side", att: { company: 260, before: 10, beam: 10, first: 60, rushes: 2 }, def: { company: 102, before: 18, beam: 11 }, first: "beaten", end: "carried" },
  { n: 21, name: "Buonaparte, by the Hippomenes", lie: "her-bow-on-us", att: { company: 120, before: 4, beam: 9, first: 40, quality: -2 }, def: { company: 146, before: 10, beam: 8.5 }, first: "beaten", end: "beaten" },
  { n: 25, name: "Phaeton, by the Pique", lie: "side", att: { company: 250, before: 5, beam: 12, first: 30, second: { men: 40, after: 120 } }, def: { company: 120, before: 25, beam: 9 }, first: "beaten", end: "carried" },
  { n: 31, name: "Cherokee, by the Aimable-Nelly", lie: "side", att: { company: 60, before: 2, beam: 6.5, first: 30 }, def: { company: 75, before: 1, beam: 9.3, soldiers: 12 }, first: "beaten", end: "beaten" },
  { n: 31.5, name: "Aimable-Nelly, by the Cherokee", lie: "side", att: { company: 75, before: 2, beam: 9.3, first: 35 }, def: { company: 60, before: 8, beam: 6.5 }, first: "carried", end: "carried" },
  { n: 33, name: "Barbier-de-Seville, by the Phipps", lie: "side", att: { company: 75, before: 0, beam: 9, first: 35 }, def: { company: 60, before: 11, beam: 6.5, surprised: true }, first: "carried", end: "carried" },
  { n: 35, name: "Mamelouck, by the Rosario", lie: "side", att: { company: 75, before: 1, beam: 9, first: 35 }, def: { company: 45, before: 3, beam: 6.5 }, first: "carried", end: "carried" },
  { n: 37, name: "Guadeloupe, by the Tactique", lie: "side", att: { company: 150, before: 12, beam: 9.5, first: 50 }, def: { company: 102, before: 5, beam: 9, soldiers: 15 }, first: "beaten", end: "beaten" },
  { n: 45, name: "Frolic, by the Wasp", lie: "her-bow-on-us", att: { company: 135, before: 12, beam: 9.4, first: 40 }, def: { company: 110, before: 58, beam: 9.3, captain: false, raked: 2 }, first: "carried", end: "carried" },
  { n: 51, name: "Wasp, by the Reindeer", lie: "our-bow-on-her-quarter", att: { company: 118, before: 45, beam: 9, first: 30 }, def: { company: 173, before: 15, beam: 9.6, soldiers: 20 }, first: "beaten", end: "beaten" },
  { n: 51.5, name: "Reindeer, by the Wasp", lie: "her-bow-on-our-quarter", att: { company: 173, before: 18, beam: 9.6, first: 50 }, def: { company: 118, before: 60, beam: 9, captain: false }, first: "carried", end: "carried" },
  // Even: held back till B1 is done.
  { n: 16, name: "Gamo, by the Speedy", lie: "side", att: { company: 54, before: 8, beam: 7.8, first: 26, second: { men: 20, after: 5 } }, def: { company: 319, before: 35, beam: 10.5, captain: false, soldiers: 45 }, first: "carried", end: "carried" },
  { n: 18, name: "Virgen del Rosario, by the Pasley", lie: "her-bow-on-us", att: { company: 54, before: 5, beam: 7, first: 30 }, def: { company: 94, before: 12, beam: 7 }, first: "carried", end: "carried" },
  { n: 22, name: "Lilly, by the Dame Ambert", lie: "her-bow-on-our-quarter", att: { company: 140, before: 6, beam: 8.5, first: 40, rushes: 9 }, def: { company: 80, before: 18, beam: 8.5 }, first: "beaten", end: "carried" },
  { n: 26, name: "Phosphorus, by a lugger", lie: "side", att: { company: 75, before: 4, beam: 6.5, first: 30, rushes: 3 }, def: { company: 24, before: 2, beam: 7.5 }, first: "beaten", end: "beaten" },
  { n: 28, name: "Windsor Castle, by the Jeune-Richard", lie: "side", att: { company: 92, before: 6, beam: 7, first: 40, rushes: 2 }, def: { company: 28, before: 4, beam: 7, grape: true }, first: "beaten", end: "beaten" },
  { n: 28.5, name: "Jeune-Richard, by the Windsor Castle", lie: "side", att: { company: 28, before: 10, beam: 7, first: 6 }, def: { company: 92, before: 50, beam: 7 }, first: "carried", end: "carried" },
  { n: 30, name: "Carnation, by the Palinure", lie: "side", att: { company: 100, before: 10, beam: 9, first: 25 }, def: { company: 117, before: 35, beam: 9.3, captain: false, soldiers: 12 }, first: "carried", end: "carried" },
  { n: 32, name: "Briseis, by the Sans-Souci", lie: "side", att: { company: 55, before: 10, beam: 6.5, first: 25, rushes: 3 }, def: { company: 75, before: 5, beam: 9.3, soldiers: 12 }, first: "beaten", end: "beaten" },
  { n: 34, name: "Rinaldo, by the Maraudeur", lie: "our-fore-chains", att: { company: 85, before: 2, beam: 6.5, first: 35 }, def: { company: 65, before: 0, beam: 9.3, soldiers: 10 }, first: "beaten", end: "beaten" },
  { n: 34.5, name: "Maraudeur, by the Rinaldo", lie: "our-fore-chains", att: { company: 65, before: 0, beam: 9.3, first: 30 }, def: { company: 85, before: 5, beam: 6.5, captain: false }, first: "carried", end: "carried" },
  { n: 44, name: "Laura, by the Diligent", lie: "our-bow-on-her-quarter", att: { company: 100, before: 6, beam: 7.5, first: 40, rushes: 5 }, def: { company: 41, before: 8, beam: 6.5 }, first: "beaten", end: "carried" },
  { n: 46, name: "Dominica, by the Decatur", lie: "our-bow-on-her-quarter", att: { company: 103, before: 6, beam: 7, first: 40, rushes: 3 }, def: { company: 66, before: 15, beam: 7 }, first: "beaten", end: "carried" },
];
