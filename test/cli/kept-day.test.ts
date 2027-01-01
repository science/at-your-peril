/** A day at sea kept as it is played, and taken up again where it was left (docs/design/the-public-site.md, "The kept day"). */
import { existsSync, mkdtempSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { dayKeeper, keptDay, putBack, takeUp } from "../../src/cli/kept-day.ts";
import { careerStore } from "../../src/cli/saves.ts";
import { execute, tick, type Session } from "../../src/cli/session.ts";
import { newCareer } from "../../src/exercise/career.ts";
import { snapshot } from "../../src/inspect/frame.ts";

const folder = () => mkdtempSync(join(tmpdir(), "ayp-day-"));
const begun = (level: string, seed = 3) => ({ level, seed, service: false, fromCareer: false, journal: null });
function start(level: string, dir: string, seed = 3) {
  const r = startLevel(level, { seed, autoPause: "normal", station: null, save: "hale", dir, par: false });
  if ("error" in r) throw new Error(r.error);
  return r;
}
const stand = (s: Session) => JSON.stringify(snapshot(s.clock.world));

it("he goes on from where he was, to the last bit, with the clock stopped", async () => {
  const dir = folder(), day = dayKeeper("hale", begun("demo"), "one", dir), { session: s } = start("demo", dir);
  execute(s, "make sail plain sail"); execute(s, "steer W"); execute(s, "x20");
  for (let i = 0; i < 40; i++) { tick(s, 0.2); day.keep(s); }
  execute(s, "steer 300"); day.keep(s);
  const kept = keptDay("hale", dir)!, parts: number[] = [], { session: again } = start("demo", dir);
  const said = await takeUp(again, kept, (p) => void parts.push(p));
  expect(stand(again)).toBe(stand(s));
  expect(again.clock.paused).toBe(true);
  expect(said).toContain("> steer 300");
  expect(parts.at(-1)).toBe(1); expect([...parts].sort((a, b) => a - b)).toEqual(parts);
  // And on from there alike.
  for (const x of [s, again]) execute(x, "wait 3");
  expect(stand(again)).toBe(stand(s));
});

it("no more than ten seconds of the game are lost with nothing ordered, and an order never", () => {
  const dir = folder(), day = dayKeeper("hale", begun("demo"), null, dir), { session: s } = start("demo", dir);
  execute(s, "make sail plain sail"); day.keep(s);
  expect(keptDay("hale", dir)!.entries.map((e) => e.line)).toEqual(["make sail plain sail"]);
  for (let i = 0; i < 75; i++) { tick(s, 0.2); day.keep(s); }
  expect(keptDay("hale", dir)!.t).toBeGreaterThan(s.clock.world.t - 10);
  day.done();
  expect(keptDay("hale", dir)).toBeNull();
});

it("the lines he has ruled on the chart are kept with it, as soon as one is ruled, and gone when they are rubbed out", () => {
  const dir = folder(), day = dayKeeper("hale", begun("demo"), null, dir), { session: s } = start("demo", dir);
  day.keep(s);
  expect(keptDay("hale", dir)!.legs).toBeUndefined();
  const legs = [{ id: "3", a: { lat: 48.6, lon: -2.4 }, b: { lat: 48.7, lon: -2.5 } }];
  day.keep(s, legs); // the clock is stopped, and nothing has been ordered
  expect(keptDay("hale", dir)!.legs).toEqual(legs);
  day.keep(s, []);
  expect(keptDay("hale", dir)!.legs).toBeUndefined();
});

it("what the day had written in the saves before he left is written once, and not twice", async () => {
  const dir = folder(), store = careerStore("hale", dir);
  store.save(newCareer("Thomas Hale"));
  // As the career's keeper does at a day's end (saves.ts, keepCareer), but a minute into this one.
  const writes = (s: Session) => void s.observers.push((w) => { if (w.t === 60) { const c = store.load()!; store.save({ ...c, letters: [...c.letters, "written"] as typeof c.letters }); } });
  const day = dayKeeper("hale", begun("demo"), null, dir), { session: s } = start("demo", dir);
  writes(s); execute(s, "wait 2"); day.keep(s);
  const kept = keptDay("hale", dir)!;
  expect(store.load()!.letters).toHaveLength(1);
  putBack("hale", kept.saves, dir);
  expect(store.load()!.letters).toHaveLength(0);
  const again = start("demo", dir).session; writes(again);
  await takeUp(again, kept);
  expect(store.load()!.letters).toHaveLength(1);
});

it("a save that there was not when it began is not there when it is begun again", () => {
  const dir = folder(), day = dayKeeper("hale", begun("demo"), null, dir), { session: s } = start("demo", dir);
  day.keep(s);
  careerStore("hale", dir).save(newCareer("Thomas Hale"));
  putBack("hale", keptDay("hale", dir)!.saves, dir);
  expect(readdirSync(dir)).toEqual(["hale.day.json"]);
});

it("a day that cannot be read is no day", () => {
  const dir = folder();
  expect(keptDay("hale", dir)).toBeNull();
  for (const bad of ["{", "null", "[]", '{"v":2}']) { writeFileSync(join(dir, "hale.day.json"), bad); expect(keptDay("hale", dir)).toBeNull(); }
  expect(existsSync(join(dir, "hale.day.json"))).toBe(true);
});

it("his passages are kept with the day as his lines are (the-chart-book.md)", () => {
  const dir = folder(), day = dayKeeper("hale", begun("demo"), null, dir), { session: s } = start("demo", dir);
  const laid = [{ id: "1", name: "To Plymouth", craft: "ship", of: "Pelican", points: [{ lat: 49, lon: -2 }, { lat: 50, lon: -4 }], other: [false] }];
  day.keep(s); expect(keptDay("hale", dir)!.passages).toBeUndefined();
  day.keep(s, [], laid); expect(keptDay("hale", dir)!.passages).toEqual(laid);
});
