/**
 * Playtest (2026-12-11, game 1): the cutter four miles off could not read the recall, yet the first lieutenant
 * asked six times whether to heave to "for the cutter coming back"; and a signal sending her to a second prize
 * that she could not read brought no word for two hours. He asks only once she is coming back; the signal
 * midshipman says when she has not answered a possession signal, and why, as he does for the recall.
 */
import { knowTheFrenchIn } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { CABLE, NAUTICAL_MILE } from "../../src/core/units.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";
import { officerOf, possess, recallBoat } from "../../src/orders/boat-officer.ts";
import { aimAbout } from "../../src/orders/kept.ts";
import { boatVessel, hoistOut } from "../../src/orders/boats.ts";
import { showColours } from "../../src/orders/colours.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { flagAngle, GLASS, legible } from "../../src/orders/signals.ts";
import { answerQuestion } from "../../src/orders/officers.ts";

const ship = (w: World, id: string) => w.ships.find((x) => x.id === id)!;
function run(w: World, s: number, done: (es: GameEvent[]) => boolean = () => false): GameEvent[] {
  const all: GameEvent[] = [];
  for (let i = 0; i < s * 2; i++) { all.push(...stepWorld(w)); if (done(all)) break; }
  return all;
}
const has = (type: string, id?: string) => (es: GameEvent[]) => es.some((e) => e.type === type && (!id || e.data?.vessel === id));
function struckAt(w: World, id: string, along: number, out: number): void {
  const v = ship(w, id), at = bodyToWorld(ours(w).ship, along, out);
  v.ship.x = at.x; v.ship.y = at.y; v.ship.u = 0;
  const cv = w.convoy!.vessels.find((x) => x.id === id)!;
  cv.state = "struck"; cv.believes = "enemy";
  showColours(v, "none");
  issueOrder(w, { kind: "make-sail", preset: "bare poles" }, v);
}
/** The first prize taken by the cutter, then the cutter and that prize carried four miles off. */
function cutterFarOff(): World {
  const w = knowTheFrenchIn(createFirstCommand(1));
  showColours(ours(w), "own");
  for (const v of w.ships.slice(1)) v.ship.x += 60 * NAUTICAL_MILE;
  issueOrder(w, { kind: "make-sail", preset: "bare poles" });
  ours(w).ship.u = 0;
  w.officers.enabled = false;
  if (!hoistOut(w).ok) throw new Error("no cutter");
  run(w, 1200, has("BoatHoistedOut"));
  struckAt(w, "marie-jeanne", 0, 3 * CABLE);
  possess(w, "marie-jeanne");
  run(w, 1800, has("PrizeTaken", "marie-jeanne"));
  for (const v of [boatVessel(w)!, ship(w, "marie-jeanne")]) v.ship.x += 4 * NAUTICAL_MILE;
  w.officers.enabled = true;
  w.officers.captainSailAt = 1e9;
  return w;
}
const remarks = (es: GameEvent[], kind: string) => es.filter((e) => (e.type === "Remark" || e.type === "Inquiry") && e.data?.kind === kind);

describe("the cutter out of reach of our signals", () => {
  it("the recall unread: no question of heaving to for her until she is coming back", () => {
    const w = cutterFarOff();
    recallBoat(w);
    const said = run(w, 900);
    expect(officerOf(w)!.duty).not.toBe("returning");
    expect(remarks(said, "boat-coming-back")).toEqual([]);
    expect(remarks(said, "recall-unanswered")).toHaveLength(1);
  });

  it("a possession signal unread: the signal midshipman says she has not answered it, and why", () => {
    const w = cutterFarOff();
    struckAt(w, "deux-freres", 3 * CABLE, -3 * CABLE);
    expect(possess(w, "deux-freres")).toMatchObject({ ok: true, how: "signal" });
    const said = run(w, 300);
    const r = remarks(said, "recall-unanswered");
    expect(r).toHaveLength(1);
    expect(describeEvent(r[0]!, w)).toBe("Signal midshipman: The cutter has not answered our signal to take possession of the Deux Frères, sir: she is too far off to read it. Shall we close her, sir?");
  });
});

/**
 * T147, 6 (the agent's UAT of 2026-12-20, seed 1): "The cutter has not answered our signal to take possession of the
 * Vigilante, sir: our flags blow straight away from her." at 10:19, then nothing for 86 minutes. He proposes now where
 * the ship might lie for her to read it, and asks again if the captain says no and she still has not answered.
 */
