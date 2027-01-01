/**
 * Real damage, step 5 (real-damage.md, "Her damage, as seen from our deck"): with no umpire, we know of the
 * enemy's harm only what our officers can see of her: a sail or a mast shot away (the master), her fire
 * slackening as her guns are dismounted (the first lieutenant), her lying low in the water (the master).
 * Never her casualties. Out of sight, or too far to make out, nothing is told until she is seen again.
 */
import { describe, expect, it } from "vitest";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { DETAIL_RANGE } from "../../src/orders/seen.ts";
import { rulingsOf, stepRulings, type Ruling } from "../../src/orders/rulings.ts";
import { tonsPerFoot } from "../../src/orders/water.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { gunsOf } from "../../src/orders/guns.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { describeEvent } from "../../src/present/text.ts";

const ruling = (r: Partial<Ruling>): Ruling => ({ t: 0, by: "pelican", kind: "through", men: 0, ...r });

/** The brig half a mile off, and known to us by name already unless said otherwise. */
function near(named = true): World {
  const w = createFirstCommand(1);
  if (named) w.briefing!.strangers = w.briefing!.strangers.filter((id) => id !== "vigilante");
  const us = ours(w), her = w.ships.find((v) => v.id === "vigilante")!;
  her.ship.x = us.ship.x + 0.5 * NAUTICAL_MILE;
  her.ship.y = us.ship.y;
  return w;
}
const brig = (w: World) => w.ships.find((v) => v.id === "vigilante")!;

/** Step the rulings alone `s` seconds: what our officers say, with who says it. */
function seen(w: World, s: number): string[] {
  const out: string[] = [];
  for (let i = 0; i < s * 2; i++) {
    w.t += 0.5;
    for (const e of stepRulings(w, []).ours) { const said = describeEvent(e, w); if (said) out.push(said); }
  }
  return out;
}

