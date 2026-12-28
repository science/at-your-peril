/** Promises kept and broken (T214, E5; plot-hooks.md, H3): the captain's word to Mr Ashby at the inn, and the marines that Sir Edmund lent and wanted back. */
import { describe, expect, it } from "vitest";
import { inspectLog } from "../../src/cli/career.ts";
import { BOOKS } from "../../src/exercise/books/index.ts";
import { acquaintance, migrateCareer, newCareer, type Career } from "../../src/exercise/career.ts";
import { because, faultsIn, knownTo, type CareerEvent } from "../../src/exercise/career-log.ts";
import { followedBy } from "../../src/exercise/following.ts";
import { innOpened, innWritten } from "../../src/exercise/inn.ts";
import { SCENES } from "../../src/exercise/interlude.ts";
import { beginIn, careerAfter, say, sayingsOf } from "../../src/exercise/lightbox.ts";
import type { Outcome } from "../../src/exercise/missions.ts";
import { MARINES_LENT, owed, promised, type Promised } from "../../src/exercise/promises.ts";
import { pickupEnded, raidEnded, serviceFailed } from "../../src/exercise/service.ts";
import { recordOutcome } from "../../src/exercise/standing.ts";
import { saying, type Talk } from "../../src/exercise/talk.ts";
import type { TalkReading } from "../../src/exercise/talk-words.ts";
import { createWeek } from "../../src/exercise/week.ts";

const home = (o: Outcome = "gazetted"): Career => recordOutcome(newCareer("Thomas Hale"), "first-command", o, {});
const read = (act: TalkReading["act"], push: TalkReading["push"] = "none", about: TalkReading["about"] = "offer"): TalkReading => ({ act, push, about });
const YES = read("promises", "flag"), PRAISE = read("praises", "none", "letter"), REFUSED = read("orders", "stay"), ASKED = read("asks-to-stay", "stay", "ship"), SLOOP = read("promises", "step", "ready");
/** The inn with these things said, and the last of them over again until it ends. */
function inn(c: Career, ...said: TalkReading[]): Career {
  let t: Talk = innOpened(c);
  for (let i = 0; !t.end; i++) t = saying(t, said[Math.min(i, said.length - 1)]!, `Said ${i}.`);
  return innWritten({ ...c, talk: t });
}
/** The visit to Sir Edmund, with these acts wherever they are offered and the first thing otherwise. */
function visit(c: Career, ...acts: string[]): Career {
  let p = beginIn(BOOKS.flagship!, c);
  while (!p.end) p = say(p, Math.max(0, sayingsOf(p).findIndex((s) => acts.includes(s.act))) + 1);
  return careerAfter(p, c);
}
const all = (c: Career, kind: string): CareerEvent[] => c.log.events.filter((e) => e.kind === kind);
const the = (c: Career, what: Promised) => promised(c, what)!;
const regard = (c: Career, who = "carrow") => acquaintance(c, who)!.regard;

describe("the captain's word to Mr Ashby", () => {
  it("is an event when it is given: whom it is owed, what, and by when; and he knows of it", () => {
    const c = inn(home(), PRAISE, YES);
    expect(c.ashby).toBe("flag");
    expect(all(c, "promised")).toMatchObject([{ when: "inn", who: ["first-lieutenant"], facts: { what: "recommendation", by: "flagship" } }]);
    expect(knownTo(c, "first-lieutenant").map((k) => k.event.kind)).toContain("promised");
    expect(owed(c).map((e) => e.facts!.what)).toEqual(["recommendation"]);
  });
  it("is kept when Sir Edmund hears it, in an event that points back at it, and is owed no longer", () => {
    for (const act of ["recommends", "vouches"]) {
      const c = visit(inn(home(), PRAISE, YES), act), p = the(c, "recommendation");
      expect(all(c, "promise-kept")).toMatchObject([{ when: "flagship", of: p.id, who: ["first-lieutenant"], facts: { what: "recommendation" } }]);
      expect(knownTo(c, "first-lieutenant").some((k) => k.event.kind === "promise-kept")).toBe(true);
      // Only he who says that he gave his word tells Sir Edmund so.
      expect(knownTo(c, "carrow").some((k) => k.event.id === p.id)).toBe(act === "vouches");
      expect(owed(c).filter((e) => e.facts!.what === "recommendation")).toEqual([]); expect(faultsIn(c)).toEqual([]);
    }
  });
  it("is not written for a captain who gave none, nor when he chose to stay and did not want it", () => {
    for (const c of [inn(home(), PRAISE, REFUSED), inn(home(), PRAISE, ASKED), inn(home(), PRAISE, read("asks", "none", "leaning"), read("weighs"), read("frees"))]) { expect(c.ashby, "how it ended").not.toBe("flag"); expect(all(c, "promised")).toEqual([]); }
  });
  it("is broken, if it was given and he had to go to another man, by a captain who says that he had not mentioned it; and nobody tells him so", () => {
    // Blamed in the letter, promised, and then asked to stay after all: he says nothing, and finds the place another way.
    const slipped = inn({ ...home(), firstLetter: { reading: { manner: "plain", credit: "people", fault: "owned", dead: "form", asked: "nothing", praised: [], scolded: ["first-lieutenant"], length: 90 }, printed: "whole" } }, read("asks", "none", "offer"), YES, ASKED);
    expect(slipped.ashby).toBe("slips");
    const c = visit(slipped, "spares"), p = the(c, "recommendation");
    expect(all(c, "promise-broken")).toMatchObject([{ of: p.id }]);
    expect(knownTo(c, "first-lieutenant").some((k) => k.event.kind === "promise-broken")).toBe(false);
    expect(all(visit(slipped, "belated"), "promise-kept")).toHaveLength(1);
  });
  it("goes with him when he leaves the ship, and is not owed to the man who has his post", () => {
    const c = followedBy(visit(inn(home(), PRAISE, YES), "recommends"), "up");
    expect(the(c, "recommendation").who).toEqual(["ashby"]); expect(all(c, "promise-kept")[0]!.who).toEqual(["ashby"]);
    expect(knownTo(c, "ashby").some((k) => k.event.kind === "promise-kept")).toBe(true); expect(knownTo(c, "first-lieutenant").some((k) => k.event.kind === "promise-kept")).toBe(false);
  });
});

