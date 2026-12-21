/**
 * Whether a vessel has struck, as the truth has it and as our people know it (T154, the user's UAT, 2026-12-20): "Any
 * question about the status of a ship should include "surrendered" or "struck" if that status is true." One rule for
 * every answer about her (make-of, "has she struck?") and every label (the deck's marks, the chart's pencil, the god view).
 */
import { shipSees, vesselTarget } from "./clarity.ts";
import { ours, type Vessel, type World } from "./world.ts";

/**
 * Her state as to striking: our prize; struck, colours down and not yet ours; ruled beaten by the umpires in an exercise
 * (in the first command a beaten escort has struck); struck and making sail again (T151).
 */
export type StruckState = "prize" | "struck" | "beaten" | "ran";

/** Her state by the truth, or null if she has never struck. */
export function struckState(world: World, v: Vessel): StruckState | null {
  const cv = world.convoy?.vessels.find((x) => x.id === v.id);
  if (cv?.state === "taken" || v.prize) return "prize";
  if (cv?.state === "struck") return "struck";
  if (v.rulings?.beaten) return cv ? "struck" : "beaten";
  if (cv?.struckAt !== undefined) return "ran";
  return null;
}

/** When she struck or was ruled beaten (s), if she has. */
function struckSince(world: World, v: Vessel): number | undefined {
  return world.convoy?.vessels.find((x) => x.id === v.id)?.struckAt ?? v.rulings?.beaten?.t;
}

/**
 * Her state as our people know it: in sight, as she is (her colours seen down, the umpires' signal, our boat's word); out
 * of sight, as she was when last seen (`seen` false). A prize of ours is known wherever she is: our people are in her.
 */
export function struckKnown(world: World, v: Vessel, me: Vessel = ours(world)): { state: StruckState; seen: boolean } | null {
  const state = struckState(world, v);
  if (!state) return null;
  if (state === "prize" || shipSees(world, me, vesselTarget(v))) return { state, seen: true };
  const k = me.known?.list[v.id], since = struckSince(world, v);
  return k && since !== undefined && since <= k.last.t ? { state: "struck", seen: false } : null;
}

/** Each state in a label's word (T154, 4). */
export const STRUCK_WORDS: Record<StruckState, string> = { prize: "prize", struck: "struck", beaten: "ruled beaten", ran: "struck, making sail" };

/** Her state in a label's word as our people know it: "struck", "prize", "ruled beaten"; nothing if she has not struck. */
export function struckLabel(world: World, v: Vessel, me: Vessel = ours(world)): string | undefined {
  const s = struckKnown(world, v, me);
  return s ? STRUCK_WORDS[s.state] : undefined;
}

/**
 * The first words of any answer about her (T154, 1): "The Vigilante has struck, sir." `Name` is her name as said,
 * capitalised. Null if she has not struck, or our people cannot know it.
 */
export function struckLead(world: World, v: Vessel, Name: string): string | null {
  const s = struckKnown(world, v);
  if (!s) return null;
  if (s.state === "prize") return `${Name} is our prize, sir.`;
  if (!s.seen) return `${Name} had struck when last seen, sir.`;
  return s.state === "beaten" ? `${Name} is ruled beaten, sir.` : s.state === "ran" ? `${Name} struck, sir, and is making sail.` : `${Name} has struck, sir.`;
}
