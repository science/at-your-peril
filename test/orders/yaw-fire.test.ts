/**
 * Yawing to fire as the broadside is ready (T107 part 3, the user's idea, 2026-12-18): she keeps her course, each side
 * holds its fire for a full broadside, and each time one is ready within the guns' best work the master yaws her (4b's
 * yaw, src/orders/yaw.ts), the broadside is fired, and she comes back. Beyond their best work, where they would still
 * fire, she does not yaw: the first lieutenant asks once whether to, and a yes holds until the range changes band.
 */
import { describe, expect, it } from "vitest";
import { carryOutDeck } from "../../src/cli/deck.ts";
import { CABLE } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { captainOf } from "../../src/orders/captain.ts";
import { gunsOf, runOut } from "../../src/orders/guns.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { beatToQuarters, CLEAR_FOR_ACTION } from "../../src/orders/quarters.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { isRoutine, ours, stepWorld, type World } from "../../src/orders/world.ts";
import { acceptYawBeyond, yawBand } from "../../src/orders/yaw-fire.ts";
import { AT_WILL_REACH } from "../../src/orders/firing.ts";
import { gunReach } from "../../src/orders/tactics.ts";
import { GUN_KINDS } from "../../src/ship/guns.ts";
import { lieutenantChecks } from "../../src/orders/lieutenant.ts";
import { describeEvent } from "../../src/present/text.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";
import { PRIZE_WAIT_S } from "../../src/orders/lieutenant.ts";
import { answerQuestion } from "../../src/orders/officers.ts";
import { struckAt } from "./prize-scene.ts";

const run = (w: World, s: number) => { const out: GameEvent[] = []; for (const end = w.t + s; w.t < end;) out.push(...stepWorld(w)); return out; };
const vig = (w: World) => w.ships.find((v) => v.id === "vigilante")!;

/** The Pelican at quarters, run out, steering north; the Vigilante idle `off` degrees on her starboard bow, keeping pace. */
function ahead(off: number, cables: number): World {
  const w = createFirstCommand(1);
  for (const v of w.ships.slice(1)) if (v.id !== "vigilante") v.ship.x += 100_000;
  const us = ours(w), her = vig(w);
  w.convoy!.vessels.find((x) => x.id === "vigilante")!.believes = "enemy";
  captainOf(her)!.fighting = false;
  us.colours = "british";
  w.officers.silenced.push("spares-below"); // the spare topsails' question, asked first at quarters
  w.officers.silenced.push("fighting-sail"); // the master's offer of fighting sail (T125), asked first closing her
  beatToQuarters(w);
  run(w, CLEAR_FOR_ACTION + 1);
  issueOrder(w, { kind: "steer", heading: 0 });
  run(w, 60);
  place(w, off, cables);
  runOut(w, "starboard");
  runOut(w, "larboard");
  run(w, 30);
  return w;
}

/** The Vigilante put `off` degrees on our bow, `cables` off, heading as we do. */
function place(w: World, off: number, cables: number): void {
  const us = ours(w), r = cables * CABLE, a = (off * Math.PI) / 180, at = bodyToWorld(us.ship, r * Math.cos(a), r * Math.sin(a));
  Object.assign(vig(w).ship, { x: at.x, y: at.y, heading: us.ship.heading });
}

