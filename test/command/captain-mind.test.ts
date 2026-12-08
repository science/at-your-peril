import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  claudeCaptainRequest, fromClaudeCaptain, fromJevCaptain, jevCaptainRequest, JEV_SURE, LiveCaptainMind, NONE_FITS, optionOrder, RecordedClaudeCaptain,
  RecordedJevCaptain, STILL_RIGHT, type ClaudeCaptainAsker, type JevCaptainAnswers, type JevCaptainAsker,
} from "../../src/command/captain-mind.ts";
import { NotRecorded, Recording } from "../../src/command/recorded.ts";
import { lookOf, planOptions, startPlan, type Decision } from "../../src/orders/captain.ts";
import { shamFight } from "../orders/support.ts";

function setting(about: Decision["about"] = "plan") {
  const { w, circe, captain } = shamFight();
  const l = lookOf(w, circe, captain)!;
  const options = about === "plan" ? planOptions(l.f) : ["weather-gauge", "leeward", "close"];
  const decision: Decision = { id: 3, about, why: "review", raised: 0, due: 30, options, facts: l.f };
  return { w, circe, captain, l, decision };
}

const jevSays = (choice: string, probs: Record<string, number>, o: { stillRight?: number; noneFits?: number } = {}): JevCaptainAnswers =>
  ({ choice: { choice, probabilities: probs }, noneFits: o.noneFits ?? 0.1, ...(o.stillRight !== undefined ? { stillRight: o.stillRight } : {}) });

describe("the opposing captain's questions to Jev (the-opposing-captain.md, P7)", () => {
  it("shuffles the options by the decision, the same each time, so Jev's lean to the first option falls on none", () => {
    const { decision } = setting();
    expect(optionOrder("circe", decision)).toEqual(optionOrder("circe", decision));
    expect([...optionOrder("circe", decision)].sort()).toEqual([...decision.options].sort());
    const orders = [1, 2, 3, 4, 5, 6].map((id) => optionOrder("circe", { ...decision, id }).join());
    expect(new Set(orders).size).toBeGreaterThan(1);
  });

  it("asks the plan from the brief, as the situation, with the options in his order and a note on each", () => {
    const { w, circe, captain, decision } = setting();
    const r = jevCaptainRequest(w, circe, captain, decision);
    expect(Object.keys(r.questions.choice.criteria)).toEqual(optionOrder("circe", decision));
    expect(r.state.her).toMatch(/^The Apollo/);
    for (const v of Object.values(r.state)) expect(v).not.toMatch(/\d/);
    expect(r.questions.stillRight).toBeUndefined(); // no plan in hand yet
    expect(r.questions.noneFits.type).toBe("noul");
  });

  it("asks whether the plan in hand is still right, when it is one of the options", () => {
    const { w, circe, captain, l, decision } = setting();
    startPlan(l, "engage-abeam");
    const r = jevCaptainRequest(w, circe, captain, decision);
    expect(r.questions.stillRight?.instructions).toMatch(/lie abeam of her and engage/);
  });

  it("asks the strategy as doctrine: a general case with no names", () => {
    const { w, circe, captain, decision } = setting("strategy");
    const r = jevCaptainRequest(w, circe, captain, decision);
    expect(JSON.stringify(r)).not.toMatch(/Apollo|Circe/);
    expect(r.state.case).toMatch(/A frigate with lighter guns/);
    expect(jevCaptainRequest(w, circe, captain, decision, "situation").state.her).toMatch(/Apollo/);
  });
});

describe("Jev's answer read", () => {
  const d = { options: ["close", "engage-abeam", "haul-off"] };
  it("keeps the plan in hand when Jev holds it still right, and changes only when that falls below the threshold", () => {
    const a = fromJevCaptain(d, jevSays("close", { close: 0.8, "engage-abeam": 0.1, "haul-off": 0.1 }, { stillRight: STILL_RIGHT + 0.1 }), "engage-abeam");
    expect(a.answer?.probs).toEqual({ close: 0, "engage-abeam": 1, "haul-off": 0 });
    expect(a.unsure).toBe(false);
    const b = fromJevCaptain(d, jevSays("close", { close: 0.8, "engage-abeam": 0.1, "haul-off": 0.1 }, { stillRight: STILL_RIGHT - 0.1 }), "engage-abeam");
    expect(b.answer?.probs.close).toBeCloseTo(0.8);
    expect(b.answer?.by).toBe("jev");
  });

  it("is unsure when its answer is spread, and gives none when nothing fits", () => {
    const spread = fromJevCaptain(d, jevSays("close", { close: JEV_SURE - 0.05, "engage-abeam": 0.33, "haul-off": 0.27 }), null);
    expect(spread.unsure).toBe(true);
    expect(spread.answer).not.toBeNull();
    const none = fromJevCaptain(d, jevSays("close", { close: 0.9, "engage-abeam": 0.05, "haul-off": 0.05 }, { noneFits: NONE_FITS + 0.1 }), null);
    expect(none).toEqual({ answer: null, unsure: true });
  });
});

