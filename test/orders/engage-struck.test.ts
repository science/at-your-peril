/**
 * Ticket T20 (a), the playtest's seed 1 real (`s1demo-1052.jsonl`): after the Vigilante struck, "engage the Furet"
 * with her two cables off got only "Fire as they bear", and the master lay hove to astern of the struck brig under
 * "engage Vigilante" while the Furet raked us. An engage order on a new ship replaces the old; a struck ship is no
 * target.
 */
import { knowTheFrenchIn } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { CABLE, NAUTICAL_MILE } from "../../src/core/units.ts";
import { carryOutDeck } from "../../src/cli/deck.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { showColours } from "../../src/orders/colours.ts";
import { runOut } from "../../src/orders/guns.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { beatToQuarters, CLEAR_FOR_ACTION, engaged } from "../../src/orders/quarters.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";

const ship = (w: World, id: string) => w.ships.find((x) => x.id === id)!;
const cv = (w: World, id: string) => w.convoy!.vessels.find((x) => x.id === id)!;
function run(w: World, s: number): GameEvent[] {
  const all: GameEvent[] = [];
  for (let i = 0; i < s * 2; i++) all.push(...stepWorld(w));
  return all;
}

/** The sloop at quarters under her colours, the merchants far off; the Vigilante 4 cables ahead, the Furet `furet` cables on our beam. */
function scene(furet: number): World {
  const w = knowTheFrenchIn(createFirstCommand(1));
  showColours(ours(w), "own");
  for (const v of w.ships.slice(1)) v.ship.x += 60 * NAUTICAL_MILE;
  w.officers.enabled = false;
  beatToQuarters(w);
  run(w, CLEAR_FOR_ACTION + 1);
  runOut(w, "starboard");
  runOut(w, "larboard");
  const me = ours(w).ship;
  const place = (id: string, ahead: number, starboard: number) => {
    const v = ship(w, id), at = bodyToWorld(me, ahead, starboard);
    Object.assign(v.ship, { x: at.x, y: at.y, heading: me.heading, u: 1 });
    issueOrder(w, { kind: "make-sail", preset: v.cls.sailLadder[2]! }, v);
    showColours(v, "own");
  };
  place("vigilante", 4 * CABLE, 0);
  place("furet", 0, furet * CABLE);
  for (const v of w.ships) delete v.known;
  run(w, 6);
  return w;
}

describe("engage, with another ship engaged already (ticket T20 a)", () => {
  it("within reach of the new ship, the master leaves the old and keeps the new one on our beam", () => {
    const w = scene(2);
    issueOrder(w, { kind: "keep-station", target: "vigilante", name: "Vigilante", mode: "close", until: 2 * CABLE, engage: true });
    expect(ours(w).crew.station).toMatchObject({ vessel: "vigilante" });
    const said = carryOutDeck(w, { kind: "fire", how: "engage", target: "furet" });
    expect(ours(w).crew.station).toMatchObject({ vessel: "furet", engage: true });
    expect(said.join("\n")).toMatch(/Furet/);
  });

  it("within reach with the captain at the helm, it is fire as they bear and the helm is his still", () => {
    const w = scene(2);
    carryOutDeck(w, { kind: "fire", how: "engage", target: "furet" });
    expect(ours(w).crew.station).toBeNull();
  });

  it("the ship engaged strikes: the master leaves off, says so once, and the helm is the captain's", () => {
    const w = scene(8);
    issueOrder(w, { kind: "keep-station", target: "vigilante", name: "Vigilante", mode: "close", until: 2 * CABLE, engage: true });
    run(w, 10);
    cv(w, "vigilante").state = "struck";
    const out = run(w, 30);
    expect(ours(w).crew.station).toBeNull();
    expect(ours(w).order).toBeNull();
    const said = out.filter((e) => e.type === "EngagedStruck").map((e) => describeEvent(e, w));
    expect(said).toEqual(["Master: Vigilante has struck, sir: I leave off engaging her. You have the ship."]);
  });

  it("engage a struck ship: refused", () => {
    const w = scene(8);
    cv(w, "vigilante").state = "struck";
    run(w, 1);
    const said = carryOutDeck(w, { kind: "fire", how: "engage", target: "vigilante" });
    expect(said).toEqual(["First lieutenant: Vigilante has struck, sir."]);
    expect(ours(w).crew.station).toBeNull();
  });
});

// Ticket T30, the playtest's seed 4: "Larboard guns bear, sir." stopped the game four times while we laid a struck
// prize aboard. In real damage no umpire rules her beaten, and a struck escort stayed the ship engaged.
describe("a struck escort is not the ship engaged (ticket T30)", () => {
  it("the nearer escort struck, the ship engaged is the other, and the guns are not said to bear on the struck one", () => {
    const w = scene(8);
    for (const id of ["vigilante", "furet"]) cv(w, id).believes = "enemy";
    expect(engaged(w)).toBe("vigilante");
    cv(w, "vigilante").state = "struck";
    expect(engaged(w)).toBe("furet");
    const said = run(w, 30).filter((e) => e.type === "GunsBear" || e.type === "WillBear");
    expect(said.every((e) => e.data?.name !== "Vigilante")).toBe(true);
  });
});

