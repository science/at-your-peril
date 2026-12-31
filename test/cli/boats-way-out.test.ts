/**
 * The pilot's channel, the way out with the boats still working, and the night that is lost with its light answered (the lead's decisions by the user's rulings, 2026-12-30): everybody called
 * back, who is in a boat that is away, the four forgotten by nobody, and an end to the evening whenever the water leaves the beach with them aboard.
 */
import { describe, expect, it } from "vitest";
import type { Session } from "../../src/cli/session.ts";
import { boatOfficerOf } from "../../src/orders/boat-officer.ts";
import { boatInPlace } from "../../src/orders/boats.ts";
import { friendsGone } from "../../src/orders/lanterns.ts";
import { FINDINGS } from "../../src/orders/findings.ts";
import { noNearer } from "../../src/orders/officers.ts";
import { aimAbout } from "../../src/orders/kept.ts";
import { inquiryWords } from "../../src/present/text.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { ferryWords } from "../../src/present/service-answers.ts";
import { nightLostWords } from "../../src/present/night-out-words.ts";
import { keptWorld } from "../support/kept.ts";
import { at, bothOut, cutter, four, inPool, lightAnswered, say, sessionOf, soldiers, until } from "../support/pool.ts";

const from = (make: () => World): { s: Session; w: World } => { const w = make(); return { w, s: sessionOf(w) }; };
/** Both boats at it early, the friends met, and the first of the soldiers aboard. */
const working = keptWorld(() => { const { s, w } = bothOut(at(15, 45)); say(s, "send both boats in with nobody but their crews"); say(s, "yes"); until(s, () => (soldiers(w).ferried!.aboard ?? 0) > 16, 90); return w; });
/** Late, their light answered, and the four never sent. */
const late = keptWorld(() => { const { s, w } = bothOut(at(19, 10)); lightAnswered(w); say(s, "wait 1"); return w; });

