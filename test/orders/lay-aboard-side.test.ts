/**
 * Which side of her he lays the frigate on (docs/design/alongside-by-hand.md, A3; the user's
 * decision 1): her weather side when there is a choice. Already close on her lee side, he takes
 * the side he is on and says so. And how he crosses her wake when he must.
 */
import { describe, expect, it } from "vitest";
import { createSession, execute } from "../../src/cli/session.ts";
import { CABLE } from "../../src/core/units.ts";
import { tabledPlans } from "../../src/orders/judgement.ts";
import { issueOrder, sideToLay } from "../../src/orders/orders.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import type { OrderSpec } from "../../src/orders/types.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { frigateAtSea, hoyUnderWay, sail } from "./support.ts";

const LAY: OrderSpec = { kind: "lay-aboard", target: "hoy", name: "the hoy" };
/**
 * Wind from the north; the hoy steers east at four knots, so her weather side is her larboard (north)
 * side. The frigate lies `ahead` metres ahead of her and `toLarboard` metres on her larboard hand, steering east.
 */
function lying(ahead: number, toLarboard: number): World {
  const w = frigateAtSea({ preset: "topsails", windKn: 14, speedKn: 5 });
  hoyUnderWay(w, { x: -ahead, y: -toLarboard, course: 90, kn: 4 });
  issueOrder(w, { kind: "steer", heading: 90 });
  return w;
}
const hoy = (w: World) => w.objects.find((o) => o.id === "hoy")!;
const side = (w: World) => { const t = ours(w).crew.task; return t?.kind === "alongside" ? t.side : null; };
/** Where the frigate lies from her: ahead (+), and on her larboard hand (+). */
const from = (w: World) => ({ ahead: ours(w).ship.x - hoy(w).x, toLarboard: ours(w).ship.y - hoy(w).y });

describe("the sail he judges for laying her aboard", () => {
  // Found steering to cut the hoy off and then giving the order from her beam (the-con.md, P1): he turned down for
  // her quarter, a dead run for the minute it lasted, read his table for that course, and made all sail. The hands
  // were at it for eight minutes, and at taking it in again for ten.
  it("his table is read for her course, the course he will range up on, and not for the course of the moment", () => {
    const w = frigateAtSea({ preset: "topsails", windKn: 14, speedKn: 5, heading: 180 }); // dead before a northerly wind
    hoyUnderWay(w, { x: 0, y: -270, course: 90, kn: 4 }); // she is a cable and a half to the south, reaching east
    issueOrder(w, { kind: "steer", heading: 180 });
    issueOrder(w, LAY);
    const read = () => { const t = ours(w).crew.task; return t?.kind === "alongside" ? t.limits!.plans!.find((p) => p.preset === "topsails")!.speedKn : NaN; };
    const reaching = tabledPlans(APOLLO, 14, 90)!.find((p) => p.preset === "topsails")!.speedKn;
    const running = tabledPlans(APOLLO, 14, 180)!.find((p) => p.preset === "topsails")!.speedKn;
    expect(reaching - running).toBeGreaterThan(1); // the two courses are a knot and more apart under topsails
    expect(read()).toBeCloseTo(reaching, 6);
    sail(w, 25); // and when he reads it again as the work goes on
    expect(read()).toBeCloseTo(reaching, 6);
    expect(ours(w).crew.sails.target ?? "topsails").toBe("topsails");
  });
});