describe("yawing to fire as the broadside is ready (T107 part 3)", () => {
  it("chasing her, the master says he will take up the chase again after each yaw, not come back to her course (the agent's UAT, 2026-12-19)", () => {
    const w = ahead(40, 1.5);
    issueOrder(w, { kind: "chase", target: "vigilante", name: "Vigilante", how: "pursue" });
    const said = carryOutDeck(w, { kind: "yaw", target: "vigilante", each: true }).join(" ");
    expect(said).toMatch(/I'll yaw her to bring it to bear and take up the chase again each time\./);
  });

  it("the order: fire by broadsides, and yaw for each; the master says so", () => {
    const w = ahead(40, 1.5);
    const said = carryOutDeck(w, { kind: "yaw", target: "vigilante", each: true }).join(" ");
    expect(said).toMatch(/Aye aye, sir: each broadside held till it's ready, and I'll yaw her to bring it to bear and come back/);
    expect(gunsOf(ours(w)).fire).toBe("by-broadside");
    expect(gunsOf(ours(w)).yawFire?.target).toBe("vigilante");
  });

  it("within the guns' best work: each broadside ready, he yaws her, it fires, and she comes back; and again when it is ready again", () => {
    const w = ahead(40, 1.5);
    carryOutDeck(w, { kind: "yaw", target: "vigilante", each: true });
    const out: GameEvent[] = [];
    // Kept ahead of us, as a chase would keep her, while the guns fire and reload.
    for (let i = 0; i < 8 * 60 && out.filter((e) => e.type === "YawDone").length < 2; i++) {
      out.push(...run(w, 0.5));
      if (!ours(w).yaw && i % 20 === 0) place(w, 40, 1.5);
    }
    const yaws = out.filter((e) => e.type === "YawToFire"), done = out.filter((e) => e.type === "YawDone");
    expect(yaws.length).toBeGreaterThanOrEqual(2);
    expect(done.length).toBeGreaterThanOrEqual(2);
    expect(done[0]!.data).toMatchObject({ why: "fired", side: "starboard" });
    // The first lieutenant has said the broadside is ready; the master says the yaw and its return.
    expect(out.some((e) => e.type === "BroadsideReady")).toBe(true);
    expect(describeEvent(yaws[0]!, w)).toBe("Master: I'll yaw her to NW to bring the starboard broadside to bear, sir, and come back to N once it's fired.");
    expect(out.filter((e) => e.type === "ShotsFired").length).toBeGreaterThanOrEqual(2);
    // The yaw and its return are told by the master's own words: no change of hands besides (the agent's UAT, 2026-12-19:
    // "The helm is yours, sir: she steers E by S" in the middle of a yaw, stopping the game).
    expect(out.filter((e) => e.type === "HandsChanged")).toEqual([]);
    // The standing order held through it.
    expect(gunsOf(ours(w)).fire).toBe("by-broadside");
    expect(gunsOf(ours(w)).yawFire?.target).toBe("vigilante");
  });

  it("making for her, the yaw and its return change no hands in the telling (the agent's UAT, 2026-12-19: 'The helm is yours, sir' mid-yaw)", () => {
    const w = ahead(40, 1.5);
    issueOrder(w, { kind: "chase", target: "vigilante", name: "Vigilante", how: "pursue" });
    carryOutDeck(w, { kind: "yaw", target: "vigilante", each: true });
    const out: GameEvent[] = [];
    for (let i = 0; i < 6 * 60 && !out.some((e) => e.type === "YawDone"); i++) out.push(...run(w, 0.5));
    expect(out.some((e) => e.type === "YawToFire")).toBe(true);
    expect(out.find((e) => e.type === "YawToFire")!.data!.words).toMatch(/take up the chase again once it's fired/);
    expect(out.filter((e) => e.type === "HandsChanged")).toEqual([]);
  });

  it("'guns bear' while a yaw is in hand is routine: normal auto-pause runs on (the coordinator's default 4, 2026-12-19)", () => {
    const w = ahead(40, 1.5);
    carryOutDeck(w, { kind: "yaw", target: "vigilante", each: true });
    const out: GameEvent[] = [];
    for (let i = 0; i < 8 * 60 && !out.some((e) => e.type === "ShotsFired"); i++) out.push(...run(w, 0.5));
    // The broadside is ready as the yaw brings it to bear, so it goes and nobody says she bears (T147, 1); if he does, it is routine.
    expect(out.some((e) => e.type === "ShotsFired")).toBe(true);
    expect(out.filter((e) => e.type === "GunsBear").every((e) => isRoutine(e))).toBe(true);
  });

  it("a question of the fight comes before a prize's: the prize's offer, unanswered, gives way, and is asked afresh after (the coordinator's default 2, 2026-12-19)", () => {
    const w = ahead(40, 1.5);
    struckAt(w, "deux-freres", -2 * CABLE, -3 * CABLE);
    w.convoy!.vessels.find((x) => x.id === "deux-freres")!.struckAt = w.t - PRIZE_WAIT_S - 10;
    for (let i = 0; i < 120 && w.officers.inquiry?.kind !== "prize-waiting"; i++) run(w, 0.5);
    expect(w.officers.inquiry?.kind).toBe("prize-waiting");
    carryOutDeck(w, { kind: "yaw", target: "vigilante", each: true });
    const { good, will } = yawBand(w)!;
    place(w, 40, ((good + will) / 2) / CABLE);
    run(w, 20);
    expect(w.officers.inquiry?.kind).toBe("yaw-beyond");
    answerQuestion(w, "no");
    for (let i = 0; i < 120 && w.officers.inquiry?.kind !== "prize-waiting"; i++) run(w, 0.5);
    expect(w.officers.inquiry?.kind).toBe("prize-waiting");
  });

  it("beyond the guns' best work she does not yaw: the first lieutenant asks once, and a yes holds until the range changes band", () => {
    const w = ahead(40, 1.5);
    carryOutDeck(w, { kind: "yaw", target: "vigilante", each: true });
    const { good, will } = yawBand(w)!;
    place(w, 40, ((good + will) / 2) / CABLE);
    expect(yawBand(w)!.band).toBe("beyond");
    const out = run(w, 20);
    expect(out.some((e) => e.type === "YawToFire")).toBe(false);
    // Asked by the officers, at quarters as she is (the agent's UAT, 2026-12-19: an "opportunity" is never raised in action).
    expect(w.officers.inquiry?.kind).toBe("yaw-beyond");
    const asked = lieutenantChecks(w, []).find((x) => x.kind === "yaw-beyond")!;
    expect(asked.proposal).toEqual({ kind: "yaw-beyond" });
    expect(asked.facts.side).toBe("starboard");
    acceptYawBeyond(w);
    expect(lieutenantChecks(w, []).some((x) => x.kind === "yaw-beyond")).toBe(false);
    expect(run(w, 5).some((e) => e.type === "YawToFire")).toBe(true);
    // Closed within the best work and out again: the yes is spent, and he asks again.
    while (ours(w).yaw) run(w, 0.5);
    place(w, 40, 1.5);
    run(w, 1);
    place(w, 40, ((good + will) / 2) / CABLE);
    run(w, 1);
    expect(gunsOf(ours(w)).yawFire?.beyond).toBeUndefined();
  });

  it("the band ends where the held broadside would still fire: three quarters of the side within the gun captains' range, the carronades', not the long six's (the agent's UAT, 2026-12-19)", () => {
    const w = ahead(40, 1.5);
    carryOutDeck(w, { kind: "yaw", target: "vigilante", each: true });
    const carronade = AT_WILL_REACH * gunReach(GUN_KINDS["carronade-32"]!);
    expect(yawBand(w)!.will).toBeCloseTo(carronade, 0);
  });

  it("fire as they bear, or cease fire, ends it", () => {
    const w = ahead(40, 1.5);
    carryOutDeck(w, { kind: "yaw", target: "vigilante", each: true });
    carryOutDeck(w, { kind: "fire", how: "as-they-bear" });
    run(w, 1);
    expect(gunsOf(ours(w)).yawFire).toBeUndefined();
    carryOutDeck(w, { kind: "yaw", target: "vigilante", each: true });
    carryOutDeck(w, { kind: "cease-fire" });
    run(w, 1);
    expect(gunsOf(ours(w)).yawFire).toBeUndefined();
  });

  it("not at quarters, there is nothing to yaw for", () => {
    const w = createFirstCommand(1);
    expect(carryOutDeck(w, { kind: "yaw", target: "vigilante", each: true }).join(" ")).toMatch(/not at quarters/);
    expect(gunsOf(ours(w)).yawFire).toBeUndefined();
  });
});
