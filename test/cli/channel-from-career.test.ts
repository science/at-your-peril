/** The pilot's channel played from the career (docs/design/the-night-joined.md, J2), for a career with that night: how it is begun, and what is written when it is over. */
import { onTheLine } from "../../src/coast/pilots-bay.ts";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { careerAtService } from "../../src/cli/career.ts";
import { flowLine, openCareer } from "../../src/cli/career-flow.ts";
import { channelNight } from "../../src/cli/channel-night.ts";
import { startLevel } from "../../src/cli/game.ts";
import { careerStore } from "../../src/cli/saves.ts";
import { execute } from "../../src/cli/session.ts";
import { soldiersOf } from "../../src/orders/ferry.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { landingEnded, ORDINARY_NIGHT, pickupEnded, raidEnded, weekDone } from "../../src/exercise/service.ts";
import { newCareer, type Career, type Service } from "../../src/exercise/career.ts";
import { HURT } from "../../src/exercise/royalists.ts";

function career(service: Partial<Service> = {}): { dir: string; load: () => Career } {
  const dir = mkdtempSync(join(tmpdir(), "ayp-channel-")), store = careerStore("hale", dir);
  store.save({ ...newCareer("Thomas Hale"), path: ["a-particular-service"], service: { channel: true, pilot: "smuggler", berth: "cabin", nephew: "put-off", told: "some", ...service } });
  return { dir, load: () => store.load()! };
}
function night(dir: string) {
  const r = startLevel("pilots-channel", { seed: 6, autoPause: "off", station: null, save: "hale", replay: null, dir, service: true });
  if ("error" in r) throw new Error(r.error); return r;
}
/** The four put ashore, and so many of the soldiers aboard, the hurt before the others. */
function landed(s: ReturnType<typeof night>["session"], men: number): void {
  const w = s.clock.world; w.service!.ended = "landed"; w.shoreParties!.find((p) => p.kind === "passengers")!.where = "ashore"; brought(w, men);
}
function brought(w: World, men: number): void { const f = soldiersOf(w)!.ferried!; f.aboard = men; f.hurtAboard = Math.min(men, HURT); }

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
    brought(r.session.clock.world, 134); execute(r.session, "stand out to sea"); expect(r.session.dayEnded).toBe(true);
    expect(r.career!.quit()).toBe("written"); expect(c.load().service).toMatchObject({ part: "week", week: { royalists: { came: 14, hurt: 120 } } }); expect(c.load().service!.week!.alarmed).toBeUndefined();
    expect(openCareer(careerStore("hale", c.dir)).lines.join(" ")).toMatch(/a hundred and thirty-four men in her who are not her own/);
  });
  it("M. de Kergoat, who went back for the rest of them, is left in France if she sails before he is off; off in the last boat, or never gone back, he is not (the user, 2027-01-01)", () => {
    const over = (men: number, leader: "aboard" | "ashore", where: "ashore" | "ship") => { const c = career(), r = night(c.dir), w = r.session.clock.world; landed(r.session, men); Object.assign(soldiersOf(w)!, { where }); soldiersOf(w)!.ferried!.leader = leader; r.session.dayEnded = true; r.career!.quit(); return c.load().service!.week!.royalists!; };
    expect(over(143, "ashore", "ashore")).toMatchObject({ came: 23, leader: "ashore" }); expect(over(143, "aboard", "ashore")).not.toHaveProperty("leader"); expect(over(180, "ashore", "ship")).not.toHaveProperty("leader");
  });
  it("on the sand at daybreak and away, or with nobody brought off, the career goes on to the week, and is told so (the user, 2026-12-30)", () => {
    const seen = career(), a = night(seen.dir); landed(a.session, 54); a.session.clock.world.channel!.seen = true; execute(a.session, "wait 1"); execute(a.session, "stand out to sea"); expect(a.career!.quit()).toBe("written");
    expect(seen.load().service!.week!.alarmed).toBe(true); expect(openCareer(careerStore("hale", seen.dir)).lines.join(" ")).toMatch(/By ten in the forenoon of the 29th/);
    const none = career(), b = night(none.dir); landed(b.session, 0); execute(b.session, "wait 1"); const said = execute(b.session, "stand out to sea").join(" "); expect(said).toMatch(/none of the royalists brought off/); expect(said).not.toMatch(/failed/);
    expect(b.career!.quit()).toBe("written"); expect(none.load().service).toMatchObject({ part: "week", week: { royalists: { came: 0 } } });
    const week = openCareer(careerStore("hale", none.dir)).lines.join(" "); expect(week).toMatch(/FROM THE BEACH TO JERSEY.*nobody in her but her own people/s); expect(week).not.toMatch(/failed|Play it again|skip/i);
  });
  it("quit before the four are landed, the career waits at it; given up, the service has failed, and may be played again or skipped", () => {
    const c = career(), r = night(c.dir); expect(r.career!.quit()).toBe("not-counted"); expect(c.load().missions["a-particular-service"]?.attempts ?? 0).toBe(0);
    const again = night(c.dir); execute(again.session, "call off the landing"); execute(again.session, "yes"); expect(again.session.dayEnded).toBe(true); expect(again.career!.quit()).toBe("written"); expect(c.load().missions["a-particular-service"]?.attempts).toBe(1);
    const said = openCareer(careerStore("hale", c.dir)).lines.join(" "); expect(said).toMatch(/hundred and eighty men, the hurt and the sound/); expect(said).toMatch(/failed/); expect(said).toMatch(/Play it again/); expect(said).not.toMatch(/three nights|tomorrow/);
  });
  it("the ship lost, the career is over, and he is told how; the night may be played again from the 28th, or that night alone passed over (the user, 2026-12-30)", () => {
    for (const choice of ["1", "2"]) {
      const c = career(), r = night(c.dir), w = r.session.clock.world; landed(r.session, 54); w.channel!.night = { low: w.t, high: w.t, lost: "daylight" }; r.session.dayEnded = true;
      expect(r.career!.quit()).toBe("written"); expect(c.load().ended).toMatch(/dismissed/);
      const f = openCareer(careerStore("hale", c.dir)), said = f.lines.join(" ").replace(/\s+/g, " ");
      expect(said).toMatch(/court martial.*sword.*Your career has ended: you were dismissed the service.*Play the night again, from the afternoon of the 28th.*Skip that night.*Begin a new career/); expect(said).not.toMatch(/Play the day|par letter/);
      const on = flowLine(f.flow, choice); expect(c.load().ended).toBeUndefined(); expect(c.load().missions["a-particular-service"]!.attempts).toBe(1);
      if (choice === "1") expect(on.then).toEqual({ level: "pilots-channel", service: true }); else expect(c.load().service).toMatchObject({ part: "week", jersey: "passage", week: { royalists: { came: ORDINARY_NIGHT - HURT, hurt: HURT } } });
    }
  });
  it("the four landed and nobody brought off, she still goes to Gorey, and it is told there that none came (the-wounded-first.md)", () => {
    const c = career(), r = night(c.dir), w = r.session.clock.world; w.shoreParties!.find((p) => p.kind === "passengers")!.where = "ashore"; w.service!.ended = "landed"; r.session.dayEnded = true;
    expect(channelNight(r.session)).toMatchObject({ landed: true, brought: 0, hurt: 0 }); expect(r.career!.quit()).toBe("written");
    expect(c.load().service).toMatchObject({ part: "week", jersey: "passage", week: { gorey: true, royalists: { came: 0, hurt: 0, left: 180 } } });
  });
  it("her bottom stove in on that shore, she is lost, whether or not he plays the night out", () => {
    const c = career(), r = night(c.dir), v = ours(r.session.clock.world); landed(r.session, 54); expect(channelNight(r.session)).toMatchObject({ landed: true });
    v.bilged = 1; expect(channelNight(r.session)).toMatchObject({ lost: true }); r.career!.quit(); expect(c.load().ended).toMatch(/dismissed/);
  });
  it("a career ended at the pickup or in the week goes back to that night or day, and the skip there ends the mission", () => {
    const start = structuredClone(career().load()), w = landingEnded({ ...start, service: { ...start.service!, channel: undefined } } as Career, "landed", 3), store = careerStore("hale", mkdtempSync(join(tmpdir(), "ayp-")));
    const bilged = { rock: true, floats: false, seen: true, bilged: true }, raid: Career = { ...w, service: { ...w.service!, pending: { choice: { kind: "raid", district: "erquy", battery: "erquy" }, night: true } } }, pickup: Career = { ...w, service: { ...w.service!, part: "pickup" } };
    for (const [c, again] of [[raidEnded(raid, null, bilged), "raid-night"], [pickupEnded(pickup, "taken-off", bilged), "pickup"]] as const) for (const choice of ["1", "2"]) {
      store.save(c); const f = openCareer(store), said = f.lines.join(" ").replace(/\s+/g, " ");
      expect(said).toMatch(/Your career has ended.*Play that (day|night) again, from where it began.*the whole of it will count as par/); expect(said).not.toMatch(/28th|Skip the landing/);
      let on = flowLine(f.flow, choice); if (choice === "1" && again === "raid-night") on = flowLine(f.flow, "1");
      if (choice === "1") expect(on.then).toMatchObject({ level: again }); else expect(store.load()!.missions["a-particular-service"]).toMatchObject({ skipped: true });
      expect(store.load()!.ended).toBeUndefined();
    }
  });
  it("lost once and then played again and the four landed, the career goes on to the week, and after it to the pickup", () => {
    const c = career(), lost = night(c.dir); execute(lost.session, "call off the landing"); execute(lost.session, "yes"); lost.career!.quit(); expect(c.load().missions["a-particular-service"]!.attempts).toBe(1);
    const r = night(c.dir); landed(r.session, 54); execute(r.session, "wait 1"); execute(r.session, "stand out to sea"); r.career!.quit(); expect(c.load().service!.part).toBe("week");
    const week = openCareer(careerStore("hale", c.dir)); expect(week.lines.join(" ")).not.toMatch(/not yet done/); expect(week.then).not.toEqual({ level: "pilots-channel", service: true });
    // The week done, the pickup's first night is told of as for anybody; left ashore on its last, he may play it again or skip.
    const store = careerStore("hale", c.dir), pickup = weekDone(c.load()); store.save(pickup);
    const first = openCareer(store); expect(first.lines.join(" ")).not.toMatch(/not yet done/); expect(first.then).toEqual({ level: "pickup-bay", service: true });
    let at = pickup; for (let i = 0; i < 4; i++) at = pickupEnded(at, "refused"); store.save(at);
    expect(openCareer(store).lines.join(" ")).toMatch(/not yet done.*Play it again/); store.save(pickupEnded(at, "refused"));
    expect(openCareer(store).then).toEqual({ level: "pickup-bay", service: true });
  });
  it("lost and then skipped, that night alone is passed over as an ordinary good one: the week is his to play, and the pickup, and what they come to is what counts (the user, 2026-12-30)", () => {
    const c = career(), lost = night(c.dir); execute(lost.session, "call off the landing"); execute(lost.session, "yes"); lost.career!.quit();
    const { flow, lines } = openCareer(careerStore("hale", c.dir)), said = lines.join(" ").replace(/\s+/g, " ");
    expect(said).toMatch(/2\. Skip that night, and no more of the mission/); expect(said).toMatch(/week .*and the pickup .*yours to play/); expect(said).not.toMatch(/par letter/);
    const r = flowLine(flow, "2"), now = c.load(), m = now.missions["a-particular-service"]!, told = r.lines.join(" ").replace(/\s+/g, " ");
    expect(m).toEqual({ attempts: 1, honest: true }); expect(now.path[0]).toBe("a-particular-service"); expect(now.letters).toHaveLength(0);
    expect(now.service).toMatchObject({ part: "week", landed: "landed", landingNight: 28, week: { day: 1, killed: 0, wounded: 0, royalists: { came: ORDINARY_NIGHT - HURT, fit: ORDINARY_NIGHT - HURT, hurt: HURT } } });
    expect(told).toMatch(/passed over/); expect(told).toMatch(/a hundred and fifty men off the beach, a hundred and twenty of them hurt/); expect(told).toMatch(/FROM THE BEACH TO JERSEY/); expect(flow.stage.kind).toBe("scene");
    // The passage and the day at Jersey, and then the week, in the same sitting; the path stands where it is until the mission is over.
    for (let i = 0; i < 7; i++) flowLine(flow, "1"); expect(flow.stage.kind).toBe("week"); expect(c.load().path[0]).toBe("a-particular-service"); expect(c.load().service!.jersey).toBe("sailed");
    // The hurt brought off are what was asked, and an idle week after them is only enough (esteem.ts; the user, 2026-12-30); a battery is wanted for the mission to be approved.
    expect(pickupEnded(weekDone(now), "taken-off").missions["a-particular-service"]!.outcome).toBe("adequate");
    const done = structuredClone(now); done.service!.week!.targets.brehat = "destroyed"; done.service!.week!.targets.roselier = "destroyed"; expect(pickupEnded(weekDone(done), "taken-off").missions["a-particular-service"]!.outcome).toBe("approved");
  });
  it("so is the older landing, when its three nights are gone", () => {
    const c = career({ channel: undefined, landingNight: 30 } as never), store = careerStore("hale", c.dir); store.save(landingEnded(c.load(), "not-landed", 1));
    const { flow, lines } = openCareer(store); expect(lines.join(" ").replace(/\s+/g, " ")).toMatch(/2\. Skip the landing, and no more of the mission/);
    flowLine(flow, "2"); expect(c.load().service).toMatchObject({ part: "week", landed: "landed", landingNight: 28 }); expect(c.load().service!.week!.royalists).toBeUndefined(); expect(c.load().missions["a-particular-service"]!.outcome).toBeUndefined();
  });
  it("the pickup lost and skipped is the end of the mission, and he is told so", () => {
    const c = career(), store = careerStore("hale", c.dir); let at = weekDone({ ...c.load(), service: { ...c.load().service, part: "week" } }); for (let i = 0; i < 4; i++) at = pickupEnded(at, "refused"); store.save(at);
    const { flow, lines } = openCareer(store), said = lines.join(" ").replace(/\s+/g, " "); expect(said).toMatch(/2\. Skip the pickup, and end the mission: the whole of it will count as par, whatever you did in the week/); expect(said).not.toMatch(/par letter/);
    flowLine(flow, "2"); expect(c.load().missions["a-particular-service"]!.outcome).toBe("skipped");
  });
  it("left with her shut in among the sands, the night is not over, and nothing is written of it yet", () => {
    const s = night(career().dir).session, w = s.clock.world; landed(s, 80); Object.assign(ours(w).ship, onTheLine(0)); w.t = 12 * 3600;
    expect(channelNight(s)).toBeNull();
  });
  it("kept inside over low water, and out again with the morning's tide before it is light, she is late, and has not been seen", () => {
    const s = night(career().dir).session, w = s.clock.world; landed(s, 80); w.channel!.night = { low: 16 * 3600, high: 22 * 3600 }; w.t = 15 * 3600; Object.assign(ours(w).ship, onTheLine(-3000)); delete ours(w).ship.aground;
    expect(channelNight(s)).not.toHaveProperty("late"); w.t = 21.5 * 3600; expect(channelNight(s)).toMatchObject({ landed: true, late: true }); expect(channelNight(s)).not.toHaveProperty("seen");
  });
});

it("a career for trying it may be made to have that night", () => { expect(careerAtService("James Darrow", { channel: true }).service?.channel).toBe(true); expect(careerAtService("James Darrow").service?.channel).toBeUndefined(); });
