/**
 * A scene between missions left in the middle and come to again (career-flow.ts; the-career-frame.md, "A scene left"): every choice is counted once, whoever
 * leaves and however often. Every scene of pages is played twice over: straight through, and with the game left after every line; and the career must come out the same.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { bookOpen, flowLine, openCareer, type CareerFlow } from "../../src/cli/career-flow.ts";
import type { CareerStore } from "../../src/cli/saves.ts";
import { acquaintance, newCareer, type Career } from "../../src/exercise/career.ts";
import { faultsIn } from "../../src/exercise/career-log.ts";
import { withDay } from "../../src/exercise/day-log.ts";
import { eveningKept, startEvening, theDay } from "../../src/exercise/evening.ts";
import { SCENES } from "../../src/exercise/interlude.ts";
import { letterSent } from "../../src/exercise/letter-log.ts";
import type { LetterDay, LetterReading } from "../../src/exercise/letter-words.ts";
import type { Outcome, SceneId } from "../../src/exercise/missions.ts";
import { applyEffects } from "../../src/exercise/scenes.ts";
import { pickupEnded } from "../../src/exercise/service.ts";
import { recordOutcome } from "../../src/exercise/standing.ts";
import { createWeek } from "../../src/exercise/week.ts";
import type { World } from "../../src/orders/world.ts";
import { DAYS } from "../support/letter-days.ts";

type Memory = CareerStore & { now(): Career };
function memory(start: Career): Memory {
  let kept = structuredClone(start);
  return { where: "(memory)", now: () => kept, load: () => structuredClone(kept), save: (c) => { kept = structuredClone(c); } };
}

const firstDay = (o: Outcome, path: Career["path"]): Career => ({ ...recordOutcome(newCareer("Thomas Hale"), "first-command", o, {}), path });
/** Home from the week, with the last scenes of mission 2 before him. */
function fromTheWeek(): Career {
  const week = createWeek(3);
  week.targets.erquy = "destroyed";
  return pickupEnded({ ...newCareer("Thomas Hale"), path: ["a-particular-service"], service: { part: "pickup", landed: "landed", week } }, "taken-off");
}
/** Sir Edmund told nothing of two things in the letter: each waits to come back (hooks.ts). */
function keptBack(path: Career["path"], seed: number): Career {
  const day: LetterDay = { ...DAYS.costly!, struck: ["Vigilante"], boarded: ["Vigilante"], away: ["Furet"], retaken: ["Jeune Anne"], ran: ["Marie"], verdict: "below" };
  const reading: LetterReading = { manner: "plain", credit: "people", fault: "leftout", dead: "form", asked: "nothing", praised: [], length: 90 };
  const c = recordOutcome(withDay({ ...newCareer("Thomas Hale"), seed }, day), "first-command", "gazetted-below", {});
  return { ...letterSent(c, reading, day, "The Vigilante struck."), path };
}

const choiceNow = (f: CareerFlow): number => (f.stage.kind === "scene" && !f.stage.play ? f.stage.beats[f.stage.beat]!.choices?.length ?? 0 : 0);

/** The scenes at the head of the path played out, the nth choice taken at every page that has one; `leaving`: the game left after every choice, and once at every other page, and the career opened again. */
function played(c: Career, n: number, leaving: boolean): Career {
  const store = memory(c), left = new Set<string>();
  let { flow } = openCareer(store);
  for (let i = 0; flow.stage.kind === "scene"; i++) {
    if (i > 60) throw new Error(`he does not come to the end of ${store.now().path[0]}`);
    const inBook = !!bookOpen(flow), of = choiceNow(flow), page = `${store.now().path[0]} ${flow.stage.beats[flow.stage.beat]!.title}`;
    flowLine(flow, inBook ? "1" : of ? String(Math.min(n, of)) : "");
    // Pages read since the last choice are read again, and a scene in paintings is begun again: left every time, it would never end.
    if (leaving && (of || !left.has(page))) ({ flow } = openCareer(store));
    left.add(page);
  }
  return store.now();
}

const WAYS: Record<string, Career> = {
  ...Object.fromEntries((["distinguished", "driven-off", "lost"] as const).map((o) => [`the interlude, ${o}`, firstDay(o, ["letters", "dockyard", "a-particular-service"])])),
  "the interlude, with Mr Ashby going": { ...firstDay("gazetted", ["letters", "dockyard", "a-particular-service"]), ashby: "flag" },
  ...Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8].map((seed) => [`the interlude, with things kept back (seed ${seed})`, { ...keptBack(["letters", "dockyard", "carrow-answer"], seed), ashby: "flag" as const }])),
  "the gold lost": firstDay("gazetted", ["gold-lost"]),
  "mission 2's end": fromTheWeek(),
};

