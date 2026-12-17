import { describe, expect, it } from "vitest";
import { setHelmOrder } from "../../src/crew/helmsman.ts";
import { LAY_OUT, heaveTo, layOut, tackleOf } from "../../src/orders/anchors.ts";
import { describeEvent } from "../../src/present/text.ts";
import type { World } from "../../src/orders/world.ts";
import { floorDepth, rideFor, sloopOnTheAnchorage } from "./support.ts";

/**
 * The sloop aground by the head on the test anchorage's sand, heading south into shoaler water, a light
 * northerly holding her on: the tide set so her forefoot lacks `lack` m. Her bowers, stream and kedge bent.
 */
function aground(lack: number, o: { sea?: number } = {}) {
  const w = sloopOnTheAnchorage({ heading: 180, speedKn: 0, windKn: 6, windFrom: 0, preset: "bare poles" });
  const v = w.ships[0]!;
  if (o.sea !== undefined) w.sea.waveHeight = o.sea;
  setHelmOrder(v.crew.helm, { kind: "rudder", angle: 0 });
  setTide(w, v.cls.hull.draught - lack - floorDepth(v.ship.y - v.cls.hull.lwl / 2));
  for (const a of tackleOf(v)) a.bent = true;
  rideFor(w, 1);
  if (!v.ship.aground) throw new Error("not aground");
  return { w, v };
}

function setTide(w: World, z0: number): void {
  w.coast = { ...w.coast!, tide: { port: "test", constants: { z0: 0, terms: {} }, minutes: 0, ratio: 1, z0 } };
}

/** Lay an anchor out astern (north) and wait until it is down, then heave in on it to a short stay (40 m), never up and down. */
function layOutAndHeave(w: World, id: "kedge" | "stream" | "best-bower", minutes = 60) {
  const v = w.ships[0]!;
  const answer = layOut(w, v, id, { bearing: 0, distance: 150 });
  if (!answer.ok) throw new Error(answer.why);
  const laid = rideFor(w, answer.seconds! / 60 + 0.5);
  const a = tackleOf(v).find((x) => x.id === id)!;
  expect(a.where).toBe("down");
  heaveTo(w, v, id, 40);
  return { a, laid, heaving: rideFor(w, minutes) };
}

describe("laying out an anchor by boat (anchoring.md, M7 and A8)", () => {
  it("the stream goes in the launch: hoisted out, pulled out paying out the hawser, let go where the captain said", () => {
    const { w, v } = aground(0.1);
    const answer = layOut(w, v, "stream", { bearing: 0, distance: 150 });
    expect(answer.ok).toBe(true);
    // A quarter of an hour to hoist the launch out, then the pull with the anchor slung.
    expect(answer.ok && answer.seconds).toBeGreaterThan(LAY_OUT.launch.hoistS + 150 / LAY_OUT.launch.pull - 1);
    const a = tackleOf(v).find((x) => x.id === "stream")!;
    expect(a.where).toBe("laying-out");
    const events = rideFor(w, answer.ok ? answer.seconds! / 60 + 0.5 : 0);
    expect(a.where).toBe("down");
    expect(a.lead).toBe("stern");
    expect(Math.abs(a.at!.x - v.ship.x)).toBeLessThan(15);
    expect(a.at!.y - v.ship.y).toBeGreaterThan(140);
    const said = events.find((e) => e.type === "AnchorLaidOut")!;
    expect(describeEvent(said, w)).toMatch(/^First lieutenant: The stream anchor is laid out astern, sir, \d+ yards off\. Ready to heave\.$/);
  });

  it("no further than its hawser reaches", () => {
    const { w, v } = aground(0.1);
    expect(layOut(w, v, "kedge", { bearing: 0, distance: 600 })).toEqual({ ok: false, why: "too far" });
  });

  it("a bower only in smooth water, in the launch (the user, 2026-12-16)", () => {
    const { w, v } = aground(0.1, { sea: 1.5 });
    expect(layOut(w, v, "best-bower", { bearing: 0, distance: 150 })).toEqual({ ok: false, why: "too much sea" });
  });
});

describe("heaving off (anchoring.md, M7; T74's grounding)", () => {
  it("in sand the stream comes home before she moves", () => {
    const { w, v } = aground(0.1);
    const { a } = layOutAndHeave(w, "stream");
    expect(v.ship.aground).toBeDefined();
    expect(150 - (a.at!.y - v.ship.y)).toBeGreaterThan(20); // it has come toward her
  });

  it("a bower carried out by the launch holds, and the capstan heaves her off", () => {
    const { w, v } = aground(0.1);
    const { heaving } = layOutAndHeave(w, "best-bower");
    expect(heaving.some((e) => e.type === "Floated")).toBe(true);
    expect(v.ship.aground).toBeUndefined();
  });

  it("lacking a foot of water, not even the bower: she waits for the flood, and comes off on it", () => {
    const { w, v } = aground(0.3);
    layOutAndHeave(w, "best-bower", 20);
    expect(v.ship.aground).toBeDefined();
    // The flood makes 0.2 m: hove taut, she comes off before the tide alone would float her.
    setTide(w, w.coast!.tide!.z0 + 0.2);
    const events = rideFor(w, 20);
    expect(events.some((e) => e.type === "Floated")).toBe(true);
  });
});
