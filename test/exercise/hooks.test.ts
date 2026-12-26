/** What the captain kept from Sir Edmund comes back (T217, plot-hooks.md): the small thing soon, by the prize agent; the escort that got away later, and for certain; and nothing that he had owned to. */
import { describe, expect, it } from "vitest";
import { BOOKS } from "../../src/exercise/books/index.ts";
import { acquaintance, newCareer, type Career } from "../../src/exercise/career.ts";
import { because, faultsIn, knownTo } from "../../src/exercise/career-log.ts";
import { withDay } from "../../src/exercise/day-log.ts";
import { comesOutAt, dueAt, HOOKS, waiting } from "../../src/exercise/hooks.ts";
import { SCENES } from "../../src/exercise/interlude.ts";
import { letterSent } from "../../src/exercise/letter-log.ts";
import type { LetterDay, LetterReading } from "../../src/exercise/letter-words.ts";
import { beginIn, careerAfter, frameOf, say, sayingsOf } from "../../src/exercise/lightbox.ts";
import type { SceneId } from "../../src/exercise/missions.ts";
import { applyEffects } from "../../src/exercise/scenes.ts";
import { recordOutcome } from "../../src/exercise/standing.ts";
import { DAYS } from "../support/letter-days.ts";

const R: LetterReading = { manner: "plain", credit: "people", fault: "owned", dead: "form", asked: "nothing", praised: [], length: 90 };
const HALF: LetterDay = { ...DAYS.costly!, struck: ["Vigilante"], boarded: ["Vigilante"], away: ["Furet"], retaken: [], ran: ["Marie"], verdict: "below" };
const NONE = "The Vigilante struck.", BOTH = "The Vigilante struck. The Marie ran.";
const sent = (fault: LetterReading["fault"], text = BOTH, seed = 1): Career => ({ ...letterSent(recordOutcome(withDay({ ...newCareer("Thomas Hale"), seed }, HALF), "first-command", "gazetted-below", {}), { ...R, fault }, HALF, text), firstLetter: { reading: { ...R, fault }, printed: "whole" } });
const visited = (c: Career, act: string): Career => { let p = beginIn(BOOKS.flagship!, c); while (!p.end) p = say(p, Math.max(0, sayingsOf(p).findIndex((s) => s.act === act)) + 1); return careerAfter(p, c); };
const beats = (id: SceneId, c: Career) => SCENES[id](c).beats, words = (id: SceneId, c: Career) => beats(id, c).map((b) => [b.title, ...b.lines, ...(b.choices ?? []).map((x) => x.label)].join(" ")).join("\n").replace(/\s+/g, " ");
const knows = (c: Career) => knownTo(c, "carrow").map((k) => k.event.kind), regard = (c: Career) => acquaintance(c, "carrow")!.regard;
/** The nth choice (from 0) at the beat in which a thing comes out. */
const answered = (id: SceneId, c: Career, title: RegExp, n: number) => applyEffects(c, beats(id, c).find((b) => title.test(b.title))!.choices![n]!.effects, id, { kind: "choice" });
const seeds = Array.from({ length: 40 }, (_, i) => i + 1), LAST = "carrow-answer" as const;

