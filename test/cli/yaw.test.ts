/**
 * Yawing to fire (T97, the user's decision 2026-12-18; docs/review/vigilante-fight-analysis.md, "Ranging up from his
 * quarter"): chasing an enemy who lies forward of her broadside, a period captain yawed to bring it to bear, fired,
 * and came back to his course, losing ground by it (the Endymion on the President's quarter, Roosevelt ch. VIII).
 * "Yaw" has the master turn her until the enemy lies abeam, the guns firing as they bear, and put the helm over for her
 * course again as soon as they have fired (the user, 2026-12-18: "90 seconds would likely lose all the ground gained in
 * a chase"); held no more than YAW_HOLD_S after she comes abeam, when he says why he brought her back.
 */
import { describe, expect, it } from "vitest";
import { carryOutDeck } from "../../src/cli/deck.ts";
import { norm180 } from "../../src/core/angles.ts";
import { relativeBearing } from "../../src/core/relative.ts";
import { CABLE } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { captainOf } from "../../src/orders/captain.ts";
import { runOut } from "../../src/orders/guns.ts";
import { issueOrder, issueOrders } from "../../src/orders/orders.ts";
import { beatToQuarters, CLEAR_FOR_ACTION } from "../../src/orders/quarters.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { YAW_HOLD_S } from "../../src/orders/yaw.ts";
import { describeEvent } from "../../src/present/text.ts";
import { gunsOf } from "../../src/orders/guns.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";

const run = (w: World, s: number) => { const out: GameEvent[] = []; for (const end = w.t + s; w.t < end;) out.push(...stepWorld(w)); return out; };

/** The Pelican at quarters, run out, steering north with the wind on her quarter; the Vigilante idle `off` degrees on her starboard bow. */
function ahead(off: number, cables = 1.5): World {
  const w = createFirstCommand(1);
  for (const v of w.ships.slice(1)) if (v.id !== "vigilante") v.ship.x += 100_000;
  const us = ours(w), vig = w.ships.find((v) => v.id === "vigilante")!;
  w.convoy!.vessels.find((x) => x.id === "vigilante")!.believes = "enemy";
  captainOf(vig)!.fighting = false;
  us.colours = "british";
  beatToQuarters(w);
  run(w, CLEAR_FOR_ACTION + 1);
  issueOrder(w, { kind: "steer", heading: 0 });
  run(w, 60);
  const r = cables * CABLE, a = (off * Math.PI) / 180;
  const at = bodyToWorld(us.ship, r * Math.cos(a), r * Math.sin(a));
  Object.assign(vig.ship, { x: at.x, y: at.y, heading: us.ship.heading });
  runOut(w, "starboard");
  runOut(w, "larboard");
  run(w, 30);
  return w;
}

