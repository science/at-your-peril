/** "What do I do now?", asked again and again (played as told, 2026-12-28: the whole of the night's four aims were said over at every asking): the whole once, and then the step alone. */
import { expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";

const WHOLE = /We're to take her in by the pilot's marks.*, and to land the passengers/;
it("the whole of it the first time, then what is to be done now; and the whole again when an hour has gone", () => {
  const s = createSession(pilotsLevel(1), { scenario: "pilots-channel", seed: 1, autoPause: "off" }), ask = () => execute(s, "what do I do now?").join(" ");
  expect(ask()).toMatch(WHOLE);
  const again = ask(); expect(again).not.toMatch(WHOLE); expect(again).toMatch(/The entry's on no chart, sir\..*\(ask the master for help/);
  execute(s, "steer north"); execute(s, "wait 61"); expect(ask()).toMatch(/We're to take her in/);
});
