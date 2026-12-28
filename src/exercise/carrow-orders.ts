/**
 * Sir Edmund Carrow's orders for the first command, in one place: read in the pages before the career's first mission (intro.ts), and the level's written
 * orders on deck (docs/design/all-on-the-page.md, P1). What they ask at each moment of the day is in convoy-aims.ts.
 */
import type { LevelOrders } from "../orders/level-orders.ts";
import { ORDERED } from "./calendar.ts";

export const CARROW = "Admiral Sir Edmund Carrow, K.B., Commander-in-Chief of His Majesty's ships and vessels employed in the Channel Soundings";

/** What he is to do, and then what he is to learn and when he is to come in. */
export const carrowOrders = (ship: string): [string, string] => [
  `You are hereby required and directed to proceed without loss of time in His Majesty's Sloop the ${ship} under `
    + "your command off the coast of Brittany, and to cruise between the Île de Batz and the Penmarks for the space of five "
    + "weeks, intercepting the enemy's armed vessels and coasting trade bound for Brest, which you are to take, sink, burn or "
    + "otherwise destroy.",
  "You are to gather what intelligence you can of the enemy's ships in Brest and the movements of his "
    + "convoys, and to rejoin me at the rendezvous off Ushant at the end of that time, or sooner should you learn anything "
    + "of consequence. Hereof you are not to fail, as you will answer the contrary at your peril. For which this shall "
    + "be your order.",
];
export const GIVEN = `Given under my hand in Plymouth Sound, ${ORDERED}.`;

/** The same as the level's written orders: addressed to her commander, whose name the day by itself does not know. */
export function firstCommandOrders(ship: string): LevelOrders {
  const [service, intelligence] = carrowOrders(ship);
  return {
    id: "first-command", from: CARROW,
    heads: ["The cruise", "Intelligence, and the rendezvous"],
    lines: [service, `${intelligence}\n\nTo the Commander of His Majesty's Sloop the ${ship}. ${GIVEN}`],
  };
}
