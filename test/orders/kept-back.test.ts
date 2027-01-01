/**
 * A boat that the captain keeps back from the beach stays back: after "keep her alongside", or a no to the question whether to send her in again (T313), nothing sends her in of itself, whatever she was about when
 * he said it (the user, three times over, of the boats: "I'm fighting the automation").
 */
import { describe, expect, it } from "vitest";
import { execute } from "../../src/cli/session.ts";
import { onBeach, soldiersOf } from "../../src/orders/ferry.ts";
import { comesFree } from "../../src/orders/seats.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";
import { AS_YOU_SEND, leaveWanted } from "../../src/orders/kergoat-leave.ts";
import { at, four, lightAnswered, sessionOf } from "../support/pool.ts";
import { BOATS, lies, menIn, nameOf, threeInTow, works } from "../support/three-in-tow.ts";

/** All three at it, to and fro, from five o'clock, the four being ashore and the soldiers on the beach. */
const begun = keptWorld(() => {
  const w = threeInTow(), s = sessionOf(w); w.t = at(17, 0); lightAnswered(w);
  Object.assign(four(w), { where: "ashore", place: "cove", met: true }); soldiersOf(w)!.place = "cove";
  for (const id of BOATS) execute(s, `send the ${nameOf[id]} for the soldiers`);
  return w;
});
type Moment = { name: string; is: (w: World, id: string) => boolean };
const MOMENTS: Moment[] = [
  { name: "on her way in", is: (w, id) => works(w, id) && !lies(w, id) && menIn(w, id) === 0 },
  { name: "with men in her, away from the ship", is: (w, id) => !lies(w, id) && menIn(w, id) > 0 },
  { name: "alongside, her men coming up out of her", is: (w, id) => lies(w, id) && menIn(w, id) > 0 },
];
/** On by half minutes till it is so, M. de Kergoat being given his leave; whether it came to be. */
function on(w: World, done: () => boolean, minutes: number, each: () => void = () => {}): boolean {
  const s = sessionOf(w), say = (l: string) => execute(s, l).join("\n");
  for (let i = 0; i < minutes * 2; i++) {
    if (done()) return true;
    say("wait 0.5"); if (leaveWanted(w)) say(AS_YOU_SEND);
    each();
  }
  return done();
}

describe.each(BOATS)("the %s kept back", (id) => {
  const name = nameOf[id]!;
  it.each(MOMENTS)("by \"keep her alongside\", $name: she comes to us, and goes in no more", ({ is }) => {
    const w = begun(), s = sessionOf(w); expect(on(w, () => is(w, id), 45)).toBe(true);
    const said = execute(s, `keep the ${name} alongside`).join("\n");
    expect(on(w, () => !works(w, id) && menIn(w, id) === 0, 35), said).toBe(true);
    const asked: string[] = [], went: number[] = [];
    on(w, () => false, 25, () => { if (w.officers.inquiry?.facts.name === name) asked.push(w.officers.inquiry.kind); if (works(w, id)) went.push(w.t); });
    expect(went, said).toEqual([]); expect(asked).toEqual([]); expect(onBeach(w)).toBeGreaterThan(0);
  });
  it("by a no to his question, she stays", () => {
    const w = begun(), s = sessionOf(w); expect(on(w, () => menIn(w, id) > 0, 45)).toBe(true);
    execute(s, `recall the ${name}`); expect(on(w, () => w.officers.inquiry?.kind === "boat-idle" && w.officers.inquiry.facts.name === name, 45)).toBe(true);
    execute(s, "no"); const went: number[] = [], asked: string[] = [];
    on(w, () => false, 25, () => { if (works(w, id)) went.push(w.t); if (w.officers.inquiry?.facts.name === name) asked.push(w.officers.inquiry.kind); });
    expect(went).toEqual([]); expect(asked).toEqual([]);
  });
  it("come free from an errand, she is not asked about till he has another order for her", () => {
    const w = begun(), s = sessionOf(w), b = ours(w).boats; execute(s, `keep the ${name} alongside`); comesFree(w, id); expect(b.free ?? []).toEqual([]);
    execute(s, `send the ${name} for the soldiers`); expect(b.keptBack).toBeUndefined(); comesFree(w, id); expect(b.free).toEqual([id]);
  });
});
