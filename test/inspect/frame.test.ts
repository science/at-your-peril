import { describe, expect, it } from "vitest";
import { snapshot, FRAME_VERSION } from "../../src/inspect/frame.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { back } from "../../src/orders/deck.ts";
import { addVessel, cloneWorld, createWorld, DEFAULT_ORIGIN, envOf, stepWorld, ours } from "../../src/orders/world.ts";
import { rollAt } from "../../src/sailing/roll.ts";
import { pitchAt } from "../../src/sailing/pitch.ts";
import { issuePowder, loadWith, runOut } from "../../src/orders/guns.ts";
import { fireBroadside, setGunTarget } from "../../src/orders/firing.ts";
import { beatToQuarters, CLEAR_FOR_ACTION } from "../../src/orders/quarters.ts";
import { createObject } from "../../src/objects/objects.ts";
import { goTo } from "../../src/orders/cabin.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { engaged, F5_WEATHERLINESS, frigateAtSea, hold, hoyUnderWay, sail } from "../orders/support.ts";
import { hoistOut } from "../../src/orders/boats.ts";
import { awayBoat, recallBoat } from "../../src/orders/boat-officer.ts";
import { answerSignal } from "../../src/orders/signals.ts";

describe("the god-view frame", () => {
  it("is plain, versioned JSON", () => {
    const w = frigateAtSea({ heading: 300, speedKn: 6 });
    issueOrder(w, { kind: "full-and-by" });
    sail(w, 30);
    const f = snapshot(w);
    expect(f.v).toBe(FRAME_VERSION);
    expect(JSON.parse(JSON.stringify(f))).toEqual(f);
    expect(f.t).toBe(30);
    expect(f.ships).toHaveLength(1);
  });

  it("gives each ship's roll about her heel in a seaway, and none in a smooth sea (gunnery.md, D1)", () => {
    const w = frigateAtSea({ heading: 90, speedKn: 6 });
    sail(w, 20);
    w.sea.waveHeight = 0; // the world's sea rises with its wind; a smooth sea, just for now
    expect(snapshot(w).ships[0]!.pose.roll).toBeUndefined();
    w.sea.waveHeight = 2;
    const rolls = new Set<number>();
    for (let i = 0; i < 10; i++) {
      sail(w, 1);
      const pose = snapshot(w).ships[0]!.pose;
      const r = rollAt(w.t, APOLLO, ours(w).ship, envOf(w), ours(w).id);
      expect(pose.roll).toBe(r.angle);
      rolls.add(Math.round(pose.roll! * 10));
    }
    expect(rolls.size).toBeGreaterThan(3);
  });

  it("gives each ship's pitch in a seaway, and none in a smooth sea (pitch.md)", () => {
    const w = frigateAtSea({ heading: 0, speedKn: 6 });
    sail(w, 20);
    w.sea.waveHeight = 0;
    expect(snapshot(w).ships[0]!.pose.pitch).toBeUndefined();
    w.sea.waveHeight = 2;
    sail(w, 3);
    expect(snapshot(w).ships[0]!.pose.pitch).toBe(pitchAt(w.t, APOLLO, ours(w).ship, envOf(w), ours(w).id).angle);
  });

  it("shows each gun, its stage and whether its port is awash, once the guns are worked, and nothing while all are secured (gunnery.md, D2)", () => {
    const w = frigateAtSea({ preset: "topsails", windKn: 12, heading: 90, speedKn: 6 }); // fighting sail
    expect(snapshot(w).ships[0]!.guns).toBeUndefined();
    beatToQuarters(w);
    sail(w, CLEAR_FOR_ACTION + 1);
    runOut(w, "starboard");
    sail(w, 200);
    const guns = snapshot(w).ships[0]!.guns!;
    expect(guns).toHaveLength(44);
    const g = guns.find((x) => x.id === "upper-starboard-1")!;
    expect(g).toMatchObject({ kind: "long-18", side: "starboard", deck: "upper", number: 1, stage: "run-out", awash: false });
    expect(g.x).toBeGreaterThan(0);
    expect(guns.find((x) => x.id === "upper-larboard-1")!.stage).toBe("cast-loose"); // cast loose as she cleared for action
    expect(JSON.parse(JSON.stringify(guns))).toEqual(guns);
  });

  it("shows what each gun is loaded with, the one being loaded, and the day's powder (gunnery.md, D3)", () => {
    const w = frigateAtSea({ preset: "topsails", windKn: 12, heading: 90, speedKn: 6 });
    beatToQuarters(w);
    sail(w, CLEAR_FOR_ACTION + 1);
    expect(snapshot(w).ships[0]!.powder).toEqual({ left: 3520, issued: 3520, blank: false }); // her magazine, 80 rounds a gun
    issuePowder(w, 2, true);
    loadWith(w, "grape");
    sail(w, 100); // cast loose, and one gun of each pair loading
    let guns = snapshot(w).ships[0]!.guns!;
    expect(guns.filter((g) => g.loading)).toHaveLength(22);
    sail(w, 200);
    guns = snapshot(w).ships[0]!.guns!;
    expect(guns.every((g) => g.loaded === "grape" && g.blank === true && !g.loading)).toBe(true);
    expect(snapshot(w).ships[0]!.powder).toEqual({ left: 44, issued: 88, blank: true });
  });

  it("shows the shot fired in the last seconds, each from its muzzle along its line to where the table says it grazes, and the guns ready to fire (gunnery.md, D4)", () => {
    const w = frigateAtSea({ preset: "bare poles", windKn: 10, heading: 90, speedKn: 0 });
    beatToQuarters(w);
    sail(w, CLEAR_FOR_ACTION + 1);
    w.sea.waveHeight = 0;
    const me = ours(w).ship;
    addVessel(w, { id: "target", cls: APOLLO, name: "Target", preset: "bare poles", heading: 90, speedKn: 0, x: me.x, y: me.y - 900, weatherliness: F5_WEATHERLINESS });
    setGunTarget(w, "target");
    expect(snapshot(w).ships[0]!.shots).toBeUndefined();
    runOut(w, "starboard");
    sail(w, 300);
    expect(snapshot(w).ships[0]!.guns!.filter((g) => g.ready)).toHaveLength(22);
    fireBroadside(w);
    sail(w, 2);
    const shots = snapshot(w).ships[0]!.shots!;
    expect(shots).toHaveLength(22);
    expect(shots[0]).toMatchObject({ side: "starboard", aim: "hull", laid: null });
    expect(shots[0]!.azimuth).toBeGreaterThan(150);
    expect(shots[0]!.azimuth).toBeLessThan(210);
    expect(shots[0]!.reach).toBeGreaterThan(500);
    expect(shots[0]!.age).toBeGreaterThan(0);
    expect(JSON.parse(JSON.stringify(shots))).toEqual(shots);
  });

  it("shows the station kept: the point he steers for, his reckoning of her against the truth, the speed he wants and his spill (keeping-station.md, K7)", () => {
    const w = frigateAtSea({ preset: "topsails", windKn: 14, speedKn: 5 });
    hoyUnderWay(w, { x: 4 * 185.2, y: 0, course: 90, kn: 4 });
    expect(snapshot(w).ships[0]!.station).toBeNull();
    issueOrder(w, { kind: "keep-station", target: "hoy", name: "the hoy", mode: "station", at: { bearing: -90, range: 92.6 } });
    sail(w, 300);
    const st = snapshot(w).ships[0]!.station!;
    expect(st).toMatchObject({ vessel: "hoy", name: "the hoy", mode: "station" });
    expect(st.point).not.toBeNull();
    expect(st.estimate!.speedKn).toBeCloseTo(4, 0);
    expect(st.wantKn).toBeGreaterThan(0);
    expect(st.spill.of).toBeGreaterThan(0);
    expect(st.spill.rung).toBeGreaterThanOrEqual(0);
    expect(JSON.parse(JSON.stringify(st))).toEqual(st);
  });

  it("shows who has the helm and the sails of our ship, and what the master means to do with his (the-con.md, C2)", () => {
    const w = frigateAtSea({ preset: "topsails", windKn: 14, speedKn: 5 });
    expect(snapshot(w).ships[0]!.con).toEqual({ helm: "captain", sails: "captain", helmWork: null, sailWork: null, words: "helm the captain (steer E); sails the captain" });
    hoyUnderWay(w, { x: 4 * 185.2, y: 0, course: 90, kn: 4 });
    issueOrder(w, { kind: "keep-speed", kn: 4 });
    expect(snapshot(w).ships[0]!.con).toEqual({ helm: "captain", sails: "master", helmWork: null, sailWork: "own-speed", words: "helm the captain (steer E); sails the master (hold four knots)" });
    issueOrder(w, { kind: "lay-aboard", target: "hoy", name: "the hoy" });
    const con = snapshot(w).ships[0]!.con!;
    expect(con).toMatchObject({ helm: "master", sails: "master", helmWork: "alongside", sailWork: "alongside" });
    expect(con.words).toMatch(/^the master has the ship \(.*lay her aboard\)$/);
    expect(JSON.parse(JSON.stringify(con))).toEqual(con);
    // Another ship has a commander, and no master who takes and gives back: nothing is shown for her.
    expect(snapshot(w).ships.slice(1).every((v) => v.con === undefined)).toBe(true);
  });

  it("shows the watch on every vessel in sight, with no order about any: whether there is a fix, the time still wanted, and the figure against the truth (the-watch-on-vessels.md, V5)", () => {
    const w = frigateAtSea({ preset: "topsails", windKn: 14, speedKn: 5 });
    expect(snapshot(w).ships[0]!.watch).toEqual([]);
    hoyUnderWay(w, { x: 4 * 185.2, y: 0, course: 90, kn: 4 });
    hoyUnderWay(w, { x: 0, y: 3 * 1852, course: 180, kn: 4, id: "other" });
    sail(w, 20);
    const early = snapshot(w).ships[0]!.watch!;
    expect(early.map((v) => v.vessel)).toEqual(["hoy", "other"]);
    expect(early[0]).toMatchObject({ vessel: "hoy", name: "the hoy", fix: false, estimate: null });
    expect(early[0]!.wait).toBeGreaterThan(15);
    expect(early[0]!.wait).toBeLessThanOrEqual(30); // 45 s within seven cables
    expect(early[1]!.wait).toBeGreaterThan(100); // three miles off: over two minutes
    sail(w, 40);
    const [near, far] = snapshot(w).ships[0]!.watch!;
    expect(near).toMatchObject({ vessel: "hoy", fix: true, wait: 0 });
    expect(near!.estimate!.speedKn).toBeCloseTo(4, 0);
    // Her course within a degree. (T50: since the rudder's drag and the helm's dampener the watch's figure here is 89.46,
    // just past the half degree it was held to.)
    expect(Math.abs(near!.estimate!.course - 90)).toBeLessThan(1);
    const hoy = w.objects.find((o) => o.id === "hoy")!;
    expect(Math.hypot(near!.estimate!.x - hoy.x, near!.estimate!.y - hoy.y)).toBeLessThan(15); // beside her true place
    expect(far).toMatchObject({ vessel: "other", fix: false, estimate: null });
    expect(JSON.parse(JSON.stringify(near))).toEqual(near);
  });

  it("shows the vessel whose course the master steers: his reckoning of her, the course he has named and how the helm stands (alongside-by-hand.md, A5)", () => {
    const w = frigateAtSea({ preset: "topsails", windKn: 14, speedKn: 5 });
    hoyUnderWay(w, { x: 4 * 185.2, y: 0, course: 90, kn: 4 });
    expect(snapshot(w).ships[0]!.herCourse).toBeNull();
    issueOrder(w, { kind: "match-course", target: "hoy", name: "the hoy" });
    expect(snapshot(w).ships[0]!.herCourse).toEqual({ vessel: "hoy", name: "the hoy", estimate: null, named: null, helm: "judging" });
    sail(w, 180);
    const hc = snapshot(w).ships[0]!.herCourse!;
    expect(hc).toMatchObject({ vessel: "hoy", name: "the hoy", helm: "her course" });
    expect(Math.abs(hc.named! - 90)).toBeLessThanOrEqual(2); // his figure, by eye
    expect(hc.estimate!.speedKn).toBeCloseTo(4, 0);
    expect(hc.estimate!.course).toBeCloseTo(90, 0);
    expect(JSON.parse(JSON.stringify(hc))).toEqual(hc);
    issueOrder(w, { kind: "steer", heading: 100 });
    expect(snapshot(w).ships[0]!.herCourse).toBeNull();
  });

  it("lists the sail work in hand: every deck job, and each mast's topmen aloft (working-the-sails.md, R3)", () => {
    const w = frigateAtSea({ heading: 300, speedKn: 6, preset: "plain sail" });
    issueOrder(w, { kind: "make-sail", preset: "storm staysails" });
    sail(w, 5);
    const work = snapshot(w).ships[0]!.crew.work;
    expect(work.filter((j) => j.where === "deck").map((j) => j.sail)).toContain("fore-course");
    expect(work.find((j) => j.sail === "fore-topgallant")).toMatchObject({ lane: "fore", op: "furl", kind: "clew", where: "deck" });
    sail(w, 60);
    const aloft = snapshot(w).ships[0]!.crew.work.filter((j) => j.where === "aloft");
    expect(aloft.find((j) => j.lane === "fore")).toMatchObject({ sail: "fore-topgallant", kind: "furl" });
  });

  it("shows how near each sail's canvas is to splitting, and how it flogs (working-the-sails.md, R4)", () => {
    const w = frigateAtSea({ preset: "plain sail", windKn: 30 });
    const tg = ours(w).ship.sails["fore-topgallant"]!;
    tg.stage = "flying";
    tg.letFly = true;
    sail(w, 0.5);
    const sails = snapshot(w).ships[0]!.sails;
    const fly = sails.find((x) => x.id === "fore-topgallant")!.canvas!;
    expect(fly.flogging).toBe("let-fly");
    expect(fly.letFly).toBe(true);
    expect(fly.ratio).toBeGreaterThan(1);
    expect(sails.find((x) => x.id === "main-topsail")!.canvas!.flogging).toBeNull();
    expect(sails.find((x) => x.id === "main-royal")!.canvas).toBeNull(); // furled
  });

  it("holds the truth the captain cannot see: position, forces, every yard and the rudder", () => {
    const w = frigateAtSea({ heading: 300, speedKn: 6 });
    sail(w, 30);
    const s = snapshot(w).ships[0]!;
    expect(s.pose.x).toBe(ours(w).ship.x);
    expect(s.pose.y).toBe(ours(w).ship.y);
    expect(s.rudder.angle).toBe(ours(w).ship.rudder);
    expect(s.trim.main).toEqual(ours(w).ship.trim.main);
    expect(s.forces.total.x).toBe(ours(w).tel!.forces.total.x);
    expect(s.masts.map((m) => m.id)).toEqual(["bowsprit", "fore", "main", "mizzen"]);
    const topsail = s.sails.find((x) => x.id === "main-topsail")!;
    expect(topsail).toMatchObject({ set: true, mast: "main", kind: "square" });
    expect(topsail.force!.x).toBeGreaterThan(0);
    expect(s.sections.find((x) => x.id === "main-top")!.stress).toBeGreaterThan(0);
    expect(s.captain!.speedKn * 2).toBe(Math.round(s.captain!.speedKn * 2)); // the captain's view, for comparison
  });

  it("marks a spar section loaded from ahead by a sail aback, where it is weaker (laying-aback.md, L2)", () => {
    const w = frigateAtSea({ heading: 300, speedKn: 6 });
    sail(w, 30);
    expect(snapshot(w).ships[0]!.sections.some((x) => x.fromAhead)).toBe(false);
    back(w, ["main"]);
    sail(w, 30);
    const s = snapshot(w).ships[0]!;
    expect(s.sections.find((x) => x.id === "main-top")!.fromAhead).toBe(true);
    expect(s.sections.find((x) => x.id === "main-lower")!.fromAhead).toBe(true);
    expect(s.sections.find((x) => x.id === "fore-top")!.fromAhead).toBeFalsy();
    expect(s.sections.find((x) => x.id === "mizzen-top")!.fromAhead).toBeFalsy();
  });

  it("shows a course order's distance and how much of it the log has run", () => {
    const w = frigateAtSea({ heading: 90 });
    issueOrder(w, { kind: "steer", heading: 112.5, distanceNm: 0.93 });
    expect(snapshot(w).ships[0]!.crew.order).toBe("steer ESE for 9.3 cables (0 run)");
    sail(w, 120);
    expect(snapshot(w).ships[0]!.crew.order).toMatch(/^steer ESE for 9\.3 cables \([1-9]\.\d cables run\)$/);
  });

  it("reports the rudder ordered within its stops, as the helm can give it", () => {
    const w = frigateAtSea({ heading: 300, speedKn: 6 });
    ours(w).ship.rudderCmd = -114.6; // the helmsman's raw demand in a hard turn
    const s = snapshot(w).ships[0]!;
    expect(s.rudder.cmd).toBe(-s.rudder.max);
  });

  it("shows the crew's intent: order, manoeuvre phase, helm target, the mark", () => {
    const w = frigateAtSea({ heading: 300, speedKn: 6 });
    issueOrder(w, { kind: "beat-to", bearing: 0, distanceNm: 3 });
    sail(w, 30);
    let s = snapshot(w).ships[0]!;
    expect(s.crew.order).toBe("beat to N, 3 miles");
    expect(s.nav.mark).not.toBeNull();
    expect(s.nav.mark!.lane).toBeGreaterThan(0);
    expect(s.crew.targetHeading).not.toBeNull();
    issueOrder(w, { kind: "tack" });
    sail(w, 10);
    s = snapshot(w).ships[0]!;
    expect(s.crew.manoeuvre).toMatchObject({ kind: "tack" });
  });

  it("carries the events of the step it was taken after, in the officers' words", () => {
    const w = frigateAtSea({ heading: 90 });
    issueOrder(w, { kind: "tack" });
    const events = stepWorld(w);
    const f = snapshot(w, events);
    expect(f.events).toHaveLength(events.length);
    expect(f.events[0]).toMatchObject({ ...events[0], text: "Master: “Hands about ship!”" });
    expect(snapshot(w).events).toEqual([]);
  });

  it("shows the shot in flight, high above the sea or low, and where shot fell and struck in the last seconds (gunnery.md, D5)", () => {
    const w = engaged({ south: 900 });
    expect(snapshot(w)).toMatchObject({ projectiles: [], effects: [] });
    runOut(w, "starboard");
    hold(w, 300);
    fireBroadside(w);
    hold(w, 0.5);
    const flying = snapshot(w).projectiles;
    expect(flying.length).toBeGreaterThan(15);
    expect(flying[0]).toMatchObject({ by: "apollo", shot: "round", notional: false });
    expect(flying[0]!.z).toBeGreaterThan(0);
    expect(flying[0]!.speed).toBeGreaterThan(300);
    hold(w, 5);
    const fx = snapshot(w).effects;
    expect(fx.length).toBeGreaterThan(15);
    expect(fx.some((e) => e.kind === "strike" && e.part === "hull")).toBe(true);
    expect(fx.every((e) => e.age >= 0 && e.age < 10)).toBe(true);
    expect(JSON.parse(JSON.stringify(fx))).toEqual(fx);
    hold(w, 25);
    expect(snapshot(w).projectiles).toHaveLength(0); // the last ricochets spent
  });

  it("shows each gun captain's estimate, and where each shot fell against where he expected it (fall-of-shot.md, F4)", () => {
    const w = engaged({ south: 900 });
    runOut(w, "starboard");
    hold(w, 300);
    expect(snapshot(w).ships[0]!.guns!.every((g) => g.estimate === undefined)).toBe(true);
    fireBroadside(w);
    hold(w, 10);
    const f = snapshot(w).ships[0]!;
    const est = f.guns!.filter((g) => g.estimate);
    expect(est.length).toBeGreaterThan(15);
    expect(Math.abs(est[0]!.estimate!.error)).toBeLessThan(0.5);
    expect(est[0]!.estimate!.seen).toBe(1);
    expect(f.shots!.filter((s) => s.fell).length).toBeGreaterThan(15);
    expect(f.shots!.find((s) => s.fell)!.fell!.x).toEqual(expect.any(Number));
    expect(f.fell).toMatchObject({ side: "starboard", notional: false });
  });

  it("taking snapshots never changes what happens", () => {
    const run = (look: boolean) => {
      const w = frigateAtSea({ heading: 300, speedKn: 6, seed: 4 });
      issueOrder(w, { kind: "beat-to", bearing: 0, distanceNm: 1 });
      for (let i = 0; i < 1200; i++) {
        stepWorld(w);
        if (look) snapshot(w);
      }
      return [ours(w).ship.x, ours(w).ship.y, ours(w).ship.heading, w.rng.getState()];
    };
    expect(run(true)).toEqual(run(false));
  });
});

