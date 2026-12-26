/**
 * T206, 1 (the user, 2026-12-22: "he asks first, and it should be a game pausing event in autopause on (not just
 * aggressive as it's a critical decision)"): standing in for the land unsure of her place, and too fast for the lead, the
 * master says so and asks whether to shorten sail and sound his way in, before he does it.
 */
import { describe, expect, it } from "vitest";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { ours } from "../../src/orders/world.ts";
import { doubtOf, fixHer, reckonedOf, shiftReckoned, widenDoubt } from "../../src/orders/dead-reckoning.ts";
import { depthAt } from "../../src/coast/coast.ts";
import { FIXTURE_POINTS } from "../../src/coast/fixture-bay.ts";
import { FATHOM } from "../../src/orders/lead.ts";
import { CABLE, NAUTICAL_MILE, toKnots } from "../../src/core/units.ts";
import { keptGame } from "../support/kept.ts";

const say = (s: Session, line: string) => execute(s, line).join("\n");
const world = (s: Session) => s.clock.world;
const knots = (s: Session) => toKnots(Math.hypot(ours(world(s)).ship.u, ours(world(s)).ship.v));
const ASKS = /Master: I'm not sure of our place, sir: I'd not swear to her within [a-z ]+, and we're standing in at [a-z ]+ knots, too fast for the lead\. Shall I shorten sail and sound our way in\?/;

/** The 28th, a fresh breeze: "make for the cove", until he asks or she has stood in forty minutes. What was said. */
function standIn(autoPause: "normal" | "aggressive" = "normal", before?: (s: Session) => void): { s: Session; said: string } {
  const s = createSession(landingLevel(10, 28, "flood", { rough: true }), { scenario: "landing", seed: 10, autoPause });
  return { s, said: standInOn(s, before) };
}
function standInOn(s: Session, before?: (s: Session) => void): string {
  world(s).officers.silenced.push("surf-counsel", "cables-unbent");
  before?.(s);
  let said = say(s, "make for the cove");
  for (let i = 0; i < 40 && world(s).officers.inquiry?.kind !== "sound-in" && world(s).t < 9 * 3600; i++) said += `\n${say(s, "wait 1")}`;
  return said;
}

/** The same by the normal auto-pause, his question asked: played once, and each test that goes on from there given its own copy. */
const asked = keptGame(() => createSession(landingLevel(10, 28, "flood", { rough: true }), { scenario: "landing", seed: 10, autoPause: "normal" }), (s) => standInOn(s));
const stoodIn = (): { s: Session; said: string } => { const { s, played } = asked(); return { s, said: played }; };

/**
 * His reckoning puts her farther off than she is, so that the lead finds the ground before he would heave her to short of the
 * cove (T218: with room wanted under her lee, looked for to four miles, he otherwise stops her in deep water on this night).
 */
const nearerThanHeThinks = (s: Session) => {
  shiftReckoned(world(s), 0, 2000);
  // And the points of the cove not to be made out: by daylight, within two miles, he would have her place by them (T220), and nothing to ask.
  const o = world(s).levelOrders!; o.places = o.places!.filter((p) => !p.id.endsWith("-point"));
};

/**
 * And surer of it than he should be: he looks for a cast only as far off as he doubts her place (lead-reckoning.ts), so at this doubt
 * the soundings do not tell him where she is, as they would at the level's own, and it is the lead that stops her.
 */
const surerThanHeShouldBe = (s: Session) => { world(s).reckoned!.doubt!.base += 1.2 * NAUTICAL_MILE - doubtOf(world(s)); };

