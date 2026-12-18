/**
 * The master's route among the shoals (the-coast.md, CS8): a way laid on what he believes of the water, at the
 * tide's lowest while she is on her way, a cable off shoal water where there is room, straightened into legs.
 */
import { describe, expect, it } from "vitest";
import { beginReckoning, doubtMargin } from "../../src/orders/dead-reckoning.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { createWorld, type World } from "../../src/orders/world.ts";
import { believedDepth } from "../../src/orders/pilotage.ts";
import { shoalRoute } from "../../src/orders/shoal-route.ts";
import { tideHeight, type Coast } from "../../src/coast/coast.ts";
import { createObject } from "../../src/objects/objects.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { F5_WEATHERLINESS, sail } from "../orders/support.ts";
import { BANK, FIXTURE_ORIGIN, FIXTURE_POINTS, PINNACLE, TEST_ORIGIN, fixtureBay, shoreDepth, testCoast } from "./support.ts";
import { comeTo, tackleOf } from "../../src/orders/anchors.ts";
import { raidLevel } from "../../src/cli/raid-level.ts";
import { placeAt } from "../../src/coast/places.ts";
import { ours } from "../../src/orders/world.ts";
import { NoWater } from "../../src/orders/shoal-route.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { loadCoast } from "../../src/cli/coast-file.ts";
import { LOCAL_08 } from "../../src/cli/landing-level.ts";
import { estimateWeatherliness } from "../../src/orders/orders.ts";

/** The test bay with the tide standing `h` m above datum, or rising and falling `range` m about it twice a day. */
function tided(h: number, range = 0): Coast {
  const terms: Record<string, { H: number; g: number }> = range ? { M2: { H: range / 2, g: 0 } } : {};
  return { ...testCoast(), tide: { port: "test", constants: { z0: 0, terms }, minutes: 0, ratio: 1, z0: h } };
}

function sloop(at: { x: number; y: number }, coast: Coast, wind = { from: 0, kn: 10 }, seed = 1, t?: number): World {
  const w = createWorld({
    cls: ALBATROSS, name: "Albatross", preset: "plain sail", heading: 270, speedKn: 0, wind, seed,
    weatherliness: F5_WEATHERLINESS, origin: TEST_ORIGIN, coast, ...(t !== undefined ? { t } : {}),
  });
  Object.assign(w.ships[0]!.ship, at);
  return w;
}

/** The least water he believes lies along the legs from `from` through the points, at the tide he reckoned with. */
function leastAlong(w: World, from: { x: number; y: number }, points: { x: number; y: number }[], t: number): number {
  const v = w.ships[0]!;
  let least = Infinity, p = from;
  for (const q of points) {
    const d = Math.hypot(q.x - p.x, q.y - p.y);
    for (let s = 0; s <= d; s += 10) {
      const pt = { x: p.x + ((q.x - p.x) * s) / d, y: p.y + ((q.y - p.y) * s) / d };
      if (Math.hypot(pt.x - from.x, pt.y - from.y) < 50) continue;
      least = Math.min(least, believedDepth(w, v, pt, t).depth);
    }
    p = q;
  }
  return least;
}