describe("her damage, as seen from our deck", () => {
  it("a sail and a mast of hers shot away: the master sees it", () => {
    const w = near(), r = rulingsOf(brig(w));
    r.log.push(ruling({ kind: "sail", sail: "fore-topsail", away: true }), ruling({ kind: "mast", mast: "main", away: true }));
    const said = seen(w, 10);
    expect(said).toContainEqual("Master: The Vigilante's fore topsail is shot away, sir! Her mainmast is gone by the board!");
    expect(seen(w, 10)).toEqual([]); // told once
  });

  it("her name not read yet, the master does not give it", () => {
    const w = near(false);
    rulingsOf(brig(w)).log.push(ruling({ kind: "sail", sail: "fore-topsail", away: true }));
    expect(seen(w, 10)).toContainEqual("Master: The strange sail's fore topsail is shot away, sir!");
  });

  it("her guns dismounted: the first lieutenant marks her fire slackening, at a third and at two thirds of them", () => {
    const w = near(), her = brig(w), r = rulingsOf(her), guns = her.cls.armament!.map((g) => g.id);
    r.dismounted.push(...guns.slice(0, Math.ceil(guns.length / 3)));
    expect(seen(w, 10)).toContainEqual("First lieutenant: The Vigilante's fire is slackening, sir: she has guns dismounted.");
    r.dismounted.push(...guns.slice(Math.ceil(guns.length / 3), Math.ceil((2 * guns.length) / 3)));
    expect(seen(w, 10)).toContainEqual("First lieutenant: The Vigilante's fire is half what it was, sir: there's little left of her broadside.");
  });

  // T81, 7: "The Vigilante's fire is slackening" said twice in a minute, by the officer of the watch and the first
  // lieutenant. Whichever speaks first, the other does not say it again within five minutes; the second stage is new.
  it("her fire told slackening by the officer of the watch a minute ago: the first lieutenant does not say it again", () => {
    const w = near(), her = brig(w), r = rulingsOf(her), guns = her.cls.armament!.map((g) => g.id);
    r.seenFromUs = { upTo: 0, fire: 0, low: false, next: 0, fireAt: w.t - 60 };
    r.dismounted.push(...guns.slice(0, Math.ceil(guns.length / 3)));
    expect(seen(w, 10).join("\n")).not.toMatch(/fire is slackening/);
    r.dismounted.push(...guns.slice(Math.ceil(guns.length / 3), Math.ceil((2 * guns.length) / 3)));
    expect(seen(w, 10)).toContainEqual("First lieutenant: The Vigilante's fire is half what it was, sir: there's little left of her broadside.");
  });

  // T81, 11 (a): "the fight is blind". Every ten minutes of the fight the first lieutenant says how she looks, from
  // what our officers can see of her; it does not stop the game.
  it("in the fight, the first lieutenant says how she looks every ten minutes", () => {
    const w = near(), her = brig(w);
    rulingsOf(her);
    beatToQuarters(w);
    beatToQuarters(w, her);
    her.ship.sails["fore-topsail"] = { ...her.ship.sails["fore-topsail"]!, lost: true };
    const said = seen(w, 610).filter((x) => /as she looks/.test(x));
    expect(said).toEqual(["First lieutenant: The Vigilante as she looks, sir: her fore topsail shot away."]);
    expect(seen(w, 590).filter((x) => /as she looks/.test(x))).toEqual([]);
    expect(seen(w, 20).filter((x) => /as she looks/.test(x))).toHaveLength(1);
  });

  it("unhurt, she shows no harm; not at quarters, nothing is said", () => {
    const w = near(), her = brig(w);
    rulingsOf(her);
    expect(seen(w, 610).filter((x) => /as she looks|no harm/.test(x))).toEqual([]);
    beatToQuarters(w);
    beatToQuarters(w, her);
    expect(seen(w, 610).filter((x) => /as she looks|no harm/.test(x))).toEqual(["First lieutenant: The Vigilante shows no harm that I can see, sir."]);
  });

  it("still unhurt, he does not say it again while neither ship has fired since; a gun fired, and he does (T171)", () => {
    // The lugger run to windward out of reach: "The Furet shows no harm that I can see, sir" every ten minutes for two hours.
    const w = near(), her = brig(w);
    rulingsOf(her);
    beatToQuarters(w);
    beatToQuarters(w, her);
    const looks = (s: number) => seen(w, s).filter((x) => /as she looks|no harm/.test(x));
    expect(looks(610)).toHaveLength(1);
    expect(looks(3000)).toEqual([]);
    gunsOf(her).lastFired = w.t;
    expect(looks(1200)).toHaveLength(1);
    her.ship.sails["fore-topsail"] = { ...her.ship.sails["fore-topsail"]!, lost: true };
    expect(looks(1200).length).toBeGreaterThan(0);
  });

  it("water in her: the master sees her low in the water", () => {
    const w = near(), her = brig(w);
    rulingsOf(her);
    her.ship.water = 3 * tonsPerFoot(her.cls) * 1000;
    expect(seen(w, 10)).toContainEqual("Master: The Vigilante is low in the water, sir, and sluggish: she's making water.");
  });

  it("too far to make out: nothing is told, until she is near enough", () => {
    const w = near(), her = brig(w), r = rulingsOf(her);
    her.ship.x = ours(w).ship.x + DETAIL_RANGE + 0.5 * NAUTICAL_MILE;
    r.log.push(ruling({ kind: "sail", sail: "fore-topsail", away: true }));
    expect(seen(w, 10)).toEqual([]);
    her.ship.x = ours(w).ship.x + 0.5 * NAUTICAL_MILE;
    expect(seen(w, 10)).toContainEqual("Master: The Vigilante's fore topsail is shot away, sir!");
  });

  it("with the umpires, nothing of this: her umpire's rulings are heard as before", () => {
    const w = near(), r = rulingsOf(brig(w));
    w.damage = "umpires";
    r.log.push(ruling({ kind: "sail", sail: "fore-topsail", away: true }));
    expect(seen(w, 10).filter((l) => l.includes("shot away, sir!"))).toEqual([]);
  });
});
