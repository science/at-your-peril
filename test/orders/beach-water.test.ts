/**
 * The four offered a boat from outside the sands, and the water at the beach (played 2027-01-02: "the cutter can take the four in from here", with five knots of way on and the beach to be dry
 * before she could come there; she went, and brought them back). "We never punish the captain badly with false information" (the user): he says when she can go, how long there is water, and
 * once more when it has become doubtful with the boat here yet; and where there is no time left for it, he says that.
 */
import { describe, expect, it } from "vitest";
import { aboutTimeWords } from "../../src/core/clock.ts";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { flatDries } from "../../src/orders/ferry.ts";
import { onErrand } from "../../src/orders/landing.ts";
import { levelStep } from "../../src/orders/level-orders.ts";
import { seatedIn } from "../../src/orders/seats.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";

const at = (h: number, m = 0) => (h - 8) * 3600 + m * 60;
const say = (s: Session, line: string) => execute(s, line).join("\n");
/** Off the entry after dark, darkened and lying outside by the captain's word, their light seen and not answered. */
const seen = keptWorld(() => {
  const w = pilotsLevel(1), me = ours(w);
  Object.assign(me.ship, onTheLine(-2350), { heading: PILOTS_LINE + 90, u: 0, v: 0, r: 0 });
  for (const sail of Object.values(me.ship.sails)) sail.stage = "furled";
  me.crew.helm.order = { kind: "course", heading: PILOTS_LINE + 90 }; me.lights = "darkened";
  w.t = at(17, 29); w.landWatch = { lastSeen: w.t, bearing: 185 }; delete w.reckoned; w.channel!.outside = "lies"; delete w.channel!.planning;
  const s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
  for (let i = 0; i < 12 && w.lanterns![0]!.watch?.reported === undefined; i++) say(s, "wait 1");
  w.officers.inquiry = null;
  return w;
});
function night(t: number, kn = 0): { w: World; s: Session } {
  const w = seen(), me = ours(w); Object.assign(me.ship, onTheLine(-2350), { u: kn * 0.514444, v: 0, r: 0 }); w.t = t; delete w.reckoned;
  return { w, s: createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" }) };
}
const words = (w: World): string => levelStep(w)!.remind ?? "";
const HOUR = "half past seven", DOUBTFUL = /doubtful whether she can land the four/g;
/** With the ship kept moving, so that the boat cannot be lowered. */
const on = (w: World, s: Session, till: number, kn: number) => { let all = ""; while (w.t < till) { ours(w).ship.u = kn * 0.514444; Object.assign(ours(w).ship, onTheLine(-2350)); all += `${say(s, "wait 0.25")}\n`; } return all; };

describe("the boats offered from outside the sands", () => {
  it("lying still, with time enough, they can go from here", () => { expect(words(night(at(17, 40)).w)).toMatch(/the boats can do it\./); });
  it("with too much way on for a boat to leave her, he says what she waits for", () => {
    for (const t of [at(17, 40), at(17, 58)]) { const said = words(night(t, 5).w); expect(said).toMatch(/as soon as the way is off the ship/); expect(said).not.toMatch(/take the four in from here|boats can do it\./); }
  });
  it("there only on the last of the water, he says till what hour there is enough", () => {
    const { w } = night(at(18, 12)), said = words(w); expect(aboutTimeWords(flatDries(w))).toContain(HOUR);
    expect(said).toMatch(new RegExp(`water enough at that beach till about ${HOUR}`)); expect(said).toMatch(/Shall we send them (?:in|both)\?/); expect(said).not.toMatch(/entry|pool/);
    expect(said.match(/water/g)).toHaveLength(1);
  });
  it("with no time left to land them, he does not offer it as if there were, and the captain may send them all the same", () => {
    const { w, s } = night(at(18, 30)), said = words(w);
    expect(said).toMatch(new RegExp(`${HOUR}.*could not be there in time to land the four`)); expect(said).not.toMatch(/can take the four|can do it|entry|pool/);
    expect(say(s, "next")).toMatch(/could not be there in time/); expect(say(s, "yes")).toMatch(/Land the passengers at the cove/);
  });
  it("told no to that, he does not ask it again", () => { const { w, s } = night(at(18, 30)); say(s, "next"); say(s, "no"); expect(say(s, "wait 15")).not.toMatch(/could not be there in time/); expect(w.lanterns![0]!.answered).toBeUndefined(); });
});

describe("the boat ordered in, and here yet", () => {
  it("when it has become doubtful he says so once, with the hour, and not what to do", () => {
    const { w, s } = night(at(17, 45), 5); say(s, "next"); say(s, "yes"); const said = on(w, s, at(18, 45), 5);
    expect(said.match(DOUBTFUL)).toHaveLength(1);
    const line = said.split("\n").find((l) => /doubtful whether/.test(l))!; expect(line).toMatch(/1st Lieut/); expect(line).toContain(HOUR); expect(line.replace("(1st Lieut.)", "")).not.toMatch(/\(|\?|entry|pool/);
    const [, h, m] = /\[(\d\d):(\d\d)\]/.exec(line)!; expect(at(Number(h), Number(m))).toBeGreaterThan(at(18, 0)); expect(at(Number(h), Number(m))).toBeLessThan(at(18, 25));
  });
  it("gone in good time, nothing is said of it", () => {
    const { w, s } = night(at(17, 40)); say(s, "next"); say(s, "yes"); let said = ""; for (let i = 0; i < 30 && !(onErrand(w, "land") && !seatedIn(w)); i++) said += say(s, "wait 1");
    expect(onErrand(w, "land") && !seatedIn(w)).toBeTruthy(); expect(said).not.toMatch(DOUBTFUL);
  });
  it("told already that she could not be there in time, he does not say it over again, and gives no hour for her to be back", () => {
    const { w, s } = night(at(18, 30)); say(s, "next"); let said = say(s, "yes"); for (let i = 0; i < 10; i++) said += say(s, "wait 1");
    expect(w.t).toBeGreaterThan(at(18, 35)); expect(said).not.toMatch(DOUBTFUL); expect(said).toMatch(/taking the passengers into her/); expect(said).not.toMatch(/looks to be back/);
  });
});