describe("the master's route among the shoals (CS8)", () => {
  it("is the straight line where the water is deep enough all the way", () => {
    const w = sloop({ x: 600, y: 900 }, tided(3));
    const r = shoalRoute(w, w.ships[0]!, { x: 600, y: 900 }, { x: -600, y: 900 })!;
    expect(r.points).toEqual([{ x: -600, y: 900 }]);
  });

  it("goes round the bank, every leg in water that floats her", () => {
    const from = { x: 900, y: 380 }, to = { x: -100, y: 420 };
    const w = sloop(from, tided(3));
    const r = shoalRoute(w, w.ships[0]!, from, to)!;
    expect(r.points.length).toBeGreaterThan(1);
    expect(r.points.at(-1)).toEqual(to);
    expect(leastAlong(w, from, r.points, w.t)).toBeGreaterThanOrEqual(r.need);
    // and keeps some room off the bank's edge
    for (const p of r.points) expect(Math.hypot(p.x - BANK.x, p.y - BANK.y)).toBeGreaterThan(BANK.r + 40);
  });

  // J7 4, the coordinator's addition: "A prudent master widens his margins by his doubt." Half his doubt, at most a mile,
  // more room off the bank where there is room (doubtMargin).
  it("gives the bank more room by half his doubt of his reckoning", () => {
    // Open water, the straight way passing about 240 m off the bank's edge: room enough without his doubt.
    const from = { x: 1100, y: 400 }, to = { x: 200, y: 1000 };
    const nearest = (w: World) => {
      const r = shoalRoute(w, w.ships[0]!, from, to)!;
      let least = Infinity, p = from;
      for (const q of r.points) {
        const d = Math.hypot(q.x - p.x, q.y - p.y);
        for (let s = 0; s <= d; s += 10) least = Math.min(least, Math.hypot(p.x + ((q.x - p.x) * s) / d - BANK.x, p.y + ((q.y - p.y) * s) / d - BANK.y));
        p = q;
      }
      return least;
    };
    const sure = sloop(from, tided(3)), doubting = sloop(from, tided(3));
    beginReckoning(doubting);
    doubting.reckoned!.doubt = { t: doubting.t, base: 600, run: 0, by: { kind: "start" } };
    expect(doubtMargin(doubting)).toBe(300);
    const ROOM_M = 185;
    expect(nearest(sure)).toBeLessThan(BANK.r + 300);
    expect(nearest(doubting)).toBeGreaterThan(BANK.r + ROOM_M + 250);
  });

  it("keeps clear of a pinnacle smaller than a square", () => {
    const from = { x: 0, y: 900 }, to = { x: 0, y: 300 };
    const w = sloop(from, tided(3));
    const r = shoalRoute(w, w.ships[0]!, from, to)!;
    expect(r.points.length).toBeGreaterThan(1);
    let p = from, nearest = Infinity;
    for (const q of r.points) {
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      for (let s = 0; s <= d; s += 5) nearest = Math.min(nearest, Math.hypot(p.x + ((q.x - p.x) * s) / d - PINNACLE.x, p.y + ((q.y - p.y) * s) / d - PINNACLE.y));
      p = q;
    }
    expect(nearest).toBeGreaterThan(50);
  });

  it("reckons with the tide's lowest while she is on her way, not the water now", () => {
    // A moment with the tide falling a metre and a half or more within the two hours he looks at.
    // The bare shore, with neither the bank nor the rock, so only the tide moves the way.
    const coast = { ...tided(0, 6), dangers: [] };
    coast.depth = coast.depth.map((_, k) => Math.round(shoreDepth(coast.y0 + (Math.floor(k / coast.cols) + 0.5) * coast.cell) * 10));
    const probe = sloop({ x: 0, y: 900 }, coast);
    let t0 = 0;
    const fall = (t: number) => tideHeight(probe, t, { x: 0, y: 0 }) - Math.min(...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((k) => tideHeight(probe, t + k * 600, { x: 0, y: 0 })));
    while (fall(t0) < 1.5) t0 += 600;
    expect(t0).toBeLessThan(86400);
    const low = Math.min(...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((k) => tideHeight(probe, t0 + k * 600, { x: 0, y: 0 })));
    // A line along the shore with water enough now, and half a metre too little at the tide's lowest.
    const need = 3.3 + 1.8288;
    const y = (1200 * (need - low - 0.5)) / 20 - 200;
    const from = { x: 900, y }, to = { x: -900, y };
    const w = sloop(from, coast, { from: 0, kn: 10 }, 1, t0);
    expect(believedDepth(w, w.ships[0]!, { x: 0, y }).depth).toBeGreaterThan(need);
    const r = shoalRoute(w, w.ships[0]!, from, to)!;
    expect(Math.max(...r.points.map((p) => p.y))).toBeGreaterThan(y + 50);
  });

  it("ends at the nearest water that floats her when the place itself does not", () => {
    const from = { x: 900, y: 900 };
    const w = sloop(from, tided(3));
    const r = shoalRoute(w, w.ships[0]!, from, { x: BANK.x, y: BANK.y })!;
    const end = r.points.at(-1)!;
    expect(believedDepth(w, w.ships[0]!, end).depth).toBeGreaterThanOrEqual(r.need);
    expect(Math.hypot(end.x - BANK.x, end.y - BANK.y)).toBeLessThan(BANK.r + 150);
  });

  it("takes her round the bank to a buoy behind it without touching, at seeds 1 to 8", () => {
    for (let seed = 1; seed <= 8; seed++) {
      const from = { x: 900, y: 380 }, buoy = { x: -100, y: 420 };
      // Two metres of tide: a metre short of floating her over the bank, so the straight line would ground.
      const w = sloop(from, tided(2), { from: 0, kn: 10 }, seed);
      w.ships[0]!.ship.u = 2;
      w.objects.push(createObject("can", { id: "b", name: "the buoy", x: buoy.x, y: buoy.y }));
      issueOrder(w, { kind: "make-for", target: "b", name: "the buoy" });
      const events = sail(w, 1800, (types) => types.includes("RouteDone"));
      const v = w.ships[0]!;
      expect(events.filter((e) => e.type === "Grounded"), `seed ${seed}`).toEqual([]);
      // His own way: he does not ask the captain about the shoals he is steering clear of.
      expect(events.filter((e) => e.type === "Inquiry" && e.data?.kind === "shoal-water"), `seed ${seed}`).toEqual([]);
      expect(events.some((e) => e.type === "RouteDone"), `seed ${seed}`).toBe(true);
      expect(Math.hypot(v.ship.x - buoy.x, v.ship.y - buoy.y), `seed ${seed}`).toBeLessThan(250);
    }
  });

  it("takes her into the fixture bay past the east point's reef and brings her to an anchor without touching, at seeds 1 to 8 (the plan's test)", () => {
    for (let seed = 1; seed <= 8; seed++) {
      const w = createWorld({
        cls: ALBATROSS, name: "Albatross", preset: "plain sail", heading: 270, speedKn: 4, wind: { from: 20, kn: 10 }, seed,
        weatherliness: F5_WEATHERLINESS, origin: FIXTURE_ORIGIN, coast: fixtureBay(),
      });
      const v = w.ships[0]!;
      // East of the cove, where the straight line to the anchorage lies across the east point and its reef.
      Object.assign(v.ship, { x: 1600, y: 500 });
      for (const a of tackleOf(v)) a.bent = true;
      w.objects.push(createObject("can", { id: "b", name: "the anchorage", x: 0, y: 450 }));
      issueOrder(w, { kind: "make-for", target: "b", name: "the anchorage" });
      const legs = v.crew.route!.legs;
      expect(legs.length, `seed ${seed}`).toBeGreaterThan(1);
      const events = sail(w, 3600, (types) => types.includes("RouteDone"));
      expect(events.some((e) => e.type === "RouteDone"), `seed ${seed}`).toBe(true);
      expect(comeTo(w, v, {})).toEqual({ ok: true });
      events.push(...sail(w, 3600, () => !!v.crew.moored), ...sail(w, 600));
      expect(v.crew.moored, `seed ${seed}`).toBe(true);
      expect(Math.abs(v.ship.x), `seed ${seed}`).toBeLessThan(FIXTURE_POINTS.east.x - 200); // inside the cove
      expect(events.filter((e) => e.type === "Grounded"), `seed ${seed}`).toEqual([]);
    }
  });

  it("finds a long way on the real bay without its search running away: north-east of the Cap d'Erquy into Erquy's bay", () => {
    // Found laying the pilotage trial (CS12): the costs kept in 32-bit floats rounded up past the sum just made, and a
    // square taken from the queue a second time was expanded again, so the queue grew until memory ran out.
    const w = raidLevel(1), cape = placeAt(w, "cap-erquy"), v = ours(w);
    w.t = 7.2 * 3600;
    const from = { x: cape.x + 4000, y: cape.y + 5000 }, to = { x: cape.x - 450, y: cape.y - 1000 };
    const started = performance.now();
    const r = shoalRoute(w, v, from, to)!;
    expect(r).not.toBeNull();
    expect(performance.now() - started).toBeLessThan(20_000);
    const end = r.points.at(-1)!;
    expect(Math.hypot(end.x - to.x, end.y - to.y)).toBeLessThan(400);
  });

  it("finds no way in with water enough on a falling tide, says so, and does not steer her onto the rocks", () => {
    // Found laying CS12: five and a half kilometres north of the Cap d'Erquy at ten in the morning of 7 May 1796, two hours before
    // low water at springs, no way into Erquy's bay keeps a fathom under her at the lowest over the next two hours. He
    // laid a straight line to it instead, and put her on the plateau without a word.
    const coast = loadCoast();
    const w = createWorld({
      cls: ALBATROSS, name: "Albatross", preset: "topsails", heading: 180, speedKn: 4, wind: { from: 90, kn: 12 }, seed: 1,
      weatherliness: estimateWeatherliness(ALBATROSS, "plain sail", 12), origin: coast.origin, coast, t: 2 * 3600,
      epoch: Date.UTC(1796, 4, 7, LOCAL_08.h, LOCAL_08.m),
    });
    const cape = placeAt(w, "cap-erquy"), v = ours(w);
    Object.assign(v.ship, { x: cape.x, y: cape.y + 5500 });
    w.objects.push(createObject("hoy", { id: "b", name: "the hoy", x: cape.x - 450, y: cape.y - 1000 }));
    expect(() => issueOrder(w, { kind: "make-for", target: "b", name: "the hoy" })).toThrow(NoWater);
    expect(v.crew.route).toBeFalsy();
    const s = createSession(w, { scenario: "test", seed: 1, autoPause: false });
    expect(execute(s, "make for the hoy").join("\n")).toContain("Master: I can find no way there with a fathom under her keel on this tide, sir.");
    expect(v.crew.route).toBeFalsy();
  });
});

