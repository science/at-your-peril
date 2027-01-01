/**
 * She may lie too far to windward of the pilot's line to go out from where she is (to-the-line.ts). On 1 January 2027 a player anchored a hundred and twenty metres to the
 * west of it, in the breadth of the pool, and ordered "pull her up to the line". "She's well up to the line already, sir," said the master, "there's room for her to pay
 * off", and she set her topsails, steered the way out, and was on the west bank in two minutes: the channel is not so wide as the pool.
 */
import { describe, expect, it } from "vitest";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { byTheLine, onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { sailsSet } from "../../src/orders/channel.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => pilotsLevel(1));
const at = (h: number, m = 0) => (h - 8) * 3600 + m * 60;
const say = (s: Session, line: string) => execute(s, line).join("\n");
const me = (s: Session) => ours(s.clock.world);
const until = (s: Session, done: () => boolean, minutes: number) => { let said = ""; for (let i = 0; i < minutes && !done(); i++) said += `\n${say(s, "wait 1")}`; return said; };

/** At anchor in the pool in the dark, `off` metres east of the line (less than nothing: west), and weighed from there, her head out and the sweeps manned. */
function berthed(off: number, wind?: number): Session {
  const w: World = start(), v = ours(w);
  Object.assign(v.ship, onTheLine(-15, off), { heading: PILOTS_LINE + 180, u: 0, v: 0, r: 0 });
  for (const x of Object.values(v.ship.sails)) x.stage = "furled";
  v.crew.helm.order = { kind: "course", heading: PILOTS_LINE + 180 };
  w.t = at(18, 19);
  if (wind !== undefined) Object.assign(w.wind, { meanDir: wind, veer: 0 });
  v.lights = "darkened";
  delete w.reckoned;
  delete w.channel!.planning;
  for (const p of w.shoreParties!) p.where = "ship";
  const s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
  for (const line of ["let go the anchor", "out sweeps", "wait 4", "steer north by west", "wait 2"]) say(s, line);
  return s;
}
/** Weighed as she lies, his question answered no; and set back then with room ahead of her, for the sweeps have had her near the bank before the anchor is up. */
function aweigh(off: number, wind?: number): Session { const s = berthed(off, wind); if (/Shall I bring/.test(say(s, "weigh anchor"))) say(s, "no"); for (let i = 0; i < 90 && me(s).crew.moored; i++) say(s, "wait 0.2"); Object.assign(me(s).ship, onTheLine(40, off), { u: 0, v: 0, r: 0 }); return s; }
const out = (s: Session) => { until(s, () => byTheLine(me(s).ship).along < -1200 || !!me(s).ship.aground, 25); return { along: byTheLine(me(s).ship).along, aground: !!me(s).ship.aground }; };

describe("lying too far to windward of the line, with the bank on that side ahead of her", () => {
  it("he says so when she is to be weighed, and asks to bring her over to it first; yes, and she goes out clear", () => {
    const s = berthed(-118);
    expect(say(s, "weigh anchor")).toMatch(/a hundred and fifty yards to the west of the line.*the bank on that side ahead of her\. Shall I bring her over to the line with the sweeps first, and take her out from there\?/s);
    expect(say(s, "yes")).toMatch(/Man the capstan.*bring her over to it under the sweeps as soon as the anchor's up, and then take her out/s);
    const said = until(s, () => !me(s).crew.moored && byTheLine(me(s).ship).off > -32, 25);
    expect(said).not.toMatch(/taken the ground/);
    say(s, "wait 1");
    say(s, "set the topsails");
    expect(out(s)).toMatchObject({ aground: false });
    expect(byTheLine(me(s).ship).along).toBeLessThan(-1200);
  });

  it("under the sweeps alone she goes out clear as well", () => {
    const s = berthed(-118);
    say(s, "weigh anchor");
    say(s, "yes");
    until(s, () => byTheLine(me(s).ship).along < -300 || !!me(s).ship.aground, 40);
    expect(!!me(s).ship.aground).toBe(false);
    expect(byTheLine(me(s).ship).along).toBeLessThan(-300);
  });

  it("told no, and then to pull her up to the line, he brings her over to it", () => {
    const s = aweigh(-118);
    expect(say(s, "pull her up to the line")).toMatch(/to the west of it, with the bank on that side ahead of her: I'll bring her over to it under the sweeps/);
    until(s, () => byTheLine(me(s).ship).off > -32, 12);
    expect(!!me(s).ship.aground).toBe(false);
  });

  it("sail ordered there before he has spoken of it, he asks then; yes, and it is set at the line", () => {
    const s = aweigh(-118);
    delete s.clock.world.channel!.lineAsked;
    expect(say(s, "set the topsails")).toMatch(/to the west of the line.*the bank on that side.*and set the sail there\?/s);
    expect(sailsSet(me(s))).toBe(false);
    expect(say(s, "yes")).toMatch(/bring her over to it under the sweeps, and set the sail/);
    until(s, () => sailsSet(me(s)), 15);
    expect(Math.abs(byTheLine(me(s).ship).off)).toBeLessThan(50);
    expect(out(s)).toMatchObject({ aground: false });
  });

  it("no, and it is set as he ordered: what comes of it is the captain's", () => {
    const s = aweigh(-118);
    expect(say(s, "set the topsails")).not.toMatch(/Shall I bring/);
    until(s, () => sailsSet(me(s)), 3);
    expect(sailsSet(me(s))).toBe(true);
  });

  it("asked for advice there, he would have her over to the line first, and the first lieutenant has no other counsel", () => {
    const s = aweigh(-118), w = s.clock.world;
    Object.assign(w.shoreParties!.find((p) => p.kind === "passengers")!, { where: "ashore", place: "cove", met: true });
    w.service!.ended = "landed";
    expect(say(s, "Mr Penhallow, what would you advise?")).toMatch(/too far to the west.*over to the line under the sweeps first/s);
    expect(say(s, "what do I do now?")).toMatch(/too far to the west.*\(pull her over to the line; set (?:the topsails|all plain sail)\)/s);
  });

  it("forty metres to windward there is room, and he says so as before", () => {
    expect(say(aweigh(-35), "pull her up to the line")).toMatch(/well up to the line already/);
  });

  it.each([236.25, 258.75, 281.25])("she comes out clear with the wind from %s degrees", (wind) => {
    const s = berthed(-118, wind);
    say(s, "weigh anchor");
    say(s, "yes");
    say(s, "set the topsails");
    const track: string[] = [];
    for (let i = 0; i < 40 && byTheLine(me(s).ship).along > -1200 && !me(s).ship.aground; i++) { const said = say(s, "wait 1"), p = byTheLine(me(s).ship); track.push(`${p.along.toFixed(0)}/${p.off.toFixed(0)}/${me(s).ship.heading.toFixed(0)}${/line, sir/.test(said) ? " LINE" : ""}${sailsSet(me(s)) ? " sail" : ""}`); }
    if (process.env.TRACK) console.log(wind, track.join("  "));
    expect(!!me(s).ship.aground, track.join("  ")).toBe(false);
    expect(byTheLine(me(s).ship).along).toBeLessThan(-1200);
  });

  it.each(["pull her down to the line", "pull her over to the line", "bring her down to the line", "bring her over to the line", "bring her across to the line"])("%s is understood", (line) => {
    expect(say(aweigh(-118), line)).toMatch(/bring her over to it under the sweeps/);
  });
});
