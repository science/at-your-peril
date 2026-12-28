/**
 * Mission 2 on the pages alone, its first part (docs/design/all-on-the-page.md, P7): from the summons to the flagship, by the dockyard, the castle at Mont Orgueil and the passengers, to the council before the
 * landing, and on deck with his orders before him. Nothing is typed at the terminal, and nothing is printed there that no page was sent. The four parts are begun from careers of their own, so that they may
 * be run side by side. Slow; skipped unless DECK_E2E=1 (./scripts/test.sh deck mission2). DECK_SHOTS=<folder> saves a picture of each thing that he is offered.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { careerAtService } from "../../src/cli/career.ts";
import { RUN } from "./e2e-support.ts";
import { careerAt, onThePageAlone, type PageGame } from "./page-only.ts";

describe.skipIf(!RUN)("mission 2 on the pages alone: from the summons to the night of the landing", () => {
  let g: PageGame;
  // The inn at Plymouth, which comes first, is played by e2e-evening.
  beforeAll(async () => { g = await onThePageAlone(careerAt(careerAtService("James Darrow"), "flagship"), { shots: "mission2-opening" }); }, 300_000);
  afterAll(async () => { await g?.end(); });

  it("each scene and page follows the last by what is offered on it, until he is on deck with his orders", async () => {
    const seen = new Set<string>();
    const o = await g.pressOn((x) => { seen.add(x.path); return x.title === "Your orders"; });
    expect(o.path).toBe("/deck/?view=old");
    expect(o.words).toMatch(/land the four persons embarked with you/);
    expect([...seen]).toContain("/scene/scene.html?career");
    expect(g.store.load()!.path[0]).toBe("a-particular-service");
    await g.shot("on-deck");
    expect(await g.unsent()).toEqual([]);
    expect(g.errors).toEqual([]);
  }, 600_000);
});
