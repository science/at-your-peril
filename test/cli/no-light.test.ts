/**
 * T187 item 2 (docs/review/mission-2-nights-played.md, choice 2): the passengers ordered in with no light seen from the
 * shore. The first lieutenant asks once whether to wait for it. To wait drops the order; to send her carries it out.
 */
import { describe, expect, it } from "vitest";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { ours, type World } from "../../src/orders/world.ts";

const ASK = /First lieutenant: We've not had their light, sir\. Shall we wait for it\?/;
const LAND = "land the passengers at the cove";
/** The landing on the 29th, off the cove with the cutter in the water. */
function ready(): { s: Session; w: World; say: (l: string) => string } {
  const s = createSession(landingLevel(1, 29), { autoPause: "off" }), w = s.clock.world;
  const say = (line: string) => execute(s, line).join("\n");
  ours(w).ship.x = 0; ours(w).ship.y = 1400;
  say("hoist out the cutter");
  for (let i = 0; i < 12; i++) { if (w.officers.inquiry) say("no"); say("wait 1"); }
  if (w.officers.inquiry) say("no");
  return { s, w, say };
}
const sent = (w: World) => w.shoreParties!.find((p) => p.kind === "passengers")!.where !== "ship" || w.ships.length > 1 && !ours(w).boatRope;

describe("the passengers ordered in with no light seen (T187, 2)", () => {
  it("he asks whether to wait for it; yes waits, and the boat is not sent", () => {
    const p = ready();
    expect(p.say(LAND)).toMatch(ASK);
    expect(p.w.officers.inquiry?.kind).toBe("no-light");
    expect(p.say("yes")).toMatch(/First lieutenant: Aye aye, sir: we'll wait for their light\./);
    expect(p.w.officers.inquiry).toBeNull();
    expect(sent(p.w)).toBe(false);
  });

  it("ordered again before it shows, he asks again (T218): told to send her in, he asks no more", () => {
    const p = ready();
    p.say(LAND);
    p.say("wait for it");
    expect(p.say(LAND)).toMatch(ASK);
    expect(p.say("send her in")).toMatch(/Land the passengers at the cove, aye aye, sir/);
  });

  for (const line of ["no", "send her in", "no, send them in", "we'll not wait", "don't wait"]) {
    it(`"${line}" sends her at once`, () => {
      const p = ready();
      p.say(LAND);
      expect(p.say(line)).toMatch(/Land the passengers at the cove, aye aye, sir/);
    });
  }

  it("is not asked once the light has been seen", () => {
    const p = ready();
    p.w.lanterns![0]!.watch = { ...(p.w.lanterns![0]!.watch ?? { seen: 1 }), reported: p.w.t } as never;
    expect(p.say(LAND)).toMatch(/Land the passengers at the cove, aye aye, sir/);
  });
});
