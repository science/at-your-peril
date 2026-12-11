import { describe, expect, it } from "vitest";
import { env, frigate, run, toKnots } from "./support.ts";

describe("a drag over the side (the-wreck.md, model 1)", () => {
  // Wind from the north, force 4; she reaches west with the wind on her starboard beam, her rudder amidships.
  const e = env(0, 13);

  it("leaves her as she was when nothing drags", () => {
    const a = frigate("topsails", 270, 6), b = frigate("topsails", 270, 6);
    b.dragging = [];
    run(a, e, 60);
    run(b, e, 60);
    expect(b.u).toBe(a.u);
    expect(b.heading).toBe(a.heading);
  });

  it("slows her and pulls her head toward its side", () => {
    const clear = frigate("topsails", 270, 6), wreck = frigate("topsails", 270, 6);
    wreck.dragging = [{ id: "wreck", x: 0, y: 6, cdA: 20 }]; // abreast her mainmast, at her starboard side
    let turned = 0;
    run(clear, e, 30, { holdHeading: true });
    run(wreck, e, 30, { holdHeading: true });
    expect(toKnots(wreck.u)).toBeLessThan(toKnots(clear.u) - 0.5);
    // Free to turn: she turns to starboard, toward the drag, and the clear ship hardly at all.
    const a = frigate("topsails", 270, 6), b = frigate("topsails", 270, 6);
    b.dragging = [{ id: "wreck", x: 0, y: 6, cdA: 20 }];
    run(a, e, 20);
    run(b, e, 20, { each: () => { turned = b.heading; } });
    const turn = (h: number) => ((h - 270 + 540) % 360) - 180;
    expect(turn(turned) - turn(a.heading)).toBeGreaterThan(3);
  });
});
