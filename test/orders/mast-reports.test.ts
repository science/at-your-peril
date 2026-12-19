/**
 * T105, points 1 to 3 (the user's choice, 2026-12-18, from docs/review/mast-hits-2026-12-18.md): the Pelican's masts
 * took about eight strikes a fight, half of them under 5% of the mast's strength, a third of them single grape balls,
 * and the carpenter told every one, with a request for twelve men from the guns after each.
 * 1. A mast is told only for a strike taking 5% or more of its strength, never for a grape ball (or when the strikes
 *    together bring it to a worse grade); the words graded by the strength left: struck, wounded, badly wounded,
 *    tottering. A ball through the side into a lower mast below decks is told too.
 * 2. The first lieutenant asks for men to fish a mast only below 0.8 of its strength.
 * 3. The boatswain's cut braces and sheets gathered into one report every two or three minutes; a stay at once.
 */
import { describe, expect, it } from "vitest";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { FISH_BELOW, noteFindings, tellFindings } from "../../src/orders/damage.ts";
import { lieutenantChecks } from "../../src/orders/lieutenant.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { rule, rulingsOf, type Ruling } from "../../src/orders/rulings.ts";
import { stepWater } from "../../src/orders/water.ts";
import { ours, type GameEvent, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";

const ruling = (r: Partial<Ruling>): Ruling => ({ t: 0, by: "vigilante", kind: "through", men: 0, ...r });
/** A strike on the mainmast's lower mast taking `took` and leaving `left`. */
const onMain = (took: number, left: number, more: Partial<Ruling> = {}): Ruling => ruling({ kind: "mast", mast: "main", section: "main-lower", took, left, ...more });

function run(w: World, s: number): string[] {
  const out: GameEvent[] = [];
  for (let i = 0; i < s * 2; i++) { w.t += 0.5; out.push(...stepWater(w, ours(w), 0.5), ...tellFindings(w, ours(w))); }
  return out.map((e) => describeEvent(e, w) ?? "").filter(Boolean);
}
const carpenter = (lines: string[]) => lines.filter((l) => l.startsWith("Carpenter:") && /mast/.test(l));

describe("the carpenter tells a mast by what it has lost (T105, 1)", () => {
  it("a strike taking under 5% is not told; one taking 5% or more is, by the strength left", () => {
    const w = createFirstCommand(1);
    noteFindings(w, ours(w), [onMain(0.03, 0.97)]);
    expect(carpenter(run(w, 300))).toEqual([]);
    noteFindings(w, ours(w), [onMain(0.06, 0.91)]);
    expect(carpenter(run(w, 300))).toEqual(["Carpenter: The mainmast is struck, sir: no great harm."]);
  });

  it("a grape ball is never told for itself, whatever it took", () => {
    const w = createFirstCommand(1);
    noteFindings(w, ours(w), [onMain(0.06, 0.94, { small: true })]);
    expect(carpenter(run(w, 300))).toEqual([]);
  });

  it("strikes too small to tell, that bring the mast to a worse grade between them, are told", () => {
    const w = createFirstCommand(1);
    noteFindings(w, ours(w), [onMain(0.04, 0.86)]);
    expect(carpenter(run(w, 300))).toEqual([]);
    noteFindings(w, ours(w), [onMain(0.02, 0.84, { small: true })]);
    expect(carpenter(run(w, 300))).toEqual(["Carpenter: The mainmast is wounded, sir. She'll stand if we spare her."]);
  });

  it("the words graded: wounded, badly wounded, tottering; a topmast named as such", () => {
    const w = createFirstCommand(1);
    noteFindings(w, ours(w), [onMain(0.3, 0.7)]);
    expect(carpenter(run(w, 300))).toEqual(["Carpenter: The mainmast is wounded, sir. She'll stand if we spare her."]);
    noteFindings(w, ours(w), [onMain(0.2, 0.5)]);
    expect(carpenter(run(w, 300))).toEqual(["Carpenter: The mainmast is badly wounded, sir: she'll not bear much sail on it. She wants fishing."]);
    noteFindings(w, ours(w), [onMain(0.3, 0.2)]);
    expect(carpenter(run(w, 300))).toEqual(["Carpenter: The mainmast is tottering, sir: we must fish it, or get the sail off it."]);
    noteFindings(w, ours(w), [ruling({ kind: "mast", mast: "fore", section: "fore-top", took: 0.35, left: 0.65 })]);
    expect(carpenter(run(w, 300))).toEqual(["Carpenter: The fore topmast is wounded, sir. She'll stand if we spare her."]);
  });

  it("two strikes told together are one line, by what is left after both", () => {
    const w = createFirstCommand(1);
    noteFindings(w, ours(w), [onMain(0.2, 0.8), onMain(0.3, 0.5)]);
    expect(carpenter(run(w, 300))).toEqual(["Carpenter: The mainmast is badly wounded, sir: she'll not bear much sail on it. She wants fishing."]);
  });

  it("a ball through her side into a lower mast below decks is told", () => {
    const w = createFirstCommand(1);
    noteFindings(w, ours(w), [ruling({ kind: "through", mast: "main", section: "main-lower", took: 0.25, left: 0.75 })]);
    expect(carpenter(run(w, 300))).toEqual(["Carpenter: A ball through the side has struck the mainmast below decks, sir. It's wounded: she'll stand if we spare her."]);
  });

  it("the ruling of a strike on a mast keeps the section, what it took and what is left", () => {
    const w = createFirstCommand(1), v = ours(w);
    const r = rule(w, v, { by: "nobody", gun: "g", target: v.id, shot: "round", notional: false, speed: 400, from: { x: 0, y: -500 }, part: "mast", mast: "main", section: "main-lower" })!;
    expect(r).toMatchObject({ kind: "mast", mast: "main", section: "main-lower" });
    expect(r.took).toBeGreaterThan(0);
    expect(r.left).toBeCloseTo(1 - r.took!, 9);
    expect(r.left).toBeCloseTo(v.ship.wounded!["main-lower"]!, 9);
    const g = rule(w, v, { by: "nobody", gun: "g", target: v.id, shot: "grape", notional: false, speed: 400, from: { x: 0, y: -500 }, part: "mast", mast: "main", section: "main-lower" })!;
    expect(g.small).toBe(true);
  });
});

describe("the first lieutenant asks hands to fish a mast only below 0.8 of its strength (T105, 2)", () => {
  it("at 0.82 he does not ask; at 0.75 he does", () => {
    const w = createFirstCommand(1), v = ours(w), r = rulingsOf(v);
    w.damage = "real";
    r.real = true;
    beatToQuarters(w);
    r.told = [{ t: w.t, items: [{ what: "mast", by: "carpenter", after: 0, mast: "main" }] }];
    const fish = () => lieutenantChecks(w, []).filter((f) => f.kind === "hands-wanted" && f.facts.work === "mast");
    v.ship.wounded = { "main-lower": FISH_BELOW + 0.02 };
    expect(fish()).toEqual([]);
    v.ship.wounded = { "main-lower": FISH_BELOW - 0.05 };
    expect(fish()).toHaveLength(1);
  });
});

describe("the boatswain's cuts gathered (T105, 3)", () => {
  it("braces and sheets cut in three broadsides: the first told, the rest together two or three minutes after; a stay at once", () => {
    const w = createFirstCommand(1);
    const boatswain: { t: number; line: string }[] = [];
    const at = (s: number, rs: Ruling[]) => ({ s, rs });
    const plan = [at(0, [ruling({ kind: "rigging", cut: "fore" })]), at(30, [ruling({ kind: "rigging", cut: "main" })]), at(60, [ruling({ kind: "rigging", stay: "fore" })]), at(90, [ruling({ kind: "rigging", cut: "head" })])];
    for (let i = 0; i < 400 * 2; i++) {
      for (const p of plan) if (Math.abs(i / 2 - p.s) < 1e-9) noteFindings(w, ours(w), p.rs);
      w.t += 0.5;
      for (const e of tellFindings(w, ours(w))) { const l = describeEvent(e, w) ?? ""; if (l.startsWith("Boatswain:")) boatswain.push({ t: w.t, line: l }); }
    }
    expect(boatswain.map((b) => b.line)).toEqual([
      "Boatswain: The fore braces are cut, sir: my mates are knotting them.",
      "Boatswain: The forestay's cut, sir: my mates are knotting it.",
      "Boatswain: The running rigging is much cut, sir: the main braces and the jib sheets. My mates are at it.",
    ]);
    expect(boatswain[2]!.t - boatswain[0]!.t).toBeGreaterThanOrEqual(120);
    expect(boatswain[2]!.t - boatswain[0]!.t).toBeLessThanOrEqual(180);
  });
});
