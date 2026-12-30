/**
 * A lee shore (T100, the user's decision of 2026-12-18): losing ground off a lee shore, the master offers to bring her to
 * an anchor while there is still room to leeward to veer the cable she needs; once she is too close in for it, he says
 * letting go won't hold her and clawing off is the only course. He never lets go of his own accord.
 */
import { describe, expect, it } from "vitest";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { createWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { BOTTOMS, type Coast } from "../../src/coast/coast.ts";
import { describeEvent } from "../../src/present/text.ts";
import { answerInquiry } from "../../src/orders/officers.ts";
import { tackleOf } from "../../src/orders/anchors.ts";
import { beginReckoning, doubtOf, reckonedOf } from "../../src/orders/dead-reckoning.ts";
import { keepLead } from "../../src/orders/lead.ts";
import { landInSight } from "../../src/orders/land-watch.ts";
import { carryOutDeck } from "../../src/cli/deck.ts";
import { createSession, execute, tick, type Session } from "../../src/cli/session.ts";
import { runTo } from "../../src/time/controller.ts";
import type { OrderSpec } from "../../src/orders/types.ts";
import { F5_WEATHERLINESS, sail } from "../orders/support.ts";
import { TEST_ORIGIN } from "./support.ts";
import { issueOrder } from "../../src/orders/orders.ts";

/**
 * A straight sandy shore along y = 0, eight kilometres long: dry land to the south, deepening northward by `slope`
 * (m of depth for each m out) to the grid's northern edge four kilometres out.
 */
function straightShore(slope = 1 / 60): Coast {
  const cell = 50, cols = 160, rows = 100, x0 = -4000, y0 = -1000;
  const depth = new Int16Array(cols * rows), bottom = new Uint8Array(cols * rows).fill(BOTTOMS.indexOf("sand"));
  for (let j = 0; j < rows; j++) {
    const y = y0 + (j + 0.5) * cell, d = y >= 0 ? slope * y : y / 50;
    for (let i = 0; i < cols; i++) depth[j * cols + i] = Math.round(d * 10);
  }
  return { name: "straight shore", origin: TEST_ORIGIN, cell, cols, rows, x0, y0, depth, bottom, dangers: [] };
}

/**
 * The sloop close-hauled on the larboard tack off the shore, the wind from the north (onshore), a stream of `set` m/s
 * setting her south onto it. Her bowers' cables bent unless `unbent`.
 */
function offTheShore(o: { y?: number; set?: number; slope?: number; heading?: number; unbent?: boolean; windKn?: number; t?: number } = {}): World {
  const w = createWorld({
    ...(o.t !== undefined ? { t: o.t } : {}),
    cls: ALBATROSS, name: "Albatross", preset: "topsails", heading: o.heading ?? 65, speedKn: 4,
    wind: { from: 0, kn: o.windKn ?? 16 }, seed: 1, weatherliness: F5_WEATHERLINESS, origin: TEST_ORIGIN, coast: straightShore(o.slope),
  });
  Object.assign(w.ships[0]!.ship, { x: -3500, y: o.y ?? 1800 });
  w.current = { east: 0, north: -(o.set ?? 0) };
  if (!o.unbent) for (const a of tackleOf(w.ships[0]!)) if (a.id === "best-bower" || a.id === "small-bower") a.bent = true;
  return w;
}

/** Yes to his offer, carried out as the session does: an order at the anchors is the order on deck. */
function yes(w: World): string[] {
  const spec = answerInquiry(w, "yes") as Extract<OrderSpec, { kind: "anchor" }>;
  expect(spec.kind).toBe("anchor");
  return carryOutDeck(w, spec.deck);
}

/** The open question or remark of a kind, as said. */
const heard = (w: World, events: GameEvent[], kind: string) => events.filter((e) => (e.type === "Inquiry" || e.type === "Remark") && e.data!.kind === kind);

/** Sail on, answering every other question of the officers no, until he speaks of the lee shore (or `seconds` pass). */
function untilLeeShore(w: World, seconds: number): { events: GameEvent[]; q: GameEvent | undefined } {
  const events: GameEvent[] = [];
  for (let s = 0; s < seconds; s += 5) {
    const ev = sail(w, 5);
    events.push(...ev);
    const q = heard(w, ev, "lee-shore")[0];
    if (q) return { events, q };
    if (w.officers.inquiry) answerInquiry(w, "no");
  }
  return { events, q: undefined };
}

describe("a lee shore: the master's anchor, let go in time (T100)", () => {
  it("losing ground close-hauled, offers to bring her to an anchor while there is room, early", () => {
    const w = offTheShore({ set: 1.5 }), v = w.ships[0]!;
    const { q } = untilLeeShore(w, 1800);
    expect(q).toBeDefined();
    expect(q!.type).toBe("Inquiry");
    expect(describeEvent(q!, w)).toMatch(/^Master: She's losing ground to leeward, sir: at this rate she'll be on (the land|the shoal water) in [a-z -]+\. We've [a-z -]+ fathoms here, and room yet to veer [a-z -]+ fathoms of cable\. Shall I bring her to an anchor while there's room\?$/);
    expect(q!.data!.proposal).toMatchObject({ kind: "anchor", deck: { kind: "anchor", what: "come-to" } });
    // Early: with five minutes and more before she would be on the shoal water.
    expect(Number((q!.data!.facts as Record<string, string>).seconds)).toBeGreaterThan(300);
    expect(v.ship.aground).toBeFalsy();
  });

  it("making for a place in the orders, he says how far off it the anchor leaves her, and the boats' pull (the coordinator's default 7, 2026-12-19)", () => {
    const w = offTheShore({ set: 1.5 }), v = w.ships[0]!;
    w.levelOrders = { id: "test", from: "the admiral", lines: [], heads: [], places: [{ id: "cove", name: "the cove", x: v.ship.x, y: v.ship.y + 7000 }] };
    issueOrder(w, { kind: "make-for", target: "cove", name: "the cove" });
    const { q } = untilLeeShore(w, 1800);
    expect(q).toBeDefined();
    expect(describeEvent(q!, w)).toMatch(/ Anchored here she'd lie [a-z ]+ miles off the cove: [a-z ]+ for the boats to pull it\. Shall I bring her to an anchor while there's room\?$/);
  });

  it("never lets go of his own accord: told no, she stands on, and once too close he says clawing off is the only course", () => {
    const w = offTheShore({ set: 1.5 }), v = w.ships[0]!;
    untilLeeShore(w, 1800);
    answerInquiry(w, "no");
    const { q } = untilLeeShore(w, 1800);
    expect(q).toBeDefined();
    expect(q!.type).toBe("Remark");
    expect(describeEvent(q!, w)).toMatch(/^Master: She's losing ground to leeward, sir: at this rate she'll be on (the land|the shoal water) in [a-z -]+\. We're too close in to anchor now: in [a-z -]+ fathoms she'd want [a-z -]+ fathoms of cable, and there's not the room under our lee to veer it and let the anchor bite\. Letting go here won't hold her, sir: clawing off is the only course\.$/);
    expect(v.ship.aground).toBeFalsy();
    // Nobody lets go: she sails on until she takes the ground, her anchors at the bows.
    sail(w, 1200);
    expect(tackleOf(v).every((a) => a.where !== "down")).toBe(true);
  });

  it("told yes, she rounds to, lets go and brings up clear of the shore", () => {
    const w = offTheShore({ set: 1.5 }), v = w.ships[0]!;
    untilLeeShore(w, 1800);
    expect(yes(w).join(" ")).toMatch(/^Master: Aye aye, sir\. I'll bring her to here\.$/);
    const events = sail(w, 1800);
    expect(v.ship.aground).toBeFalsy();
    expect(events.some((e) => e.type === "BroughtUp")).toBe(true);
    expect(tackleOf(v).some((a) => a.where === "down" && !a.dragging)).toBe(true);
  });

  it("with the cables not bent, offers to bend them while there's room", () => {
    const w = offTheShore({ set: 1.5, unbent: true, y: 2900 });
    // The master's question of the cables in soundings, told no, comes first.
    const { q } = untilLeeShore(w, 1800);
    expect(q).toBeDefined();
    expect(describeEvent(q!, w)).toMatch(/Shall I have the cables bent, to let go while there's room\?$/);
    expect(q!.data!.proposal).toMatchObject({ kind: "anchor", deck: { kind: "anchor", what: "bend" } });
  });

  it("says nothing while she holds her own, or gains ground, off the shore", () => {
    const w = offTheShore({ set: 0 });
    expect(untilLeeShore(w, 1800).q).toBeUndefined();
  });

  it("says nothing when the captain stands in for the shore on purpose, with the wind free", () => {
    const w = offTheShore({ heading: 150, y: 2000 });
    expect(untilLeeShore(w, 900).q).toBeUndefined();
  });
});

describe("a lee shore at the REPL (T100)", () => {
  /** Run the game on, saying no to any other question, until the master speaks of the lee shore; what was said. */
  function runToLeeShore(s: Session, seconds: number): string[] {
    const said: string[] = [];
    const end = s.clock.world.t + seconds;
    while (s.clock.world.t < end) {
      if (s.clock.paused) s.clock.paused = false;
      runTo(s.clock, Math.min(end, s.clock.world.t + 5));
      const now = tick(s, 0);
      said.push(...now);
      if (now.some((l) => /losing ground to leeward/.test(l))) return said;
      if (s.clock.world.officers.inquiry) said.push(...execute(s, "no"));
    }
    return said;
  }

  it("the offer stops the game, and yes brings her to an anchor clear of the shore", () => {
    const s = createSession(offTheShore({ set: 1.5 }), { autoPause: "normal" }), v = s.clock.world.ships[0]!;
    const said = runToLeeShore(s, 1800);
    expect(said.at(-1)).toMatch(/Shall I bring her to an anchor while there's room\?$/);
    expect(s.clock.paused).toBe(true);
    expect(execute(s, "yes").join(" ")).toMatch(/I'll bring her to here\./);
    s.clock.paused = false;
    runTo(s.clock, s.clock.world.t + 1800);
    expect(v.ship.aground).toBeFalsy();
    expect(tackleOf(v).some((a) => a.where === "down")).toBe(true);
  });

  it("too close in, \"what would you advise?\" gets his word that clawing off is the only course", () => {
    const s = createSession(offTheShore({ set: 1.5 }), { autoPause: "normal" });
    runToLeeShore(s, 1800);
    execute(s, "no");
    const said = runToLeeShore(s, 1800);
    expect(said.at(-1)).toMatch(/clawing off is the only course\.$/);
    expect(execute(s, "what would you advise?").join(" ")).toMatch(/^Master: .*We're too close in to anchor now.*clawing off is the only course\.( She'll bear more sail than this, sir.*\?)?$/);
  });
});

describe("a lee shore out of sight of the land (T100; the coordinator: the officers act on what they would know)", () => {
  /** The same shore in thick weather, the land never in sight, the master keeping his reckoning. */
  function thick(lead: boolean): World {
    const w = offTheShore({ set: 1.5 }), v = w.ships[0]!;
    w.visibility = { clear: 300 };
    beginReckoning(w);
    if (lead) keepLead(w, v, { by: "captain" });
    return w;
  }

  it("with no lead going, his reckoning knows nothing of the stream that sets her in, and he says nothing", () => {
    const w = thick(false);
    expect(landInSight(w)).toBeNull();
    expect(untilLeeShore(w, 1500).q).toBeUndefined();
    expect(w.ships[0]!.leeRoom!.every((n) => !n.byLand)).toBe(true);
  });

  it("with the lead going, the lead shoaling tells him she is set in, and he offers; told yes, she brings up clear", () => {
    const w = thick(true), v = w.ships[0]!;
    const { q } = untilLeeShore(w, 1800);
    expect(q).toBeDefined();
    expect(describeEvent(q!, w)).toMatch(/Shall I bring her to an anchor while there's room\?$/);
    expect(yes(w).join(" ")).toMatch(/I'll bring her to here\./);
    sail(w, 1800);
    expect(v.ship.aground).toBeFalsy();
    expect(tackleOf(v).some((a) => a.where === "down")).toBe(true);
  });
});

describe("standing in on a board of her own (played on the page, 2026-12-30: said four minutes before he tacked her)", () => {
  /** Ten minutes of his notes in which her room under her lee goes from 1,500 m to 600, `drift` metres of it by going to leeward and the rest by standing on. */
  const closing = async (drift: number) => {
    const { pilotageChecks } = await import("../../src/orders/pilotage.ts"), w = offTheShore({ y: 900 }), me = w.ships[0]!;
    w.t += 600;
    me.leeRoom = Array.from({ length: 21 }, (_, i) => ({ t: w.t - 600 + i * 30, x: -3500 + 40 * i, y: 900 + (drift * (20 - i)) / 20, room: 1500 - 45 * i, working: true }));
    delete me.pilotSeen;
    return pilotageChecks(w).some((s) => s.kind === "lee-shore");
  };
  it("he does not say that she is losing ground when it is her own board that closes the land", async () => {
    expect(await closing(800)).toBe(true);
    expect(await closing(100)).toBe(false);
  });
});
