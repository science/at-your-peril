/**
 * Questions of the ship's state answered in code (jev-only-orders.md, T148, c): the model only deflected them ("You'd
 * best ask that of the officer who keeps that reckoning"). Whether we are at quarters, and whether a vessel has struck,
 * by what our people see.
 */
import { shipSees, vesselTarget } from "../orders/clarity.ts";
import { spokenName } from "../orders/known.ts";
import { clearingLeft } from "../orders/quarters.ts";
import { hasStruck } from "../orders/strike.ts";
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
  if (!shipSees(world, ours(world), vesselTarget(v))) return `${Name} is not in sight, sir.`;
  return hasStruck(world, v) || v.rulings?.beaten ? `Yes, sir: ${name} has struck.` : `No, sir: ${name} has not struck.`;
}
