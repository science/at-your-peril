/**
 * T157 (the user's UAT, 2026-12-21: "a bunch of flickering labels"): strangers alike are told apart by where they lie
 * (T144), and the words were worked out afresh from our heading each time they were said, so a sail near the line
 * between "ahead" and "on the larboard bow" changed her words with every yaw of a degree, and the others alike with
 * her. The bearing she is named by is now held in the book, and moved only when she is well past the line.
 */
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute } from "../../src/cli/session.ts";
import { runTo } from "../../src/time/controller.ts";
import { nameOf } from "../../src/orders/known.ts";
import { ours } from "../../src/orders/world.ts";

describe("a stranger's words hold while she lies where she did (T157)", () => {
  it("the user's opening (seed 69910): steady on her course, no stranger's words change twice within half a minute; turning, not within 5 s", () => {
    const r = startLevel("first-command", { seed: 69910, autoPause: "off", station: null, save: null, replay: null });
    if ("error" in r) throw new Error(r.error);
    const s = r.session, w = s.clock.world;
    for (const l of ["run up french colours", "course ene", "make all sail she will bear"]) execute(s, l);
    const last = new Map<string, { words: string; t: number }>(), quick: string[] = [];
    for (let i = 0; i < 420; i++) {
      runTo(s.clock, w.t + 1);
      for (const k of Object.values(ours(w).known?.list ?? {})) {
        if (k.kind !== "vessel" || k.named) continue;
        const words = nameOf(w, k), was = last.get(k.id);
        if (was && was.words !== words) {
          if (w.t - was.t < (w.t > 120 ? 30 : 5)) quick.push(`${w.t}: ${k.id} ${was.words} -> ${words}`);
          last.set(k.id, { words, t: w.t });
        } else if (!was) last.set(k.id, { words, t: w.t });
      }
    }
    expect(w.t).toBeGreaterThan(400);
    expect(quick).toEqual([]);
  });
});
