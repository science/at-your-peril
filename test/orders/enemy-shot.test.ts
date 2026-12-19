/**
 * The enemy's shot and aim noticed (T106, the user's request of 2026-12-18): the first lieutenant tells the captain
 * when the enemy fires grape, chain or bar, or aims at our rigging or decks, from what arrives (its sound and effect,
 * where it strikes or passes), never from her captain's decision; once for each change, and the change back to round
 * shot at the hull; round shot at the hull, the default, is never told.
 */
import { describe, expect, it } from "vitest";
import { aimAt, fireAsTheyBear, setGunTarget } from "../../src/orders/firing.ts";
import { drawAndLoad, runOut } from "../../src/orders/guns.ts";
import { beatToQuarters, clearingTime } from "../../src/orders/quarters.ts";
import { addVessel, ours, stepWorld, type GameEvent, type Vessel, type World } from "../../src/orders/world.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import type { ShotKind } from "../../src/ship/guns.ts";
import type { Aim } from "../../src/crew/laying.ts";
import { describeEvent } from "../../src/present/text.ts";
import { answerInquiry } from "../../src/orders/officers.ts";
import { F5_WEATHERLINESS, frigateAtSea } from "./support.ts";

/** Our frigate lying heading east, and a French frigate 400 m north of her heading east, her starboard guns toward us. */
function engagedBy(y = 400): { w: World; her: Vessel } {
  const w = frigateAtSea({ preset: "bare poles", windKn: 8, speedKn: 0, heading: 90 });
  const her = addVessel(w, { id: "enemy", cls: APOLLO, name: "Furieuse", preset: "bare poles", heading: 90, speedKn: 0, x: 0, y, weatherliness: F5_WEATHERLINESS });
  beatToQuarters(w, her);
  setGunTarget(w, ours(w).id, her);
  run(w, clearingTime(w, her) + 1);
  return { w, her };
}

/** Step the world, keeping what our captain heard. */
function run(w: World, seconds: number): GameEvent[] {
  const out: GameEvent[] = [];
  for (const end = w.t + seconds; w.t < end - 1e-9;) out.push(...stepWorld(w));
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
  for (const y of [200, 400, 800]) for (const [shot, aim] of [["round", "hull"], ["round", "rigging"], ["grape", "decks"], ["chain", "rigging"]] as const) it(`probe ${y} ${shot} ${aim}`, () => {
    const { w, her } = engagedBy(y);
    drawAndLoad(w, shot, "starboard", her); aimAt(w, aim, her); runOut(w, "starboard", her); fireAsTheyBear(w, her);
    const log: string[] = [];
    let n = 0;
    for (let i = 0; i < 2400; i++) {
      stepWorld(w);
      if (w.officers.inquiry) answerInquiry(w, "no");
      const f = ours(w).enemyFire?.enemy;
      if (f && f.changes !== n) { n = f.changes; log.push(`${Math.round(w.t)}:${f.shot}/${f.aim}`); }
    }
    console.log("CHANGES", y, shot, aim, log.join(" "));
  });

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
    expect(told(w, heard)).toEqual(["First lieutenant: The Furieuse is firing chain shot at our rigging, sir."]);
    const fired = heard.findIndex((e) => e.type === "Remark" && e.data!.kind === "enemy-shot");
    expect(fired).toBeGreaterThan(0);
  });

  it("grape into our decks, round shot high at our rigging, and back to round shot at our hull, each once", () => {
    const { w, her } = engagedBy();
    expect(told(w, sheFires(w, her, "grape", "decks", 480))).toEqual(["First lieutenant: The Furieuse is firing grape into our decks, sir."]);
    expect(told(w, sheFires(w, her, "round", "rigging", 480))).toEqual(["First lieutenant: The Furieuse is firing round shot high, at our rigging, sir."]);
    expect(told(w, sheFires(w, her, "round", "hull", 480))).toEqual(["First lieutenant: The Furieuse has gone back to round shot at our hull, sir."]);
  });
});
