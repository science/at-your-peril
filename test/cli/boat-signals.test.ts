/**
 * Ticket T38: signals and hails to our own boats. A boat of ours away reads heave to (lie to), a course, close
 * (the recall), keep distance and the annul, as a prize master does, seen and read as she reads the recall.
 * Within a cable the officer of the watch hails her, and she obeys at once.
 */
import { describe, expect, it } from "vitest";
import { norm180 } from "../../src/core/angles.ts";
import { CABLE, NAUTICAL_MILE, toKnots } from "../../src/core/units.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { officerOf, possess } from "../../src/orders/boat-officer.ts";
import { boatVessel, hoistOut } from "../../src/orders/boats.ts";
import { showColours } from "../../src/orders/colours.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { cutterLyingBy } from "../orders/support.ts";

const say = (s: Session, line: string) => execute(s, line).join("\n");
/** Run on a minute at a time, up to `minutes`, until a line matches or `done` says so; all that was said. */
const until = (s: Session, re: RegExp | null, minutes: number, done: () => boolean = () => false): string => {
  let all = "";
  for (let i = 0; i < minutes && !(re && re.test(all)) && !done(); i++) all += `${say(s, "wait 1")}\n`;
  return all;
};

/** The sloop lying to under our colours, the cutter on her boat rope, the Marie-Jeanne struck a mile on her beam; the rest of the convoy far off. */
function scene(): World {
  const w = createFirstCommand(1);
  showColours(ours(w), "own");
  for (const v of w.ships.slice(1)) v.ship.x += 60 * NAUTICAL_MILE;
  issueOrder(w, { kind: "make-sail", preset: "bare poles" });
  ours(w).ship.u = 0;
  w.officers.enabled = false;
  if (!hoistOut(w).ok) throw new Error("the cutter would not hoist out");
  for (let i = 0; i < 2400 && !stepWorld(w).some((e) => e.type === "BoatHoistedOut"); i++);
  const mj = w.ships.find((x) => x.id === "marie-jeanne")!, at = bodyToWorld(ours(w).ship, 0, NAUTICAL_MILE);
  mj.ship.x = at.x;
  mj.ship.y = at.y;
  mj.ship.u = 0;
  const cv = w.convoy!.vessels.find((x) => x.id === "marie-jeanne")!;
  cv.state = "struck";
  cv.believes = "enemy";
  // Her master does not run while the cutter is held off by our signals (T151): this is about the signals.
  cv.weighAt = Infinity;
  showColours(mj, "none");
  issueOrder(w, { kind: "make-sail", preset: "bare poles" }, mj);
  for (let i = 0; i < 600; i++) stepWorld(w); // sighted and made out
  return w;
}

const cutter = (s: Session) => boatVessel(s.clock.world)!;
const fromShip = (s: Session) => { const b = cutter(s).ship, me = ours(s.clock.world).ship; return Math.hypot(b.x - me.x, b.y - me.y); };

describe("signals to the cutter away (T38)", () => {
  it("sent to a prize, she is signalled to heave to, to steer north, and the annul, and obeys each", () => {
    const s = createSession(scene()), w = s.clock.world;
    expect(possess(w, "marie-jeanne")).toMatchObject({ ok: true });
    until(s, null, 20, () => fromShip(s) > 2 * CABLE);
    expect(fromShip(s)).toBeGreaterThan(2 * CABLE);

    expect(say(s, "signal the cutter to heave to")).toMatch(/Aye aye, sir: the cutter's pendant, and ninety-two, heave to\./);
    expect(until(s, /The cutter answers our signal, sir\./, 6)).toMatch(/The cutter answers our signal, sir\./);
    say(s, "wait 1");
    expect(toKnots(Math.abs(cutter(s).ship.u))).toBeLessThan(0.8);
    expect(officerOf(w)?.duty).toBe("possessing");
    expect(say(s, "status")).toMatch(/The cutter is lying to by our signal/);

    expect(say(s, "signal the cutter to steer north")).toMatch(/the cutter's pendant, and eighty-seven/);
    until(s, /The cutter answers our signal, sir\./, 6);
    say(s, "wait 3");
    expect(Math.abs(norm180(cutter(s).ship.heading))).toBeLessThan(20);
    expect(say(s, "status")).toMatch(/The cutter is steering north by our signal/);

    expect(say(s, "signal the cutter to annul")).toMatch(/the cutter's pendant, and the annul/);
    expect(until(s, /is ours, sir: her papers name her the Marie-Jeanne/, 40)).toMatch(/is ours, sir: her papers name her the Marie-Jeanne/);
    expect(officerOf(w)).toMatchObject({ duty: "lying-by", prize: "marie-jeanne" });
  });

  it("within a cable the officer of the watch hails her, and she obeys at once", () => {
    const s = createSession(scene()), w = s.clock.world;
    expect(possess(w, "marie-jeanne")).toMatchObject({ ok: true });
    for (let i = 0; i < 1200 && !(officerOf(w)?.clear); i++) stepWorld(w);
    expect(fromShip(s)).toBeLessThan(CABLE);
    expect(say(s, "hail the cutter and tell them to heave to")).toMatch(/“Cutter ahoy! Heave to!” She answers the hail, sir\./);
    expect(officerOf(w)?.signalled).toEqual({ kind: "heave-to" });
  });
});

describe("a boat on her way back obeys our signals (T45)", () => {
  it("the cutter recalled is hove to by signal, so the ship may pass ahead of her; the annul, and she comes alongside", () => {
    const s = createSession(cutterLyingBy(400, 0)), w = s.clock.world;
    w.officers.enabled = false;
    expect(say(s, "recall the cutter")).toMatch(/Recall the cutter, aye aye, sir\. Her pendant over the weft/);
    until(s, null, 10, () => officerOf(w)?.duty === "returning");
    expect(officerOf(w)?.duty).toBe("returning");
    expect(say(s, "signal the cutter to heave to")).toMatch(/Aye aye, sir: the cutter's pendant, and ninety-two, heave to\./);
    expect(until(s, /The cutter answers our signal, sir\./, 6)).toMatch(/The cutter answers our signal, sir\./);
    say(s, "wait 1");
    expect(toKnots(Math.abs(cutter(s).ship.u))).toBeLessThan(0.8);
    expect(say(s, "status")).toMatch(/The cutter is returning, and lying to by our signal/);
    expect(say(s, "signal the cutter to annul")).toMatch(/the cutter's pendant, and the annul/);
    expect(until(s, /The cutter's alongside, sir, on her boat rope\./, 30)).toMatch(/on her boat rope/);
  });
});
