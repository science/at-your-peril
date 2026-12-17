/**
 * Ships towing ships (docs/design/towing.md): the hawser's pull, the tow's state, the sea's jerk, and
 * the rope parting in a gale with a hulk while it holds in moderate weather with a ship that steers.
 */
import { describe, expect, it } from "vitest";
import { rangeTo } from "../../src/core/relative.ts";
import { toKnots } from "../../src/core/units.ts";
import { THAMES } from "../../src/ship/classes/thames.ts";
import { presetSet } from "../../src/ship/ship.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { castOffTow, PASS_S, passTow, steerTow, TOW_LENGTH, towState, type Tow, type TowState } from "../../src/orders/tow.ts";
import { addVessel, ours, stepWorld, type GameEvent, type Vessel, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { snapshot } from "../../src/inspect/frame.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { takePrize } from "../../src/orders/prizes.ts";
import { carryOutDeck } from "../../src/cli/deck.ts";
import { F5_WEATHERLINESS, frigateAtSea } from "./support.ts";

/**
 * Our frigate heading `heading` with the wind from the north at `windKn`, a Thames-class prize 230 m
 * astern of her, both at a knot; the prize a hulk, steering with no sail, or able to set sail.
 */
function towing(o: { windKn: number; heading: number; state: TowState; fast?: boolean }): { w: World; tow: Vessel } {
  const w = frigateAtSea({ heading: o.heading, speedKn: 1, windKn: o.windKn, windFrom: 0, preset: "bare poles" });
  const me = ours(w).ship, h = (o.heading * Math.PI) / 180;
  const tow = addVessel(w, { id: "prize", cls: THAMES, name: "Prize", preset: "bare poles", heading: o.heading, speedKn: 1, x: me.x - 230 * Math.sin(h), y: me.y - 230 * Math.cos(h), weatherliness: F5_WEATHERLINESS });
  if (o.state === "hulk") tow.hulk = true;
  if (o.state === "steering") for (const s of Object.values(tow.ship.sails)) s.lost = true;
  if (o.fast !== false) {
    expect(passTow(w, tow).ok).toBe(true);
    w.tows![0]!.passing = w.t; // made fast at the next step
  }
  return { w, tow };
}

/** Step the world `seconds` holding the sea at `H` m; the events. */
function run(w: World, seconds: number, H?: number): GameEvent[] {
  const out: GameEvent[] = [];
  for (const end = w.t + seconds; w.t < end - 1e-9;) {
    if (H !== undefined) w.sea.waveHeight = H;
    out.push(...stepWorld(w));
  }
  return out;
}

/** Sail under `preset` for `minutes` in a sea of `H` m: the tow's peak tension (N), and when it parted (s) if it did. */
function towFor(w: World, preset: string, minutes: number, H: number): { peak: number; strength: number; parted: number | null } {
  issueOrder(w, { kind: "make-sail", preset });
  const tow: Tow = w.tows![0]!;
  const events = run(w, minutes * 60, H);
  const parted = events.find((e) => e.type === "TowParted");
  return { peak: tow.peak, strength: tow.strength, parted: parted ? parted.t : null };
}

describe("the hawser", () => {
  it("pulls nothing while slack, and drags the tow along within its length and stretch, slowing the ship towing", () => {
    const { w, tow } = towing({ windKn: 13, heading: 270, state: "steering" });
    run(w, 1);
    expect(w.tows![0]!.tension).toBe(0); // 230 m apart, bow to stern under 200 m: slack
    const free = frigateAtSea({ heading: 270, speedKn: 1, windKn: 13, windFrom: 0, preset: "bare poles" });
    issueOrder(free, { kind: "make-sail", preset: "topsails" });
    issueOrder(w, { kind: "make-sail", preset: "topsails" });
    run(free, 15 * 60, 1);
    run(w, 15 * 60, 1);
    const me = ours(w);
    expect(rangeTo(me.ship, tow.ship)).toBeLessThan(TOW_LENGTH + (me.cls.hull.lwl + tow.cls.hull.lwl) / 2 + 0.25 * TOW_LENGTH);
    expect(toKnots(tow.ship.u)).toBeGreaterThan(2);
    expect(toKnots(me.ship.u)).toBeLessThan(toKnots(ours(free).ship.u) - 0.5);
  });
});

describe("the master allows for the tow (towing.md Q4; the user, 2026-12-11)", () => {
  it("in a sea of 2 m or more he shortens sail one step down the ladder, once, and says so", () => {
    const { w } = towing({ windKn: 25, heading: 240, state: "steering" });
    issueOrder(w, { kind: "make-sail", preset: "reefed topsails" });
    run(w, 600, 1);
    expect(presetSet(ours(w).ship, ours(w).cls)).toBe("reefed topsails");
    const events = run(w, 60, 3);
    const short = events.filter((e) => e.type === "TowSailShortened");
    expect(short).toHaveLength(1);
    expect(describeEvent(short[0]!, w)).toBe("Master: I've shortened sail for the tow, sir: double-reefed topsails.");
    expect(ours(w).crew.sails.target).toBe("double-reefed topsails");
    expect(run(w, 120, 3).some((e) => e.type === "TowSailShortened")).toBe(false);
  });

  it("towing, the helm is held to half its travel, so she turns wider", () => {
    const { w } = towing({ windKn: 13, heading: 270, state: "steering" });
    run(w, 1);
    issueOrder(w, { kind: "steer", heading: 90 });
    let most = 0;
    for (let i = 0; i < 120; i++) { run(w, 0.5); most = Math.max(most, Math.abs(ours(w).ship.rudderCmd)); }
    expect(most).toBeLessThanOrEqual(ours(w).cls.rudder.maxAngle / 2 + 1e-9);
    expect(most).toBeGreaterThan(ours(w).cls.rudder.maxAngle / 2 - 1);
  });
});

describe("who is a hulk (the user, 2026-12-11)", () => {
  it("unmanned, a hulk; manned, a hulk only with neither sail nor rudder; a prize with a prize crew is manned", () => {
    const a = towing({ windKn: 13, heading: 270, state: "steering", fast: false });
    expect(towState(a.tow, a.w.t)).toBe("steering");
    rulingsOf(a.tow).wheel = { tackles: a.w.t + 600, repaired: a.w.t + 3600 };
    expect(towState(a.tow, a.w.t)).toBe("hulk");
    expect(towState(a.tow, a.w.t + 601)).toBe("steering");
    const b = towing({ windKn: 13, heading: 270, state: "sailing", fast: false });
    rulingsOf(b.tow).wheel = { tackles: b.w.t + 600, repaired: b.w.t + 3600 };
    expect(towState(b.tow, b.w.t)).toBe("sailing");
    b.tow.hulk = true;
    expect(towState(b.tow, b.w.t)).toBe("hulk");
    takePrize(b.w, b.tow);
    expect(towState(b.tow, b.w.t)).toBe("sailing");
  });
});

describe("what the tow does for herself", () => {
  it("a hulk's rudder wanders; a ship with people steers for the tower's stern; one with whole sails sets a small plan", () => {
    const a = towing({ windKn: 13, heading: 270, state: "hulk" });
    expect(towState(a.tow)).toBe("hulk");
    run(a.w, 1);
    const angles: number[] = [];
    for (let i = 0; i < 6; i++) { run(a.w, 15); steerTow(a.w, a.tow); angles.push((a.tow.crew.helm.order as { angle: number }).angle); }
    expect(a.tow.crew.helm.order.kind).toBe("rudder");
    expect(Math.max(...angles) - Math.min(...angles)).toBeGreaterThan(5);
    const b = towing({ windKn: 13, heading: 270, state: "steering" });
    run(b.w, 1);
    expect(towState(b.tow)).toBe("steering");
    expect(b.tow.crew.helm.order.kind).toBe("course");
    const c = towing({ windKn: 13, heading: 270, state: "sailing" });
    run(c.w, 16 * 60);
    expect(towState(c.tow)).toBe("sailing");
    expect(presetSet(c.tow.ship, c.tow.cls)).toBe("close-reefed topsails");
  });
});

describe("the tow line parting (the user, 2026-12-10)", () => {
  it("in a moderate wind and a slight sea a ship that steers and sets a little sail is towed for half an hour, the rope far within its strength", () => {
    const { w } = towing({ windKn: 13, heading: 270, state: "sailing" });
    const r = towFor(w, "topsails", 30, 1);
    expect(r.parted).toBeNull();
    expect(r.peak).toBeLessThan(0.3 * r.strength);
  });
  it("in a gale and a high sea a hulk's tow line parts, and the first lieutenant says so", () => {
    const { w } = towing({ windKn: 38, heading: 225, state: "hulk" });
    issueOrder(w, { kind: "make-sail", preset: "close-reefed topsails" });
    // The rope under the canvas as given: the master's allowance would take her down to storm staysails. His helm
    // held to half its travel (towing.md Q4) eases the jerks: in a 6 m sea the hulk's rope now holds (peak 279 kN of
    // 296); in 6.5 m it parts.
    w.tows![0]!.shortened = true;
    const events = run(w, 30 * 60, 6.5);
    const parted = events.find((e) => e.type === "TowParted");
    expect(parted).toBeDefined();
    expect(describeEvent(parted!, w)).toMatch(/First lieutenant: The tow has parted, sir!/);
    expect(w.tows ?? []).toHaveLength(0);
    expect(ours(w).ship.pulls ?? []).toHaveLength(0);
  });
  it("in the same strong wind and rough sea, a hulk jerks the rope hardest, a ship that steers less, one that steers and sets sail least", () => {
    const peak = (state: TowState) => towFor(towing({ windKn: 25, heading: 240, state }).w, "reefed topsails", 20, 3).peak;
    const hulk = peak("hulk"), steering = peak("steering"), sailing = peak("sailing");
    expect(hulk).toBeGreaterThan(steering);
    expect(steering).toBeGreaterThan(sailing);
  });
});

describe("passing the tow, and casting it off", () => {
  it("wants the two near and slow, takes its time, and is told when fast", () => {
    const { w, tow } = towing({ windKn: 13, heading: 270, state: "steering", fast: false });
    tow.ship.y += 2000;
    expect(passTow(w, tow)).toEqual({ ok: false, why: "too far" });
    tow.ship.y -= 2000;
    tow.ship.u = 4;
    expect(passTow(w, tow)).toEqual({ ok: false, why: "too much way" });
    tow.ship.u = ours(w).ship.u;
    expect(passTow(w, tow)).toEqual({ ok: true, seconds: PASS_S });
    expect(passTow(w, tow)).toEqual({ ok: false, why: "already" });
    const before = run(w, PASS_S - 5);
    expect(before.some((e) => e.type === "TowFast")).toBe(false);
    const fast = run(w, 10).find((e) => e.type === "TowFast");
    expect(describeEvent(fast!, w)).toMatch(/The tow is fast, sir: the Prize is in tow/);
  });
  it("cast off, the pull is gone at once", () => {
    const { w } = towing({ windKn: 13, heading: 270, state: "steering" });
    issueOrder(w, { kind: "make-sail", preset: "topsails" });
    run(w, 300, 1);
    expect(castOffTow(w)).not.toBeNull();
    run(w, 1);
    expect(ours(w).ship.pulls ?? []).toHaveLength(0);
    expect(castOffTow(w)).toBeNull();
  });
});

describe("the god view", () => {
  it("draws the tow line with its tension and strength", () => {
    const { w } = towing({ windKn: 13, heading: 270, state: "steering" });
    issueOrder(w, { kind: "make-sail", preset: "topsails" });
    run(w, 300, 1);
    const tows = snapshot(w).tows!;
    expect(tows).toHaveLength(1);
    expect(tows[0]).toMatchObject({ by: ours(w).id, towed: "prize" });
    expect(tows[0]!.strength).toBeGreaterThan(0);
    expect(tows[0]!.from).toBeDefined();
    expect(tows[0]!.to).toBeDefined();
  });
});

describe("the order on deck", () => {
  it("the first lieutenant passes the tow, refuses one too far off, and casts it off", () => {
    const { w, tow } = towing({ windKn: 13, heading: 270, state: "steering", fast: false });
    tow.ship.y += 2000;
    expect(carryOutDeck(w, { kind: "tow", what: "take", vessel: "prize" }).join(" ")).toMatch(/within a cable and a half of Prize/);
    tow.ship.y -= 2000;
    expect(carryOutDeck(w, { kind: "tow", what: "take", vessel: "prize" }).join(" ")).toMatch(/First lieutenant: Take Prize in tow, aye aye, sir/);
    expect(carryOutDeck(w, { kind: "tow", what: "cast-off" }).join(" ")).toMatch(/Cast off the tow, aye aye, sir/);
    expect(carryOutDeck(w, { kind: "tow", what: "cast-off" }).join(" ")).toMatch(/nothing in tow/);
  });
});
