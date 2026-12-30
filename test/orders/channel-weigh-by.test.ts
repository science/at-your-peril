/** Questions that a newcomer asked at anchor in the pool, and had answered beside the point or not at all (docs/review/mission-2-night-of-the-28th.md, "Left"). */
import { describe, expect, it } from "vitest";
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, submit, type Session } from "../../src/cli/session.ts";
import { barWater } from "../../src/orders/channel.ts";
import { soldiersOf } from "../../src/orders/ferry.ts";
import { ours } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => pilotsLevel(1));
const session = (w = start()) => createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
const inPool = keptWorld(() => {
  const w = start(), me = ours(w);
  Object.assign(me.ship, onTheLine(0, 0), { heading: PILOTS_LINE + 180, u: 0, v: 0, r: 0 });
  for (const sail of Object.values(me.ship.sails)) sail.stage = "furled";
  me.crew.helm.order = { kind: "course", heading: PILOTS_LINE + 180 }; w.t = 8.2 * 3600; delete w.reckoned; delete w.channel!.planning;
  const s = session(w); execute(s, "let go the anchor"); execute(s, "wait 6"); return w;
});
const both = async (s: () => Session, line: string) => [execute(s(), line).join("\n"), (await submit(s(), line)).join("\n")];

describe("in the pool", () => {
  it.each(["can the boats meet us outside?", "can the cutter catch us up under way?", "could they follow us out over the bar?"])("%s is a question, and nothing is ordered", async (line) => {
    const s = session(inPool());
    for (const said of [execute(s, line).join("\n"), (await submit(s, line)).join("\n")]) expect(said).toMatch(/They can, sir.*none for them to come to the beach by after .*half past seven.*\(have the boats meet us outside\)/s);
    expect(soldiersOf(s.clock.world)!.ferried!.outside).toBeFalsy();
  });
  it("the water gone from the beach, there is nobody for them to bring", () => { const w = inPool(); w.t = 11.75 * 3600; expect(execute(session(w), "can the boats meet us outside?").join("\n")).toMatch(/no water left for them to come to the beach/); });
  it.each(["one boat more", "one more boatload", "one more boatload and then we go"])("%s sends the cutter", async (line) => {
    for (const said of await both(() => session(inPool()), line)) expect(said).toBe(execute(session(inPool()), "send the cutter for soldiers").join("\n"));
  });
  it("she has time for all of them, said as English", () => { expect(execute(session(inPool()), "how many trips can we make?").join("\n")).toMatch(/time enough for the hundred and twenty still to come/); });
  it.each(["when must we weigh?", "when should we leave?", "when do we get out?", "how long will it take us to get out?", "what time must we be out?", "how late can we stay?", "how long can we stay here?", "when must we be out over the bar?", "when does the bar shut?", "how long till the bar shuts?"])("%s", async (line) => {
    for (const said of await both(() => session(inPool()), line)) expect(said).toMatch(/weigh by half past six/), expect(said).toMatch(/quarter past seven/), expect(said).not.toMatch(/There is, Captain/);
  });
  it.each(["how long is a trip from here?", "how long does each trip take?", "how long is each trip?"])("%s", async (line) => { for (const said of await both(() => session(inPool()), line)) expect(said).toMatch(/about ten minutes. pull to the cove.*back by five/s); });
  it("shut in by the bar, he says when it opens", () => { const w = inPool(); w.t = barWater(w)!.until + 600; expect(execute(session(w), "when must we weigh?").join("\n")).toMatch(/shut.*till about|till the morning/s); });
});
it.each([["anchor when we are in the pool", "anchor in the pool"], ["let go when we're in the pool", "anchor in the pool"], ["stand in to the cove", "make for the cove"]])("%s", async (line, as) => {
  for (const said of await both(() => session(), line)) expect(said).toBe(execute(session(), as).join("\n"));
});
it("outside, it is the water on the bar that he is told of", async () => { for (const said of await both(() => session(), "when must we be out?")) expect(said).toMatch(/quarter to four.*quarter past seven/s); });
it.each(["can we anchor outside the sands?", "could we lie outside the sands?", "may we anchor outside the sands?"])("%s is a question, and nothing is done", async (line) => {
  const s = session(), order = ours(s.clock.world).crew.helm.order;
  for (const said of [execute(s, line).join("\n"), (await submit(s, line)).join("\n")]) expect(said).toMatch(/We can, sir.*load of the soldiers back with them.*that trip and no other.*\(anchor outside the sands\)/s);
  expect(ours(s.clock.world).crew.helm.order).toEqual(order); expect(ours(s.clock.world).comingTo).toBeFalsy();
});
