/**
 * The three boats towed in through the channel, and the night played in the user's own words (his play, 2026-12-31: "the cutter was towed, then sent to shore, then apparently it came back and was put on a
 * painter to tow again, and I had to order to go back to shore ... now the jolly boat is in tow!"), and by other captains. What must be so at every step is in test/support/three-in-tow.ts; the plans in
 * three-in-tow-plans.ts, of which these are five. `npx tsx scripts/three-in-tow.ts` plays them all, at other seeds.
 */
import { describe, expect, it } from "vitest";
import type { World } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";
import { answer, PLANS, type Plan } from "../support/three-in-tow-plans.ts";
import { BOATS, CUTTER, dutyOf, menIn, nameOf, playNight, threeInTow } from "../support/three-in-tow.ts";
import { four, say, sessionOf, soldiers, until } from "../support/pool.ts";

const play = async (name: string, seed = 1) => { const p: Plan = PLANS[name]!, a = await playNight((p.start ?? threeInTow)(seed), p.lines, { answer: p.answer ?? answer }); expect(a.wrong, a.said.join("\n")).toEqual([]); return a; };

describe("the three boats towed in", () => {
  it("as he played it: each boat goes till they are all aboard, and none is sent twice", async () => {
    const { w } = await play("his"); expect(four(w).where).toBe("ashore"); expect(soldiers(w).where).toBe("ship");
  }, 300_000);
  it("all three sent by one order, and the four with the cutter later", async () => {
    const { w } = await play("all-at-once", 2); expect(four(w).where).toBe("ashore"); expect(soldiers(w).where).toBe("ship");
  }, 300_000);
  it("the four into the cutter before the light, and the others after her", async () => {
    const { w } = await play("four-in-cutter", 3); expect(four(w).where).toBe("ashore"); expect(soldiers(w).ferried!.aboard).toBeGreaterThan(100);
  }, 300_000);
  it("the cutter called back in the middle, and sent again", async () => {
    const { w } = await play("recalled"); expect(four(w).where).toBe("ship"); expect(soldiers(w).where).toBe("ship");
  }, 300_000);
  it("hove to outside the sands, with the one place at her side", async () => {
    const { w } = await play("hove-to-outside"); expect(soldiers(w).ferried!.aboard).toBeGreaterThan(12);
  }, 300_000);
});

/** At the work an hour: the cutter and the jolly boat at the side with men coming up out of them, or the cutter on her way back with her load. */
const working = (ready: (w: World) => boolean) => keptWorld(() => {
  const w = threeInTow(), s = sessionOf(w);
  Object.assign(four(w), { where: "ashore", place: "cove", met: true }); soldiers(w).place = "cove"; w.officers.silenced.push("launch-offered");
  for (const id of BOATS) say(s, `send the ${nameOf[id]} to shore`);
  until(s, () => ready(w), 60);
  return w;
});
const STATES = {
  "men coming up out of the cutter": working((w) => !!soldiers(w).ferried!.sides?.[CUTTER]),
  "the cutter coming back with her load": working((w) => dutyOf(w, CUTTER) === "returning" && menIn(w, CUTTER) > 0),
};
const ORDERS = ["hoist in the cutter", "veer the cutter astern", "recall the cutter", "send the cutter to shore", "load the cutter", "bring the cutter forward", "belay the cutter", "recall the boats", "hoist in all the boats", "send all the boats", "weigh anchor"];
/** The orders that end the going to and fro, and the boats they end it for. */
const CALLS_OFF: Record<string, string[]> = { "recall the cutter": [CUTTER], "bring the cutter forward": [CUTTER], "belay the cutter": [CUTTER], "hoist in the cutter": [CUTTER], "veer the cutter astern": [CUTTER], "recall the boats": [...BOATS], "hoist in all the boats": [...BOATS] };
describe("an order given of a boat with men in her", () => {
  it.each(Object.keys(STATES).flatMap((state) => ORDERS.map((order) => [state, order] as const)))("%s: %s", async (state, order) => {
    const a = await playNight(STATES[state as keyof typeof STATES](), [{ at: 0, say: order, off: CALLS_OFF[order] ?? [] }], { minutes: 15, answer });
    expect(a.wrong, a.said.join("\n")).toEqual([]);
  }, 120_000);
});
