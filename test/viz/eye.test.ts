import { describe, expect, it } from "vitest";
import { ENEMY_LAYERS, mindPanelShown, pageParams, shownLayers, shownShip } from "../../tools/viz/src/eye.ts";
import type { Layers } from "../../tools/viz/src/render.ts";
import type { ShipFrame } from "../../src/inspect/frame.ts";

const ALL: Layers = {
  grid: true, wind: true, objects: true, course: true, track: true, events: true, nav: true, deadAngle: true,
  hull: true, rig: true, sailForces: true, rudder: true, motion: true, forces: true, intent: true, ghost: true, mind: true,
};

describe("the captain's eye (the-opposing-captain.md, P6)", () => {
  it("leaves out every enemy layer, and only those", () => {
    const shown = shownLayers(ALL, true);
    for (const k of ENEMY_LAYERS) expect(shown[k], k).toBe(false);
    for (const k of Object.keys(ALL) as (keyof Layers)[]) if (!(ENEMY_LAYERS as readonly string[]).includes(k)) expect(shown[k], k).toBe(true);
    expect(ENEMY_LAYERS).toContain("mind");
    expect(ENEMY_LAYERS).toContain("ghost");
  });

  it("changes nothing without it", () => {
    expect(shownLayers(ALL, false)).toEqual(ALL);
    expect(mindPanelShown(false)).toBe(true);
  });

  it("hides his mind panel, and his mind from the inspector", () => {
    expect(mindPanelShown(true)).toBe(false);
    const ship = { id: "circe", mind: { plan: { kind: "rake" } } } as unknown as ShipFrame;
    expect(shownShip(ship, true)).not.toHaveProperty("mind");
    expect(shownShip(ship, false)).toHaveProperty("mind");
  });
});

describe("the page's one-frame mode", () => {
  it("reads the recording, the time, the captain's eye and the bare map from the query", () => {
    expect(pageParams("?recording=/games/a.frames.jsonl&t=1260&eye=1&bare=1")).toEqual({ recording: "/games/a.frames.jsonl", t: 1260, captainsEye: true, bare: true });
    expect(pageParams("")).toEqual({ recording: null, t: null, captainsEye: false, bare: false });
    expect(pageParams("?eye=0&t=x")).toMatchObject({ captainsEye: false, t: null });
  });
});
