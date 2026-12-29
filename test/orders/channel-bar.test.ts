/**
 * The bar of the pilot's channel told in words, and drawn only when it is asked for (T280; the user, 2026-12-29: "you can enter the channel only from the west, where the sandbar is
 * lower, and by 415pm today you should have enough water to pass over"; "so "draw the pool" or "draw the sandbar" can work"). And both boats hoisted out at one word.
 */
import { describe, expect, it } from "vitest";
import { onTheLine, PILOTS_BAR, PILOTS_LINE, PILOTS_POOL } from "../../src/coast/pilots-bay.ts";
import { boatsEach } from "../../src/command/plain-service.ts";
import { contextFor } from "../../src/command/context.ts";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, submit, type Session } from "../../src/cli/session.ts";
import { boatOfficerOf } from "../../src/orders/boat-officer.ts";
import { boatInPlace, boatVessel } from "../../src/orders/boats.ts";
import { orderedPlace } from "../../src/orders/level-orders.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => pilotsLevel(1));
const at = (h: number, m = 0) => (h - 8) * 3600 + m * 60;
const session = (w: World = start()) => createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
const say = (s: Session, line: string) => execute(s, line).join("\n");

describe("the bar told by where the entry is", () => {
  it.each(["where is the bar?", "where does the bar lie?", "where is the sandbar?", "which way is the bar?", "where's the sand bar?", "how do we get over the bar?", "where can we cross the bar?"])("%s", async (line) => {
    const s = session();
    for (const said of [say(s, line), (await submit(s, line)).join("\n")]) {
      expect(said).toMatch(/Renouf|Pilot/);
      expect(said).toMatch(/three cables within the entry/); expect(said).toMatch(/from the westward/); expect(said).toMatch(/water enough/);
    }
    expect(orderedPlace(s.clock.world, "bar")).toBeFalsy();
  });
  it("within the bar he says how far off it lies, and which way", () => {
    const w = start(); Object.assign(ours(w).ship, onTheLine(0, 0), { u: 0, v: 0 }); delete w.reckoned; delete w.channel!.planning; w.t = at(16, 15);
    expect(say(session(w), "where is the bar?")).toMatch(/eight cables from us, north/i);
  });
  it("stands in his written directions for the entry", () => {
    const note = start().levelOrders!.notes!.find((n) => n.head === "Renouf, of the entry")!;
    expect(note.text).toMatch(/bar.*three cables within the entry/s); expect(note.text).toMatch(/from the westward/);
  });
});

describe("drawn on the chart, if it is asked for", () => {
  it.each(["draw the sandbar", "draw the sandbar on the chart", "draw the bar for me", "mark the bar on the chart", "show me the bar on the chart", "can you draw the sand bar on my chart?", "pencil in the bar"])("%s", async (line) => {
    for (const how of [execute, submit]) {
      const s = session(), said = (await how(s, line)).join("\n"), p = orderedPlace(s.clock.world, "bar");
      expect(said).toMatch(/bar.*on your chart/);
      expect(p).toMatchObject({ ...onTheLine(PILOTS_BAR.along), pencilled: true });
    }
  });
  it.each(["draw the pool", "draw the pool on the chart", "draw the pool for me", "pencil in the pool"])("%s", async (line) => {
    for (const how of [execute, submit]) { const s = session(); await how(s, line); expect(orderedPlace(s.clock.world, "pool")).toMatchObject(PILOTS_POOL); }
  });
  it("is steered for by the entry, drawn or not, and not across the sands", () => {
    for (const first of ["wait 1", "draw the bar"]) {
      const s = session(); say(s, first); const course = ours(s.clock.world).crew.helm.order;
      expect(say(s, "make for the bar")).toMatch(/Come to the entry from the westward/); expect(ours(s.clock.world).crew.helm.order).toEqual(course);
    }
  });
  it("is rubbed out again", () => {
    const s = session(); say(s, "draw the bar"); say(s, "erase the bar");
    expect(orderedPlace(s.clock.world, "bar")).toBeFalsy();
  });
  it("drawn, it changes nothing in what the bar is asked", () => {
    const s = session(); say(s, "draw the bar");
    expect(say(s, "is there water on the bar?")).toMatch(/She'll have enough from/); expect(say(s, "how far is the bar?")).toMatch(/from us/);
  });
});

describe("hoist out both boats", () => {
  function inPool(): Session {
    const w = start(), me = ours(w);
    Object.assign(me.ship, onTheLine(0, 0), { heading: PILOTS_LINE + 180, u: 0, v: 0, r: 0 });
    for (const sail of Object.values(me.ship.sails)) sail.stage = "furled";
    me.crew.helm.order = { kind: "course", heading: PILOTS_LINE + 180 };
    w.t = at(16); delete w.reckoned; delete w.channel!.planning; w.officers.silenced.push("turn-her-out", "sweeps-tiring", "lights-showing");
    const s = session(w); say(s, "let go the anchor"); for (let i = 0; i < 6; i++) say(s, "wait 1");
    return s;
  }
  const inTow = (w: World) => { const o = boatOfficerOf(boatVessel(w, "jolly-boat")); return o?.duty === "in-tow" && o.towedBy === ours(w).id; };
  it("does what a yes to his own offer does: the jolly boat astern on her painter, the cutter alongside, and he does not offer it after", async () => {
    for (const how of [execute, submit]) {
      const s = inPool(), w = s.clock.world, said = (await how(s, "hoist out both boats")).join("\n");
      expect(said).toMatch(/jolly boat.*cutter/s); expect(said).not.toMatch(/one place on the boat rope/);
      for (let i = 0; i < 12; i++) { expect(w.officers.inquiry?.kind).not.toBe("boats-ready"); say(s, "wait 1"); }
      expect(inTow(w)).toBe(true); expect(boatInPlace(w)).toBe("first-cutter");
    }
  }, 120_000);
  it("the cutter in the water already, the jolly boat is veered astern, and the cutter keeps her place", () => {
    const s = inPool(), w = s.clock.world; say(s, "hoist out the cutter"); for (let i = 0; i < 6; i++) say(s, "wait 1");
    expect(say(s, "hoist out both boats")).not.toMatch(/one place on the boat rope/); for (let i = 0; i < 6; i++) say(s, "wait 1");
    expect(inTow(w)).toBe(true); expect(boatInPlace(w)).toBe("first-cutter");
  }, 120_000);
  it("is read as the two orders", () => {
    expect(boatsEach("hoist out both boats", contextFor(start()))).toEqual(["hoist out the jolly boat and tow her astern", "hoist out the cutter"]);
  });
});
