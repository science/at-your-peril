/**
 * Off the entry before there is water on the bar, as an evening played from the page went (docs/review/pilots-channel-page.md, 2026-12-28): the pilot said "lie off, or take the way off
 * her". "Lie off" was not understood, "stand off" sent her three miles out to sea, the master advised making for the entry in the same minute, and hove to, as the pilot had said, she was
 * set most of a mile to leeward by the time there was water, and lost the light in beating back.
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { alertsOf, createSession, execute, tick, type Session } from "../../src/cli/session.ts";
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { contextFor } from "../../src/command/context.ts";
import { interpretOffline } from "../../src/command/interpret.ts";
import { KNOT } from "../../src/core/units.ts";
import { ordersPut } from "../../src/cli/laid.ts";
import { pilotWords } from "../../src/present/pilot-words.ts";
import { tellStep } from "../../src/orders/level-orders.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { channelAdvice } from "../../src/present/channel-words.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => { const w = pilotsLevel(1), s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" }); execute(s, "lay off the entry for me"); delete w.channel!.planning; return w; });
const at = (h: number, m = 0) => (h - 8) * 3600 + m * 60;
const put = (along: number, t: number): World => {
  const w = start();
  Object.assign(ours(w).ship, onTheLine(along, 0), { heading: PILOTS_LINE, u: 4 * KNOT, v: 0, r: 0 }); w.t = t; w.landWatch = { lastSeen: t, bearing: 185 }; delete w.reckoned;
  return w;
};
const session = (w: World): Session => createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "normal" });
const read = (w: World, line: string) => { const r = interpretOffline(line, contextFor(w)).reply; return r.kind === "directive" ? r.directive.intent : r.kind; };

describe("told to lie off till there is water on the bar", () => {
  it.each(["lie off", "stand off", "stand off and on", "stand off till there is water on the bar", "lie off until there's water on the bar", "stand off the entry", "lie off and on till a quarter to four", "stand off again", "keep off till then"])(
    "%s: she stands off full and by, and keeps her place to windward", (line) => expect(read(put(-2700, at(15, 12)), line)).toEqual({ kind: "full-and-by", tack: "larboard" }));

  it("with the water there, or the four landed, the words mean what they always did", () => {
    const w = put(-2700, at(16, 30));
    expect(read(w, "stand off")).not.toEqual({ kind: "full-and-by", tack: "larboard" });
    expect(read(put(-2700, at(15, 47)), "stand out to sea")).toEqual({ kind: "stand-out" });
  });

  it("the pilot gives the order for it, and does not advise lying to", () => {
    const s = session(put(-3100, at(15, 12)));
    let said = execute(s, "steer south by east").join(" ");
    for (let i = 0; i < 6 && !/not the water on the bar/.test(said); i++) said += ` ${execute(s, "wait 1").join(" ")}`;
    expect(said).toMatch(/not the water on the bar.*\(full and by on the larboard tack\)/);
    expect(said).not.toMatch(/way off her/);
    expect(alertsOf(s).flatMap((a) => a.answers)).toContain("full and by on the larboard tack");
  });

  it("told twice in a minute, it stands once among the alerts, with a button for the order in it", () => {
    const s = session(put(-3100, at(15, 12)));
    let said = execute(s, "make for the entry").join(" ");
    for (let i = 0; i < 8 && !(/There's no water on the bar for her yet/.test(said) && /There's not the water on the bar/.test(said)); i++) said += ` ${execute(s, "wait 1").join(" ")}`;
    expect(said).toMatch(/There's no water on the bar for her yet/); expect(said).toMatch(/There's not the water on the bar/);
    const told = alertsOf(s).filter((a) => /water on the bar/.test(a.text));
    expect(told).toHaveLength(1);
    expect(told[0]).toMatchObject({ kind: "danger", answers: ["full and by on the larboard tack"] });
    expect(told[0]!.text).not.toContain("(");
  });

  it("the master advises the same, and not to make for the entry", () => {
    expect(channelAdvice(put(-2700, at(15, 12)))).toMatch(/no water on the bar.*\(full and by on the larboard tack\)/);
    expect(channelAdvice(put(-2700, at(15, 37)))).not.toMatch(/full and by on the larboard/);
  });
});

describe("the pilot's warning that there is no water yet", () => {
  it("goes from the alerts when it is time to stand in again: it said stand off beside his own order to make for the entry", () => {
    const w = put(-2900, at(15, 12)), s = session(w);
    let said = execute(s, "steer south by east").join(" ");
    for (let i = 0; i < 6 && !/not the water on the bar/.test(said); i++) said += ` ${execute(s, "wait 1").join(" ")}`;
    const warned = () => alertsOf(s).filter((a) => a.kind === "danger" && /not? the water|no water/.test(a.text)).length;
    expect(warned()).toBe(1);
    w.t = at(15, 35); expect(warned()).toBe(0);
  });
});

describe("where she is, with the marks in sight", () => {
  it.each(["where are we?", "take a fix", "prick off our position on the chart"])("%s: he offers the two bearings that would put her right", (line) => {
    const s = session(put(-2700, at(15, 47)));
    expect(execute(s, line).join(" ")).toMatch(/By account.*bearings of the ruined spire and the lone tree.*\(take a bearing of the ruined spire; take a bearing of the lone tree\)/s);
  });
  it("and does not once they have been taken", () => {
    const s = session(put(-2700, at(15, 47)));
    execute(s, "take a bearing of the ruined spire"); execute(s, "take a bearing of the lone tree");
    expect(execute(s, "where are we?").join(" ")).not.toMatch(/bearings of/);
  });
});

describe("the pilot's question, once it is answered", () => {
  it("is no more among the alerts", () => {
    const s = session(put(-3000, at(16, 16)));
    for (let i = 0; i < 6 && s.clock.world.officers.inquiry?.kind !== "bar-water"; i++) execute(s, "wait 1");
    expect(alertsOf(s)[0]).toMatchObject({ kind: "question", answers: ["yes", "no"] });
    execute(s, "yes");
    expect(alertsOf(s).filter((a) => /Shall we stand in/.test(a.text))).toEqual([]);
  });
});

describe("the marks coming in one", () => {
  it("the master, asked how they stand, does not send her further the way she is going while the pilot has her turn along the line", () => {
    const w = put(-2000, at(16, 27)); Object.assign(ours(w).ship, onTheLine(-2000, -80), { heading: 135, u: 5.5 * KNOT });
    const s = session(w); execute(s, "steer southeast");
    let said = "";
    for (let i = 0; i < 90 && !/coming in one/.test(said); i++) said += tick(s, 1).join(" ");
    expect(said).toMatch(/coming in one, Captain: steer south/);
    const stand = execute(s, "how do the marks stand?").join(" ");
    expect(stand).toMatch(/closing: she's coming to the line/); expect(stand).not.toMatch(/wants to go/);
  });
});

describe("coming up to the pool with sail on her", () => {
  it("the pilot's words have their orders, that make buttons: read and waited on, she ran through the pool on to the beach", () => {
    const read = (order: string) => !interpretOffline(order, contextFor(start())).unresolved;
    expect(ordersPut(pilotWords("pool-near", { near: "yes", way: "yes", want: "64" }), read).answers).toEqual(["take in all sail"]);
    expect(ordersPut(pilotWords("pool-near", { stopped: "yes", want: "64" }), read).answers).toEqual(["let go the anchor", "set the topsails"]);
    // By the log, with the marks gone with the light: two buttons, for in one order the anchor goes first, with her way on.
    expect(ordersPut(pilotWords("pool-near", { there: "yes", log: "yes", way: "yes" }), read).answers).toEqual(["take in all sail", "let go the anchor"]);
    expect(ordersPut(pilotWords("pool-near", { there: "yes", log: "yes", told: "yes" }), read).answers).toEqual(["let go the anchor"]);
    expect(pilotWords("pool-near", { there: "yes", log: "yes" })).toMatch(/Shall we let go the anchor\?$/);
  });
});

describe("the step the first lieutenant has put to him", () => {
  it("lies among the alerts, with its order, till it is done or the aim has moved on: told with the clock running, its button was gone in a moment, and the boat was not sent for two hours", () => {
    const w = put(-7000, at(15, 5)), s = session(w), step = () => alertsOf(s).filter((a) => a.answers.includes("make for the entry"));
    execute(s, "steer north by west"); tick(s, 1);
    expect(step()).toEqual([]);
    expect(tellStep(w)).toMatch(/\(make for the entry\)/);
    for (let i = 0; i < 5; i++) tick(s, 1);
    expect(s.clock.paused).toBe(false);
    expect(step()).toHaveLength(1); expect(step()[0]).toMatchObject({ kind: "choice", who: "First lieutenant" });
    execute(s, "make for the entry"); tick(s, 1);
    expect(step()).toEqual([]);
  });
});
