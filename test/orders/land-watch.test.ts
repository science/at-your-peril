/**
 * The land made out, and where a place lies (docs/design/night-and-boats.md, NB12; T89): found by the landing level's
 * UAT, where the player could not find the cove.
 */
import { describe, expect, it } from "vitest";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { landInSight, whereAnswer } from "../../src/orders/land-watch.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { describeEvent } from "../../src/present/text.ts";

function run(w: World, seconds: number): GameEvent[] {
  const out: GameEvent[] = [];
  const end = w.t + seconds;
  while (w.t < end) out.push(...stepWorld(w));
  return out;
}

/** The landing with no landfall error: the master's reckoning where she is. */
function exact(w: ReturnType<typeof landingLevel>): ReturnType<typeof landingLevel> {
  w.reckoned!.x = ours(w).ship.x;
  w.reckoned!.y = ours(w).ship.y;
  return w;
}

describe("where a place lies, by the master's reckoning", () => {
  it("the cove, the beach and the land bear south of her, three and a half miles off; the light is not yet seen", () => {
    const w = exact(landingLevel(1));
    // Each with how far he would trust his reckoning (reckoning-doubt.test.ts).
    expect(whereAnswer(w, "cove")).toBe("The cove bears south, 3.5 miles, by account, sir. No fix since we lost Jersey: I'd not swear to her within two miles.");
    expect(whereAnswer(w, "beach")).toBe("The cove bears south, 3.5 miles, by account, sir. No fix since we lost Jersey: I'd not swear to her within two miles.");
    expect(whereAnswer(w, "land")).toMatch(/^The nearest land bears (south|south by (east|west)), 3(\.5)? miles, by account, sir\. No fix since we lost Jersey/);
    expect(whereAnswer(w, "light")).toBe("We've seen no light yet, sir.");
    expect(whereAnswer(w, "harbour")).toBe("I have no harbour on the chart, sir.");
  });

  it("is said from where he reckons her, not where she is", () => {
    const w = exact(landingLevel(1));
    run(w, 60);
    // Set a kilometre east without his knowing: the cove still bears south by his account.
    ours(w).ship.x += 1000;
    expect(whereAnswer(w, "cove")).toMatch(/^The cove bears south, /);
  });
});

describe("the land made out", () => {
  it("is reported at the start, by day, three miles off", () => {
    const w = landingLevel(1);
    const seen = run(w, 60).filter((e) => e.type === "LandSighted");
    expect(seen).toHaveLength(1);
    expect(seen[0]!.data).toMatchObject({ again: false, dark: false });
    expect(describeEvent(seen[0]!, w)).toMatch(/^Officer of the watch: Land in sight, sir, /);
    expect(run(w, 600).filter((e) => e.type === "LandSighted")).toHaveLength(0);
  });

  it("is lost in the dark three miles off, and made out again close in, a dark shore against the sky", () => {
    const w = landingLevel(1);
    run(w, 60);
    w.t = 11 * 3600;
    expect(landInSight(w)).toBeNull();
    // On a dark night the land is made out within about a kilometre: she is put four cables off the cove's beach.
    ours(w).ship.y = 100;
    ours(w).ship.heading = 180;
    const seen = run(w, 60).filter((e) => e.type === "LandSighted");
    expect(seen).toHaveLength(1);
    expect(seen[0]!.data).toMatchObject({ again: true, dark: true });
    expect(describeEvent(seen[0]!, w)).toMatch(/^Officer of the watch: The land, sir, .*: a dark shore against the sky, close\.$/);
  });
});
