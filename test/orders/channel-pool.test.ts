/**
 * Coming up to the pool (T270; the user's play of 2026-12-28). Asked "We're in the pool, Captain. Shall we let go the anchor?" with the spire sixty degrees from the mill, and his orders and the
 * pilot himself saying sixty-four, he asked which of them was wrong. "We're approaching the pool and you should consider dropping anchor when your readings are showing us there."
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { KNOT } from "../../src/core/units.ts";
import { channelStep } from "../../src/orders/channel-aims.ts";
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

describe("coming up to the pool", () => {
  it("short of the middle he says how the angle stands and what it is to be, and leaves the reading and the moment to the captain", () => {
    const [said, ...more] = pool(put(-165, 1.8)); expect(more).toEqual([]);
    expect(said).toMatchObject({ matter: "up", asks: false }); expect(said!.words).toMatch(/^We're coming up to the pool, Captain: the spire's 60 degrees from the mill\. When you have it at 64, that's the place to let go\. \(let go the anchor\)$/);
    expect(said!.words).not.toMatch(/in the pool|Shall we/);
  });
  it("and nobody else tells the captain meanwhile that she is in it", () => {
    const w = put(-165, 1.8), step = channelStep(w)!; expect(step.aim).toMatch(/when the spire is 64 degrees/); expect(step.remind).toBeUndefined();
    expect(poolWords(w)).toMatch(/coming up to it.*60 degrees.*64/);
  });
  it("where the angle shows her there, he asks", () => {
    for (const along of [-60, 0, 40]) expect(pool(put(along, 1.5)), String(along)).toEqual([{ matter: "there", asks: true, words: "We're in the pool, Captain. Shall we let go the anchor?" }]);
  });
  it("through the middle with way on her, he speaks up, though his question stands unanswered or was told no", () => {
    const [said] = pool(put(110, 1.5)); expect(said).toMatchObject({ matter: "past", asks: false }); expect(said!.words).toMatch(/through the middle.*68 degrees.*Let go now.*\(let go the anchor\)/);
  });
  it("her way all but gone short of it, he asks there, and says that she will not come up to it", () => {
    const [said] = pool(put(-150, 0.4)); expect(said).toMatchObject({ matter: "there", asks: true }); expect(said!.words).toMatch(/not come up to the 64.*Shall we let go the anchor\?$/);
  });
  it("in the dark there is no angle to be read, and he goes by the log", () => {
    const w = put(-300, 1.5, at(16, 40)); channelChecks(w); w.t = at(17); for (let k = 0; k < 6; k++) { w.t += 60; channelChecks(w); }
    expect(pool(w).map((f) => f.words).join()).toMatch(/^By the log we should be in the pool/);
  });
});
