/** A stream he knows of against her on the way to the cove: the master asks for the sail that would stem it, before he speaks of anchoring. */
import { describe, expect, it } from "vitest";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { KNOT } from "../../src/core/units.ts";
import { reckonedOf } from "../../src/orders/dead-reckoning.ts";
import { ours } from "../../src/orders/world.ts";

const ASKS = /She'll make little against this stream under topsails, sir\. She'd bear .+ in this wind, and go .+ faster by it(?:: not enough to stem it, but she'd lose the less till it turns)?\. Shall I make sail\?/;

/** Three miles off the cove and to the eastward of it, darkened, under topsails, making for it with a stream found. */
function making(east: number) {
  const w = landingLevel(4, 29);
  Object.assign(ours(w).ship, { x: 2500, y: 5000 }); Object.assign(reckonedOf(w), { x: 2500, y: 5000 });
  w.officers.silenced.push("cables-unbent", "surf-counsel", "sound-in");
  if (east) w.tideSet = { known: { t: w.t, east: east * KNOT, north: 0, by: "land", part: 1 }, first: 90 };
  const s = createSession(w, { scenario: "landing", seed: 4, autoPause: "normal" }), all: string[] = [];
  const say = (l: string) => { const out = execute(s, l).join("\n"); all.push(out); return out; };
  say("darken ship"); say("make for the cove");
  return { w, say, said: () => all.join("\n") };
}

describe("a stream against her, and more sail to be had", () => {
  it("he asks for it, darkened as she is, and yes sets it and holds on for the cove", () => {
    const p = making(1.8);
    expect(p.say("wait 3")).toMatch(ASKS);
    p.say("yes");
    expect(ours(p.w).order?.spec.kind).toBe("make-for");
  });

  it("he says honestly whether it would stem it", () => {
    const some = making(0.9), much = making(2.8); some.say("wait 3"); much.say("wait 3");
    expect(some.said()).toMatch(/faster by it\. Shall I make sail/);
    expect(much.said()).toMatch(/faster by it: not enough to stem it/);
  });

  it("told no, he does not ask again", () => {
    const p = making(1.8); p.say("wait 3"); p.say("no");
    for (let i = 0; i < 6; i++) p.say("wait 5");
    expect(p.said().match(/make little against this stream/g)).toHaveLength(1);
  });

  it("with no stream, or one that helps her, he leaves her darkened under what she has", () => {
    for (const east of [0, -1.8]) { const p = making(east); p.say("wait 3"); expect(p.said()).not.toMatch(ASKS); }
  });
});
