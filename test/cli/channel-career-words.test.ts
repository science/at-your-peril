/** What a newcomer met who played the pilot's channel from the career (docs/review/mission-2-whole.md): the pilot not left behind by a "yes", and the officers by the names the career has for them. */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { channelNight } from "../../src/cli/channel-night.ts";
import { startLevel } from "../../src/cli/game.ts";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { careerAtService } from "../../src/cli/career.ts";
import { careerStore } from "../../src/cli/saves.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { newCareer, PELICAN_PEOPLE } from "../../src/exercise/career.ts";
import { channelNightEnded } from "../../src/exercise/service.ts";
import { companyOf } from "../../src/exercise/council-facts.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { nightOnSandWords } from "../../src/present/sand-words.ts";
import { nightOutWords } from "../../src/present/night-out-words.ts";
import { describeOrder, sailsSet } from "../../src/present/view.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => pilotsLevel(1));
const say = (s: Session, line: string) => execute(s, line).join("\n");

/** Over the bar in the dark with topsails set, the four ashore and the pilot pulling after her in the jolly boat. */
function overTheBar(u = 2): World {
  const w = start(), me = ours(w);
  Object.assign(me.ship, onTheLine(-2300), { heading: PILOTS_LINE + 180, u, v: 0 });
  w.t = (19 - 8) * 3600; me.lights = "darkened";
  w.shoreParties!.find((p) => p.kind === "passengers")!.where = "ashore"; w.service!.ended = "landed";
  w.channel!.guide = { stage: "coming", want: "lie", ...onTheLine(-2000) };
  return w;
}
const session = (w: World) => createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });

/** The Pelican's people with Mr Lisle moved up, as when Mr Ashby has gone. */
const moved = PELICAN_PEOPLE.filter((p) => p.role !== "first-lieutenant" && p.role !== "second-lieutenant").map(({ role, name, short }) => ({ role, name, short }))
  .concat({ role: "first-lieutenant", name: "Mr Henry Lisle", short: "Mr Lisle" }, { role: "second-lieutenant", name: "Mr William Sayle", short: "Mr Sayle" });

describe("the pilot pulling after her", () => {
  it("next has him heave to for the boat, and does not say that there is nothing to wait for", () => {
    const s = session(overTheBar()), said = say(s, "next");
    expect(said).toMatch(/Shall we heave to for her\?/);
    expect(said).not.toMatch(/nothing here to wait for/);
  });
  it("and hove to, next waits until she is alongside", () => {
    const s = session(overTheBar());
    say(s, "heave to"); let said = "";
    for (let i = 0; i < 6 && s.clock.world.channel!.guide!.stage !== "alongside"; i++) said += say(s, "next");
    expect(said).not.toMatch(/nothing here to wait for|Run on until something/);
    expect(said).toMatch(/jolly boat's alongside/i);
    expect(s.dayEnded).toBeFalsy();
  }, 60_000);
});

describe("the pilot left behind", () => {
  it("is not at the council in the week, and the morning says where he is", () => {
    const w = overTheBar(), s = session(w); s.dayEnded = true;
    const night = channelNight(s)!; expect(night.pilotLeft).toBe(true);
    const c = channelNightEnded({ ...newCareer("Thomas Hale"), service: { channel: true, pilot: "smuggler" } }, night, 6);
    expect(companyOf(c, c.service!.week!).sitters.map((x) => x.name)).not.toContain("Renouf");
    expect(c.service!.evening).toMatch(/Renouf/);
  });
  it("picked up, he is", () => {
    const w = overTheBar(), s = session(w); s.dayEnded = true; w.channel!.guide!.stage = "alongside";
    const c = channelNightEnded({ ...newCareer("Thomas Hale"), service: { channel: true, pilot: "smuggler" } }, channelNight(s)!, 6);
    expect(companyOf(c, c.service!.week!).sitters.map((x) => x.name)).toContain("Renouf"); expect(c.service!.evening).toBeUndefined();
  });
});

describe("the officers by their names", () => {
  it("the first lieutenant of the career is given the course as the land goes out of sight, and has the guns lashed on the sand", () => {
    const w = overTheBar(); w.people = moved;
    expect(nightOutWords(w).join(" ")).toMatch(/You give Mr Lisle a course/);
    const m = { over: 0, low: 0, down: 0, off: null, means: [] } as unknown as Parameters<typeof nightOnSandWords>[0];
    const told = nightOnSandWords(m, { sand: true, aboard: false, men: { all: 120, aboard: 60, boats: 0 }, first: "Mr Lisle" }).join(" ");
    expect(told).toMatch(/Mr Lisle has the topgallant masts struck/); expect(told).not.toMatch(/Ashby/);
  });
});

describe("small words", () => {
  it("the anchor offered in the pool is the anchor, and one named is named", () => {
    const o = (anchor?: string) => describeOrder({ kind: "anchor", deck: { kind: "anchor", what: "let-go", ...(anchor ? { anchor } : {}) } } as never);
    expect(o()).toBe("let go the anchor"); expect(o("small-bower")).toBe("let go the small bower");
  });
  it("one sail set is one sail", () => {
    const w = start(), me = ours(w); for (const x of Object.values(me.ship.sails)) Object.assign(x, { stage: "furled" });
    Object.assign(me.ship.sails[me.cls.sails.find((x) => /jib/.test(x.name))!.id]!, { stage: "set" });
    expect(sailsSet(w)).toBe("one sail set");
  });
  it("from the career the level is not said to be in no career", () => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-words-")), store = careerStore("hale", dir);
    store.save({ ...newCareer("Thomas Hale"), path: ["a-particular-service"], service: { channel: true, pilot: "smuggler", berth: "cabin", nephew: "put-off", told: "some" } });
    const r = startLevel("pilots-channel", { seed: 6, autoPause: "off", station: null, save: "hale", replay: null, dir, service: true });
    if ("error" in r) throw new Error(r.error);
    expect(r.lines.join("\n")).not.toMatch(/still being built|no career/);
  });
  it("the night given up, neither the career nor the level by itself speaks of another", () => {
    const over = (service: boolean) => {
      const dir = mkdtempSync(join(tmpdir(), "ayp-")); if (service) careerStore("hale", dir).save(careerAtService("Thomas Hale", { channel: true }));
      const r = startLevel("pilots-channel", { seed: 6, autoPause: "off", station: null, save: service ? "hale" : null, replay: null, dir, ...(service ? { service: true as const } : {}) });
      if ("error" in r) throw new Error(r.error); return say(r.session, "call off the landing") + say(r.session, "yes");
    };
    for (const service of [true, false]) { expect(over(service)).toMatch(/the service has failed\. Quit to leave it\.\)/); expect(over(service)).not.toMatch(/next night|begin the level again|tomorrow/); }
  });
});
