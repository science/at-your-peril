/**
 * Offers that undid each other, or themselves (scripts/yes-man.ts, 2026-12-28): the captain here says yes to whatever he is asked, and
 * is not to be asked it again and again, nor led round in a ring.
 */
import { describe, expect, it } from "vitest";
import { knowTheFrenchIn } from "../support/briefed.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { norm180, norm360 } from "../../src/core/angles.ts";
import { CABLE, KNOT, NAUTICAL_MILE } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { showColours } from "../../src/orders/colours.ts";
import { ensureGuns } from "../../src/orders/guns.ts";
import { keepKnown } from "../../src/orders/known.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";

/** Half-second steps for so long, `each` before every one, yes said to every question of this kind; how many there were. */
function yesTo(s: Session, kind: string, seconds: number, each: () => void = () => {}): number {
  const w = s.clock.world;
  let asked = 0;
  for (let i = 0; i < seconds * 2; i++) {
    each();
    stepWorld(w);
    const q = w.officers.inquiry;
    if (q?.kind === kind) { asked++; execute(s, "yes"); } else if (q) execute(s, "no");
  }
  return asked;
}

describe("the convoy lost to sight", () => {
  /** The convoy last seen `off` degrees from the wind's eye, and not for an hour. */
  function lost(off: number): World {
    const w = createFirstCommand(1), us = ours(w), a = ((w.wind.meanDir + off) * Math.PI) / 180;
    for (const v of w.ships.slice(1)) Object.assign(v.ship, { x: us.ship.x + 2 * NAUTICAL_MILE * Math.sin(a), y: us.ship.y + 2 * NAUTICAL_MILE * Math.cos(a) });
    keepKnown(w, us);
    for (const v of w.ships.slice(1)) v.ship.x += 90 * NAUTICAL_MILE;
    w.t += 3700;
    return w;
  }
  it("to windward, he offers a course she can lie, and says why it is not the straight one", () => {
    const w = lost(10), s = createSession(w, { autoPause: "off" });
    for (let i = 0; i < 600 && w.officers.inquiry?.kind !== "convoy-lost"; i++) stepWorld(w);
    const q = w.officers.inquiry!, p = q.proposal as { kind: "steer"; heading: number };
    expect(q.kind).toBe("convoy-lost");
    expect(Math.abs(norm180(w.wind.meanDir - p.heading))).toBeGreaterThanOrEqual(ours(w).crew.weatherliness.closeHauledTwa - 1);
    expect(execute(s, "status").join("\n")).toBeTruthy();
  });
  it.each([10, 150])("last seen %i degrees off the wind, he is told yes and does not ask again within the half hour", (off) => {
    expect(yesTo(createSession(lost(off), { autoPause: "off" }), "convoy-lost", 1800)).toBe(1);
  });
  // The stranger's first play (docs/review/mission-1-newcomer.md): asked at 12:44, told yes, and asked again at 12:45 while the hands were wearing her to it.
  it.each([-90, 100, 150])("nor while the ship is wearing round to the course he was told (%i degrees off the wind)", (off) => {
    const w = lost(off), us = ours(w), away = norm360(w.wind.meanDir - Math.sign(off) * 70);
    us.ship.heading = away;
    issueOrder(w, { kind: "steer", heading: away });
    expect(yesTo(createSession(w, { autoPause: "off" }), "convoy-lost", 1800)).toBe(1);
  });
  it("and asks for no course that she is steering already", () => {
    const w = lost(150), us = ours(w), there = norm360(w.wind.meanDir + 150);
    us.ship.heading = there;
    issueOrder(w, { kind: "steer", heading: there });
    expect(yesTo(createSession(w, { autoPause: "off" }), "convoy-lost", 1800)).toBe(0);
  });
});