describe("a small thing kept back", () => {
  const c = visited(sent("owned", NONE), "lies");
  it("comes out in the first weeks, by the prize agent, whatever the seed", () => {
    for (const seed of seeds) expect(dueAt({ ...c, seed }, "letters")?.event.facts).toMatchObject({ vessel: "Marie" });
    expect(words("letters", c)).toMatch(/Mr Pratt.*the Marie.*Sir Edmund's secretary.*is not in your letter/);
  });
  it("is put to him by what he said when he was asked", () => {
    expect(words("letters", c)).toMatch(/you told me that it was all there/);
    expect(words("letters", visited(sent("owned", NONE), "hedges"))).toMatch(/nothing that would alter it/);
  });
  it("costs him with Sir Edmund because it was found out, and more if he had denied it to his face; and does not come out twice", () => {
    const lied = answered("letters", c, /Pratt's list/, 2), only = visited(sent("owned", NONE), "hedges"), hedged = answered("letters", only, /Pratt's list/, 2);
    expect([regard(lied) - regard(c), regard(hedged) - regard(only)]).toEqual([-2, -1]);
    expect(because(lied, "carrow").at(-1)).toMatchObject({ by: -2, event: { kind: "found-out", facts: { what: "prize-ran", vessel: "Marie" } } });
    expect(knows(lied)).toContain("prize-ran"); expect(faultsIn(lied)).toEqual([]);
    expect(words("letters", lied)).not.toMatch(/secretary/);
  });
  it("may bring him to own the greater thing too, which then never comes out", () => {
    const both = visited(sent("leftout", NONE), "lies"), told = answered("letters", both, /Pratt's list/, 0);
    expect(words("letters", both)).toMatch(/and that the Furet got away from you besides/);
    expect(knows(told)).toContain("escort-got-away");
    for (const step of ["dockyard", LAST, "gold-lost"] as const) expect(dueAt(told, step)).toBeNull();
    expect(words("letters", c)).not.toMatch(/Furet got away/);
  });
});

describe("the escort that got away", () => {
  const kept = visited(sent("leftout"), "lies");
  it("comes out before the service or after it, by the career's seed; the same for one seed, and for certain by the last", () => {
    const at = seeds.map((seed) => (dueAt({ ...kept, seed }, "dockyard") ? "dockyard" : "later"));
    expect(new Set(at)).toEqual(new Set(["dockyard", "later"]));
    expect(seeds.map((seed) => (dueAt({ ...kept, seed }, "dockyard") ? "dockyard" : "later"))).toEqual(at);
    for (const seed of seeds) for (const last of [LAST, "gold-lost"] as const) expect(dueAt({ ...kept, seed }, last)?.event.kind).toBe("escort-got-away");
  });
  it("never comes out for a captain who told him, in the letter or at the visit", () => {
    for (const c of [visited(sent("owned"), "lies"), visited(sent("excused"), "lies"), visited(sent("leftout"), "tells"), visited(sent("denied"), "tells")]) for (const step of ["letters", "dockyard", LAST, "gold-lost"] as const) expect(dueAt(c, step)).toBeNull();
    expect(dueAt(newCareer("Thomas Hale"), LAST)).toBeNull();
  });
  const seedFor = (there: boolean) => seeds.find((seed) => !!dueAt({ ...kept, seed }, "dockyard") === there)!;
  it("is told by whoever saw her, in a letter that says what he wrote and what he said", () => {
    const early = { ...kept, seed: seedFor(true) }, late = { ...kept, seed: seedFor(false) };
    expect(words("dockyard", early)).toMatch(/Phaeton.*Furet.*does not mention her.*it was all there.*printed/);
    expect(words(LAST, late)).toMatch(/Phaeton.*Furet/);
    expect(words(LAST, { ...late, firstLetter: { ...late.firstLetter!, reading: { ...R, fault: "denied" } } })).toMatch(/Furet/);
  });
  it("costs more, and leaves a grudge, if the letter denied it", () => {
    const denied = { ...visited(sent("denied"), "hedges"), seed: 1 }, out = answered(LAST, denied, /third paper/, 2);
    expect(regard(out) - regard(denied)).toBe(-2); expect(out.ledger.at(-1)).toMatchObject({ who: "carrow", kind: "grudge" });
    expect(out.letters.some((l) => /in a drawer/.test(l.lines.join(" ")))).toBe(true);
    const owned = answered(LAST, denied, /third paper/, 0); expect(regard(owned) - regard(denied)).toBe(-1); expect(faultsIn(owned)).toEqual([]);
  });
  it("is not known at Jersey by Captain d'Auvergne before Sir Edmund knows it", () => {
    const received = (c: Career) => { const p = beginIn(BOOKS.castle!, c); return [frameOf(p), frameOf(say(p, 1))].flatMap((f) => f.lines.map((l) => l.words)).join(" "); };
    expect(received({ ...kept, seed: seedFor(false) })).not.toMatch(/let one of them go/);
    expect(received(answered("dockyard", { ...kept, seed: seedFor(true) }, /from the Cambridge/, 2))).toMatch(/let one of them go/);
    expect(received(visited(sent("owned"), ""))).toMatch(/let one of them go/);
  });
});

describe("the hooks", () => {
  it("each name scenes of the career, in lines that fit, and state nothing unfilled", () => {
    for (const h of HOOKS) expect(h.places.length, h.id).toBeGreaterThan(0);
    for (const fault of ["leftout", "denied"] as const) for (const act of ["lies", "hedges"]) for (const id of ["letters", "dockyard", "jersey", LAST, "gold-lost"] as const) for (const seed of [1, 2, 3, 4]) {
      const c = visited(sent(fault, NONE, seed), act);
      for (const b of beats(id, c)) for (const l of [...b.lines, ...(b.choices ?? []).flatMap((x) => [x.label, ...x.reply])]) { expect(l.length, l).toBeLessThanOrEqual(100); expect(l).not.toMatch(/undefined|\{|null/); }
    }
  });
  it("can be listed for UAT: what waits, and where it will come out", () => {
    const c = { ...visited(sent("leftout", NONE), "lies") };
    expect(waiting(c).map((w) => w.hook.id)).toEqual(["small-thing", "escort"]);
    expect(waiting(c)[1]!.at).toBe(comesOutAt(c, HOOKS[1]!));
  });
});
