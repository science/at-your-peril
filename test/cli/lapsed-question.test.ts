/**
 * A question that lapsed before the captain answered it (found by T85's run of raid-night at seed 3, 2026-12-17): with
 * the clock running on, the master asked "Shoal water ahead ... Shall we alter course two points to starboard?" and the
 * ship went over the shoal within the minute, so his finding went and the question with it, silently. The captain's
 * "yes" then reached the parser: "I don't understand, sir." Now the officer who asked answers it: there is no need.
 */
import { describe, expect, it } from "vitest";
import { createSession, execute } from "../../src/cli/session.ts";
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
    expect(reply!.join("\n")).not.toContain("I don't understand");
    expect(reply!.join("\n")).toContain("Master: No need now, sir: she's clear of it.");
    // A second yes has nothing to answer.
    expect(execute(s, "yes").join("\n")).toContain("I don't understand");
  });
});
