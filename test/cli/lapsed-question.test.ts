/**
 * A question that lapsed before the captain answered it (found by T85's run of raid-night at seed 3, 2026-12-17): with
 * the clock running on, the master asked "Shoal water ahead ... Shall we alter course two points to starboard?" and the
 * ship went over the shoal within the minute, so his finding went and the question with it, silently. The captain's
 * "yes" then reached the parser: "I don't understand, sir." Now the officer who asked answers it: there is no need.
 */
import { describe, expect, it } from "vitest";
import { createSession, execute } from "../../src/cli/session.ts";
import { stepWorld, ours } from "../../src/orders/world.ts";
import { lapse } from "../../src/orders/heard.ts";
import { raidLevel } from "../../src/cli/raid-level.ts";

describe("a question that lapsed before it was answered", () => {
  it("is answered by the officer who asked it, not the parser: raid-night at seed 3, the clock running on", () => {
    const s = createSession(raidLevel(3, { night: true }), { scenario: "raid-night", seed: 3, autoPause: "off" });
    for (const line of ["go", "darken ship", "have the cables bent", "steer southwest by south"]) execute(s, line);
    let reply: string[] | null = null;
    for (let i = 0; i < 40 && !reply; i++) {
      const out = execute(s, "wait 1");
      const asked = out.find((l) => /Shall I|Shall we|Your orders/.test(l));
      if (!asked) continue;
      if (/shoal/i.test(asked)) {
        // In that run she went over the shoal within the minute. Ground that dries at low water is a danger at every
        // tide since J6, so she stands into it still: she is set back in the deep water she came from (by her
        // reckoning too), and his finding goes as it went then.
        const w = s.clock.world, me = w.ships[0]!.ship;
        me.y += 3 * 1852;
        if (w.reckoned) w.reckoned.y += 3 * 1852;
        execute(s, "wait 1");
        expect(w.officers.inquiry, "the question lapsed within the minute").toBeNull();
        reply = execute(s, "yes");
      } else execute(s, /Your orders/.test(asked) ? "resume" : "no");
    }
    expect(reply, "the master asked about shoal water").not.toBeNull();
    expect(reply!.join("\n")).not.toMatch(/I don't understand|no question waiting/);
    expect(reply!.join("\n")).toContain("Master: No need now, sir: she's clear of it.");
    // A second yes has nothing to answer, and he is told that, with nothing done.
    const helm = JSON.stringify(ours(s.clock.world).crew.helm.order);
    expect(execute(s, "yes").join("\n")).toContain("There's no question waiting on you, sir."); expect(JSON.stringify(ours(s.clock.world).crew.helm.order)).toBe(helm);
  });
});

// "Shall I let go the anchor, sir?", and a yes a few minutes on was not understood (a newcomer's play, 2026-12-29).
describe("a question dropped as time ran on, and the captain's yes a little later", () => {
  /** The master has asked whether to bend the cables, and the question has been dropped with no answer; so many minutes ago. */
  const dropped = (minutes: number, meanwhile: (w: ReturnType<typeof raidLevel>) => void = () => {}) => {
    const s = createSession(raidLevel(3, { night: true }), { scenario: "raid-night", seed: 3, autoPause: "off" }), w = s.clock.world;
    for (let i = 0; i < 2400 && w.officers.inquiry?.kind !== "cables-unbent"; i++) stepWorld(w);
    expect(w.officers.inquiry?.kind).toBe("cables-unbent");
    lapse(w); expect(w.officers.inquiry).toBeNull(); meanwhile(w);
    for (let i = 0; i < minutes * 120; i++) stepWorld(w);
    return s;
  };
  it("is his answer while the matter stands", () => {
    const s = dropped(4), said = execute(s, "yes").join("\n");
    expect(said).toMatch(/cables?/); expect(said).not.toMatch(/understand|no question waiting|No need now/);
    expect(s.clock.world.officers.inquiry).toBeNull(); expect(ours(s.clock.world).anchors?.some((a) => a.work?.kind === "bend")).toBe(true);
  });
  it("and so is his no", () => expect(execute(dropped(2), "no").join("\n")).not.toMatch(/understand|no question waiting|No need now/));
  it("the matter gone, he says that it has passed", () => {
    const s = dropped(0, (w) => { for (const a of ours(w).anchors ?? []) a.bent = true; }); stepWorld(s.clock.world);
    expect(execute(s, "yes").join("\n")).toMatch(/No need now, sir: that's past\./);
  });
  it("what he would do having changed, he asks again before he does it", () => {
    const s = dropped(1), q = s.clock.world.officers.lapsed!.q; q.proposal = { kind: "heave-to" };
    const said = execute(s, "yes").join("\n"); expect(said).toMatch(/\?/); expect(s.clock.world.officers.inquiry?.kind).toBe("cables-unbent");
  });
});
