/** The night played from three boats in tow, by several captains' orders (test/support/three-in-tow.ts). */
import type { World } from "../../src/orders/world.ts";
import { soldiers } from "./pool.ts";
import { BOATS, CUTTER, JOLLY, LAUNCH, outside, type Line } from "./three-in-tow.ts";

/** The boats kept alongside for the tide, and he asked whether one more is to go. */
const held = (w: World) => soldiers(w).ferried!.held === "told";
/** Their light seen, and told to the captain. */
const lit = (w: World) => !!w.lanterns?.[0]?.watch?.told;
const signalled = (w: World) => w.lanterns?.[0]?.answered !== undefined;
const met = (w: World) => !!soldiers(w).ferried!.contact;
/** As the user gave them, in his own words: the boats got ready one by one, the four kept aboard and then put into the jolly boat, the launch in ahead to wait, the cutter after her, and then left to go to and fro. */
export const HIS: Line[] = [
  { at: 0, say: "load the jolly boat" },
  { at: 1, say: "No, keep the four on deck" },
  { at: 2, say: "keep the four on the ship" },
  { at: 2.5, say: "Do not load the four french onto the jolly boat" },
  { at: 5, say: "load the cutter" },
  { at: 5.5, say: "load the launch" },
  { at: 12, say: "ready the launch" },
  { at: 12.5, say: "send the launch to shore", to: [LAUNCH] },
  { at: met, say: "put the four into the jolly boat" },
  { at: 41, say: "send the jolly boat to shore" },
  { at: 41.5, say: "send the cutter to shore", to: [CUTTER] },
  { at: held, say: "send all the boats" },
  { at: held, say: "send all the boats" },
];
/** Yes to a boat for the soldiers, and to M. de Kergoat; no to the four in a boat got ready. */
export const answer = (kind: string): string | null => (kind === "early-for-men" || kind === "launch-offered" || kind === "boat-idle" || kind === "leave-aboard" ? "yes" : kind === "seats-offered" || kind === "four-next" ? "no" : null);

export interface Plan { lines: Line[]; start?: (seed: number) => World; answer?: (kind: string) => string | null }
/** The boats kept for the tide are sent once more, twice over. */
const MORE: Line[] = [{ at: held, say: "send all the boats" }, { at: held, say: "send all the boats" }];
const after = (min: number, say: string, more: Partial<Line> = {}): Line => ({ at: min, say, ...more });
export const PLANS: Record<string, Plan> = {
  his: { lines: HIS },
  // The launch first, and the others when she has met them.
  "launch-first": { lines: [after(1, "send the launch in to wait for the soldiers", { to: [LAUNCH] }), { at: met, say: "send the cutter to shore", to: [CUTTER] }, after(40, "send the passengers in the jolly boat"), ...MORE] },
  // All three by one order, and the four when they have been once.
  "all-at-once": { lines: [after(10, "send all the boats", { to: BOATS }), { at: met, say: "send all three boats", to: BOATS }, after(75, "send the passengers in the cutter"), ...MORE] },
  // The four down into the cutter before the light, and she and the rest sent at it.
  "four-in-cutter": { lines: [after(1, "load the four into the cutter"), after(20, "load the launch"), { at: lit, say: "answer with one light" }, { at: signalled, say: "send the cutter to shore" }, after(50, "send the launch and the jolly boat for the soldiers", { to: [LAUNCH, JOLLY] }), after(60, "send the cutter for the soldiers", { to: [CUTTER] }), ...MORE] },
  // The four never spoken of but to be kept.
  "four-kept": { lines: [after(1, "keep the four aboard"), after(2, "send all the boats", { to: BOATS }), ...MORE] },
  // One called back in the middle, left a while, and sent again.
  recalled: { lines: [after(10, "send all the boats", { to: BOATS }), after(70, "recall the cutter", { off: [CUTTER] }), after(95, "send the cutter to shore", { to: [CUTTER] }), ...MORE] },
  // She weighs with them out.
  weighing: { lines: [after(10, "send all the boats", { to: BOATS }), after(95, "weigh anchor", { off: BOATS })] },
  // From outside the sands: at anchor, and hove to.
  "anchored-outside": { start: (seed) => outside(seed, true), lines: [after(5, "send all the boats", { to: BOATS }), { at: met, say: "send the passengers in the cutter" }] },
  "hove-to-outside": { start: (seed) => outside(seed, false), lines: [after(5, "send all the boats", { to: BOATS }), { at: met, say: "send the passengers in the cutter" }] },
};
