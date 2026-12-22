/**
 * The chase guns at sea (the-convoy-orders.md, 11; chasers.md "As built"): the gun-brig's long gun forward,
 * the bow chasers drowned in a head sea or shut in at a bridle port, their arcs by where they stood, the
 * retreat sending them back, and the coded captains using them: a chaser fires ahead, a ship fleeing astern.
 */
import { describe, expect, it } from "vitest";
import { CABLE } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { createTrial } from "../../src/exercise/trials.ts";
import { captainOf } from "../../src/orders/captain.ts";
import { chaseBears, chaseHindered, chasersFor, chaseWanted, shiftChasers, BRIDLE_SHUT_M, HEAD_SEA_M } from "../../src/orders/chasers.ts";
import { gunsOf } from "../../src/orders/guns.ts";
import { beatRetreat, beatToQuarters } from "../../src/orders/quarters.ts";
import { addVessel, ours, stepWorld, type GameEvent, type Vessel, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";
import { THAMES } from "../../src/ship/classes/thames.ts";
import { engaged, F5_WEATHERLINESS, sail } from "./support.ts";

const ship = (w: World, id: string) => w.ships.find((x) => x.id === id)!;
/** A point `range` m from her at `rel` degrees off her bow (+ to starboard). */
const off = (v: Vessel, rel: number, range: number) => bodyToWorld(v.ship, range * Math.cos((rel * Math.PI) / 180), range * Math.sin((rel * Math.PI) / 180));

describe("which ships have chase guns", () => {
  it("the gun-brig has a long gun forward that shifts to a bow port; the lugger a pair for the stern (T171); the chasse-marée none", () => {
    const w = createFirstCommand(1);
    const vig = ship(w, "vigilante");
    expect(chasersFor(vig, "bow").map((g) => g.kind)).toEqual(["french-long-6"]);
    expect(chasersFor(vig, "stern")).toEqual([]);
    expect(chasersFor(ship(w, "furet"), "bow")).toEqual([]);
    expect(chasersFor(ship(w, "furet"), "stern").map((g) => g.kind)).toEqual(["french-long-6", "french-long-6"]);
    for (const v of w.ships.filter((x) => /chasse/.test(x.cls.id))) expect(v.cls.chasers ?? []).toEqual([]);
  });
});

describe("running from her enemy (T171)", () => {
  const furet = () => ship(createFirstCommand(1), "furet");
  it("the stern is wanted with her astern at any range and on any heading of hers; not running, only in a chase between three cables and the long guns' reach", () => {
    const v = furet();
    for (const cables of [1, 4, 9]) for (const across of [0, 110]) {
      expect(chaseWanted(v, 175, cables * CABLE, across, null, true), `${cables} ${across}`).toBe("stern");
    }
    expect(chaseWanted(v, 175, 1 * CABLE, 0, null)).toBeNull();
    expect(chaseWanted(v, 175, 9 * CABLE, 0, null)).toBeNull();
    expect(chaseWanted(v, 175, 4 * CABLE, 0, null)).toBe("stern");
  });
  it("kept until she draws up towards the beam, then back to the broadside", () => {
    const v = furet();
    expect(chaseWanted(v, 120, 3 * CABLE, 0, "stern", true)).toBe("stern");
    expect(chaseWanted(v, 95, 3 * CABLE, 0, "stern", true)).toBeNull();
    expect(chaseWanted(v, 120, 3 * CABLE, 0, null, true)).toBeNull();
  });
});

describe("where they stood, and the sea", () => {
  it("an open-deck bow chaser bears from a little across the stem to four points on its own bow; a bridle port's about right ahead", () => {
    const w = engaged({ east: 900 }), v = ours(w);
    const [larboard] = chasersFor(v, "bow").filter((g) => g.side === "larboard");
    expect(chaseBears(v, larboard!, "bow", off(v, 3, 900))).toBe(true);
    expect(chaseBears(v, larboard!, "bow", off(v, -40, 900))).toBe(true);
    expect(chaseBears(v, larboard!, "bow", off(v, 15, 900))).toBe(false);
    addVessel(w, { id: "thames", cls: THAMES, name: "Thames", preset: "bare poles", heading: 90, speedKn: 0, x: v.ship.x, y: v.ship.y + 2000, weatherliness: F5_WEATHERLINESS });
    const t = ship(w, "thames"), [bridle] = chasersFor(t, "bow").filter((g) => g.side === "larboard");
    expect(chaseBears(t, bridle!, "bow", off(t, 20, 900))).toBe(true);
    expect(chaseBears(t, bridle!, "bow", off(t, -40, 900))).toBe(false);
  });

  it("in a heavy head sea the bow chasers on an open deck cannot be worked; with the sea abeam, or a moderate sea, they can", () => {
    const w = engaged({ east: 900 }), v = ours(w), [g] = chasersFor(v, "bow");
    w.sea.waveHeight = HEAD_SEA_M + 0.2;
    w.wind.meanDir = v.ship.heading; // the sea comes from where the wind blows from: right ahead
    expect(chaseHindered(w, v, g!, "bow")).toBe("swamped");
    w.wind.meanDir = v.ship.heading + 90;
    expect(chaseHindered(w, v, g!, "bow")).toBeNull();
    w.wind.meanDir = v.ship.heading;
    w.sea.waveHeight = HEAD_SEA_M - 0.5;
    expect(chaseHindered(w, v, g!, "bow")).toBeNull();
  });

  it("a bridle port on a gun deck is shut in a seaway, whatever her heading", () => {
    const w = engaged({ east: 900 });
    addVessel(w, { id: "thames", cls: THAMES, name: "Thames", preset: "bare poles", heading: 90, speedKn: 0, x: ours(w).ship.x, y: ours(w).ship.y + 2000, weatherliness: F5_WEATHERLINESS });
    const t = ship(w, "thames"), [g] = chasersFor(t, "bow");
    w.wind.meanDir = t.ship.heading + 180;
    w.sea.waveHeight = BRIDLE_SHUT_M + 0.2;
    expect(chaseHindered(w, t, g!, "bow")).toBe("shut");
    w.sea.waveHeight = BRIDLE_SHUT_M - 0.3;
    expect(chaseHindered(w, t, g!, "bow")).toBeNull();
  });

  it("swamped, they do not fire as they bear, and the first lieutenant says why, once", () => {
    const w = engaged({ east: 900 }), v = ours(w);
    const r = shiftChasers(w, "bow");
    sail(w, (r as { seconds: number }).seconds + 120);
    gunsOf(v).fire = "as-they-bear";
    w.wind.meanDir = v.ship.heading;
    const out: GameEvent[] = [];
    for (let i = 0; i < 120; i++) { w.sea.waveHeight = HEAD_SEA_M + 0.5; out.push(...stepWorld(w)); }
    expect(out.filter((e) => e.type === "ShotsFired")).toEqual([]);
    const told = out.filter((e) => e.type === "ChasersSwamped");
    expect(told).toHaveLength(1);
    expect(describeEvent(told[0]!, w)).toBe("First lieutenant: The sea's coming green over the bow, sir: the bow chasers can't be worked.");
  });
});

describe("the retreat", () => {
  it("beating the retreat sends the chase guns back to their broadside ports, in the time a shift takes, and says so", () => {
    const w = engaged({ east: 900 }), v = ours(w), st = gunsOf(v);
    const r = shiftChasers(w, "bow") as { seconds: number };
    sail(w, r.seconds + 120);
    const answer = beatRetreat(w);
    expect(answer).toMatchObject({ ok: true, chasers: r.seconds });
    const guns = chasersFor(v, "bow");
    expect(guns.every((g) => st.state[g.id]!.shifting?.to === null && !st.state[g.id]!.chase)).toBe(true);
    sail(w, r.seconds + 300);
    expect(guns.every((g) => !st.state[g.id]!.shifting && !st.state[g.id]!.chase && st.state[g.id]!.stage === "secured")).toBe(true);
  });
});

describe("the coded captains", () => {
  it("chaseWanted: in a chase, the bow port with her right ahead in reach, the stern with her astern; kept a while as she draws aft; back on the beam", () => {
    const w = engaged({ east: 900 }), v = ours(w);
    expect(chaseWanted(v, 5, 5 * CABLE, 0, null)).toBe("bow");
    expect(chaseWanted(v, 175, 5 * CABLE, 10, null)).toBe("stern");
    expect(chaseWanted(v, 5, 2 * CABLE, 0, null)).toBeNull();
    expect(chaseWanted(v, 50, 5 * CABLE, 0, "bow")).toBe("bow");
    expect(chaseWanted(v, 50, 5 * CABLE, 0, null)).toBeNull();
    expect(chaseWanted(v, 90, 5 * CABLE, 0, "bow")).toBeNull();
  });

  it("chaseWanted: not in a fight: her ahead but standing across his course, or meeting him, is for the broadside", () => {
    const w = engaged({ east: 900 }), v = ours(w);
    expect(chaseWanted(v, 5, 5 * CABLE, 90, null)).toBeNull();
    expect(chaseWanted(v, 5, 5 * CABLE, 170, null)).toBeNull();
    expect(chaseWanted(v, 5, 5 * CABLE, 100, "bow")).toBeNull();
  });

  it("the gun-brig chasing us shifts her long gun to the bow port and fires it at our rigging", () => {
    const w = createFirstCommand(1);
    w.officers.enabled = false;
    for (const v of w.ships.slice(1)) if (v.id !== "vigilante") v.ship.x += 100_000;
    const us = ours(w), vig = ship(w, "vigilante");
    const at = bodyToWorld(us.ship, -3 * CABLE, 0);
    Object.assign(vig.ship, { x: at.x, y: at.y, heading: us.ship.heading });
    w.convoy!.vessels.find((x) => x.id === "vigilante")!.believes = "enemy";
    const c = captainOf(vig)!;
    // Her captain judging the range exactly (the-imperfect-captain.md): placed at three cables, the least range for her
    // chase guns, a captain who judges it by eye and makes it less sees no chase. The chase guns are what is tried.
    if (c.character) { delete c.character.eye; delete c.character.react; }
    c.fighting = true;
    c.pressing = true;
    beatToQuarters(w, vig);
    vig.quarters!.readyAt = w.t; // cleared for action as she sights us
    const fired = () => (w.gunnery?.next.vigilante ?? 1) - 1;
    let aim: string | undefined;
    for (let i = 0; i < 2 * 1500 && !fired(); i++) { aim = gunsOf(vig).aim; stepWorld(w); }
    const [g] = chasersFor(vig, "bow");
    expect(gunsOf(vig).state[g!.id]!.chase).toBe("bow");
    expect(fired()).toBeGreaterThan(0);
    expect(aim).toBe("rigging");
  });

  it("not in the sham fight: the Circe never shifts a gun", () => {
    const w = createTrial("sham-fight", 1, { par: false });
    const circe = w.ships.find((x) => x.id !== ours(w).id && captainOf(x))!;
    const c = captainOf(circe);
    if (c) c.fighting = true;
    for (let i = 0; i < 2 * 900; i++) stepWorld(w);
    const st = circe.guns;
    expect(Object.values(st?.state ?? {}).some((s) => s.chase || s.shifting)).toBe(false);
  });
});
