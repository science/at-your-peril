/**
 * T36 in the first command, through the REPL at seed 1, as the demo script plays it (first-command-demo.test.ts):
 * the cutter hoisted out and towed astern before the escorts are engaged, and when the Marie-Jeanne strikes she is
 * sent from tow. She is away in about two minutes from the order, against the eight of hoisting her out from the booms.
 */
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { officerOf } from "../../src/orders/boat-officer.ts";
import type { World } from "../../src/orders/world.ts";

const say = (s: Session, line: string, log: string[]) => {
  const out = execute(s, line);
  log.push(`> ${line}`, ...out);
  return out.join("\n");
};

/** "wait 1" until `done`, up to `limit` minutes; what was printed meanwhile. */
const until = (s: Session, done: (w: World) => boolean, log: string[], limit: number) => {
  const from = log.length, end = s.clock.world.t + limit * 60;
  while (!done(s.clock.world) && s.clock.world.t < end) say(s, "wait 1", log);
  return log.slice(from).join("\n");
};
/** "wait 1" until `done`, up to `limit` seconds: the time it took is measured to the minute. */
const finely = (s: Session, done: (w: World) => boolean, limit: number) => {
  const end = s.clock.world.t + limit;
  while (!done(s.clock.world) && s.clock.world.t < end) execute(s, "wait 1");
};

const state = (w: World, id: string) => w.convoy!.vessels.find((x) => x.id === id)!.state;
const away = (w: World) => officerOf(w, "first-cutter")?.duty === "possessing";

function toTheStrike(tow: boolean): { s: Session; log: string[] } {
  const r = startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null });
  if ("error" in r) throw new Error(r.error);
  const s = r.session, log: string[] = [];
  say(s, "hoist French colours", log);
  say(s, "beat to quarters", log);
  say(s, "close the Marie-Jeanne", log);
  say(s, "next 20", log);
  say(s, "run out the guns", log);
  say(s, "keep station on the Marie-Jeanne's larboard beam, half a cable off", log);
  // Towed before the escorts are engaged: with way on she is lowered when the way comes off, beside the merchant.
  if (tow) expect(say(s, "hoist out the cutter and tow her astern", log)).toContain("Hoist out the cutter and veer her astern, aye aye, sir.");
  until(s, (w) => state(w, "marie-jeanne") === "struck", log, 60);
  say(s, "yes", log);
  return { s, log };
}

describe("the cutter towed astern in the first command (T36)", () => {
  it("towed before the action, she is sent from tow when the Marie-Jeanne strikes: away in about two minutes, not eight", () => {
    const { s, log } = toTheStrike(true);
    expect(log.join("\n")).toContain("The cutter's in the water, sir, and veered astern: she tows on her painter, rigged and ready.");
    expect(say(s, "status", log)).toContain("The cutter is in tow astern of us");
    const t0 = s.clock.world.t;
    const sent = say(s, "send the cutter to take possession of the Marie-Jeanne", log);
    expect(sent).toContain("Haul up the cutter, aye aye, sir. She'll be alongside, manned and away in two minutes: Mr Lisle will take possession of Marie-Jeanne.");
    finely(s, away, 600);
    const fromTow = s.clock.world.t - t0;
    expect(fromTow).toBeLessThan(150);
    expect(until(s, (w) => state(w, "marie-jeanne") === "taken", log, 30)).toContain("is ours, sir");

    // From the booms, as the demo does it: about eight minutes to the same moment.
    const booms = toTheStrike(false), b0 = booms.s.clock.world.t;
    say(booms.s, "send the cutter to take possession of the Marie-Jeanne", booms.log);
    finely(booms.s, away, 1200);
    expect(booms.s.clock.world.t - b0).toBeGreaterThan(420);
    expect(fromTow).toBeLessThan((booms.s.clock.world.t - b0) / 3);
  });
});