describe("the order given from her beam, standing in for her", () => {
  // The captain has steered to cut her off (the-con.md, P1) and gives the order a cable and a half on her weather
  // beam, heading in for her. The master turns down for her quarter and then onto her course. While he was still
  // turning, the part of his way that did not lie along her course was added to the speed he asked of the sails:
  // four knots of it here, and he made all sail for a speed whole topsails gave with two knots to spare.
  it("he makes no sail for the turn onto her course", () => {
    const w = lying(-110, 269);
    issueOrder(w, { kind: "steer", heading: 165 });
    sail(w, 40);
    issueOrder(w, LAY);
    const made = sail(w, 300).filter((e) => e.type === "SailForSpeed" && e.data!.more);
    expect(made.map((e) => e.data!.preset)).toEqual([]);
    // And he is up with her: within half a cable of her, on her course. (T50: a minute on. Since the rudder's drag she loses
    // a fifth of a knot more in the turn down for her quarter, and comes within three quarters of a cable at 350 s; on the
    // old helm, at 300 s, the moment this looked, with 2 m to spare.)
    sail(w, 60);
    expect(Math.hypot(from(w).ahead, from(w).toLarboard)).toBeLessThan(0.75 * CABLE);
  });
});

describe("the side he chooses", () => {
  it("her weather side, from astern, from her weather hand, and from far off on her lee hand", () => {
    for (const [ahead, toLarboard] of [[-300, 0], [-200, 150], [0, 200], [-100, -2.5 * CABLE], [200, -3 * CABLE], [-150, -100]] as const) {
      const w = lying(ahead, toLarboard);
      expect(sideToLay(hoy(w), 0, ours(w).ship), `${ahead}, ${toLarboard}`).toEqual({ side: "larboard" });
      issueOrder(w, LAY);
      expect(side(w)).toBe("larboard");
    }
  });

  it("within two cables on her lee hand, abreast or ahead of her: the side he is on", () => {
    for (const [ahead, toLarboard] of [[0, -150], [-50, -100], [100, -200], [0, -1.9 * CABLE]] as const) {
      const w = lying(ahead, toLarboard);
      expect(sideToLay(hoy(w), 0, ours(w).ship), `${ahead}, ${toLarboard}`).toEqual({ side: "starboard", close: true });
      issueOrder(w, LAY);
      expect(side(w)).toBe("starboard");
    }
  });

  it("the wind on her other side: her starboard side is the weather one", () => {
    const w = lying(-300, 0);
    expect(sideToLay(hoy(w), 180, { x: hoy(w).x - 300, y: hoy(w).y })).toEqual({ side: "starboard" });
    expect(sideToLay(hoy(w), 180, { x: hoy(w).x, y: hoy(w).y + 150 })).toEqual({ side: "larboard", close: true });
  });

  it("the side the captain names stands, whichever it is", () => {
    const w = lying(0, -150);
    issueOrder(w, { ...LAY, side: "larboard" });
    expect(side(w)).toBe("larboard");
    sail(w, 60);
    expect(side(w)).toBe("larboard");
  });

  it("he says which, and why when it is the lee side", () => {
    const weather = createSession(lying(-300, 60), { autoPause: "off" });
    // A cable and a half astern of her is a chase now (the-con.md, P1: he chases until he is within a cable of her).
    expect(execute(weather, "lay the hoy aboard")).toEqual(["Master: Lay the hoy aboard, aye aye, sir. I have the ship now, sir. Her weather side: I'll come up astern of her and range up on her larboard quarter."]);
    const near = createSession(lying(-150, 60), { autoPause: "off" });
    expect(execute(near, "lay the hoy aboard")).toEqual(["Master: Lay the hoy aboard, aye aye, sir. I have the ship now, sir. Her weather side: I'll range up on her larboard quarter."]);
    const lee = createSession(lying(-50, -100), { autoPause: "off" });
    expect(execute(lee, "lay the hoy aboard")).toEqual(["Master: Lay the hoy aboard, aye aye, sir. I have the ship now, sir. She's to windward of us: I'll take her lee side, and range up on her starboard quarter."]);
    const quarter = createSession(lying(-150, -100), { autoPause: "off" });
    expect(execute(quarter, "lay the hoy aboard")).toEqual(["Master: Lay the hoy aboard, aye aye, sir. I have the ship now, sir. Her weather side: I'll pass under her stern and range up on her larboard quarter."]);
    const named = createSession(lying(-150, -100), { autoPause: "off" });
    expect(execute(named, "lay her aboard, starboard side to")[0]).toMatch(/^Master: Lay the hoy aboard, aye aye, sir\. I have the ship now, sir\. Starboard side to, on her larboard side: I'll pass under her stern/);
  });
});

describe("on her weather side, he edges down gently", () => {
  for (const [ahead, toLarboard, where] of [[-250, 40, "astern of her"], [0, 150, "on her weather beam"], [150, 120, "on her weather bow"]] as const) {
    it(`from ${where}: alongside on her weather side without a firm or hard blow`, () => {
      const w = lying(ahead, toLarboard);
      const o = issueOrder(w, LAY);
      const es = sail(w, 2400, (types) => types.includes("OrderCompleted"));
      expect(o.status).toBe("completed");
      expect(side(w)).toBe("larboard");
      expect(from(w).toLarboard).toBeGreaterThan(0);
      const blows = es.filter((e) => e.type === "Struck" || e.type === "ContactStarted").map((e) => e.data?.how);
      expect(blows).not.toContain("firm");
      expect(blows).not.toContain("hard");
    }, 60_000);
  }
});

describe("crossing her wake, when the captain names the other side", () => {
  it("from her lee bow he drops back on his own side first: never across her bows, never within 30 m of her until he is astern", () => {
    const w = lying(150, -150);
    issueOrder(w, { ...LAY, side: "larboard" });
    let crossedAt: number | null = null;
    for (let i = 0; i < 2400 && crossedAt === null; i++) {
      sail(w, 1);
      const at = from(w);
      if (at.toLarboard > 0) crossedAt = at.ahead;
      else if (at.ahead > -40) {
        // Well clear of the line of her course (far ahead of her he may edge in to 30 m of it), and never within 30 m of her.
        expect(at.toLarboard, `abreast or ahead of her, ${at.ahead.toFixed(0)} m ahead`).toBeLessThan(-25);
        expect(Math.hypot(at.ahead, at.toLarboard), `${at.ahead.toFixed(0)} m ahead`).toBeGreaterThan(30);
      }
    }
    expect(crossedAt).not.toBeNull();
    expect(crossedAt!).toBeLessThan(-40); // under her stern, clear of it
  }, 60_000);

  it("from her lee beam to her weather side: under her stern inside twelve minutes, alongside inside twenty, no hard blow", () => {
    const w = lying(0, -150);
    const o = issueOrder(w, { ...LAY, side: "larboard" });
    const t0 = w.t;
    let crossed: number | null = null;
    const es = [];
    for (let i = 0; i < 1800 && o.status !== "completed"; i++) {
      es.push(...sail(w, 1));
      if (crossed === null && from(w).toLarboard > 0) crossed = (w.t - t0) / 60;
    }
    expect(o.status).toBe("completed");
    expect(crossed!).toBeLessThan(12);
    expect(from(w).toLarboard).toBeGreaterThan(0);
    expect((w.t - t0) / 60).toBeLessThan(20);
    const blows = es.filter((e) => e.type === "Struck" || e.type === "ContactStarted").map((e) => e.data?.how);
    expect(blows).not.toContain("hard"); // a firm knock as she comes alongside is told and runs on (the plan's A8)
  }, 60_000);

  it("from her weather beam to her lee side: across her wake and alongside without a hard blow", () => {
    const w = lying(0, 150);
    const o = issueOrder(w, { ...LAY, side: "starboard" });
    const t0 = w.t;
    const es = sail(w, 2400, (types) => types.includes("OrderCompleted"));
    expect(o.status).toBe("completed");
    expect(from(w).toLarboard).toBeLessThan(0);
    const blows = es.filter((e) => e.type === "Struck" || e.type === "ContactStarted").map((e) => e.data?.how);
    expect(blows).not.toContain("hard"); // a firm knock as she comes alongside is told and runs on (the plan's A8)
  }, 60_000);
});
