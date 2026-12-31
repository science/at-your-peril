/**
 * What the first mission told a stranger too late, or not at all (docs/review/lessons-stranger.md): that her guns did not bear, and what to say for it; that a ship
 * which has struck wants a boat; that a sail may be called by her letter; and the spare topsails, asked about while the guns were firing.
 */
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { alertsOf, execute, tick, type Session } from "../../src/cli/session.ts";
import { CABLE } from "../../src/core/units.ts";
import { bears } from "../../src/orders/firing.ts";
import { gunsOf } from "../../src/orders/guns.ts";
import { noticed } from "../../src/orders/findings.ts";
import { matterOf } from "../../src/orders/officers.ts";
import { showColours } from "../../src/orders/colours.ts";
import { keepKnown } from "../../src/orders/known.ts";
import { ours, type GameEvent, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { plainStep } from "../../src/present/plain-step.ts";
import { knowTheFrench } from "../support/briefed.ts";

function start(level = "first-command", players = false): Session {
  const r = startLevel(level, { seed: 1, autoPause: "off", station: null, save: null, replay: null, par: false, ...(players ? { players } : {}) });
  if ("error" in r) throw new Error(r.error);
  return r.session;
}
/** So many seconds, whatever stops the clock. */
const run = (s: Session, n: number): void => { for (let i = 0; i < n; i++) { if (s.clock.paused) execute(s, "resume"); tick(s, 1); } };
const ship = (w: World, id: string) => w.ships.find((v) => v.id === id)!;
/** The Vigilante so many cables off, on such a bearing from our head, and the Furet far away. */
function lay(w: World, rel: number, cables: number): void {
  const us = ours(w).ship, a = ((us.heading + rel) * Math.PI) / 180;
  Object.assign(ship(w, "vigilante").ship, { x: us.x + Math.sin(a) * cables * CABLE, y: us.y + Math.cos(a) * cables * CABLE });
  Object.assign(ship(w, "furet").ship, { x: us.x + 40 * CABLE, y: us.y + 40 * CABLE });
}
/** At quarters, both sides loaded and run out, and leave given to fire on her. */
function fight(rel: number, cables = 2, side = "starboard"): Session {
  const s = knowTheFrench(start()), w = s.clock.world;
  lay(w, rel, 6);
  for (const l of ["hoist our colours", "beat to quarters", "wait 7", `run out the ${side} guns`, "wait 2", "fire at the Vigilante as they bear"]) execute(s, l);
  lay(w, rel, cables);
  run(s, 5); lay(w, rel, cables); keepKnown(w, ours(w));
  w.officers.inquiry = null;
  return s;
}
const order = (words: string) => /\(([^()]+)\)$/.exec(words)?.[1];
const firing = (w: World) => (ours(w).cls.armament ?? []).some((g) => gunsOf(ours(w)).state[g.id]?.want === "run-out" && bears(ours(w), g, ship(w, "vigilante").ship));

describe("what do I do now, and no gun bears", () => {
  it("she lies ahead: he says that no gun bears, and the words that turn the ship; and they do it", () => {
    const s = fight(5), w = s.clock.world;
    expect(firing(w)).toBe(false);
    const said = plainStep(w)!;
    expect(said).toMatch(/[Nn]one of our guns/);
    expect(order(said)).toMatch(/^(?:bring the guns to bear on the Vigilante|steer .+)$/);
    execute(s, order(said)!);
    let bore = false;
    for (let i = 0; i < 24 && !bore; i++) { run(s, 5); bore = firing(w); }
    expect(bore).toBe(true);
  });
  it("she lies on the side whose guns are not out: those are the ones to run out", () => {
    const w = fight(-90).clock.world;
    expect(plainStep(w)).toMatch(/to larboard, sir, and our guns are run out to starboard\. \(run out the larboard guns\)$/);
  });
  it("they bear: we are engaging her, as before", () => {
    const w = fight(90).clock.world;
    expect(plainStep(w)).toBe("We're engaging the Vigilante now, sir, to sink or capture her.");
  });
});

describe("a ship that has struck", () => {
  const struck = (w: World): string => {
    ship(w, "vigilante").rulings = { ...(ship(w, "vigilante").rulings ?? {}), beaten: { t: w.t, why: "men" } } as never;
    w.convoy!.vessels.find((x) => x.id === "vigilante")!.state = "struck";
    return describeEvent({ t: w.t, type: "RuledBeaten", significance: 3, data: { on: "vigilante", name: "Vigilante", why: "men" } } as GameEvent, w)!;
  };
  it("an escort: a boat must be sent to take her, and how it is said, at once", () => {
    const s = fight(90), w = s.clock.world, said = struck(w);
    expect(said).toMatch(/Vigilante has struck her colours, sir! Cease firing! She's not ours till we've people in her\. \(send the cutter to take possession of the Vigilante\)$/);
    expect(execute(s, order(said)!).join()).toMatch(/cutter/i);
  });
  it("under colours not our own she cannot be taken: ours first", () => {
    const w = fight(90).clock.world;
    showColours(ours(w), "french");
    expect(struck(w)).toMatch(/can't take her under these colours\. \(hoist our colours\)$/);
  });
  it("a merchantman the same", () => {
    const w = knowTheFrench(start()).clock.world;
    const said = describeEvent({ t: w.t, type: "MerchantStruck", significance: 2, data: { vessel: "marie-jeanne", name: "Marie-Jeanne" } }, w)!;
    expect(said).toMatch(/Mr Lisle will take possession of her\. \(send the cutter to take possession of .+\)$/);
  });
});

describe("the spare topsails", () => {
  /** Whether they were asked about in the next minute and a half, she being held where she is. */
  const asked = (s: Session, cables: number): boolean => { let was = false; for (let i = 0; i < 9; i++) { run(s, 10); lay(s.clock.world, 90, cables); was ||= s.clock.world.officers.inquiry?.kind === "spares-below"; } return was; };
  function atQuarters(cables: number): Session {
    const s = knowTheFrench(start()), w = s.clock.world;
    lay(w, 90, cables);
    execute(s, "hoist our colours"); execute(s, "beat to quarters");
    lay(w, 90, cables);
    return s;
  }
  it("an enemy within a mile: he does not ask of them", () => {
    expect(asked(atQuarters(4), 4)).toBe(false);
  });
  it("asked while she was far off and not answered, it is dropped when she comes within a mile", () => {
    const s = atQuarters(18);
    expect(asked(s, 18)).toBe(true);
    lay(s.clock.world, 90, 6); run(s, 10);
    expect(s.clock.world.officers.inquiry?.kind).not.toBe("spares-below");
  });
  it("where a danger stands open beside it, the danger is before him first", () => {
    const s = knowTheFrench(start()), w = s.clock.world;
    w.officers.inquiry = { kind: "spares-below", role: "first-lieutenant", nature: "objective", facts: {}, proposal: { kind: "bend", up: true } as never, at: w.t, matter: "spares" };
    const f = { ...noticed("anchor-driving", { due: w.t, facts: {}, proposal: null }), since: w.t, dueAt: w.t } as never;
    w.officers.findings = [f];
    w.officers.memory[matterOf(f)] = { kind: "anchor-driving", nature: "danger", raises: 1, at: w.t, level: 0, goneSince: null } as never;
    expect(alertsOf(s).map((a) => a.kind)).toEqual(["danger", "question"]);
  });
});

describe("the letters beside strange sails", () => {
  it("told once, by the officer who reports the second of them, with the words that use it; and he does not say the letter himself", () => {
    const s = start(), said: string[] = [];
    for (let i = 0; i < 20; i++) said.push(...execute(s, "wait 1"));
    const told = said.filter((l) => /letter/.test(l));
    expect(told).toHaveLength(1);
    expect(told[0]).toMatch(/^\[\d\d:\d\d\] Officer of the watch: .*\(make for [A-Z]\)$/);
    const letter = /for ([A-Z])\)$/.exec(told[0]!)![1]!;
    expect(told[0]!.replace(/\([^()]*\)$/, "")).not.toMatch(new RegExp(`\\b${letter}\\b(?!')`));
    expect(execute(s, `make for ${letter}`).join()).toMatch(/aye aye/i);
  });
});

describe("the written orders of a trial", () => {
  it("in the edition for players they give her no number among the trials, for the menu has another order", () => {
    expect(execute(start("out-and-back", true), "orders").join("\n")).toMatch(/for one of her trials \(Out and back\), to:/);
    expect(execute(start("out-and-back"), "orders").join("\n")).toMatch(/for the second of her trials \(Out and back\), to:/);
  });
});