describe("the cutter not answering: what he would do (T147, 6)", () => {
  const inquiries = (es: GameEvent[]) => es.filter((e) => e.type === "Inquiry" && e.data?.kind === "recall-unanswered");
  /** The cutter put `cables` off on the line our flags stream along, as the ship lies now: they are edge-on to her. */
  function edgeOn(w: World, cables: number): void {
    const me = ours(w), b = boatVessel(w)!, was = { x: b.ship.x, y: b.ship.y };
    let best = { angle: 90, x: 0, y: 0 };
    for (let deg = 0; deg < 360; deg++) {
      const a = (deg * Math.PI) / 180;
      b.ship.x = me.ship.x + cables * CABLE * Math.sin(a);
      b.ship.y = me.ship.y + cables * CABLE * Math.cos(a);
      const angle = flagAngle(w, me, b);
      if (angle < best.angle) best = { angle, x: b.ship.x, y: b.ship.y };
    }
    // She lies by her prize, and is kept beside her: the Marie-Jeanne goes with her.
    const prize = ship(w, "marie-jeanne"), dx = best.x - was.x, dy = best.y - was.y;
    b.ship.x = best.x; b.ship.y = best.y;
    prize.ship.x += dx; prize.ship.y += dy;
  }

  it("too far off: he asks to close her", () => {
    const w = cutterFarOff();
    struckAt(w, "deux-freres", 3 * CABLE, -3 * CABLE);
    possess(w, "deux-freres");
    const q = inquiries(run(w, 300));
    expect(q).toHaveLength(1);
    expect(q[0]!.data!.proposal).toMatchObject({ kind: "keep-station", target: boatVessel(w)!.id });
    expect(describeEvent(q[0]!, w)).toMatch(/she is too far off to read it\. Shall we close her, sir\?$/);
  });

  it("our flags edge-on to her: a gun is fired with it of himself, she stands toward us, reads it, and takes the prize (T247)", () => {
    const w = cutterFarOff();
    struckAt(w, "deux-freres", 3 * CABLE, -3 * CABLE);
    possess(w, "deux-freres");
    edgeOn(w, 3);
    const said = run(w, 3600, has("PrizeTaken", "deux-freres"));
    expect(said.some((e) => e.type === "NextMeans" && e.data?.means === "gun")).toBe(true);
    expect(inquiries(said)).toEqual([]);
    expect(said.some((e) => e.type === "PrizeTaken" && e.data?.vessel === "deux-freres")).toBe(true);
  });

  it("the same under a quiet order: he asks for the gun, and told no proposes a station she can read our flags from", () => {
    const w = cutterFarOff();
    struckAt(w, "deux-freres", 3 * CABLE, -3 * CABLE);
    possess(w, "deux-freres");
    aimAbout(w, boatVessel(w)!.id)!.quiet = true;
    edgeOn(w, 3);
    expect(legible(w, ours(w), boatVessel(w)!, GLASS)).toMatchObject({ ok: false, why: "edge-on" });
    expect(inquiries(run(w, 300, (es) => inquiries(es).length > 0))[0]!.data!.proposal).toEqual({ kind: "signal-gun", to: "windward" });
    answerQuestion(w, false);
    const q = inquiries(run(w, 300, (es) => inquiries(es).length > 0));
    expect(q).toHaveLength(1);
    expect(q[0]!.data!.facts).toMatchObject({ why: "edge-on" });
    expect(q[0]!.data!.proposal).toMatchObject({ kind: "keep-station", target: boatVessel(w)!.id, mode: "station" });
    expect(describeEvent(q[0]!, w)).toMatch(/our flags blow straight (?:away from|toward) her\. Shall we take station on her (?:beam|quarter), sir, where she can read our flags\?$/);
  });

  it("told no, he asks again while she has not answered", () => {
    const w = cutterFarOff();
    struckAt(w, "deux-freres", 3 * CABLE, -3 * CABLE);
    possess(w, "deux-freres");
    expect(inquiries(run(w, 300, (es) => inquiries(es).length > 0))).toHaveLength(1);
    answerQuestion(w, false);
    expect(inquiries(run(w, 3600, (es) => inquiries(es).length > 0))).toHaveLength(1);
  });
});