describe("a scene left in the middle", () => {
  it("at Gorey roads does not count its first choice again, however often he leaves", () => {
    const store = memory(fromTheWeek()), regard = () => acquaintance(store.now(), "corlay")?.regard ?? 0;
    flowLine(openCareer(store).flow, "1");
    const once = regard();
    for (let i = 0; i < 2; i++) flowLine(openCareer(store).flow, "");
    flowLine(openCareer(store).flow, "1");
    expect(regard()).toBe(once);
    expect(store.now().log.events.filter((e) => e.choice?.moment === "Gorey roads")).toHaveLength(1);
  });

  // By these the place is found again (scenes.ts, `takenUpAt`).
  it("is known by its choices: no two in a scene have one title, and none comes after a scene in paintings, which moves the career on", () => {
    for (const [what, c] of Object.entries(WAYS)) for (const id of Object.keys(SCENES) as SceneId[]) {
      const s = SCENES[id](c), asks = s.beats.flatMap((b, i) => (b.choices ? [i] : [])), book = s.beats.findIndex((b) => b.book);
      expect(s.id).toBe(id);
      expect(new Set(asks.map((i) => s.beats[i]!.title)).size, `${id}, ${what}`).toBe(asks.length);
      if (book >= 0) expect(asks.filter((i) => i > book), `${id}, ${what}`).toEqual([]);
    }
  });

  it("by a game from before this, its first choice counted and saved, goes on from the next page with that choice kept", () => {
    const c = fromTheWeek(), first = SCENES["service-close"](c).beats[0]!, taken = first.choices![2]!;
    const old = applyEffects(c, taken.effects, "service-close", { kind: "choice", choice: { moment: first.title, taken: taken.label } }), store = memory(old);
    expect(openCareer(store).lines.join("\n")).toMatch(/MONT ORGUEIL/);
    expect(store.now()).toEqual(old);
  });

  it("with its last question answered and nothing more saved, is over", () => {
    const c = firstDay("gazetted", ["dockyard", "jersey"]), store = memory(SCENES.dockyard(c).beats.reduce((now, b) => (b.choices ? applyEffects(now, b.choices[0]!.effects, "dockyard", { kind: "choice", choice: { moment: b.title, taken: b.choices[0]!.label } }) : now), c));
    expect(openCareer(store).lines.join("\n")).toMatch(/GOREY/);
    expect(store.now().path).toEqual(["jersey"]);
  });

  for (const [what, c] of Object.entries(WAYS)) it(`and come to again comes out as if it had not been left: ${what}`, () => {
    for (const n of [1, 2, 3]) {
      const straight = played(c, n, false), left = played(c, n, true);
      expect(left, `choice ${n}`).toEqual(straight);
      expect(faultsIn(left)).toEqual([]);
    }
  });
});

/** What can be counted twice: everything in a career but the letter, the talk and the week that are kept as they go. */
const counted = ({ evening: _e, talk: _t, service: _s, ...rest }: Career) => rest;
const opened = (store: Memory) => openCareer(store, {}).flow;

// These keep where they are in the career at every line, or write nothing until they are over: looked for here, and found sound.
describe("what else may be left in the middle counts nothing twice", () => {
  const evening = (): Career => {
    const day = { ...theDay(JSON.parse(readFileSync(new URL("../../tools/scene/days/clean.json", import.meta.url), "utf8")).world as World)! };
    return eveningKept(startEvening(withDay(firstDay("gazetted", ["inn", "flagship", "letters"]), day), day));
  };
  it("the letter, Mr Ashby at the inn and the visit to Sir Edmund, left after every line", () => {
    const through = (leaving: boolean): Career => {
      const store = memory(evening());
      let flow = opened(store), book = 0;
      for (let i = 0; store.now().path[0] !== "letters"; i++) {
        if (i > 60) throw new Error("he does not come to the end of it");
        flowLine(flow, flow.stage.kind === "evening" && !["letter", "whole"].includes(flow.stage.evening.beat) ? "" : "1");
        // The visit is begun again when it is left: once, at its third line.
        if (leaving && (!bookOpen(flow) || ++book === 3)) flow = opened(store);
      }
      return store.now();
    };
    const left = through(true);
    expect(left).toEqual(through(false));
    expect(left.log.events.filter((e) => e.kind === "letter-sent" || e.kind === "inn" || e.kind === "talk").map((e) => e.kind)).toEqual(["letter-sent", "inn", "talk"]);
  });

  it("the week, with a council held and a raid left to the officers, opened again and again after every line", () => {
    let lost = 0;
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const week = createWeek(seed, undefined, { three: true, hours: true });
      week.weather = week.weather.map(() => ({ from: 180, force: 3 }));
      const store = memory({ ...firstDay("gazetted", ["a-particular-service"]), service: { part: "week", landed: "landed", week } });
      let flow = opened(store);
      const line = (l: string) => { flowLine(flow, l); const was = counted(store.now()); for (let i = 0; i < 3; i++) flowLine(opened(store), "chart"); expect(counted(store.now()), `seed ${seed}: ${l}`).toEqual(was); };
      for (const l of ["council", "1", "1", "leave", "sail to saint-quay", "wait till dark", "land for 4 hours", "go", "go", "2", "go", "sail to saint-brieuc", "wait till dark", "land for 4 hours", "go", "go", "2", "go"]) if (flow.stage.kind === "week") line(l);
      lost += store.now().log.events.filter((e) => e.kind === "men-lost-ashore").length;
    }
    expect(lost).toBeGreaterThan(0);
  });
});
