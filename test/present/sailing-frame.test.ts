/**
 * What the chart's passages go by (docs/design/the-chart-book.md, 4): what the master knows of her sailing in the wind as the captain has it, hurt or whole, and
 * what the officers can say of other vessels, which is of the kind they take each for and not of what she is.
 */
import { describe, expect, it } from "vitest";
import { careerAtService } from "../../src/cli/career.ts";
import { raidLevel, raidOptionsFor } from "../../src/cli/raid-level.ts";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { landingEnded } from "../../src/exercise/service.ts";
import { estimateWeatherliness } from "../../src/orders/orders.ts";
import { SHIP_CLASSES } from "../../src/ship/classes/index.ts";
import { chartFrame } from "../../src/present/chart-frame.ts";
import { craftOf, LIES, SAILS_AS, sailingOf } from "../../src/present/sailing-frame.ts";
import { createTrial } from "../../src/exercise/trials.ts";
import { addVessel, ours, stepWorld, type World } from "../../src/orders/world.ts";
import { THAMES } from "../../src/ship/classes/thames.ts";
import { outOfAction } from "../../src/trials/damaged.ts";
import { goTo } from "../../src/orders/cabin.ts";

const WIND = { from: 0, kn: 16 };
const speed = (c: { speeds: [number, number][] }, twa: number) => c.speeds.find(([a]) => a === twa)![1];

describe("our own ship, by her table", () => {
  it("how near she lies, what she makes good, and her speed from there round to before the wind", () => {
    const w = raidLevel(1), c = craftOf(w, WIND)[0]!;
    expect(c).toMatchObject({ id: "ship", name: ours(w).ship.name });
    expect(c.hurt).toBeUndefined();
    expect(c.made).toBeGreaterThanOrEqual(c.lies);
    expect(c.speeds[0]![0]).toBe(c.lies);
    expect(c.speeds.at(-1)![0]).toBe(180);
    expect(speed(c, 112.5)).toBeGreaterThan(speed(c, c.lies));
  });

  it("is the same at the chart of the bay, where there is no world to ask of her", () => {
    const w = raidLevel(1), me = ours(w);
    const there = sailingOf(me.cls, me.ship.name, WIND), c = craftOf(w, WIND)[0]!;
    expect(there).toEqual({ wind: { ...WIND, when: null }, craft: [{ ...c, made: expect.any(Number) as number }] });
    // What she makes good is measured in each level's own wind, and here by her table.
    expect(Math.abs(there.craft[0]!.made - c.made)).toBeLessThan(1.5);
  });

  it("hurt aloft she is slower on every point and lies half a point farther off, and the list may say so", () => {
    const w = raidLevel(1), whole = craftOf(w, WIND)[0]!;
    outOfAction(ours(w).ship, ["fore-topsail", "main-topgallant"]);
    const c = craftOf(w, WIND)[0]!;
    expect(c.hurt).toBe(true);
    expect(c.lies).toBeCloseTo(whole.lies + 5.625, 5);
    expect(speed(c, 90)).toBeLessThan(speed(whole, 90) * 0.97);
  });
});

describe("another vessel, by what the officers take her for", () => {
  const strange = () => {
    const w = raidLevel(1), me = ours(w).ship;
    addVessel(w, { id: "stranger", cls: THAMES, name: "Stranger", preset: "plain sail", heading: 0, speedKn: 5, x: me.x + 3000, y: me.y, weatherliness: { closeHauledTwa: 62, madeGoodTwa: 67 } });
    return w;
  };
  const book = (w: ReturnType<typeof strange>, cls: string, character: "man-of-war" | "merchantman" = "man-of-war") => {
    (ours(w).known ??= { t: 0, list: {}, noticing: {} }).list.stranger = { id: "stranger", kind: "vessel", first: { t: 0, by: "deck" }, last: { t: 0, by: "deck", x: 0, y: 0, bearing: 90, range: 3000 }, deck: true, masthead: true, named: false, made: {}, judged: { t: 0, band: 1, character, cls, reason: "by her yards" } } as never;
    return craftOf(w, WIND).find((c) => c.id === "stranger");
  };
  it("is not in the list till they have judged her", () => {
    const w = strange();
    expect(craftOf(w, WIND).some((c) => c.id === "stranger")).toBe(false);
  });
  it("taken for a brig-sloop she goes as one, though she is a frigate; taken for a frigate, as a frigate", () => {
    const brig = book(strange(), "brig-sloop")!, frigate = book(strange(), "frigate")!;
    expect(brig.lies).toBe(67.5);
    expect(frigate.lies).toBeLessThan(brig.lies);
    expect(brig.by).toBe("by the officers' judgement of her: a brig-sloop");
  });
  it("her figures are to the half knot and the half point", () => {
    const c = book(strange(), "brig-sloop")!;
    for (const [, kn] of c.speeds) expect(kn * 2).toBe(Math.round(kn * 2));
    expect((c.made / 5.625) % 1).toBeCloseTo(0, 6);
  });
  it("one he has been told of is there by what he was told", () => {
    const w = raidLevel(1);
    w.toldOf = [{ id: "the-lugger", name: "the lugger at Gorey", kind: "lugger", by: "Mr Carrow" }];
    expect(craftOf(w, WIND).find((c) => c.id === "the-lugger")).toMatchObject({ name: "the lugger at Gorey", by: "by what Mr Carrow says of her: a lugger" });
  });
});

it("is sent where there is a book, in the wind as he last had it, and nowhere else", () => {
  const w = raidLevel(1);
  expect(chartFrame(w).sailing!.wind.when).toBeNull();
  goTo(w, "below"); for (let i = 0; i < 400; i++) stepWorld(w);
  expect(chartFrame(w).sailing!.wind.when).toMatch(/^\d\d:\d\d$/);
  expect(chartFrame(createTrial("out-and-back", 1, { par: false })).sailing).toBeUndefined();
});

describe("the figures kept of each class", () => {
  it("are what its own trial in sixteen knots gives, so that a class altered is measured again", () => {
    for (const [id, [lies, made]] of Object.entries(LIES)) {
      const cls = SHIP_CLASSES.find((c) => c.id === id);
      if (!cls) continue;
      const w = estimateWeatherliness(cls, "plain sail", 16);
      expect([id, w.closeHauledTwa]).toEqual([id, lies]);
      expect(Math.abs(w.madeGoodTwa - made), id).toBeLessThan(0.1);
    }
  });
  it("there is one for every kind the officers can name, the French brig-corvette by her own", () => {
    for (const [kind, id] of Object.entries(SAILS_AS)) expect(LIES[id], kind).toBeDefined();
    expect(SAILS_AS["brig-corvette"]).toBe("brig-corvette");
  });
});

it("our own ship is there by her own name: the Pelican in the first command, in the week's raid and wherever the career takes her", () => {
  const name = (w: World) => craftOf(w, WIND)[0]!.name;
  expect(name(SCENARIOS["first-command"]!.create(1))).toBe("Pelican");
  expect(name(raidLevel(1, raidOptionsFor(landingEnded(careerAtService("James Darrow"), "landed", 3))))).toBe("Pelican");
  expect(name(SCENARIOS["pilots-channel"]!.create(1))).toBe("Pelican");
});
