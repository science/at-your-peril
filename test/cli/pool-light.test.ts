/** In the pool with her lights burning and the friends' light showing (mission 2 played on the page, 2026-12-30): "next" ran from the light to the bar's shutting, and nobody asked for an answer to it. */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, submit } from "../../src/cli/session.ts";
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { layOffEntry } from "../../src/orders/channel-entry.ts";
import { lastSeenLantern } from "../../src/orders/lanterns.ts";
import { channelStep } from "../../src/orders/channel-aims.ts";
import { pilotChecks } from "../../src/orders/pilot-counsel.ts";
import { ours } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => pilotsLevel(1));
function inPool() {
  const w = start(), me = ours(w);
  Object.assign(me.ship, onTheLine(0), { heading: PILOTS_LINE + 90, u: 0, v: 0, r: 0 });
  w.t = (16 - 8) * 3600 + 5 * 60; delete w.reckoned; delete w.channel!.planning; layOffEntry(w);
  for (const sail of Object.values(me.ship.sails)) sail.stage = "furled";
  me.crew.helm.order = { kind: "course", heading: PILOTS_LINE + 90 };
  const s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "normal" });
  execute(s, "let go the anchor"); execute(s, "wait 2");
  return { w, s };
}

describe("in the pool, nothing ordered, and their light showing", () => {
  for (const [how, say] of [["typed", (s: ReturnType<typeof inPool>["s"], l: string) => Promise.resolve(execute(s, l))], ["live", (s: ReturnType<typeof inPool>["s"], l: string) => submit(s, l)]] as const) {
    it(`"next" does not run past it: the first lieutenant must have an answer (${how})`, async () => {
      const { w, s } = inPool(), said: string[] = [];
      for (let i = 0; i < 10; i++) said.push(...await say(s, "next"));
      expect(lastSeenLantern(w)).toBeTruthy(); expect(ours(w).lights).not.toBe("darkened");
      expect(said.join("\n")).toMatch(/their light from the shore, sir, and we've not answered it\..*\(answer with one light/);
      expect(w.t).toBeLessThan((18 - 8) * 3600);
    });
  }
});

describe("leaving the pool with nobody landed", () => {
  for (const [how, say] of [["typed", (s: ReturnType<typeof inPool>["s"], l: string) => Promise.resolve(execute(s, l))], ["live", (s: ReturnType<typeof inPool>["s"], l: string) => submit(s, l)]] as const)
    it.each(["call off the landing", "take her out"])(`%s: he is told by what orders she is got out, and a yes gives them (${how})`, async (line) => {
      const { s } = inPool(), told = (await say(s, line)).join("\n");
      expect(told).toMatch(/\((?:out sweeps|weigh anchor)[^()]*\)/);
      const yes = (await say(s, "yes")).join("\n"); expect(yes).not.toMatch(/no question waiting/); expect(yes).toMatch(/sweeps|capstan|anchor/i);
    });
});

it("lying at anchor or on the ground is said once in a long wait, and not each quarter of an hour", () => {
  const s = createSession(inPool().w, { scenario: "pilots-channel", seed: 1, autoPause: "off" }), said = execute(s, "wait 90").concat(execute(s, "wait 60")).join("\n");
  expect(said.match(/: at anchor\./g)).toHaveLength(1);
});

describe("the friends gone with nobody landed, and she in the pool", () => {
  /** The morning's tide: `opens` hours after the bar has water again, or before it. */
  const morning = (after: number, gone: "moored" | "under way") => {
    const { w, s } = inPool(), me = ours(w);
    w.lanterns![0]!.until = w.t; // gone home
    w.t = (28 - 8) * 3600 + after * 3600; me.lights = "darkened";
    if (gone === "under way") { me.crew.moored = null as never; for (const a of me.anchors!) a.where = "bow" as never; }
    return { w, s, step: channelStep(w)! };
  };
  it("with the bar about to open he does not say to lie in the pool, as he does in the middle of the night", () => {
    expect(morning(-4, "moored").step.aim).toMatch(/no water left for a boat to come to the beach\. The bar is shut till .*: lie in the pool/);
    expect(morning(-0.1, "moored").step.aim).toMatch(/no water left for a boat to come to the beach\. The bar is shut till .*: weigh, and stand north by west/);
  });
  it("under way in the pool, she is to be pulled up to the line before any sail is set, as she would be with them landed", () => {
    const { w, step } = morning(0.5, "under way"), me = ours(w);
    delete (me.crew as { moored?: unknown }).moored;
    execute(createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" }), "out sweeps");
    const now = channelStep(w)!;
    expect(step.aim).toMatch(/Take her out by the channel|no water left/);
    expect(`${now.aim} ${now.remind ?? ""}`).not.toMatch(/stand out to sea/i);
  });
  it("the landing given up, the aim is no longer the entry", () => {
    const w = start(), s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
    execute(s, "call off the landing"); execute(s, "yes");
    expect(s.dayEnded).toBe(true); expect(channelStep(w)!.aim).toBe("The night is over.");
  });
  it("given up with her fast on the sand, nobody says that he will stand her out to sea, and what became of the men on the beach is told", () => {
    const { w, s } = inPool(); ours(w).crew.moored = null as never; for (const a of ours(w).anchors!) a.where = "bow" as never;
    ours(w).ship.aground = { since: w.t, bottom: "sand", lacking: 1, borne: 0.5 } as never;
    expect(execute(s, "call off the landing").join("\n")).toMatch(/fast on the sand, sir: she must be got off it.*\(what now\?\)/); expect(s.dayEnded).toBeFalsy(); // among the sands yet
    Object.assign(ours(w).ship, onTheLine(-2100, 300)); // and at the mouth of them
    const said = execute(s, "call off the landing").concat(execute(s, "yes")).join("\n"); expect(s.dayEnded).toBe(true);
    expect(said).toMatch(/every anchor and every hand at it with the flood/); expect(said).not.toMatch(/stand her out to sea, and have her out of sight/);
    expect(said).toMatch(/leave it to Mr Ashby to get her off/); expect(said).toMatch(/hundred and twenty/); expect(said).toMatch(/daybreak/);
  });
  it("with water on the bar he asks to get her out by the channel, and not to stand out to sea from where she cannot", () => {
    const { step, s } = morning(0.5, "moored");
    expect(step.remind).toMatch(/There's water on the bar till .*Shall we get her out\? \(.*steer north by west\)$/);
    expect(execute(s, "what now?").join("\n")).toMatch(/Shall we get her out\?/);
    expect(execute(s, "yes").join("\n")).not.toMatch(/The way out from here is by the channel/);
  });
});

describe("the friends gone, and she on the sand for good", () => {
  it("nobody says that the morning tide will have her off, when it is the morning tide that has not; nor would the pilot put anybody in", () => {
    const { w, s } = inPool(), me = ours(w);
    w.lanterns![0]!.until = w.t; me.lights = "darkened";
    execute(s, "weigh anchor"); w.t = (16 - 8) * 3600 + 3600;
    expect(pilotChecks(w).some((x) => x.facts.sand)).toBe(false);
  });
  it("the ship lost, it is not that the day is done", () => {
    const { w, s } = inPool();
    s.dayEnded = true; w.channel!.over = w.channel!.wrecked = true;
    expect(execute(s, "next").join(" ")).toMatch(/The ship is lost, sir: there are no more orders to give/);
  });
  it("a cable that will be hours in coming home is told of in hours", () => {
    const { w, s } = inPool(), me = ours(w);
    for (const a of me.anchors!) if (a.where === "down") a.out = 700;
    execute(s, "weigh anchor");
    expect(execute(s, "no").join(" ")).toMatch(/a-weigh in about [a-z -]*hours?/);
  });
});
