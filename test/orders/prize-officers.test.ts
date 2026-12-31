/**
 * Ticket T24 (the playtest, item 10, seeds 1, 3, 4 and 5): "Mr Lisle" was in two places. He was named for the jolly
 * boat, whose officer is the master's mate; he boarded a prize laid alongside the sloop while he was in the cutter
 * miles off; and the first lieutenant said "Send the cutter" with the cutter in tow of a prize.
 */
import { knowTheFrenchIn } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { CABLE, NAUTICAL_MILE } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { officerOf, possess } from "../../src/orders/boat-officer.ts";
import { boatsReport, boatToSend, hoistOut, shipPrizeOfficer } from "../../src/orders/boats.ts";
import { showColours } from "../../src/orders/colours.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { knownByName } from "../../src/orders/known.ts";
import { ensureGuns } from "../../src/orders/guns.ts";
import { describeEvent } from "../../src/present/text.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";

const ship = (w: World, id: string) => w.ships.find((x) => x.id === id)!;
function run(w: World, s: number, done: (es: GameEvent[]) => boolean = () => false): GameEvent[] {
  const all: GameEvent[] = [];
  for (let i = 0; i < s * 2; i++) { all.push(...stepWorld(w)); if (done(all)) break; }
  return all;
}
const has = (type: string, id?: string) => (es: GameEvent[]) => es.some((e) => e.type === type && (!id || e.data?.vessel === id));
function struckAt(w: World, id: string, along: number, out: number): void {
  const v = ship(w, id), at = bodyToWorld(ours(w).ship, along, out);
  v.ship.x = at.x; v.ship.y = at.y; v.ship.u = 0;
  const cv = w.convoy!.vessels.find((x) => x.id === id)!;
  cv.state = "struck"; cv.believes = "enemy";
  showColours(v, "none");
  issueOrder(w, { kind: "make-sail", preset: "bare poles" }, v);
}
function scene(): World {
  const w = knowTheFrenchIn(createFirstCommand(1));
  showColours(ours(w), "own");
  for (const v of w.ships.slice(1)) v.ship.x += 60 * NAUTICAL_MILE;
  issueOrder(w, { kind: "make-sail", preset: "bare poles" });
  ours(w).ship.u = 0;
  w.officers.enabled = false;
  return w;
}
/** The cutter away: she has put her last prize crew into the Marie-Jeanne and lies in tow of her, Mr Lisle aboard. */
function cutterInTow(): World {
  const w = scene();
  if (!hoistOut(w).ok) throw new Error("no cutter");
  run(w, 1200, has("BoatHoistedOut"));
  struckAt(w, "marie-jeanne", 0, 3 * CABLE);
  possess(w, "marie-jeanne");
  officerOf(w)!.men = 5; // her last men (T174): a crew of three would leave too few to pull
  run(w, 1800, has("PrizeTaken", "marie-jeanne"));
  expect(officerOf(w)!.duty).toBe("in-tow");
  return w;
}

