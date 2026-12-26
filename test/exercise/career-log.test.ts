/**
 * The career's event log (T214, E1): what happened, who knows of it, and what each made of it. Every regard is the sum
 * of its causes, and nobody is moved by an event of which no account has reached him.
 */
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { innOpened, innWritten } from "../../src/exercise/inn.ts";
import { choose } from "../../src/exercise/talk.ts";
import { acquaintance, CAREER_VERSION, migrateCareer, newCareer, personIn, type Background, type Career } from "../../src/exercise/career.ts";
import { because, faultsIn, knownTo } from "../../src/exercise/career-log.ts";
import { dauvergneAs } from "../../src/exercise/jersey.ts";
import { SCENES } from "../../src/exercise/interlude.ts";
import { isMission, type Outcome } from "../../src/exercise/missions.ts";
import { applyEffects } from "../../src/exercise/scenes.ts";
import { landingEnded, pickupEnded, raidEnded, weekDone } from "../../src/exercise/service.ts";
import { recordOutcome } from "../../src/exercise/standing.ts";
import type { RaidPlayed } from "../../src/exercise/week-day.ts";
import { LENT_MARINES } from "../../src/exercise/interlude.ts";

const LOST: RaidPlayed = {
  ended: "lost", state: "standing", killed: 18, wounded: 0, missing: 4, seen: true,
  lost: { officers: [{ role: "second-lieutenant", fate: "taken" }], marines: { killed: 10, wounded: 0, taken: 2 }, seamen: { killed: 8, wounded: 0, taken: 2 } },
};
const raid = { kind: "raid" as const, district: "erquy" as const, battery: "erquy" };

/** A whole career, always the choice numbered `n` (or the last there is), its ship put on the rocks on both nights and a raid lost. */
function played(bg: Background, outcome: Outcome, n: number): Career {
  let c = recordOutcome(newCareer("Thomas Hale", bg), "first-command", outcome, { heavyLoss: n === 1 });
  while (c.path.length) {
    const step = c.path[0]!;
    if (step === "inn") { let t = innOpened(c); while (!t.end) t = choose(t, Math.min(n, t.offered.length - 1)); c = innWritten({ ...c, talk: t }); continue; }
    if (!isMission(step)) {
      for (const b of SCENES[step](c).beats) if (b.choices) { const ch = b.choices[Math.min(n, b.choices.length - 1)]!; c = applyEffects(c, ch.effects, step, { kind: "choice", choice: { moment: b.title, taken: ch.label } }); }
      c = { ...c, path: c.path.slice(1) };
      continue;
    }
    const rock = { rock: true, floats: true, seen: true };
    c = landingEnded(c, "landed", 3, rock);
    c = raidEnded({ ...c, fittings: [...c.fittings, LENT_MARINES], service: { ...c.service, pending: { choice: raid, night: true } } }, LOST);
    c = pickupEnded(weekDone(c), "taken-off", rock);
  }
  return c;
}