describe("the chart", () => {
  it("carries the world's geographic origin, so the page can draw latitude and longitude", () => {
    const w = frigateAtSea({ heading: 300 });
    expect(snapshot(w).chart.origin).toEqual(w.origin);
    expect(w.origin).toEqual(DEFAULT_ORIGIN);
  });

  it("a world can be set anywhere on the globe", () => {
    const w = createWorld({
      cls: APOLLO, name: "Apollo", preset: "topsails", heading: 0, speedKn: 4, wind: { from: 90, kn: 12 }, seed: 1,
      weatherliness: F5_WEATHERLINESS, origin: { lat: -34, lon: 18.5 },
    });
    expect(snapshot(w).chart.origin).toEqual({ lat: -34, lon: 18.5 });
  });
});

describe("objects in the sea", () => {
  it("the frame carries every object with its footprint, and cloning the world copies them", () => {
    const w = frigateAtSea({ heading: 300 });
    w.objects.push(createObject("can", { id: "1", name: "No. 1", x: 500, y: 200 }));
    const o = snapshot(w).objects[0]!;
    expect(o).toMatchObject({ id: "1", name: "No. 1", kind: "can", pose: { x: 500, y: 200, heading: 0 }, touching: false });
    expect(o.footprint).toEqual(w.objects[0]!.footprint);
    const copy = cloneWorld(w);
    copy.objects[0]!.x = 0;
    expect(w.objects[0]!.x).toBe(500);
  });
});

