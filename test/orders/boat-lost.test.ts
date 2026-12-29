/**
 * A boat lost on her way back is reported (night-and-boats.md, NB15; T89 item 6, from T90's UAT: the raid's cutter
 * bilged on the Cap d'Erquy and nothing was said; the status read "returning" for five hours).
 */
import { describe, expect, it } from "vitest";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { createWorld, ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { awayBoat, obeyRecall, officerOf } from "../../src/orders/boat-officer.ts";
import { boatsReport, boatVessel, FIRST_CUTTER, hoistOut } from "../../src/orders/boats.ts";
import { boatLost } from "../../src/orders/boat-lost.ts";
import { BOTTOMS, type Coast } from "../../src/coast/coast.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { describeEvent } from "../../src/present/text.ts";
import { eventSpeaker } from "../../src/present/speaker.ts";
import { dueBack, missedAt, PER_HEAD } from "../../src/orders/landing.ts";
import { F5_WEATHERLINESS, sail } from "./support.ts";
import { TEST_ORIGIN, testCoast } from "../coast/support.ts";

/** The test bay with a cape of rock standing two metres above the water, 200 m wide, running north from the shore to y = 600. */
function capeBay(): Coast {
  const c = testCoast();
  for (let j = 0; j < c.rows; j++) for (let i = 0; i < c.cols; i++) {
    const x = c.x0 + (i + 0.5) * c.cell, y = c.y0 + (j + 0.5) * c.cell;
    if (Math.abs(x) < 100 && y < 600) { c.depth[j * c.cols + i] = -20; c.bottom[j * c.cols + i] = BOTTOMS.indexOf("rock"); }
  }
  return c;
}

/** The frigate `off` metres north of the rock, her cutter away and returning, put on the rock. */
function cutterOnTheRock(off: number): World {
  const w = createWorld({
    cls: APOLLO, name: "Apollo", preset: "bare poles", heading: 90, speedKn: 0, wind: { from: 180, kn: 8.5 }, seed: 1,
    weatherliness: F5_WEATHERLINESS, origin: TEST_ORIGIN, coast: capeBay(),
  });
  Object.assign(ours(w).ship, { x: 450, y: 250 });
  if (!hoistOut(w).ok) throw new Error("the cutter would not hoist out");
  sail(w, 2400, (types) => types.includes("BoatHoistedOut"));
  if (!awayBoat(w).ok) throw new Error("the cutter would not go away");
  ours(w).boatRope = null; // cast off, and away on the rock (recalled at the side, she would be hauled in)
  Object.assign(ours(w).ship, { x: 0, y: 300 + off, u: 0, v: 0, r: 0 });
  Object.assign(boatVessel(w)!.ship, { x: 0, y: 300, heading: 90, u: 1, v: 0, r: 0 });
  obeyRecall(w, boatVessel(w)!, officerOf(w)!, null);
  return w;
}

function run(w: World, seconds: number): GameEvent[] {
  const out: GameEvent[] = [];
  for (let i = 0; i < seconds * 2; i++) out.push(...stepWorld(w));
  return out;
}

describe("a boat lost on her way back (NB15)", () => {
  it("bilged on the rock in sight of the ship, she is reported lost at once, and her officer commands no more", () => {
    const w = cutterOnTheRock(500);
    const ev = run(w, 30);
    const lost = ev.filter((e) => e.type === "BoatWrecked");
    expect(lost).toHaveLength(1);
    expect(lost[0]!.data).toMatchObject({ boat: FIRST_CUTTER, seen: true });
    expect(describeEvent(lost[0]!, w)).toMatch(/cutter has struck.*rocks/i);
    expect(boatLost(w, FIRST_CUTTER)).toBe(true);
    expect(boatsReport(w, (s) => `${s / 60} minutes`)).toMatch(/cutter is lost on the rocks/i);
  });

  it("out of sight and out of hearing, nothing is told: the status says what the ship believes", () => {
    const w = cutterOnTheRock(4 * NAUTICAL_MILE);
    const ev = run(w, 60);
    expect(ev.filter((e) => e.type === "BoatWrecked")).toHaveLength(0);
    expect(boatLost(w, FIRST_CUTTER)).toBe(true);
    expect(boatsReport(w, (s) => `${s / 60} minutes`)).toMatch(/cutter is returning/i);
  });

  it("in thick weather, out of sight but within half a mile, she is heard to strike", () => {
    // Not the dark: a cutter's masts are seen a little over half a mile on the darkest night (clarity.ts), as far as
    // she would be heard.
    const w = cutterOnTheRock(800);
    w.visibility = { clear: 300 };
    const lost = run(w, 30).filter((e) => e.type === "BoatWrecked");
    expect(lost).toHaveLength(1);
    expect(lost[0]!.data).toMatchObject({ heard: true });
    expect(describeEvent(lost[0]!, w)).toMatch(/Breakers and cries from the cutter.*struck/);
  });

  it("not back by the time her officer named, she is missed once, by the first lieutenant", () => {
    const w = cutterOnTheRock(4 * NAUTICAL_MILE);
    officerOf(w)!.due = w.t + 60;
    const over = run(w, 300).filter((e) => e.type === "BoatOverdue");
    expect(over).toHaveLength(1);
    expect(eventSpeaker(over[0]!, w)).toBe("first-lieutenant");
    expect(describeEvent(over[0]!, w)).toMatch(/: The cutter is overdue, sir\. Mr \w+ looked to be back by .*, and there's no sign of her\.$/);
  });
});

describe("the time her officer names (NB15)", () => {
  it("is the pull there and back at muffled oars, and the party handled, to the next quarter hour; she is missed half an hour after that, at the next half hour", () => {
    const w = cutterOnTheRock(0);
    const place = { id: "cove", name: "the cove", x: ours(w).ship.x, y: ours(w).ship.y - 3000, seaward: 0 };
    const party = { id: "p", name: "the passengers", count: 4, names: [], kind: "passengers" as const, where: "ship" as const };
    const due = dueBack(w, "land", party, place, false)!;
    const pull = 2 * 3000 / (2.5 * 0.514444), handled = 2 * 4 * PER_HEAD.passengers;
    expect(due - w.t).toBeGreaterThan(pull + handled);
    expect(due - w.t).toBeLessThan(pull / 0.9 + handled + 900);
    expect((due + 8 * 3600) % 900).toBe(0);
    const missed = missedAt(w, "land", party, place, false)!;
    expect(missed - w.t).toBeGreaterThan(pull + handled + 1800); expect(missed - w.t).toBeLessThan(pull / 0.9 + handled + 3600); expect((missed + 8 * 3600) % 1800).toBe(0);
    expect(dueBack(w, "land", party, place, true)).toBeUndefined();
  });
});
