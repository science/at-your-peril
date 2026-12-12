/**
 * "Fire the bow chasers" (ticket T14; the user, 2026-12-11, chasers Q6): the chase guns fire as they bear, and the
 * broadside holds its fire, loaded, for when she yaws.
 */
import { describe, expect, it } from "vitest";
import { chasersFor, shiftChasers } from "../../src/orders/chasers.ts";
import { fireChasers, type Shot } from "../../src/orders/firing.ts";
import { gunsOf, runOut } from "../../src/orders/guns.ts";
import { ours, type GameEvent, type World } from "../../src/orders/world.ts";
import { carryOutDeck } from "../../src/cli/deck.ts";
import { engaged, sail } from "./support.ts";

function shiftBow(w: World): void {
  const r = shiftChasers(w, "bow");
  expect(r.ok).toBe(true);
  sail(w, (r as { seconds: number }).seconds + 120);
}
const shotsOf = (events: GameEvent[]) => events.filter((e) => e.type === "ShotsFired").flatMap((e) => (e.data as { shots: Shot[] }).shots);

describe("fire the bow chasers", () => {
  it("a ship right ahead: the bow chasers fire", () => {
    const w = engaged({ south: 0, east: 900, seed: 1 });
    runOut(w, "starboard");
    shiftBow(w);
    expect(fireChasers(w, "bow").ok).toBe(true);
    const shots = shotsOf(sail(w, 60));
    const bow = new Set(chasersFor(ours(w), "bow").map((g) => g.id));
    expect(shots.length).toBeGreaterThan(0);
    expect(shots.every((s) => bow.has(s.gun))).toBe(true);
  });

  it("a ship on the beam: the broadside bears but holds its fire, loaded", () => {
    const w = engaged({ south: 500, east: 0, seed: 1 });
    runOut(w, "starboard");
    shiftBow(w);
    expect(fireChasers(w).ok).toBe(true);
    expect(shotsOf(sail(w, 60))).toHaveLength(0);
    expect(gunsOf(ours(w)).fire).toBe("chasers");
  });

  it("the first lieutenant answers it, and refuses with no chase guns shifted", () => {
    const w = engaged({ south: 0, east: 900, seed: 1 });
    expect(carryOutDeck(w, { kind: "fire", how: "chasers", port: "bow" }).join("\n")).toContain("No guns are shifted to the bow ports, sir.");
    shiftBow(w);
    expect(carryOutDeck(w, { kind: "fire", how: "chasers", port: "bow" }).join("\n")).toContain("Fire the bow chasers, aye aye, sir. The broadside holds its fire.");
  });
});
