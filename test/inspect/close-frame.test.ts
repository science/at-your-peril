/** The god view of ships that touch and what holds them (frame.ts `close`; boarding-while-fighting.md, B4), and its words. */
import { describe, expect, it } from "vitest";
import { snapshot } from "../../src/inspect/frame.ts";
import { addVessel, createWorld, ours, stepWorld, type World } from "../../src/orders/world.ts";
import { lash, throwGrapnels } from "../../src/orders/holds.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { closeLines, holdState, holdText } from "../../tools/viz/src/words.ts";
import { F5_WEATHERLINESS } from "../orders/support.ts";

function abreast(gap: number, boarding = true): World {
  const w = createWorld({ cls: ALBATROSS, name: "Pelican", preset: "bare poles", heading: 0, speedKn: 0, wind: { from: 180, kn: 2 }, seed: 1, weatherliness: F5_WEATHERLINESS });
  if (boarding) w.boarding = true;
  addVessel(w, { id: "brig", cls: ALBATROSS, name: "Vigilante", preset: "bare poles", heading: 0, speedKn: 0, x: ALBATROSS.hull.beam + gap, y: 0, weatherliness: F5_WEATHERLINESS });
  return w;
}
const name = (id: string) => (id === "brig" ? "Vigilante" : "Pelican");

describe("what the god view is sent", () => {
  it("nothing with the option off, or with nothing near", () => {
    expect("close" in snapshot(abreast(-0.2, false))).toBe(false);
    expect("close" in snapshot(abreast(40))).toBe(false);
  });

  it("each hold from end to end with its strain and what it parts at, and the men at the ropes", () => {
    const w = abreast(0.3);
    throwGrapnels(w, ours(w), w.ships[1]!); lash(w, ours(w), w.ships[1]!);
    for (let i = 0; i < 40; i++) stepWorld(w);
    expect(snapshot(w).close!.work.map((x) => x.what).sort()).toEqual(["grapnels", "lash"]);
    for (let i = 0; i < 160; i++) stepWorld(w);
    const k = snapshot(w).close!, l = k.holds.find((h) => h.kind === "lashing")!;
    expect(l.strength! / 1000).toBeCloseTo(209, 0);
    expect(Math.hypot(l.from.x - l.to.x, l.from.y - l.to.y)).toBeLessThan(2);
    expect(closeLines(k, w.t, name).join("\n")).toMatch(/Pelican to Vigilante: lashing: \d+ of 209 kN, most \d+/);
    expect(JSON.parse(JSON.stringify(k))).toEqual(k); // it goes to the page as it is
  });

  it("a bowsprit across: from her stem to its end, and where it comes in; taking the picture changes nothing", () => {
    const w = abreast(0), h = w.ships[1]!.ship;
    Object.assign(h, { heading: 300, x: 17, y: -12 });
    const state = () => JSON.stringify([w.solids, w.holds, w.rng, w.ships.map((v) => [v.ship.x, v.ship.y, v.ship.heading, v.ship.pulls])]), before = state(), k = snapshot(w).close!;
    expect(k.bowsprits).toHaveLength(1);
    expect(k.bowsprits[0]).toMatchObject({ of: "brig", over: ours(w).id });
    expect(state()).toBe(before);
    expect(closeLines(k, w.t, name)[0]).toMatch(/Vigilante's (bowsprit|jib-boom) over Pelican's (forecastle|waist|quarterdeck)/);
  });
});

describe("its words", () => {
  const h = { kind: "grapnel", by: "a", other: "b", from: { x: 0, y: 0 }, to: { x: 1, y: 0 }, strain: 12_000, peak: 20_000, strength: 30_000 } as const;
  it("say the strain, and how near it is to parting", () => {
    expect(holdText(h)).toBe("grapnel: 12 of 30 kN, most 20");
    expect([12_000, 18_000, 25_000].map((strain) => holdState({ ...h, strain }))).toEqual(["easy", "hard", "parting"]);
    const { strength: _, ...bare } = h;
    expect(holdState({ ...bare, kind: "bowsprit", aside: 1.4 })).toBe("pressing");
    expect(holdText({ ...bare, kind: "bowsprit", mast: "main", aside: 1.43 })).toBe("bowsprit in the shrouds (main): pressing 12 kN, 1.4 m aside");
  });
  it("say the harm", () => expect(closeLines({ touching: [], bowsprits: [], holds: [], work: [], hurt: [{ ship: "brig", bulwarks: 1, chains: ["main larboard"], shrouds: { "fore:larboard": 2 } }] }, 0, name))
    .toEqual(["Vigilante: bulwark stove in 1 place, main larboard chains gone, 2 fore larboard shrouds parted"]));
});
