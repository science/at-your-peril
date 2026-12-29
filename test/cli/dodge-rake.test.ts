/**
 * Ticket T20 (b), the playtest's seed 1 (09:38): the master's offer "She'll cross our bow within the minute, sir,
 * and rake us. Shall we alter course six points to larboard?" answered yes got "I leave off closing Vigilante: you
 * have the ship, sir." The turn is a step within the close order: he steers it for the minute, then takes up the
 * station again. With no station in force it is the captain's helm, as before.
 */
import { knowTheFrenchIn } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { CABLE, KNOT, NAUTICAL_MILE } from "../../src/core/units.ts";
import { TRIM_GROUPS } from "../../src/ship/types.ts";
import { norm180 } from "../../src/core/angles.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { showColours } from "../../src/orders/colours.ts";
import { issueOrder, issueOrders } from "../../src/orders/orders.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";

function scene(): World {
  const w = knowTheFrenchIn(createFirstCommand(1));
  showColours(ours(w), "own");
  for (const v of w.ships.slice(1)) v.ship.x += 60 * NAUTICAL_MILE;
  const me = ours(w).ship, v = w.ships.find((x) => x.id === "vigilante")!, at = bodyToWorld(me, 6 * CABLE, 2 * CABLE);
  Object.assign(v.ship, { x: at.x, y: at.y, heading: me.heading, u: 1 });
  for (const x of w.ships) delete x.known;
  for (let i = 0; i < 12; i++) stepWorld(w);
  return w;
}
/** The master's offer to dodge a rake, as the officers put it (lieutenant.ts, rakeComing): a turn to `heading`. */
function offer(w: World, heading: number): void {
  w.officers.inquiry = {
    kind: "rake-coming", role: "master", nature: "danger", matter: "vigilante", at: w.t,
    facts: { name: "Vigilante", rake: "bow", now: "no", alter: "six points to larboard" },
    proposal: { kind: "steer", heading },
  } as never;
}
const run = (w: World, s: number) => { for (let i = 0; i < s * 2; i++) stepWorld(w); };

