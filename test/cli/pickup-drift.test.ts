/**
 * The pickup with the ship lying to and not at anchor, as it was played on the page (docs/review/mission-2-rehearsal.md, 2026-12-29): she drifted from a
 * mile off the cove to six while the cutter was in, and nobody said a word of it; and told to stand in and look for the boat, the captain was asked by the
 * same officer in the same minute to heave to for her.
 */
import { describe, expect, it } from "vitest";
import { pickupBayLevel } from "../../src/cli/pickup-bay-level.ts";
import { boatOfficerOf } from "../../src/orders/boat-officer.ts";
import { createSession, execute } from "../../src/cli/session.ts";

function night() {
  const w = pickupBayLevel(9137, 6, { wind: { from: 150, kn: 19 } }), s = createSession(w), say = (line: string) => execute(s, line).join("\n");
  say("darken ship"); say("resume");
  // Left lying to where she began, three miles off, with every question told no, and the cutter sent in from there.
  for (let i = 0; i < 9; i++) { if (w.officers.inquiry) say("no"); say("wait 10"); }
  if (w.officers.inquiry) say("no");
  say("send the cutter in for the passengers"); say("no");
  return { s, w, say };
}

describe("lying to while the cutter is in", () => {
  it("he is told that she has drifted from the cove, with the order that takes her back; doing it he is not asked to heave to for a boat nobody can see", { timeout: 300_000 }, () => {
    const { w, say } = night(), said: string[] = [];
    for (let i = 0; i < 16 && !/drifted/.test(said.join("\n")); i++) { if (w.officers.inquiry) said.push(say("no")); said.push(say("wait 10")); }
    expect(said.join("\n")).toMatch(/First lieutenant: We've drifted, sir: the cove was .+ off when the cutter left us, and it's .+ now.*\(make for the cove\)/);
    expect(say("where is the boat?")).toMatch(/The cutter is away to take off the passengers from the cove, and Mr \w+ look(?:s|ed) to be back by [^.]+\. (?:The jolly boat is aboard\.)?$/m);
    // Coming off to us, and nobody aboard can see her.
    const cutter = () => w.ships.map(boatOfficerOf).find(Boolean);
    for (let i = 0; i < 45 && cutter()?.duty !== "returning"; i++) { if (w.officers.inquiry) say("no"); say("wait 10"); }
    expect(cutter()?.duty).toBe("returning");
    expect(say("make for the cove") + say("wait 3") + say("wait 3")).not.toMatch(/Shall we heave to/);
  });
});

it("a yes in the question's own words, and a question after it: both are answered", () => {
  const w = pickupBayLevel(9137, 6, { wind: { from: 150, kn: 19 } }), s = createSession(w), say = (line: string) => execute(s, line).join("\n");
  say("make for the cove");
  for (let i = 0; i < 6 && w.officers.inquiry?.kind !== "cables-unbent"; i++) say("next 10");
  expect(w.officers.inquiry?.kind).toBe("cables-unbent");
  const said = say("Yes, bend them. And are we hidden from the shore, d'you suppose?");
  expect(said).toMatch(/cables will be bent/); expect(said).toMatch(/lights?|dark/);
});

it("how long to a cove that lies to windward is the beat, and not the straight line", () => {
  const w = pickupBayLevel(9137, 6, { wind: { from: 150, kn: 19 } }), s = createSession(w);
  expect(execute(s, "how long until we get there?").join("\n")).toMatch(/lies to windward: .* to beat up to it/);
});
