/**
 * Playtest (2026-12-11, the warning-shot game at seed 3): closing a merchant from astern, as the master does, no
 * broadside gun bears ahead of her, and "fire a warning shot" was refused with only "put her on our beam". A
 * chasing ship fires her warning shot from the bow chaser: the first lieutenant says so, and with the chasers
 * shifted to the bow ports the shot is fired.
 */
import { knownLevel } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";

function play(): Session {
  const r = knownLevel(startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null }));
  if ("error" in r) throw new Error(r.error);
  return r.session;
}
/** The Marie-Jeanne right ahead of us, `m` metres off, on our course. */
function ahead(w: World, m: number) {
  const me = ours(w).ship, her = w.ships.find((v) => v.id === "marie-jeanne")!.ship, h = (me.heading * Math.PI) / 180;
  her.x = me.x + m * Math.sin(h);
  her.y = me.y + m * Math.cos(h);
  her.heading = me.heading;
}
const say = (s: Session, l: string) => execute(s, l).join("\n");

describe("a warning shot given up", () => {
  it("is told: the gun no longer bears (playtest 2026-12-11: given up without a word)", () => {
    const s = play();
    const line = describeEvent({ t: 0, type: "WarningNoLongerBears", significance: 1, data: { vessel: "marie-jeanne", name: "Marie-Jeanne" } }, s.clock.world);
    expect(line).toBe("First lieutenant: The gun laid for the warning shot no longer bears on the Marie-Jeanne, sir: it is not fired. Put her on our beam, and order it again.");
  });
});

describe("a warning shot from the bow chaser", () => {
  it("none bears from the broadside: he names the bow chasers", () => {
    const s = play();
    say(s, "hoist our colours");
    ahead(s.clock.world, 500);
    expect(say(s, "fire a warning shot at the Marie-Jeanne")).toMatch(/No gun of ours bears ahead of her from the broadside, sir\. Beat to quarters and shift the bow chasers forward, and they will; or put her on our beam\./);
  });

  it("at quarters already, he does not ask the captain to beat to quarters (T81, the agent's UAT)", () => {
    const s = play();
    say(s, "hoist our colours");
    say(s, "beat to quarters");
    say(s, "wait 4");
    say(s, "wait 4");
    ahead(s.clock.world, 500);
    const out = say(s, "fire a warning shot at the Marie-Jeanne");
    expect(out).toMatch(/No gun of ours bears ahead of her from the broadside, sir\. Shift the bow chasers forward, and they will; or put her on our beam\./);
    expect(out).not.toMatch(/Beat to quarters/);
  });

  // T81, 9: "about three minutes" to shift the chasers, and they were run out in ten. The time promised is the whole
  // of it, the shift, the loading and the running out, and it is kept within a minute.
  it("the time promised for the chasers is the time until they are run out", () => {
    const s = play(), w = s.clock.world;
    say(s, "hoist our colours");
    say(s, "beat to quarters");
    say(s, "wait 4");
    say(s, "wait 4");
    const t0 = w.t, said = say(s, "shift the bow chasers forward");
    const m = /about (a|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve) minutes?, before they are loaded and run out/.exec(said);
    expect(m, said).not.toBeNull();
    const promised = ["a", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"].indexOf(m![1]!) || 1;
    let out = "";
    for (let i = 0; i < 40 && !/bow chasers are run out/.test(out); i++) out += say(s, "wait 0.5");
    expect(out).toMatch(/bow chasers are run out/);
    expect(Math.abs((w.t - t0) / 60 - promised)).toBeLessThanOrEqual(1);
  });

  it("at quarters with the chasers shifted forward, the shot is fired from the bow", () => {
    const s = play(), w = s.clock.world;
    say(s, "hoist our colours");
    say(s, "beat to quarters");
    say(s, "wait 4");
    say(s, "wait 4");
    expect(say(s, "shift the bow chasers forward")).toMatch(/Shift the bow chasers, aye aye, sir/);
    say(s, "wait 4");
    ahead(w, 500);
    expect(say(s, "fire a warning shot at the Marie-Jeanne")).toMatch(/A shot across her bows, aye aye, sir/);
    const fired = say(s, "wait 2");
    expect(w.ships.find((v) => v.id === "marie-jeanne")).toBeDefined();
    expect(fired).not.toMatch(/no longer bears/);
  });
});
