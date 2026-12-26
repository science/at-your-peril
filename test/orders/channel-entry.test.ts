/**
 * The pilot's entry worked out on the chart by the captain (docs/design/the-pilots-channel.md, "The entry laid off"; the user's UAT, 2026-12-26:
 * "I think that's something that should have to be worked out from markings on the chart"): it is printed nowhere, the master tells
 * how it is done, and where the captain marks it is where the master takes her.
 */
import { describe, expect, it } from "vitest";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { ENTRY_BEARINGS, PILOTS_ENTRY, PILOTS_MARKS } from "../../src/coast/pilots-bay.ts";
import { graticuleOf } from "../../src/coast/period-chart.ts";
import { toLatLon } from "../../src/core/geo.ts";
import { channelStep } from "../../src/orders/channel-aims.ts";
import { chartOf } from "../../src/orders/chart.ts";
import { orderedPlace } from "../../src/orders/level-orders.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { chartFrame } from "../../src/present/chart-frame.ts";
import { positionWords } from "../../tools/deck/src/chart.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => pilotsLevel(1));
const say = (s: Session, line: string) => execute(s, line).join("\n");
const session = (w: World = start()): Session => createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
const entry = (s: Session) => orderedPlace(s.clock.world, "entry");
/** A point as the chart page writes it when he clicks there. */
const clicked = (w: World, p: { x: number; y: number }) => positionWords(toLatLon(w.origin, p), graticuleOf(w.coast!));
const mark = (id: string) => PILOTS_MARKS.find((m) => m.id === id)!;

describe("the entry on the chart", () => {
  it("is not printed there, and the marks on the land are", () => {
    const names = chartFrame(start()).printed.map((p) => p.name);
    expect(names).toEqual(expect.arrayContaining(["the ruined spire", "the lone tree", "the white rock", "the mill"]));
    expect(names).not.toContain("the entry");
  });

  it("cannot be made for till it is laid off, and he is told what to do about it", () => {
    const s = session(), said = say(s, "make for the entry");
    expect(ours(s.clock.world).order?.spec.kind).not.toBe("make-for");
    expect(said).toMatch(/on no chart.*ask the master for help.*lay off the entry for me/s);
    expect(channelStep(s.clock.world)!.aim).toMatch(/Lay off the entry on the chart/);
    expect(say(s, "where is the entry?")).toMatch(/on no chart/);
  });
});

describe("the master's help", () => {
  it.each(["ask the master for help", "ask for help from the master", "how do I find the entry?", "what would you advise?"])("%s: each line goes the other way about, and both ends are named", (line) => {
    const said = say(session(), line);
    expect(said).toMatch(/lone tree.*south-?west.*north-?east/s);
    expect(said).toMatch(/ruined spire.*south-?east.*half south.*north-?west.*half north/s);
    expect(said).toMatch(/Rule, two points/);
    expect(said).toMatch(/lay off the entry for me/);
  });

  it("asked for in any other level is what he would advise there", () => {
    const s = createSession(landingLevel(1), { scenario: "landing", seed: 1, autoPause: "off" });
    expect(say(s, "ask the master for help")).toBe(say(createSession(landingLevel(1), { scenario: "landing", seed: 1, autoPause: "off" }), "what would you advise?"));
    expect(say(s, "lay off the entry for me")).toMatch(/no entry/);
  });

  it("he lays it off himself at a word, with both lines pencilled", () => {
    const s = session(), said = say(s, "lay off the entry for me");
    expect(said).toMatch(/make for the entry/);
    expect(Math.hypot(entry(s)!.x - PILOTS_ENTRY.x, entry(s)!.y - PILOTS_ENTRY.y)).toBeLessThan(10);
    const lines = chartOf(s.clock.world).marks.filter((m) => m.kind === "bearing");
    expect(lines.map((m) => m.name).sort()).toEqual(["lone tree", "ruined spire"]);
  });
});

describe("the entry marked by the captain", () => {
  it("where his lines cross: the master makes it the same, it is on the chart in pencil, and he will take her there", () => {
    const s = session(), said = say(s, `mark the entry at ${clicked(s.clock.world, PILOTS_ENTRY)}`);
    expect(said).toMatch(/I make it the same/);
    expect(Math.hypot(entry(s)!.x - PILOTS_ENTRY.x, entry(s)!.y - PILOTS_ENTRY.y)).toBeLessThan(25);
    expect(chartFrame(s.clock.world).printed.find((p) => p.id === "entry")).toMatchObject({ kind: "marked", name: "the entry" });
    expect(channelStep(s.clock.world)!.aim).toMatch(/Bring her to the entry/);
    say(s, "make for the entry");
    expect(ours(s.clock.world).order?.spec).toMatchObject({ kind: "make-for", target: "entry" });
  });

  it("by its bearings, in words", () => {
    const s = session();
    expect(say(s, "mark the entry where the lone tree bears southwest and the ruined spire bears 141")).toMatch(/I make it the same/);
    expect(Math.hypot(entry(s)!.x - PILOTS_ENTRY.x, entry(s)!.y - PILOTS_ENTRY.y)).toBeLessThan(80);
  });

  it("the tree's line ruled to the north-west instead of the north-east: he says what they would bear from there, and it may be marked again", () => {
    const t = mark("tree"), wrong = { x: t.x - 1500, y: t.y + 1500 }, s = session();
    const said = say(s, `mark the entry at ${clicked(s.clock.world, wrong)}`);
    expect(said).toMatch(/lone tree would bear south-?east/);
    expect(said).toMatch(/pilot gives south-?west/);
    expect(said).not.toMatch(/I make it the same/);
    say(s, `mark the entry at ${clicked(s.clock.world, PILOTS_ENTRY)}`);
    expect(s.clock.world.levelOrders!.places!.filter((p) => p.id === "entry")).toHaveLength(1);
    expect(entry(s)!.x).toBeCloseTo(PILOTS_ENTRY.x, -2);
  });

  it("the pilot's bearings are the ones it is judged by", () => { expect(ENTRY_BEARINGS).toEqual({ spire: 140.625, tree: 225 }); });
});
