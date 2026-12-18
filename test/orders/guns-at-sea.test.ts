/**
 * The guns at sea, at quarters and run out (every-order-understood.md, section 3; O2; the user's
 * answers of 2026-12-07; docs/references/gunnery.md section 4.9):
 * - at sea every gun is housed, lashed for sea and loaded, both sides, and its charge is stale;
 * - clearing for action takes six minutes (a skilled company, for now), casts every gun loose and,
 *   the officers of the quarters being skilled, draws the stale charges and loads fresh, with no
 *   powder taken from an exercise's issue;
 * - "run out" only hauls a loaded gun out: about 15 s for an average crew on a level deck, longer to
 *   windward as she heels, and 5 s more for tricing up the shut ports; the round is unchanged.
 */
import { describe, expect, it } from "vitest";
import { reloadCycle } from "../../src/crew/gun-drill.ts";
import { castLoose, gunsOf, gunsReadyIn, issuePowder, runOut } from "../../src/orders/guns.ts";
import { beatToQuarters, CLEAR_FOR_ACTION } from "../../src/orders/quarters.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { GUN_KINDS } from "../../src/ship/guns.ts";
import { frigateAtSea, sail } from "./support.ts";

const guns = (w: World) => Object.values(gunsOf(ours(w)).state);

function cleared(opts: { gunnery?: number } = {}): World {
  const w = frigateAtSea({ preset: "bare poles", windKn: 10, speedKn: 0, heading: 90 });
  if (opts.gunnery !== undefined) ours(w).ship.crew = { ...ours(w).ship.crew, gunnery: opts.gunnery };
  beatToQuarters(w);
  sail(w, CLEAR_FOR_ACTION + 1);
  return w;
}

describe("the guns at sea", () => {
  it("are housed, secured and loaded with round shot, both sides, the charge stale", () => {
    const w = frigateAtSea();
    expect(guns(w).length).toBeGreaterThan(40);
    for (const s of guns(w)) {
      expect(s.stage).toBe("secured");
      expect(s.loaded).toEqual({ shot: "round", blank: false, fresh: false });
    }
  });
});

describe("clearing for action", () => {
  it("takes six minutes, the time for a skilled company", () => {
    expect(CLEAR_FOR_ACTION).toBe(360);
    const w = frigateAtSea();
    expect(beatToQuarters(w)).toEqual({ ok: true, seconds: 360 });
  });

  it("casts every gun loose and loads it fresh, drawing nothing from the day's issue", () => {
    const w = frigateAtSea({ preset: "bare poles", windKn: 10, speedKn: 0, heading: 90 });
    const issue = issuePowder(w, 1.5, false);
    beatToQuarters(w);
    sail(w, CLEAR_FOR_ACTION - 5);
    expect(guns(w).every((s) => s.stage === "secured")).toBe(true);
    sail(w, 10);
    for (const s of guns(w)) {
      expect(s.stage).toBe("cast-loose");
      expect(s.loaded).toEqual({ shot: "round", blank: false, fresh: true });
    }
    expect(gunsOf(ours(w)).powder!.left).toBe(issue.issued);
  });

  it("leaves nothing for 'cast loose your guns' to do", () => {
    expect(castLoose(cleared())).toEqual({ ok: false, why: "done already" });
  });
});

describe("running out", () => {
  it("takes some 20 s on a level deck for an average crew: 15 s hauling out and 5 s tricing up the ports", () => {
    const w = cleared();
    gunsOf(ours(w)).steady = true; // the drill's mean times (ragged fire: ragged-fire.test.ts)
    ours(w).ship.heel = 0;
    expect(runOut(w, "starboard")).toEqual({ ok: true, seconds: 20 });
    sail(w, 21);
    const v = ours(w);
    for (const g of v.cls.armament!.filter((x) => x.side === "starboard" && GUN_KINDS[x.kind]!.drill === 1)) expect(gunsOf(v).state[g.id]!.stage).toBe("run-out");
  });

  it("is quicker for a crack crew", () => {
    const w = cleared({ gunnery: 1 });
    ours(w).ship.heel = 0;
    expect(gunsReadyIn(w, "starboard")).toBe(0);
    const r = runOut(w, "starboard");
    expect(r.ok && r.seconds).toBeCloseTo(20 * 70 / 120, 5);
  });

  it("is slower to windward, the guns hauled uphill as she heels: some 30 s more at 15 degrees", () => {
    const w = cleared();
    ours(w).ship.heel = 15; // listing to starboard: the larboard side is raised
    const up = runOut(w, "larboard"), down = runOut(w, "starboard");
    expect(up.ok && up.seconds).toBe(50);
    expect(down.ok && down.seconds).toBe(20);
  });

  it("leaves the round as it was: 120 s for an average crew at a long 18-pounder", () => {
    expect(reloadCycle(GUN_KINDS["long-18"]!, 0.5)).toBe(120);
  });
});
