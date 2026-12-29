/** The pilot's channel played from the career (docs/design/the-night-joined.md, J2), for a career with that night: how it is begun, and what is written when it is over. */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { careerAtService } from "../../src/cli/career.ts";
import { openCareer } from "../../src/cli/career-flow.ts";
import { channelNight } from "../../src/cli/channel-night.ts";
import { startLevel } from "../../src/cli/game.ts";
import { careerStore } from "../../src/cli/saves.ts";
import { execute } from "../../src/cli/session.ts";
import { soldiersOf } from "../../src/orders/ferry.ts";
import { ours } from "../../src/orders/world.ts";
import { newCareer, type Career, type Service } from "../../src/exercise/career.ts";

function career(service: Partial<Service> = {}): { dir: string; load: () => Career } {
  const dir = mkdtempSync(join(tmpdir(), "ayp-channel-")), store = careerStore("hale", dir);
  store.save({ ...newCareer("Thomas Hale"), path: ["a-particular-service"], service: { channel: true, pilot: "smuggler", berth: "cabin", nephew: "put-off", told: "some", ...service } });
  return { dir, load: () => store.load()! };
}
function night(dir: string) {
  const r = startLevel("pilots-channel", { seed: 6, autoPause: "off", station: null, save: "hale", replay: null, dir, service: true });
  if ("error" in r) throw new Error(r.error); return r;
}
/** The four put ashore, and so many of the soldiers aboard. */
function landed(s: ReturnType<typeof night>["session"], men: number): void {
  const w = s.clock.world; w.service!.ended = "landed"; w.shoreParties!.find((p) => p.kind === "passengers")!.where = "ashore"; soldiersOf(w)!.ferried!.aboard = men;
}

describe("the night begun", () => {
  it("is the pilot's channel for a career that has it, on the one night that there is, whatever an older save has of others", () => {
    for (const kept of [{}, { landingNight: 29 as const, brought: 16 }]) {
      const c = career(kept), r = openCareer(careerStore("hale", c.dir)); expect(r.then).toEqual({ level: "pilots-channel", service: true });
      const w = night(c.dir).session.clock.world; expect(new Date(w.epoch!).getUTCDate()).toBe(28); expect(soldiersOf(w)!.ferried!.aboard).toBe(0);
    }
  });
});

describe("the night over", () => {
  it("nothing is written while the boats are still at work; when he stands out to sea, all that they brought is", () => {
    const c = career(), r = night(c.dir); landed(r.session, 32); execute(r.session, "wait 1"); expect(c.load().service!.part).toBeUndefined();
    soldiersOf(r.session.clock.world)!.ferried!.aboard = 54; execute(r.session, "stand out to sea"); expect(r.session.dayEnded).toBe(true);
    expect(r.career!.quit()).toBe("written"); expect(c.load().service).toMatchObject({ part: "week", week: { royalists: { came: 54 } } }); expect(c.load().service!.week!.alarmed).toBeUndefined();
    expect(openCareer(careerStore("hale", c.dir)).lines.join(" ")).toMatch(/M\. de Kergoat|royalists/);
  });
  it("quit before the four are landed, the career waits at it; given up, the service has failed, and may be played again or skipped", () => {
    const c = career(), r = night(c.dir); expect(r.career!.quit()).toBe("not-counted"); expect(c.load().missions["a-particular-service"]?.attempts ?? 0).toBe(0);
    const again = night(c.dir); execute(again.session, "call off the landing"); execute(again.session, "yes"); expect(again.session.dayEnded).toBe(true); expect(again.career!.quit()).toBe("written"); expect(c.load().missions["a-particular-service"]?.attempts).toBe(1);
    const said = openCareer(careerStore("hale", c.dir)).lines.join(" "); expect(said).toMatch(/hundred and twenty men/); expect(said).toMatch(/failed/); expect(said).toMatch(/Play it again/); expect(said).not.toMatch(/three nights|tomorrow/);
  });
  it("a night that ended with her on the sand has warned the coast, and one on which she could not be got off is played again", () => {
    const s = night(career().dir).session, w = s.clock.world; landed(s, 80); s.dayEnded = true; ours(w).ship.aground = { x: 0, y: 0 } as never;
    expect(channelNight(s, { off: 1 })).toEqual({ landed: true, brought: 80, seen: true }); expect(channelNight(s, { off: null })).toEqual({ landed: true, brought: 80, seen: true, fast: true });
  });
});

it("a career for trying it may be made to have that night", () => { expect(careerAtService("James Darrow", { channel: true }).service?.channel).toBe(true); expect(careerAtService("James Darrow").service?.channel).toBeUndefined(); });
