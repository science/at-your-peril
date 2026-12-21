/**
 * T139 part 3 (the user's interview, 2026-12-20; the-remedies.md, "Proposal: an officer sent where the raking will
 * come"), behind --nerve: when the master warns that she will rake us and that end has no officer sent to it, the first
 * lieutenant offers one ("She'll rake us from astern, sir. Shall I send Mr Lisle to the after guns as well?"); an
 * officer standing with a crew halves its odds of breaking at a shock. Each division already has its officer (K2's
 * baseline), so the one sent concentrates officers where the rake will fall: hence "as well".
 */
import { describe, expect, it } from "vitest";
import { answerQuestion, closeInquiry } from "../../src/orders/officers.ts";
import { groupShockOdds } from "../../src/orders/nerve.ts";
import { groupsNamed, OFFICER_SLOWS, orderRally } from "../../src/orders/remedies.ts";
import { ours, stepWorld, type GameEvent, type Vessel, type World } from "../../src/orders/world.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { describeEvent } from "../../src/present/text.ts";
import { engaged, sail } from "./support.ts";

const target = (w: World): Vessel => w.ships.find((v) => v.id === "target")!;
const offered = (events: GameEvent[]) => events.filter((e) => e.type === "Inquiry" && e.data!.kind === "rake-officer");

/** She stands across our bow to rake us (rake-no.test.ts's set-up), with the ship's company in action unless `nerve` is false. */
function raking(nerve = true): World {
  const w = engaged({ east: -400, south: -120 });
  w.damage = "real";
  if (nerve) w.nerve = true;
  closeInquiry(w);
  const her = target(w).ship;
  her.heading = 180;
  her.u = 3;
  return w;
}

/** Sail on, putting the master's rake question by, until the first lieutenant offers an officer, or `s` seconds pass. */
function untilOffered(w: World, s: number): GameEvent[] {
  const out: GameEvent[] = [];
  for (let t = 0; t < s && !offered(out).length; t++) {
    out.push(...sail(w, 1));
    if (w.officers.inquiry?.kind === "rake-coming") closeInquiry(w);
  }
  return offered(out);
}

describe("an officer to the guns a rake will reach (T139, 3)", () => {
  it("the first lieutenant offers one when she will rake us; yes sends him there", () => {
    const w = raking();
    const [e] = untilOffered(w, 60);
    expect(e).toBeDefined();
    expect(describeEvent(e!, w)).toMatch(/^First lieutenant: She'll rake us from (ahead|astern), sir\. Shall I send (Mr Lisle|the second lieutenant) to the (forward|after) guns as well\?$/);
    const to = /from ahead/.test(describeEvent(e!, w)!) ? "forward guns" : "after guns";
    for (const spec of answerQuestion(w, true) ?? []) issueOrder(w, spec);
    const placed = ours(w).remedies?.placed ?? {};
    expect(placed["second-lieutenant"]).toEqual(groupsNamed(ours(w), to));
  });

  it("not with the ship's company out of it (--nerve off)", () => {
    expect(untilOffered(raking(false), 60)).toEqual([]);
  });

  it("not when an officer stands at that end already", () => {
    const w = raking();
    stepWorld(w);
    orderRally(w, { kind: "rally", how: "officer", to: "forward guns", who: "midshipman" });
    orderRally(w, { kind: "rally", how: "officer", to: "after guns", who: "gunner" });
    expect(untilOffered(w, 60)).toEqual([]);
  });

  it("an officer standing with a crew halves its odds of breaking at a shock", () => {
    const w = raking();
    stepWorld(w);
    const v = ours(w), id = groupsNamed(v, "after guns")[0]!;
    const alone = groupShockOdds(w, v, id, "fire");
    expect(alone).toBeGreaterThan(0);
    orderRally(w, { kind: "rally", how: "officer", to: "after guns", who: "gunner" });
    expect(groupShockOdds(w, v, id, "fire")).toBeCloseTo(alone * OFFICER_SLOWS, 9);
  });
});
