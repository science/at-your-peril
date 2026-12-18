import { describe, expect, it } from "vitest";
import { sailLook } from "../../tools/deck/src/geometry.ts";
import { clipOutline, wallRadius, fogDensity, lerpAngle, offsetToScene, reefSail, relativeBearing, swingForeAft, swingSquare, yawOf, bodyToScene, horizonDip, raiseGlass, lowerGlass, glassAim, steadyStep, swayFactor, STEADY, pitchShown, nextPitchSetting, type Steadying } from "../../tools/deck/src/geometry.ts";
import { curvatureDrop, horizonDistance } from "../../src/core/horizon.ts";

const close = (a: number[], b: number[]) => a.forEach((v, i) => expect(v).toBeCloseTo(b[i]!, 6));

describe("the deck page's geometry (the-captains-view.md, the page)", () => {
  it("puts a thing east and north of the ship east and north in the scene, lowered by the curve of the sea", () => {
    close(offsetToScene(1000, 0), [1000, -curvatureDrop(1000), 0]);
    close(offsetToScene(0, 9000), [0, -curvatureDrop(9000), -9000]);
  });

  it("puts the sea's horizon where the picture draws it: the least angle below level to the lowered sea", () => {
    for (const eye of [4, 6, 30]) {
      let least = Infinity;
      for (let d = 100; d < 60_000; d += 10) least = Math.min(least, Math.atan2(eye + curvatureDrop(d), d));
      expect(horizonDip(eye)).toBeCloseTo(least / (Math.PI / 180), 4);
    }
    // It lies where the rule of sight puts the horizon, a little below level: under a tenth of a degree from the quarterdeck.
    const d = horizonDistance(6);
    expect(Math.atan2(6 + curvatureDrop(d), d) / (Math.PI / 180)).toBeCloseTo(horizonDip(6), 6);
    expect(horizonDip(6)).toBeGreaterThan(0.05);
    expect(horizonDip(6)).toBeLessThan(0.1);
  });

  it("raises the glass level on the horizon, on the bearing the eye was looking, and lowers it to where the eye was", () => {
    const eye = { yaw: 40, pitch: -25, glass: false, eyePitch: -25 };
    const up = raiseGlass(eye, 6);
    expect(up).toMatchObject({ yaw: 40, glass: true, eyePitch: -25 });
    expect(up.pitch).toBeCloseTo(-horizonDip(6), 9);
    const down = lowerGlass({ ...up, yaw: 55, pitch: 3 });
    expect(down).toMatchObject({ yaw: 55, pitch: -25, glass: false });
  });

  it("steadies the glass while the button is held: settling over two seconds, steady to ten, then the arms tire", () => {
    let s: Steadying = { heldFor: 0, effort: 0 };
    const hold = (seconds: number, held = true) => { for (let t = 0; t < seconds - 1e-9; t += 0.05) s = steadyStep(s, held, 0.05); };
    expect(swayFactor(s)).toBe(1);
    hold(1);
    expect(swayFactor(s)).toBeLessThan(1);
    expect(swayFactor(s)).toBeGreaterThan(STEADY.least);
    hold(1.5);
    expect(swayFactor(s)).toBeCloseTo(STEADY.least, 6);
    hold(6.5); // 9 s
    expect(swayFactor(s)).toBeCloseTo(STEADY.least, 6);
    hold(4); // 13 s: tired, swaying as before though still held
    expect(swayFactor(s)).toBe(1);
    // Let go: it sways at once. Pressed again straight away, the arms are still tired.
    hold(0.1, false);
    expect(swayFactor(s)).toBe(1);
    hold(3);
    expect(swayFactor(s)).toBe(1);
  });

  it("steadies again after a rest as long as half the time it was held", () => {
    let s: Steadying = { heldFor: 0, effort: 0 };
    const hold = (seconds: number, held = true) => { for (let t = 0; t < seconds - 1e-9; t += 0.05) s = steadyStep(s, held, 0.05); };
    hold(12);
    hold(6.5, false);
    hold(3);
    expect(swayFactor(s)).toBeCloseTo(STEADY.least, 6);
  });

  it("turns a ship's body axes to her heading: her bow east when she heads east, her starboard side south", () => {
    const yaw = yawOf(90);
    close(bodyToScene(10, 0, 0, yaw), [10, 0, 0]);
    close(bodyToScene(0, 5, 0, yaw), [0, 0, 5]);
    close(bodyToScene(10, 0, 3, yawOf(0)), [0, 3, -10]);
  });

  it("swings a square sail about its mast by its brace, as the god view does (90° square across)", () => {
    const sail: [number, number, number][] = [[2, -5, 10], [2, 5, 10]];
    close(swingSquare(sail, 2, 90).flat(), sail.flat());
    // Braced round to 60°: the starboard yardarm forward.
    const [l, r] = swingSquare(sail, 2, 60);
    close(r!, [2 + 5 * Math.cos(Math.PI / 3), 5 * Math.sin(Math.PI / 3), 10]);
    close(l!, [2 - 5 * Math.cos(Math.PI / 3), -5 * Math.sin(Math.PI / 3), 10]);
  });

  it("swings a fore-and-aft sail about its tack: sheeted to larboard for a positive brace", () => {
    const sail: [number, number, number][] = [[0, 0, 2], [0, 0, 12], [-8, 0, 2]];
    const [, , clew] = swingForeAft(sail, 30);
    close(clew!, [-8 * Math.cos(Math.PI / 6), -8 * Math.sin(Math.PI / 6), 2]);
  });

  it("takes a reef off the head of a sail", () => {
    const sail: [number, number, number][] = [[0, -5, 20], [0, 5, 20], [0, 6, 10], [0, -6, 10]];
    const reefed = reefSail(sail, 2);
    expect(Math.max(...reefed.map((p) => p[2]))).toBeLessThan(20);
    expect(Math.min(...reefed.map((p) => p[2]))).toBe(10);
  });

  it("clips a deck's outline to a part of her length", () => {
    const square: [number, number][] = [[5, 0], [5, 2], [-5, 2], [-5, 0]];
    const aft = clipOutline(square, -Infinity, 1);
    expect(Math.max(...aft.map((p) => p[0]))).toBeCloseTo(1, 9);
    expect(Math.min(...aft.map((p) => p[0]))).toBeCloseTo(-5, 9);
  });

  it("gives the fog a density that leaves 2% of a thing's contrast at the visible distance", () => {
    const d = fogDensity(1000);
    expect(Math.exp(-((d * 1000) ** 2))).toBeCloseTo(0.02, 6);
  });

  it("blends angles the short way round", () => {
    expect(lerpAngle(350, 10, 0.5)).toBeCloseTo(0, 6);
    expect(lerpAngle(10, 350, 0.25)).toBeCloseTo(5, 6);
  });

  it("gives a thing's bearing off the bow, + to starboard", () => {
    expect(relativeBearing(100, 0, 0)).toBeCloseTo(90, 6);
    expect(Math.abs(relativeBearing(-100, 0, 90))).toBeCloseTo(180, 6);
    expect(relativeBearing(0, 100, 90)).toBeCloseTo(-90, 6);
  });

  it("gives how far one sees on any bearing, between the frame's sixteen, round through north", () => {
    const seeTo = Array.from({ length: 16 }, (_, i) => (i === 0 ? 1000 : i === 15 ? 3000 : 5000));
    expect(wallRadius(seeTo, 0)).toBe(1000);
    expect(wallRadius(seeTo, 11.25)).toBeCloseTo(3000, 6);
    expect(wallRadius(seeTo, 360 - 11.25)).toBeCloseTo(2000, 6);
    expect(wallRadius(seeTo, 90)).toBe(5000);
  });
});

