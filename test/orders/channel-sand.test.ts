/**
 * What goes wrong in the pilot's channel (docs/design/the-pilots-channel.md, PC8): on the sand, on the bank to leeward and the bank to
 * windward, with the tide making and with it going.
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { byTheLine, onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { heaveTo, layOut, tackleOf } from "../../src/orders/anchors.ts";
import { morningTide, onSand } from "../../src/orders/channel-sand.ts";
import { channelStep } from "../../src/orders/channel-aims.ts";
import { soldiersOf } from "../../src/orders/ferry.ts";
import { draughtOf } from "../../src/orders/lighten.ts";
import { believedDepth } from "../../src/orders/pilotage.ts";
import { hour as hourOf, nightOnSandEnd, nightOnSandWords } from "../../src/present/sand-words.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => pilotsLevel(1));
const at = (h: number, m = 0) => (h - 8) * 3600 + m * 60;

/** Standing on to one bank or the other, all her sails furled, with so much way on her (m/s), till she touches: at two knots gently, at four well up it. */
function touched(h: number, m: number, side: "east" | "west", way = 1): World {
  const w = start(), me = ours(w), by = side === "east" ? 1 : -1;
  // On the weather bank she must be put well at it, or the wind takes her across to the other.
  Object.assign(me.ship, onTheLine(-700, by * (side === "east" ? 55 : 62)), { heading: PILOTS_LINE - by * (side === "east" ? 15 : 50), u: way, v: 0 });
  me.crew.helm.order = { kind: "course", heading: 140 }; // and not the course she began the evening on, which would take her across to the other bank
  for (const sail of Object.values(me.ship.sails)) sail.stage = "furled";
  w.t = at(h, m);
  me.lights = "darkened";
  for (let i = 0; i < 600 && !me.ship.aground; i++) stepWorld(w);
  if (!me.ship.aground) throw new Error("she never touched");
  for (let i = 0; i < 20; i++) stepWorld(w); // she runs on till the sand holds her
  return w;
}

describe("hove on, aground in a tideway", () => {
  it("the launch's time to lay the anchor out is promised with the set she must row against", () => {
    const w = start(), me = ours(w);
    Object.assign(me.ship, onTheLine(-1473, 150), { heading: PILOTS_LINE + 30, u: 0, v: 0 });
    for (const sail of Object.values(me.ship.sails)) sail.stage = "furled";
    w.t = at(16, 26); delete w.reckoned; // his reckoning has her where she lies, and so the pilot's set for that place
    stepWorld(w);
    const out = layOut(w, me, "stream", { bearing: 270, distance: 180 });
    if (!out.ok) throw new Error(out.why);
    const from = w.t, stream = tackleOf(me).find((a) => a.id === "stream")!;
    for (let i = 0; i < 8000 && stream.where !== "down"; i++) stepWorld(w);
    expect(stream.where).toBe("down");
    expect((w.t - from) / out.seconds!).toBeGreaterThan(0.75);
    expect((w.t - from) / out.seconds!).toBeLessThan(1.35);
  }, 60_000);

  it("she goes the way the cable pulls her, and is not carried over the sand by the stream", () => {
    const w = touched(16, 1, "east"), me = ours(w);
    expect(layOut(w, me, "best-bower", { bearing: PILOTS_LINE + 90, distance: 137 }).ok).toBe(true);
    const bower = tackleOf(me).find((a) => a.id === "best-bower")!;
    for (let i = 0; i < 4000 && bower.where !== "down"; i++) stepWorld(w);
    const before = byTheLine(me.ship).off;
    heaveTo(w, me, "best-bower", 40);
    let farthest = before;
    // Held till the flood has all but lifted her, and then hove off to the west.
    for (let i = 0; i < 7200 && byTheLine(me.ship).off > before - 5; i++) { stepWorld(w); farthest = Math.max(farthest, byTheLine(me.ship).off); }
    expect(farthest).toBeLessThan(before + 0.5);
    expect(byTheLine(me.ship).off).toBeLessThanOrEqual(before - 5);
    expect(w.t).toBeLessThan(at(17, 15));
  }, 60_000);
});

const session = (w: World): Session => createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
const say = (s: Session, line: string) => execute(s, line).join("\n");
const run = (s: Session, minutes: number, done: () => boolean = () => false) => { let said = ""; for (let i = 0; i < minutes && !done(); i++) said += `\n${say(s, "wait 1")}`; return said; };
const ashore = (w: World): World => { w.shoreParties!.find((p) => p.kind === "passengers")!.where = "ashore"; return w; };

