/**
 * Laying a vessel aboard, the sail is the master's (docs/design/alongside-by-hand.md, A4; the
 * user's decision 2: no asking). He makes or shortens sail by his table, says so in a routine
 * report, and a sail order from the captain takes the sail back and ends his work.
 */
import { describe, expect, it } from "vitest";
import { createSession, execute } from "../../src/cli/session.ts";
import { createTrial } from "../../src/exercise/trials.ts";
import { trialOrders } from "../../src/exercise/orders.ts";
import { sailTerms } from "../../src/orders/judgement.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import type { OrderSpec } from "../../src/orders/types.ts";
import { isRoutine, ours, type GameEvent, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { presetArea } from "../../src/ship/ship.ts";
import { frigateAtSea, hoyUnderWay, sail } from "./support.ts";

const LAY: OrderSpec = { kind: "lay-aboard", target: "hoy", name: "the hoy" };
/** The frigate steering east with the wind on her larboard beam; the hoy ahead of her, steering east at four knots. */
function astern(opts: { preset: string; windKn: number; speedKn: number; ahead: number }): World {
  const w = frigateAtSea({ preset: opts.preset, windKn: opts.windKn, speedKn: opts.speedKn });
  hoyUnderWay(w, { x: opts.ahead, y: -40, course: 90, kn: 4 });
  issueOrder(w, { kind: "steer", heading: 90 });
  return w;
}
const canvas = (w: World) => {
  const me = ours(w);
  return me.cls.sails.reduce((sum, s) => sum + (me.ship.sails[s.id]!.stage === "set" ? 1 : 0), 0);
};
const told = (es: GameEvent[], type: string) => es.filter((e) => e.type === type);

describe("he makes the sail to come up with her", () => {
  for (const ahead of [300, 1200]) {
    it(`under storm staysails, the hoy ${ahead} m ahead: he makes sail at once, and says so without stopping the game`, () => {
      const w = astern({ preset: "storm staysails", windKn: 14, speedKn: 3, ahead });
      issueOrder(w, LAY);
      const es = sail(w, 90);
      const said = told(es, "SailForSpeed");
      expect(said).toHaveLength(1);
      expect(describeEvent(said[0]!, w)).toMatch(/^Master: Making sail to come up with the hoy, sir: \w/);
      expect(isRoutine(said[0]!)).toBe(true);
      expect(ours(w).crew.sails.target).not.toBeNull();
      expect(presetArea(ours(w).cls, ours(w).crew.sails.target!)).toBeGreaterThan(presetArea(ours(w).cls, "storm staysails"));
    });
  }

  it("and lays her aboard under it", () => {
    const w = astern({ preset: "storm staysails", windKn: 14, speedKn: 3, ahead: 300 });
    const o = issueOrder(w, LAY);
    const es = sail(w, 2400, (types) => types.includes("OrderCompleted"));
    expect(o.status).toBe("completed");
    expect(told(es, "Struck").map((e) => e.data!.how)).not.toContain("hard");
  }, 60_000);
});

describe("he shortens sail not to overrun her", () => {
  it("under plain sail at eight knots in a fresh breeze: he shortens as he comes up, and says so", () => {
    const w = astern({ preset: "plain sail", windKn: 19, speedKn: 8, ahead: 900 });
    const before = canvas(w);
    const o = issueOrder(w, LAY);
    const es = sail(w, 2400, (types) => types.includes("OrderCompleted"));
    const said = told(es, "SailForSpeed").filter((e) => e.data!.more === false);
    expect(said.length).toBeGreaterThan(0);
    expect(describeEvent(said[0]!, w)).toMatch(/^Master: Shortening sail not to overrun the hoy, sir: \w/);
    expect(canvas(w)).toBeLessThan(before);
    expect(o.status).toBe("completed");
    expect(told(es, "Struck").map((e) => e.data!.how)).not.toContain("hard");
  }, 60_000);

  it("when she cannot come up with her under all she will bear, he says so once, naming her", () => {
    const w = astern({ preset: "topsails", windKn: 5, speedKn: 2, ahead: 300 });
    w.objects.find((x) => x.id === "hoy")!.motion!.speed = 4.5; // m/s: near nine knots, in airs that give the frigate three
    w.objects.find((x) => x.id === "hoy")!.motion!.target = 4.5;
    issueOrder(w, LAY);
    const said = told(sail(w, 900), "SpeedBeyond");
    expect(said).toHaveLength(1);
    expect(describeEvent(said[0]!, w)).toBe("Master: The hoy has the heels of us, sir, under all the sail she'll bear.");
  });

  it("slower than us, she has not the heels of us: he says he cannot close her as fast as he'd like, and her speed to ours (the coordinator's default 5, 2026-12-19)", () => {
    const w = astern({ preset: "topsails", windKn: 5, speedKn: 2, ahead: 600 });
    w.objects.find((x) => x.id === "hoy")!.motion!.speed = 1; // m/s: two knots, in airs that give the frigate three
    w.objects.find((x) => x.id === "hoy")!.motion!.target = 1;
    sail(w, 240); // the watch has her course and speed
    issueOrder(w, LAY);
    const said = told(sail(w, 900), "SpeedBeyond");
    expect(said.length).toBeGreaterThan(0);
    expect(describeEvent(said[0]!, w)).toMatch(/^Master: I can't close the hoy as fast as you'd like, sir: she makes [a-z ]+ knots? to our [a-z ]+\.$/);
  });
});

describe("whose the sail is", () => {
  it("laying aboard takes it from a standing order to carry sail", () => {
    const w = astern({ preset: "topsails", windKn: 14, speedKn: 5, ahead: 300 });
    const carry = issueOrder(w, { kind: "carry-sail" });
    issueOrder(w, LAY);
    expect(carry.status).toBe("belayed");
    expect(ours(w).sailOrder).toBeNull();
  });

  for (const spec of [{ kind: "make-sail", preset: "plain sail" }, { kind: "carry-sail" }, { kind: "handle-sail", work: "clew-up", sails: ["spanker"], name: "the spanker" },
    { kind: "shiver", groups: ["main"], name: "the main topsail" }, { kind: "keep-speed", kn: 4 }] as OrderSpec[]) {
    it(`the captain's sail order (${spec.kind}) takes it back: the master leaves off laying her aboard`, () => {
      const w = astern({ preset: "topsails", windKn: 14, speedKn: 5, ahead: 300 });
      const lay = issueOrder(w, LAY);
      sail(w, 120);
      issueOrder(w, spec);
      expect(ours(w).crew.task).toBeNull();
      expect(lay.status).toBe("belayed");
      expect(ours(w).order).toBeNull();
    });
  }

  it("the answer says so, for an order and for a sail worked by hand", () => {
    for (const [line, answer] of [
      ["make sail plain sail", "Master: Aye aye, sir: plain sail. All hands to make sail. I leave off laying the hoy aboard: the helm is yours, sir; I keep the sails."],
      ["shiver the main topsail", "Master: Shiver the main topsail, aye aye, sir. I leave off laying the hoy aboard: you have the ship, sir."],
    ] as const) {
      const s = createSession(astern({ preset: "topsails", windKn: 14, speedKn: 5, ahead: 300 }), { autoPause: "off" });
      execute(s, "lay the hoy aboard");
      expect(execute(s, line)[0]).toBe(answer);
      expect(ours(s.clock.world).crew.task).toBeNull();
    }
  });

  it("a helm order still ends it, and the drum does not", () => {
    const w = astern({ preset: "topsails", windKn: 14, speedKn: 5, ahead: 300 });
    issueOrder(w, LAY);
    issueOrder(w, { kind: "quarters", beat: "to" });
    expect(ours(w).crew.task?.kind).toBe("alongside");
    issueOrder(w, { kind: "steer", heading: 100 });
    expect(ours(w).crew.task).toBeNull();
  });
});

describe("the trial names par's sail, not a rule", () => {
  it("boarding the hoy, the master is not kept to topsails, and the orders say whose sail it is", () => {
    const w = createTrial("hoy", 1, { par: false });
    expect(sailTerms(w)).toBeNull();
    const orders = trialOrders(w).join("\n");
    expect(orders).not.toMatch(/You are to sail it under/);
    expect(orders).toMatch(/You are to use all possible dispatch in this service, having at the same time a due regard for the safety of His Majesty's ship/);
    expect(sailTerms(createTrial("narrows", 1, { par: false }))).toBe("topsails"); // a trial that does name its sail keeps him to it
  });
});
