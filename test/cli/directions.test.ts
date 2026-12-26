/**
 * The sailing directions read below (T104, docs/design/sailing-directions.md): `directions` lists the sets for the coast
 * she is on, `directions <n>` reads one; the book is in the cabin, so on deck the captain is told to go below.
 */
import { describe, expect, it } from "vitest";
import { pilotageTrial } from "../../src/cli/pilotage-level.ts";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { createSession, execute, tick, type Session } from "../../src/cli/session.ts";
import { runTo } from "../../src/time/controller.ts";
import type { World } from "../../src/orders/world.ts";

const run = (s: Session, seconds: number) => {
  const end = s.clock.world.t + seconds;
  while (s.clock.world.t < end - 1e-9) { runTo(s.clock, Math.min(end, s.clock.world.t + 10)); tick(s, 0); }
};
function below(w: World): Session {
  const s = createSession(w, { autoPause: "off" });
  s.clock.paused = false; // the walk takes time (T231)
  execute(s, "go below");
  run(s, 20);
  return s;
}

describe("the sailing directions, read below", () => {
  it("on deck: the book is below", () => {
    const s = createSession(pilotageTrial(1, { par: false }), { autoPause: "off" });
    expect(execute(s, "directions")).toEqual(["(The sailing directions are below. Go below to read them.)"]);
  });

  it("below: the sets for this coast, each by its title and source", () => {
    const out = execute(below(pilotageTrial(1, { par: false })), "directions").join("\n");
    expect(out).toContain("SAILING DIRECTIONS for the bay of Saint-Brieuc");
    expect(out).toMatch(/1\. Cape Frehel and La Fresnaye bay \(Faden, Le Petit Neptune Français, 1793, p\. 41\)/);
    expect(out).toMatch(/2\. Erquy road \(Remarks from the notes of the Jersey pilots\)/);
    expect(out).toMatch(/3\. From Cape Frehel to the Isles of Bréhat \(Faden, Le Petit Neptune Français, 1793, p\. 41\)/);
    expect(out).toContain("directions 2");
  });

  it("reads one: Faden's with his own note on French fathoms, and ours in English", () => {
    const s = below(pilotageTrial(1, { par: false }));
    const faden = execute(s, "directions 1").join("\n");
    expect(faden).toContain("BAYE DE LA FRESNAYE.");
    expect(faden).toContain("anchor in 8 or 9 fathoms, coarse gravel");
    expect(faden).toContain("All the soundings in the following Directions are in French fathoms");
    // The user's choice (T104, through the coordinator): the master gives Faden's depths in ours, and what the road
    // leaves at low water by our chart.
    expect(faden).toMatch(/Master: His 8 or 9 French fathoms are 7 or 8 of ours, sir\. At low water springs our chart gives his road but (\d|\d½|½) fathoms?\.$/);
    const erquy = execute(s, "directions 2").join("\n");
    expect(erquy).toContain("bring the pitch of the Cape to bear S by W");
    expect(erquy).toContain("The soundings in these remarks are in English fathoms.");
    expect(execute(s, "directions 9")).toEqual(["(There are 3 sets of directions for this coast: directions 1 to 3.)"]);
  });

  it("the landing's coast has none", () => {
    expect(execute(below(landingLevel(1)), "directions")).toEqual(["(The sailing directions say nothing of this coast.)"]);
  });
});