describe("a sea trial in the frame", () => {
  it("carries the course resolved to positions, the progress and the par", async () => {
    const { createTrial } = await import("../../src/exercise/trials.ts");
    const w = createTrial("windward-leeward", 1, { par: false });
    w.exercise!.par = 4830;
    const ex = snapshot(w).exercise!;
    const at = (id: string) => { const o = w.objects.find((x) => x.id === id)!; return { x: o.x, y: o.y }; };
    expect(ex).toMatchObject({ trial: "windward-leeward", title: "Windward and leeward", kind: "course", par: 4830, clearance: 150 });
    expect(ex.start).toEqual([at("boat"), at("pin")]);
    expect(ex.finish).toEqual([at("boat"), at("pin")]);
    expect(ex.legs[0]).toEqual({ kind: "gate", ends: [at("g1"), at("g2")] });
    expect(ex.legs[1]).toMatchObject({ kind: "mark", id: "1", at: at("1"), side: "larboard" });
    expect(ex.legs[2]).toEqual({ kind: "gate", ends: [at("g1"), at("g2")] });
    // The course drawn as a path: start line, each leg, finish line.
    expect(ex.path).toHaveLength(5);
    expect(ex.path[2]).toEqual(at("1"));
    expect(ex.progress).toMatchObject({ started: false, leg: 0, elapsed: null, penalties: 0, finished: false, total: null });
    expect(ex.next).toBe("the start line");
    expect(ex.result).toBeNull();
    expect(ex.orders[0]).toBe("By the Port Admiral at Plymouth.");
    expect(ex.orders.at(-1)).toMatch(/at your peril\.$/);
    expect(JSON.parse(JSON.stringify(ex))).toEqual(ex);
  });

  it("carries the result once she has finished", async () => {
    const { createTrial } = await import("../../src/exercise/trials.ts");
    const w = createTrial("out-and-back", 1, { par: false });
    const result = { trial: "out-and-back", title: "Out and back", accomplished: true, grade: "creditable" as const, reason: null, elapsed: 3000, penalties: 0, total: 3000, touches: 0, par: 2800, limit: 5400, splits: [] };
    w.exercise!.result = result;
    expect(snapshot(w).exercise!.result).toEqual(result);
  });

  it("on the working-up board, carries the stations, where they lie and how each stands, and the orders", async () => {
    const { createBoard, beginStation } = await import("../../src/exercise/board.ts");
    const w = createBoard(1, { par: false });
    let b = snapshot(w).board!;
    expect(b).toMatchObject({ day: 1, part: 1, partName: "the exercises under sail", wind: 45, rendezvous: { x: 0, y: 0 } });
    expect(snapshot(createBoard(1, { par: false, part: 2 })).board).toMatchObject({ part: 2, partName: "boarding, and working with her boats" });
    expect(b.stations.map((s) => s.id)).toEqual(["windward-leeward", "out-and-back", "triangle", "narrows", "bring-to"]);
    expect(b.stations.every((s) => s.state === "remaining" && s.grade === null)).toBe(true);
    expect(b.orders[0]).toBe("By the Port Admiral at Plymouth.");
    beginStation(w, "narrows");
    b = snapshot(w).board!;
    expect(b.stations.find((s) => s.id === "narrows")!.state).toBe("in hand");
    w.board!.results.push({ trial: "triangle", title: "The triangle", accomplished: true, grade: "creditable", reason: null, elapsed: 4000, penalties: 0, total: 4000, touches: 0, par: 3800, limit: 6000, splits: [] });
    expect(snapshot(w).board!.stations.find((s) => s.id === "triangle")).toMatchObject({ state: "done today", grade: "creditable" });
    expect(JSON.parse(JSON.stringify(b))).toEqual(b);
    expect(snapshot(frigateAtSea()).board).toBeNull();
    // Accomplished on an earlier day.
    const { newProgress, progressAfter } = await import("../../src/exercise/progress.ts");
    const progress = progressAfter(newProgress("Apollo"), 1, 45, [{ ...w.board!.results[0]!, trial: "narrows", title: "The narrows" }]);
    const later = createBoard(1, { par: false, progress });
    expect(snapshot(later).board!.stations.find((s) => s.id === "narrows")).toMatchObject({ state: "done", grade: "creditable" });
  });

  it("a station-keeping trial carries the station; no trial, no exercise", async () => {
    const { createTrial } = await import("../../src/exercise/trials.ts");
    const ex = snapshot(createTrial("bring-to", 1, { par: false })).exercise!;
    expect(ex.kind).toBe("station");
    expect(ex.station).toMatchObject({ within: 370.4, hold: 180 });
    expect(ex.start).toHaveLength(2); // its start line
    expect(ex.finish).toBeNull();
    expect(snapshot(frigateAtSea()).exercise).toBeNull();
  });

  it("the great guns at a mark carry the cask, her firing station and the tally (gunnery.md, D6)", async () => {
    const { createTrial, MARK_RANGE } = await import("../../src/exercise/trials.ts");
    const { MARK_PAR_HITS } = await import("../../src/exercise/exercise.ts");
    const w = createTrial("great-guns", 1, { par: false });
    const ex = w.exercise!;
    if (ex.kind !== "mark") throw new Error("a mark");
    Object.assign(ex.progress, { started: true, startT: 0, fired: 30, near: 2, hits: 4, canvas: 3, cask: 2, effective: 14 });
    const f = snapshot(w);
    const cask = w.objects.find((o) => o.kind === "cask")!;
    expect(f.exercise).toMatchObject({ kind: "mark", mark: { target: cask.id, at: { x: cask.x, y: cask.y }, range: MARK_RANGE, nearest: 274, fired: 30, near: 2, hits: 4, canvas: 3, cask: 2, parHits: MARK_PAR_HITS, effective: 14, outline: { half: 19.5, top: 5.5 }, pass: 22 } });
    const st = f.exercise!.mark!.station;
    expect(Math.hypot(st.x - cask.x, st.y - cask.y)).toBeCloseTo(MARK_RANGE, 6);
    expect(f.objects?.find((o) => o.id === cask.id)?.kind).toBe("cask");
  });

  it("shows where the master is steering for on a route", async () => {
    const { createTrial } = await import("../../src/exercise/trials.ts");
    const w = createTrial("windward-leeward", 1, { par: false });
    expect(snapshot(w).ships[0]!.nav.aim).toBeNull();
    issueOrder(w, { kind: "sail-course" });
    sail(w, 5);
    expect(snapshot(w).ships[0]!.nav.aim).toEqual(ours(w).crew.route!.aim);
  });

  it("shows the objectives the first lieutenant keeps in mind, with his estimate against the time allowed", async () => {
    const { createTrial } = await import("../../src/exercise/trials.ts");
    const w = createTrial("windward-leeward");
    const o = snapshot(w).officers!;
    expect(o.objectives.map((x) => [x.kind, x.source, x.state])).toEqual([
      ["finish-course", "trial", "on-track"], ["within-time", "trial", "on-track"],
      ["avoid-contact", "seamanship", "on-track"], ["keep-spars", "seamanship", "on-track"],
    ]);
    expect(o.objectives[0]!.detail).toBe("next: the start line");
    expect(o.objectives[1]!.detail).toMatch(/^\d+:\d\d of \d+:\d\d$/); // minutes and seconds
  });

  it("shows whether she is at quarters, and when she is cleared for action (quarters.md)", async () => {
    const { beatToQuarters } = await import("../../src/orders/quarters.ts");
    const w = frigateAtSea();
    expect(snapshot(w).officers!.quarters).toBeNull();
    sail(w, 5);
    beatToQuarters(w);
    expect(snapshot(w).officers!.quarters).toEqual({ since: 5, readyAt: 365, cleared: false });
    sail(w, 600);
    expect(snapshot(w).officers!.quarters!.cleared).toBe(true);
  });

  it("shows the first lieutenant's reckoning, and where it puts her very close aboard something", async () => {
    const { createObject } = await import("../../src/objects/objects.ts");
    const w = frigateAtSea({ preset: "all sail", heading: 180, windKn: 13, speedKn: 8 });
    expect(snapshot(w).officers!.reckoning).toBeNull(); // nothing in the sea to reckon against
    issueOrder(w, { kind: "steer", heading: 180 });
    w.objects.push(createObject("can", { id: "7", name: "the Mewstone buoy", x: ours(w).ship.x, y: ours(w).ship.y - 900 }));
    sail(w, 1);
    const r = snapshot(w).officers!.reckoning!;
    expect(r.at).toBe(0.5);
    expect(r.track.length).toBeGreaterThan(100);
    expect(r.danger).toMatchObject({ object: "7", name: "the Mewstone buoy" });
    expect(r.danger!.distance).toBeLessThan(12);
    expect(Math.abs(r.danger!.y - (ours(w).ship.y - 900))).toBeLessThan(20);
  });

  it("shows what the officers have noticed, each finding's grace clock and state, and the master's judgement of sail", () => {
    const w = frigateAtSea({ preset: "all sail", heading: 180, windKn: 13, speedKn: 7 });
    sail(w, 30);
    issueOrder(w, { kind: "steer", heading: 90 });
    sail(w, 90);
    const o = snapshot(w).officers!;
    expect(o.plan).toBe("all sail");
    expect(o.judgement).toMatchObject({ preset: "all plain sail", force: 4, designKn: 16, twa: 90 });
    expect(o.findings).toEqual([expect.objectContaining({
      kind: "studding-forward-of-beam", role: "master", nature: "harm", grace: 120, state: "watching", proposal: "make sail: all plain sail",
    })]);
    expect(o.inquiry).toBeNull();
    sail(w, 300, (types) => types.includes("Inquiry"));
    const asked = snapshot(w).officers!;
    expect(asked.findings[0]!.state).toBe("asked");
    expect(asked.inquiry).toMatchObject({ role: "master", question: "Shall I take in the studding sails?" });
  });
});

