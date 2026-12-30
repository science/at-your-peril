/** In the pool with her lights burning and the friends' light showing (mission 2 played on the page, 2026-12-30): "next" ran from the light to the bar's shutting, and nobody asked for an answer to it. */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, submit } from "../../src/cli/session.ts";
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { layOffEntry } from "../../src/orders/channel-entry.ts";
import { lastSeenLantern } from "../../src/orders/lanterns.ts";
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