describe("the captain's word to put the letter right", () => {
  const blamed = (): Career => ({ ...home(), firstLetter: { reading: { manner: "plain", credit: "none", fault: "clear", dead: "form", asked: "nothing", praised: [], scolded: ["first-lieutenant"], length: 90 }, printed: "whole" } });
  const RIGHT = read("promises", "none", "letter");
  it("is written when he gives it, caught out over the letter or at any other time, and beside his word for the place", () => {
    expect(all(inn(blamed(), read("praises", "none", "ship"), RIGHT, YES), "promised").map((e) => e.facts!.what)).toEqual(["recommendation", "amends"]);
    expect(all(inn(blamed(), RIGHT, YES), "promised").map((e) => e.facts!.what)).toEqual(["recommendation", "amends"]);
    expect(the(inn(blamed(), RIGHT, REFUSED), "amends")).toMatchObject({ when: "inn", who: ["first-lieutenant"], facts: { by: "flagship" } });
  });
  it("is not written for a captain who only owned it, or took it back, or whose letter had thanked him", () => {
    expect(promised(inn(blamed(), read("praises", "none", "ship"), read("owns", "none", "letter"), YES), "amends")).toBeUndefined();
    expect(promised(inn(blamed(), RIGHT, read("takes-back", "none", "letter"), YES), "amends")).toBeUndefined();
    expect(promised(inn({ ...home(), firstLetter: { ...blamed().firstLetter!, reading: { ...blamed().firstLetter!.reading, scolded: [], credit: "officers", praised: ["first-lieutenant"] } } }, RIGHT, YES), "amends")).toBeUndefined();
  });
});

describe("a sloop promised to him, in the captain's own words", () => {
  it("is owed with no day named, and waits when he goes to the Mediterranean", () => {
    const c = visit(inn(home(), PRAISE, SLOOP, YES), "recommends", "nothing");
    expect(the(c, "sloop").facts).toEqual({ what: "sloop", by: "no day named" });
    expect(owed(c).map((e) => e.facts!.what)).toEqual(["sloop"]);
  });
  it("is kept by the captain who tells Sir Edmund that he is fit for one", () => {
    const c = inn(home(), PRAISE, SLOOP, read("weighs"), read("frees")); expect(c.ashby).toBe("stay");
    expect(all(visit(c, "forward"), "promise-kept")).toMatchObject([{ of: the(c, "sloop").id }]);
    expect(owed(visit(c, "keeps", "nothing")).map((e) => e.facts!.what)).toEqual(["sloop"]);
  });
  it("is not held to a captain who took it back in the same talk", () => { expect(promised(inn(home(), PRAISE, SLOOP, read("takes-back", "none", "ready"), YES), "sloop")).toBeUndefined(); });
});

/** The flagship's marines lent, and the week come to, with a raid in hand. */
const lent = (): Career => { const c = visit(home("distinguished"), "ship", "reasons", "credits"); return { ...c, path: ["a-particular-service"], service: { part: "week", landed: "landed", week: createWeek(3) } }; };
const raided = (c: Career, killed: number, taken = 0, sergeant = false): Career => raidEnded({ ...c, service: { ...c.service, pending: { choice: { kind: "raid", district: "erquy", battery: "erquy" }, night: true } } }, {
  ended: "back", state: "destroyed", killed: killed + (sergeant ? 1 : 0), wounded: 0, missing: taken,
  lost: { officers: sergeant ? [{ role: "sergeant", fate: "killed" }] : [], marines: { killed, wounded: 2, taken }, seamen: { killed: 0, wounded: 0, taken: 0 } } });
