/**
 * T19 (the pre-UAT playtest, item 1): with the bow chasers shifted, the broadside is still the broadside.
 * Two chasers run out are not "some guns out": fire as they bear keeps the chasers firing and the first
 * lieutenant offers to run out the side that would fight; run out, the broadside fires.
 */
import { describe, expect, it } from "vitest";
import { carryOutDeck } from "../../src/cli/deck.ts";
import { shiftChasers } from "../../src/orders/chasers.ts";
import { wantedOut, type Shot } from "../../src/orders/firing.ts";
import { gunsOf } from "../../src/orders/guns.ts";
import { answerInquiry } from "../../src/orders/officers.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { ours, type GameEvent, type World } from "../../src/orders/world.ts";
import { engaged, sail } from "./support.ts";

function shiftBow(w: World): void {
  const r = shiftChasers(w, "bow");
  expect(r.ok).toBe(true);
  sail(w, (r as { seconds: number }).seconds + 120);
}
const shotsOf = (events: GameEvent[]) => events.filter((e) => e.type === "ShotsFired").flatMap((e) => (e.data as { shots: Shot[] }).shots);

describe("the broadside with the chasers shifted", () => {
  it("counts apart from the chase guns: with only the chasers out, none of a side is out", () => {
    const w = engaged({ south: 500, east: 0, seed: 1 });
    shiftBow(w);
    const st = gunsOf(ours(w));
    expect(Object.values(st.state).filter((s) => s.chase && s.stage === "run-out").length).toBeGreaterThan(0);
    expect(wantedOut(ours(w), "starboard")).toBe(0);
    expect(wantedOut(ours(w))).toBe(0);
  });

  it("fire as they bear: the chasers fire as they bear, and the first lieutenant offers to run out the side she would fight", () => {
    const w = engaged({ south: 500, east: 0, seed: 1 });
    shiftBow(w);
    const said = carryOutDeck(w, { kind: "fire", how: "as-they-bear" }).join("\n");
    expect(said).toMatch(/Fire as they bear, aye aye, sir\./);
    expect(said).toMatch(/Only the bow chasers are run out, sir\. Shall I run out the starboard guns\?/);
    expect(gunsOf(ours(w)).fire).toBe("as-they-bear");
    expect(w.officers.inquiry?.proposal).toMatchObject({ kind: "guns", work: "run-out", side: "starboard" });
  });

  it("yes: the starboard broadside is run out and fires at her on the beam", () => {
    const w = engaged({ south: 500, east: 0, seed: 1 });
    shiftBow(w);
    carryOutDeck(w, { kind: "fire", how: "as-they-bear" });
    const order = answerInquiry(w, true)!;
    issueOrder(w, order);
    const shots = shotsOf(sail(w, 240));
    const broadside = new Set((ours(w).cls.armament ?? []).filter((g) => g.side === "starboard" && !gunsOf(ours(w)).state[g.id]!.chase).map((g) => g.id));
    expect(shots.filter((s) => broadside.has(s.gun)).length).toBeGreaterThan(0);
  });

  it("engage, her on the beam within reach: the same offer, not silence", () => {
    const w = engaged({ south: 500, east: 0, seed: 1 });
    shiftBow(w);
    const said = carryOutDeck(w, { kind: "fire", how: "engage" }).join("\n");
    expect(said).toMatch(/Shall I run out the starboard guns\?/);
  });
});
