import { LESSONS, lessonLevel } from "../../../src/learn/lessons.ts";

/**
 * What the address of the game's page may ask for, and no more (docs/design/the-public-site.md, "The address"): a level from this list, and how the deck is drawn. Anything else in it
 * is passed over, so that a link cannot start the game with its options for testing.
 */
export const LEVELS: readonly string[] = ["career", ...LESSONS.map((l) => lessonLevel(l.id)), "out-and-back", "out-and-back-tide", "windward-leeward", "triangle", "narrows", "bring-to", "hoy", "boat", "great-guns", "sham-fight"];
/** The game as players have it (args.ts): no paid service, and a day at sea kept. */
export const FOR_PLAYERS: readonly string[] = ["--players", "--offline", "--keep-day"];

export function argsFor(search: string): string[] {
  const level = new URLSearchParams(search).get("level");
  return [...FOR_PLAYERS, ...(level && LEVELS.includes(level) ? [level] : [])];
}
/** The deck's own part of the address. */
export function deckQuery(search: string): string {
  const q = new URLSearchParams(search), view = q.get("view"), out = new URLSearchParams();
  if (view === "old" || view === "new") out.set("view", view);
  if (q.get("quality") === "low") out.set("quality", "low");
  return out.size ? `?${out}` : "";
}