describe("the career's log", () => {
  it("over whole careers: every regard is the sum of its causes, and nobody is moved by what no account of has reached him", () => {
    for (const bg of ["parson", "peer", "merchant"] as const) for (const o of ["distinguished", "gazetted", "prize-hunter", "lost"] as const) for (const n of [0, 1, 2]) {
      const c = played(bg, o, n);
      expect(faultsIn(c), `${bg} ${o} ${n}`).toEqual([]);
      expect(c.log.events.length).toBeGreaterThan(10);
      expect(c.log.consequences.length).toBeGreaterThan(5);
    }
  });

  it("finds a regard moved behind its back, and a man moved by what he has not heard of", () => {
    const c = played("peer", "gazetted", 0);
    acquaintance(c, "carrow")!.regard += 1;
    expect(faultsIn(c).join()).toMatch(/carrow/);
    const d = played("peer", "gazetted", 0);
    d.log.accounts = d.log.accounts.filter((a) => a.to !== "thorpe");
    expect(faultsIn(d).join()).toMatch(/thorpe.*no account/);
  });

  it("a new career begins with his birth, which those it matters to have heard of", () => {
    const c = newCareer("Thomas Hale", "peer");
    expect(c.log.events).toMatchObject([{ kind: "birth", when: "background", facts: { background: "peer" } }]);
    expect(because(c, "thorpe")).toMatchObject([{ by: -2, event: { kind: "birth" } }]);
    expect(newCareer("Thomas Hale").log.consequences).toEqual([]);
  });

  it("a choice in a scene is one event, with what was asked and what was taken, and moves whom it moves", () => {
    const c0 = recordOutcome(newCareer("Thomas Hale"), "first-command", "gazetted", {}), choice = { moment: "The beef", taken: "Have it condemned." };
    const c = applyEffects(c0, [
      { meet: { id: "brockwell", name: "Mr Elias Brockwell", short: "Mr Brockwell", who: "a contractor", regard: 0 } },
      { regard: "brockwell", by: -2 }, { regard: "people", by: 1 }, { regard: "nobody-he-has-met", by: 1 },
    ], "dockyard", { kind: "choice", choice });
    const e = c.log.events.at(-1)!;
    expect(c.log.events).toHaveLength(c0.log.events.length + 1);
    expect(e).toMatchObject({ when: "dockyard", kind: "choice", choice });
    expect(because(c, "brockwell")).toEqual([{ by: -2, event: e }]);
    expect(because(c, "master").at(-1)).toEqual({ by: 1, event: e });
    expect(because(c, "nobody-he-has-met")).toEqual([]);
    expect(because(c, "carrow").some((x) => x.event === e)).toBe(false);
    expect(knownTo(c, "brockwell")).toEqual([{ event: e, accounts: [{ of: e.id, to: "brockwell", how: "saw" }] }]);
  });

  it("a man met who thinks something of the captain already has a cause of his own for it, apart from the choice", () => {
    const c = recordOutcome(newCareer("Thomas Hale"), "first-command", "distinguished", {}), d = applyEffects(c, [{ meet: dauvergneAs(1) }, { regard: "dauvergne", by: 1 }], "jersey", { kind: "choice" });
    expect(because(d, "dauvergne").map((x) => [x.by, x.event.kind])).toEqual([[1, "met"], [1, "choice"]]);
    expect(d.log.events.slice(-2).map((e) => e.kind)).toEqual(["met", "choice"]);
  });

  it("a mission's outcome, a ship put ashore and men lost ashore are events, with their facts", () => {
    const c = played("parson", "gazetted", 0), of = (kind: string) => c.log.events.filter((e) => e.kind === kind);
    expect(of("mission-ended")[0]).toMatchObject({ when: "first-command", facts: { outcome: "gazetted" } });
    expect(of("put-ashore")).toMatchObject([{ facts: { night: "landing", on: "rock" } }, { facts: { night: "pickup", on: "rock" } }]);
    expect(of("men-lost-ashore")).toMatchObject([{ who: ["second-lieutenant"], facts: { marines: 12, seamen: 10 } }]);
    expect(because(c, "carrow").find((x) => x.event.kind === "men-lost-ashore")!.by).toBe(-2);
  });

  it("nothing else in the game changes a regard", () => {
    const src = new URL("../../src/", import.meta.url), found: string[] = [];
    for (const f of readdirSync(src, { recursive: true, encoding: "utf8" })) {
      if (!f.endsWith(".ts") || f.endsWith("exercise/career-log.ts")) continue;
      for (const l of readFileSync(new URL(f, src), "utf8").split("\n")) if (/\.regard\s*(?:[-+]=|=(?!=)|\+\+|--)/.test(l)) found.push(`${f}: ${l.trim()}`);
    }
    expect(found).toEqual([]);
  });
});

describe("the career save, version 4 (T214)", () => {
  /** A save as version 3 had it: the same career, with no log. */
  const older = (c: Career): Record<string, unknown> => { const { log: _none, ...rest } = c; return { ...rest, version: 3 }; };

  it("an older save's numbers become one opening entry each, its checkpoint's too", () => {
    expect(CAREER_VERSION).toBe(4);
    const was = played("merchant", "gazetted", 1), c = migrateCareer(structuredClone({ ...older(was), checkpoint: older(newCareer("Thomas Hale", "merchant")) }));
    expect(c.version).toBe(4);
    expect(c.people).toEqual(was.people);
    expect(c.ashore).toEqual(was.ashore);
    expect(c.log.events).toMatchObject([{ kind: "opening" }]);
    expect(because(c, "carrow")).toMatchObject([{ by: acquaintance(was, "carrow")!.regard }]);
    expect(faultsIn(c)).toEqual([]);
    expect(c.checkpoint!.version).toBe(4);
    expect(because(c.checkpoint as Career, "fenwick")).toMatchObject([{ by: 2 }]);
    expect(faultsIn(c.checkpoint as Career)).toEqual([]);
  });

  it("a version 4 save is read back as it was written", () => {
    const c = played("peer", "distinguished", 2);
    expect(migrateCareer(JSON.parse(JSON.stringify(c)))).toEqual(JSON.parse(JSON.stringify(c)));
    expect(personIn(c, "master")).toBeDefined();
  });
});
