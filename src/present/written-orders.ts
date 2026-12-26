/**
 * The captain's written orders whole (docs/design/all-on-the-page.md, P1; the user's UAT, 2026-12-26): the one source of what `orders` prints and
 * what the page shows, in the Orders tab and in the cabin. A level's come in paragraphs with a heading each; a trial's as one paper.
 */
import { trialInHand } from "../exercise/board.ts";
import { boardOrders, trialOrders } from "../exercise/orders.ts";
import { accomplishedTasks } from "../exercise/progress.ts";
import type { World } from "../orders/world.ts";

export interface WrittenOrders { from: string | null; parts: { head: string; text: string }[] }

/** The paragraphs as they are printed, without how they stand. */
export function ordersText(world: World): string[] {
  const lo = world.levelOrders;
  if (lo) return [`YOUR ORDERS (from ${lo.from})`, ...lo.lines];
  return world.exercise && (!world.board || trialInHand(world)) ? trialOrders(world) : boardOrders(world, world.board ? accomplishedTasks(world.board.progress) : []);
}

export function writtenOrders(world: World): WrittenOrders | null {
  const lo = world.levelOrders;
  if (lo) return { from: lo.from, parts: lo.lines.map((text, i) => ({ head: lo.heads[i] ?? "And further", text })) };
  const text = ordersText(world);
  return text.length ? { from: null, parts: [{ head: "The orders in full", text: text.join("\n\n") }] } : null;
}
