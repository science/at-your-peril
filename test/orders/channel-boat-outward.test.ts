/** A boat coming out over the pilot's bar to a ship anchored outside it (the lead's 7, 2026-12-30): she pulled to and fro across the lip of it for an hour, after a point abeam of her. */
import { expect, it } from "vitest";
import { onTheLine, PILOTS_LINE, byTheLine } from "../../src/coast/pilots-bay.ts";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { boatInPlace } from "../../src/orders/boats.ts";
import { outByLine } from "../../src/orders/channel.ts";
import { ours } from "../../src/orders/world.ts";
import { at, say, sessionOf, until } from "../support/pool.ts";

const outside = () => {
  const w = pilotsLevel(1), me = ours(w);
  Object.assign(me.ship, onTheLine(-2900, 150), { heading: PILOTS_LINE + 180, u: 0, v: 0, r: 0 });
  for (const sail of Object.values(me.ship.sails)) sail.stage = "furled";
  me.crew.helm.order = { kind: "course", heading: PILOTS_LINE + 180 };
  w.t = at(15, 45); delete w.reckoned; delete w.channel!.planning;
  const s = sessionOf(w); say(s, "let go the anchor");
  return { s, w };
};

it("the point a boat steers for on her way out is ahead of her till she is over the bar", () => {
  const { w } = outside(), to = onTheLine(-2900, 150);
  for (const along of [-1000, -1700, -1749]) expect(byTheLine(outByLine(w, onTheLine(along, 60), to)!).along).toBeLessThan(along - 50);
  expect(byTheLine(outByLine(w, onTheLine(-1749), onTheLine(-1790))!).along).toBeCloseTo(-1790, 0); // no further than where she is bound
});

it("recalled from the beach to the ship outside, she comes straight home", () => {
  const { s, w } = outside();
  say(s, "send the cutter in without the passengers"); say(s, "yes"); say(s, "wait 59"); say(s, "recall the cutter");
  const said = until(s, () => boatInPlace(w) === "first-cutter", 50);
  expect(said).not.toMatch(/no nearer/);
}, 120_000);
