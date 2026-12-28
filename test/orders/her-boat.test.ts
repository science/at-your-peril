/**
 * T62 (the user's UAT and decisions, 2026-12-14): a struck vessel hailed to send her own boat across, with her
 * captain and his papers; our prize crew goes back to her in it, and she is ours. It works whenever we are within
 * hail of her. With no boat of ours to send, the first lieutenant offers it.
 */
import { describe, expect, it } from "vitest";
import { CABLE } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { boatToSend } from "../../src/orders/boats.ts";
import { CHANGE_S, LOWER_S, hailHerBoat, herBoatAt } from "../../src/orders/her-boat.ts";
import { ours } from "../../src/orders/world.ts";
import { norm180 } from "../../src/core/angles.ts";
import { interrupts } from "../../src/time/controller.ts";
import { perceive } from "../../src/present/view.ts";
import type { World } from "../../src/orders/world.ts";
import { describeEvent, inquiryWords } from "../../src/present/text.ts";
import { boatsAway, has, quietScene, run, struckAt } from "./prize-scene.ts";

const scene = () => quietScene(createFirstCommand(1));

const state = (w: World, id: string) => w.convoy!.vessels.find((x) => x.id === id)!.state;

describe("a struck vessel hailed to send her boat (T62)", () => {
  it("within hail, her boat brings her captain and papers and takes our prize crew back; she is ours, and he our prisoner", () => {
    const w = scene();
    struckAt(w, "sainte-anne", 0, 0.6 * CABLE);
    const r = hailHerBoat(w, "sainte-anne");
    expect(r).toMatchObject({ ok: true, officer: "Mr Lisle", men: 3 });
    const t0 = w.t;
    const es = run(w, 1800, has("PrizeTaken", "sainte-anne"));
    expect(state(w, "sainte-anne")).toBe("taken");
    const taken = es.find((e) => e.type === "PrizeTaken")!;
    expect(taken.data).toMatchObject({ vessel: "sainte-anne", hailed: true });
    // Her boat lowered, pulled across and back, and the men changed over: some minutes, not an hour.
    expect(w.t - t0).toBeGreaterThan(300);
    expect(w.t - t0).toBeLessThan(900);
    const said = describeEvent(taken, w)!;
    expect(said).toContain("Sainte-Anne is ours, sir. Mr Lisle has gone across in her own boat with three men, and our colours fly over hers.");
    expect(said).toContain("Her master is aboard us with his papers, a prisoner.");
    // Said once: no other report of her boat on the way.
    expect(es.filter((e) => describeEvent(e, w)?.includes("prisoner")).length).toBe(1);
  });

  it("beyond hail, nothing is hailed: we must close her first", () => {
    const w = scene();
    struckAt(w, "sainte-anne", 0, 5 * CABLE);
    expect(hailHerBoat(w, "sainte-anne")).toEqual({ ok: false, why: "far" });
    expect(w.convoy!.vessels.find((x) => x.id === "sainte-anne")!.herBoat).toBeUndefined();
  });

  it("only a vessel that has struck and is not yet ours, hailed once", () => {
    const w = scene();
    struckAt(w, "sainte-anne", 0, 0.6 * CABLE);
    const anne = w.convoy!.vessels.find((x) => x.id === "sainte-anne")!;
    expect(hailHerBoat(w, "furet")).toEqual({ ok: false, why: "not struck" });
    expect(hailHerBoat(w, "sainte-anne").ok).toBe(true);
    expect(hailHerBoat(w, "sainte-anne")).toEqual({ ok: false, why: "hailed" });
    anne.state = "taken";
    expect(hailHerBoat(w, "sainte-anne")).toEqual({ ok: false, why: "taken" });
  });

  it("with every boat away and a vessel struck, the first lieutenant offers to hail her for her boat", () => {
    const w = boatsAway(scene());
    expect(boatToSend(w)).toBeNull();
    w.officers.enabled = true;
    struckAt(w, "sainte-anne", 0, 0.6 * CABLE);
    run(w, 30, () => !!w.officers.inquiry);
    const q = w.officers.inquiry!;
    expect(q).toMatchObject({ kind: "her-boat-offered", role: "first-lieutenant", proposal: { kind: "hail-boat", vessel: "sainte-anne" } });
    expect(inquiryWords(q, w)).toBe("We've no boat to send, sir, but her people can do the pulling. Shall we hail the Sainte-Anne to send her boat across, with her master and his papers?");
  });

  it("closing her to hail her, he does not offer it again till she is within hail, nor for another struck vessel meanwhile (scripts/yes-man.ts, 2026-12-28: hail, beyond hail, close her, hail, for fifty minutes)", () => {
    const w = scene(), offered = () => run(w, 90).filter((e) => e.type === "Inquiry" && e.data?.kind === "her-boat-offered").length;
    boatsAway(w);
    w.officers.enabled = true;
    struckAt(w, "furet", 12 * CABLE, 0);
    struckAt(w, "sainte-anne", 0, 3 * CABLE);
    issueOrder(w, { kind: "keep-station", target: "furet", name: "the Furet", mode: "close", until: CABLE / 2 });
    expect(offered()).toBe(0);
    const us = ours(w).ship, her = w.ships.find((v) => v.id === "furet")!.ship;
    Object.assign(us, { x: her.x, y: her.y - 0.7 * CABLE });
    expect(offered()).toBeGreaterThan(0);
  });

  it("with a boat to send, he does not offer it", () => {
    const w = scene();
    w.officers.enabled = true;
    struckAt(w, "sainte-anne", 0, 0.6 * CABLE);
    run(w, 30);
    expect(w.officers.inquiry?.kind).not.toBe("her-boat-offered");
  });
});

