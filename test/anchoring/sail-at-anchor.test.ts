/**
 * Sail or helm ordered while she rides to an anchor (T93, item 4; T223, the user, 2026-12-25: "Explain and offer to weigh
 * (or buoy)"). An order that would sail her somewhere has one answer, however often it is given: she is at anchor and
 * cannot be sailed, how she lies, and the offer to weigh first, with slipping named for haste. Yes weighs, and the order
 * is given once she is free; no leaves her at anchor. While the cable is slack a slow speed is taken for what the user
 * meant by it: the master offers to lay her back on it. Work that belongs at anchor is carried out.
 */
import { describe, expect, it } from "vitest";
import { createSession, execute } from "../../src/cli/session.ts";
import { tackleOf } from "../../src/orders/anchors.ts";
import { toKnots } from "../../src/core/units.ts";
import { rideFor, riding } from "./support.ts";

function atAnchor(minutes = 5, slack = false) {
  const { w, v, a } = riding({ windKn: 12, scope: 5 });
  rideFor(w, minutes);
  a.bitten = !slack; a.dragging = slack;
  const s = createSession(w, { autoPause: "off" });
  return { w, v, a, s, say: (l: string) => execute(s, l).join("\n") };
}
const RIDING = /^Master: She's riding to her anchor, sir, head to wind, and can't be sailed while it holds her\. Shall I weigh first, and then (.+)\? That's \w+(?:-\w+)? minutes at the capstan\. \(Or: slip the cable, and we'll buoy it, to be free in a minute(?:; or veer more cable, if it's that you want)?\.\)$/;

describe("orders that would sail her, at anchor", () => {
  it.each([
    ["1 knot", "make one knot"], ["make four knots", "make four knots"], ["steer east", "steer E"], ["full and by", "sail full and by"],
    ["heave to", "heave to"], ["tack", "come about"], ["make all the sail she can carry", "carry all the sail she will bear"],
  ])("%s: he explains and offers to weigh first; the same twice", (line, then) => {
    const p = atAnchor();
    for (let i = 0; i < 2; i++) {
      const said = p.say(line);
      expect(RIDING.exec(said)?.[1], said).toBe(then);
      expect(p.w.officers.inquiry?.kind).toBe("riding-sail");
      expect(p.v.order?.spec.kind).not.toBe("heave-to");
      expect(p.say("no")).toMatch(/^Master: Aye aye, sir\. She'll lie to her anchor as she is\.$/);
      expect(tackleOf(p.v).some((a) => a.where === "down" && !a.work)).toBe(true);
    }
  });

  it("yes: he weighs first, and gives the order once she is free of the ground", () => {
    const p = atAnchor();
    p.say("make three knots");
    expect(p.say("yes")).toMatch(/I'll weigh first: .* at the capstan, then make three knots/);
    expect(p.a.work).toMatchObject({ kind: "heave", weigh: true });
    expect(p.v.afterWeigh?.[0]?.kind).toBe("keep-speed");
    rideFor(p.w, 60);
    expect(p.a.where).toBe("stowed");
    expect(p.v.sailOrder?.spec.kind).toBe("keep-speed");
    expect(toKnots(p.v.ship.u)).toBeGreaterThan(1.5);
  });

  it.each(["heave to", "full and by", "steer east", "wear"])("%s, and yes: weighed from under bare poles, she has sail on her to do it", (line) => {
    const p = atAnchor();
    p.say(line);
    p.say("yes");
    rideFor(p.w, 60);
    if (line === "heave to") expect(p.v.crew.manoeuvre?.kind).toBe("heave-to");
    expect(Object.values(p.v.ship.sails).some((x) => x.stage === "set")).toBe(true);
  });

  it("slip the cable: the order waiting is given once she is free", () => {
    const p = atAnchor();
    p.say("steer east");
    p.say("slip the cable");
    expect(p.v.afterWeigh?.[0]?.kind).toBe("steer");
  });

  it("with the anchor coming up already, the order waits for it", () => {
    const p = atAnchor();
    p.say("weigh anchor");
    expect(p.say("heave to")).toMatch(/heave to, as soon as the anchor's up/);
  });
});

describe("work that belongs at anchor", () => {
  it.each(["bare poles", "set the fore topsail", "furl the jib", "back the main topsail"])("%s is not questioned", (line) => {
    const p = atAnchor();
    expect(p.say(line)).not.toMatch(/riding to her anchor/);
    expect(p.w.officers.inquiry).toBeNull();
  });
  it("a whole plan of sail is: yes weighs first, no sets it as she lies", () => {
    const p = atAnchor();
    expect(p.say("set topsails")).toMatch(/riding to her anchor.*Shall I weigh first, and then set topsails\?/);
    expect(p.say("no")).toBe("Master: Aye aye, sir: topsails. All hands to make sail.");
  });
  it("weigh anchor, then steer east; and get her under way on the larboard tack", () => {
    const p = atAnchor();
    expect(p.say("weigh anchor, then steer east")).toMatch(/Man the capstan.*as soon as the anchor's up/s);
    const q = atAnchor();
    expect(q.say("get her under way on the larboard tack")).toMatch(/I'll weigh first/);
  });
});

describe("while the cable is slack", () => {
  const OFFER = "Master: The cable's slack yet, sir, and the anchor hasn't bitten. Shall I back the topsails, and lay her back on it till it bites? (lay her back on her cable; or, to sail her, weigh anchor)";
  it("a slow speed: he offers to lay her back on it, and names the order; the same twice; yes does it", () => {
    const p = atAnchor(1, true);
    expect(p.say("1 knot")).toContain(OFFER);
    p.say("no");
    expect(p.say("1 knot")).toContain(OFFER);
    expect(p.say("yes")).toMatch(/I'll back the topsails and give her a little sternway/);
    expect(p.v.layingBack).toBeDefined();
  });
  it("any other order to sail her: why not, the offer to weigh, and the order that lays her back", () => {
    const p = atAnchor(1, true);
    const said = p.say("steer east");
    expect(said).toMatch(/^Master: The anchor's down, sir, and she can't be sailed with it on the ground: she'd only run round her cable and foul it\. Shall I weigh first, and then steer E\?/);
    expect(said).toMatch(/lay her back on her cable, to make the anchor bite/);
  });
  it("a slow speed as he lays her back: he says he is at it", () => {
    const p = atAnchor(1, true);
    p.say("lay her back on her cable");
    expect(p.say("1 knot")).toMatch(/^Master: I'm laying her back on her cable now, sir, and she'll soon be brought up\. Shall I weigh instead, and then make one knot\?/);
    expect(p.v.layingBack).toBeDefined();
  });
});
