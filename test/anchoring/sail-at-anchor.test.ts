/**
 * Sail or helm ordered while she rides to an anchor (T93, item 4): the master says she is riding to her anchor and
 * offers to weigh first, or to veer and let her drop back if the captain wants more cable out. Yes weighs, and the
 * orders are given once she is a-weigh; no gives them as ordered, and he does not ask again while she lies to it.
 */
import { describe, expect, it } from "vitest";
import { createSession, execute } from "../../src/cli/session.ts";
import { tackleOf } from "../../src/orders/anchors.ts";
import { rideFor, riding } from "./support.ts";

const ASKED = "Master: She's riding to her anchor, sir. Shall I weigh first? Or if it's more cable you want, I'll veer away and let her drop back.";

describe("sail and helm at anchor (T93, item 4)", () => {
  it("make sail at anchor: the master offers to weigh first, and nothing is set yet", () => {
    const { w, v } = riding({ windKn: 12, scope: 5 });
    rideFor(w, 5);
    const s = createSession(w, { autoPause: "off" });
    expect(execute(s, "set topsails").join("\n")).toContain(ASKED);
    expect(tackleOf(v).every((a) => !a.work)).toBe(true);
    expect(w.officers.inquiry?.kind).toBe("riding-sail");
  });

  it("a course at anchor is questioned too", () => {
    const { w } = riding({ windKn: 12, scope: 5 });
    rideFor(w, 5);
    const s = createSession(w, { autoPause: "off" });
    expect(execute(s, "steer east").join("\n")).toContain(ASKED);
  });

  it("yes: he weighs first, and the orders wait on the anchor", () => {
    const { w, v } = riding({ windKn: 12, scope: 5 });
    rideFor(w, 5);
    const s = createSession(w, { autoPause: "off" });
    execute(s, "set topsails");
    expect(execute(s, "yes").join("\n")).toMatch(/I'll weigh first: .* at the capstan, then make sail/);
    expect(tackleOf(v).some((a) => a.work?.kind === "heave" && a.work.weigh)).toBe(true);
    expect(v.afterWeigh?.[0]?.kind).toBe("make-sail");
  });

  it("no: the orders as given, the anchor still down; asked once while she lies to it", () => {
    const { w, v } = riding({ windKn: 12, scope: 5 });
    rideFor(w, 5);
    const s = createSession(w, { autoPause: "off" });
    execute(s, "set topsails");
    const said = execute(s, "no").join("\n");
    expect(said).toBe("Master: Aye aye, sir: topsails. All hands to make sail.");
    expect(tackleOf(v).some((a) => a.where === "down" && !a.work)).toBe(true);
    expect(execute(s, "steer east").join("\n")).not.toContain("riding to her anchor");
  });

  it("heaving to, or bare poles, at anchor is not questioned", () => {
    const { w } = riding({ windKn: 12, scope: 5 });
    rideFor(w, 5);
    const s = createSession(w, { autoPause: "off" });
    expect(execute(s, "bare poles").join("\n")).not.toContain("riding to her anchor");
  });
});