describe("beating up a long leg that narrows at its end (found in play from the chart, seed 3)", () => {
  // From the landing's offing to the cove the wind is foul, and the whole six kilometres were one leg with the cove
  // mouth's channel, 140 m: he went about every few hundred metres, and in light air she would not stay, so wore
  // each time and lost what she had gained. The open water is a leg of its own, with the channel it has.
  it("gives the open water a wide channel and keeps the narrow one for the leg into the cove", async () => {
    const { landingLevel } = await import("../../src/cli/landing-level.ts");
    const w = landingLevel(3), v = ours(w);
    const r = shoalRoute(w, v, { x: 3645, y: 5248 }, { x: 0, y: -600 })!;
    expect(r.channels[0]).toBeGreaterThan(700);
    const last = r.points.length - 1;
    // The cove's head dries at low water: the route ends in the nearest water that floats her, off its mouth: off the
    // drying line (y = 0), which is kept clear of at any tide, by the landing's period chart in blocks of 100 m.
    expect(Math.hypot(r.points[last]!.x, r.points[last]!.y + 600)).toBeLessThan(700);
    for (let i = 1; i < r.points.length; i++) {
      if (r.channels[i] === undefined || r.channels[i]! > 700) continue;
      // A narrow channel only on a leg no longer than it need be: from the open water into the mouth, past the points'
      // reefs, which are kept clear of at any tide.
      expect(Math.hypot(r.points[i]!.x - r.points[i - 1]!.x, r.points[i]!.y - r.points[i - 1]!.y)).toBeLessThan(1700);
    }
  });
});

