/** Lying to off the bar for the jolly boat, the ship is set down on a bank (played on the page, 2026-12-29; docs/review/mission-2-rehearsal.md): what is said of the sands, and what "stand off" is, while it is close aboard. */
import { expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { channelStep } from "../../src/orders/channel-aims.ts";
import { sandChecks } from "../../src/orders/channel-sand.ts";
import { soldiersOf } from "../../src/orders/ferry.ts";
import { ofKind } from "../../src/orders/findings.ts";
import { ours } from "../../src/orders/world.ts";
import { lightAnswer } from "../../src/present/service-answers.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => pilotsLevel(1));
/** Outside, under topsails and moving, the four landed, and the jolly boat coming off with six men. */
function outside(along = -2400) {
  const w = start(), me = ours(w);
  Object.assign(me.ship, onTheLine(along, 0), { heading: PILOTS_LINE + 180, u: 1.5, v: 0, r: 0 }); w.t = (21 - 8) * 3600 + 50 * 60; delete w.reckoned; delete w.channel!.planning; me.lights = "darkened";
  Object.assign(w.shoreParties!.find((p) => p.kind === "passengers")!, { where: "ashore", place: "cove", met: true }); Object.assign(soldiersOf(w)!, { place: "cove" });
  soldiersOf(w)!.ferried!.jolly = { stage: "out", ...onTheLine(-1000), load: 6 };
  const s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
  return { w, me, say: (l: string) => execute(s, l).join(" ").replace(/\s+/g, " ") };
}
/** The pilot sees her setting down on a bank, and would stand her off on the larboard tack. */
const setting = (w: ReturnType<typeof outside>["w"]) => { w.officers.findings = [{ ...ofKind("setting-down"), since: w.t, dueAt: w.t, grace: 0, facts: { seconds: "200", ground: "shoal" }, proposal: { kind: "under-way", heading: 315, standOff: true } } as never]; };

it("nobody says that she is clear of the sands with one close aboard", () => {
  const { w } = outside(-2520), asks = () => sandChecks(w).some((f) => f.kind === "boats-to-come");
  expect(asks()).toBe(true); expect(channelStep(w)!.aim).toMatch(/clear of the sands/);
  setting(w); expect(asks()).toBe(false); expect(channelStep(w)!.aim).not.toMatch(/clear of the sands/); expect(channelStep(w)!.remind).toMatch(/sand close aboard/);
});
it.each(["Stand off.", "Fill and stand off.", "Get us away from this sand, straight out to sea a mile or so, and then stop again.", "stand off the sand"])("%s: off the bank, and not home", (words) => {
  const { w, me, say } = outside(); setting(w);
  expect(say(words)).not.toMatch(/leave her|understand/); expect(me.order?.spec).toMatchObject({ kind: "full-and-by", tack: "larboard" });
});
it("with a course of his own, and to lie to again after it", () => {
  const { w, me, say } = outside(); setting(w); expect(say("No, don't leave her. Fill and steer northwest till there's ten fathoms, and heave to again.")).not.toMatch(/understand/);
  expect(["full-and-by", "steer"]).toContain(me.order?.spec.kind); expect(me.crew.manoeuvre?.kind).not.toBe("heave-to");
});
it("asked after a light, the first lieutenant does not say that the friends have gone with men on the beach", () => {
  const { w } = outside(); w.t = (20 - 8) * 3600; w.lanterns![0]!.met = w.t - 3600;
  expect(lightAnswer(w)).not.toMatch(/gone up/); expect(lightAnswer(w)).toMatch(/on the beach yet/);
});
it("the jolly boat coming off is not said to be aboard", () => { const { say } = outside(); const said = say("where are the boats?"); expect(said).toMatch(/jolly boat's coming off/); expect(said).not.toMatch(/jolly boat is aboard/); });
it("what there is to do, asked after the landing, leaves out what is done", () => { const { say } = outside(); const said = say("what do I do now?"); expect(said).not.toMatch(/to land the passengers|take her in/); expect(said).toMatch(/boats|soldiers/); });
it("fast on the sand he is not told to steer for the marks", () => {
  const w = start(), me = ours(w), s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" }), ask = () => execute(s, "what do I do now?").join(" ");
  Object.assign(me.ship, onTheLine(-1200, -60), { heading: PILOTS_LINE, u: 1.5, v: 0, r: 0 }); delete w.reckoned; delete w.channel!.planning; me.crew.helm.order = { kind: "course", heading: 180 } as never;
  w.pilot = { ...w.pilot, seen: { t: w.t, found: [{ ...ofKind("off-the-line"), facts: { steer: "157.5" } }] } } as never;
  expect(ask()).toMatch(/would have her steer south-southeast/);
  me.ship.aground = { since: w.t } as never; expect(ask()).not.toMatch(/would have her steer/);
});
