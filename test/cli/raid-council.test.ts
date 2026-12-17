/**
 * The raid's orders as the captain types them (batteries.md, models 8 and 9; BA8b): "storm the battery" opens the
 * council, numbers change the plan, time stands still while it sits, "carry on" sends the party, and "recall the
 * party" brings them down.
 */
import { describe, expect, it } from "vitest";
import { createSession, execute, tick } from "../../src/cli/session.ts";
import { offErquyPoint } from "../orders/battery-support.ts";
import { raidLevel } from "../../src/cli/raid-level.ts";

const said = (lines: string[]) => lines.join("\n");

describe("the raid at the prompt (BA8b)", () => {
  it("storm the battery: the council, changed by number, time standing still, and carried on", () => {
    const w = offErquyPoint();
    const s = createSession(w, { autoPause: false });
    execute(s, "go"); // time running, until the council sits
    const opened = said(execute(s, "storm the battery"));
    expect(opened).toMatch(/To take the battery on the point from the land side, sir: I lead them myself/);
    expect(opened).toMatch(/1\. Who leads: I do, sir/);
    expect(opened).toMatch(/2\. How many: thirty men/);
    expect(opened).toMatch(/3\. Where: the cove, a twenty-five-minute climb/);
    expect(opened).toMatch(/Master: By daylight they'll see the boats coming, sir/);
    expect(said(execute(s, "2"))).toMatch(/How many, sir\?\n {2}1\. twenty men\n {2}2\. thirty men\n {2}3\. forty men/);
    expect(said(execute(s, "3"))).toMatch(/2\. How many: forty men/);
    const t = w.t;
    tick(s, 30);
    expect(w.t).toBe(t);
    expect(said(execute(s, "next"))).toMatch(/Beg pardon, sir: a number to change the plan/);
    expect(said(execute(s, "carry on"))).toMatch(/The party's going down into the boat/);
    expect(w.council).toBeUndefined();
    expect(w.raid!.plan.men).toBe(40);
    expect(said(execute(s, "recall the party"))).toMatch(/the boat.s recalled/);
  });

  it("help and status are answered while the council sits, and leave it sitting (T90)", () => {
    const w = offErquyPoint();
    const s = createSession(w, { autoPause: false });
    execute(s, "storm the battery");
    const help = said(execute(s, "help raid"));
    expect(help).toMatch(/COASTAL BATTERIES AND RAIDS/);
    expect(help).not.toMatch(/Beg pardon/);
    const status = said(execute(s, "status"));
    expect(status).toMatch(/Orders:/);
    expect(status).not.toMatch(/Beg pardon/);
    expect(w.council).toBeDefined();
    expect(said(execute(s, "carry on"))).toMatch(/The party's going down into the boat/);
  });

  it("the hour offered for after dark is the dark's, not the present time (T90: 'after dark, about 13:00')", () => {
    const w = raidLevel(1);
    const s = createSession(w, { autoPause: false });
    execute(s, "storm the battery");
    const asked = said(execute(s, "5"));
    expect(asked).toMatch(/2\. after dark, about 18:45/);
    expect(said(execute(s, "2"))).toMatch(/5\. When: after dark, about 18:45/);
  });

  it("belay gives it up, and with no battery there is nothing to storm", () => {
    const w = offErquyPoint();
    const s = createSession(w, { autoPause: false });
    execute(s, "storm the battery");
    expect(said(execute(s, "belay"))).toMatch(/We'll leave the battery be/);
    expect(w.council).toBeUndefined();
    w.batteries = [];
    expect(said(execute(s, "storm the battery"))).toMatch(/no battery here to take/);
  });
});
