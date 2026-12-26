/**
 * "Keep the offing until dark, then make for the cove" (a playtest, 2026-12-26: the master's own advice, given back to him as an order, was not understood; "wait until dark, then ..." made for the
 * cove at once, in daylight). The order after a wait is carried out when what is waited for has come.
 */
import { describe, expect, it } from "vitest";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { ours } from "../../src/orders/world.ts";

const off = () => { const w = landingLevel(1, 28, "flood", { rough: true }), s = createSession(w, { scenario: "landing", seed: 1, autoPause: "off" }); return { w, v: ours(w), say: (l: string) => execute(s, l).join("\n") }; };
/** Whatever he is asked on the way, he says no to, and the wait goes on. */
const through = (p: ReturnType<typeof off>, line: string) => { let said = p.say(line); for (let i = 0; i < 12 && p.w.officers.inquiry; i++) said += `\n${p.say("no")}`; return said; };

describe("an order to be carried out after a wait", () => {
  it.each(["keep the offing until dark, then make for the cove", "wait until dusk, then make for the cove"])("%s: she lies to till it is dark, and then goes", (line) => {
    const p = off(), first = p.say(line);
    expect(first).toMatch(/we'll lie here till it's dark, and then make for the cove\./);
    if (!p.w.sky?.dark) expect(p.v.order?.spec.kind).not.toBe("make-for");
    let said = first; for (let i = 0; i < 12 && p.w.officers.inquiry; i++) said += `\n${p.say("no")}`;
    expect(p.w.sky?.dark).toBe(true); expect(p.v.order?.spec.kind).toBe("make-for"); expect(said).toMatch(/Make for the cove, aye aye, sir\./);
  });
  it("by the hour too", () => {
    const p = off(), said = through(p, "wait here until half past four, then make for the cove");
    expect(said).toMatch(/Make for the cove, aye aye, sir\./); expect(p.w.t / 3600 + 8).toBeGreaterThan(16.45);
  });
  it("another order given meanwhile puts it off for good", () => {
    const p = off(); p.say("wait until dark, then make for the cove");
    if (!p.w.officers.inquiry) return;
    p.say("steer north"); p.say("wait 90"); expect(p.v.order?.spec.kind).not.toBe("make-for");
  });
});
