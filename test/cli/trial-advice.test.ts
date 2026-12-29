/**
 * A sea trial by a captain who knows nothing of it and only asks (scripts/yes-man.ts, 2026-12-28: with the hoy getting away the
 * master answered "She's doing very well as she is, sir" for fourteen hours): "What do I do now?" gives the trial's next step
 * and the order for it, until the trial is done.
 */
import { describe, expect, it } from "vitest";
import { startLevel, type LevelOptions } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { ours } from "../../src/orders/world.ts";
import { doAsTold } from "../../scripts/plain-captain.ts";

const level = (name: string): Session => {
  const r = startLevel(name, { seed: 1, autoPause: "normal", station: null, save: null, replay: null, damage: null, par: false } as LevelOptions);
  if ("error" in r) throw new Error(r.error);
  return r.session;
};

describe("what do I do now, in a sea trial", () => {
  it.each(["hoy", "boat", "bring-to", "pilotage"])("%s: doing as he is told and no more, he has it accomplished", (name) => {
    const s = level(name), w = s.clock.world, told: string[] = [];
    try {
      doAsTold(s, (line) => {
        if (w.exercise!.result) throw "done";
        told.push(line);
        const said = execute(s, line).join("\n");
        expect(said, line).not.toMatch(/don't understand|no question waiting|Beg pardon/);
        return said;
      }, 60);
    } catch (e) { if (e !== "done") throw e; }
    expect(w.exercise!.result?.accomplished, told.join("; ")).toBe(true);
  });

  it("at the mark, he is told of the guns as soon as she is brought to, and not when she has drifted on to the cask: one bringing to, and a good shot of it", () => {
    const s = level("great-guns"), w = s.clock.world, told: string[] = [], ex = w.exercise!;
    if (ex.kind !== "mark") throw new Error("not the mark");
    const cask = w.objects.find((o) => o.id === ex.mark.target)!;
    let first: number | null = null;
    try {
      doAsTold(s, (line) => {
        told.push(line);
        const said = execute(s, line).join("\n");
        if (/First gun, sir/.test(said)) { first = Math.hypot(cask.x - ours(w).ship.x, cask.y - ours(w).ship.y); throw "firing"; }
        return said;
      }, 40);
    } catch (e) { if (e !== "firing") throw e; }
    expect(told.filter((x) => /^bring to by/.test(x)), told.join("; ")).toHaveLength(1);
    expect(told).toContain("run out the starboard guns and fire as they bear");
    expect(first).not.toBeNull();
    expect(first!).toBeLessThan(1.5 * ex.mark.range);
  });

  it("a trial finished, or an order in hand that serves it, he has nothing to add", () => {
    const s = level("hoy");
    expect(execute(s, "what do I do now?").join()).toMatch(/\(beat to quarters\)$/);
    execute(s, "beat to quarters");
    expect(execute(s, "what do I do now?").join()).toMatch(/\(sail the course\)$/);
    execute(s, "sail the course");
    expect(execute(s, "what do I do now?").join()).toMatch(/I intend to sail the course/);
  });
});
