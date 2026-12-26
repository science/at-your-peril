/**
 * The raid on the third day (T229; the user's UAT, 2026-12-25): "we tried to raid the battery and the wind was force 6, preventing landing. So I ordered "stand out to sea" to end the mission, but that isn't understood ... "quit" ends
 * the entire game, which is bad - so there's no way to proceed forward in the game." And under all the sail she'll bear the main topgallant mast was lost, the master having said that he was afraid for it.
 */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { flowLine, openCareer } from "../../src/cli/career-flow.ts";
import { startLevel } from "../../src/cli/game.ts";
import { raidLevel, raidOptionsFor } from "../../src/cli/raid-level.ts";
import { careerStore } from "../../src/cli/saves.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { newCareer, type Career } from "../../src/exercise/career.ts";
import { raidEnded } from "../../src/exercise/service.ts";
import { spiritsOf } from "../../src/exercise/treatment.ts";
import { createWeek } from "../../src/exercise/week.ts";
import { ours } from "../../src/orders/world.ts";
import { probableWaveHeight } from "../../src/weather/beaufort.ts";

/** The user's day: the wind south by east, force 6, off the land. */
const BLOW = { from: 174, kn: 25 };
function atRaid(): { dir: string; c: Career } {
  const dir = mkdtempSync(join(tmpdir(), "ayp-raid-")), week = createWeek(1, 29); week.day = 3; week.weather[2] = { from: 174, force: 6 };
  const c: Career = { ...newCareer("Thomas Hale"), path: ["a-particular-service"], service: { part: "week", landed: "landed", week, pending: { choice: { kind: "raid", district: "erquy", battery: "erquy" }, night: true } } };
  careerStore("hale", dir).save(c); return { dir, c };
}
const begin = (dir: string) => { const r = startLevel("raid-night", { seed: 2, autoPause: "off", station: null, save: "hale", replay: null, dir, service: true, par: false }); if ("error" in r) throw new Error(r.error); return r; };

