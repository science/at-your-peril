/**
 * The cask no longer bears (the-mark-scored.md, K6). Firing as they bear at the mark, she may drift until
 * the cask is out of every gun's arc, and the guns then wait with a round in each: in 12 of 96 runs of
 * the user's way the trial waited so. With the cask out of every run-out gun's arc for a minute and
 * rounds in the guns, the first lieutenant says so, once, until it bears again.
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
    expect(describeEvent(e[0]!, w)).toBe(`The cask no longer bears, sir: ${loaded === 22 ? "twenty-two" : loaded} guns have a round in them.`);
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
