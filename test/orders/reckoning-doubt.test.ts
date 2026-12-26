import { describe, expect, it } from "vitest";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { raidLevel } from "../../src/cli/raid-level.ts";
import { positionAnswer } from "../../src/cli/deck.ts";
import { startLevel } from "../../src/cli/game.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { doubtOf, doubtWords } from "../../src/orders/dead-reckoning.ts";
import { takeDeparture } from "../../src/orders/departure.ts";
import { whereAnswer } from "../../src/orders/land-watch.ts";
import { stepWorld } from "../../src/orders/world.ts";
import { captainFrame } from "../../src/present/captain-frame.ts";

// The master's doubt of his reckoning (the coordinator's follow-up, 2026-12-17): his own estimate of how far out he may
// be, grown by the run and the time since the last known point, never worked from the truth; said at the opening and
// when asked, and sent in the captain's frame for the deck to draw the charted shore with a band of that width.
describe("the master's doubt of his reckoning", () => {
  it("is about two miles at the landing's opening, with no fix since Jersey", () => {
    const w = landingLevel(3);
    expect(doubtOf(w)).toBeGreaterThanOrEqual(1.8 * NAUTICAL_MILE);
    expect(doubtOf(w)).toBeLessThanOrEqual(2.2 * NAUTICAL_MILE);
    expect(doubtWords(w)).toBe("No fix since we lost Jersey, sir: I'd not swear to her within two miles.");
  });

  it("is the same at every seed: it is his estimate, not the truth's error", () => {
    expect(doubtOf(landingLevel(11))).toBe(doubtOf(landingLevel(3)));
  });

  it("grows with the run and the time since the last known point", () => {
    const w = landingLevel(3), was = doubtOf(w);
    for (let i = 0; i < 2 * 3600 * 2; i++) stepWorld(w); // two hours of half-second steps
    expect(doubtOf(w)).toBeGreaterThan(was + 0.2 * NAUTICAL_MILE);
    // Half a mile more since T224: a stream runs along this shore that no directions give him, and his doubt owns to it.
    expect(doubtWords(w)).toMatch(/^No fix since we lost Jersey, sir: I'd not swear to her within (three|three and a half) miles\.$/);
  });

  it("shrinks to a cable or two after a position given from the chart", () => {
    const w = landingLevel(3);
    expect(takeDeparture(w, { kind: "position", lat: 48.64, lon: -2.505 })).toMatch(/^Very good, sir: I take my departure from the position you give\. .*Within a cable or two, by that\.$/);
    expect(doubtOf(w)).toBeLessThanOrEqual(2 * 185.2);
    expect(doubtWords(w)).toMatch(/^By your departure at 16:00, within a cable or two, sir\.$/);
  });

  it("after a departure by bearing and distance, allows a tenth of the distance", () => {
    const w = landingLevel(3);
    takeDeparture(w, { kind: "bearing", place: "cove", bearing: 180, nm: 3 });
    expect(doubtOf(w)).toBeGreaterThan(0.3 * NAUTICAL_MILE - 1);
    expect(doubtOf(w)).toBeLessThan(0.5 * NAUTICAL_MILE);
  });

  it("is said with her position and with the bearing of a place", () => {
    const w = landingLevel(3);
    expect(positionAnswer(w)).toMatch(/No fix since we lost Jersey, sir: I'd not swear to her within two miles\.$/);
    expect(whereAnswer(w, "cove")).toMatch(/by account, sir\. No fix since we lost Jersey: I'd not swear to her within two miles\.$/);
  });

  it("is sent in the captain's frame, in metres, to the nearest ten", () => {
    const w = landingLevel(3), f = captainFrame(w);
    expect(f.reckoned?.doubt).toBe(Math.round(doubtOf(w) / 10) * 10);
  });

  it("is told at the landing's opening, after the orders", () => {
    const r = startLevel("landing", { seed: 3, autoPause: "normal", station: null, save: null, replay: null });
    if ("error" in r) throw new Error(r.error);
    expect(r.lines.join("\n")).toMatch(/(?:Master|Mr Josiah Penhallow, master): No fix since we lost Jersey, sir: I'd not swear to her within two miles\./);
  });

  // The raid by night, played from the chart (2026-12-18): asked at once, before the first step began his reckoning,
  // he said "From our departure at 08:00", the game's time 0, with the game at 18:00.
  it("asked before his reckoning has begun, gives his departure as now", () => {
    const w = raidLevel(5, { night: true });
    expect(w.reckoned).toBeUndefined();
    expect(doubtWords(w)).toBe("From our departure at 18:00, within a cable or two, sir.");
  });
});
