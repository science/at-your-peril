/** The aim of the moment while vessels are out from under a battery to look at us (docs/design/called-on-deck.md). */
import type { LevelStep } from "./level-orders.ts";
import type { World } from "./world.ts";

export function sortieStep(world: World): LevelStep | null {
  const s = world.sortie;
  if (!s) return null;
  if (s.watch.over) return { aim: "The day is over." };
  const fit = "and be fit for the night of the sixth.";
  switch (s.mood) {
    case "coming": case "looking": return { aim: `Fight them, draw them off, cut one off from the others, or leave them; ${fit}` };
    case "following": return { aim: `They follow. Bring them as far from their battery as they will come, and choose your moment to turn; ${fit}` };
    case "fighting": return { aim: `Close with them, or get clear of their long guns; ${fit}` };
    case "home": return s.watch.done !== undefined ? { aim: "They are in under their guns. Leave them, or go in after them." } : { aim: `They are running for their guns. Cut one off if you can; ${fit}` };
  }
}