describe("the hull's plan made smooth", () => {
  it("passes through every point of the plan, keeps its transom straight, and is symmetrical", async () => {
    const { smoothOutline } = await import("../../tools/deck/src/geometry.ts");
    const { hullOutline } = await import("../../src/ship/outline.ts");
    const plan = hullOutline(44, 12), smooth = smoothOutline(plan, 6);
    for (const p of plan) expect(smooth.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-9)).toBe(true);
    expect(smooth).toHaveLength(plan.length * 6 - 6 + 1 - 1 + 1);
    // Half of it each side, the mirror of the other.
    const stbd = smooth.filter((q) => q[1] > 1e-9), larb = smooth.filter((q) => q[1] < -1e-9);
    expect(stbd.length).toBe(larb.length);
    for (const q of stbd) expect(larb.some((r) => Math.abs(r[0] - q[0]) < 1e-9 && Math.abs(r[1] + q[1]) < 1e-9)).toBe(true);
    // No point wider than her beam.
    expect(Math.max(...smooth.map((q) => Math.abs(q[1])))).toBeLessThanOrEqual(6 * 1.01);
  });
});

describe("how a sail looks", () => {
  const sail = { id: "main-course", stage: "set" as const, reef: 0, lost: false, split: false, flogging: false };
  it("shows a sail set, folds one in its gear, and furls the rest", () => {
    expect(sailLook(sail)).toEqual({ shown: true, reef: 0, gear: false, flogging: false, torn: false });
    expect(sailLook({ ...sail, stage: "gear" })).toMatchObject({ shown: false, gear: true });
    expect(sailLook({ ...sail, stage: "furled" })).toMatchObject({ shown: false, gear: false });
  });

  it("hangs a split sail from its yard in rags, flogging, whatever its stage; and shows nothing of one lost", () => {
    expect(sailLook({ ...sail, split: true })).toEqual({ shown: false, reef: 0, gear: false, flogging: true, torn: true });
    expect(sailLook({ ...sail, split: true, stage: "furled" }).torn).toBe(true);
    expect(sailLook({ ...sail, lost: true, split: true })).toEqual({ shown: false, reef: 0, gear: false, flogging: false, torn: false });
  });
});