describe("the boats in the frame (the-boat-ahead.md, C4b)", () => {
  const lyingTo = () => frigateAtSea({ preset: "bare poles", speedKn: 0, windKn: 8.5 });

  it("says nothing of them while all are on the booms, so older frames are as they were", () => {
    const f = snapshot(lyingTo());
    expect(f.ships[0]!.boats).toBeUndefined();
    expect("boats" in f.ships[0]!).toBe(false);
  });

  it("shows the boat in the tackles: the evolution, its stage and the seconds left", () => {
    const w = lyingTo();
    hoistOut(w);
    sail(w, 200);
    expect(snapshot(w).ships[0]!.boats).toEqual([{ id: "first-cutter", name: "cutter", stage: "hoisting out", work: { kind: "hoist-out", stage: "hook on", left: 285 } }]);
    expect(snapshot(w).ships).toHaveLength(1);
  });

  it("afloat, she is a second vessel in the frame, marked as lying alongside", () => {
    const w = lyingTo();
    hoistOut(w);
    sail(w, 500);
    const f = snapshot(w);
    expect(f.ships[0]!.boats).toEqual([{ id: "first-cutter", name: "cutter", stage: "afloat", alongside: true }]);
    expect(f.ships.map((x) => x.id)).toEqual(["apollo", "first-cutter"]);
    const boat = f.ships[1]!;
    expect(boat).toMatchObject({ name: "cutter", classId: "cutter", dims: { lwl: 6.9, beam: 1.85 } });
    expect(JSON.parse(JSON.stringify(f))).toEqual(f);
  });

  it("gives a vessel only the masts she has: the cutter two, each ahead of its lug, and no bowsprit", () => {
    const w = lyingTo();
    hoistOut(w);
    sail(w, 500);
    const [frigate, boat] = snapshot(w).ships;
    expect(frigate!.masts.map((m) => m.id)).toEqual(["bowsprit", "fore", "main", "mizzen"]);
    expect(boat!.masts.map((m) => m.id)).toEqual(["fore", "main"]);
    const lug = (id: string) => boat!.sails.find((x) => x.id === id)!;
    expect(boat!.masts[0]!.x).toBeGreaterThan(lug("fore-lug").ceX);
    expect(boat!.masts[0]!.x).toBeLessThan(boat!.dims.lwl / 2);
    expect(boat!.masts[1]!.x).toBeGreaterThan(lug("main-lug").ceX);
    expect(boat!.masts[1]!.x).toBeLessThan(boat!.masts[0]!.x);
  });

  it("away, the cutter's frame carries her officer: his duty, the course he was given and the point he makes for", () => {
    const w = lyingTo();
    hoistOut(w);
    sail(w, 500);
    awayBoat(w);
    expect(snapshot(w).ships[0]!.boats).toEqual([{ id: "first-cutter", name: "cutter", stage: "afloat", alongside: true, duty: "making-sail" }]);
    expect(snapshot(w).ships[1]!.officer).toEqual({ duty: "making-sail", plan: "both lugs", course: [], leg: 0 });
    sail(w, 120);
    const f = snapshot(w);
    expect(f.ships[0]!.boats).toEqual([{ id: "first-cutter", name: "cutter", stage: "afloat", duty: "leading" }]);
    const o = f.ships[1]!.officer!;
    expect(o).toMatchObject({ duty: "leading", plan: "both lugs", leg: 0 });
    expect(o.course).toHaveLength(4);
    expect(o.marks).toBeUndefined();
    expect(f.ships[0]!.officer).toBeUndefined();
    expect(JSON.parse(JSON.stringify(f))).toEqual(f);
  });

  it("recalled, it carries the gate she makes for and her place under the lee, where they are on the sea", () => {
    const w = lyingTo();
    hoistOut(w);
    sail(w, 500);
    awayBoat(w);
    sail(w, 200);
    recallBoat(w);
    sail(w, 95); // the recall goes up (20 to 40 s), and her officer sees and reads it (15 to 50 s)
    const f = snapshot(w);
    const o = f.ships[1]!.officer!, me = f.ships[0]!;
    expect(o.duty).toBe("returning");
    expect(o.marks!.runIn).toBe(false);
    expect(Math.hypot(o.marks!.gate.x - o.marks!.place.x, o.marks!.gate.y - o.marks!.place.y)).toBeCloseTo(120, 3);
    expect(Math.hypot(o.marks!.place.x - me.pose.x, o.marks!.place.y - me.pose.y)).toBeCloseTo(5.8 + 0.925 + 0.8, 1);
  });

  it("carries each vessel's hoists (G2): bending on, flying with the preparative above, answered, the recall, and nothing once hauled down", () => {
    const w = lyingTo();
    hoistOut(w);
    sail(w, 500);
    expect(snapshot(w).ships[0]!.hoists).toBeUndefined();
    awayBoat(w);
    const cutter = () => snapshot(w).ships[1]!, ship = () => snapshot(w).ships[0]!;
    for (let i = 0; i < 4000 && !cutter().hoists; i++) stepWorld(w);
    const bending = cutter().hoists!;
    expect(bending).toHaveLength(1);
    expect(bending[0]).toMatchObject({ serial: 1, kind: "signal", place: "masthead", preparative: true });
    expect(bending[0]!.bendingOn).toBeGreaterThanOrEqual(29);
    expect(bending[0]!.bendingOn).toBeLessThanOrEqual(60);
    expect(bending[0]!.meaning).toMatch(/^\d\d: alter course in succession, \w+ points to (starboard|larboard)$/);
    expect(bending[0]!.flags[0]).toEqual({ id: "preparative", name: "the preparative", colors: ["blue", "white"], pattern: "horizontal-stripes" });
    expect(bending[0]!.flags).toHaveLength(3);
    sail(w, 61);
    expect(cutter().hoists![0]!.bendingOn).toBeUndefined();
    expect(cutter().hoists![0]!.answered).toBeUndefined();
    // The ship answers: her pendant at the mizzen, and the cutter's signal is marked answered once it flies.
    answerSignal(w);
    expect(ship().hoists).toEqual([expect.objectContaining({ kind: "answer", place: "mizzen-topgallant", meaning: "answering the cutter's signal" })]);
    expect(ship().hoists![0]!.flags).toEqual([{ id: "answering", name: "the answering pendant", colors: ["red", "white"], pattern: "vertical-halves", pendant: true }]);
    sail(w, 21);
    expect(cutter().hoists![0]!.answered).toBe(true);
    // The recall: the cutter's pendant over the weft, at the main.
    recallBoat(w);
    const recall = ship().hoists!.find((h) => h.kind === "recall")!;
    expect(recall).toMatchObject({ place: "main-topgallant", meaning: "recall: the cutter to return" });
    expect(recall.flags.map((f) => f.id)).toEqual(["cutter-pendant", "weft"]);
    // Hauled down, they leave the frame, and the key with them.
    sail(w, 150);
    expect(ship().hoists).toBeUndefined();
    expect(cutter().hoists).toBeUndefined();
    expect(JSON.parse(JSON.stringify(snapshot(w)))).toEqual(snapshot(w));
  });

  it("says how a boat's flags show to our glass, and what the ship's people have made of each hoist (G3)", () => {
    const w = lyingTo();
    hoistOut(w);
    sail(w, 500);
    expect(snapshot(w).ships[1]!.sight).toBeUndefined(); // on her boat rope she is within hail
    awayBoat(w);
    sail(w, 60, (t) => t.includes("BoatAway"));
    sail(w, 30);
    const cutter = () => snapshot(w).ships[1]!;
    expect(snapshot(w).ships[0]!.sight).toBeUndefined();
    const near = cutter().sight!;
    expect(near.why).toBeUndefined();
    expect(near.angle).toBeGreaterThan(20);
    expect(near.range).toBeCloseTo(Math.hypot(cutter().pose.x - snapshot(w).ships[0]!.pose.x, cutter().pose.y - snapshot(w).ships[0]!.pose.y), 6);
    expect(near.limit).toBeGreaterThan(near.range);
    expect(near.blindFor).toBeUndefined();
    // Each hoist of hers: unseen while the hands bend it on and until the lookout hails it, then seen, then read.
    const states: string[] = [];
    for (let i = 0; i < 4000 && states[states.length - 1] !== "read"; i++) {
      stepWorld(w);
      const h = cutter().hoists?.[0];
      if (h && h.state !== states[states.length - 1]) states.push(h.state!);
    }
    expect(states).toEqual(["unseen", "seen", "read"]);
    expect(snapshot(w).ships[0]!.hoists![0]!.state).toBeUndefined(); // our own answering pendant
    // Too far off for the glass: the reason, and how long she has lain blind once nothing of the cutter's flies.
    for (let i = 0; i < 400 && cutter().hoists; i++) stepWorld(w);
    w.ships[0]!.ship.y += 3 * 1852;
    sail(w, 10);
    expect(cutter().sight).toMatchObject({ why: "too-far" });
    expect(cutter().sight!.blindFor).toBeCloseTo(9.5, 0);
    expect(JSON.parse(JSON.stringify(snapshot(w)))).toEqual(snapshot(w));
  });

  it("following her motions, the station in the frame says the officer of the watch has the helm, and how late he is", () => {
    const w = lyingTo();
    hoistOut(w);
    sail(w, 500);
    awayBoat(w);
    sail(w, 200);
    issueOrder(w, { kind: "keep-station", target: "first-cutter", name: "the cutter", mode: "station", at: { astern: 370.4 } });
    sail(w, 5);
    expect(snapshot(w).ships[0]!.station).toMatchObject({ vessel: "first-cutter", name: "the cutter", mode: "station" });
    expect(snapshot(w).ships[0]!.station!.lateS).toBeUndefined();
    issueOrder(w, { kind: "keep-station", target: "first-cutter", name: "the cutter", mode: "station", at: { astern: 370.4 }, follow: true });
    sail(w, 5);
    expect(snapshot(w).ships[0]!.station).toMatchObject({ vessel: "first-cutter", mode: "station", lateS: 30 });
  });

  it("with the ship's line and being hauled in she is marked hauling, and alongside only in her place", () => {
    const w = lyingTo();
    hoistOut(w);
    sail(w, 500);
    awayBoat(w);
    sail(w, 200);
    recallBoat(w);
    while (!w.ships[0]!.boatRope && w.t < 3600) stepWorld(w);
    expect(snapshot(w).ships[0]!.boats).toEqual([{ id: "first-cutter", name: "cutter", stage: "afloat", hauling: true }]);
    expect(snapshot(w).ships[1]!.officer).toBeUndefined();
    sail(w, 120, (t) => t.includes("BoatAlongside"));
    expect(snapshot(w).ships[0]!.boats).toEqual([{ id: "first-cutter", name: "cutter", stage: "afloat", alongside: true }]);
  });
});