describe("the master unsure of her place, standing in", () => {
  it("he asks before he does anything, with deep water under her yet, and the clock stops for it, normal and aggressive", () => {
    for (const mode of ["normal", "aggressive"] as const) {
      const { s, said } = mode === "normal" ? stoodIn() : standIn(mode);
      expect(said, mode).toMatch(ASKS);
      expect(s.clock.paused, mode).toBe(true);
      expect(depthAt(world(s), ours(world(s)).ship) / FATHOM).toBeGreaterThan(20);
      expect(ours(world(s)).sailOrder?.spec.kind).not.toBe("keep-speed");
    }
  });

  it("yes: he brings her under six knots with a man in each chains, holds the course, and the depths are told", () => {
    const { s } = standIn("normal", nearerThanHeThinks);
    expect(say(s, "yes")).toMatch(/Master: Aye aye, sir\. I'll bring her down to five knots, with a man in each chains\./);
    expect(ours(world(s)).sailOrder?.spec).toEqual({ kind: "keep-speed", kn: 5 });
    expect(ours(world(s)).order?.spec).toMatchObject({ kind: "make-for", target: "cove" });
    expect(ours(world(s)).lead).toMatchObject({ on: true, chains: 2 });
    for (let i = 0; i < 4; i++) say(s, "wait 1");
    expect(knots(s)).toBeLessThan(6);
    let said = "";
    for (let i = 0; i < 25; i++) said += say(s, "wait 1");
    expect(said).toMatch(/Leadsman: (?!No bottom|Can't)[A-Z]/);
  });

  it("with the cove's two points in plain sight by day he has her place by them, and has nothing to ask (T220)", () => {
    const { s, said } = standIn("normal", (s) => shiftReckoned(world(s), 0, 2000));
    expect(said).toMatch(/Master: I've the west point and the east point in plain sight, sir/);
    expect(said).not.toMatch(ASKS); expect(doubtOf(world(s))).toBeLessThan(5 * CABLE);
  });

  it("no: she stands on as she goes, at the captain's risk, and he does not ask again as she runs in", () => {
    const { s } = stoodIn();
    expect(say(s, "no")).toMatch(/Master: Aye aye, sir\. She stands on as she goes\./);
    let said = "";
    for (let i = 0; i < 12; i++) said += say(s, "wait 1");
    expect(said).not.toMatch(ASKS);
    expect(ours(world(s)).sailOrder?.spec.kind).not.toBe("keep-speed");
  });

  it("told no, he asks again only when he is less sure still", () => {
    const { s } = stoodIn();
    const was = doubtOf(world(s));
    say(s, "no");
    widenDoubt(world(s), was * 1.3);
    expect(say(s, "wait 2")).not.toMatch(ASKS);
    widenDoubt(world(s), was * 1.7);
    expect(say(s, "wait 2")).toMatch(ASKS);
  });

  it("sure of her place, or slow enough for the lead, he does not ask", () => {
    // A fix, and not only his word for one: told he is sure while his reckoning is a mile out, one bearing of the point shows him wrong, and he is right to ask (T226).
    const sure = standIn("normal", (s) => fixHer(world(s), { t: world(s).t, x: ours(world(s)).ship.x, y: ours(world(s)).ship.y, marks: ["a", "b"], doubt: CABLE }));
    expect(sure.said).not.toMatch(ASKS);
    const slow = createSession(landingLevel(10, 28, "flood", { rough: true }), { scenario: "landing", seed: 10, autoPause: "normal" });
    say(slow, "make for the cove");
    say(slow, "keep four knots");
    let said = "";
    for (let i = 0; i < 25; i++) said += say(slow, "wait 1");
    expect(said).not.toMatch(ASKS);
  });

  it("the clock running on, a lull that brings her under six knots does not take the question back", () => {
    const s = createSession(landingLevel(2, 28, "flood", { rough: true }), { scenario: "landing", seed: 2, autoPause: "off" });
    world(s).officers.silenced.push("surf-counsel", "cables-unbent", "could-carry-more");
    let said = say(s, "make for the cove");
    for (let i = 0; i < 20 && !ASKS.test(said); i++) said += `\n${say(s, "wait 1")}`;
    expect(said).toMatch(ASKS);
    say(s, "wait 4");
    expect(world(s).officers.inquiry?.kind).toBe("sound-in");
  });

  it("left unanswered with the clock running, it gives way to a nearer danger: she is setting down on the shoal", () => {
    const s = createSession(landingLevel(2, 28, "flood", { rough: true }), { scenario: "landing", seed: 2, autoPause: "off" }), w = world(s);
    w.officers.silenced.push("surf-counsel", "cables-unbent", "could-carry-more", "anchor-to-wait");
    nearerThanHeThinks(s);
    // Which question gives way is the matter here, and she must be brought to where the nearer danger is: in still water, as
    // it was made. With the stream along the shore (T224) she is carried to the east point, and strikes with his first
    // question unanswered seven minutes, two miles and a half nearer than he thinks.
    delete w.coast!.streams; delete w.coast!.streamsUncharted;
    say(s, "make for the cove");
    let said = "";
    for (let i = 0; i < 40 && !/setting down/.test(said) && !ours(w).ship.aground; i++) said += `\n${say(s, "wait 1")}`;
    expect(said).toMatch(ASKS);
    expect(said).toMatch(/Master: She's setting down on shoal water, sir/);
    expect(w.officers.inquiry?.kind).toBe("setting-down");
    expect(ours(w).ship.aground).toBeFalsy();
  });

  it("left unanswered as she runs in, it gives way to shoal water ahead", () => {
    // Conned by the captain: making for a place by order, the master lays his own way clear of the shoals.
    const s = createSession(landingLevel(10, 28, "flood", { rough: true }), { scenario: "landing", seed: 10, autoPause: "off" }), w = world(s);
    w.officers.silenced.push("surf-counsel", "cables-unbent", "could-carry-more");
    say(s, "steer south");
    for (let i = 0; i < 20 && w.officers.inquiry?.kind !== "sound-in"; i++) say(s, "wait 1");
    expect(w.officers.inquiry?.kind).toBe("sound-in");
    // By his reckoning now the west point is right ahead, two cables off, and she still standing in.
    shiftReckoned(w, FIXTURE_POINTS.west.x - reckonedOf(w).x, FIXTURE_POINTS.west.to + 2 * CABLE - reckonedOf(w).y);
    expect(say(s, "wait 1")).toMatch(/Master: Shoal water ahead, sir/);
    expect(w.officers.inquiry?.kind).toBe("shoal-water");
  });

  it("the lead having stopped her, the five knots are over with the way in: she stands back under what she carries, and he may ask again", () => {
    const s = createSession(landingLevel(2, 28, "flood", { rough: true }), { scenario: "landing", seed: 2, autoPause: "off" }), w = world(s);
    w.officers.silenced.push("surf-counsel", "cables-unbent", "could-carry-more");
    nearerThanHeThinks(s); surerThanHeShouldBe(s);
    say(s, "make for the cove");
    let said = "";
    for (let i = 0; i < 150 && !/I'm putting her about/.test(said); i++) said = say(s, w.officers.inquiry?.kind === "sound-in" ? "yes" : "wait 1");
    expect(said).toMatch(/I'm putting her about/);
    expect(ours(w).sailOrder).toBeNull();
    expect(ours(w).crew.speed).toBeNull();
    expect(Object.keys(w.officers.memory).filter((k) => k.startsWith("sound-in"))).toEqual([]);
  });

  it("he does not ask while he is putting her about to stand off again", () => {
    const s = createSession(landingLevel(2, 28, "flood", { rough: true }), { scenario: "landing", seed: 2, autoPause: "off" }), w = world(s);
    w.officers.silenced.push("surf-counsel", "cables-unbent", "could-carry-more");
    nearerThanHeThinks(s); surerThanHeShouldBe(s); w.lanterns = []; // their light's bearing would tell him where she is (T226)
    say(s, "make for the cove");
    let said = "";
    for (let i = 0; i < 150 && !/I'm putting her about/.test(said); i++) said = say(s, w.officers.inquiry?.kind === "sound-in" ? "yes" : "wait 1");
    expect(said).toMatch(/I'm putting her about/);
    let after = "";
    for (let i = 0; i < 20; i++) after += say(s, "wait 1");
    expect(after).not.toMatch(ASKS);
  });

  it("unsure and standing in, he does not press for more sail", () => {
    const { s, said } = stoodIn();
    say(s, "no");
    let after = "";
    for (let i = 0; i < 6; i++) after += say(s, "wait 1");
    expect(said + after).not.toMatch(/She'll bear more sail/);
  });
});
