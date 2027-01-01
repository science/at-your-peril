/**
 * The friends shown one light, and left on the beach looking for a boat that did not come (T225; with no light at all they go home at nine, 2026-12-26, three-nights.test.ts; the user, 2026-12-25: "Leaving without signaling after ignoring the 1st LT's offer to signal might cause a problem with the Jersey captain and additional
 * difficulty that the shore party encounters (maybe the Chevalier is killed?)"): a patrol finds them, the beach is watched on the next night, and the count's nephew may be killed covering the landing.
 */
import { describe, expect, it } from "vitest";
import { landingLevel, pickupLevel } from "../../src/cli/landing-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { coveNightOf, newCareer, type Career } from "../../src/exercise/career.ts";
import { landingEnded, SERVICE } from "../../src/exercise/service.ts";
import { carrowLetter, serviceClose } from "../../src/exercise/service-close.ts";
import { MET_UNANNOUNCED } from "../../src/orders/landing.ts";
import { ours } from "../../src/orders/world.ts";

const jersey = (): Career => ({ ...newCareer("Thomas Darrow"), service: { landingNight: 28 }, ashore: ["dauvergne", "kerhallec", "armand", "le-moal", "corlay"].map((id) => ({ id, name: id, regard: 0 })) as unknown as Career["ashore"] });
const regard = (c: Career) => c.ashore.find((p) => p.id === "dauvergne")!.regard;

describe("the 28th, the friends left looking for a boat", () => {
  it("the next night's beach is watched, and the morning tells only what was seen from the ship", () => {
    const c = landingEnded(jersey(), "refused", 1, null, { unsignalled: true });
    expect(c.service).toMatchObject({ landingNight: 29, unsignalled: true }); expect(coveNightOf(c)).toEqual({ watched: true, again: true });
    expect(c.service!.evening).toMatch(/one light, sir, and they waited for the boat\. .*lanterns come along the top of the beach.*heard a musket/);
    expect(c.log.events.at(-1)).toMatchObject({ kind: "friends-left-waiting" });
    expect(c.missions[SERVICE]?.outcome).toBeUndefined(); expect(regard(c)).toBe(-2);
  });

  it("told tomorrow, nothing of the kind", () => {
    const c = landingEnded(jersey(), "refused", 1, null, {}); expect(coveNightOf(c)).toEqual({ again: true }); expect(c.service!.unsignalled).toBeUndefined(); expect(regard(c)).toBe(regard(jersey()));
  });

  it("by daylight with one light shown them and no boat sent, it is the same as leaving them", () => {
    const w = landingLevel(1, 28, "flood", { rough: true }), s = createSession(w, { scenario: "landing", seed: 1, autoPause: "off" });
    w.lanterns![0]!.watch = { group: 1, seen: 3, lit: false, told: true, reported: 3 }; Object.assign(w.lanterns![0]!, { answer: 1, answered: w.t }); w.officers.enabled = false; w.service!.dark = true; ours(w).ship.y += 6000;
    w.t = 24 * 3600 - 600; w.sky = undefined; execute(s, "wait 1");
    expect(w.service).toMatchObject({ ended: "not-landed", unsignalled: true });
  });
});

describe("the 29th, the beach watched", () => {
  /** The party put ashore at once at a seed, the boat back; what the captain is told. */
  const land = (seed: number) => {
    const w = landingLevel(seed, 29, "flood", { watched: true }), s = createSession(w, { scenario: "landing", seed, autoPause: "off" });
    w.t = w.lanterns![0]!.from + 60; w.sky = undefined; ours(w).ship.y = 1500; ours(w).ship.x = 0; Object.assign(w.reckoned!, { x: 0, y: 1500 }); w.service!.surfTold = true; w.service!.risked = true; w.service!.lightAsked = true;
    let said = execute(s, "darken ship").join("\n") + execute(s, "heave to").join("\n") + execute(s, "send the cutter in with the passengers").join("\n");
    for (let i = 0; i < 40 && !w.service!.ended; i++) said += execute(s, w.officers.inquiry ? "no" : "wait 5").join("\n");
    return { w, said };
  };

  // A night to a test: the six together ran over the suite's limit on a busy machine (2026-12-31).
  const SEEDS = [1, 2, 3, 4, 5, 6], played = new Map<number, ReturnType<typeof land>>();
  const night = (seed: number) => { const n = played.get(seed) ?? land(seed); played.set(seed, n); return n; };
  it.each(SEEDS)("at seed %i the soldiers go by, or they come down and the nephew is killed; the rest get away and the landing stands", (seed) => {
    const { w, said } = night(seed), party = w.shoreParties![0]!;
    expect(w.service!.ended, said).toBe("landed");
    if (w.service!.beach === "fight") {
      expect(said).toMatch(/Musketry on the beach, sir/); expect(said).toMatch(/saw him fall, sir, and he did not get up/); expect(said.indexOf("Musketry")).toBeLessThan(said.indexOf("saw him fall"));
      expect(party).toMatchObject({ count: 3 }); expect(party.names).not.toContain("his nephew");
    } else if (w.service!.beach === "passed") { expect(said).toMatch(/There were soldiers about/); expect(party.count).toBe(4); }
  });
  it("there are seeds of both", () => {
    const beaches = SEEDS.map((n) => night(n).w.service!.beach); expect(beaches).toContain("fight"); expect(beaches).toContain("passed");
    expect(MET_UNANNOUNCED).toBeGreaterThan(0);
  });

  it("on a beach not watched, no soldiers come", () => { const w = landingLevel(1); expect(w.service!.watched).toBeUndefined(); });
});

describe("the nephew dead", () => {
  const c = landingEnded(landingEnded(jersey(), "refused", 1, null, { unsignalled: true }), "landed", 1, null, { nephewKilled: true });

  it("three are to be taken off, and the career has it", () => {
    expect(c.service).toMatchObject({ nephewKilled: true, landed: "landed", part: "week" });
    expect(pickupLevel(1, 6, {}, coveNightOf({ ...c, service: { ...c.service, part: "pickup" } })!).shoreParties![0]).toMatchObject({ count: 3, names: ["the count", "the priest", "the young woman"] });
  });

  it("his uncle comes home without him, and Sir Edmund's letter says why", () => {
    const home = { ...c, service: { ...c.service, part: "pickup" }, missions: { ...c.missions, [SERVICE]: { ...c.missions[SERVICE], outcome: "approved" } } } as Career, words = JSON.stringify(serviceClose(home));
    expect(carrowLetter(home).lines.join(" ")).toMatch(/Of the four persons he put into your hands, three are returned to him\..*killed upon the beach on the 29th.*for a boat that was not sent/); expect(words).toMatch(/his nephew's hat/); expect(words).not.toMatch(/The chevalier (thanks|reminds|shakes|bows|has forgiven)/);
  });
});
