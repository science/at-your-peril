/**
 * T187 item 5 (docs/review/mission-2-nights-played.md, choice 5): a boat is never lowered with too much way on the ship
 * without a word. The first lieutenant looked at her way only when the boat was ordered, so a boat ordered while she lay
 * nearly stopped was lowered minutes later at three knots and stove. Now every boat hoisted out waits at the falls for
 * the way to come off, and he says so; "lower her now" lowers her. With no boat left that will swim, he says that there
 * is no landing tonight.
 */
import { describe, expect, it } from "vitest";
import { knownLevel } from "../support/briefed.ts";
import { startLevel } from "../../src/cli/game.ts";
import { landingLevel, pickupLevel } from "../../src/cli/landing-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { tackleOf } from "../../src/orders/anchors.ts";
import { boatsReport } from "../../src/orders/boats.ts";
import { landingStep } from "../../src/orders/landing-aims.ts";
import { pickupStep } from "../../src/orders/pickup-aims.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { minutesWords } from "../../src/present/view.ts";

/** The first command, everyone else far off; she lies all but stopped, all plain sail set and drawing. */
function gatheringWay(): Session {
  const r = knownLevel(startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null }));
  if ("error" in r) throw new Error(r.error);
  const w = r.session.clock.world;
  for (const v of w.ships.slice(1)) v.ship.x += 60 * NAUTICAL_MILE;
  issueOrder(w, { kind: "make-sail", preset: "all plain sail" });
  issueOrder(w, { kind: "steer", heading: ours(w).ship.heading });
  ours(w).ship.u = 0.3;
  return r.session;
}
const say = (s: Session, line: string) => execute(s, line).join("\n");
const run = (w: World, seconds: number) => { const out: string[] = []; for (let i = 0; i < seconds * 2; i++) for (const e of stepWorld(w)) { const t = describeEvent(e, w); if (t) out.push(t); } return out.join("\n"); };

describe("a boat hoisted out as the ship gathers way (T187, 5)", () => {
  it("at anchor he waits for the stream, and does not ask to heave to", () => {
    const s = gatheringWay(), held = (fast: boolean) => describeEvent({ t: 0, type: "BoatHeld", significance: 2, data: { kind: "hoist-out", boat: "first-cutter", name: "cutter", choice: true, ...(fast ? { fast } : {}) } }, s.clock.world);
    expect(held(true)).toMatch(/when the stream eases\. \(lower her now\)/); expect(held(false)).toMatch(/heave to/);
    Object.assign(tackleOf(ours(s.clock.world))[0]!, { where: "down" }); say(s, "hoist out the cutter"); ours(s.clock.world).boats.work!.hookOn = "way-off";
    expect(run(s.clock.world, 600)).not.toMatch(/heave to; or lower/);
  });

  it("is held at the falls, and he says so, once, with what may be said to him", () => {
    const s = gatheringWay(), w = s.clock.world;
    expect(say(s, "hoist out the cutter")).not.toMatch(/of way on/);
    const said = run(w, 900);
    expect(ours(w).ship.u).toBeGreaterThan(1);
    expect(said.match(/The cutter is swayed out ready, sir: we'll lower her when the way is off the ship\. \(heave to; or lower her now\)/g)).toHaveLength(1);
    expect(boatsReport(w, minutesWords)).toMatch(/^The cutter swayed out ready, waiting for the way to come off the ship/);
  });

  it("'lower her now' lowers her, and the risk is said", () => {
    const s = gatheringWay(), w = s.clock.world;
    say(s, "hoist out the cutter");
    run(w, 900);
    expect(say(s, "lower her now")).toMatch(/Lower away, aye aye, sir: she may be stove against the side as she takes the water\./);
    run(w, 300);
    expect(["afloat", "stove"]).toContain(ours(w).boats.boats["first-cutter"]!.stage);
  });

  it("the passengers ordered in from the booms with way on: he says that he waits for it to come off", () => {
    const w = landingLevel(3), s = createSession(w, { autoPause: "off" });
    w.lanterns![0]!.answered = w.t;
    ours(w).ship.u = 2;
    expect(say(s, "land the passengers at the cove")).toMatch(/I'll hoist out the cutter.*We've .* of way on, sir: I'll lower her when it is off the ship\./);
  });
});

describe("no boat left that will swim (T187, 5)", () => {
  const stave = (w: World) => { for (const b of Object.values(ours(w).boats.boats)) if (b.vessel) b.stage = "stove"; };

  it("the landing: he says there is none tonight, and 'come back tomorrow' ends the night without a doubt from the master", () => {
    const w = landingLevel(3), s = createSession(w, { autoPause: "off" });
    w.lanterns![0]!.answered = w.t;
    stave(w);
    const step = landingStep(w)!;
    expect(step.aim).toBe("No boat is left that will swim: there is no landing tonight. Come back tomorrow.");
    expect(step.remind).toMatch(/There's not a boat left that will swim, sir: there's no landing tonight\. .*\(come back tomorrow\)/);
    say(s, "come back tomorrow");
    say(s, "no"); // no word to the friends first (T225)
    expect(w.service!.ended).toBe("refused");
  });

  it("the pickup: there is no taking them off tonight", () => {
    const w = pickupLevel(3);
    w.lanterns![0]!.answered = w.t;
    stave(w);
    expect(pickupStep(w)!.aim).toBe("No boat is left that will swim: they cannot be taken off tonight. Stand off the land.");
  });

  it("he says it as the last of them is stove", () => {
    const w = landingLevel(3), e = { t: w.t, type: "BoatStove", significance: 3 as const, data: { boat: "first-cutter", name: "cutter", kind: "hoist-out", cause: "way", last: "landing" } };
    expect(describeEvent(e, w)).toMatch(/too much way on\. There's not a boat left that will swim: there's no landing tonight\. \(come back tomorrow\)$/);
  });
});
