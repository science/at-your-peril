/**
 * Their light overdue, and the ship carried along the shore by the stream while she waits for it (T224). In still water she lay
 * where she was, and it cost nothing to wait on; in the stream she is miles off by the time the captain is told.
 */
import { describe, expect, it } from "vitest";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { landingStep } from "../../src/orders/landing-aims.ts";
import { riskTheBoat } from "../../src/orders/surf-counsel.ts";
import { ours } from "../../src/orders/world.ts";

/** Darkened off the cove at five in the evening, too far off for their light ever to be seen, the questions of the night's work not put. */
function farOff() {
  const s = createSession(landingLevel(6, 29), { scenario: "landing", seed: 6, autoPause: "normal" }), w = s.clock.world;
  w.officers.enabled = false;
  ours(w).lights = "darkened";
  ours(w).ship.y += 12 * 1852;
  w.t = 9 * 3600;
  return { s, w, light: w.lanterns![0]!.from, say: (l: string) => execute(s, l).join("\n") };
}

describe("waiting for a light that does not come", () => {
  it("he is called when it is overdue: the first lieutenant's word stops the clock, where his reminders before then do not", () => {
    const p = farOff();
    const said = p.say("wait for the light");
    expect(said).toMatch(/No light yet from the shore, sir\..* we should have seen it by now/);
    expect(p.s.clock.paused).toBe(true);
    expect(p.w.t).toBeGreaterThan(p.light + 1500);
    expect(p.w.t).toBeLessThan(p.light + 2 * 3600);
  });

  it("miles beyond its reach by his own reckoning, he does not say that they should have seen it, but what would bring them where they can (the newcomer's pickup, thirty-seven miles off)", () => {
    const p = farOff(); p.w.t = p.light + 1600; p.w.reckoned!.y += 20 * 1852;
    expect(landingStep(p.w)!.remind).toMatch(/^No light yet from the shore, sir\. The cove bears .* miles: we're too far off to see it\. Shall we make for the cove\? \(make for the cove\)$/);
  });

  it("in the middle watch, their light is the one they show again, and ours at eight is remembered", () => {
    const w = landingLevel(4, 29, "middle-watch");
    w.officers.enabled = false; ours(w).lights = "darkened"; w.t = w.lanterns![0]!.looked! + 60;
    expect(landingStep(w)!.remind).toMatch(/^No light from the shore yet, sir, since they had ours at eight\./);
    Object.assign(w.lanterns![0]!, { watch: { at: w.t, reported: w.t, bearing: 180 } });
    expect(landingStep(w)!.remind).toMatch(/^There's their light from the shore, sir\. They had ours at eight, and are waiting on us: one light now, and they'll look for the boat; two, and they'll look for us tomorrow night\. \(answer with one light; or show two lights\)/);
  });

  it("in the middle watch, the boat ordered in before they show it again, he says so", () => {
    const w = landingLevel(4, 29, "middle-watch"), s = createSession(w, { scenario: "landing", seed: 4, autoPause: "off" });
    ours(w).lights = "darkened"; w.officers.inquiry = null;
    expect(execute(s, "land the passengers").join(" ")).toMatch(/We've not had their light since eight, sir/);
  });

  it("lying to show them two lights, and theirs overdue, the next step is to look for it, whatever the surf", () => {
    const p = farOff();
    p.w.service!.tellTomorrow = true;
    p.w.t = p.light + 1600;
    expect(landingStep(p.w)).toMatchObject({ aim: "Watch for the friends' light, and show them two, for tomorrow night.", remind: expect.stringMatching(/No light yet from the shore, sir/), late: true });
  });

  it("the two lights agreed to before theirs is due, he is not asked again whether to go in or come back tomorrow (a playtest, 2026-12-26)", () => {
    const p = farOff();
    Object.assign(p.w.service!, { surfTold: true, tellTomorrow: true }); p.w.sea.waveHeight = 3;
    p.w.t = p.light - 1200;
    const step = landingStep(p.w)!;
    expect(step.aim).toMatch(/^Close the cove, darkened/); // far off yet: the next thing to do, and no question
    expect(step.remind ?? "").not.toMatch(/do we go in/);
    // Risked after all, he shows them no two lights: the boat is going in.
    const cove = p.w.shorePlaces!.find((x) => x.id === "cove")!, near = { x: cove.x, y: cove.y + 1500 };
    Object.assign(ours(p.w).ship, near); Object.assign(p.w.reckoned!, near);
    expect(landingStep(p.w)!.aim).toMatch(/watch for the friends' light, to show them two\.$/);
    riskTheBoat(p.w); expect(p.w.service).toMatchObject({ risked: true }); expect(p.w.service!.tellTomorrow).toBeUndefined();
  });

  it("shown our one light before the level began (one in the morning, the council's choice): told again to come back tomorrow, with theirs overdue and not seen, he does not ask to lie there for it again: they are left without a word", () => {
    const p = farOff();
    p.w.officers.enabled = true;
    p.w.officers.silenced = ["cables-unbent"];
    p.w.t = p.light + 1600; Object.assign(p.w.lanterns![0]!, { expecting: true });
    const leave = () => { const said = p.say("come back tomorrow"); return /leave it for tonight all the same/.test(said) ? p.say("yes") : said; };
    expect(leave()).toMatch(/Shall we lie here till it shows, and answer it with two lights/);
    expect(p.say("yes")).toMatch(/we'll wait for it/);
    const said = leave();
    expect(said).not.toMatch(/Shall we lie here till it shows/);
    expect(p.w.service).toMatchObject({ ended: "refused", unsignalled: true });
  });
});
