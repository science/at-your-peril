/**
 * The words of the captain's walk to his cabin and his climb back to the deck (T152, the user's UAT: going below is
 * not a slow page but time taken), and of his way up the shrouds and down them (T312), shared by the terminal and the deck page.
 */
export function ladderPhrase(to: "deck" | "below" | "aloft", inShrouds = false): string {
  if (to === "aloft") return "Climbing the shrouds to the crosstrees";
  if (inShrouds) return to === "deck" ? "Coming down from aloft" : "Coming down from aloft, and below to your cabin";
  return to === "below" ? "Walking from the deck to your cabin" : "Climbing from your cabin to the deck";
}

/** The whole seconds left on the ladder, at game time `t`, for one arriving at `arrives`. */
export function ladderSecondsLeft(arrives: number, t: number): number {
  return Math.max(0, Math.ceil(arrives - t - 1e-9));
}
