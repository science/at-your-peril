/**
 * Mission 2's officers speak by name, as the first command's do (the agent's UAT, 2026-12-19: "Mr Penhallow (Master)"
 * in the first command, "Master" from the landing on, in the same career). The Pelican's people are the same ship's.
 */
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute } from "../../src/cli/session.ts";

function level(name: string) {
  const r = startLevel(name, { seed: 1, autoPause: "off", station: null, save: null, par: false });
  if ("error" in r) throw new Error(r.error);
  return r.session;
}

describe("mission 2's officers by name", () => {
  for (const name of ["landing", "pickup", "anchorage"]) {
    it(`the ${name}: the Pelican's first lieutenant and master by name`, () => {
      const s = level(name);
      expect(execute(s, "darken ship").join("\n")).toMatch(/^Mr Robert Ashby, first lieutenant: /m);
      expect(execute(s, "keep the lead going").join("\n")).toMatch(/^Mr (Josiah Penhallow, master|Penhallow \(Master\)): /m);
    });
  }

  it("the raid played alone sails the Albatross, whose people have no names yet", () => {
    const s = level("raid");
    expect(execute(s, "darken ship").join("\n")).toMatch(/^First lieutenant: /m);
  });
});