describe("yawing to fire (T97)", () => {
  it("begun in the minute of a turn from a rake, the yaw comes back to what the turn would have, the chase, not to the turn's heading (the agent's UAT, 2026-12-19)", () => {
    const w = ahead(40);
    const chase = { kind: "chase" as const, target: "vigilante", name: "Vigilante", how: "pursue" as const };
    issueOrders(w, [{ kind: "steer", heading: 10, forS: 60 }, chase]);
    run(w, 2);
    const said = carryOutDeck(w, { kind: "yaw", target: "vigilante" }).join(" ");
    expect(said).toMatch(/take up the chase again/);
    expect(ours(w).yaw?.back?.spec).toMatchObject({ kind: "chase", target: "vigilante" });
  });

  it("she lying forty degrees on our bow, he yaws until she is abeam, the guns fire as they bear, and he comes back at once", () => {
    const w = ahead(40), from = w.t;
    const said = carryOutDeck(w, { kind: "yaw", target: "vigilante" }).join(" ");
    expect(said).toMatch(/yaw her to .* to bring the starboard broadside to bear, and as soon as the guns have fired, come back to N\./);
    const out: GameEvent[] = [];
    for (let i = 0; i < 240 && !out.some((e) => e.type === "YawDone"); i++) out.push(...run(w, 0.5));
    const done = out.find((e) => e.type === "YawDone")!;
    expect(done.data).toMatchObject({ why: "fired", side: "starboard" });
    expect(out.some((e) => e.type === "ShotsFired")).toBe(true);
    expect(w.t - from).toBeLessThan(60);
    expect(describeEvent(done, w)).toMatch(/The starboard guns have fired, sir\. I.ll come back to N\./);
    expect(ours(w).yaw).toBeUndefined();
    run(w, 60);
    expect(Math.abs(norm180(ours(w).ship.heading - 0))).toBeLessThan(15);
  }, 120_000);

  it("the guns not firing, he holds her abeam no more than the half minute, and says why he brings her back", () => {
    const w = ahead(40);
    carryOutDeck(w, { kind: "yaw", target: "vigilante" });
    gunsOf(ours(w)).fire = null; // the guns hold their fire
    const out: GameEvent[] = [];
    for (let i = 0; i < 480 && !out.some((e) => e.type === "YawDone"); i++) out.push(...run(w, 0.5));
    const done = out.find((e) => e.type === "YawDone")!;
    expect(done.data).toMatchObject({ why: "unfired", fired: 0 });
    expect(describeEvent(done, w)).toMatch(/None of the starboard guns would fire, sir/);
    const vig = w.ships.find((v) => v.id === "vigilante")!;
    expect(Math.abs(relativeBearing(ours(w).ship, vig.ship))).toBeGreaterThan(60);
    expect(YAW_HOLD_S).toBe(30);
  }, 120_000);

  it("no gun on that side loaded and run out, he does not yaw", () => {
    const w = ahead(40);
    for (const s of Object.values(gunsOf(ours(w)).state)) s.loaded = null;
    expect(carryOutDeck(w, { kind: "yaw", target: "vigilante" }).join(" ")).toMatch(/None of the starboard guns is loaded and run out/);
    expect(ours(w).yaw).toBeUndefined();
  }, 120_000);

  it("the side she lies on cannot fire, the other broadside loaded and run out: he yaws to bring that one to bear, and says why (the coordinator's default 3, 2026-12-19)", () => {
    const w = ahead(40), us = ours(w), st = gunsOf(us);
    for (const g of us.cls.armament!) if (g.side === "starboard") st.state[g.id]!.loaded = null;
    const larboard = us.cls.armament!.filter((g) => g.side === "larboard" && st.state[g.id]?.loaded && st.state[g.id]?.stage === "run-out");
    expect(larboard.length).toBeGreaterThan(0);
    const said = carryOutDeck(w, { kind: "yaw", target: "vigilante" }).join(" ");
    expect(said).toMatch(/Aye aye, sir\. None of the starboard guns is loaded and run out, sir, so I'll yaw her to [A-Za-z ]+ to bring the larboard broadside to bear instead/);
    expect(us.yaw?.side).toBe("larboard");
  }, 120_000);

  it("she beyond the reach of every gun of that side, he does not yaw (the agent's UAT, 2026-12-19: eight and a half cables off in a calm)", () => {
    const w = ahead(40, 9);
    expect(carryOutDeck(w, { kind: "yaw", target: "vigilante" }).join(" ")).toMatch(/She's nine cables off, sir, beyond the reach of our starboard guns: a yaw would fire nothing\./);
    expect(ours(w).yaw).toBeUndefined();
  }, 120_000);

  it("she on our beam already, he says so and does not turn", () => {
    const w = ahead(90);
    const said = carryOutDeck(w, { kind: "yaw", target: "vigilante" }).join(" ");
    expect(said).toMatch(/bears on our starboard broadside already/);
    const before = ours(w).ship.heading;
    run(w, 40);
    expect(Math.abs(norm180(ours(w).ship.heading - before))).toBeLessThan(5);
  }, 120_000);

  it("not at quarters, he says so and does not yaw", () => {
    const w = createFirstCommand(1);
    const said = carryOutDeck(w, { kind: "yaw", target: "vigilante" }).join(" ");
    expect(said).toMatch(/not at quarters/);
  });
});
