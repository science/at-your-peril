/**
 * M. de Kergoat asks the captain's leave (kergoat-leave.test.ts) with all three of our boats sent for his men, and two of them at the side, one on either hand, when the captain answers him (berths.md): what is said to
 * him is so of every boat that has men in her, and of every boat that was to go for more.
 */
import { describe, expect, it } from "vitest";
import { tick } from "../../src/cli/session.ts";
import { laterOf } from "../../src/crew/boats.ts";
import { boatOfficerOf } from "../../src/orders/boat-officer.ts";
import { boatVessel } from "../../src/orders/boats.ts";
import { leaveWanted, AS_YOU_SEND, SOUND_OR_NONE } from "../../src/orders/kergoat-leave.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";
import { four, say, sessionOf, soldiers } from "../support/pool.ts";
import { answer } from "../support/three-in-tow-plans.ts";
import { type Attend, BOATS, inTow, lies, menIn, nameOf, playNight, threeInTow, works } from "../support/three-in-tow.ts";

const ferried = (w: World) => soldiers(w).ferried!;
/** Boats at the side with men sitting in them. */
const full = (w: World) => BOATS.filter((id) => lies(w, id) && menIn(w, id) > 0);
/** The four ashore and met, all three boats sent in, and he waiting for his answer with two of them alongside. */
const asked = keptWorld(() => {
  const w = threeInTow(), s = sessionOf(w);
  Object.assign(four(w), { where: "ashore", place: "cove", met: true }); soldiers(w).place = "cove";
  for (const id of BOATS) say(s, `send the ${nameOf[id]} to shore`);
  for (let i = 0; i < 7200 && !(leaveWanted(w) && full(w).length >= 2); i++) { s.clock.paused = false; tick(s, 0.5); }
  return w;
});
const mine = (kind: string) => (kind === "leave-aboard" ? null : answer(kind));
/** The night goes on for so long, looked at after every step. */
function on(a: Attend, minutes: number, done: () => boolean): void {
  for (let i = 0; i < minutes * 120 && !done(); i++) { a.s.clock.paused = false; a.said.push(...tick(a.s, 0.5)); a.look(); }
}
/** None of them at the work: at the side, astern on her painter, or at her davits again. */
const home = (w: World) => BOATS.every((id) => !works(w, id) && (lies(w, id) || inTow(w, id) || !boatVessel(w, id)));

describe("M. de Kergoat asks leave with two boats alongside", () => {
  it("he waits, and the men in them both sit where they are", async () => {
    const w = asked(), two = full(w), had = two.map((id) => menIn(w, id));
    expect(two.length).toBeGreaterThanOrEqual(2);
    const a = await playNight(w, [{ at: 4, say: "what are the boats doing?" }], { minutes: 5, answer: mine });
    expect(a.wrong, a.said.join("\n")).toEqual([]); expect(ferried(w).aboard).toBe(0); expect(two.map((id) => menIn(w, id))).toEqual(had);
    for (const id of two) expect(a.said.join("\n")).toMatch(new RegExp(`${nameOf[id]}'s alongside[^.]*(?:sitting where they are|of them sitting in her)`));
    expect(say(a.s, "how many soldiers are aboard?")).toMatch(new RegExp(two.map((id) => `the ${nameOf[id]}`).join(".*")));
  }, 120_000);

  it("yes, and the men come up out of both", async () => {
    const w = asked(), two = full(w), n = two.reduce((k, id) => k + menIn(w, id), 0);
    const a = await playNight(w, [{ at: 0, say: AS_YOU_SEND, to: BOATS }], { minutes: 12, answer: mine });
    expect(a.wrong, a.said.join("\n")).toEqual([]); expect(ferried(w).aboard).toBeGreaterThanOrEqual(n); expect(ferried(w).leave!.stage).toBe("given");
  }, 120_000);

  it("the sound men first, twice: every boat with men in her takes them back, and none is left with an order for them", async () => {
    const w = asked(), two = full(w);
    const a = await playNight(w, [{ at: 0, say: SOUND_OR_NONE }, { at: 0.1, say: SOUND_OR_NONE, off: BOATS }], { minutes: 90, answer: mine });
    const b = ours(w).boats, said = () => a.said.join("\n");
    for (const id of BOATS) { expect(b.landAfter?.some((l) => l.boat === id) ?? false, id).toBe(false); expect(laterOf(b, id), id).toBeUndefined(); }
    expect(ferried(w).boat).toBeUndefined();
    on(a, 60, () => home(w)); on(a, 15, () => false);
    expect(a.wrong, said()).toEqual([]); expect(home(w), said()).toBe(true);
    expect(ferried(w).aboard).toBe(0); expect(BOATS.map((id) => menIn(w, id))).toEqual([0, 0, 0]); expect(ferried(w).sides).toBeUndefined();
    for (const id of BOATS) expect(boatOfficerOf(boatVessel(w, id))?.landing, id).toBeUndefined();
    const off = /^.*have shoved off, sir, with M\. de Kergoat and his men in them\.$/m.exec(said())?.[0]; for (const id of two) expect(off).toContain(nameOf[id]);
    expect(a.asked.size, said()).toBe(BOATS.length); // as called off by himself, and by nobody else
    expect(w.officers.inquiry).toBeNull();
  }, 240_000);

  it("and he thinks better of it: one boat takes his word in, and the others are asked about", async () => {
    const w = asked();
    const a = await playNight(w, [{ at: 0, say: SOUND_OR_NONE }, { at: 0.1, say: SOUND_OR_NONE, off: BOATS }], { minutes: 90, answer: mine });
    on(a, 60, () => home(w));
    const b = await playNight(w, [{ at: 0, say: "tell M. de Kergoat I'll take them as he pleases" }], { minutes: 60, answer });
    expect(b.wrong, b.said.join("\n")).toEqual([]); expect(ferried(w).aboard, b.said.join("\n")).toBeGreaterThan(0);
  }, 240_000);
});