describe("what the tide will do for her, by the bank she is on", () => {
  it("the east bank is to leeward and the west to windward; tonight's tide floats her early on, and not at the top of it", () => {
    expect(onSand(touched(16, 1, "east"))).toMatchObject({ side: "east", lee: true, lifts: true });
    expect(onSand(touched(16, 1, "west", 2))).toMatchObject({ side: "west", lee: false, lifts: true });
    expect(onSand(touched(17, 2, "east", 2))).toMatchObject({ lifts: false });
    expect(onSand(touched(17, 49, "east", 2))).toMatchObject({ lifts: false });
    expect(onSand(start())).toBeNull();
  });
});

describe("on the bank to leeward with the tide making", () => {
  it("the pilot says that the wind holds her there, and the first lieutenant offers an anchor across the channel; a yes and a heave bring her off", () => {
    const w = touched(16, 1, "east"), s = session(w);
    let said = run(s, 3);
    expect(said).toMatch(/Pilot: .*tide's making, Captain, and she'll lift at about .*wind.*westward/s);
    expect(said).toMatch(/Ashby.*fast aground, sir\. Shall I carry out the stream anchor to the westward, across the channel\?/);
    expect(say(s, "yes")).toMatch(/stream anchor laid out a cable's length to the westward/);
    said = run(s, 25, () => tackleOf(ours(w)).find((a) => a.id === "stream")!.where === "down");
    expect(said).toMatch(/stream anchor is laid out to the westward, sir/);
    say(s, "heave her off");
    run(s, 40, () => !ours(w).ship.aground && Math.abs(byTheLine(ours(w).ship).off) < 45);
    expect(Math.abs(byTheLine(ours(w).ship).off)).toBeLessThan(45);
    expect(w.t).toBeLessThan(at(17, 30));
  }, 60_000);

  it("the master does not take the sails and give them back each time she lifts and touches", () => {
    const s = session(touched(16, 1, "east"));
    const said = say(s, "take in all sail") + run(s, 45);
    expect((said.match(/I have the sails/g) ?? []).length).toBeLessThanOrEqual(1);
  }, 60_000);
});

describe("on the bank to windward with the tide making", () => {
  it("the pilot says that she will blow clear, and nobody offers an anchor", () => {
    const said = run(session(touched(16, 1, "west", 2)), 4);
    expect(said).toMatch(/Pilot: .*lift.*wind/s);
    expect(said).not.toMatch(/stream anchor/);
  });
});

describe("the tide lost", () => {
  it("on the sand with the ebb making nobody offers what cannot serve: the pilot says so, and the first lieutenant asks about the morning", () => {
    const s = session(ashore(touched(17, 49, "east", 2)));
    const said = run(s, 5);
    expect(said).toMatch(/Pilot: .*not come off/s);
    expect(said).not.toMatch(/Shall I carry out the stream anchor/);
    expect(said).toMatch(/Ashby.*morning tide.*\?/s);
    expect(say(s, "status")).toMatch(/till the morning tide/);
  });

  it("with the passengers aboard yet, their landing comes first", () => {
    const s = session(touched(17, 2, "east", 2));
    expect(run(s, 5)).not.toMatch(/morning tide.*\?/);
    expect(say(s, "status")).toMatch(/land the passengers from where she lies/i);
  });

  it("shut in the pool, she is asked about too, and the aim does not send her out over a dry bar", () => {
    const w = ashore(start()), me = ours(w);
    Object.assign(me.ship, onTheLine(-40), { heading: PILOTS_LINE + 180, u: 0, v: 0 });
    for (const sail of Object.values(me.ship.sails)) sail.stage = "furled";
    me.lights = "darkened";
    w.t = at(19, 15);
    const s = session(w);
    say(s, "let go the anchor");
    const said = run(s, 12);
    expect(said).toMatch(/Ashby.*bar's shut, sir.*\?/s);
    expect(say(s, "status")).toMatch(/bar is shut/);
    expect(say(s, "status")).not.toMatch(/Take her out by the channel/);
  });
});

describe("the night on the sand, told", () => {
  it("what it costs her is worked from the water she wants at the top of the morning tide", () => {
    const early = morningTide(ashore(touched(18, 13, "east", 2))), top = morningTide(ashore(touched(17, 31, "east", 2)));
    expect(early.wants).toBeLessThan(top.wants);
    expect(early.means).toEqual(["water", "bowers"]);
    expect(top.means).toEqual(["water", "bowers", "dig"]);
    expect(top.off).toBeGreaterThan(at(29, 0));
    expect(top.off!).toBeLessThan(at(31, 0));
  });

  // "At about half past eight she sits down", told of a ship that had been on the sand since 18:33, at past ten (the newcomer's play).
  it("the hour she takes the ground is the tide's, and none is told if she is on it already", () => {
    const m = morningTide(ashore(touched(18, 13, "east", 2)));
    expect(m.down).toBeNull();
    expect(m.over).toBeGreaterThan(at(18, 13));
    expect(m.over).toBeLessThan(m.low);
    const w = start(), me = ours(w);
    Object.assign(me.ship, onTheLine(0, 0), { u: 0, v: 0 }); w.t = at(18, 55);
    const pool = morningTide(w), draught = draughtOf(me);
    expect(pool.down).toBeGreaterThan(at(18, 55));
    expect(believedDepth(w, me, me.ship, pool.down!).depth).toBeLessThan(draught + 0.1);
    expect(nightOnSandWords(pool, { sand: false, aboard: false }).join(" ")).toContain(`at about ${hourOf(pool.down!)} she sits down in the pool`);
    expect(nightOnSandWords({ ...pool, down: null }, { sand: false, aboard: false }).join(" ")).toMatch(/she has sat down in the pool, so gently that the watch below did not wake/);
  });

  // "Takes them home before low water" (a newcomer's play, 2026-12-29), of men who, the one night being missed, are destroyed (the user, 2026-12-28).
  it("with the four not landed, the page tells what became of the men in the wood: from a fishing boat, or by ear if she is there yet at daylight", () => {
    const m = morningTide(ashore(touched(18, 13, "east", 2))), all = { all: 120, aboard: 0, boats: 0 };
    const off = nightOnSandWords({ ...m, off: m.off ?? at(29) }, { sand: true, aboard: true, men: all }).join("\n");
    expect(off).toMatch(/fishing boat from Erquy.*beaten at daybreak on the 29th.*hundred and twenty.*shot there/s); expect(off).not.toMatch(/\bhome\b/);
    const fast = nightOnSandWords({ ...m, off: null }, { sand: true, aboard: true, men: all }).join("\n");
    expect(fast).toMatch(/musketry in the wood above the cove/); expect(fast).not.toMatch(/fishing boat|\bhome\b/);
  });

  // Nothing was said of them (a newcomer's evening, 2026-12-28): sixteen men in a cutter that had not got back.
  it("the soldiers are told of: on the beach, aboard, and in a boat that finds her in the night", () => {
    const m = { ...morningTide(ashore(touched(18, 13, "east", 2))), means: ["bowers" as const] }, told = (men: { all: number; aboard: number; boats: number }) => nightOnSandWords(m, { sand: true, aboard: false, men }).join("\n");
    expect(told({ all: 60, aboard: 0, boats: 0 })).toMatch(/The sixty are still upon the beach.*takes them back into the wood.*beaten at daybreak/);
    expect(told({ all: 60, aboard: 32, boats: 16 })).toMatch(/The boats find you.*sixteen of the soldiers.*forty-eight.*twelve who are left upon the beach go back into the wood.*beaten at daybreak/s);
    expect(told({ all: 60, aboard: 60, boats: 0 })).toMatch(/The sixty soldiers.*hauling/s);
    expect(nightOnSandWords(m, { sand: true, aboard: true, men: { all: 60, aboard: 0, boats: 0 } }).join("\n")).toMatch(/sixty are still in the wood above the cove/);
    expect(told({ all: 60, aboard: 60, boats: 0 })).not.toMatch(/left upon the beach|boats find/);
    expect(nightOnSandWords(m, { sand: true, aboard: false }).join("\n")).not.toMatch(/soldiers/);
    expect(nightOnSandEnd(m, { landed: true, men: { all: 60, aboard: 32, boats: 16 } })).toMatch(/passengers are ashore, forty-eight of the sixty royalists are aboard/);
    expect(nightOnSandEnd(m, { landed: false, men: { all: 60, aboard: 0, boats: 0 } })).toMatch(/none of the royalists was brought off.*The service has failed/);
    expect(nightOnSandEnd(m, { landed: true, men: { all: 60, aboard: 0, boats: 0 } })).not.toMatch(/failed/);
  });

  it("a yes tells it, and ends the evening with what it cost", () => {
    const w = ashore(touched(18, 13, "east", 2)), s = session(w);
    run(s, 5);
    const told = say(s, "yes");
    expect(told).toMatch(/low water, at about half past eleven, you/);
    expect(told).toMatch(/lanterns/);
    expect(told).toMatch(/\(The night is over: the passengers are ashore, none of the royalists was brought off, and she came off on the morning tide.*water.*Quit to leave it\.\)/s);
    expect(s.dayEnded).toBe(true);
  });
});

it("on the sand till morning with the four landed, he offers the boats for the soldiers, and next says so", () => {
  const w = touched(18, 50, "west"), p = w.shoreParties!.find((x) => x.kind === "passengers")!;
  Object.assign(p, { where: "ashore", place: "cove", met: true }); w.service!.ended = "landed"; soldiersOf(w)!.place = "cove"; w.lanterns![0]!.answered = w.t; w.lanterns![0]!.watch = { ...w.lanterns![0]!.watch!, reported: w.t } as never;
  expect(onSand(w)?.lifts).toBe(false);
  expect(channelStep(w)!.remind).toMatch(/on the beach, sir, .* sand or no sand/);
  expect(execute(createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" }), "next").join(" ")).toMatch(/Shall we send for them/);
});
