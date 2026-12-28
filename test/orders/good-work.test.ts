/**
 * Beyond our guns' good work (tickets.md T96, item 4; the user's fight with the Vigilante, seed 27205: firing as they
 * bear from three and a half to four and a half cables, "she shows no harm that I can see" three times). The Pelican's
 * carronades do good work to about three cables and a third, the gun-brig's long sixes to four and a half. Firing at her
 * beyond the range at which most of our broadside does good work, the first lieutenant says so and how close to go.
 */
import { describe, expect, it } from "vitest";
import { CABLE } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { captainOf } from "../../src/orders/captain.ts";
import { fireAsTheyBear, setGunTarget } from "../../src/orders/firing.ts";
import { runOut } from "../../src/orders/guns.ts";
import { goodWorkOf } from "../../src/orders/gun-range.ts";
import { beatToQuarters, CLEAR_FOR_ACTION } from "../../src/orders/quarters.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { refitWanted } from "../../src/orders/refit.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { outOfAction } from "../../src/trials/damaged.ts";
import { inquiryWords } from "../../src/present/text.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";

const run = (w: World, s: number) => { for (const end = w.t + s; w.t < end;) stepWorld(w); };

/** The Pelican at quarters, run out and firing as they bear at the Vigilante lying `cables` on her starboard beam, the gun-brig's captain idle. */
function abeam(cables: number): World {
  const w = createFirstCommand(1);
  for (const v of w.ships.slice(1)) if (v.id !== "vigilante") v.ship.x += 100_000;
  const us = ours(w), vig = w.ships.find((v) => v.id === "vigilante")!;
  w.convoy!.vessels.find((x) => x.id === "vigilante")!.believes = "enemy";
  captainOf(vig)!.fighting = false;
  us.colours = "british";
  beatToQuarters(w);
  run(w, CLEAR_FOR_ACTION + 1);
  // Placed once she is cleared for action, so that the range is what it is said to be.
  const at = bodyToWorld(us.ship, 0, cables * CABLE);
  Object.assign(vig.ship, { x: at.x, y: at.y, heading: us.ship.heading });
  runOut(w, "starboard");
  runOut(w, "larboard");
  setGunTarget(w, "vigilante");
  fireAsTheyBear(w);
  return w;
}

describe("beyond our guns' good work", () => {
  it("the Pelican's broadside does good work to the carronades' range, not the long sixes'", () => {
    const us = ours(createFirstCommand(1));
    expect(goodWorkOf(us, "round") / CABLE).toBeGreaterThan(3);
    expect(goodWorkOf(us, "round") / CABLE).toBeLessThan(3.6);
  });

  it("a range that rounds to the good work's own words is 'just beyond' it, not 'three and a half cables off ... past three and a half cables' (the agent's UAT, 2026-12-19)", () => {
    const w = abeam(4);
    const same = { name: "Vigilante", range: "three and a half cables", good: "three and a half cables", guns: "carronades", close: "three cables", side: "larboard" };
    const good = inquiryWords({ kind: "beyond-good-work", facts: same }, w);
    expect(good).toMatch(/^The Vigilante is just beyond our carronades' good work, three and a half cables, sir: they'll do little past it\./);
    const yaw = inquiryWords({ kind: "yaw-beyond", facts: same }, w);
    expect(yaw).toMatch(/but the Vigilante is just beyond the guns' best work, three and a half cables: some effect at this range\./);
  });

  it("firing at her four cables off, he says she is beyond the carronades' good work, and offers to close her to three", () => {
    const w = abeam(4);
    run(w, 65); // past his minute's grace, the two drifting little
    const q = w.officers.inquiry;
    expect(q?.kind).toBe("beyond-good-work");
    const said = inquiryWords(q!, w);
    expect(said).toMatch(/four cables/);
    expect(said).toMatch(/carronades/);
    expect(said).toMatch(/close her to three cables\?/);
    expect(q!.proposal).toMatchObject({ kind: "keep-station", target: "vigilante", mode: "station", at: { range: 3 * CABLE } });
  });

  it("with her rig so cut that he would have her haul off and refit, he does not ask to close as well (scripts/yes-man.ts, 2026-12-28: the two asked by turns, each yes undoing the last)", () => {
    const w = abeam(4), kinds = new Set<string>();
    rulingsOf(ours(w)).cut = (["fore", "main", "mizzen"] as const).map((group) => ({ group, done: 0 }));
    outOfAction(ours(w).ship, ["fore-topsail", "main-topsail"]);
    expect(refitWanted(w, ours(w))).toBe(true);
    w.officers.silenced.push("fighting-sail", "hands-wanted", "spares-below", "spare-wanted");
    for (let i = 0; i < 360; i++) { stepWorld(w); if (w.officers.inquiry) kinds.add(w.officers.inquiry.kind); }
    expect([...kinds]).toContain("refit-wanted");
    expect([...kinds]).not.toContain("beyond-good-work");
  });

  it("within it, nothing is said", () => {
    const w = abeam(2.5);
    run(w, 65); // past his minute's grace, the two drifting little
    expect(w.officers.inquiry?.kind).not.toBe("beyond-good-work");
  });

  it("beyond the guns' reach, where none of them fires, nothing is said (the user's journal replayed: a mile and a half off)", () => {
    const w = abeam(9);
    run(w, 65);
    expect(w.officers.inquiry?.kind).not.toBe("beyond-good-work");
  });

  it("ordered to close her, he does not ask again while she closes (the agent's UAT, 2026-12-19: asked again two minutes after the yes)", () => {
    for (const spec of [
      { kind: "keep-station" as const, target: "vigilante", name: "Vigilante", mode: "station" as const, at: { bearing: 90, range: 3 * CABLE } },
    ]) {
      const w = abeam(4);
      issueOrder(w, spec);
      run(w, 65);
      expect(w.officers.inquiry?.kind).not.toBe("beyond-good-work");
    }
  });
});
