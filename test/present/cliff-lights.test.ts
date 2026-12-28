/** Lanterns on the cliff path as the captain's page has them (the-cliff-path.md; all-on-the-page.md, P6): named for what the watch has told him of them, and remembered where they went from sight. */
import { describe, expect, it } from "vitest";
import { cliffLevel } from "../../src/cli/cliff-level.ts";
import { HAND_LANTERN } from "../../src/orders/cliff.ts";
import { stepWorld, type World } from "../../src/orders/world.ts";
import { captainFrame } from "../../src/present/captain-frame.ts";
import { lightLabels } from "../../tools/deck/src/night.ts";
import { keptGame } from "../support/kept.ts";
import { createSession } from "../../src/cli/session.ts";

const until = (w: World, done: () => boolean) => { for (let i = 0; i < 20_000 && !done(); i++) stepWorld(w); expect(done()).toBe(true); };
/** Seed 3: three lanterns together from the westward, told, with the round's own on the path before them. */
const three = keptGame(() => createSession(cliffLevel(3), { scenario: "cliff-path", seed: 3, autoPause: "off" }), (s) => { const w = s.clock.world; until(w, () => !!w.cliff!.watch?.follows.company?.told); return ""; });

describe("lanterns on the cliff in the captain's frame", () => {
  it("each lantern is a light of its own, and those together have one name between them, with no range he was not told", () => {
    const w = three().s.clock.world, lights = captainFrame(w).lights!.filter((l) => l.id?.startsWith("cliff:"));
    expect(lights.filter((l) => l.id === "cliff:company")).toHaveLength(3);
    const labels = lightLabels(lights, []).map((l) => [l.name, l.words]);
    expect(labels).toEqual(expect.arrayContaining([["three lanterns on the cliff", ""], ["the lantern on the cliff", ""]]));
    expect(labels).toHaveLength(2);
    expect(HAND_LANTERN).toBeGreaterThan(1000); // metres: it had been shown him as "2778 miles"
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
