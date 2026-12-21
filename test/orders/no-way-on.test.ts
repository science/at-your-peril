/**
 * T128, part 1 (the user's UAT, 2026-12-19): a wear ordered with no way on her. The brig had griped up into
 * the wind with her fore braces cut and lay 32° off it at under a knot; "wear ship" put the helm up and nothing more,
 * she went astern, her head came through the wind, and she ended on the other tack the tacking way, the master
 * saying nothing. With no way the helm cannot pay her off, and going astern it works the other way. He must see it,
 * say so, and cast her head the right way: the head yards aback and the helm shifted while she goes astern, the after
 * sails lifting. If her head comes through the wind all the same, she has come round on the other tack: he says so,
 * and brings her to there instead of wearing her round the circle. A tack so is the check the ticket asks for too: the
 * master already questions it before it is begun (will-miss-stays, out-of-irons.md), and pays her off if she misses.
 */
import { describe, expect, it } from "vitest";
import { norm180 } from "../../src/core/angles.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { answerQuestion, questionOrders } from "../../src/orders/officers.ts";
import { ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { brigInTheWind, frigateAtSea } from "./support.ts";

const SEEDS = [1, 2, 3, 4];

/** Sail on after the order for `seconds`, noting the events, the phases, and whether her head went through the wind. */
function after(w: World, seconds: number) {
  const events: GameEvent[] = [];
  const phases: string[] = [];
  let throughTheWind = false;
  const me = ours(w);
  for (const end = w.t + seconds; w.t < end - 1e-9;) {
    const was = norm180(200 - me.ship.heading);
    const ev = stepWorld(w);
    events.push(...ev);
    for (const e of ev) if (e.type === "ManoeuvrePhase") phases.push(String(e.data?.phase));
    const twa = norm180(200 - me.ship.heading);
    // Her head through the wind's eye, not her stern through it.
    if (Math.sign(twa) !== Math.sign(was) && Math.abs(twa) < 90) throughTheWind = true;
  }
  return { events, phases, throughTheWind, said: events.map((e) => describeEvent(e, w)).filter((x): x is string => !!x) };
}

describe("a wear ordered with no way on her (T128)", () => {
  it("the master says at once that she has no way on her and won't pay off", () => {
    const w = brigInTheWind({ off: 22 });
    issueOrder(w, { kind: "wear" });
    const r = after(w, 5);
    const said = r.events.filter((e) => e.type === "NoWayOn");
    expect(said).toHaveLength(1);
    expect(describeEvent(said[0]!, w)).toMatch(/no way on her, sir: she won't pay off/);
  });

  // T147, 14 (the agent's UAT of 2026-12-20, game c, 08:04): "Hands wear ship! Up helm!" was called before "She has no
  // way on her, sir: she won't pay off". He says it first, and calls the wear when her head is thrown off.
  it("he says she has no way before he calls the wear, and calls it when her head is cast", () => {
    const w = brigInTheWind({ off: 22 });
    issueOrder(w, { kind: "wear" });
    const r = after(w, 600);
    const noWay = r.said.findIndex((x) => /no way on her/.test(x)), call = r.said.findIndex((x) => /Hands wear ship/.test(x));
    expect(noWay, r.said.join(" | ")).toBe(0);
    expect(call, r.said.join(" | ")).toBeGreaterThan(noWay);
    expect(r.said.filter((x) => /Hands wear ship/.test(x)), r.said.join(" | ")).toHaveLength(1);
  });

  it("he casts her head the right way, the headsails aback while she goes astern: worn round by her stern, never through the wind, never box-hauled", () => {
    for (const off of [22, 12]) for (const seed of SEEDS) {
      const w = brigInTheWind({ off, seed });
      issueOrder(w, { kind: "wear" });
      const first = after(w, 5);
      expect(ours(w).ship.trim.head.mode, `${off}° off, seed ${seed}`).toBe("aback");
      const r = after(w, 895);
      const how = `${off}° off, seed ${seed}: phases ${[...first.phases, ...r.phases].join(", ")}`;
      expect(r.throughTheWind, how).toBe(false);
      expect(r.phases, how).not.toContain("box-haul");
      // Round on the other tack within a quarter of an hour (a brig with her fore braces cut is slow to cast), the wind on her starboard side.
      expect(r.events.some((e) => e.type === "ManoeuvreCompleted"), how).toBe(true);
      expect(norm180(200 - ours(w).ship.heading), how).toBeGreaterThan(0);
    }
  }, 120_000);

  it("her head through the wind all the same: he says she has come round, and does not wear her on round the circle", () => {
    for (const seed of SEEDS) {
      // Her head a few degrees off the wind and swinging fast toward it: it goes through, whatever he does.
      const w = brigInTheWind({ off: 5, swing: 1.5, seed });
      issueOrder(w, { kind: "wear" });
      const r = after(w, 600);
      expect(r.throughTheWind, `seed ${seed}`).toBe(true);
      const round = r.events.findIndex((e) => e.type === "CameRoundTacking");
      expect(round, `seed ${seed}: through the wind, said ${JSON.stringify(r.said)}`).toBeGreaterThanOrEqual(0);
      expect(describeEvent(r.events[round]!, w)).toMatch(/come round on the other tack/);
      // Round on the other tack, she is brought to there: no gybe, no box-haul after it.
      const later = r.events.slice(round).filter((e) => e.type === "ManoeuvrePhase").map((e) => String(e.data?.phase));
      expect(later, `seed ${seed}`).not.toContain("gybe");
      expect(later, `seed ${seed}`).not.toContain("box-haul");
      expect(r.events.some((e) => e.type === "ManoeuvreCompleted"), `seed ${seed}`).toBe(true);
      expect(norm180(200 - ours(w).ship.heading), `seed ${seed}`).toBeGreaterThan(0);
    }
  }, 120_000);

  it("a tack ordered so is questioned first (out-of-irons.md: he judges she would end in irons); his wear, given, casts her head", () => {
    const w = brigInTheWind({ off: 30 });
    expect(questionOrders(w, [{ kind: "tack" }])?.type).toBe("Inquiry");
    expect(w.officers.inquiry).toMatchObject({ kind: "will-miss-stays", proposal: { kind: "wear" } });
    const [wear] = answerQuestion(w, true) ?? [];
    expect(wear).toEqual({ kind: "wear" });
    issueOrder(w, wear!);
    expect(after(w, 5).events.filter((e) => e.type === "NoWayOn")).toHaveLength(1);
  });

  it("with way on her he wears as before, and says nothing of it", () => {
    const w = frigateAtSea({ heading: 90, speedKn: 8 });
    issueOrder(w, { kind: "wear" });
    const r = after(w, 300);
    expect(r.events.some((e) => e.type === "NoWayOn" || e.type === "CameRoundTacking")).toBe(false);
    expect(r.phases.slice(0, 3)).toEqual(["up helm", "gybe", "come to"]);
  });
});
