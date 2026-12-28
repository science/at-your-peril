/** Lanterns on the cliff path as the captain's page has them (the-cliff-path.md; all-on-the-page.md, P6): named for what the watch has told him of them, and remembered where they went from sight. */
import { describe, expect, it } from "vitest";
import { cliffLevel } from "../../src/cli/cliff-level.ts";
import { pickupWatchedLevel } from "../../src/cli/pickup-watched-level.ts";
import { HAND_LANTERN } from "../../src/orders/cliff.ts";
import { stepWorld, type World } from "../../src/orders/world.ts";
import { captainFrame } from "../../src/present/captain-frame.ts";
import { lightLabels } from "../../tools/deck/src/night.ts";
import { keptGame } from "../support/kept.ts";
import { createSession } from "../../src/cli/session.ts";

const until = (w: World, done: () => boolean) => { for (let i = 0; i < 20_000 && !done(); i++) stepWorld(w); expect(done()).toBe(true); };
/** Seed 3: three lanterns together from the westward, told, with the round's own on the path before them. */
const three = keptGame(() => createSession(cliffLevel(3), { scenario: "cliff-path", seed: 3, autoPause: "off" }), (s) => { const w = s.clock.world; until(w, () => !!w.cliff!.watch?.follows.company?.told); return ""; });

describe("her officer's flashes from the sand", () => {
  it("are seen as they are told: one when she takes it, and two when they are all out of her or all in", () => {
    const w = createSession(pickupWatchedLevel(1), { scenario: "pickup-watched", seed: 1, autoPause: "off" }), world = w.clock.world, me = world.ships[0]!.ship;
    expect(captainFrame(world).night?.flashes).toEqual([]);
    world.cliff!.watch = { ...world.cliff!.watch, follows: {}, flashed: [{ t: world.t, count: 1, said: "One flash from the beach", x: me.x + 200, y: me.y - 900 }, { t: world.t + 1, count: 2, said: "Two flashes from the beach", x: me.x + 200, y: me.y - 900 }] } as never;
    expect(captainFrame(world).night!.flashes.map((f) => [f.what, f.said])).toEqual([["light", "One flash from the beach"], ["light", "Two flashes from the beach"], ["light", "Two flashes from the beach"]]);
  });
});

describe("lanterns on the cliff in the captain's frame", () => {
  it("each lantern is a light of its own, and those together have one name between them, with no range he was not told", () => {
    const w = three().s.clock.world, lights = captainFrame(w).lights!.filter((l) => l.id?.startsWith("cliff:"));
    expect(lights.filter((l) => l.id === "cliff:company")).toHaveLength(3);
    const labels = lightLabels(lights, []).map((l) => [l.name, l.words]);
    expect(labels).toEqual(expect.arrayContaining([["three lanterns on the cliff", ""], ["the lantern on the cliff", ""]]));
    expect(labels).toHaveLength(2);
    expect(HAND_LANTERN).toBeGreaterThan(1000); // metres: it had been shown him as "2778 miles"
  });
  it("one going away from the beach is named so: with two rounds on the path, it is the other that matters", () => {
    const w = createSession(pickupWatchedLevel(1), { scenario: "pickup-watched", seed: 1, autoPause: "off" }).clock.world, n = w.cliff!;
    until(w, () => n.parties.some((p) => n.watch?.follows[p.id]?.told && !n.watch.follows[p.id]!.gone));
    const p = n.parties.find((x) => n.watch!.follows[x.id]?.told && !n.watch!.follows[x.id]!.gone)!, k = n.watch!.follows[p.id]!, name = () => captainFrame(w).lights!.find((l) => l.id === `cliff:${p.id}`)!.name;
    k.way = Math.sign(p.x) || 1;
    expect(name()).toBe("the lantern on the cliff, going away");
    k.way = -k.way;
    expect(name()).toBe("the lantern on the cliff");
  });
  it("put out, they are remembered where they were, and how they went", () => {
    const w = three().s.clock.world, k = () => w.cliff!.watch!.follows.company!;
    until(w, () => !!k().gone && w.t - k().gone!.t > 60);
    expect(captainFrame(w).lightsSeen).toEqual(expect.arrayContaining([expect.objectContaining({ id: "cliff:company", name: "three lanterns on the cliff", character: "gone out" })]));
    // Gone down to the sand in the dark, which nobody on board has seen: they are where they were last seen.
    until(w, () => w.cliff!.parties.find((p) => p.id === "company")!.doing === "down");
    expect(captainFrame(w).lightsSeen!.find((l) => l.id === "cliff:company")!.name).toBe("three lanterns on the cliff");
    until(w, () => !k().gone || w.t - k().gone!.t > 901);
    expect((captainFrame(w).lightsSeen ?? []).some((l) => l.id === "cliff:company")).toBe(false);
  });
});