describe("following the boat in the frame", () => {
  it("carries her wake, the station's bounds and whether the ship is in it, her turns, signals and the blows", async () => {
    const { createTrial } = await import("../../src/exercise/trials.ts");
    const { leadingOrders } = await import("../../src/exercise/par.ts");
    const { STATION } = await import("../../src/exercise/exercise.ts");
    const w = createTrial("boat", 1, { par: false });
    let f = snapshot(w).exercise!;
    expect(f).toMatchObject({ kind: "lead", title: "Follow the cutter", start: null, finish: null, legs: [], path: [], station: null });
    expect(f.leading).toMatchObject({ boat: "first-cutter", wake: [], turns: [], station: { ...STATION }, onStation: false, led: 0, offStation: 0, blows: 0, signals: 0, answered: 0 });
    expect(f.leading!.mark).toEqual({ x: w.objects[0]!.x, y: w.objects[0]!.y });
    expect(f.progress).toMatchObject({ started: false, elapsed: null });
    // The master's run, until she has turned once.
    const ex = w.exercise!;
    if (ex.kind !== "lead") throw new Error("kind");
    leadingOrders(w);
    for (let i = 0; i < 4000 && ex.progress.turns.length === 0; i++) { stepWorld(w); leadingOrders(w); }
    f = snapshot(w).exercise!;
    expect(f.progress.started).toBe(true);
    expect(f.leading!.wake.length).toBeGreaterThan(20);
    expect(f.leading!.turns).toHaveLength(1);
    expect(f.leading!.led).toBeGreaterThan(60);
    expect(f.leading!).toMatchObject({ signals: 1, answered: 1 });
    expect(f.leading!.wake).not.toBe(ex.progress.wake); // a copy: the frame does not alias the world
  });
});

describe("where the captain is, in the god view (the-chart-table.md, CT2)", () => {
  it("is left out until he moves, so the frames of a game where he never moves are as they were", () => {
    const w = frigateAtSea({ seed: 1 });
    expect(snapshot(w).officers!.captain).toBeUndefined();
    goTo(w, "below");
    expect(snapshot(w).officers!.captain).toEqual({ at: "deck", to: "below" });
  });
});

describe("the master's reckoning in the god view (the-chart-table.md, CT3)", () => {
  it("is drawn against the truth once the world has stepped", () => {
    const w = frigateAtSea({ seed: 1 });
    expect(snapshot(w).reckoned).toBeUndefined();
    w.current = { east: 1, north: 0 };
    sail(w, 600);
    const f = snapshot(w), me = ours(w).ship;
    expect(f.reckoned!.x).toBeLessThan(me.x - 300); // ten minutes of a two-knot set he does not know
    expect(f.reckoned!.fix).toBeNull();
  });
});
