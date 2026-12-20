/**
 * "Send men back to the guns", "shift work crews back to the starboard guns" (T96 item 4; the user's journal at 6080, read
 * as the pumps): the first lieutenant recalls the repair parties, least pressing first, until the crews of the side named
 * have their men. Their work stands till it is ordered again.
 */
import { describe, expect, it } from "vitest";
import { gunsOf } from "../../src/orders/guns.ts";
import { partyOf, surplusLeft } from "../../src/orders/parties.ts";
import { recallToGuns } from "../../src/orders/recall.ts";
import { orderRepair } from "../../src/orders/repairs.ts";
import { lieutenantChecks } from "../../src/orders/lieutenant.ts";
import { enforce, rulingsOf } from "../../src/orders/rulings.ts";
import { workAnswer } from "../../src/orders/work.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { engaged, hold } from "./support.ts";

/**
 * At quarters with two masts wounded and fished at once: the foremast by the hands to spare alone, the mainmast by men
 * from the after guns' crews.
 */
function fishingAll(): World {
  const w = engaged();
  const me = ours(w);
  me.ship.wounded = { "fore-lower": 0.6, "main-lower": 0.6 };
  orderRepair(w, me, { what: "mast", section: "fore-lower", men: surplusLeft(me) });
  orderRepair(w, me, { what: "mast", section: "main-lower", from: "guns" }); // T131: named, else the trimmers come first
  enforce(w, me);
  return w;
}

const thinned = (w: World) => Object.keys(gunsOf(ours(w)).men ?? {}).length;

describe("men sent back to the guns from the work in hand", () => {
  it("the fixture: the work has thinned some crews", () => {
    expect(thinned(fishingAll())).toBeGreaterThan(0);
  });

  it("recalls parties until every crew has its men, and leaves the rest at work", () => {
    const w = fishingAll(), me = ours(w);
    const r = recallToGuns(w, me);
    expect(r.ok).toBe(true);
    expect(thinned(w)).toBe(0);
    // The party from the guns' crews goes back to them; the hands to spare go on fishing the foremast.
    expect(r.ok && r.parties).toEqual(["fish:main-lower"]);
    expect(partyOf(me, "fish:fore-lower")).toBeDefined();
  });

  it("the work recalled stands: it is not done while its men are at the guns, and goes on when ordered again", () => {
    const w = fishingAll(), me = ours(w);
    recallToGuns(w, me);
    const stood = "main-lower";
    hold(w, 3000);
    expect(me.repairs?.fished ?? []).not.toContain(stood);
    const again = orderRepair(w, me, { what: "mast", section: stood, from: "guns" });
    expect(again.ok).toBe(true);
    expect(me.repairs!.work.filter((x) => x.id === `fish:${stood}`).length).toBe(1);
  });

  it("the work in hand names the work stood, its men at the guns", () => {
    const w = fishingAll(), me = ours(w);
    recallToGuns(w, me);
    expect(workAnswer(w, me)).toMatch(/Fishing the mainmast stands: its men are at the guns, about forty minutes of it still to do\./);
  });

  it("the first lieutenant does not offer the work stood again while she is at quarters", () => {
    const w = fishingAll(), me = ours(w);
    w.damage = "real";
    rulingsOf(me).real = true;
    const fish = () => lieutenantChecks(w, []).filter((f) => f.kind === "hands-wanted" && f.facts.work === "mast");
    recallToGuns(w, me);
    expect(fish()).toEqual([]);
    delete me.repairs!.stood;
    expect(fish()).toHaveLength(1);
  });

  it("nothing at work: every crew has its men already", () => {
    const w = engaged();
    expect(recallToGuns(w, ours(w))).toEqual({ ok: false, why: "manned" });
  });
});
