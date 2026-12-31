/** The last load in the launch (docs/design/the-wounded-first.md, point 4 of "What is proposed upon it"; the user, 2026-12-30): she meets the ship outside the bar, and goes on with her men in her. */
import { describe, expect, it } from "vitest";
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { boatVessel, boatInPlace } from "../../src/orders/boats.ts";
import { boatOfficerOf } from "../../src/orders/boat-officer.ts";
import { ferryLeft, LAUNCH, onBeach, soldiersOf } from "../../src/orders/ferry.ts";
import { FOUND } from "../../src/orders/hurt-first.ts";
import { inHer } from "../../src/orders/in-the-boat.ts";
import { ours } from "../../src/orders/world.ts";
import { captainFrame } from "../../src/present/captain-frame.ts";
import { nightOutWords } from "../../src/present/night-out-words.ts";
import { at, four, inPool, say, until } from "../support/pool.ts";

/** The ship at anchor outside the sands at such an hour, so many of the men aboard, and the launch coming off to her with a load. */
function outside(o: { t: number; aboard: number; load?: number; hurt?: number }) {
  const { s, w } = inPool(o.t), p = soldiersOf(w)!, f = p.ferried!, me = ours(w).ship, load = o.load ?? 19;
  Object.assign(four(w), { where: "ashore", place: "cove", met: true }); w.service!.ended = "landed"; p.place = "cove";
  p.count = FOUND.count; f.hurt = FOUND.hurt; delete f.unknown; f.aboard = o.aboard; f.hurtAboard = Math.min(o.aboard, FOUND.hurt - (o.hurt ?? 0)); f.leader = "ashore"; f.seen = true;
  Object.assign(me, onTheLine(-2350), { heading: PILOTS_LINE + 180, u: 0, v: 0, r: 0 });
  for (const a of ours(w).anchors ?? []) if (a.where === "down") a.at = onTheLine(-2350);
  f.launch = { stage: "out", ...onTheLine(-2250), load, ...(o.hurt ? { hurt: o.hurt } : {}) };
  return { s, w, f, p };
}

describe("the last load in the launch, the ship outside the bar", () => {
  it("is not had up out of her: she is veered astern with them in her, and they are counted as brought off", () => {
    const { s, w, f } = outside({ t: at(19, 25), aboard: 126 }), said = until(s, () => f.aboard > 126, 25);
    expect(said).toMatch(/The launch is up with us, sir, with nineteen of the sound men in her.*dropped her astern.*Jersey.*hundred and twenty hurt brought off, and twenty-five sound\. M\. de Kergoat is come up the side from her/s);
    expect(said).not.toMatch(/[Nn]ineteen[^.]* up the side/); expect(f.aboard).toBe(145); expect(f.towed).toBe(19);
    say(s, "wait 2"); expect(boatOfficerOf(boatVessel(w, LAUNCH))?.duty).toBe("in-tow"); expect(inHer(w, boatVessel(w, LAUNCH)!)).toEqual({ count: 19, who: "soldiers" });
    expect(captainFrame(w).own.brought).toBe(126); expect(say(s, "how many soldiers are left?")).toMatch(/hundred and forty-five.*nineteen of them in the launch/);
    expect(nightOutWords(w).join(" ")).toMatch(/six sound men have gone up.*Nineteen more are in the launch astern/);
  }, 120_000);
  it("the last of them all: the night's work is done with them in her", () => {
    const { s, w, f, p } = outside({ t: at(19, 0), aboard: 161 }), said = until(s, () => f.aboard === 180, 25);
    expect(said).toMatch(/nobody left on the beach.*M\. de Kergoat/s); expect(p.where).toBe("ship"); expect(ferryLeft(w)).toBe(0);
  }, 120_000);
  it("with any of the hurt in her she is emptied, as she was", () => {
    const { s, f } = outside({ t: at(19, 25), aboard: 115, hurt: 5 }), said = until(s, () => f.aboard > 115, 30);
    expect(said).toMatch(/up the side/); expect(f.towed).toBeUndefined();
  }, 120_000);
  it("with time for another trip she is emptied, and goes in again", () => {
    const { s, w, f } = outside({ t: at(18, 10), aboard: 126 }), said = until(s, () => f.aboard > 126, 25);
    expect(onBeach(w)).toBeGreaterThan(0); expect(said).toMatch(/up the side.*The launch's away again/s); expect(f.towed).toBeUndefined();
  }, 120_000);
  it("ordered to be hoisted in, she is hauled up, they are had out of her, and then she comes in", () => {
    const { s, w, f } = outside({ t: at(19, 25), aboard: 126 }); until(s, () => f.aboard > 126, 25); say(s, "wait 2");
    expect(say(s, "hoist in the launch")).toMatch(/nineteen in her.*first/);
    const said = until(s, () => ours(w).boats.boats[LAUNCH]!.stage === "stowed", 40);
    expect(said).toMatch(/Nineteen of the sound men are up out of the launch, sir/); expect(f.towed).toBeUndefined(); expect(f.aboard).toBe(145); expect(boatInPlace(w)).not.toBe(LAUNCH);
  }, 120_000);
  it("with way on the ship they are not had up out of her till it is off; and she is not sent in again for nobody", () => {
    const { s, w, f } = outside({ t: at(19, 25), aboard: 126 }); until(s, () => f.aboard > 126, 25); say(s, "wait 2");
    expect(say(s, "send the launch in for the soldiers")).toMatch(/nineteen men in her, sir, and nobody that she could come to/); expect(f.launch).toBeUndefined();
    for (const a of ours(w).anchors ?? []) if (a.where === "down") a.where = "slipped";
    ours(w).crew.moored = false; ours(w).ship.u = 2.5;
    expect(say(s, "bring the launch alongside")).toMatch(/nineteen men in her, sir, and we've too much way on/); expect(f.towed).toBe(19);
  }, 120_000);
  it("nobody speaks of it beforehand", () => {
    const { s, f } = outside({ t: at(19, 25), aboard: 126 }), said = until(s, () => f.aboard > 126, 25).split("The launch is up with us")[0]!;
    expect(said).not.toMatch(/Jersey/);
  }, 120_000);
});