describe("an enemy under our stern", () => {
  /** At quarters on a reach, the Vigilante crossing our wake two cables astern, where a turn back to `base` would give her our stern again. */
  function raked() {
    const w = knowTheFrenchIn(createFirstCommand(1)), us = ours(w), base = Math.round(norm360(w.wind.meanDir + 100));
    showColours(us, "own");
    const her = w.ships.find((v) => v.id === "vigilante")!;
    for (const v of w.ships.slice(1)) if (v !== her) v.ship.x += 90 * NAUTICAL_MILE;
    Object.assign(us.ship, { heading: base, u: 5 * KNOT });
    issueOrder(w, { kind: "steer", heading: base });
    for (const v of [us, her]) { ensureGuns(v); beatToQuarters(w, v); v.quarters!.readyAt = w.t; }
    const a = (base * Math.PI) / 180;
    const follow = () => { Object.assign(her.ship, { x: us.ship.x - 2 * CABLE * Math.sin(a), y: us.ship.y - 2 * CABLE * Math.cos(a), heading: norm360(base + 90), u: 3 * KNOT, v: 0, r: 0 }); };
    follow();
    return { w, us, her, base, follow, s: createSession(w, { autoPause: "off" }) };
  }
  it("told yes once, the master keeps her abeam while she hangs there, and then comes back to the course", () => {
    const { us, her, base, follow, s } = raked();
    expect(yesTo(s, "rake-coming", 360, follow)).toBe(1);
    expect(Math.abs(Math.abs(norm180(us.ship.heading - base)) - 90)).toBeLessThan(25);
    her.ship.x += 90 * NAUTICAL_MILE;
    yesTo(s, "rake-coming", 120);
    expect(us.crew.helm.order).toMatchObject({ kind: "course", heading: base });
  });
  it.each([
    ["closing her", { kind: "keep-station", target: "vigilante", name: "the Vigilante", mode: "close", until: CABLE }],
    ["in chase of her", { kind: "chase", target: "vigilante", name: "the Vigilante", how: "pursue" }],
  ] as const)("%s, no turn holds, for the order brings her back under the fire: told yes he turns her once, says what comes of it, and does not ask again (first-command, seed 3: thirty yeses in an hour)", (_how, order) => {
    const { w, us, follow, s } = raked();
    issueOrder(w, order);
    let said = "", asked = 0, told = 0;
    for (let i = 0; i < 1200 * 2; i++) {
      follow();
      told += stepWorld(w).filter((e) => e.type === "Remark" && e.data!.kind === "rake-coming").length;
      const q = w.officers.inquiry;
      if (q?.kind === "rake-coming") { asked++; said += execute(s, "yes").join("\n"); } else if (q) execute(s, "no");
    }
    expect(asked).toBe(1);
    expect(said).toMatch(/^Mr Josiah Penhallow, master: Aye aye, sir: I'll steer [NESW]\w*(?: by [NESW])? for the minute, and then [^.]+ again\. If she rakes us again then, we'll have to take it, unless you give me a course\.$/);
    expect(told).toBeGreaterThanOrEqual(1); // he still says it
    expect(told).toBeLessThanOrEqual(4);
    // The order stands, and the captain may have the turn again by asking for it.
    expect(us.crew.station?.vessel ?? (us.order!.spec as { target?: string }).target).toBe("vigilante");
    for (let i = 0; i < 240 && !w.officers.findings.some((f) => f.kind === "rake-coming" && f.proposal); i++) { follow(); stepWorld(w); }
    expect(execute(s, "turn away from the fire").join("\n")).toMatch(/I'll steer .* for the minute/);
  });
  it.each([[undefined, 1], ["furet", 0]])("turning within a station from the rake of %s, he offers a turn from hers %i times: the one turn undid the other, to and fro between two escorts", (rake, times) => {
    const { w, us, base, follow, s } = raked();
    issueOrder(w, { kind: "keep-station", target: "vigilante", name: "the Vigilante", mode: "station", at: { bearing: -90, range: 2 * CABLE } });
    const turning = () => { follow(); us.crew.station!.dodge = { heading: base, began: w.t, until: w.t + 60, ...(rake ? { rake } : {}) }; };
    expect(yesTo(s, "rake-coming", 8, turning)).toBe(times);
  });
});