const letter = (c: Career) => SCENES["carrow-answer"](c).beats[0]!.lines.join(" ").replace(/\s+/g, " ");

describe("the marines that Sir Edmund lent", () => {
  it("are promised back to him when he writes the order", () => {
    expect(all(lent(), "promised")).toMatchObject([{ when: "flagship", who: ["carrow"], facts: { what: "marines", by: "a-particular-service", lent: MARINES_LENT } }]);
    expect(all(visit(home("distinguished"), "nothing"), "promised")).toEqual([]);
  });
  it("brought back, all of them or all but a few, are a promise kept; and he asks for them, and knows how many there are", () => {
    for (const [lost, back, words] of [[0, 12, /every one of them/], [3, 9, /nine of them/]] as const) {
      const before = lent(), c = pickupEnded(raided(before, lost), "taken-off"), p = the(c, "marines");
      expect(all(c, "promise-kept")).toMatchObject([{ when: "a-particular-service", of: p.id, facts: { what: "marines", lent: 12, back } }]);
      expect(because(c, "carrow").some((x) => x.event.kind === "promise-kept")).toBe(false);
      expect(letter(c)).toMatch(words); expect(knownTo(c, "carrow").some((k) => k.event.kind === "promise-kept")).toBe(true); expect(owed(c)).toEqual([]); expect(faultsIn(c)).toEqual([]);
    }
  });
  it("lost by the half are a promise broken, and what they always cost with him is laid to that, once", () => {
    for (const [killed, taken, cost] of [[6, 0, -1], [10, 2, -2]] as const) {
      const before = lent(), week = raided(before, killed, taken), c = pickupEnded(week, "taken-off");
      expect(regard(week)).toBe(regard(before));
      expect(because(c, "carrow").filter((x) => x.event.kind === "promise-broken" || x.event.kind === "men-lost-ashore")).toMatchObject([{ by: cost, event: { kind: "promise-broken", of: the(c, "marines").id, facts: { back: 12 - killed - taken } } }]);
      expect(faultsIn(c)).toEqual([]);
    }
    expect(letter(pickupEnded(raided(lent(), 10, 2), "taken-off"))).toMatch(/not one of them/);
  });
  it("count their sergeant among them", () => { expect(all(pickupEnded(raided(lent(), 5, 0, true), "taken-off"), "promise-broken")).toMatchObject([{ facts: { back: 6 } }]); });
  it("come back all of them from a service that failed, and he asks for them there too", () => {
    const c = serviceFailed(lent());
    expect(all(c, "promise-kept")).toMatchObject([{ facts: { back: 12 } }]);
    expect(SCENES["gold-lost"](c).beats.flatMap((b) => b.lines).join(" ").replace(/\s+/g, " ")).toMatch(/marines/);
  });
  it("are not spoken of to a captain who had none, nor in a career begun before promises were kept", () => {
    const none = { ...visit(home("distinguished"), "nothing"), path: ["a-particular-service" as const], service: { part: "week" as const, landed: "landed" as const, week: createWeek(3) } };
    expect(letter(pickupEnded(none, "taken-off"))).not.toMatch(/marines/);
    const old = lent(); old.log.events = old.log.events.map((e) => (e.kind === "promised" ? { ...e, kind: "talk", facts: {} } : e));
    const c = pickupEnded(raided(migrateCareer(JSON.parse(JSON.stringify(old))), 12), "taken-off");
    expect(because(c, "carrow").some((x) => x.event.kind === "men-lost-ashore" && x.by === -2)).toBe(true);
    expect(letter(c)).not.toMatch(/marines/); expect([...all(c, "promise-kept"), ...all(c, "promise-broken")]).toEqual([]); expect(faultsIn(c)).toEqual([]);
  });
});

describe("career.ts log", () => {
  it("prints a promise, what became of it, and what is still owed", () => {
    const c = lent(), open = inspectLog(c).join("\n"), p = the(c, "marines").id;
    expect(open).toMatch(new RegExp(`${p} +flagship: promised \\(what marines, by a-particular-service, lent 12\\), with carrow`)); expect(open).toMatch(/Owed: to Admiral Sir Edmund Carrow \(carrow\), marines, by a-particular-service/);
    const done = inspectLog(pickupEnded(raided(c, 7), "taken-off"), "carrow").join("\n");
    expect(done).toMatch(new RegExp(`promise-broken of ${p} \\(what marines, lent 12, back 5\\)[^\\n]*\\n[^\\n]*-1`)); expect(done).not.toMatch(/Owed:/);
  });
});