describe("Claude, when Jev is unsure", () => {
  it("is asked the brief, the doctrine case and the same closed list, and its weights are normalised over the options", () => {
    const { w, circe, captain, decision } = setting();
    const r = claudeCaptainRequest(w, circe, captain, decision);
    expect(r.prompt).toMatch(/The Apollo/);
    expect(r.prompt).toMatch(/As the books would put it: A frigate with lighter guns/);
    for (const o of decision.options) expect(r.prompt).toContain(`- ${o}:`);
    const a = fromClaudeCaptain(decision, { weights: [{ option: decision.options[0]!, weight: 3 }, { option: decision.options[1]!, weight: 1 }, { option: "board-her", weight: 5 }], none_fits: false, reason: "" });
    expect(a?.probs[decision.options[0]!]).toBeCloseTo(0.75);
    expect(a?.probs["board-her"]).toBeUndefined();
    expect(a?.by).toBe("claude");
    expect(fromClaudeCaptain(decision, { weights: [], none_fits: true, reason: "" })).toBeNull();
  });
});

describe("the live mind", () => {
  const confident: JevCaptainAsker = { ask: async (r) => jevSays(Object.keys(r.questions.choice.criteria)[0]!, Object.fromEntries(Object.keys(r.questions.choice.criteria).map((k, i) => [k, i === 0 ? 0.9 : 0.1 / 6]))) };
  const unsure: JevCaptainAsker = { ask: async (r) => jevSays(Object.keys(r.questions.choice.criteria)[0]!, Object.fromEntries(Object.keys(r.questions.choice.criteria).map((k) => [k, 1 / Object.keys(r.questions.choice.criteria).length]))) };
  const claude: ClaudeCaptainAsker = { ask: async (r) => ({ weights: [{ option: r.options[r.options.length - 1]!, weight: 1 }], none_fits: false, reason: "she is raw" }) };

  it("takes Jev's answer when Jev is sure, and asks Claude, saying so, when not", async () => {
    const { w, circe, captain, decision } = setting();
    let escalated = 0;
    const notify = { escalating: () => { escalated++; } };
    const a = await new LiveCaptainMind(confident, claude).decide({ world: w, vessel: circe, captain, decision }, notify);
    expect(a?.by).toBe("jev");
    expect(escalated).toBe(0);
    const b = await new LiveCaptainMind(unsure, claude).decide({ world: w, vessel: circe, captain, decision }, notify);
    expect(b?.by).toBe("claude");
    expect(escalated).toBe(1);
    expect(b?.probs[optionOrder("circe", decision).at(-1)!]).toBe(1);
    const c = await new LiveCaptainMind(unsure, null).decide({ world: w, vessel: circe, captain, decision }, notify);
    expect(c?.by).toBe("jev"); // no Claude: Jev's spread answer is drawn from
  });
});

describe("recorded answers", () => {
  it("files each answer under a hash of the request; a replay calls nothing, and an unrecorded request says so", async () => {
    const { w, circe, captain, decision } = setting();
    const file = join(mkdtempSync(join(tmpdir(), "ayp-captain-")), "jev.json");
    let calls = 0;
    const live: JevCaptainAsker = { ask: async () => { calls++; return jevSays("close", { close: 1 }); } };
    const req = jevCaptainRequest(w, circe, captain, decision);
    const rec = new Recording(file);
    expect((await new RecordedJevCaptain(rec, live).ask(req)).choice.choice).toBe("close");
    rec.save();
    expect((await new RecordedJevCaptain(new Recording(file)).ask(req)).choice.choice).toBe("close");
    expect(calls).toBe(1);
    await expect(new RecordedJevCaptain(new Recording(file)).ask(jevCaptainRequest(w, circe, captain, { ...decision, why: "raked" }))).rejects.toBeInstanceOf(NotRecorded);
    const cr = claudeCaptainRequest(w, circe, captain, decision);
    await expect(new RecordedClaudeCaptain(new Recording(file)).ask(cr)).rejects.toBeInstanceOf(NotRecorded);
  });
});

describe("the live mind at play, from recordings (the-opposing-captain.md, P7)", () => {
  it("decides a sham fight's first minutes by Jev, and a second game from the recording alone plays the same", async () => {
    const { createSession, tick } = await import("../../src/cli/session.ts");
    const { captainOf } = await import("../../src/orders/captain.ts");
    const file = join(mkdtempSync(join(tmpdir(), "ayp-captain-")), "jev.json");
    // A stub for Jev: sure of the last option in his order.
    const stub: JevCaptainAsker = { ask: async (r) => { const ks = Object.keys(r.questions.choice.criteria); return jevSays(ks.at(-1)!, Object.fromEntries(ks.map((k, i) => [k, i === ks.length - 1 ? 0.9 : 0.1 / (ks.length - 1)]))); } };
    const playWith = async (mind: LiveCaptainMind) => {
      const { w } = shamFight();
      const s = createSession(w, { autoPause: "off", captainMind: mind });
      s.clock.paused = false;
      for (let i = 0; i < 2000 && s.clock.world.t < 300; i++) { tick(s, 0.5); await new Promise((r) => setTimeout(r, 0)); }
      return s;
    };
    const rec = new Recording(file);
    const a = await playWith(new LiveCaptainMind(new RecordedJevCaptain(rec, stub), null));
    rec.save();
    const b = await playWith(new LiveCaptainMind(new RecordedJevCaptain(new Recording(file)), null));
    const ca = captainOf(a.clock.world.ships[1])!, cb = captainOf(b.clock.world.ships[1])!;
    expect(ca.decided.length).toBeGreaterThanOrEqual(2);
    expect(ca.decided.every((d) => d.by === "jev")).toBe(true);
    expect(cb.decided.map((d) => d.chosen)).toEqual(ca.decided.map((d) => d.chosen));
    expect(b.clock.world.ships[1]!.ship).toEqual(a.clock.world.ships[1]!.ship);
  });
});