// The coordinator's follow-up from the landing's playthrough (seed 11): at high water the west point's reef, which
// dries two metres at low water, was covered deep enough to float her, and the route passed 29 m off it. A danger under
// water at any state of the tide is kept clear of, by a margin, whatever the tide now.
describe("a reef covered at high water", () => {
  const segDistance = (p: { x: number; y: number }, a: { x: number; y: number }, b: { x: number; y: number }) => {
    const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy;
    const u = l ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l)) : 0;
    return Math.hypot(a.x + u * dx - p.x, a.y + u * dy - p.y);
  };
  it("is given a margin by the route at high water, as at low", async () => {
    const { landingLevel } = await import("../../src/cli/landing-level.ts");
    const w = landingLevel(11);
    // High water, within the day.
    let high = w.t;
    for (let t = w.t; t < w.t + 13 * 3600; t += 600) if (tideHeight(w, t, { x: 0, y: 500 }) > tideHeight(w, high, { x: 0, y: 500 })) high = t;
    w.t = high;
    expect(tideHeight(w, w.t, { x: 0, y: 500 })).toBeGreaterThan(9);
    const reef = { x: FIXTURE_POINTS.west.x, from: FIXTURE_POINTS.west.to, to: FIXTURE_POINTS.west.to + 150 };
    for (const [from, to] of [[{ x: -2000, y: 700 }, { x: 0, y: 300 }], [{ x: -1500, y: 500 }, { x: 0, y: 600 }]] as const) {
      const r = shoalRoute(w, ours(w), from, to)!, legs = [from, ...r.points];
      let least = Infinity;
      for (let y = reef.from; y <= reef.to; y += 10) for (let i = 1; i < legs.length; i++) least = Math.min(least, segDistance({ x: reef.x, y }, legs[i - 1]!, legs[i]!));
      expect(least, `from (${from.x}, ${from.y})`).toBeGreaterThanOrEqual(150);
    }
  });
});
