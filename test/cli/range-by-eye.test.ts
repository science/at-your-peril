/**
 * Range by eye (the-captains-view.md, "Range by eye"; the user's UAT, 2026-12-10): the master,
 * asked about a thing, gives the best bearing and range he has. In sight, as the deck judges it,
 * rounded the coarser the further off, and none when she is hull down. Out of sight, a buoy where
 * he reckons it lies, and a vessel where she was last seen and where she would be on her course.
 */
import { describe, expect, it } from "vitest";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { thickWeather } from "../../src/cli/thick-weather.ts";
import { createSession, execute, tick, type Session } from "../../src/cli/session.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { addVessel, ours } from "../../src/orders/world.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { runTo } from "../../src/time/controller.ts";
import { F5_WEATHERLINESS, frigateAtSea } from "../orders/support.ts";

const run = (s: Session, t: number) => {
  const said: string[] = [];
  while (s.clock.world.t < t) { runTo(s.clock, Math.min(t, s.clock.world.t + 10)); said.push(...tick(s, 0)); }
  return said;
};
const ask = (s: Session, line: string) => execute(s, line).join(" ");

describe("the master asked where a thing lies", () => {
  it("a buoy in sight: how it bears and how far off, and no course or speed", () => {
    const s = createSession(thickWeather(1), { scenario: "thick-weather", seed: 1, autoPause: "off" });
    expect(ask(s, "what do you make of number one?")).toMatch(/^Master: No\. 1 buoy bears [NSEW][NSEWby ]*, [a-z ]+, (half a cable|a cable|a cable and a half|[a-z -]+ cables|[a-z -]+ miles|[a-z -]+ yards) off, sir\.$/);
  });

  it("a buoy lost in the fog: where he reckons it lies now", () => {
    const s = createSession(thickWeather(1), { scenario: "thick-weather", seed: 1, autoPause: "off" });
    execute(s, "make for number one");
    const said: string[] = [];
    for (let t = 60; t < 1800 && !said.some((l) => /lost No\. 1 buoy/.test(l)); t += 30) said.push(...run(s, t));
    expect(said.join("\n")).toMatch(/We have lost No\. 1 buoy in the fog, sir\./);
    expect(ask(s, "what do you make of number one?")).toMatch(/^Master: No\. 1 buoy is out of sight, sir\. By my reckoning it bears [NSEW][NSEWby ]*, [a-z ]+, (half a cable|a cable|a cable and a half|[a-z -]+ cables|[a-z -]+ miles|[a-z -]+ yards) off\.$/);
  });

  it("a vessel lost to sight: where she was last seen, and where she would be on the course and speed he had for her", () => {
    const s = createSession(SCENARIOS.hoy!.create(1), { autoPause: "off" });
    execute(s, "set course 240");
    execute(s, "set topsails");
    run(s, 600);
    expect(ask(s, "what do you make of the hoy?")).toMatch(/I make her four knots/);
    // She is carried off out of sight: the watch has her last bearing and her figure.
    const hoy = s.clock.world.objects.find((o) => o.id === "hoy")!;
    hoy.y += 6 * NAUTICAL_MILE;
    run(s, 630);
    expect(ask(s, "what do you make of the hoy?")).toMatch(
      /^Master: The hoy is out of sight, sir: last seen bearing [NSEW][NSEWby ]*, (half a cable|a cable|a cable and a half|[a-z -]+ cables|[a-z -]+ miles|[a-z -]+ yards) off, (just now|a minute ago)\. On the course and speed I had for her she would bear [NSEW][NSEWby ]*, [a-z ]+, about (half a cable|a cable|a cable and a half|[a-z -]+ cables|[a-z -]+ miles|[a-z -]+ yards) off now\.$/);
  });

  it("a ship hull down: her bearing, and too far off to judge her distance", () => {
    const w = frigateAtSea({ heading: 0 });
    w.visibility = { clear: 30 * NAUTICAL_MILE };
    const me = ours(w).ship;
    addVessel(w, { id: "circe", cls: APOLLO, name: "Circe", preset: "plain sail", heading: 270, speedKn: 0, x: me.x, y: me.y + 12 * NAUTICAL_MILE, weatherliness: F5_WEATHERLINESS });
    const s = createSession(w, { autoPause: "off" });
    run(s, 10);
    expect(ask(s, "what do you make of the circe?")).toMatch(/^Master: Circe bears N, right ahead, hull down, sir: too far off to judge her distance\./);
  });
});
