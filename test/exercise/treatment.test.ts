/**
 * The treatment ledger (the-ships-company-plan.md, "K5 revised", K5a; T140): what was done to the people and what they
 * saw, each with its cause and its weight on their belief, and the company's spirits as its view, an entry's weight
 * halved for each mission finished since it was written.
 */
import { describe, expect, it } from "vitest";
import { newCareer, personIn, type Career } from "../../src/exercise/career.ts";
import { SCENES } from "../../src/exercise/interlude.ts";
import { applyEffects } from "../../src/exercise/scenes.ts";
import { recordOutcome } from "../../src/exercise/standing.ts";
import { finishedMissions, moodCause, spiritsOf, told, treated, TREATMENT_HALVES } from "../../src/exercise/treatment.ts";
import { papers } from "../../src/exercise/papers.ts";
import { createFirstCommand, firstCommandTreatment } from "../../src/exercise/first-command.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { ours, type World } from "../../src/orders/world.ts";

const done = (c: Career, n: number): Career => {
  const out = structuredClone(c);
  const ids = ["first-command", "a-particular-service"] as const;
  for (let i = 0; i < n; i++) out.missions[ids[i]!] = { attempts: 1, honest: true, outcome: "gazetted" };
  return out;
};

describe("the treatment ledger (K5a)", () => {
  it("a new career has none, and its spirits are ordinary", () => {
    const c = newCareer("Thomas Hale");
    expect(c.treatment ?? []).toEqual([]);
    expect(spiritsOf(c)).toBe(0);
  });

  it("an entry is written with its cause and the missions finished when it was", () => {
    const c = treated(done(newCareer("A"), 1), { kind: "kindness", cause: "he paid them their share", by: 1 });
    expect(c.treatment).toEqual([{ kind: "kindness", cause: "he paid them their share", by: 1, at: 1 }]);
    expect(spiritsOf(c)).toBe(1);
  });

  it("an entry weighs half as much for each mission finished since, and is forgotten in time", () => {
    expect(TREATMENT_HALVES).toBe(0.5);
    const c = treated(newCareer("A"), { kind: "defeat", cause: "the sloop lost", by: -2 });
    expect(finishedMissions(c)).toBe(0);
    expect(spiritsOf(c)).toBe(-2);
    expect(spiritsOf(done(c, 1))).toBe(-1);
    expect(spiritsOf(done(c, 2))).toBe(-1); // -0.5, as heavy either side of nothing
  });

  it("the spirits the career began with are kept beneath it, and the view held within three either way", () => {
    let c: Career = { ...newCareer("A"), spirits: 2 };
    for (let i = 0; i < 4; i++) c = treated(c, { kind: "victory", cause: `the day ${i}`, by: 1 });
    expect(spiritsOf(c)).toBe(3);
  });

  it("a scene's effect writes to the ledger, with its cause", () => {
    const c = applyEffects(newCareer("A"), [{ treatment: { kind: "victuals", cause: "the beef condemned", by: 1 } }], "dockyard");
    expect(c.treatment).toEqual([{ kind: "victuals", cause: "the beef condemned", by: 1, at: 0 }]);
    expect(spiritsOf(c)).toBe(1);
  });

  it("the sloop lost is written to it, once the mission is counted, so it begins to fade at the next", () => {
    const c = recordOutcome(newCareer("A"), "first-command", "lost", {});
    expect(c.treatment).toEqual([{ kind: "defeat", cause: "the sloop lost to the French", by: -1, at: 1 }]);
    expect(c.spirits).toBe(0);
    expect(spiritsOf(c)).toBe(-1);
  });
});

describe("what the first command writes to the ledger (K5b)", () => {
  const day = (set: (w: World) => void): World => { const w = createFirstCommand(1); set(w); w.convoy!.ended ??= "fog"; return w; };
  const kinds = (w: World) => firstCommandTreatment(w).map((e) => [e.kind, e.by]);

  it("a quiet day writes nothing", () => {
    expect(kinds(day(() => {}))).toEqual([]);
  });

  it("prizes taken: the people look for their prize money", () => {
    const w = day((x) => { x.convoy!.vessels.find((v) => v.id === "marie-jeanne")!.state = "taken"; });
    expect(firstCommandTreatment(w)).toEqual([{ kind: "prizes", cause: "the prizes taken off the Breton coast", by: 1 }]);
  });

  it("heavy losses, a fifth of her people killed and wounded, weigh on them", () => {
    const w = day((x) => { rulingsOf(ours(x)).wounded = 30; });
    expect(kinds(w)).toEqual([["losses", -1]]);
  });

  it("the captain struck down on his own quarterdeck, the sloop her own at the end, is a thing they are proud of", () => {
    const w = day((x) => { x.wounded = { t: 500, by: "vigilante" }; });
    expect(firstCommandTreatment(w)).toEqual([{ kind: "conduct", cause: "he was struck down on his own quarterdeck", by: 1 }]);
  });

  it("the sloop lost with crews that ran is their own shame; lost, no prize counts and the fall is no comfort", () => {
    const w = day((x) => {
      x.ran = [{ group: "upper-1", where: "the after guns", t: 600 }];
      x.wounded = { t: 500, by: "vigilante" };
      x.convoy!.vessels.find((v) => v.id === "marie-jeanne")!.state = "taken";
      x.convoy!.ended = "taken";
    });
    expect(kinds(w)).toEqual([["defeat", -1]]);
  });

  it("written by recordOutcome once the mission is counted, beside the outcome's own", () => {
    const people = [{ kind: "prizes" as const, cause: "the prizes taken off the Breton coast", by: 1 }];
    const c = recordOutcome(newCareer("A"), "first-command", "gazetted", { people });
    expect(c.treatment).toEqual([{ ...people[0], at: 1 }]);
  });
});

