/**
 * The officers-who-notice demo (docs/design/officers-who-notice.md, "Demo"), played through the
 * REPL as a player would type it: the acceptance test for N0 to N3.
 */
import { describe, expect, it } from "vitest";
import { demo } from "../../src/cli/scenarios.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { ours } from "../../src/orders/world.ts";
import { norm360 } from "../../src/core/angles.ts";
import { scheduleWindChange } from "../../src/weather/wind.ts";

describe("the officers-who-notice demo", () => {
  it("under all sail the master shifts the studding sails himself; under all plain sail he offers them on a run, and takes no for an answer", () => {
    const master = (out: string) => out.split("\n").filter((l) => l.includes("Master:") && l.endsWith("?")); // his questions: every line of his names him

    // Running before the wind under all sail: nothing to remark.
    const all = createSession(demo(1), { scenario: "demo", seed: 1 });
    const sayAll = (line: string) => execute(all, line).join("\n");
    sayAll("make sail all sail");
    sayAll("steer SW");
    expect(master(sayAll("next") + sayAll("next"))).toEqual([]);
    expect(all.clock.world.officers.findings).toEqual([]);
    // The plan is his to keep (T160): brought to the wind abeam, he takes the studding sails in himself, and sets them
    // again when she runs, asking nothing.
    sayAll("steer SE");
    const reach = sayAll("wait 15");
    expect(master(reach)).toEqual([]);
    expect(reach).toMatch(/Taking in the studding sails, sir, now the wind's come forward to the beam/);
    sayAll("steer SW");
    const away = sayAll("wait 15");
    expect(master(away)).toEqual([]);
    expect(away).toMatch(/Setting the studding sails, sir, with the wind aft\./);

    // Under all plain sail they are above his plan: on a run, after five minutes, he offers them.
    const s = createSession(demo(1), { scenario: "demo", seed: 1 });
    const say = (line: string) => execute(s, line).join("\n");
    say("make sail all plain sail");
    say("steer SE");
    say("wait 10");
    say("steer SW");
    const t1 = s.clock.world.t;
    const run = say("wait 15");
    expect(master(run)[0]).toMatch(/She'd carry her studding sails, sir, with the wind aft.*Shall I set them\?/);
    expect(run).toMatch(/Shall I set them\?[^\n]*\n[\s\S]*⚑ Answer the master: yes; no; or a new order/);
    expect(s.clock.world.t - t1).toBeGreaterThanOrEqual(300);

    // No: he lets it be. The wind veers a point, which the officer of the watch reports; not enough to ask again.
    expect(say("no")).toBe("Master: Aye aye, sir. We'll not set all sail.");
    // (The shift is made here, so that the test does not wait on the chance of one.)
    const wind = s.clock.world.wind;
    scheduleWindChange(wind, { at: s.clock.world.t + 120, over: 120, toDir: norm360(wind.meanDir + 14) });
    const after = say("wait 14");
    expect(after).toMatch(/The wind's (hauling forward|come aft)/);
    expect(master(after)).toEqual([]);
  });

  it("master, make all sail she can handle: he sets it, shifts it himself as the course changes, and reports", () => {
    const s = createSession(demo(1), { scenario: "demo", seed: 1 });
    const say = (line: string) => execute(s, line).join("\n");
    expect(say("master, make all sail she can handle")).toMatch(/I'll carry all the sail she'll bear/);
    say("steer SW");
    say("wait 20");
    expect(ours(s.clock.world).ship.sails["main-topmast-studding"]!.stage).toBe("set"); // a run: studding sails out
    say("steer SE");
    const reach = say("wait 10");
    expect(reach).toMatch(/Master: Taking in the studding sails, sir, now the wind's come forward to the beam: they'll do no good there/);
    expect(reach).not.toMatch(/⚑ (Master: Shall I|Answer the master)/);
    say("wait 10");
    expect(ours(s.clock.world).ship.sails["main-topmast-studding"]!.stage).not.toBe("set");
    expect(ours(s.clock.world).sailOrder?.spec).toEqual({ kind: "carry-sail" }); // it stands
    expect(say("status")).toMatch(/carry all the sail she will bear/);
  });
});
