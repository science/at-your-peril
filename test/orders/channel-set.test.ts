/**
 * Hove to off the pilot's entry, she is set to leeward of it (T267; the user's play of 2026-12-28, seed 8549): hove to at eleven minutes past three a cable to the east
 * of the line, he had her there for forty minutes. The flood and the wind took her half a mile to the eastward, she could no longer fetch the entry, and nobody said so.
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { onTheLine } from "../../src/coast/pilots-bay.ts";
import { contextFor } from "../../src/command/context.ts";
import { interpretOffline } from "../../src/command/interpret.ts";
import { KNOT } from "../../src/core/units.ts";
import { channelStep } from "../../src/orders/channel-aims.ts";
import { channelChecks, channelStage, gainsRoom, marksSeen, tooEarly } from "../../src/orders/channel.ts";
import { setChecks } from "../../src/orders/channel-set.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { barWords, channelAdvice } from "../../src/present/channel-words.ts";
import { inquiryWords } from "../../src/present/text.ts";
import { pilotWords } from "../../src/present/pilot-words.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => { const w = pilotsLevel(8549), s = createSession(w, { scenario: "pilots-channel", seed: 8549, autoPause: "off" }); execute(s, "lay off the entry for me"); delete w.channel!.planning; return w; });
const at = (h: number, m = 0) => (h - 8) * 3600 + m * 60;
/** Lying hove to on the starboard tack, as she lay in his game. */
const lying = (along: number, off: number, t: number): World => {
  const w = start(), me = ours(w);
  Object.assign(me.ship, onTheLine(along, off), { heading: 188, u: 0, v: 0, r: 0 }); w.t = t; w.landWatch = { lastSeen: t, bearing: 185 }; delete w.reckoned; delete w.pilot!.seen;
  me.crew.manoeuvre = { kind: "heave-to", done: true } as never; me.crew.helm.order = { kind: "wind", twa: 71 } as never;
  return w;
};
const session = (w: World): Session => createSession(w, { scenario: "pilots-channel", seed: 8549, autoPause: "normal" });
const told = (w: World) => { const f = setChecks(w)[0]; return f && { ...f, words: inquiryWords({ kind: f.kind, facts: f.facts, proposal: f.proposal }, w) }; };

describe("hove to off the entry, the flood setting her past it", () => {
  it("while she can still fetch it, the master says that she will not for long, and would stand off on the tack that wins to windward", () => {
    const f = told(lying(-4230, 210, at(15, 14)))!;
    expect(f).toMatchObject({ kind: "set-to-leeward", role: "master", level: 0, proposal: { kind: "full-and-by", tack: "larboard" } });
    expect(f.words).toMatch(/to the eastward.*in about \w+ minutes.*not fetch the entry.*Shall we fill, and stand off on the larboard tack.*\?/s);
  });

  it("lying well to windward of the line, or with way on her, or at anchor, or by his own word outside for the night, he says nothing of it", () => {
    expect(told(lying(-4230, -500, at(15, 14)))).toBeUndefined();
    const way = lying(-4230, 210, at(15, 14)); ours(way).crew.manoeuvre = null; ours(way).ship.u = 4 * KNOT; expect(told(way)).toBeUndefined();
    const fast = lying(-4230, 210, at(15, 14)); ours(fast).crew.moored = { x: 0, y: 0 } as never; expect(told(fast)).toBeUndefined();
    const lies = lying(-4230, 210, at(15, 14)); lies.channel!.outside = "lies"; expect(told(lies)).toBeUndefined();
  });

  it("nor with the marks gone, nor with the entry on no chart", () => {
    expect(told(lying(-4230, 400, at(17, 0)))).toBeUndefined();
    const w = lying(-4230, 400, at(15, 14)); w.levelOrders!.places = w.levelOrders!.places!.filter((p) => p.id !== "entry"); expect(told(w)).toBeUndefined();
  });

  it("set past where she can fetch it, he says how long the beat will be and how long there is to begin it, and would make for the entry", () => {
    const f = told(lying(-4120, 660, at(15, 29)))!;
    expect(f).toMatchObject({ level: 1, proposal: { kind: "make-for", target: "entry" } });
    expect(f.words).toMatch(/to leeward of the entry.*beat up to it.*Shall we fill, and make for the entry\?/s);
    expect(Number(f.facts.back)).toBeGreaterThan(20); expect(Number(f.facts.within)).toBeLessThan(12);
  });

  it("too far gone to be in the pool by the light, he says so, and what can still be done", () => {
    const f = told(lying(-4000, 1160, at(15, 44)))!;
    expect(f).toMatchObject({ matter: "late", proposal: { kind: "anchor", deck: { what: "come-to", outside: true } } });
    expect(f.words).toMatch(/too far to leeward.*light.*boats.*Shall we anchor outside the sands/s);
  });

  it("within a few minutes of the pilot's own question he holds his tongue: it is the same matter", () => {
    const w = lying(-4120, 660, at(15, 29)); w.officers.memory["bar-water|open"] = { kind: "bar-water", nature: "danger", raises: 1, at: at(15, 27), level: 0, goneSince: null };
    expect(told(w)).toBeUndefined();
    w.officers.memory["bar-water|open"]!.at = at(15, 22); expect(told(w)).toBeDefined();
  });

  it("asked what he is to do now, or what the master would advise, the captain hears the same, with an order that the parser reads", () => {
    const early = lying(-4230, 210, at(15, 14)), lost = lying(-4000, 1160, at(15, 44));
    expect(channelStep(early)!.remind).toMatch(/set to the eastward.*\(full and by on the larboard tack\)/); expect(channelAdvice(early)).toMatch(/\(full and by on the larboard tack\)/);
    expect(channelStep(lost)!.remind).toMatch(/\(anchor outside the sands\)/); expect(channelStep(lost)!.remind).not.toMatch(/Shall we stand in/); expect(channelAdvice(lost)).toMatch(/\(anchor outside the sands\)/);
    expect(interpretOffline("anchor outside the sands", contextFor(lost)).unresolved).toBeFalsy();
    // Lying there with time in hand yet, he is told that she does not lie still.
    expect(channelStep(lying(-4400, -300, at(15, 0)))!.remind).toMatch(/set to the eastward while she lies/);
  });

  it("standing off on that tack, she is not called in from leeward of the line while a few minutes will win her up to it, nor kept off for it longer than that", () => {
    const w = lying(-4230, 210, at(15, 14)), me = ours(w); issueOrder(w, { kind: "full-and-by", tack: "larboard" });
    // As soon as it is ordered, before she is round.
    expect(channelStep(w)!.remind).toBeUndefined();
    me.crew.manoeuvre = null; Object.assign(me.ship, onTheLine(-4300, 130), { heading: 326, u: 4.5 * KNOT }); delete w.reckoned; w.t = at(15, 21);
    expect(gainsRoom(w)).toBe(true); expect(channelChecks(w).map((f) => f.matter)).not.toContain("open");
    w.t = at(15, 32); Object.assign(me.ship, onTheLine(-4900, -100)); delete w.reckoned;
    expect(gainsRoom(w)).toBe(false); expect(channelChecks(w).map((f) => f.matter)).toContain("open");
    // The wind such that she wins nothing: he does not keep her there while the light goes (seed 1, nineteen minutes of it).
    Object.assign(me.ship, onTheLine(-5200, 175)); delete w.reckoned; w.t = at(15, 31); expect(gainsRoom(w)).toBe(false); expect(channelChecks(w).map((f) => f.matter)).toContain("open");
  });

  it("filled by his yes before the pilot's hour, she stands off till the pilot says", () => {
    const w = lying(-4230, 210, at(15, 10)); issueOrder(w, { kind: "full-and-by", tack: "larboard" });
    expect(tooEarly(w)).toMatchObject({ off: true }); expect(channelStep(w)!.aim).toMatch(/pilot will say when/);
  });
});

