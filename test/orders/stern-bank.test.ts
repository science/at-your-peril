/**
 * Her stern and the bank, foretold (docs/design/the-pilots-channel.md, "Her stern on the bank"; src/orders/shift-berth.ts): at anchor near the edge of the pool with her head turned out, her stern lies up
 * toward the bank, and as the tide goes she takes the ground there. The master says so in time, with what would serve, and does it at a word.
 */
import { describe, expect, it } from "vitest";
import { byTheLine, onTheLine } from "../../src/coast/pilots-bay.ts";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, tick } from "../../src/cli/session.ts";
import { barWater } from "../../src/orders/channel.ts";
import { sternOnBank } from "../../src/orders/shift-berth.ts";
import { lyingFast } from "../../src/orders/anchor-watch.ts";
import { ours } from "../../src/orders/world.ts";
import { runTo } from "../../src/time/controller.ts";
import { at, say } from "../support/pool.ts";

/** At anchor so far past the middle of the pool (m) and to the side of the line, the four landed, her head ordered out; run on by the minute, every question but the master's of the bank told no. */
function lying(along: number, off: number, t = at(16, 39)) {
  const w = pilotsLevel(1), s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" }), me = ours(w), said: string[] = [];
  delete w.channel!.planning; delete w.reckoned; w.t = t; Object.assign(me.ship, onTheLine(along, off), { heading: 170, u: 0.5, v: 0, r: 0 });
  for (const x of Object.values(me.ship.sails)) x.stage = "furled";
  w.shoreParties!.find((p) => p.kind === "passengers")!.where = "ashore";
  const run = (minutes: number, until?: () => boolean) => {
    for (let k = 0; k < minutes && !until?.(); k++) { runTo(s.clock, w.t + 60); said.push(...tick(s, 0)); if (w.officers.inquiry && w.officers.inquiry.kind !== "stern-bank") said.push(say(s, "no")); }
  };
  say(s, "let go the anchor"); run(4); say(s, "darken ship"); say(s, "turn her head to north by west");
  return { w, s, me, said, run, asked: () => w.officers.inquiry?.kind === "stern-bank", text: () => said.join("\n") };
}
const BANK = /her stern lies up toward the bank/;

describe("at anchor by the edge of the pool with her head turned out", () => {
  it("the master says that her stern will be on the bank, by what is known aboard, long enough before it to be of use; and once", () => {
    const g = lying(100, 40); g.run(60, g.asked);
    expect(g.asked()).toBe(true); expect(g.me.ship.aground).toBeFalsy(); const told = g.w.t;
    const q = g.w.officers.inquiry!; expect(q).toMatchObject({ kind: "stern-bank", role: "master", proposal: { kind: "anchor", deck: { what: "shift" } } });
    expect(g.text()).toMatch(BANK); expect(g.text()).toMatch(/Shall I\?/); expect(g.text().match(/.*her stern lies.*/)![0]).not.toMatch(/pool|entry/);
    say(g.s, "no"); g.said.length = 0; g.run(110, () => !!g.me.ship.aground);
    // Told no, she takes the ground there: not before the hour he gave by more than a few minutes, and not long after it.
    expect(g.me.ship.aground?.at).toBe("heel"); expect(g.w.t - told).toBeGreaterThan(15 * 60); expect(g.w.t - Number(q.facts.at)).toBeGreaterThan(-5 * 60); expect(g.w.t - Number(q.facts.at)).toBeLessThan(40 * 60);
    expect(g.text()).not.toMatch(BANK); expect(g.text()).not.toMatch(/she'll sit down here in about an hour/);
  }, 120_000);

  it("at a word he weighs, pulls her down the channel with the sweeps, lets go again and has her head out; and she floats there till the bar shuts", () => {
    const g = lying(100, 40); g.run(60, g.asked); const from = byTheLine(g.me.ship).along, begun = g.w.t; g.said.length = 0;
    const answer = say(g.s, "yes"); expect(answer).toMatch(/Aye aye, sir.*weigh.*hundred.*yards.*let go/i);
    // Asked meanwhile what to do, nobody would have sail on her: told so, a captain set the topsails, and she was away without the rest of the soldiers (measured, seed 7).
    g.run(20, () => !g.me.crew.moored && !g.me.ship.aground && g.me.ship.u > 0.1); const now = say(g.s, "what do I do now?"); expect(now).toMatch(/shifting her berth/); expect(now).not.toMatch(/topsails|before it shuts/);
    for (let k = 0; k < 1800 && !lyingFast(g.me); k++) { runTo(g.s.clock, g.w.t + 0.5); g.said.push(...tick(g.s, 0)); if (g.w.officers.inquiry) say(g.s, "no"); }
    expect(say(g.s, "what do I do now?")).toMatch(/bringing her up to her anchor/); // and not "pull her up to the line"
    g.run(25, () => lyingFast(g.me) && byTheLine(g.me.ship).along < from - 50 && !g.w.kept?.length);
    expect(byTheLine(g.me.ship).along).toBeLessThan(from - 50); expect(lyingFast(g.me)).toBe(true); expect(g.w.t - begun).toBeLessThan(25 * 60); expect(g.w.kept ?? []).toEqual([]);
    expect(g.text()).toMatch(/I.ve let go, sir/); expect(g.text()).not.toMatch(/Shall we let go|pool/); expect(sternOnBank(g.w)).toBeNull();
    let touched = false; while (g.w.t < barWater(g.w)!.until - 60) { g.run(1); touched ||= !!g.me.ship.aground; }
    expect(touched).toBe(false); expect(g.text()).not.toMatch(BANK);
  }, 120_000);

  it("belayed as she weighs, it is left off", () => {
    const g = lying(100, 40); g.run(60, g.asked); say(g.s, "yes"); g.run(1); say(g.s, "belay weighing"); g.run(2);
    expect(g.w.kept ?? []).toEqual([]); expect(lyingFast(g.me)).toBe(true); expect(g.me.afterWeigh).toBeUndefined();
  }, 60_000);
});

it("in the middle of it she has room, and he says nothing; told to shift her all the same, he says that she lies well", () => {
  const g = lying(0, 0); g.run(80); expect(g.text()).not.toMatch(BANK); expect(sternOnBank(g.w)).toBeNull();
  expect(execute(g.s, "shift her berth").join("\n")).toMatch(/She lies well enough where she is/);
}, 60_000);

it("the captain may order it himself, asked or not", () => {
  const g = lying(100, 40); g.run(60, g.asked); say(g.s, "no"); expect(say(g.s, "shift her berth farther from the bank")).toMatch(/Aye aye, sir.*weigh/i); expect(g.w.kept?.[0]).toMatchObject({ want: "shift" });
}, 60_000);
