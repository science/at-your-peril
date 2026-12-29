/** The patrol lugger as the captain's page has her by night (the-patrol-lugger.md; all-on-the-page.md, P6): named once the watch has said who she is, her two lights, and her signals drawn as they are told. */
import { describe, expect, it } from "vitest";
import { patrolAtAnchor } from "../../src/cli/patrol-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { patrolOf, patrolVessel } from "../../src/orders/patrol.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { levelAim } from "../../src/orders/level-orders.ts";
import { captainFrame } from "../../src/present/captain-frame.ts";
import { createShow } from "../../tools/deck/src/night-signals.ts";
import { keptGame } from "../support/kept.ts";

const until = (w: World, done: () => boolean, most = 20_000) => { for (let i = 0; i < most && !done(); i++) stepWorld(w); expect(done()).toBe(true); };
const night = keptGame(() => createSession(patrolAtAnchor(9), { scenario: "landing-patrol", seed: 9, autoPause: "off" }), () => "");
/** The lugger set down to seaward of us and standing for us, as in patrol-demo.test.ts, until `done`. */
function comesDown(done: (w: World) => boolean): World {
  const w = night().s.clock.world, me = ours(w).ship, v = patrolVessel(w)!;
  Object.assign(v.ship, { x: me.x - 900, y: me.y + 500, heading: 90 });
  Object.assign(patrolOf(v)!, { phase: "beat", nextLook: 0, leg: { side: 1, to: 5000, off: 1200, lookIn: false } });
  w.lanterns = [];
  ours(w).lights = "shown";
  until(w, () => done(w));
  return w;
}
const hers = (w: World) => captainFrame(w).things.find((t) => t.id === w.patrol!.id);

describe("the patrol lugger in the captain's frame", () => {
  it("is a light until the watch says who she is, and then the lugger, with her two lights one over the other", () => {
    const w = night().s.clock.world;
    until(w, () => !!hers(w) && !w.patrol!.watch?.told);
    expect(hers(w)!.name).toBe("a light");
    until(w, () => !!w.patrol!.watch?.told);
    expect(hers(w)!.name).toBe("the lugger");
    expect(captainFrame(w).night!.lamps).toEqual({ [w.patrol!.id]: "two" });
    expect(captainFrame(w).night!.slate).toBeUndefined(); // the midshipman's slate is the fleet's
  });
  it("her challenge is seen as it is told: a light once, and twice, and once again", () => {
    const w = comesDown((x) => x.patrol!.challenge?.how === "lights"), f = captainFrame(w).night!.flashes;
    expect(f.map((x) => x.what)).toEqual(["light", "light", "light", "light"]);
    const show = createShow(), at = show.note(f, 0).map((x) => x.at), gap = at.slice(1).map((x, i) => x - at[i]!);
    expect(gap[0]).toBeGreaterThan(gap[1]!); expect(gap[2]).toBeGreaterThan(gap[1]!);
    expect(show.named(at.at(-1)!).map((x) => x.words)).toEqual(["A light, once, twice and once again"]);
  });
  it("the alarm is a gun, a blue light and two rockets", () => {
    const w = comesDown((x) => !!x.patrol!.roused);
    expect(captainFrame(w).night!.flashes.filter((x) => x.what !== "light").map((x) => x.what)).toEqual(["gun", "blue", "rocket", "rocket"]);
  });
  it("our boat's lantern, looking for us, is seen where it is shown", () => {
    const w = night().s.clock.world, me = ours(w).ship;
    w.patrol!.shown.push({ t: w.t, count: 1, x: me.x + 300, y: me.y - 400, height: 2, from: "boat" });
    expect(captainFrame(w).night!.flashes).toMatchObject([{ what: "light", said: "A lantern, low on the water", dx: 300, dy: -400 }]);
  });
});

describe("the aim, as true at the moment the clock stops as after it", () => {
  it("is to satisfy her while she waits for an answer, and not to keep unseen", () => {
    const w = comesDown((x) => x.patrol!.challenge?.how === "lights");
    expect(levelAim(w)).toMatch(/^Satisfy the lugger/);
  });
  it("the passengers sent, he is no longer told to send them", () => {
    const { s } = night(), w = s.clock.world;
    s.clock.autoPause = "normal";
    for (let i = 0; i < 8 && !w.lanterns![0]!.watch?.reported; i++) execute(s, "next");
    execute(s, "answer with one light"); execute(s, "land the passengers at the cove");
    let said = "";
    for (let i = 0; i < 6 && !/Mr Lisle is taking the passengers into her/.test(said); i++) said = execute(s, "next").join("\n");
    expect(said).toMatch(/Mr Lisle is taking the passengers into her/);
    expect(levelAim(w)).toMatch(/^Keep the ship unseen/);
  });
});