describe("get everybody back", () => {
  it("is both boats recalled, and he says once how many are on the beach yet", () => {
    const { s, w } = from(working), said = say(s, "get everybody back");
    expect(said).toMatch(/cutter/i); expect(said).toMatch(/jolly boat/i);
    expect(said.match(/on the beach yet/g)).toHaveLength(1);
    expect(soldiers(w).ferried!.boat).toBeUndefined(); expect(soldiers(w).ferried!.jolly?.then).toBeTruthy();
    expect(say(s, "weigh anchor")).not.toMatch(/on the beach yet/);
  }, 120_000);
  it("and get us out of here: the boats, and then the way out as an order of its own", () => {
    const { s, w } = from(working), said = say(s, "get everybody back and get us out of here");
    expect(said).toMatch(/jolly boat/i); expect(said).toMatch(/channel|out/i); expect(said).not.toMatch(/don't understand|One thing at a time/);
    expect(soldiers(w).ferried!.boat).toBeUndefined();
  }, 120_000);
});

describe("who is in a boat that is away", () => {
  it("going in with her crew alone; and with the four", () => {
    const a = bothOut(at(15, 45)); say(a.s, "send the cutter in without the passengers"); say(a.s, "yes"); say(a.s, "wait 2");
    expect(say(a.s, "who is in the cutter?")).toMatch(/Nobody but Mr Lisle and her crew, sir\. The cutter's pulling in/);
    const b = bothOut(at(17, 0)); lightAnswered(b.w); say(b.s, "land the passengers in the cutter"); until(b.s, () => boatOfficerOf(cutter(b.w))?.landing?.stage === "pulling", 30);
    expect(say(b.s, "who is in the cutter?")).toMatch(/The four, sir, with Mr Lisle and her crew\. The cutter's/);
  }, 120_000);
  it("at the beach, only as far as he knows", () => {
    const { s, w } = from(working); until(s, () => boatOfficerOf(cutter(w))?.landing?.stage === "beached", 40);
    expect(say(s, "who is in the cutter?")).toMatch(/as far as I know/);
  }, 120_000);
});

it("told to have the boats meet her outside with the four aboard, he obeys, and says once that they are aboard yet", () => {
  const { s, w } = from(working);
  expect(say(s, "have the boats meet us outside")).toMatch(/^.*Aye aye, sir\..*the four aboard yet/s); expect(soldiers(w).ferried!.outside).toBe(true);
  expect(say(s, "have the boats meet us outside")).not.toMatch(/four aboard yet/);
}, 120_000);

it("the first count of the soldiers is three sentences at the most: how slow it is, and where the doctor and his officer are gone", () => {
  for (const d of [{ how: "again" }, { how: "stopped" }, { how: "four" }]) {
    const said = ferryWords({ load: 13, left: 167, aboard: 13, name: "cutter", begins: true, with: true, hurt: { load: 13, aboard: 13, left: 107 }, ...d });
    expect(said.split(/(?<=[^rM]\.) /).filter((x) => !/^M$/.test(x)).length, said).toBeLessThanOrEqual(3);
    expect(said).toMatch(/slow work.*doctor.*surgeon/);
  }
});

describe("the water gone from the beach with the four aboard", () => {
  it("their light answered and the four never sent: it is lost, and standing out ends the night", () => {
    const { s, w } = from(late); say(s, "wait 25");
    expect(friendsGone(w)).toBe(true);
    expect(say(s, "where are the passengers?")).not.toMatch(/want only your word/);
    expect(say(s, "send the passengers in")).toMatch(/no water left/i); expect(boatOfficerOf(cutter(w))?.landing).toBeFalsy();
    expect(say(s, "what about the light?")).not.toMatch(/no light from us/);
  }, 120_000);
  it("turned back by the mud and aboard again: the same", () => {
    const { s, w } = from(late); say(s, "land the passengers in the cutter"); say(s, "wait 45");
    expect(four(w).where).toBe("ship"); expect(boatInPlace(w)).toBe("first-cutter"); expect(friendsGone(w)).toBe(true);
  }, 120_000);
  it("while a boat has them, it is not lost yet; nor once they are ashore", () => {
    const { s, w } = from(late); say(s, "land the passengers in the cutter"); until(s, () => cutter(w)?.officer && boatOfficerOf(cutter(w))?.landing?.stage === "pulling" ? true : false, 30);
    expect(friendsGone(w)).toBe(false);
  }, 120_000);
  it("what is told of the men says who were brought off, and who were left", () => {
    const { w } = from(working), f = soldiers(w).ferried!; w.service!.ended = "refused"; f.aboard = 154;
    const said = nightLostWords(w).join(" "); expect(said).toMatch(/twenty-six/); expect(said).not.toMatch(/hundred and twenty/);
    f.aboard = 180; soldiers(w).where = "ship"; expect(nightLostWords(w).join(" ")).not.toMatch(/shot|killed/);
  }, 120_000);
});

it("a boat making no headway is spoken of once, with what is to be done about it", () => {
  const { s, w } = bothOut(at(15, 45)); say(s, "send the cutter in without the passengers"); say(s, "yes"); say(s, "wait 4"); say(s, "recall the cutter");
  until(s, () => boatOfficerOf(cutter(w))?.duty === "returning", 5);
  Object.assign(aimAbout(w, "first-cutter")!, { best: 1, moved: w.t - 600 });
  const f = noNearer(w, "first-cutter")!, words = inquiryWords(f, w);
  expect(words).toMatch(/no nearer these ten minutes\. (There's no room to weigh|The tide's against her)/);
  expect(FINDINGS["boat-no-nearer"].reask.after).toBe(Infinity);
}, 120_000);

it("coming back to us, who is in her is told as far as he knows", () => {
  const { s, w } = from(working); until(s, () => boatOfficerOf(cutter(w))?.duty === "returning", 40);
  expect(say(s, "who is in the cutter?")).toMatch(/Mr Lisle and her crew, sir, and as many of the royalists as she'll hold, as far as I know\. The cutter's coming back/);
  expect(say(s, "recall the cutter")).toMatch(/She'll not go in again for the soldiers\./);
}, 120_000);

it("the course ordered over the master's question of turning her first is answered, and not passed over in silence", () => {
  const { s, w } = inPool(at(16, 0)); Object.assign(ours(w).ship, { heading: w.wind.meanDir }); say(s, "weigh anchor"); expect(w.officers.inquiry?.kind).toBe("turn-first");
  expect(say(s, "steer north by west")).toMatch(/north by west/i);
}, 120_000);

it("the last of the men brought off in the one boat, the other comes home, and the night can be ended", () => {
  const { s, w } = from(working), f = soldiers(w).ferried!; until(s, () => f.jolly?.stage === "in" && !f.jolly.then, 30);
  // As the cutter's last load up the side leaves it, with the jolly boat on her way in for men who are gone.
  Object.assign(soldiers(w), { where: "ship", place: undefined }); f.aboard = soldiers(w).count; delete f.boat; delete f.load; delete f.emptied;
  const said = until(s, () => !f.jolly, 25);
  expect(said).toMatch(/jolly boat's back, sir, with nobody in her but her crew/); expect(f.aboard).toBe(180);
}, 120_000);

it("with a boat in the water at our side and none away, to call off the landing is to give it up, as he says it is, and no recall", () => {
  for (const line of ["call off the landing", "give up the landing", "abandon the landing"]) {
    const { s } = bothOut(at(16, 0));
    expect(say(s, line), line).toMatch(/We must get her out over the bar first, sir/);
  }
  const { s } = from(working); // away at the beach, she is called back by it, as she was
  expect(say(s, "call off the landing")).toMatch(/recall|coming back|on her way back/i);
}, 120_000);

it("the beach dry with the four aboard, their light answered: he is no longer told that they are to be landed", () => {
  const { s, w } = bothOut(at(19, 10)); lightAnswered(w);
  say(s, "land the passengers in the cutter"); until(s, () => !!w.lanterns![0]!.dry, 60);
  expect(four(w).where).toBe("ship"); expect(say(s, "what now?")).not.toMatch(/land the passengers/);
  expect(say(s, "where are the passengers?")).toMatch(/no other night for it/);
}, 120_000);