describe("who is where (ticket T24)", () => {
  it("both boats on the booms: the cutter is sent, under Mr Lisle; from the ship herself Mr Lisle goes across", () => {
    const w = scene();
    expect(boatToSend(w)).toMatchObject({ boat: "first-cutter", officer: "Mr Lisle" });
    expect(shipPrizeOfficer(w)).toBe("Mr Lisle");
  });

  it("the cutter in tow of a prize: the jolly boat is the boat to send, under the master's mate, and he goes across from the ship", () => {
    const w = cutterInTow();
    expect(boatToSend(w)).toMatchObject({ boat: "jolly-boat", name: "jolly boat", officer: "the master's mate" });
    expect(shipPrizeOfficer(w)).toBe("the master's mate");
  });

  it("a merchant striking with the cutter in tow: the first lieutenant says to send the jolly boat, not the cutter", () => {
    const w = cutterInTow();
    for (const g of Object.values(ensureGuns(ours(w)).state)) { g.stage = "run-out"; g.want = "run-out"; }
    const sa = ship(w, "sainte-anne"), at = bodyToWorld(ours(w).ship, 0, 2 * CABLE);
    Object.assign(sa.ship, { x: at.x, y: at.y, u: 0 });
    w.convoy!.vessels.find((x) => x.id === "sainte-anne")!.believes = "enemy";
    const out = run(w, 60, has("MerchantStruck", "sainte-anne"));
    const e = out.find((x) => x.type === "MerchantStruck" && x.data?.vessel === "sainte-anne")!;
    // Her name is known only if it has been read on her stern (T156): either way, the jolly boat.
    expect(describeEvent(e, w)).toMatch(/^First lieutenant: (?:Sainte-Anne|The strange sail|The [\w-]+) has struck, sir! Send the jolly boat, and the master's mate will take possession of her\. \(send the jolly boat to take possession of the .+\)$/);
  });

  it("the cutter lying by her prize when the prize has sailed off: the report says how far she is from her (ticket T24)", () => {
    const w = scene();
    if (!hoistOut(w).ok) throw new Error("no cutter");
    run(w, 1200, has("BoatHoistedOut"));
    struckAt(w, "marie-jeanne", 0, 3 * CABLE);
    possess(w, "marie-jeanne");
    run(w, 1800, has("PrizeTaken", "marie-jeanne"));
    expect(officerOf(w)!.duty).toBe("lying-by");
    expect(boatsReport(w, (s) => `${s / 60} min`)).toBe("The cutter is lying by the Marie-Jeanne");
    ship(w, "marie-jeanne").ship.x += 3 * NAUTICAL_MILE;
    expect(boatsReport(w, (s) => `${s / 60} min`)).toMatch(/^The cutter is lying to, [a-z -]+ miles from the Marie-Jeanne$/);
  });

  it("a signal to the cutter unread: the signal midshipman names the cutter, not the jolly boat (ticket T24; seed 4 real, 11:37)", () => {
    const w = scene();
    if (!hoistOut(w).ok) throw new Error("no cutter");
    run(w, 1200, has("BoatHoistedOut"));
    struckAt(w, "marie-jeanne", 0, 3 * CABLE);
    possess(w, "marie-jeanne");
    run(w, 1800, has("PrizeTaken", "marie-jeanne"));
    if (!hoistOut(w, "jolly-boat").ok) throw new Error("no jolly boat");
    run(w, 1200, (es) => es.some((e) => e.type === "BoatHoistedOut" && e.data?.boat === "jolly-boat"));
    struckAt(w, "sainte-anne", -3 * CABLE, 3 * CABLE);
    expect(possess(w, "sainte-anne", "jolly-boat")).toMatchObject({ ok: true });
    run(w, 60);
    expect(officerOf(w, "jolly-boat")!.duty).toBe("possessing");
    for (const id of ["first-cutter", "marie-jeanne", "jolly-boat", "sainte-anne"]) ship(w, id).ship.x += 4 * NAUTICAL_MILE;
    w.officers.enabled = true;
    w.officers.captainSailAt = 1e9;
    struckAt(w, "deux-freres", 3 * CABLE, 3 * CABLE);
    expect(possess(w, "deux-freres")).toMatchObject({ ok: true, how: "signal" });
    const said = run(w, 300).filter((e) => (e.type === "Remark" || e.type === "Inquiry") && e.data?.kind === "recall-unanswered").map((e) => describeEvent(e, w));
    expect(said).toEqual(["Signal midshipman: The cutter has not answered our signal to take possession of the Deux Frères, sir: she is too far off to read it. Shall we close her, sir?"]);
  });

  it("our jolly boat away is known by name, never sighted as a strange sail (ticket T24; seed 1, 12:03)", () => {
    const w = scene();
    if (!hoistOut(w, "jolly-boat").ok) throw new Error("no jolly boat");
    const out = run(w, 1200, (es) => es.some((e) => e.type === "BoatHoistedOut" && e.data?.boat === "jolly-boat"));
    struckAt(w, "sainte-anne", -3 * CABLE, 3 * CABLE);
    possess(w, "sainte-anne", "jolly-boat");
    const jb = ship(w, "jolly-boat");
    jb.ship.x += 12 * CABLE; // out of sight a while, then back
    out.push(...run(w, 120));
    jb.ship.x -= 12 * CABLE;
    out.push(...run(w, 300));
    expect(out.filter((e) => e.type === "Sighted" || e.type === "MadeOut").map((e) => e.data?.id)).not.toContain("jolly-boat");
    expect(knownByName(w, ours(w), "jolly-boat")).toBe(true);
  });
});

