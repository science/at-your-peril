/** The pickup from the career (docs/design/the-night-joined.md, J4): for a career with the pilot's channel it is in his bay, with the royalists still aboard; for any other, the old cove as before. */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { royalistsAboard } from "../../src/cli/career-day.ts";
import { openCareer } from "../../src/cli/career-flow.ts";
import { startLevel } from "../../src/cli/game.ts";
import { careerStore } from "../../src/cli/saves.ts";
import { execute } from "../../src/cli/session.ts";
import { newCareer, type Career, type Service } from "../../src/exercise/career.ts";
import { royalistsOf } from "../../src/exercise/royalists.ts";
import { createWeek } from "../../src/exercise/week.ts";

function career(service: Partial<Service> = {}): { dir: string; load: () => Career } {
  const dir = mkdtempSync(join(tmpdir(), "ayp-pickup-")), store = careerStore("hale", dir);
  const week = createWeek(3, 28, { royalists: { ...royalistsOf(60), fit: 41, wounded: 9, dead: 8, missing: 2 }, three: true }); week.day = 7;
  store.save({ ...newCareer("Thomas Hale"), path: ["a-particular-service"], service: { channel: true, pilot: "smuggler", berth: "cabin", nephew: "put-off", told: "some", part: "pickup", week, ...service } });
  return { dir, load: () => store.load()! };
}
function night(dir: string, level = "pickup-bay") {
  const r = startLevel(level, { seed: 6, autoPause: "off", station: null, save: "hale", replay: null, dir, service: true });
  if ("error" in r) throw new Error(r.error); return r;
}

describe("the pickup from a career with the channel", () => {
  it("is in the pilot's bay, on the night the career is at, with the men still aboard and the pilot", () => {
    const c = career({ pickupNight: 7 }); expect(openCareer(careerStore("hale", c.dir)).then).toEqual({ level: "pickup-bay", service: true });
    const w = night(c.dir).session.clock.world; expect(new Date(w.epoch!).getUTCDate()).toBe(7); expect(w.pilot).toBeTruthy();
    expect(royalistsAboard(c.load())).toBe(50); expect(w.service!.royalists).toBe(50);
  });
  it("with the week's wind, and three to fetch where the nephew is dead; and the log of the night has all of it, to be played again", () => {
    const c = career({ nephewKilled: true }), s = night(c.dir).session, w = s.clock.world; expect(w.shoreParties![0]!.count).toBe(3);
    expect(s.meta).toMatchObject({ royalists: 50, cove: { nephewKilled: true, pilot: true }, night: 6 });
    const other = career(); const d = other.load(); d.service!.week!.weather = d.service!.week!.weather.map((x) => ({ ...x, from: 90 })); careerStore("hale", other.dir).save(d);
    expect(night(other.dir).session.clock.world.wind.meanDir).toBeCloseTo(90, 0);
  });
  it("the four taken off, it is written as the pickup's end; not taken off, she comes back the next night", () => {
    const c = career(), s = night(c.dir).session; s.clock.world.service!.ended = "taken-off"; execute(s, "wait 1"); expect(c.load().missions["a-particular-service"]).toMatchObject({ outcome: "adequate" }); // fifty men and no battery (T295)
    const d = career(), t = night(d.dir).session; t.clock.world.service!.ended = "refused"; execute(t, "wait 1"); expect(d.load().missions["a-particular-service"]).toBeUndefined(); expect(d.load().service).toMatchObject({ part: "pickup", pickupNight: 7 });
  });
});
it("the last night left by standing out is written, and all of it is offered again; and a night left with no word to them is remembered (2026-12-30)", () => {
  const c = career({ pickupNight: 9 }), s = night(c.dir).session, w = s.clock.world; w.t = w.service!.water!.until; execute(s, "wait 1");
  expect(execute(s, "stand out to sea").join(" ")).toMatch(/last of the four nights/);
  expect(c.load().service).toMatchObject({ pickupNight: 6, pickupLost: true }); expect(c.load().missions["a-particular-service"]!.attempts).toBe(1); expect(c.load().service!.waited).toBeUndefined();
  const d = career(), t = night(d.dir).session; t.clock.world.service!.ended = "left-ashore"; execute(t, "wait 1"); expect(d.load().service!.waited).toEqual([6]);
  const e = career(), u = night(e.dir).session; Object.assign(u.clock.world.lanterns![0]!, { answered: u.clock.world.t, answer: 2 }); u.clock.world.service!.ended = "refused"; execute(u, "wait 1"); expect(e.load().service!.waited).toBeUndefined();
});
it("sent for in the first words that come, the cutter goes for them (a playtest, 2026-12-28)", () => {
  for (const line of ["send in for them", "hoist out the cutter and send in for them", "send in for the passengers with the cutter"]) {
    const s = night(career().dir).session, said = execute(s, line).join(" "); expect(said, line).toMatch(/We've not had their light, sir\. Shall we wait for it\?/); expect(said, line).not.toMatch(/don't understand/);
  }
});
it("a career without the channel goes to the old cove, as before", () => {
  const c = career({ channel: undefined as never }); expect(openCareer(careerStore("hale", c.dir)).then).toEqual({ level: "pickup", service: true });
});
