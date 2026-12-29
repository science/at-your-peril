/**
 * One counsel for lying off Erquy with a boat to send (the week played, 2026-12-28): the first lieutenant said "heave to, and hoist out the cutter", the
 * pilot, a minute later, that she was setting down on the land and must fill; three times round in five minutes. He looks where she would drift before he says it.
 */
import { closeItWords } from "../../src/orders/landing-aims.ts";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { describe, expect, it } from "vitest";
import { raidLevel } from "../../src/cli/raid-level.ts";
import { chartSays } from "../../src/coast/coast.ts";
import { norm360 } from "../../src/core/angles.ts";
import { KNOT, NAUTICAL_MILE } from "../../src/core/units.ts";
import { beginReckoning } from "../../src/orders/dead-reckoning.ts";
import { hoistOut } from "../../src/orders/boats.ts";
import { FATHOM } from "../../src/orders/lead.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { anchorageHere, liesFor, pilotageChecks } from "../../src/orders/pilotage.ts";
import { raidStep } from "../../src/orders/raid-aims.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { inquiryWords } from "../../src/present/text.ts";
import { forceToKnots } from "../../src/weather/beaufort.ts";
import { keptWorld } from "../support/kept.ts";

/** The day it was found on: the wind SSE, force 3, and the Jersey pilot aboard. */
const day = keptWorld(() => raidLevel(1, { wind: { from: 157.5, kn: forceToKnots(3) }, waveHeight: 0.4, pilot: true, ship: "Pelican", orders: "service", day: 3 }));

/** Close-hauled on the starboard tack at four knots, so far (nm) east and north of the cove, the master knowing where she is. */
function at(east: number, north: number): World {
  const w = day(), c = w.shorePlaces!.find((p) => p.id === "cove")!, me = ours(w), to = { x: c.x + east * NAUTICAL_MILE, y: c.y + north * NAUTICAL_MILE };
  Object.assign(me.ship, to, { heading: norm360(157.5 - me.crew.weatherliness.closeHauledTwa), u: 4 * KNOT, v: 0 });
  me.crew.manoeuvre = null;
  beginReckoning(w); // the master knowing where she is
  issueOrder(w, { kind: "full-and-by", tack: "starboard" });
  return w;
}
/** The places about the cape, within a boat's pull of the cove, with water for her. */
const places = (): [number, number][] => {
  const w = day(), c = w.shorePlaces!.find((p) => p.id === "cove")!, out: [number, number][] = [];
  for (let e = -2; e <= 2; e += 0.5) for (let n = 1; n <= 2.8; n += 0.3) {
    if (Math.hypot(e, n) <= 2.9 && chartSays(w, { x: c.x + e * NAUTICAL_MILE, y: c.y + n * NAUTICAL_MILE }) > 5 * FATHOM) out.push([e, n]);
  }
  return out;
};
const said = (w: World) => raidStep(w)!.remind ?? "";
const settingDown = (w: World) => pilotageChecks(w).find((s) => s.kind === "setting-down" && s.due! <= w.t);

describe("off Erquy, with the boat to send", () => {
  it("he says heave to only where she can lie: nobody says within a quarter of an hour that she will be on the land in ten minutes", () => {
    let hove = 0, not = 0;
    for (const [e, n] of places()) {
      const w = at(e, n);
      if (!/\(heave to; then hoist/.test(said(w))) { not++; continue; }
      if (++hove % 4) continue; // one in four is sailed
      issueOrder(w, { kind: "heave-to" });
      for (let t = 0; t < 900; t += 0.5) {
        stepWorld(w);
        if (t % 30 === 0) expect(Number(settingDown(w)?.facts.seconds ?? Infinity), `${e},${n} after ${t} s`).toBeGreaterThan(600);
      }
    }
    expect(hove).toBeGreaterThan(8);
    expect(not).toBeGreaterThan(2);
  });

  it("where she cannot, he says why, and what serves for the boat too: an anchor, where there is ground for one; else the master takes her where she can lie", () => {
    const close = places().map(([e, n]) => at(e, n)).filter((w) => liesFor(w) < 900);
    const ground = close.filter((w) => anchorageHere(w, ours(w))), none = close.filter((w) => !anchorageHere(w, ours(w)));
    expect(ground.length).toBeGreaterThan(0);
    for (const w of ground) expect(said(w)).toMatch(/near enough to send the party in, but she'd not lie here hove to: she'd be on the (?:land|shoals) in .*\. We might come to an anchor, and hoist out the cutter\. \(anchor here; then hoist out the cutter\)$/);
    for (const w of none) expect(said(w)).toMatch(/but she'd not lie here hove to: .*\. The master will know where there's room to lie\. \(make for the cove\)$/);
  });

  it("the cutter going out, and she setting down: the anchor is what is offered, and not to fill with the boat at the yards", () => {
    const w = at(-1, 2.2); // eight fathoms and sand, a rock a mile under her lee
    issueOrder(w, { kind: "heave-to" });
    for (let t = 0; t < 120; t += 0.5) stepWorld(w);
    hoistOut(w);
    let s: ReturnType<typeof settingDown>;
    for (let t = 0; t < 600 && !(t > 10 && s); t += 0.5) { stepWorld(w); s = settingDown(w); }
    expect(s!.proposal).toMatchObject({ kind: "anchor", deck: { what: "come-to" } });
    expect(s!.role).toBe("pilot");
    expect(inquiryWords(s as never, w)).toMatch(/She's setting down on (?:the land|the shoal), Captain, and she'll be on it in .*\. There's .* fathoms here, and .*: I'd let go the anchor, with the boat to send\. Shall we\?/);
  });

  it("the cutter at the yards and way on her: he does not say heave to where she cannot lie", () => {
    const w = at(-0.8, 2.6); // rocks close under her lee, and no room to swing
    hoistOut(w);
    expect(said(w)).toMatch(/^We'll lower the cutter when there's room to lie, sir: hove to here she'd be on the (?:land|shoals) in .*\. The master will know where\. \(make for the cove\)$/);
  });

  it("at anchor in a stream of a knot, no shoal is ahead of her: nobody would have her steer clear of it", () => {
    const w = at(0.8, 2.6), me = ours(w); // rocks within three cables on every side but one
    for (let h = 0; h < 360; h += 45) {
      Object.assign(me.ship, { heading: h, u: 1.2 * KNOT }); me.crew.manoeuvre = null; delete me.pilotSeen; delete me.crew.moored;
      const under = pilotageChecks(w).some((s) => s.kind === "shoal-water");
      me.crew.moored = true; delete me.pilotSeen;
      expect(pilotageChecks(w).some((s) => s.kind === "shoal-water")).toBe(false);
      if (under) return;
    }
    expect.unreachable("no shoal within reach of her on any heading");
  });
});

describe("off the cove by night, and the master bringing her to an anchor", () => {
  it("the first lieutenant does not put the course for the cove against the anchor he was told to let go", () => {
    const w = landingLevel(2, 28), me = ours(w), cove = w.shorePlaces!.find((p) => p.id === "cove")!;
    me.lights = "darkened";
    expect(closeItWords(w, cove)).toBe(" (make for the cove)");
    me.comingTo = { anchor: "best-bower", phase: "rounding-to" };
    expect(closeItWords(w, cove)).toBe("");
    delete me.comingTo;
    me.anchorThere = { order: 1 };
    expect(closeItWords(w, cove)).toBe("");
  });
});
