/**
 * "Not tonight, tomorrow" (T225; the user's UAT, 2026-12-25): "we'll need to signal to shore 'next night' via prearranged code
 * rather than 'acknowledge, boat on the way'"; and what the captain is waiting for, and whether the cutter can go in the water,
 * told him. One light toward the shore is the boat on its way; two are "not tonight: look for us tomorrow".
 */
import { describe, expect, it } from "vitest";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { knownPoint } from "../../src/orders/dead-reckoning.ts";
import { ours } from "../../src/orders/world.ts";
import { toldTomorrow } from "../../src/orders/night-signal.ts";

/** Off the cove on the 28th at the hour their light first shows, `nm` north of it, darkened; the surf not what these test unless asked. */
function off(nm = 1.2, before = 60) {
  const s = createSession(landingLevel(1, 28, "flood", { rough: true }), { scenario: "landing", seed: 1, autoPause: "normal" }), w = s.clock.world, me = ours(w).ship;
  w.officers.silenced.push("cables-unbent", "could-carry-more", "sound-in", "anchor-to-wait", "setting-down");
  const say = (l: string) => execute(s, l).join("\n");
  say("darken ship"); w.service!.surfTold = true; w.service!.risked = true;
  w.t = w.lanterns![0]!.from - before; w.sky = undefined;
  me.x = 0; me.y = nm * 1852 - 700;
  Object.assign(w.reckoned!, { x: me.x, y: me.y }); knownPoint(w, 185, { kind: "fix" }); // and the master knows it
  return { s, w, say, light: w.lanterns![0]! };
}
/** Run on till their light has been seen and reported. */
function lit(nm = 1.2) { const p = off(nm); for (let i = 0; i < 6 && p.light.watch?.reported === undefined; i++) p.say("wait 1"); expect(p.light.watch?.reported).toBe(3); return p; }

const OFFER = /First lieutenant: They'll wait on that beach all night for us, sir, if we go without a word\. Shall I show them two lights first, for tomorrow night\?/;

