/**
 * Our nerve in action as the player meets it (the-ships-company-plan.md, K2): at quarters with --nerve, the first
 * lieutenant says it as the people flag and break, and "how are the people?" is answered by what he sees.
 */
import { describe, expect, it } from "vitest";
import { createSession, execute } from "../../src/cli/session.ts";
import { nerveShock } from "../../src/orders/nerve.ts";
import { beatToQuarters, CLEAR_FOR_ACTION } from "../../src/orders/quarters.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { ours } from "../../src/orders/world.ts";
import { frigateAtSea, sail } from "../orders/support.ts";

function atQuarters() {
  const w = frigateAtSea({ preset: "bare poles", windKn: 10, speedKn: 0, heading: 90, seed: 1 });
  w.nerve = true;
  beatToQuarters(w);
  sail(w, CLEAR_FOR_ACTION + 1);
  return createSession(w, { autoPause: "off" });
}

describe("the first lieutenant tells the people's nerve (K2)", () => {
  it("they flag, then break at a shock and go below, and he answers how they are", () => {
    const s = atQuarters(), w = s.clock.world, v = ours(w);
    expect(execute(s, "how are the people?")).toEqual(["First lieutenant: They're standing to their guns, sir."]);
    const r = rulingsOf(v);
    r.out["upper-13"] = 4;
    r.out.marines = 20;
    const flagged = execute(s, "wait 1").join("\n");
    expect(flagged).toMatch(/First lieutenant: The men at the after guns(?: and the marines)? are flagging, sir/);
    // The captain struck down, again and again, until the after guns break.
    let said = "";
    for (let i = 0; i < 40 && !/hatchways/.test(said); i++) { nerveShock(w, v, "captain-down", { groups: ["upper-13"] }); said += execute(s, "wait 1").join("\n"); }
    expect(said).toMatch(/Men leaving the after guns for the hatchways, sir!/);
    said += execute(s, "wait 2").join("\n");
    expect(said).toMatch(/They're running below, sir! The after guns are silent\./);
    expect(said.indexOf("running below")).toBeGreaterThan(said.indexOf("hatchways"));
    expect(execute(s, "how are the people?").join(" ")).toMatch(/The after guns have gone below, sir\./);
  });
});
