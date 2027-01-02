/** The fleet that the corvette was the lookout of (T324; docs/design/level-3-the-fight.md, "The fleet, and running down to it"): a place, a course and a speed, and what is seen of it from where the ship is. */
import { describe, expect, it } from "vitest";
import { picketLevel } from "../../src/cli/picket-level.ts";
import { norm180 } from "../../src/core/angles.ts";
import { bearingTo, rangeTo } from "../../src/core/relative.ts";
import { KNOT, NAUTICAL_MILE } from "../../src/core/units.ts";
import { fleetKnown, fleetShips, makesOut } from "../../src/orders/picket-fleet.ts";
import { ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { snapshot } from "../../src/inspect/frame.ts";
import { captainFrame } from "../../src/present/captain-frame.ts";
import { picketReport, picketWords } from "../../src/present/picket-words.ts";

const NORTH = { from: 0, kn: 14 };
/** An hour and a half after sunrise, with the corvette and the frigate taken far away to windward, and us so many miles from the nearest of the fleet, on a bearing from it. */
function level(nm: number, bearing = 0, wind = NORTH): World {
  const w = picketLevel(1, { wind, soldiers: 0 }), me = ours(w).ship, a = (bearing * Math.PI) / 180; w.officers.enabled = false; w.t = 86_400 + 5400;
  w.picket!.next = w.picket!.friend.next = Infinity;
  for (const v of w.ships.slice(1)) Object.assign(v.ship, { x: me.x, y: me.y + 60 * NAUTICAL_MILE, u: 0 });
  const line = fleetShips(w).filter((s) => s.line), mid = line[3]!;
  Object.assign(me, { x: mid.x + nm * NAUTICAL_MILE * Math.sin(a), y: mid.y + nm * NAUTICAL_MILE * Math.cos(a), u: 0 });
  return w;
}
const run = (w: World, secs: number): GameEvent[] => { const out: GameEvent[] = [], end = w.t + secs; while (w.t < end) out.push(...stepWorld(w)); return out; };
const told = (es: GameEvent[]) => es.filter((e) => e.type === "Picket" && ["fleet", "fleet-ships", "line"].includes(String(e.data!.what)));

describe("where it is", () => {
  it("seven of the line and two frigates, fourteen miles off to the southward as the morning begins, standing west at four knots", () => {
    const w = picketLevel(1, { wind: NORTH }), ships = fleetShips(w), line = ships.filter((s) => s.line);
    expect(line).toHaveLength(7); expect(ships).toHaveLength(9);
    expect(Math.abs(norm180(bearingTo(ours(w).ship, line[0]!) - 174))).toBeLessThan(6); expect(rangeTo(ours(w).ship, line[0]!) / NAUTICAL_MILE).toBeCloseTo(14, 0);
    w.t += 3600; const later = fleetShips(w);
    expect(line[0]!.x - later[0]!.x).toBeCloseTo(4 * KNOT * 3600, -1); expect(later[0]!.y).toBeCloseTo(line[0]!.y, 3); expect(later[0]!.heading).toBe(270);
  });
  it("with the wind so far to the westward that they cannot lie west, as near to it as they can", () => {
    const h = fleetShips(picketLevel(1, { wind: { from: 315, kn: 15 } }))[0]!.heading; expect(Math.abs(norm180(h - 315))).toBeGreaterThan(65); expect(h).toBeGreaterThan(240);
  });
});

describe("what is seen of it", () => {
  it("nothing at twelve miles; sails at nine; three masts at five; two rows of ports under four, and not from ahead", () => {
    const at = (nm: number, bearing = 0) => makesOut(level(nm, bearing));
    expect(at(12).sails).toBe(0);
    expect(at(9).sails).toBeGreaterThan(1); expect(at(9).ships).toBe(0);
    expect(at(5).ships).toBeGreaterThan(6); expect(at(5).line).toBe(0);
    expect(at(3.6).line).toBe(7); expect(at(3.6, 270).line).toBe(0);
  });
  it("is hailed from the masthead stage by stage as we come down, each once, and nobody says more than can be seen", () => {
    const w = level(12); expect(told(run(w, 300))).toHaveLength(0); expect(fleetKnown(w)).toBeNull();
    const near = (nm: number) => { const mid = fleetShips(w)[3]!; Object.assign(ours(w).ship, { x: mid.x, y: mid.y + nm * NAUTICAL_MILE, u: 0 }); return told(run(w, 400)); };
    const a = near(9); expect(a.map((e) => e.data!.what)).toEqual(["fleet"]); expect(fleetKnown(w)).toBe("sails"); expect(picketWords(a[0]!.data!, w)).not.toMatch(/mast|big|large|line|seven/);
    const b = near(5); expect(b.map((e) => e.data!.what)).toEqual(["fleet-ships"]); expect(fleetKnown(w)).toBe("ships"); expect(picketWords(b[0]!.data!, w)).toMatch(/three masts/i); expect(picketWords(b[0]!.data!, w)).not.toMatch(/of the line|seven/);
    const c = near(3.6); expect(c.map((e) => e.data!.what)).toEqual(["line"]); expect(fleetKnown(w)).toBe("line"); expect(picketWords(c[0]!.data!, w)).toMatch(/ships of the line.*seven.*westward/);
    expect(near(3.6)).toHaveLength(0);
  });
  it("the frigate is told of before it, while she is in sight and nobody has spoken of her", () => {
    const w = level(9), f = w.ships[2]!, me = ours(w).ship; Object.assign(f.ship, { x: me.x - 7 * NAUTICAL_MILE, y: me.y - NAUTICAL_MILE });
    const es = run(w, 900).filter((e) => e.type === "Picket").map((e) => e.data!.what); expect(es.indexOf("friend")).toBeGreaterThanOrEqual(0); expect(es.indexOf("fleet")).toBeGreaterThan(es.indexOf("friend"));
  });
  it("draws on nobody's dice", () => { const w = level(5), was = JSON.stringify(w.rng); run(w, 20); const v = level(30); run(v, 20); expect(JSON.stringify(w.rng)).toBe(JSON.stringify(v.rng)); expect(was).toBeTruthy(); });
});

describe("the page", () => {
  it("draws what the words say: nothing at twelve miles, far sails at nine, two-deckers once they are made out, each where it is, with one name over them all", () => {
    const fleet = (w: World) => captainFrame(w).things.filter((t) => t.id.startsWith("fleet"));
    expect(fleet(level(12))).toHaveLength(0);
    const far = level(9); run(far, 200); const a = fleet(far); expect(a.length).toBeGreaterThan(6); expect(new Set(a.map((t) => t.shape))).toEqual(new Set(["sail"])); expect(a.filter((t) => !t.mute)).toHaveLength(1);
    const near = level(5); run(near, 400); const b = fleet(near), me = ours(near).ship; expect(b.filter((t) => t.shape === "two-decker")).toHaveLength(7); expect(b.filter((t) => t.shape === "thames")).toHaveLength(2);
    for (const s of fleetShips(near)) { const t = b.find((x) => x.id === s.id)!; expect(t.dx).toBeCloseTo(s.x - me.x, 3); expect(t.dy).toBeCloseTo(s.y - me.y, 3); }
    expect(b.find((t) => !t.mute)!.name).toBe("large ships");
  });
});

describe("too near it", () => {
  const at = (w: World, nm: number) => { const mid = fleetShips(w)[3]!; Object.assign(ours(w).ship, { x: mid.x, y: mid.y + nm * NAUTICAL_MILE, u: 0 }); return run(w, 60).filter((e) => e.type === "Picket"); };
  it("the master says so once inside three miles; and within long gunshot of the line he is taken", () => {
    const w = level(3.6); run(w, 300); const near = at(w, 2.8); expect(near.filter((e) => e.data!.what === "fleet-near")).toHaveLength(1); expect(picketWords(near.find((e) => e.data!.what === "fleet-near")!.data!, w)).toMatch(/three miles/); expect(w.picket!.watch!.over).toBeUndefined();
    expect(at(w, 2.5).filter((e) => e.data!.what === "fleet-near")).toHaveLength(0);
    at(w, 1); expect(w.picket!.watch!.over).toMatchObject({ how: "taken", fleet: true }); expect(picketReport(w)[0]).toMatch(/seventy-four/);
  });
});

describe("the god view", () => {
  it("has every ship of it where it is, and what the captain has been told", () => {
    const w = level(12), f = snapshot(w).fleet!; expect(f.ships.map((s) => s.id)).toEqual(fleetShips(w).map((s) => s.id)); expect(f.known).toBeNull(); expect(snapshot(level(12, 0)).ships).toHaveLength(3);
    w.picket!.fleet!.told.ships = 1; expect(snapshot(w).fleet!.known).toBe("ships");
  });
});
