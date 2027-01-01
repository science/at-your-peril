/**
 * The launch hoisted out for the landing (a playtest, 2026-12-26): she lay manned alongside, and "land the passengers at the cove" was answered "The cutter's on the booms, sir: she must be hoisted out first",
 * while the cutter could not be hoisted out for the launch on the boat rope. The boat that lies ready is the boat that goes.
 */
import { describe, expect, it } from "vitest";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { shoreBoat } from "../../src/orders/boats.ts";
import { landingStep } from "../../src/orders/landing-aims.ts";
import { ours } from "../../src/orders/world.ts";

const off = () => { const w = landingLevel(3), s = createSession(w, { scenario: "landing", seed: 3, autoPause: "off" }); w.lanterns![0]!.answered = w.t; const say = (l: string) => execute(s, l).join("\n"); say("heave to"); say("wait 5"); return { w, say }; };

describe("the launch, brought out for the landing", () => {
  it("nothing out, it is the cutter", () => { expect(shoreBoat(off().w)).toBe("first-cutter"); });
  it("being hoisted out, she is the boat the order means", () => {
    const { w, say } = off(); say("hoist out the launch");
    expect(shoreBoat(w)).toBe("launch");
    expect(say("land the passengers at the cove")).toMatch(/aye aye, sir\. .+ will take them in as soon as she's manned/);
    expect(ours(w).boats.landAfter?.[0]?.boat).toBe("launch");
  });
  it("manned alongside, the first lieutenant asks to send her, and she goes", () => {
    const { w, say } = off(); say("hoist out the launch"); for (let i = 0; i < 12 && ours(w).boatRope?.vessel !== "launch"; i++) say("wait 3"); say("wait 3");
    expect(landingStep(w)!.aim).toMatch(/in the launch/);
    const said = say("land the passengers at the cove");
    expect(said).toMatch(/aye aye, sir/); expect(said).not.toMatch(/on the booms|cutter/);
  });
  it("who is to command her may be said with it", () => {
    const { say } = off();
    expect(say("land the passengers in the launch, Mr Ashby to command")).toMatch(/hoist out the launch|as soon as she's manned/);
  });
});