describe("yes to the master's offer to dodge a rake (ticket T20 b)", () => {
  it("closing her, he turns for the minute and then takes up the station again", () => {
    const w = scene();
    const s = createSession(w, { autoPause: "off" });
    issueOrder(w, { kind: "keep-station", target: "vigilante", name: "Vigilante", mode: "close", until: 2 * CABLE, engage: true });
    run(w, 5);
    const away = Math.round((ours(w).ship.heading + 315) % 360); // four points to larboard
    offer(w, away);
    const said = execute(s, "yes").join("\n");
    expect(said).not.toMatch(/you have the ship/);
    expect(said).toMatch(/Vigilante/);
    expect(ours(w).crew.station).toMatchObject({ vessel: "vigilante", engage: true });
    run(w, 50);
    expect(Math.abs(norm180(ours(w).ship.heading - away))).toBeLessThan(15);
    run(w, 60);
    expect(ours(w).crew.station).toMatchObject({ vessel: "vigilante" });
    expect(ours(w).crew.station?.dodge).toBeUndefined();
  });

  it("with little way on her, her sails eased to keep his station, he fills them to turn; with way enough he leaves them (T222)", () => {
    // Left eased, a frigate at under two knots lay with her stern to the enemy's broadside for three such turns and was beaten.
    for (const [kn, filled] of [[1.7, true], [6, false]] as const) {
      const w = scene(), me = ours(w);
      const s = createSession(w, { autoPause: "off" });
      issueOrder(w, { kind: "keep-station", target: "vigilante", name: "Vigilante", mode: "close", until: 2 * CABLE, engage: true });
      run(w, 5);
      for (const g of TRIM_GROUPS) Object.assign(me.ship.trim[g], { mode: "eased", ease: 0.95 });
      me.ship.u = kn * KNOT;
      offer(w, Math.round((me.ship.heading + 270) % 360));
      execute(s, "yes");
      run(w, 5);
      expect(TRIM_GROUPS.every((g) => me.ship.trim[g].mode === (filled ? "auto" : "eased")), `${kn} knots`).toBe(true);
    }
  });

  it.each([
    ["closing her", { kind: "keep-station", target: "vigilante", name: "Vigilante", mode: "close", until: 2 * CABLE, engage: true }],
    ["chasing her", { kind: "chase", target: "vigilante", name: "Vigilante", how: "pursue" }],
  ] as const)("%s with little way on her, slow to come round, she is brought round before he goes back to it, though it takes more than the minute (working up's sham fight, 08:50)", (_how, order) => {
    const w = scene(), me = ours(w), s = createSession(w, { autoPause: "off" });
    issueOrder(w, order);
    run(w, 5);
    me.ship.u = 1.2 * KNOT;
    const away = Math.round((me.ship.heading + 255) % 360), from = w.t;
    offer(w, away);
    w.officers.inquiry!.proposal = { kind: "steer", heading: away, rake: "vigilante" };
    execute(s, "yes");
    let nearest = 180;
    const turning = () => !!me.crew.station?.dodge || me.order?.spec.kind === "steer";
    expect(turning()).toBe(true);
    while (turning() && w.t < from + 600) { stepWorld(w); nearest = Math.min(nearest, Math.abs(norm180(me.ship.heading - away))); }
    expect(nearest).toBeLessThan(25);
    expect(w.t - from).toBeGreaterThan(60);
    expect(w.t - from).toBeLessThanOrEqual(241);
  });

  it("hove to, with nothing else in hand, he turns for the minute and heaves her to again (T83, career-peer-1 09:43)", () => {
    const w = scene();
    const s = createSession(w, { autoPause: "off" });
    issueOrder(w, { kind: "heave-to" });
    run(w, 240);
    const away = Math.round((w.wind.meanDir + 120) % 360);
    offer(w, away);
    expect(execute(s, "yes").join("\n")).toMatch(/till she's past raking us, and then heave her to again/);
    run(w, 40);
    expect(ours(w).crew.helm.order).toMatchObject({ kind: "course", heading: away });
    run(w, 300);
    expect(ours(w).crew.manoeuvre?.kind).toBe("heave-to");
  });

  it("steering already as he would turn her, he keeps the enemy abeam, and does not 'steer E, and then come back to E' (scripts/yes-man.ts, 2026-12-28)", () => {
    const w = scene(), s = createSession(w, { autoPause: "off" }), course = Math.round(ours(w).ship.heading);
    issueOrder(w, { kind: "steer", heading: course });
    run(w, 30);
    offer(w, course);
    expect(execute(s, "yes").join("\n")).toMatch(/I'll keep her abeam till she's past raking us, and then steer/);
  });

  it("steering a course of his own, he comes back to it after the minute", () => {
    const w = scene();
    const s = createSession(w, { autoPause: "off" });
    const course = Math.round(ours(w).ship.heading);
    issueOrder(w, { kind: "steer", heading: course });
    run(w, 30);
    const away = Math.round((course + 315) % 360);
    offer(w, away);
    expect(execute(s, "yes").join("\n")).toMatch(/till she's past raking us, and then come back to/);
    run(w, 30);
    expect(ours(w).crew.helm.order).toMatchObject({ kind: "course", heading: away });
    run(w, 60);
    expect(ours(w).crew.helm.order).toMatchObject({ kind: "course", heading: course });
  });

  it("standing out to sea, he stands out again after the minute, and after a second turn within it (the page's play of called on deck, 2026-12-28)", () => {
    const w = scene();
    const s = createSession(w, { autoPause: "off" });
    const course = Math.round(ours(w).ship.heading);
    issueOrder(w, { kind: "steer", heading: course, distanceNm: 3, seaward: true });
    run(w, 30);
    for (const by of [315, 60]) {
      offer(w, Math.round((course + by) % 360));
      expect(execute(s, "yes").join("\n")).toMatch(/till she's past raking us, and then stand out to sea again\./);
      run(w, 20);
    }
    run(w, 60);
    expect(ours(w).order?.spec).toMatchObject({ kind: "steer", heading: course, seaward: true });
  });

  it("closing another vessel, he names the order he goes back to, not the raking ship (T83, career-parson-1 09:55)", () => {
    const w = scene();
    const s = createSession(w, { autoPause: "off" });
    const mj = w.ships.find((x) => x.id === "marie-jeanne")!, at = bodyToWorld(ours(w).ship, 8 * CABLE, -2 * CABLE);
    Object.assign(mj.ship, { x: at.x, y: at.y });
    for (let i = 0; i < 300; i++) stepWorld(w); // in our book (by her rig, at this range)
    issueOrder(w, { kind: "keep-station", target: "marie-jeanne", name: "Marie-Jeanne", mode: "close", until: CABLE });
    run(w, 5);
    offer(w, Math.round((ours(w).ship.heading + 315) % 360));
    expect(execute(s, "yes").join("\n")).toMatch(/for the minute, and then close (?!Vigilante)[^.]+ again\./);
  });

  it("chasing her, he turns for the minute and takes up the chase again (the agent's UAT, 2026-12-19: 'The helm is yours')", () => {
    const w = scene();
    const s = createSession(w, { autoPause: "off" });
    issueOrder(w, { kind: "chase", target: "vigilante", name: "Vigilante", how: "pursue" });
    run(w, 5);
    const away = Math.round((ours(w).ship.heading + 315) % 360);
    offer(w, away);
    const said = execute(s, "yes").join("\n");
    expect(said).toMatch(/for the minute, and then take up the chase again\./);
    run(w, 30);
    expect(ours(w).crew.helm.order).toMatchObject({ kind: "course", heading: away });
    run(w, 60);
    expect(ours(w).order?.spec).toMatchObject({ kind: "chase", target: "vigilante" });
  });

  it("in the middle of a yaw, the turn comes back to what the yaw would have, not to the yaw's heading (the agent's UAT, 2026-12-19: 'steer ENE for the minute, and then come back to ENE')", () => {
    const w = scene();
    const s = createSession(w, { autoPause: "off" });
    const chase = { kind: "chase" as const, target: "vigilante", name: "Vigilante", how: "pursue" as const };
    issueOrder(w, chase);
    run(w, 5);
    const yawTo = Math.round((ours(w).ship.heading + 90) % 360);
    issueOrders(w, [{ kind: "steer", heading: yawTo, forS: 120 }, chase]);
    ours(w).yaw = { target: "vigilante", side: "larboard", guns: [], fired: [], from: w.t, conned: false, back: { spec: chase, words: "take up the chase again" } };
    run(w, 2);
    const away = Math.round((yawTo + 45) % 360);
    offer(w, away);
    const said = execute(s, "yes").join("\n");
    expect(said).toMatch(/for the minute, and then take up the chase again\./);
    expect(ours(w).yaw).toBeUndefined();
    run(w, 90);
    expect(ours(w).order?.spec).toMatchObject({ kind: "chase", target: "vigilante" });
  });

  it("with no station in force, it is the captain's helm", () => {
    const w = scene();
    const s = createSession(w, { autoPause: "off" });
    const away = Math.round((ours(w).ship.heading + 270) % 360);
    offer(w, away);
    execute(s, "yes");
    expect(ours(w).crew.station).toBeNull();
    expect(ours(w).crew.helm.order).toMatchObject({ kind: "course", heading: away });
  });
});
