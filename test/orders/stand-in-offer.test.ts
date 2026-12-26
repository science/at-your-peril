/**
 * The master's offer at the start of the landing and the pickup (docs/review/where-the-night-goes.md, remedy 1): he says
 * where the cove bears, how long he wants to be off it and when their light is due, and asks whether to make for it.
 */
import { describe, expect, it } from "vitest";
import { landingLevel, pickupLevel } from "../../src/cli/landing-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { standInPoint } from "../../src/orders/level-orders.ts";
import { ours, type World } from "../../src/orders/world.ts";

const open = (w: World, scenario: string): { s: Session; w: World; say: (line: string) => string } => {
  const s = createSession(w, { scenario, seed: 4, autoPause: "normal" });
  return { s, w, say: (line) => execute(s, line).join("\n") };
};
const OFFER = /Master: The cove bears [\w-]+(?: by \w+)?, about [\w ]+, sir\. I'd (?:want [\w ]+ to be off it|lie to windward of it, clear of the land, and want [\w ]+ to beat up there), if the tide lets us; and their light's due at (?:half past five|eight)\. Shall I make for the cove\?/;

/** Run on, `next` by `next`, until the master asks; no more than `minutes`. */
function asked(p: ReturnType<typeof open>, minutes = 5): string {
  const end = p.w.t + minutes * 60, said: string[] = [];
  while (p.w.t < end && p.w.officers.inquiry?.kind !== "stand-in-offered") said.push(p.say("wait 1"));
  return said.join("\n");
}

describe("the master offers to make for the cove, at the start of the night", () => {
  it("on the landing and the pickup, with his reason and the time he wants; and yes sends her there", () => {
    for (const p of [open(landingLevel(4, 29), "landing"), open(pickupLevel(5), "pickup")]) {
      expect(asked(p)).toMatch(OFFER);
      expect(p.say("yes")).toMatch(/Master: Make for the cove, aye aye, sir\./);
      expect(ours(p.w).order?.spec).toMatchObject({ kind: "make-for", target: "cove" });
    }
  });

  it("off the cove already by his reckoning, he offers to keep her there", () => {
    const w = pickupLevel(4), at = standInPoint(w, { x: 0, y: -600 }, 0);
    Object.assign(w.reckoned!, at);
    w.officers.silenced.push("cables-unbent");
    const p = open(w, "pickup");
    expect(asked(p)).toMatch(/Master: The cove bears [\w -]+, about [\w ]+, sir, and I'd lie no closer in this wind\. Shall I keep her here, off the cove, till their light's due at eight\?/);
    p.say("yes");
    for (let i = 0; i < 40 && !p.w.keepOff; i++) p.say("wait 1");
    expect(p.w.keepOff?.spec.target).toBe("cove");
  });

  it("told no, he leaves her to the captain, and does not ask again; nor does the first lieutenant press it within the hour", () => {
    const p = open(landingLevel(4, 29), "landing");
    asked(p);
    expect(p.say("no")).toMatch(/Master: .*I'll leave her to you\./);
    let said = "";
    for (let i = 0; i < 40; i++) said += p.say("wait 1") + "\n";
    expect(said).not.toMatch(/Shall I make for the cove/);
    expect(said).not.toMatch(/First lieutenant: The cove bears/);
  });

  it("sent somewhere by the captain first, she is his: the master does not offer", () => {
    const p = open(landingLevel(4, 29), "landing");
    p.say("steer north");
    expect(asked(p, 10)).not.toMatch(/Shall I make for the cove/);
  });

  it("left unanswered, it is dropped after twenty minutes, for the night's other matters", () => {
    const p = open(landingLevel(4, 29), "landing");
    asked(p);
    for (let i = 0; i < 22; i++) p.say("wait 1");
    expect(p.w.officers.inquiry?.kind).not.toBe("stand-in-offered");
  });

  it("not on the middle watch's landing, with the light already showing", () => {
    expect(asked(open(landingLevel(4, 29, "middle-watch"), "landing"))).not.toMatch(/Shall I make for the cove/);
  });
});
