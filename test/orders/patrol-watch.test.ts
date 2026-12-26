/**
 * What our people say of the patrol lugger as she comes back, and when they are asked (docs/design/the-patrol-lugger.md,
 * "A newcomer's four faults"): from what the deck can see of her, by night, and one range for her whoever is asked.
 */
import { describe, expect, it } from "vitest";
import { patrolAtAnchor, patrolLevel } from "../../src/cli/patrol-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { keptWorld } from "../support/kept.ts";
import { CABLE, NAUTICAL_MILE } from "../../src/core/units.ts";
import { ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { patrolOf, patrolVessel } from "../../src/orders/patrol.ts";
import { partyOf } from "../../src/orders/landing.ts";
import { judgedRange } from "../../src/orders/clarity.ts";
import { captainFrame } from "../../src/present/captain-frame.ts";
import { describeEvent } from "../../src/present/text.ts";

const anchored = keptWorld(() => patrolAtAnchor(1)), dusk = keptWorld(() => patrolLevel(1, { wind: { from: 230, kn: 9 }, overcast: false }));

function run(w: World, seconds: number, until: (es: GameEvent[]) => boolean = () => false): GameEvent[] {
  const all: GameEvent[] = [], end = w.t + seconds;
  while (w.t < end) {
    const es = stepWorld(w);
    all.push(...es);
    if (until(es)) break;
  }
  return all;
}
const said = (es: GameEvent[], what: string) => es.find((e) => e.type === "NightPatrol" && e.data!.what === what);
const described = (es: GameEvent[], what: string, w: World) => describeEvent(said(es, what)!, w);
/** The lugger so far east and north of us, standing on a course that her commander will not change. */
function lugger(w: World, dx: number, dy: number, heading: number) {
  const v = patrolVessel(w)!, me = ours(w).ship;
  w.lanterns = [];
  Object.assign(v.ship, { x: me.x + dx, y: me.y + dy, heading });
  patrolOf(v)!.nextLook = Infinity;
  v.crew.helm.order = { kind: "course", heading };
  return v;
}
const session = (w: World) => createSession(w, { scenario: "landing-patrol", seed: 1, autoPause: "off" });

describe("the lugger turning back", () => {
  it("is said once her new course is steady, though she does not point straight at us, and stops the clock", () => {
    const w = anchored(), v = lugger(w, -1000, 900, 270);
    run(w, 90);
    v.crew.helm.order = { kind: "course", heading: 90 };
    const es = run(w, 400, (x) => !!said(x, "turned")), e = said(es, "turned")!;
    expect(e).toBeDefined();
    expect(said(es, "altered")).toBeUndefined();
    expect(e.data!.stop).toBe(true);
    expect(describeEvent(e, w)).toMatch(/The lugger has turned back, sir, .*: she's standing to the eastward, and coming our way\. .* off, by guess\.$/);
    // How near she will pass is judged afresh after it.
    expect(said(run(w, 400), "passing")).toBeDefined();
  });
  it("away from us is said, and does not stop the clock; a ship that holds her course is not said to have turned", () => {
    const w = anchored(), v = lugger(w, -2200, 900, 90);
    expect(said(run(w, 120), "turned")).toBeUndefined();
    v.crew.helm.order = { kind: "course", heading: 270 };
    const e = said(run(w, 400, (x) => !!said(x, "turned")), "turned")!;
    expect(e.data!.stop).toBe(false);
    expect(describeEvent(e, w)).toMatch(/The lugger has turned, sir, .*: she's standing to the westward, and away from us\./);
  });
  it("her head held on us is said at once, and its sweeping past us as she turns is not", () => {
    const w = anchored(), v = lugger(w, -1000, 900, 270);
    run(w, 90);
    v.crew.helm.order = { kind: "course", heading: 130 };
    expect(described(run(w, 200), "altered", w)).toMatch(/heading straight for us/);
  });
  it("gone by, she is not said to be about to pass us, for our swinging at our anchor", () => {
    const w = anchored(), v = lugger(w, -900, 900, 90);
    const es = run(w, 1500, (x) => !!said(x, "by"));
    expect(said(es, "by")).toBeDefined();
    const me = ours(w).ship, dx = v.ship.x - me.x, dy = v.ship.y - me.y;
    // Her head put a little inward, so that she would be nearest in three minutes or so.
    v.crew.helm.order = { kind: "course", heading: (Math.atan2(dx, dy) * 180) / Math.PI + 113 };
    const after = run(w, 240);
    expect(said(after, "passing")).toBeUndefined();
    expect(said(after, "by")).toBeUndefined();
  });
  it("is not said of what the deck cannot see", () => {
    const w = anchored(), v = lugger(w, -1500, 900, 270);
    run(w, 90);
    v.lights = "darkened";
    v.crew.helm.order = { kind: "course", heading: 90 };
    expect(said(run(w, 200), "turned")).toBeUndefined();
  });
});

describe("what would you advise, with the lugger coming at us", () => {
  const ask = (w: World) => execute(session(w), "what would you advise?").join(" ");
  it("under way in the road of a lugger that has not seen us: out of it, by a course she can lie", () => {
    const w = dusk();
    lugger(w, -1800, 100, 90);
    run(w, 60);
    const said = ask(w);
    expect(said).not.toMatch(/berths/);
    expect(said).toMatch(/I'd get out of her road.*\(steer [a-z -]+\)/);
    const point = said.match(/\(steer ([a-z -]+)\)/)![1]!;
    expect(execute(session(w), `steer ${point}`).join(" ")).toMatch(/aye aye/i);
  });
  it("dark and coming for us, she has seen us: not to run, but to lie to and have an answer ready", () => {
    const w = dusk(), v = lugger(w, -650, 100, 90);
    v.lights = "darkened";
    run(w, 45);
    ours(w).ship.u = 3; // with way on
    expect(ask(w)).toMatch(/if we run she'll know us.*\(heave to\)/);
  });
  it("her challenge, and her hail, are answered for what they are", () => {
    const w = anchored();
    lugger(w, -500, 100, 90);
    run(w, 40);
    w.patrol!.challenge = { t: w.t, how: "lights" };
    expect(ask(w)).toMatch(/\(show two lights\)/);
    w.patrol!.challenge = { t: w.t, how: "hail" };
    expect(ask(w)).toMatch(/count.*\(hail her in French\)/);
  });
  it("lying at an anchor", () => {
    const w = anchored();
    lugger(w, -2500, 60, 90);
    run(w, 60);
    expect(ask(w)).toMatch(/\(slip the cable\)/);
  });
  it("standing away from us, she leaves the choice of berth as the advice", () => {
    const w = dusk();
    lugger(w, -1500, 700, 270);
    run(w, 60);
    expect(ask(w)).toMatch(/There are three berths/);
  });
});

describe("the lugger's range", () => {
  it("is one guess, whoever is asked and wherever it is shown", () => {
    const w = anchored(), v = lugger(w, -700, 500, 90);
    const e = said(run(w, 60, (x) => !!said(x, "sighted")), "sighted")!, range = Number(e.data!.range);
    const guess = w.patrol!.watch!.sight!.guess, r = Math.hypot(v.ship.x - ours(w).ship.x, v.ship.y - ours(w).ship.y);
    expect(range).toBeCloseTo(Math.round((r * guess) / CABLE) / 10, 5);
    expect(judgedRange(w, ours(w), v.id)).toBe(range);
    expect(captainFrame(w).things.find((x) => x.id === v.id)!.range).toBe(range);
    // By her own people's eyes we are where we are.
    expect(judgedRange(w, v, ours(w).id) ?? r / NAUTICAL_MILE).toBeCloseTo(r / NAUTICAL_MILE, 1);
  });
});

describe("the end of a night on which she spoke us", () => {
  function ended(w: World): string {
    const p = partyOf(w, w.service!.party)!;
    Object.assign(p, { where: "ashore", place: w.service!.place });
    const e = run(w, 5).find((x) => x.type === "ServiceEnded")!;
    return describeEvent(e, w)!;
  }
  it("says what happened, and not that they were landed unseen", () => {
    const w = anchored();
    w.patrol!.watch = { met: w.t };
    patrolOf(patrolVessel(w)!)!.satisfied = true;
    expect(ended(w)).toMatch(/the boat is back: landed, and the coast is quiet\. The lugger stopped us, and took our answer\.$/);
    const lost = anchored();
    lost.patrol!.watch = { met: lost.t };
    expect(ended(lost)).toMatch(/The lugger challenged us, and lost us before she had an answer\.$/);
  });
  it("landed unseen, when she never did", () => expect(ended(anchored())).toMatch(/landed unseen/));
});
