/**
 * The order to keep station (docs/design/keeping-station.md, K5): match her speed as a sail order
 * alongside the captain's helm; keep station, close or separate as the master's own conning. What
 * ends each, what the officers say, and that the vessel is meant to be close.
 */
import { describe, expect, it } from "vitest";
import { CABLE } from "../../src/core/units.ts";
import { createObject } from "../../src/objects/objects.ts";
import { compileDirective } from "../../src/orders/compile.ts";
import { issueOrder, issueOrders } from "../../src/orders/orders.ts";
import { answerQuestion } from "../../src/orders/officers.ts";
import type { OrderSpec } from "../../src/orders/types.ts";
import { meantVessels, ours, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { describeOrder } from "../../src/present/view.ts";
import { frigateAtSea, hoyUnderWay, sail } from "./support.ts";
import { createTrial } from "../../src/exercise/trials.ts";

const at = (x: number, y: number) => {
  const w = frigateAtSea({ preset: "topsails", windKn: 14, speedKn: 5 });
  hoyUnderWay(w, { x, y, course: 90, kn: 4 });
  return w;
};
const keep = (mode: "match" | "station" | "close" | "separate", extra: Partial<Extract<OrderSpec, { kind: "keep-station" }>> = {}): OrderSpec =>
  ({ kind: "keep-station", target: "hoy", name: "the hoy", mode, ...extra });
const ahead = (w: World) => w.objects.find((o) => o.id === "hoy")!.x - ours(w).ship.x;

describe("match her speed: a sail order, the helm left to the captain", () => {
  it("runs alongside the helm order, and she keeps the hoy's speed (no place on her is held: the-con.md, K1)", () => {
    const w = at(0, -150);
    const helm = issueOrder(w, { kind: "steer", heading: 90 });
    const o = issueOrder(w, keep("match"));
    expect(ours(w).sailOrder).toBe(o);
    expect(ours(w).order).toBe(helm);
    sail(w, 300);
    const lay = ahead(w);
    sail(w, 600);
    // Ten minutes at her speed: she slides along her side by no more than the watch's figure is out, eight metres a minute.
    expect(Math.abs(ahead(w) - lay)).toBeLessThan(80);
    expect(o.status).toBe("active"); // a standing order
  });

  it("shivering or filling a sail by hand ends it: the sail is the captain's again", () => {
    const w = at(0, -150);
    issueOrder(w, keep("match"));
    sail(w, 120);
    issueOrder(w, { kind: "shiver", groups: ["main"], name: "the main topsail" } as OrderSpec);
    expect(ours(w).crew.station).toBeNull();
  });

  it("laying her aboard, or heaving to, ends it: those work the sails themselves", () => {
    for (const spec of [{ kind: "lay-aboard", target: "hoy", name: "the hoy" }, { kind: "heave-to" }] as OrderSpec[]) {
      const w = at(0, -150);
      issueOrder(w, keep("match"));
      sail(w, 120);
      issueOrder(w, spec);
      expect(ours(w).crew.station, spec.kind).toBeNull();
      expect(ours(w).sailOrder, spec.kind).toBeNull();
    }
  });

  it("a helm order leaves it be; a sail order ends it, and fills what he spilled", () => {
    const w = at(0, -150);
    issueOrder(w, keep("match"));
    sail(w, 200);
    issueOrder(w, { kind: "steer", heading: 95 });
    expect(ours(w).crew.station).not.toBeNull();
    issueOrder(w, { kind: "make-sail", preset: "topsails" });
    expect(ours(w).crew.station).toBeNull();
    expect(Object.values(ours(w).ship.trim).every((t) => t.mode === "auto")).toBe(true);
  });
});

describe("keep station, close, separate: the master cons", () => {
  it("close on her at a knot until a cable: he reports her speed, then that we have closed; the order stands", () => {
    const w = at(4 * CABLE, 0);
    const o = issueOrder(w, keep("close", { rateKn: 1, until: CABLE }));
    expect(ours(w).order).toBe(o);
    const events = sail(w, 2400);
    const judged = events.find((e) => e.type === "VesselJudged")!;
    expect(describeEvent(judged, w)).toMatch(/^Master: I make the hoy four knots, sir, steering (east|E)/);
    const on = events.find((e) => e.type === "OnStation")!;
    expect(describeEvent(on, w)).toBe("Master: Closed to a cable of the hoy, sir.");
    expect(o.status).toBe("active");
  });

  it("a new station on the same vessel keeps his reckoning of her: he does not judge her afresh", () => {
    const w = at(4 * CABLE, 0);
    issueOrder(w, keep("close", { until: 2 * CABLE }));
    const first = sail(w, 120);
    expect(first.filter((e) => e.type === "VesselJudged")).toHaveLength(1);
    issueOrder(w, keep("station", { at: { bearing: -90, range: CABLE / 2 } }));
    expect(ours(w).crew.watch.on.hoy!.est.ready).toBe(true);
    expect(sail(w, 120).filter((e) => e.type === "VesselJudged")).toHaveLength(0);
  });

  it("a helm order ends it: the helm is the captain's again, and the sails he spilled are filled", () => {
    const w = at(4 * CABLE, 0);
    issueOrder(w, keep("close", { rateKn: 1, until: CABLE }));
    sail(w, 300);
    issueOrder(w, { kind: "steer", heading: 80 });
    expect(ours(w).crew.station).toBeNull();
    expect(ours(w).crew.helm.order).toMatchObject({ kind: "course", heading: 80 });
    expect(Object.values(ours(w).ship.trim).every((t) => t.mode === "auto")).toBe(true);
  });

  it("beating to quarters, or the retreat, leaves the station be", () => {
    const w = at(4 * CABLE, 0);
    const o = issueOrder(w, keep("close", { until: CABLE }));
    issueOrder(w, { kind: "quarters", beat: "to" });
    expect(ours(w).crew.station).not.toBeNull();
    expect(ours(w).order).toBe(o);
  });

  it("it takes the sail out of a standing sail order's hands: the master holds the speed", () => {
    const w = at(4 * CABLE, 0);
    const carry = issueOrder(w, { kind: "carry-sail" });
    issueOrder(w, keep("station", { at: { astern: CABLE } }));
    expect(carry.status).toBe("belayed");
    expect(ours(w).sailOrder).toBeNull();
  });

  it("the vessel is meant to be close while he keeps station on her", () => {
    const w = at(4 * CABLE, 0);
    expect(meantVessels(w).has("hoy")).toBe(false);
    issueOrder(w, keep("close", { until: CABLE }));
    expect(meantVessels(w).has("hoy")).toBe(true);
  });

  it("she is lashed alongside, or lost: his work is done", () => {
    const w = at(4 * CABLE, 0);
    issueOrder(w, keep("station", { at: { astern: CABLE } }));
    sail(w, 60);
    w.objects = w.objects.filter((o) => o.id !== "hoy");
    sail(w, 1);
    expect(ours(w).crew.station).toBeNull();
    expect(ours(w).order).toBeNull();
  });
});

describe("what the officers say, and what status shows", () => {
  it("the orders described", () => {
    expect(describeOrder(keep("match"))).toBe("match the hoy's speed");
    expect(describeOrder(keep("close", { rateKn: 1, until: CABLE }))).toBe("close the hoy at 1 knot to a cable");
    expect(describeOrder(keep("close"))).toBe("close the hoy to a cable");
    expect(describeOrder(keep("separate", { rateKn: 1, until: 3 * CABLE }))).toBe("open from the hoy at 1 knot to 3 cables");
    expect(describeOrder(keep("station", { at: { astern: 2 * CABLE } }))).toBe("keep station 2 cables astern of the hoy");
    expect(describeOrder(keep("station", { at: { bearing: 90, range: CABLE / 2 } }))).toBe("keep station on the hoy's starboard beam, half a cable off");
  });

  it("the reports", () => {
    const w = at(4 * CABLE, 0);
    issueOrder(w, keep("station", { at: { bearing: -135, range: CABLE } }));
    const e = (type: string, data: Record<string, unknown>) => describeEvent({ t: 0, type, significance: 1, data: { vessel: "hoy", ...data } }, w);
    expect(e("OnStation", { mode: "station", range: 185 })).toBe("Master: On station, sir: a cable on the hoy's larboard quarter.");
    expect(e("OnStation", { mode: "separate", range: 555 })).toBe("Master: Three cables off the hoy, sir.");
    expect(e("VesselJudged", { speedKn: 0.25, course: 350 })).toBe("Master: The hoy is making next to no way, sir.");
    expect(e("VesselJudged", { speedKn: 3.5, course: 90 })).toMatch(/^Master: I make the hoy three and a half knots, sir, steering /);
    expect(e("SpeedBeyond", { why: "heels" })).toBe("Master: The hoy has the heels of us, sir, under all the sail she'll bear.");
    // Close-hauled the studding sails would not draw (T83): he speaks of this course, not of all she may carry.
    expect(e("SpeedBeyond", { why: "heels", course: true })).toBe("Master: The hoy has the heels of us, sir, on this course, under all the sail that will draw.");
    // Slower than us (the coordinator's default 5, 2026-12-19): not "the heels of us".
    expect(e("SpeedBeyond", { why: "heels", herKn: 2, ourKn: 3 })).toBe("Master: I can't close the hoy as fast as you'd like, sir: she makes two knots to our three.");
    expect(e("SpeedBeyond", { why: "heels", herKn: 3.4, ourKn: 3 })).toBe("Master: The hoy has the heels of us, sir, under all the sail she'll bear.");
    // Held by the captain's plan (T160): he names it, and what she would carry.
    expect(e("SpeedBeyond", { why: "heels", held: "topsails", carry: "all sail" })).toBe("Master: The hoy has the heels of us, sir, under topsails, as you ordered. She'd carry all sail.");
    expect(describeEvent({ t: 0, type: "SpeedBeyond", significance: 2, data: { why: "heels", kn: 6, held: "fighting sail", carry: "plain sail" } }, w))
      .toBe("Master: She'll not make six knots, sir, under fighting sail, as you ordered. She'd carry plain sail.");
    // The slowest she will go is too fast for the vessel (T177, the user's words).
    expect(e("HeavesToBy", {})).toBe("Master: I'll heave her to, sir, and let the hoy draw ahead.");
    expect(e("DroppedAway", {})).toBe("Master: We've dropped away from the hoy, sir: I'll fill and stand back to our station.");
    expect(e("DroppedAway", { often: true })).toContain("I can't keep our station on the hoy lying to, sir");
    expect(e("DroppedAway", { again: true })).toBe("Master: I'm standing back to our station on the hoy, sir.");
    expect(e("ManoeuvrePhase", { phase: "ready about", quiet: true })).toBeNull();
    expect(e("SailForSpeed", { preset: "close-reefed topsails", more: false })).toBe("Master: She'll not go slow enough under the least of her canvas, sir: I'll close-reef the topsails.");
    expect(e("SailForSpeed", { preset: "topsails", more: false })).toBe("Master: I must shorten sail not to overrun the hoy, sir: topsails.");
    expect(e("SpeedBeyond", { why: "overrun" })).toBe("Master: We'll overrun the hoy, sir, even with every sail spilled.");
    // By his table's ladder (the-con.md, K5): the slowest he can hold her with the helm in balance, to the half knot above.
    expect(e("SpeedBeyond", { why: "handy", leastKn: 2.66 })).toBe("Master: We'll overrun the hoy, sir: I cannot hold her under three knots on this course and keep her handy.");
    const own = (data: Record<string, unknown>) => describeEvent({ t: 0, type: "SpeedBeyond", significance: 2, data }, w);
    expect(own({ why: "handy", leastKn: 3.9, kn: 2 })).toBe("Master: I cannot hold her under four knots on this course and keep her handy, sir. If you want the way off her, I'd heave to.");
    expect(own({ why: "handy", leastKn: 2.2, kn: 1 })).toBe("Master: I cannot hold her under two and a half knots on this course and keep her handy, sir. If you want the way off her, I'd heave to.");
  });

  it("a buoy is no vessel to keep station on", () => {
    const w = frigateAtSea();
    w.objects.push(createObject("can", { id: "no1", name: "No. 1", x: 300, y: 0 }));
    expect(compileDirective(w, { intent: { kind: "keep-station", target: "no1", mode: "match" } })).toEqual({ error: "No. 1 is no vessel to keep station on, sir." });
  });

  it("a station named on her is laid by the wind and where we lie: her lee beam, her weather quarter, her bow", () => {
    // The wind from the north and the hoy steering east: her weather side is larboard, her lee starboard.
    const w = at(4 * CABLE, 100);
    const station = (position: Record<string, unknown>) => {
      const r = compileDirective(w, { intent: { kind: "keep-station", target: "hoy", mode: "station", position } as never });
      return "specs" in r ? (r.specs[0] as Extract<OrderSpec, { kind: "keep-station" }>).at : r;
    };
    expect(station({ part: "beam", side: "lee", range: 92.6 })).toEqual({ bearing: 90, range: 92.6 });
    expect(station({ part: "quarter", side: "weather" })).toEqual({ bearing: -135, range: CABLE });
    expect(station({ part: "astern", range: 370.4 })).toEqual({ astern: 370.4 });
    expect(station({ part: "bow" })).toEqual({ bearing: 45, range: CABLE }); // we lie south of her, on her starboard side: her starboard bow
    expect(station({ part: "beam", side: "starboard" })).toEqual({ bearing: 90, range: CABLE });
  });

  it("making for a vessel under way is closing on her", () => {
    const w = at(6 * CABLE, 0);
    expect(compileDirective(w, { intent: { kind: "make-for", target: "hoy" } })).toEqual({ specs: [{ kind: "keep-station", target: "hoy", name: "the hoy", mode: "close" }] });
  });
});


describe("closing on a vessel as she gets under way", () => {
  // Found replaying the station demo (2026-12-06): "chase the hoy" given as she slipped her buoy. The line he
  // closed along was taken in her frame while she lay moored (her heading); under way her frame is her course,
  // and the line swung round her to the far side, so the frigate ran up her wake and knocked her.
  it("he closes to two cables along the bearing she is on once she is under way, and never touches her", () => {
    const w = createTrial("hoy", 1, { par: false });
    issueOrder(w, { kind: "sail-course" });
    sail(w, 900, (types) => types.includes("StartCrossed"));
    issueOrder(w, keep("close", { until: 2 * CABLE }));
    const hoy = w.objects.find((o) => o.id === "hoy")!;
    let nearest = Infinity;
    const seen: string[] = [];
    for (let i = 0; i < 1500 && !seen.includes("OnStation"); i++) {
      seen.push(...sail(w, 1).map((e) => e.type));
      nearest = Math.min(nearest, Math.hypot(hoy.x - ours(w).ship.x, hoy.y - ours(w).ship.y));
    }
    expect(seen).toContain("OnStation");
    expect(seen).not.toContain("ContactStarted");
    // Swinging round her to her beam over the close's end (the user, 2026-12-11), he cuts inside two cables a little.
    expect(nearest).toBeGreaterThan(1.25 * CABLE);
  }, 60_000);
});

describe("an officer's sail offer taken while keeping station (21's nerve playtest, 2026-12-19)", () => {
  it("yes to clewing up a sail keeps the station: the sail is the captain's, the station the master's", () => {
    const w = at(0, -2 * CABLE);
    issueOrder(w, keep("station", { at: { astern: CABLE } }));
    sail(w, 30);
    expect(ours(w).crew.station).toBeTruthy();
    w.officers.inquiry = { kind: "stay-gone", role: "master", nature: "harm", matter: "main", at: w.t, facts: { mast: "main" },
      proposal: { kind: "handle-sail", work: "clew-up", sails: ["main-topgallant"], name: "the main topgallant" } };
    const specs = answerQuestion(w, "yes")!;
    issueOrders(w, specs);
    expect(ours(w).crew.station?.vessel).toBe("hoy");
  });
});
