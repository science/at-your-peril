/**
 * Quarters and the guns belong to a ship (docs/design/people-aboard.md, M2): another armed ship beats
 * to quarters, works her guns and fires them by the same code as ours, on her own chance, and what
 * happens aboard her is hers. Our captain hears none of it, and our ship goes on exactly as she would
 * have if the other had never fired.
 */
import { describe, expect, it } from "vitest";
import { createObject } from "../../src/objects/objects.ts";
import { fireAsTheyBear, gunTarget, setGunTarget } from "../../src/orders/firing.ts";
import { gunsOf, runOut } from "../../src/orders/guns.ts";
import { atQuarters, beatToQuarters, clearedForAction, clearingTime } from "../../src/orders/quarters.ts";
import { addVessel, ours, stepWorld, type GameEvent, type Vessel, type World } from "../../src/orders/world.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { atTheMark, F5_WEATHERLINESS, frigateAtSea } from "./support.ts";

/**
 * Another frigate a mile north of ours, lying with no way on, heading west, with a mark of her own
 * 320 m off her starboard beam (to the north, away from ours).
 */
function another(w: World): Vessel {
  const v = addVessel(w, { id: "consort", cls: APOLLO, name: "Consort", preset: "bare poles", heading: 270, speedKn: 0, x: 0, y: 1852, weatherliness: F5_WEATHERLINESS });
  w.objects.push(createObject("cask", { id: "her-cask", name: "her cask", x: 0, y: 1852 + 320, heading: 180, aliases: [] }));
  return v;
}

/** Step the world, keeping what our captain heard and what happened aboard each other ship, step by step. */
function run(w: World, seconds: number, then?: (w: World) => void): { ours: GameEvent[][]; hers: GameEvent[] } {
  const out = { ours: [] as GameEvent[][], hers: [] as GameEvent[] };
  for (const end = w.t + seconds; w.t < end - 1e-9;) {
    out.ours.push(stepWorld(w));
    out.hers.push(...w.ships[1]!.events);
    then?.(w);
  }
  return out;
}

/** Her captain's orders: beat to quarters, and once cleared, run out the starboard guns and fire as they bear at her mark. */
function fightHer(w: World): void {
  const v = w.ships[1]!;
  beatToQuarters(w, v);
  setGunTarget(w, "her-cask", v);
  run(w, clearingTime(w, v) + 1);
  expect(clearedForAction(w, v)).toBe(true);
  expect(runOut(w, "starboard", v)).toMatchObject({ ok: true });
  expect(fireAsTheyBear(w, v)).toMatchObject({ ok: true });
}

const types = (events: readonly GameEvent[]) => events.map((e) => e.type);

describe("quarters and the guns belong to a ship", () => {
  it("lets another ship beat to quarters, clear and fire at her mark by the same orders, told to her alone", () => {
    const w = frigateAtSea({ preset: "bare poles", windKn: 10, speedKn: 0, heading: 90 });
    const v = another(w);
    beatToQuarters(w, v);
    expect(atQuarters(w, v)).toBe(true);
    expect(atQuarters(w)).toBe(false); // ours is not at quarters
    setGunTarget(w, "her-cask", v);
    expect(gunTarget(w, v)?.id).toBe("her-cask");
    expect(gunTarget(w)).toBeNull();
    const cleared = run(w, clearingTime(w, v) + 1);
    expect(types(cleared.hers)).toContain("ClearedForAction");
    expect(cleared.ours.flat().map((e) => e.type)).not.toContain("ClearedForAction");
    expect(runOut(w, "starboard", v)).toMatchObject({ ok: true });
    expect(fireAsTheyBear(w, v)).toMatchObject({ ok: true });
    const fight = run(w, 600);
    expect(types(fight.hers)).toContain("ShotsFired");
    expect(types(fight.hers)).toContain("ShotFell");
    const heard = new Set(fight.ours.flat().map((e) => e.type));
    for (const t of ["GunsRunOut", "ShotsFired", "ShotFell", "ShotStruck"]) expect(heard.has(t), t).toBe(false);
    expect(gunsOf(ours(w)).state["upper-starboard-7"]!.stage).toBe("secured"); // ours untouched
  });

  it("leaves our ship, and what our captain hears, exactly as they would be had she never fired", () => {
    const quiet = frigateAtSea({ preset: "bare poles", windKn: 10, speedKn: 0, heading: 90 });
    const loud = frigateAtSea({ preset: "bare poles", windKn: 10, speedKn: 0, heading: 90 });
    another(quiet);
    another(loud);
    run(quiet, clearingTime(quiet, quiet.ships[1]!) + 1);
    fightHer(loud);
    const a = run(quiet, 600), b = run(loud, 600);
    expect(types(b.hers)).toContain("ShotsFired"); // she did fire
    expect(b.ours).toEqual(a.ours);
    expect(ours(loud).ship).toEqual(ours(quiet).ship);
    // Our crew apart from its watch on her (the-watch-on-vessels.md): that is where our people have seen her to be,
    // and firing moves her a little, so it differs as she does. Nothing aboard us acts on it here.
    const apartFromTheWatch = ({ watch, ...crew }: Vessel["crew"]) => { void watch; return crew; };
    expect(apartFromTheWatch(ours(loud).crew)).toEqual(apartFromTheWatch(ours(quiet).crew));
    expect(ours(loud).crew.watch.on.consort!.est.ready).toBe(true); // and the watch is kept on her
    expect(loud.wind).toEqual(quiet.wind);
  });

  it("leaves our own firing at our mark exactly as it would be had she never fired at hers", () => {
    const quiet = atTheMark();
    const loud = atTheMark();
    for (const w of [quiet, loud]) {
      another(w);
      runOut(w, "starboard");
      fireAsTheyBear(w);
    }
    run(quiet, clearingTime(quiet, quiet.ships[1]!) + 1);
    fightHer(loud);
    const a = run(quiet, 600), b = run(loud, 600);
    expect(types(b.hers)).toContain("ShotsFired");
    expect(types(a.ours.flat())).toContain("ShotStruck"); // ours hit our mark, in both worlds
    expect(b.ours).toEqual(a.ours);
    expect(ours(loud).guns).toEqual(ours(quiet).guns);
  });
});
