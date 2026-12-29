/**
 * The night with the patrol lugger when the boat does not come back (docs/design/the-patrol-lugger.md, "A second
 * newcomer"): what our people cannot know they do not say, she is not left to drift in silence, the advice is for a
 * captain whose boat is away, and the night can always be ended.
 */
import { describe, expect, it } from "vitest";
import { patrolAtAnchor, patrolLevel } from "../../src/cli/patrol-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { keptWorld } from "../support/kept.ts";
import { CABLE, NAUTICAL_MILE } from "../../src/core/units.ts";
import { seawardCourse } from "../../src/orders/pilotage.ts";
import { inquiryWords } from "../../src/present/text.ts";
import { ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { errandBoat, partyOf } from "../../src/orders/landing.ts";
import { patrolStep } from "../../src/orders/patrol-aims.ts";
import { patrolOf, patrolVessel } from "../../src/orders/patrol.ts";
import { hoistOut } from "../../src/orders/boats.ts";
import { officerOf } from "../../src/orders/boat-officer.ts";
import { ANCHORS, dropAim, keepAim } from "../../src/orders/kept.ts";
import { landingStep } from "../../src/orders/landing-aims.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { sendToLand } from "../../src/orders/landing.ts";
import { describeEvent } from "../../src/present/text.ts";
import { taskAnswer } from "../../src/present/service-answers.ts";

const anchored = keptWorld(() => patrolAtAnchor(1));
const session = (w: World) => createSession(w, { scenario: "landing-patrol", seed: 1, autoPause: "off" });
function run(w: World, seconds: number, until: (es: GameEvent[]) => boolean = () => false): GameEvent[] {
  const all: GameEvent[] = [], end = w.t + seconds;
  while (w.t < end) {
    const es = stepWorld(w);
    all.push(...es);
    if (until(es)) break;
  }
  return all;
}
const said = (es: GameEvent[], what: string) => es.filter((e) => e.type === "NightPatrol" && e.data!.what === what);
/** The lugger kept out of it, lit, and far off. */
function luggerOff(w: World) {
  const v = patrolVessel(w)!, c = patrolOf(v)!;
  Object.assign(v.ship, { x: ours(w).ship.x + 12 * NAUTICAL_MILE });
  c.nextLook = Infinity;
  return v;
}

const berths = patrolLevel(1).patrol!.berths!;
/** A berth where the boat will look for the ship: `off` m to the eastward of her. */
function homeEast(w: World, off: number) {
  const o = errandBoat(w)!.officer as { night?: { home: { x: number; y: number } } }, me = ours(w).ship;
  o.night!.home = { x: me.x + off, y: me.y };
  w.patrol!.berths = [{ ...berths[1]!, x: me.x + off, y: me.y }];
}
/** The passengers sent in, and the boat well away from the ship. */
const away = keptWorld(() => {
  const w = anchored();
  luggerOff(w);
  hoistOut(w);
  run(w, 1800, (es) => es.some((e) => e.type === "BoatHoistedOut"));
  run(w, 1200, () => (w.lanterns![0]!.watch?.reported ?? 0) > 0);
  sendToLand(w, "land", "first-cutter", "passengers", "cove");
  run(w, 1500, () => officerOf(w)?.landing?.stage === "pulling");
  run(w, 420);
  return w;
});

describe("the boat taken where nobody aboard could see or hear it", () => {
  const taken = (seen: boolean) => {
    const w = away();
    luggerOff(w);
    w.patrol!.taken = { t: w.t, boat: errandBoat(w)!.id, laden: false, ...(seen ? { seen: true as const } : {}) };
    w.patrol!.roused = { t: w.t, by: "boat", soldiers: w.t + 2400, ...(seen ? {} : { unheard: true as const }) };
    return w;
  };
  it("is not told by the aim, nor is the coast's being up", () => {
    expect(patrolStep(taken(false))!.aim).toMatch(/be where the boat can find you/);
    expect(patrolStep(taken(true))!.aim).toMatch(/^The boat is taken/);
  });
  it("known, it is said in words that hold together", () => {
    expect(taskAnswer(taken(true))).toMatch(/The boat is taken, sir\. Get the ship clear of the land before daylight\./);
    expect(taskAnswer(taken(true))).not.toMatch(/We're to the boat/);
  });
  it("long overdue, he asks to stand in and look for her", () => {
    const w = taken(false), o = errandBoat(w)!.officer!;
    Object.assign(o, { due: w.t - 7200, overdueAt: w.t - 7200 });
    expect(patrolStep(w)!.remind).toMatch(/long overdue, sir, and no sign of her\. Shall we stand in closer/);
  });
});

describe("the order he asks for, already in hand (a captain who does as he is told, 2026-12-28)", () => {
  const overdue = () => { const w = away(); luggerOff(w); Object.assign(errandBoat(w)!.officer!, { due: w.t - 7200, overdueAt: w.t - 7200 }); return w; };
  const closer = { kind: "make-for" as const, target: "cove", name: "the cove" };
  it("the anchor coming up for it, or she standing in already, he does not ask for it again", () => {
    const w = overdue(), me = ours(w);
    expect(landingStep(w)!.remind).toMatch(/Shall we stand in closer/);
    me.afterWeigh = [closer];
    expect(landingStep(w)!.remind).toBeUndefined(); expect(landingStep(w)!.aim).toMatch(/^Wait for the cutter/);
    delete me.afterWeigh; keepAim(w, { about: ANCHORS, want: "weigh", heading: 0, then: [closer], owner: "master" });
    expect(landingStep(w)!.remind).toBeUndefined();
    dropAim(w, ANCHORS); me.afterWeigh = [{ kind: "steer", heading: 0 }]; // weighing for something else
    expect(landingStep(w)!.remind).toMatch(/Shall we stand in closer/);
    delete me.afterWeigh; issueOrder(w, closer as never);
    expect(landingStep(w)!.remind).toBeUndefined();
  });
  it("nor does he say there is no sign of her when she is in sight", () => {
    const w = overdue(), b = errandBoat(w)!, me = ours(w).ship;
    Object.assign(b.ship, { x: me.x + 60, y: me.y });
    expect(landingStep(w)).toEqual({ aim: "Wait for the cutter to come back from the cove: she is in sight." });
  });
});

describe("daybreak, and the boat not back", () => {
  const day = (where: "ashore" | "boat") => {
    const w = away(), p = partyOf(w, w.service!.party)!;
    luggerOff(w);
    Object.assign(p, where === "ashore" ? { where, place: w.service!.place } : { where });
    Object.assign(errandBoat(w)!.officer!, { wrecked: w.t, due: w.t - 7200, overdueAt: w.t - 7200 });
    w.sky = { ...w.sky!, dark: false };
    const e = run(w, 2).find((x) => x.type === "ServiceEnded")!;
    return { w, said: describeEvent(e, w)! };
  };
  it("he does not know whether they were landed, and does not say it", () => {
    for (const where of ["ashore", "boat"] as const) {
      const { said } = day(where);
      expect(said, where).toMatch(/Day's breaking, sir, and the boat is not back\. The passengers went in her, and we've no word of them\.$/);
    }
  });
  it("standing out to sea ends the night, though no land is near", () => {
    const { w } = day("ashore"), s = session(w), me = ours(w).ship;
    // Ten miles off: farther than he looks for land to stand off from.
    me.y += 12 * NAUTICAL_MILE;
    if (w.reckoned) w.reckoned.y += 12 * NAUTICAL_MILE;
    expect(seawardCourse(w, ours(w))).toBeNull();
    const first = execute(s, "stand out to sea").join("\n");
    expect(first).not.toMatch(/no land near us/);
    expect(first).toMatch(/Shall we leave her\?/);
    const then = execute(s, "stand out to sea").join("\n");
    expect(then).toMatch(/The night is over: the passengers went in the boat, and the cutter is not back/);
    expect(s.dayEnded).toBe(true);
  });
});

describe("carried off the place where the boat will look for us", () => {
  it("is said again a mile off, with what would serve, and stops the clock", () => {
    const w = away();
    luggerOff(w);
    homeEast(w, 4 * CABLE);
    const first = said(run(w, 2), "shifted");
    expect(first).toHaveLength(1);
    expect(first[0]!.data!.stop).toBeUndefined();
    homeEast(w, 1.1 * NAUTICAL_MILE);
    const again = said(run(w, 2), "set-off");
    expect(again).toHaveLength(1);
    expect(again[0]!.data!.stop).toBe(true);
    expect(describeEvent(again[0]!, w)).toMatch(/We're a mile off the place where we put the .* in the water, sir: it bears east.*She'll not find us here\. Shall we work back to it\? \(make for the .* berth\)$/);
    expect(said(run(w, 60), "set-off")).toHaveLength(0);
    homeEast(w, 2.2 * NAUTICAL_MILE);
    expect(said(run(w, 2), "set-off")).toHaveLength(1);
  });
  it("the master does not say that he works her back, when he lets her lie for the boat", () => {
    const w = away(), berth = berths[1]!;
    luggerOff(w);
    ours(w).crew.moored = undefined;
    w.keepOff = { spec: { kind: "make-for", target: berth.id, name: berth.name } as never, x: ours(w).ship.x, y: ours(w).ship.y, holds: true };
    const s = session(w);
    expect(execute(s, "what are your intentions?").join(" ")).toMatch(/let her lie as she is while there's the boat to wait for/);
  });
});

describe("what would you advise, with the boat away", () => {
  it("is never to stand in until we have their light", () => {
    const w = away();
    luggerOff(w);
    w.lanterns![0]!.answered = undefined;
    const got = execute(session(w), "what would you advise?").join(" ");
    expect(got).not.toMatch(/until we have their light/);
    expect(got).toMatch(/I'd lie where we are, sir, and dark: this is where she'll look for us\./);
  });
  it("off the place where she will look for us, it is to work back to it", () => {
    const w = away();
    luggerOff(w);
    w.lanterns![0]!.answered = undefined;
    homeEast(w, NAUTICAL_MILE);
    expect(execute(session(w), "what would you advise?").join(" ")).toMatch(/I'd work back to where we put the .* in the water, sir: it bears east.*\(make for the .* berth\)/);
  });
  it("with their light seen and not answered, it is about the answer", () => {
    const w = anchored(), l = w.lanterns![0]!;
    luggerOff(w);
    Object.assign(l, { from: w.t - 60, watch: { reported: w.t, bearing: 180, at: w.t } });
    const got = execute(session(w), "what would you advise?").join(" ");
    expect(got).not.toMatch(/until we have their light/);
    expect(got).toMatch(/answer with one light/);
  });
});

describe("the lugger, spoken of", () => {
  it("not yet seen, she is the lugger, and not a name nobody has told him", () => {
    const w = anchored();
    luggerOff(w);
    const got = execute(session(w), "where is the lugger?").join(" ");
    expect(got).toMatch(/The lugger is not in sight, sir/);
  });
  it("lost sight of hours ago, she is not reckoned to a place thirty miles off", () => {
    const w = anchored(), v = patrolVessel(w)!;
    patrolOf(v)!.nextLook = Infinity;
    Object.assign(v.ship, { x: ours(w).ship.x - 1500, y: ours(w).ship.y + 900, heading: 90 });
    run(w, 240);
    luggerOff(w);
    v.lights = "darkened";
    run(w, 120);
    expect(execute(session(w), "where is the lugger?").join(" ")).toMatch(/On the course and speed I had for her/);
    run(w, 1900);
    const late = execute(session(w), "where is the lugger?").join(" ");
    expect(late).toMatch(/last seen bearing/);
    expect(late).not.toMatch(/On the course and speed I had for her/);
  });
  it("'will the lugger see us?' is answered by how far she can make us out", () => {
    const w = anchored();
    luggerOff(w);
    for (const ask of ["will the lugger see us?", "can the lugger see us?"]) {
      expect(execute(session(w), ask).join(" "), ask).toMatch(/The lugger might make us out at about .* under sail, or .* with the sails furled/);
    }
  });
});

describe("at an anchor in a tide", () => {
  it("the way past her is the tide's, and he does not speak of waiting for the way to come off her", () => {
    const q = (tide: boolean) => inquiryWords({ kind: "hook-on-with-way", facts: { way: "1.50", ...(tide ? { tide: "yes" } : {}) }, proposal: { kind: "hook-on", boat: "first-cutter", when: "way-off" } } as never, anchored());
    expect(q(true)).toMatch(/The tide's running past us at .*, sir: .* Shall I wait until it eases\?$/);
    expect(q(false)).toMatch(/of way on, sir: .* Shall I wait until the way is off her\?$/);
  });
});
