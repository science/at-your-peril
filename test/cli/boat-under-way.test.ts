/**
 * A boat sent to a prize with way on the ship (the play of seed 27205, 2026-12-18): the cutter was swayed out for three
 * quarters of an hour while the master closed the Vigilante, the status saying "lowering, two minutes more" throughout,
 * and the first lieutenant offered to send the cutter already ordered. Now the order asks once whether to heave to or
 * wait; the status says she waits for the way to come off; and the boat ordered closes his offer of her.
 */
import { knownLevel } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, interruptPrompt, type Session } from "../../src/cli/session.ts";
import { CABLE, NAUTICAL_MILE } from "../../src/core/units.ts";
import { boatsReport } from "../../src/orders/boats.ts";
import { showColours } from "../../src/orders/colours.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { minutesWords } from "../../src/present/view.ts";
import { struckAt } from "../orders/prize-scene.ts";

function underWay(): Session {
  const r = knownLevel(startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null }));
  if ("error" in r) throw new Error(r.error);
  const w = r.session.clock.world;
  showColours(ours(w), "own");
  for (const v of w.ships.slice(1)) v.ship.x += 60 * NAUTICAL_MILE;
  issueOrder(w, { kind: "make-sail", preset: "all plain sail" });
  issueOrder(w, { kind: "steer", heading: ours(w).ship.heading });
  ours(w).ship.u = 1.8;
  struckAt(w, "deux-freres", 0, 4 * CABLE);
  return r.session;
}
const say = (s: Session, line: string) => execute(s, line).join("\n");
const run = (w: World, seconds: number) => { const kinds: string[] = []; for (let i = 0; i < seconds * 2; i++) { stepWorld(w); if (w.officers.inquiry) kinds.push(w.officers.inquiry.kind); } return kinds; };

describe("a boat sent to a prize with way on the ship", () => {
  it("is asked of once: heave to, or wait", () => {
    const s = underWay();
    expect(say(s, "send the cutter to take possession of the Deux Frères")).toMatch(/can't be lowered[^.]*\. Shall I heave to, or wait\?/);
    expect(s.clock.world.officers.inquiry?.kind).toBe("way-on-for-boat");
  });

  // T147, 4 (the agent's UAT of 2026-12-20, game b, 09:13): the question offered two courses and the prompt said
  // "yes; no; or a new order". It names the two answers.
  it("the prompt names the two answers, not yes and no", () => {
    const s = underWay();
    say(s, "send the cutter to take possession of the Deux Frères");
    expect(interruptPrompt(s, [])).toMatch(/\(heave to; wait; or a new order\)$/);
    expect(interruptPrompt(s, ["Mr Ashby, first lieutenant: Shall I heave to, or wait?"].map((l) => l), null)).not.toMatch(/yes; no/);
  });

  it("told to wait, the status says she waits for the way, and nobody offers the cutter again", () => {
    const s = underWay(), w = s.clock.world;
    say(s, "send the cutter to take possession of the Deux Frères");
    say(s, "no");
    const kinds = run(w, 600);
    expect(boatsReport(w, minutesWords)).toMatch(/^The cutter swayed out ready, waiting for the way to come off the ship/);
    expect(kinds).not.toContain("prize-waiting");
    expect(kinds).not.toContain("way-on-for-boat");
  });

  it("the choice named is the answer: 'wait' is a no, 'heave to' a yes (the agent's UAT, 2026-12-19)", () => {
    const s = underWay(), w = s.clock.world;
    say(s, "send the cutter to take possession of the Deux Frères");
    expect(say(s, "wait")).toMatch(/We'll not heave to\./);
    expect(w.officers.inquiry).toBeNull();
    run(w, 600);
    expect(boatsReport(w, minutesWords)).toMatch(/^The cutter swayed out ready, waiting for the way to come off the ship/);
    const t = underWay();
    say(t, "send the cutter to take possession of the Deux Frères");
    expect(say(t, "heave to")).toMatch(/heave/i);
    expect(t.clock.world.officers.inquiry).toBeNull();
  });

  it("yes heaves her to, and the cutter is lowered", () => {
    const s = underWay(), w = s.clock.world;
    say(s, "send the cutter to take possession of the Deux Frères");
    expect(say(s, "yes")).toMatch(/heave/i);
    run(w, 600);
    expect(boatsReport(w, minutesWords) ?? "").not.toMatch(/swayed out ready/);
  });
});
