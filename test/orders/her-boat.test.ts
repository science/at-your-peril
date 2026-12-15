/**
 * T62 (the user's UAT and decisions, 2026-12-14): a struck vessel hailed to send her own boat across, with her
 * captain and his papers; our prize crew goes back to her in it, and she is ours. It works whenever we are within
 * hail of her. With no boat of ours to send, the first lieutenant offers it.
 */
import { describe, expect, it } from "vitest";
import { CABLE } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { boatToSend } from "../../src/orders/boats.ts";
import { hailHerBoat } from "../../src/orders/her-boat.ts";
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
    expect(r).toMatchObject({ ok: true, officer: "Mr Lisle", men: 5 });
    const t0 = w.t;
    const es = run(w, 1800, has("PrizeTaken", "sainte-anne"));
    expect(state(w, "sainte-anne")).toBe("taken");
    const taken = es.find((e) => e.type === "PrizeTaken")!;
    expect(taken.data).toMatchObject({ vessel: "sainte-anne", hailed: true });
    // Her boat lowered, pulled across and back, and the men changed over: some minutes, not an hour.
    expect(w.t - t0).toBeGreaterThan(300);
    expect(w.t - t0).toBeLessThan(900);
    const said = describeEvent(taken, w)!;
    expect(said).toContain("Sainte-Anne is ours, sir. Mr Lisle has gone across in her own boat with five men, and our colours fly over hers.");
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

  it("with a boat to send, he does not offer it", () => {
    const w = scene();
    w.officers.enabled = true;
    struckAt(w, "sainte-anne", 0, 0.6 * CABLE);
    run(w, 30);
    expect(w.officers.inquiry?.kind).not.toBe("her-boat-offered");
  });
});