describe("the pitch steadied (T4, the user 2026-12-11)", () => {
  it("shows her pitch whole, eased to a third, or not at all, and goes round the three in turn", () => {
    expect(pitchShown(6, "full")).toBe(6);
    expect(pitchShown(6, "eased")).toBeCloseTo(2, 6);
    expect(pitchShown(6, "steady")).toBe(0);
    expect(nextPitchSetting("full")).toBe("eased");
    expect(nextPitchSetting("eased")).toBe("steady");
    expect(nextPitchSetting("steady")).toBe("full");
  });
});

describe("the glass's aim mark (the user's UAT, 2026-12-17)", () => {
  const eye = 6, W = 1400, H = 860, FOV = 60;
  const gaze = (pitch: number) => ({ yaw: 30, pitch, glass: false, eyePitch: pitch });

  it("sits at the picture's centre when the eye already looks level on the horizon", () => {
    const at = glassAim(gaze(-horizonDip(eye)), eye, FOV, W, H)!;
    expect(at.x).toBeCloseTo(W / 2);
    expect(at.y).toBeCloseTo(H / 2);
  });

  it("sits on the horizon below the centre when the eye looks up, above it when the eye looks down", () => {
    expect(glassAim(gaze(10), eye, FOV, W, H)!.y).toBeGreaterThan(H / 2);
    expect(glassAim(gaze(-10), eye, FOV, W, H)!.y).toBeLessThan(H / 2);
    // Ten degrees above level: the horizon lies tan(10°+dip)/tan(30°) of the half height below the centre.
    const off = (10 + horizonDip(eye)) * Math.PI / 180;
    expect(glassAim(gaze(10), eye, FOV, W, H)!.y).toBeCloseTo(H / 2 + (H / 2) * Math.tan(off) / Math.tan(Math.PI / 6), 6);
  });

  it("is none when the horizon is out of the picture (the eye looking aloft)", () => {
    expect(glassAim(gaze(45), eye, FOV, W, H)).toBeNull();
  });

  it("agrees with the glass: raised, the glass looks where the mark was, so the mark comes to the centre of the glass's picture", () => {
    for (const pitch of [-20, -2, 0, 12]) {
      const raised = raiseGlass(gaze(pitch), eye);
      expect(raised.yaw).toBe(30);
      const at = glassAim(raised, eye, FOV / 8, W, H)!;
      expect(at.x).toBeCloseTo(W / 2);
      expect(at.y).toBeCloseTo(H / 2);
    }
  });
});
