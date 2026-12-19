/**
 * The enemy's shot and aim noticed (T106, the user's request of 2026-12-18): the first lieutenant tells the captain
 * when the enemy fires grape, chain or bar, or aims at our rigging or decks, from what arrives (its sound and effect,
 * where it strikes or passes), never from her captain's decision; once for each change, and the change back to round
 * shot at the hull; round shot at the hull, the default, is never told.
 */
import { describe, expect, it } from "vitest";
import { aimAt, fireAsTheyBear, setGunTarget } from "../../src/orders/firing.ts";
import { clearGuns, drawAndLoad, issuePowder, runOut } from "../../src/orders/guns.ts";
import { beatToQuarters, clearingTime } from "../../src/orders/quarters.ts";
import { addVessel, ours, stepWorld, type GameEvent, type Vessel, type World } from "../../src/orders/world.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import type { ShotKind } from "../../src/ship/guns.ts";
import type { Aim } from "../../src/crew/laying.ts";
import { describeEvent } from "../../src/present/text.ts";
import { snapshot } from "../../src/inspect/frame.ts";
import { answerInquiry } from "../../src/orders/officers.ts";
import { F5_WEATHERLINESS, frigateAtSea } from "./support.ts";

/** Our frigate at quarters, lying heading east, and a French frigate 400 m north of her heading east, her starboard guns toward us. */
function engagedBy(y = 400): { w: World; her: Vessel } {
  const w = frigateAtSea({ preset: "bare poles", windKn: 8, speedKn: 0, heading: 90 });
  const her = addVessel(w, { id: "enemy", cls: APOLLO, name: "Furieuse", preset: "bare poles", heading: 90, speedKn: 0, x: 0, y, weatherliness: F5_WEATHERLINESS });
  beatToQuarters(w, her);
  beatToQuarters(w); // under her fire we are at quarters too, our guns on her
  setGunTarget(w, her.id);
  setGunTarget(w, ours(w).id, her);
  run(w, clearingTime(w, her) + 1);
  return { w, her };
}

/** Step the world, keeping what our captain heard; he answers no to any question put to him (he keeps the deck). */
function run(w: World, seconds: number): GameEvent[] {
  const out: GameEvent[] = [];
  for (const end = w.t + seconds; w.t < end - 1e-9;) {
    out.push(...stepWorld(w));
    // Her shot falling, from her own log: to know when it first reached us.
    for (const v of w.ships.slice(1)) out.push(...(v.events ?? []).filter((e) => e.type === "ShotFell" && e.data!.target === ours(w).id));
    if (w.officers.inquiry) answerInquiry(w, "no");
  }
  return out;
}

/** Her captain loads her starboard guns with `shot`, aims where he likes, and fires as they bear, for `seconds`. */
function sheFires(w: World, her: Vessel, shot: ShotKind, aim: Aim | null, seconds: number): GameEvent[] {
  drawAndLoad(w, shot, "starboard", her);
  if (aim) aimAt(w, aim, her);
  else delete her.guns!.aim;
  runOut(w, "starboard", her);
  fireAsTheyBear(w, her);
  return run(w, seconds);
}

/** What the first lieutenant said of her shot. */
const told = (w: World, events: GameEvent[]): string[] =>
  events.filter((e) => (e.type === "Remark" || e.type === "Inquiry") && e.data!.kind === "enemy-shot").map((e) => describeEvent(e, w) ?? "");

describe("the enemy's shot and aim, noticed by the first lieutenant (T106)", () => {
  it("round shot at our hull is never told", () => {
    const { w, her } = engagedBy();
    const heard = sheFires(w, her, "round", "hull", 240);
    // Her shot reached us, and he judged it: round shot at the hull, as every enemy begins.
    expect(ours(w).enemyFire?.enemy).toMatchObject({ shot: "round", aim: "hull", changes: 0 });
    expect(told(w, heard)).toEqual([]);
  });

  it("chain at our rigging is told once, after it arrives, not when her captain loads it", () => {
    const { w, her } = engagedBy();
    drawAndLoad(w, "chain", "starboard", her);
    // Loaded and not yet fired: nothing has arrived, nothing is told.
    expect(told(w, run(w, 30))).toEqual([]);
    const heard = sheFires(w, her, "chain", "rigging", 300);
    expect(told(w, heard)).toEqual(["First lieutenant: The Furieuse is firing chain at our rigging, sir."]);
    const arrived = heard.find((e) => e.type === "ShotFell" && e.data!.shot === "chain")!;
    const said = heard.find((e) => e.type === "Remark" && e.data!.kind === "enemy-shot")!;
    expect(said.t).toBeGreaterThanOrEqual(arrived.t);
  });

  it("grape into our decks, round shot high at our rigging, and back to round shot at our hull, each once", () => {
    const { w, her } = engagedBy();
    expect(told(w, sheFires(w, her, "grape", "decks", 480))).toEqual(["First lieutenant: Grape, sir: the Furieuse is sweeping our deck."]);
    expect(told(w, sheFires(w, her, "round", "rigging", 480))).toEqual(["First lieutenant: The Furieuse is firing high, at our masts and rigging, sir."]);
    expect(told(w, sheFires(w, her, "round", "hull", 480))).toEqual(["First lieutenant: The Furieuse is back to round shot at our hull, sir."]);
  });

  it("the god view shows his judgement beside her captain's choice", () => {
    const { w, her } = engagedBy();
    sheFires(w, her, "chain", "rigging", 300);
    expect(snapshot(w).officers!.enemyFire).toEqual([{ name: "Furieuse", judged: { shot: "chain", aim: "rigging", changes: 1 }, truth: { shot: "chain", aim: "rigging" } }]);
  });

  it("her shot at another ship is not fire at us", () => {
    const { w, her } = engagedBy();
    const third = addVessel(w, { id: "third", cls: APOLLO, name: "Hebe", preset: "bare poles", heading: 90, speedKn: 0, x: 0, y: 800, weatherliness: F5_WEATHERLINESS });
    setGunTarget(w, third.id, her);
    drawAndLoad(w, "chain", "larboard", her);
    aimAt(w, "rigging", her);
    runOut(w, "larboard", her);
    fireAsTheyBear(w, her);
    expect(told(w, run(w, 300))).toEqual([]);
    expect(ours(w).enemyFire).toBeUndefined();
  });

  it("in the sham fight her powder is blank: the umpires' word is passed on, by the same rule", () => {
    const { w, her } = engagedBy();
    issuePowder(w, 400, true, her);
    clearGuns(her);
    expect(told(w, sheFires(w, her, "chain", "rigging", 300))).toEqual(["First lieutenant: The umpires rule the Furieuse firing chain at our rigging, sir."]);
    expect(told(w, sheFires(w, her, "round", "hull", 480))).toEqual(["First lieutenant: The umpires rule the Furieuse back to round shot at our hull, sir."]);
  });
});
