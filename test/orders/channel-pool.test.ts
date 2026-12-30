/**
 * Coming up to the pool (T270; the user's play of 2026-12-28). Asked "We're in the pool, Captain. Shall we let go the anchor?" with the spire sixty degrees from the mill, and his orders and the
 * pilot himself saying sixty-four, he asked which of them was wrong. "We're approaching the pool and you should consider dropping anchor when your readings are showing us there."
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { byTheLine, onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { KNOT } from "../../src/core/units.ts";
import { channelStep } from "../../src/orders/channel-aims.ts";
import { wayIn } from "../../src/orders/channel-way.ts";
import { channelChecks } from "../../src/orders/channel.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { poolWords } from "../../src/present/channel-words.ts";
import { pilotWords } from "../../src/present/pilot-words.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => { const w = pilotsLevel(1), s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" }); execute(s, "lay off the entry for me"); delete w.channel!.planning; return w; });
const at = (h: number, m = 0) => (h - 8) * 3600 + m * 60;
const put = (along: number, kn: number, t = at(16, 38), sail = false): World => {
  const w = start(), me = ours(w);
  Object.assign(me.ship, onTheLine(along, 0), { heading: PILOTS_LINE, u: kn * KNOT, v: 0, r: 0 }); w.t = t; delete w.reckoned; me.crew.helm.order = { kind: "course", heading: PILOTS_LINE };
  if (!sail) for (const x of Object.values(me.ship.sails)) x.stage = "furled";
  return w;
};
const pool = (w: World) => channelChecks(w).filter((f) => f.kind === "pool-near").map((f) => ({ matter: f.matter, asks: !!f.proposal, words: pilotWords(f.kind, f.facts, f.proposal) }));

/** The user, 2026-12-29: "the master notices that we're in the pool - this again is too easy. And I think the pilot should suggest that we are nearing the pool ... before we arrive to the pool but as we enter the area where the pool might be." */
const NAMED = /in the pool|at the pool|foot of the pool|\b(5\d|6[0-35-9]) degrees/;
describe("coming up to the pool", () => {
  it("within three cables or so he says that it is near, and how it is found; not the reading, nor how far", () => {
    expect(pool(put(-700, 1.8))).toEqual([]);
    const [said, ...more] = pool(put(-540, 1.8)); expect(more).toEqual([]);
    expect(said).toMatchObject({ matter: "near", asks: false });
    expect(said!.words).toMatch(/^We're nearing the pool, Captain.*sextant.*64 degrees from the spire to the mill.*rock and the mill in one.*let go/s); expect(said!.words).toMatch(/\(Alt\+X for the sextant\)$/); expect(said!.words).not.toMatch(NAMED);
  });
  it("and he says no otherwise till she is through it: nobody tells the captain that she is there", () => {
    const first = pool(put(-540, 1.5));
    for (const along of [-300, -165, -60, 0, 40]) {
      const w = put(along, 1.5); expect(pool(w), String(along)).toEqual(first);
      const step = channelStep(w)!; expect(step.aim).toMatch(/^Find the pool: .*64 degrees/); expect(step.aim).not.toMatch(NAMED); expect(step.remind).toBeUndefined();
      expect(poolWords(w)).not.toMatch(NAMED); const advice = wayIn(w)!; expect("words" in advice && advice.words).toMatch(/64 degrees/); expect("words" in advice && advice.words).not.toMatch(NAMED);
    }
  });
  it("nor the master, at the place marked on the chart", () => {
    const w = put(-100, 2.5, at(16, 38), true), s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
    execute(s, "lay off the pool for me"); expect(w.levelOrders!.places!.some((p) => p.id === "pool")).toBe(true); const said = [1, 2].map(() => execute(s, "wait 1").join("\n")).join("\n");
    expect(byTheLine(ours(w).ship).along).toBeGreaterThan(20); expect(said).not.toMatch(/at the pool|pool's abeam/);
  });
  it("through the middle with way on her, he speaks up: the beach is next", () => {
    const [said] = pool(put(110, 1.5)); expect(said).toMatchObject({ matter: "past", asks: false }); expect(said!.words).toMatch(/through the middle.*68 degrees.*Let go now.*\(let go the anchor\)/);
  });
  it("her way gone anywhere near it, he has the captain look to the sextant, and let go if it is near enough", () => {
    for (const along of [-400, -150, 0]) {
      const [said] = pool(put(along, 0.4)); expect(said).toMatchObject({ matter: "stopped", asks: false }); expect(said!.words).toMatch(/lost her way.*between 60 degrees and 68.*let go here.*less.*no room to turn.*\(let go the anchor; or set the topsails\)$/); expect(said!.words).not.toMatch(/in the pool|at the pool|foot of the pool/);
    }
  });
  it("and says it again every five minutes that she lies so: told once, she drifted for half an hour on to the bank (played, 2026-12-29)", () => {
    const w = put(-150, 0.4, at(16, 20)), matters = new Set<string | undefined>(); for (let k = 0; k <= 11; k++) { for (const f of pool(w)) matters.add(f.matter); w.t += 60; } expect([...matters]).toEqual(["stopped", "stopped:1", "stopped:2"]);
    Object.assign(ours(w).ship, onTheLine(-150), { u: 1 }); expect(pool(w).map((f) => f.matter)).toEqual(["near"]); ours(w).ship.u = 0.1; expect(pool(w).map((f) => f.matter)).toEqual(["stopped"]);
  });
  it("where he has said that it may be let go, he does not ask whether it is meant", () => {
    const w = put(-160, 0.4), s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" }); expect(execute(s, "let go the anchor").join()).not.toMatch(/short of the pool/);
  });
  it("in the dark there is no angle to be read, and he goes by the log", () => {
    const w = put(-300, 1.5, at(16, 40)); channelChecks(w); w.t = at(17); for (let k = 0; k < 6; k++) { w.t += 60; channelChecks(w); }
    expect(pool(w).map((f) => f.words).join()).toMatch(/^By the log we should be in the pool/);
  });
});