describe("the hour of the water", () => {
  it("comes first in the pilot's call, by the clock, and why he speaks now", () => {
    const f = channelChecks(lying(-4176, 480, at(15, 23))).find((x) => x.matter === "open")!;
    expect(pilotWords("bar-water", f.facts)).toMatch(/^There'll be water on the bar for her at a quarter to four in the afternoon, Captain, .*minutes to work her back to it.*If we fill now, .*light .*a quarter to five.*Shall we stand in for the entry\?$/s);
  });
  it("and is given as plainly when it is asked for", () => {
    expect(barWords(lying(-4176, 480, at(15, 23)))).toMatch(/Not yet, Captain\. She'll have enough from a quarter to four in the afternoon/);
  });
});

describe("the user's own run", () => {
  /** From just before he hove her to: a minute past ten past three, standing down full and by to the east of the line. */
  const his = () => {
    const w = start(), me = ours(w); Object.assign(me.ship, onTheLine(-4531, 171), { heading: 188, u: 4.7 * KNOT, v: 0, r: 0 }); w.t = at(15, 11) + 30; delete w.reckoned;
    const s = session(w); execute(s, "full and by"); execute(s, "heave to"); return { w, s };
  };
  it("a yes to the master, and to the pilot after him, has her at the entry with the water on the bar and an hour of the light", () => {
    const { w, s } = his(); let said = "", asked = 0;
    for (let i = 0; i < 40 && channelStage(w) !== "line" && w.t < at(16, 41); i++) {
      if (w.officers.inquiry?.kind === "set-to-leeward") { asked++; expect(w.t).toBeLessThan(at(15, 20)); }
      said += execute(s, w.officers.inquiry ? "yes" : "next 5").join("\n");
    }
    expect(asked).toBe(1); expect(said).toMatch(/Shall we fill, and stand off on the larboard tack/);
    expect(channelStage(w)).toBe("line"); expect(w.t).toBeGreaterThan(at(15, 36)); expect(w.t).toBeLessThan(at(16, 5)); expect(marksSeen(w)).toBe(true);
  }, 60_000);

  it("a no to everybody hears of it twice, and once that it is too late", () => {
    const { w, s } = his(), asked: string[] = []; let last = -1;
    for (let i = 0; i < 80 && w.t < at(16, 30); i++) {
      const q = w.officers.inquiry; if (q && q.at !== last) { last = q.at; if (q.kind === "set-to-leeward") asked.push(q.matter); }
      execute(s, q ? "no" : "wait 5");
    }
    expect(asked).toEqual(["set-to-leeward|sets", "set-to-leeward|sets", "set-to-leeward|late"]);
  }, 60_000);
});