describe("two lights: not tonight, tomorrow (T225)", () => {
  it("shown at the captain's word, they are seen, their light goes in, and the night can be left", () => {
    const p = lit();
    expect(p.say("show two lights")).toMatch(/Two lights toward the shore, aye aye, sir: not tonight, tomorrow\./);
    expect(toldTomorrow(p.w)).toBe(true);
    expect(p.say("come back tomorrow")).not.toMatch(OFFER);
    expect(p.w.service!.ended).toBe("refused"); expect(p.w.service!.unsignalled).toBeUndefined();
  });

  it.each(["signal them tomorrow night", "tell them not tonight", "signal the shore we'll come tomorrow", "answer with two lights", "tell them we'll come back tomorrow"])("%s", (words) => {
    const p = lit(); p.say(words); expect(toldTomorrow(p.w), words).toBe(true); expect(p.w.service!.ended).toBeUndefined();
  });

  it("the night left with one light shown and no boat: the first lieutenant offers the two, and yes shows them and leaves", () => {
    const p = lit(); p.say("answer with one light");
    expect(p.say("come back tomorrow")).toMatch(OFFER);
    expect(p.w.service!.ended).toBeUndefined();
    expect(p.say("yes")).toMatch(/two lights/i);
    expect(toldTomorrow(p.w)).toBe(true); expect(p.w.service!.ended).toBe("refused"); expect(p.w.service!.unsignalled).toBeUndefined();
  });

  it("told no, he goes, and it is kept that they were left looking for a boat", () => {
    const p = lit(); p.say("answer with one light"); p.say("come back tomorrow");
    expect(p.say("no")).toMatch(/We've left them on that beach looking for our boat, sir\./);
    expect(p.w.service!.ended).toBe("refused"); expect(p.w.service!.unsignalled).toBe(true);
  });

  it("too far off for ours to be seen, he says so, and the night is not left on it", () => {
    const p = lit(2.35); p.light.watch!.at = p.w.t; Object.assign(p.light, { answer: 1, answered: p.w.t }); ours(p.w).ship.y += 900;
    p.say("come back tomorrow");
    expect(p.say("yes")).toMatch(/I doubt it will carry so far/);
    expect(p.w.service!.ended).toBeUndefined();
  });

  it("told again to leave it, the two shown and no sign that they were seen, he goes, and does not offer them over and over", () => {
    const p = lit(2.35); p.light.watch!.at = p.w.t; Object.assign(p.light, { answer: 1, answered: p.w.t }); ours(p.w).ship.y += 900;
    p.say("come back tomorrow"); p.say("yes");
    expect(p.say("come back tomorrow")).toMatch(/We've left them on that beach looking for our boat, sir\./);
    expect(p.w.service!.ended).toBe("refused"); expect(p.w.service!.unsignalled).toBe(true);
  });

  it("but a mile nearer in, he offers them again: they may be seen from there", () => {
    const p = lit(2.35); p.light.watch!.at = p.w.t; Object.assign(p.light, { answer: 1, answered: p.w.t }); ours(p.w).ship.y += 900;
    p.say("come back tomorrow"); p.say("yes"); Object.assign(p.w.reckoned!, { y: p.w.reckoned!.y - 1852 });
    expect(p.say("come back tomorrow")).toMatch(OFFER); expect(p.w.service!.ended).toBeUndefined();
  });

  it("told tomorrow, there is nobody on the beach to land them to", () => {
    const p = lit(); p.say("show two lights");
    expect(p.say("land the passengers")).toMatch(/First lieutenant: We've told them tomorrow, sir, and they've gone up from the beach: there's nobody to land them to\. \(come back tomorrow\)/);
  });
});

describe("next, with the business of the light to go on with", () => {
  it("he is told the step at once, and at each next till he answers, and the time does not run past it", () => {
    const p = lit(1.2), t = p.w.t;
    expect(p.say("next")).toMatch(/First lieutenant: There's their light from the shore, sir, and we've not answered it\..*\(answer with one light; or show two lights\)/);
    expect(p.say("next")).toMatch(/I must have an answer to this, sir\. There's their light from the shore, and we've not answered it\./);
    expect(p.w.t).toBe(t);
    p.say("no"); p.say("next");
    expect(p.w.t).toBeGreaterThan(t);
  });

  it("answered, the boat is the next of it; and while she is hoisted out, next is for that", () => {
    const p = lit(1.2); p.light.watch!.at = p.w.t;
    p.say("answer with one light");
    expect(p.say("next")).toMatch(/Their light's answered, sir: shall we hoist out the \w+(?: \w+)? and send the passengers in\?/);
    p.say("hoist out the cutter"); const t = p.w.t; p.say("next");
    expect(p.w.t).toBeGreaterThan(t);
  });
});

describe("what we wait for (T225)", () => {
  it("lying off the cove, he tells the captain the plan of the night once: the hour, the code, and what to say", () => {
    const p = off(1.2, 1800); let said = "";
    p.say("heave to"); for (let i = 0; i < 12; i++) said += `${p.say("wait 1")}\n`;
    const plan = /First lieutenant: Their light's due at half past five in the evening, sir, and we should see it from here\. One light from us, and they'll look for the boat; two, and they'll go home\. If they've had nothing from us by nine, they'll go home too, and come down again tomorrow night\.\n.*First lieutenant: There's nothing to do till their light, sir, .* Shall I call you when it shows\?/g;
    expect(said.match(plan) ?? [], said).toHaveLength(1);
  });

  it.each(["Can we send the cutter out in this weather?", "can we launch the cutter", "can the boat go in tonight", "is it safe to launch the cutter?"])("%s", (q) => {
    const s = createSession(landingLevel(1, 28, "flood", { rough: true }), { scenario: "landing", seed: 1, autoPause: "off" });
    expect(execute(s, q).join("\n")).toMatch(/First lieutenant: We can hoist the cutter out safely enough here, sir: it's the surf on that beach I'd ask about\.\nMaster: It's too far off to tell yet, sir/);
  });

  it("can we see the light from here? By where the master has her", () => {
    const s = createSession(landingLevel(1, 28, "flood", { rough: true }), { scenario: "landing", seed: 1, autoPause: "off" });
    expect(execute(s, "can we see the light from here?").join("\n")).toMatch(/It carries two miles and a half at most, and by the master's reckoning we're .+ miles off: we must be nearer\./);
  });
});
