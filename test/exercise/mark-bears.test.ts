/**
 * The cask no longer bears (the-mark-scored.md, K6). Firing as they bear at the mark, she may drift until
 * the cask is out of every gun's arc, and the guns then wait with a round in each: in 12 of 96 runs of
 * the user's way the trial waited so. With the cask out of every run-out gun's arc for a minute and
 * rounds in the guns, the first lieutenant says so, once, until it bears again.
 *
 * A side fired out (the user's UAT, 2026-12-10): with the powder gone, once every run-out gun of a side
 * has fired its last round the first lieutenant says the side is out of powder, and how many rounds the
 * other side's guns hold still.
 */
import { describe, expect, it } from "vitest";
import { createTrial } from "../../src/exercise/trials.ts";
import { MARK_GONE } from "../../src/orders/gun-reports.ts";
import { ceaseFiring, fireAsTheyBear } from "../../src/orders/firing.ts";
import { gunsOf, runOut } from "../../src/orders/guns.ts";
import { beatToQuarters, CLEAR_FOR_ACTION } from "../../src/orders/quarters.ts";
import { ours, type GameEvent, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { sail } from "../orders/support.ts";

/** The cask 350 m on her starboard beam, cleared for action, the starboard guns run out and loaded, firing as they bear. */
function firing(): World {
  const w = createTrial("great-guns", 1, { par: false });
  w.officers.enabled = false;
  const me = ours(w);
  // Every round at the drill's mean, so that a round fired is loaded again before the cask is drawn aft (ragged fire,
  // test/orders/ragged-fire.test.ts, has each gun in its own time).
  gunsOf(me).steady = true;
  beatToQuarters(w);
  sail(w, CLEAR_FOR_ACTION + 1);
  runOut(w, "starboard");
  sail(w, 120);
  place(w, 90);
  expect(fireAsTheyBear(w)).toMatchObject({ ok: true });
  sail(w, 90); // a round fired, and loaded again
  expect(gunsOf(me).fire).toBe("as-they-bear");
  place(w, 90); // she has run on, and the cask drawn aft
  sail(w, 1);
  return w;
}

/** Put the cask 350 m off at this bearing from her head (deg). */
function place(w: World, rel: number) {
  const me = ours(w), cask = w.objects.find((o) => o.kind === "cask")!;
  const r = ((me.ship.heading + rel) * Math.PI) / 180;
  cask.x = me.ship.x + 350 * Math.sin(r);
  cask.y = me.ship.y + 350 * Math.cos(r);
}

const told = (events: GameEvent[]) => events.filter((e) => e.type === "MarkNoLongerBears");

describe("the cask no longer bears", () => {
  it("is told by the first lieutenant once the cask has been out of every run-out gun's arc for a minute, with the rounds in the guns", () => {
    const w = firing();
    place(w, 0); // dead ahead: no gun bears
    const early = sail(w, MARK_GONE - 5);
    expect(told(early)).toHaveLength(0);
    const events = sail(w, 10);
    const e = told(events);
    expect(e).toHaveLength(1);
    const loaded = Object.values(gunsOf(ours(w)).state).filter((s) => s.fired && s.loaded).length;
    expect(loaded).toBeGreaterThan(0);
    expect(e[0]!.data).toMatchObject({ name: "the cask", guns: loaded });
    expect(describeEvent(e[0]!, w)).toBe(`First lieutenant: The cask no longer bears, sir: ${loaded === 22 ? "twenty-two" : loaded} guns have a round in them.`);
    expect(told(sail(w, 180))).toHaveLength(0); // once
  });

  it("is told again only after the cask has borne and gone out of the arc once more", () => {
    const w = firing();
    place(w, 0);
    expect(told(sail(w, MARK_GONE + 5))).toHaveLength(1);
    place(w, 90);
    sail(w, 30);
    place(w, 180);
    expect(told(sail(w, MARK_GONE + 5))).toHaveLength(1);
  });

  it("is not told with the fire ceased, or outside the mark", () => {
    const ceased = firing();
    ceaseFiring(ceased);
    place(ceased, 0);
    expect(told(sail(ceased, MARK_GONE + 30))).toHaveLength(0);
    const done = firing();
    done.exercise!.progress.finished = true;
    place(done, 0);
    expect(told(sail(done, MARK_GONE + 30))).toHaveLength(0);
  });
});

const firedOut = (events: GameEvent[]) => events.filter((e) => e.type === "GunsFiredOut");

describe("a side fired out", () => {
  it("is told by the first lieutenant once every run-out gun of the side has fired its last round, with the rounds the other side holds", () => {
    const w = firing();
    const st = gunsOf(ours(w));
    st.powder!.left = 0; // the last served out, into the guns as they loaded
    st.powder!.told = "out";
    const events = sail(w, 120);
    const e = firedOut(events);
    expect(e).toHaveLength(1);
    const larboard = Object.entries(st.state).filter(([id, s]) => id.includes("larboard") && s.loaded).length;
    expect(larboard).toBeGreaterThan(0);
    expect(e[0]!.data).toMatchObject({ side: "starboard", other: "larboard", inOther: larboard });
    expect(Object.entries(st.state).filter(([id, s]) => id.includes("starboard") && (s.loaded || s.busy?.load))).toHaveLength(0);
    expect(describeEvent(e[0]!, w)).toBe(`First lieutenant: The starboard guns are out of powder, sir: each has fired its last round. The larboard guns have ${larboard === 22 ? "twenty-two" : larboard} rounds in them still.`);
    expect(firedOut(sail(w, 120))).toHaveLength(0); // once
  });

  it("says nothing of the other side when its guns hold no round", () => {
    const w = firing();
    const st = gunsOf(ours(w));
    for (const [id, s] of Object.entries(st.state)) if (id.includes("larboard")) { s.loaded = null; s.busy = null; }
    st.powder!.left = 0;
    st.powder!.told = "out";
    const e = firedOut(sail(w, 120));
    expect(e).toHaveLength(1);
    expect(describeEvent(e[0]!, w)).toBe("First lieutenant: The starboard guns are out of powder, sir: each has fired its last round.");
  });

  it("is not told while there is powder to serve", () => {
    expect(firedOut(sail(firing(), 180))).toHaveLength(0);
  });
});