describe("a raid given up", () => {
  it("stand out to sea, nobody sent: he is asked once, and the order again ends the night, written to the career", () => {
    const { dir } = atRaid(), r = begin(dir), say = (l: string) => execute(r.session, l).join("\n");
    expect(say("stand out to sea")).toMatch(/irst lieutenant: We'll leave the battery for tonight, then, sir\? \(stand out to sea again gives it up, and ends the night; any other order goes on with it\)/);
    expect(r.session.clock.world.raidLevel!.ended).toBeUndefined();
    expect(say("head out to sea")).toMatch(/The level is over: .*Quit to leave it/);
    const c = careerStore("hale", dir).load()!;
    expect(c.service!.pending).toBeUndefined(); expect(c.service!.week!.log.at(-1)).toMatchObject({ outcome: "withdrawn" }); expect(c.service!.week!.day).toBe(4);
    say("quit"); expect(r.career!.quit()).toBe("written");
  });

  it("another order between, and he is asked afresh", () => {
    const { dir } = atRaid(), r = begin(dir), say = (l: string) => execute(r.session, l).join("\n");
    say("stand out to sea"); say("steer north"); expect(say("stand out to sea")).toMatch(/We'll leave the battery for tonight, then/); expect(r.session.clock.world.raidLevel!.ended).toBeUndefined();
  });

  it("quit in the middle, and the career offers to begin it again or to come away: it never stands still", () => {
    const { dir } = atRaid(), r = begin(dir); execute(r.session, "wait 1"); execute(r.session, "quit"); expect(r.career!.quit()).toBe("not-counted");
    const o = openCareer(careerStore("hale", dir)), words = o.lines.join(" ");
    expect(words).toMatch(/1\. Go in again, from the evening\..*2\. Come away: the day is spent, and nothing done\./); expect(o.then).toBeUndefined();
    const away = flowLine(o.flow, "2").lines.join(" ");
    expect(away).toMatch(/THE EVENING .*came away again with no party sent/); expect(away).toMatch(/\(day 4 of/);
    expect(careerStore("hale", dir).load()!.service!.pending).toBeUndefined();
  });

  it("or goes in again", () => {
    const { dir } = atRaid(), o = openCareer(careerStore("hale", dir));
    expect(flowLine(o.flow, "1").then).toEqual({ level: "raid-night", service: true });
  });
});

describe("the credit for holding back (T233)", () => {
  const givenUp = (force: number) => { const { c } = atRaid(); c.service!.week!.weather[2] = { from: 174, force }; return { c, after: raidEnded(c, null) }; };
  const first = (c: Career) => c.people.find((p) => p.role === "first-lieutenant")!.regard;
  it("in force 6 no boat could land: his first lieutenant and the people think the better of him, once in the week", () => {
    const { c, after } = givenUp(6);
    expect(after.service!.evening).toMatch(/came away again with no party sent\. No boat could have landed on that beach today/);
    expect(first(after)).toBe(first(c) + 1); expect(spiritsOf(after)).toBe(spiritsOf(c) + 1);
    const again = raidEnded({ ...after, service: { ...after.service, pending: c.service!.pending! } }, null);
    expect(first(again)).toBe(first(after)); expect(spiritsOf(again)).toBe(spiritsOf(after));
  });
  it("in a fine breeze there is no credit in it", () => {
    const { c, after } = givenUp(3);
    expect(first(after)).toBe(first(c)); expect(spiritsOf(after)).toBe(spiritsOf(c)); expect(after.service!.evening).not.toMatch(/No boat/);
  });
});

describe("the sea under the land", () => {
  it("the wind blowing off the shore at Erquy raises little sea there; blowing on, the whole of it", () => {
    const { c } = atRaid(), off = raidLevel(1, { ...raidOptionsFor(c), night: true });
    expect(off.sea.waveHeight).toBeLessThan(0.5 * probableWaveHeight(25));
    c.service!.week!.weather[2] = { from: 330, force: 6 };
    expect(raidLevel(1, { ...raidOptionsFor(c), night: true }).sea.waveHeight).toBeCloseTo(probableWaveHeight(25), 1);
  });
});

describe("all the sail she'll bear, in a strong breeze", () => {
  for (const seed of [821666, 1, 2]) it(`he keeps her masts in her, and if he fears for one he takes sail in (seed ${seed})`, () => {
    const w = raidLevel(seed, { night: true, wind: BLOW }), s = createSession(w, { scenario: "raid-night", seed, autoPause: "off" });
    execute(s, "make all sail she'll bear"); execute(s, "steer N by E"); let said = "";
    for (let i = 0; i < 30; i++) said += execute(s, "wait 1").join("\n");
    expect(said).not.toMatch(/carried away/); expect(ours(w).ship.sails["main-topgallant"]!.stage).toBe("furled");
  });

  it("made to carry too much, he shortens as soon as a mast complains, and does not set it again at once", () => {
    const w = raidLevel(1, { night: true, wind: { from: 174, kn: 18 } }), s = createSession(w, { scenario: "raid-night", seed: 1, autoPause: "off" });
    execute(s, "make all sail she'll bear"); execute(s, "steer N by E"); for (let i = 0; i < 12; i++) execute(s, "wait 1");
    const before = Object.values(ours(w).ship.sails).filter((x) => x.stage === "set").length;
    w.watch.overpressed["main-topgallant"] = true; w.watch.easedFor["main-topgallant"] = 0; w.officers.stress = 2; const said = execute(s, "wait 1").join("\n");
    expect(said).toMatch(/Master: (?:Shortening sail to|Taking in the studding sails)/);
    for (let i = 0; i < 8; i++) execute(s, "wait 1");
    expect(Object.values(ours(w).ship.sails).filter((x) => x.stage === "set").length).toBeLessThan(before);
  });
});
