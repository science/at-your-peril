/**
 * The pickup left for another night, and the two lights that say so (the week played, 29 December 2026): his offer to come back tomorrow has the lights in it, and she
 * does not stand out till they are shown and seen; the captain's own order to go is questioned once, and then obeyed.
 */
import { describe, expect, it } from "vitest";
import { pickupLevel } from "../../src/cli/landing-level.ts";
import { pickupBayLevel } from "../../src/cli/pickup-bay-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { knownPoint } from "../../src/orders/dead-reckoning.ts";
import { toldTomorrow } from "../../src/orders/night-signal.ts";
import { pickupStep } from "../../src/orders/pickup-aims.ts";
import { ours, stepWorld } from "../../src/orders/world.ts";

const NIGHTS = [["the pilot's bay", pickupBayLevel], ["the older cove", pickupLevel]] as const;

/** Darkened, `nm` off their light and a minute before it is due, with too much surf on the beach; `night` of December. */
function off(make: (typeof NIGHTS)[number][1], { nm = 1.6, night = 6 as 6 | 9, surf = 2.2 } = {}) {
  const w = make(1, night), s = createSession(w, { scenario: w.levelOrders!.id, seed: 1, autoPause: "normal" }), me = ours(w).ship, light = w.lanterns![0]!;
  w.officers.silenced.push("cables-unbent", "could-carry-more", "sound-in", "anchor-to-wait", "setting-down", "call-offered");
  const say = (l: string) => execute(s, l).join("\n");
  say("darken ship");
  w.t = light.from - 60; w.sky = undefined;
  const out = (w.shorePlaces![0]!.seaward! * Math.PI) / 180;
  me.x = light.x + nm * 1852 * Math.sin(out); me.y = light.y + nm * 1852 * Math.cos(out);
  Object.assign(w.reckoned!, { x: me.x, y: me.y }); knownPoint(w, 185, { kind: "fix" });
  w.sea.waveHeight = surf; stepWorld(w); w.sea.waveHeight = surf;
  return { s, w, say, light };
}
type Night = ReturnType<typeof off>;
/** Run on till he has asked of the surf, and their light has been seen and reported. */
function asked(p: Night) {
  let said = "";
  for (let i = 0; i < 10 && !(p.light.watch?.reported && p.w.officers.inquiry?.kind === "surf-counsel"); i++) { p.w.sea.waveHeight = 2.2; said += `${p.say("wait 1")}\n`; }
  expect(p.w.officers.inquiry?.kind, said).toBe("surf-counsel");
  return said;
}

describe.each(NIGHTS)("too much surf at %s", (_, make) => {
  it("he asks it all in one: to risk it, or to show them two lights and come back tomorrow; and yes shows them, sees theirs go in, and stands out", () => {
    const p = off(make);
    expect(asked(p)).toMatch(/Shall we risk it, or show them two lights and come back tomorrow\?/);
    const said = p.say("come back tomorrow");
    expect(said).toMatch(/Two lights toward the shore, aye aye, sir\. Theirs has gone in\.[^]*stand her out to sea[^]*They've had our two lights, sir/);
    expect(said).toMatch(/have had your two lights, and know that they are to look for you again/);
    expect(toldTomorrow(p.w)).toBe(true); expect(p.w.service!.ended).toBe("refused"); expect(p.s.dayEnded).toBe(true);
  });

  it("their light not shown yet, he waits for it, and she stands out only when they have had the two", () => {
    const p = off(make); p.w.t -= 1200; p.w.service!.surfTold = true;
    for (let i = 0; i < 5 && p.w.officers.inquiry?.kind !== "surf-counsel"; i++) { p.w.sea.waveHeight = 2.2; p.say("wait 1"); }
    expect(p.light.watch?.reported).toBeUndefined();
    expect(p.say("come back tomorrow")).toMatch(/we'll wait for it, and I'll show them the two myself/);
    expect(p.w.service!.ended).toBeUndefined();
    expect(pickupStep(p.w)!.aim).toMatch(/two/);
    let said = "";
    for (let i = 0; i < 40 && !p.s.dayEnded; i++) { p.w.sea.waveHeight = 2.2; said += `${p.say("wait 1")}\n`; }
    expect(said).toMatch(/Two lights shown, sir, and theirs has gone in/);
    expect(p.w.service!.ended).toBe("refused"); expect(toldTomorrow(p.w)).toBe(true);
  });

  it("too far off for ours to be seen, he says so, and the night is not left on it; told again, he goes", () => {
    const p = off(make); asked(p);
    const out = (p.w.shorePlaces![0]!.seaward! * Math.PI) / 180;
    ours(p.w).ship.x += 2 * 1852 * Math.sin(out); ours(p.w).ship.y += 2 * 1852 * Math.cos(out);
    expect(p.say("come back tomorrow")).toMatch(/I doubt it will carry so far/);
    expect(p.w.service!.ended).toBeUndefined();
    expect(pickupStep(p.w)!.remind).toMatch(/\(take us closer to the land; or come back tomorrow\)/);
    expect(p.say("come back tomorrow")).toMatch(/left them on that beach looking for our boat/);
    expect(p.w.service!.ended).toBe("refused"); expect(toldTomorrow(p.w)).toBe(false);
  });

  it("the captain's own order to go is questioned once: no, and she goes without a word", () => {
    const p = off(make); asked(p); p.w.officers.inquiry = null; p.w.service!.tooRough = true;
    expect(p.say("come back tomorrow")).toMatch(/They'll wait on that beach all night for us, sir, if we go without a word\. Shall I show them two lights first, for tomorrow night\?/);
    expect(p.w.service!.ended).toBeUndefined();
    expect(p.say("no")).toMatch(/left them on that beach looking for our boat/);
    expect(p.w.service!.ended).toBe("refused");
  });

  it("on the last of the four nights nothing is said of tomorrow", () => {
    const p = off(make, { night: 9 });
    expect(asked(p)).not.toMatch(/tomorrow/);
  });
});
