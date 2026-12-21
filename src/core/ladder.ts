/**
 * The words of the captain's walk to his cabin and his climb back to the deck (T152, the user's UAT: going below is
 * not a slow page but time taken), shared by the terminal and the deck page.
 */
export function ladderPhrase(to: "deck" | "below"): string {
  return to === "below" ? "Walking from the deck to your cabin" : "Climbing from your cabin to the deck";
}

/** The whole seconds left on the ladder, at game time `t`, for one arriving at `arrives`. */
export function ladderSecondsLeft(arrives: number, t: number): number {
  return Math.max(0, Math.ceil(arrives - t - 1e-9));
}
