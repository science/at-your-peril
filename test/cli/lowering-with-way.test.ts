/**
 * T147, fault 5 (docs/review/agent-uat-2026-12-20.md; the user's answer, option (a), "Both ask first"): a plain
 * "hoist out the cutter" with more than a knot and a half of way on asks as the boat sent for a prize does, "Shall I
 * heave to, or wait?", with a third answer, "lower her now", that takes the risk of her being stove.
 */
import { knownLevel } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, interruptPrompt, type Session } from "../../src/cli/session.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { boatsReport } from "../../src/orders/boats.ts";
import { showColours } from "../../src/orders/colours.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { minutesWords } from "../../src/present/view.ts";

function underWay(): Session {
  const r = knownLevel(startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null }));
  if ("error" in r) throw new Error(r.error);
  const w = r.session.clock.world;
  showColours(ours(w), "own");
  for (const v of w.ships.slice(1)) v.ship.x += 60 * NAUTICAL_MILE;
  issueOrder(w, { kind: "make-sail", preset: "all plain sail" });
  issueOrder(w, { kind: "steer", heading: ours(w).ship.heading });
  ours(w).ship.u = 1.8; // three and a half knots
  return r.session;
}
const say = (s: Session, line: string) => execute(s, line).join("\n");
const run = (w: World, seconds: number) => { for (let i = 0; i < seconds * 2; i++) stepWorld(w); };

describe("a plain hoist out with way on the ship (T147, fault 5)", () => {
  it("warns of the way and asks: heave to, wait, or lower her now", () => {
    const s = underWay();
    const said = say(s, "hoist out the cutter");
    expect(said).toMatch(/Hoist out the cutter, aye aye, sir\./);
    expect(said).toMatch(/of way on, sir: lowered now, the cutter may be stove against the side as she takes the water\. Shall I heave to, wait, or lower her now\?/);
    expect(s.clock.world.officers.inquiry?.kind).toBe("way-on-for-boat");
    expect(interruptPrompt(s, [])).toMatch(/\(heave to; wait; lower her now; or a new order\)$/);
  });

  it("heave to: she is hove to, and the cutter lowered when the way is off", () => {
    const s = underWay(), w = s.clock.world;
    say(s, "hoist out the cutter");
    expect(say(s, "heave to")).toMatch(/heave/i);
    expect(w.officers.inquiry).toBeNull();
    run(w, 900);
    expect(boatsReport(w, minutesWords) ?? "").not.toMatch(/swayed out ready/);
  });

  it("wait: the cutter waits swayed out for the way to come off", () => {
    const s = underWay(), w = s.clock.world;
    say(s, "hoist out the cutter");
    expect(say(s, "wait")).toMatch(/We'll not heave to\./);
    run(w, 600);
    expect(boatsReport(w, minutesWords)).toMatch(/^The cutter swayed out ready, waiting for the way to come off the ship/);
  });

  it("lower her now: she is lowered with the way on, and the risk is said", () => {
    const s = underWay(), w = s.clock.world;
    say(s, "hoist out the cutter");
    expect(say(s, "lower her now")).toMatch(/Lower away, aye aye, sir: she may be stove against the side as she takes the water\./);
    expect(w.officers.inquiry).toBeNull();
    expect(ours(w).boats.work?.hookOn).toBe("now");
    run(w, 600);
    expect(boatsReport(w, minutesWords) ?? "").not.toMatch(/waiting for the way/);
  });

  it("the boat sent for a prize is not offered 'lower her now'", () => {
    const s = underWay();
    say(s, "hoist out the cutter");
    say(s, "wait");
    expect(interruptPrompt(s, [])).not.toMatch(/lower her now/);
  });
});