describe("her boat seen coming across (T168, the user's UAT)", () => {
  const hailed = () => {
    const w = scene();
    struckAt(w, "sainte-anne", 0, 0.6 * CABLE);
    expect(hailHerBoat(w, "sainte-anne").ok).toBe(true);
    return { w, cv: w.convoy!.vessels.find((x) => x.id === "sainte-anne")!, her: w.ships.find((x) => x.id === "sainte-anne")! };
  };
  const at = (w: World, id: string) => herBoatAt(w, w.convoy!.vessels.find((x) => x.id === id)!);

  it("a position through each phase: at her side, across the water, some 30 m off our lee quarter, back, and gone at her side", () => {
    const { w, her } = hailed(), me = ours(w).ship;
    const p0 = at(w, "sainte-anne")!;
    expect(Math.hypot(p0.x - her.ship.x, p0.y - her.ship.y)).toBeLessThan(15);
    run(w, LOWER_S + 1);
    expect(w.convoy!.vessels.find((x) => x.id === "sainte-anne")!.herBoat!.phase).toBe("across");
    const start = at(w, "sainte-anne")!;
    const pull = (w.convoy!.vessels.find((x) => x.id === "sainte-anne")!.herBoat!.next - w.t);
    run(w, pull / 2);
    const mid = at(w, "sainte-anne")!, dHer = Math.hypot(mid.x - her.ship.x, mid.y - her.ship.y), dUs = Math.hypot(mid.x - me.x, mid.y - me.y);
    expect(dHer).toBeGreaterThan(30);
    expect(dUs).toBeGreaterThan(30);
    expect(Math.hypot(mid.x - start.x, mid.y - start.y)).toBeGreaterThan(20);
    run(w, pull / 2 + 1);
    expect(w.convoy!.vessels.find((x) => x.id === "sainte-anne")!.herBoat!.phase).toBe("changing");
    const off = at(w, "sainte-anne")!, dx = off.x - me.x, dy = off.y - me.y;
    expect(Math.hypot(dx, dy)).toBeGreaterThan(25);
    expect(Math.hypot(dx, dy)).toBeLessThan(50);
    // On the lee side of us and abaft the beam: the wind's side is the other.
    const rel = norm180((Math.atan2(dx, dy) * 180) / Math.PI - me.heading), windRel = norm180(w.wind.meanDir - me.heading);
    expect(Math.sign(rel)).toBe(-Math.sign(windRel));
    expect(Math.abs(rel)).toBeGreaterThan(90);
    run(w, 900, has("PrizeTaken", "sainte-anne"));
    expect(at(w, "sainte-anne")).toBeNull();
  });

  it("told in order as routine reports, none stopping the clock: in the water, pulling across, alongside, our men away; then ours", () => {
    const { w } = hailed(), t0 = w.t;
    const es = run(w, 1800, has("PrizeTaken", "sainte-anne"));
    const told = es.filter((e) => e.type === "HerBoatStage" || e.type === "PrizeTaken");
    expect(told.map((e) => describeEvent(e, w))).toEqual([
      "Officer of the watch: The Sainte-Anne's getting her boat in the water, sir.",
      "Officer of the watch: Her boat's pulling across, sir.",
      "Officer of the watch: Her boat's alongside, sir: her master's coming up the side with his papers.",
      "Officer of the watch: Mr Lisle is away to her with three men.",
      expect.stringContaining("Sainte-Anne is ours, sir."),
    ]);
    for (const e of told.slice(0, 4)) for (const mode of ["normal", "aggressive"] as const) expect(interrupts(e, 1, mode)).toBe(false);
    // Thirty seconds alongside, and the whole: lowered, across, alongside, back.
    const tOf = (i: number) => told[i]!.t;
    expect(tOf(3) - tOf(2)).toBeCloseTo(CHANGE_S, 0);
    expect(CHANGE_S).toBe(30);
    expect(tOf(1) - t0).toBeCloseTo(LOWER_S, 0);
    // Back by the water between us then, about as far as she came: the whole some seven or eight minutes. (Within a
    // quarter since T141: the sloop recalibrated drifts otherwise hove to while the boat is away, 22% at this seed.)
    const across = tOf(2) - tOf(1), back = tOf(4) - tOf(3);
    expect(Math.abs(back - across) / across).toBeLessThan(0.25);
    expect(tOf(4) - t0).toBeCloseTo(LOWER_S + across + CHANGE_S + back, 0);
    expect(tOf(4) - t0).toBeGreaterThan(360);
    expect(tOf(4) - t0).toBeLessThan(600);
  });

  it("status says where her boat is", () => {
    const { w } = hailed();
    run(w, 1800, (es) => es.some((e) => e.type === "HerBoatStage" && e.data?.stage === "alongside"));
    expect(perceive(w).boats).toMatch(/the Sainte-Anne's boat: alongside/i);
  });
});