describe("punishment, a choice in a scene (K5c; the user's answer, T140)", () => {
  const atDockyard = () => recordOutcome(newCareer("Thomas Hale"), "first-command", "gazetted", {});
  const beat = (c: Career) => SCENES.dockyard(c).beats.find((b) => b.title === "The defaulter")!;
  const chosen = (i: number) => { const c = atDockyard(); return applyEffects(c, beat(c).choices![i]!.effects, "dockyard"); };
  const fl = (c: Career) => personIn(c, "first-lieutenant")!.regard;

  it("the first lieutenant brings a man drunk on his watch, and the captain chooses: lashes, his grog stopped, or a word", () => {
    const b = beat(atDockyard());
    expect(b.question).toBe("What is to be done with him?");
    expect(b.choices!.map((x) => x.label)).toEqual([
      "A dozen lashes at the gangway.", "Stop his grog for a fortnight.", "Let him off with a word.",
    ]);
  });

  it("told in words, never shown: no lash is described", () => {
    const b = beat(atDockyard());
    const told = [...b.lines, ...b.choices!.flatMap((x) => x.reply)].join(" ");
    expect(told).not.toMatch(/blood|skin|back was|screams?/i);
  });

  it("the lashes and the grog are firm and fair: written, no weight against him, the first lieutenant the better pleased", () => {
    const before = fl(atDockyard());
    for (const [i, cause] of [[0, "a man drunk on watch given a dozen at Plymouth, within the rules"], [1, "a man drunk on watch had his grog stopped at Plymouth"]] as const) {
      const c = chosen(i);
      expect(c.treatment!.at(-1)).toEqual({ kind: "punishment", cause, by: 0, at: 1 });
      expect(spiritsOf(c)).toBe(0);
      expect(fl(c)).toBe(before + 1);
    }
  });

  it("let off, it is slackness: the good men notice, and the first lieutenant", () => {
    const c = chosen(2), before = atDockyard();
    expect(c.treatment!.at(-1)).toEqual({ kind: "slackness", cause: "a man drunk on watch let off at Plymouth", by: -1, at: 1 });
    expect(spiritsOf(c)).toBe(-1);
    expect(fl(c)).toBe(fl(before) - 1);
  });
});

describe("the reports say why (K5d)", () => {
  const fl = (c: Career, regard: number): Career => ({ ...c, people: c.people.map((p) => (p.role === "first-lieutenant" ? { ...p, regard } : p)) });

  it("the weightiest cause now, a recent one over an older heavier one, and none from a fair punishment", () => {
    let c = treated(newCareer("A"), { kind: "defeat", cause: "the sloop lost to the French", by: -2 });
    c = done(c, 2);
    c = treated(c, { kind: "victuals", cause: "the contractor's beef condemned at Plymouth", by: 1 });
    c = treated(c, { kind: "punishment", cause: "a man drunk on watch given a dozen", by: 0 });
    expect(moodCause(c)).toEqual({ cause: "the contractor's beef condemned at Plymouth", by: 1 });
    expect(moodCause(newCareer("A"))).toBeNull();
  });

  it("the papers give it, as a first lieutenant who stands well enough with him tells it; one who does not, gives none", () => {
    const c = treated(newCareer("A"), { kind: "slackness", cause: "a man drunk on watch let off at Plymouth", by: -1 });
    expect(papers(c).join(" ").replace(/\s+/g, " ")).toMatch(/Your people are sullen\. They have not forgotten a man drunk on watch let off at Plymouth\./);
    const kind = treated(newCareer("A"), { kind: "prizes", cause: "the prizes taken off the Breton coast", by: 1 });
    expect(papers(kind).join(" ").replace(/\s+/g, " ")).toMatch(/in good heart\. They still talk of the prizes taken off the Breton coast\./);
    expect(papers(fl(c, -1)).join(" ")).not.toMatch(/forgotten/);
    expect(told(fl(c, -1))).toBeUndefined();
    expect(told(c)).toEqual({ cause: "a man drunk on watch let off at Plymouth", by: -1 });
  });
});
