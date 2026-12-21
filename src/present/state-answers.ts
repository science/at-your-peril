/**
 * Questions of the ship's state answered in code (jev-only-orders.md, T148, c): the model only deflected them ("You'd
 * best ask that of the officer who keeps that reckoning"). Whether we are at quarters, and whether a vessel has struck,
 * by what our people see.
 */
import { shipSees, vesselTarget } from "../orders/clarity.ts";
import { spokenName } from "../orders/known.ts";
import { clearingLeft } from "../orders/quarters.ts";
import { colours } from "../orders/colours.ts";
import { struckKnown } from "../orders/struck-known.ts";
import type { World } from "../orders/world.ts";
import { ours } from "../orders/world.ts";
import { timeWords } from "../exercise/orders.ts";

/** "Are we at quarters yet?": the first lieutenant's answer. */
export function quartersAnswer(world: World): string {
  const v = ours(world);
  if (!v.quarters) return "No, sir: the people are at their watch stations.";
  const left = clearingLeft(world, v);
  if (left > 0) return `The drum has beat, sir: we'll be cleared for action in ${timeWords(Math.max(60, left))}.`;
  return "Yes, sir: cleared for action, every man at his station.";
}

/** "Has the Vigilante struck?": the vessel named, else the one just named or the guns' target; by what is seen of her. */
export function struckAnswer(world: World, of?: string): string {
  const id = of ?? world.named?.id ?? ours(world).guns?.target ?? null;
  const v = id ? world.ships.find((s) => s.id === id && s !== ours(world)) : undefined;
  if (!v) return "Which vessel, sir?";
  const name = spokenName(world, v.id) ?? "she", Name = name.charAt(0).toUpperCase() + name.slice(1);
  // As our people know it (T154): in sight as she is, out of sight as she was when last seen; our prize wherever she is.
  const known = struckKnown(world, v);
  if (known?.state === "prize") return `Yes, sir: ${name} is our prize.`;
  if (known && !known.seen) return `${Name} had struck when last seen, sir.`;
  if (!shipSees(world, ours(world), vesselTarget(v))) return `${Name} is not in sight, sir.`;
  if (known) return known.state === "beaten" ? `Yes, sir: ${name} is ruled beaten.` : known.state === "ran" ? `${Name} struck, sir, and is making sail.` : `Yes, sir: ${name} has struck.`;
  return colours(v) ? "No, sir: her colours are still flying." : "No, sir: she shows none.";
}
