/** The last of the three nights, when the water comes after the light has gone (docs/design/the-night-joined.md, J1): she cannot be taken in, and the officers say so and have her anchored outside. */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { channelStep } from "../../src/orders/channel-aims.ts";
import { boatsOnly } from "../../src/orders/channel-outside.ts";
import { channelPlan } from "../../src/orders/channel-plan.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";

const last = keptWorld(() => pilotsLevel(1, 30)), second = keptWorld(() => pilotsLevel(1, 29)), first = keptWorld(() => pilotsLevel(1, 28));
const at = (h: number, m = 0) => (h - 8) * 3600 + m * 60;
const say = (s: Session, line: string) => execute(s, line).join("\n");
const said = (w: World) => { const step = channelStep(w)!; return `${step.aim}\n${step.remind ?? ""}`; };
/** So far out along the line, nearly stopped, with the entry laid off. */
function off(w: World, along: number, t: number): World {
  const me = ours(w); Object.assign(me.ship, onTheLine(along, 0), { heading: PILOTS_LINE + 90, u: 0, v: 0, r: 0 }); for (const sail of Object.values(me.ship.sails)) sail.stage = "furled";
  me.crew.helm.order = { kind: "course", heading: PILOTS_LINE + 90 }; w.t = t; delete w.reckoned; delete w.channel!.planning; return w;
}

it("on the last night the list on the chart asks for the entry, and for no line in and no pool: she cannot be taken in", () => {
  expect(channelPlan(pilotsLevel(1, 30))!.steps.map((x) => x.id)).toEqual(["entry"]);
  expect(channelPlan(pilotsLevel(1, 28))!.steps.map((x) => x.id)).toEqual(["entry", "line", "pool"]);
});

describe("the 30th", () => {
  it("she cannot be taken in on that night, and can on the others", () => { expect(boatsOnly(last())).toBe(true); expect(boatsOnly(second())).toBe(false); expect(boatsOnly(first())).toBe(false); });
  it("asked at the start, he says why, and what is to be done instead", () => {
    const words = said(last()); expect(words).toMatch(/a quarter to five.*marks are gone/); expect(words).toMatch(/[Aa]nchor/); expect(words).toMatch(/boats|cutter/); expect(words).toMatch(/lay off the entry for me|ask the master/);
    expect(words).not.toMatch(/tomorrow|white rock/);
  });
  it("what he is to do, told whole, is not to take her in", () => { expect(last().aims!.join(" ")).toMatch(/outside the sands/); expect(last().aims!.join(" ")).not.toMatch(/marks|ebb/); expect(second().aims!.join(" ")).toMatch(/pilot's marks/); });
  it("the entry laid off, he would make for it; and there, let go the anchor", () => {
    const s = createSession(last(), { scenario: "pilots-channel", seed: 1, autoPause: "off" }); say(s, "lay off the entry for me"); const w = s.clock.world;
    expect(said(w)).toMatch(/\(make for the entry\)/); off(w, -2150, at(16, 20)); expect(said(w)).toMatch(/\(let go the anchor\)/);
  });
  it("the pilot neither has her stand in for the bar nor stand off and come back to it", () => {
    const s = createSession(off(last(), -3400, at(16, 10)), { scenario: "pilots-channel", seed: 1, autoPause: "off" }); say(s, "lay off the entry for me"); say(s, "set plain sail"); say(s, "make for the entry");
    expect(say(s, "wait 20")).not.toMatch(/Shall we stand in for the entry|come back to it then/);
  });
  it("the light gone and she still under way outside, it is the boats or nothing", () => {
    const words = said(off(last(), -2300, at(17))); expect(words).toMatch(/\(let go the anchor\)/); expect(words).not.toMatch(/tomorrow/);
  });
  it("their light showing, he offers the boats, and no other night", () => {
    const w = off(last(), -2350, at(18, 5)); ours(w).lights = "darkened"; const s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" }); say(s, "let go the anchor"); say(s, "wait 12");
    const words = said(s.clock.world); expect(words).toMatch(/cutter/); expect(words).toMatch(/one light/); expect(words).toMatch(/soldiers/); expect(words).not.toMatch(/tomorrow/);
  });
});
