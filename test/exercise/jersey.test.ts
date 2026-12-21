/**
 * Mission 2's opening scenes (tickets.md, T84; a-particular-service.md, "The interlude before it", 4 to 7): Jersey,
 * the passengers, and the council on the pilot and the night, each choice written to the career's `service` for the
 * mission's phases to read; the hour the boat goes in read by the landing level through `serviceHour` (T170).
 */
import { describe, expect, it } from "vitest";
import { acquaintance, migrateCareer, newCareer, serviceHour, type Career } from "../../src/exercise/career.ts";
import { MISSIONS } from "../../src/exercise/missions.ts";
import { SCENES } from "../../src/exercise/interlude.ts";
import { applyEffects, type SceneScript } from "../../src/exercise/scenes.ts";
import type { Outcome } from "../../src/exercise/missions.ts";

/** A career past the first command with this outcome. */
function after(outcome: Outcome): Career {
  const c = newCareer("Thomas Hale");
  c.missions["first-command"] = { attempts: 1, honest: true, outcome };
  c.path = MISSIONS["first-command"].route(outcome).next;
  return c;
}
/** The career with the scene's choices made, one for each beat that asks (0-based). */
function play(c: Career, s: SceneScript, picks: number[]): Career {
  let out = c, k = 0;
  for (const b of s.beats) if (b.choices) out = applyEffects(out, b.choices[picks[k++]!]!.effects, s.id);
  return out;
}
const text = (s: SceneScript) => s.beats.flatMap((b) => [b.title, ...b.lines, ...(b.choices ?? []).flatMap((x) => [x.label, ...x.reply])]).join(" ").replace(/\s+/g, " ");

describe("mission 2's opening scenes (T84)", () => {
  it("follow the Admiralty's orders: Jersey, the passengers and the council, then the mission", () => {
    const path = after("gazetted").path;
    expect(path.slice(path.indexOf("flagship"))).toEqual(["flagship", "jersey", "passengers", "council", "a-particular-service"]);
  });

  it("at Jersey, d'Auvergne gives the cove, the signals, the nights, the cargo, and no Gazette", () => {
    const t = text(SCENES.jersey(after("gazetted")));
    for (const x of [/Mont Orgueil/, /Erquy/, /three flashes/, /one light/, /by the evening of the twenty-eighth/, /three nights/,
      /on that signal and no other/, /the sixth of next month, a day before the half moon/, /three nights more/, /gold and letters/, /abolished it in the spring/, /Gazette/]) expect(t).toMatch(x);
  });

  it("how the first command went colours how he is received", () => {
    const met = (o: Outcome) => acquaintance(play(after(o), SCENES.jersey(after(o)), [2]), "dauvergne")!.regard;
    expect(met("gazetted")).toBe(1);
    expect(met("driven-off")).toBe(0);
    expect(met("prize-hunter")).toBe(-1);
    expect(text(SCENES.jersey(after("prize-hunter")))).toMatch(/a nose for prizes/);
    expect(text(SCENES.jersey(after("lost")))).toMatch(/a prisoner in France/);
  });

  it("the passengers met; where they berth, the nephew's wish and what the gunroom is told are written to the career", () => {
    const c = play(after("gazetted"), SCENES.passengers(after("gazetted")), [2, 0, 2]);
    expect(c.ashore.map((p) => p.id)).toEqual(expect.arrayContaining(["kerhallec", "armand", "le-moal", "corlay"]));
    expect(c.service).toEqual({ berth: "cable-tier", nephew: "promised", told: "none" });
    expect(acquaintance(c, "kerhallec")!.regard).toBe(-2);
  });

  it("the pilot or the chart, and the hour the boat goes in (T170): written for the landing (serviceHour) and the shore", () => {
    const base = after("gazetted");
    expect(serviceHour(base)).toBe("flood");
    expect(serviceHour(undefined)).toBe("flood");
    const pilot = play(base, SCENES.council(base), [0, 1]);
    expect(pilot.service).toEqual({ pilot: "smuggler", hour: "middle-watch" });
    expect(serviceHour(pilot)).toBe("middle-watch");
    expect(pilot.ashore.some((p) => p.id === "renouf")).toBe(true);
    const chart = play(base, SCENES.council(base), [1, 0]);
    expect(chart.service).toEqual({ pilot: "master", hour: "flood" });
    expect(serviceHour(chart)).toBe("flood");
  });

  it("every line fits the terminal", () => {
    for (const o of ["gazetted", "driven-off", "prize-hunter", "lost"] as Outcome[]) {
      for (const id of ["jersey", "passengers", "council"] as const) {
        for (const b of SCENES[id](after(o)).beats) for (const l of [...b.lines, ...(b.choices ?? []).flatMap((x) => x.reply)]) expect(l.length, l).toBeLessThanOrEqual(100);
      }
    }
  });

  it("a career saved waiting at mission 2, before these scenes, is given them", () => {
    const c = after("gazetted");
    c.path = ["a-particular-service"];
    const back = migrateCareer(JSON.parse(JSON.stringify(c)));
    expect(back.path).toEqual(["jersey", "passengers", "council", "a-particular-service"]);
    const done = migrateCareer(JSON.parse(JSON.stringify({ ...c, service: { night: "dark" } })));
    expect(done.path).toEqual(["a-particular-service"]);
  });
});
