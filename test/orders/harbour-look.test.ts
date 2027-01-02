/** A harbour looked into (docs/design/the-captain-aloft.md, 5): what shows from the deck, and what from the masthead. */
import { describe, expect, it } from "vitest";
import { lookInLevel, LOOK_HARBOURS } from "../../src/cli/look-in-level.ts";
import { chartedDepth } from "../../src/coast/coast.ts";
import { LOOK_PLACES, type LookContents } from "../../src/exercise/look-places.ts";
import { GUNSHOT, keptOnDeck } from "../../src/orders/captain-aloft.ts";
import { goTo } from "../../src/orders/cabin.ts";
import { lookDone, lookStep, makeOut, thingNamed, thingSeen, thingsSeen } from "../../src/orders/harbour-look.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { lookReport } from "../../src/present/look-words.ts";

const AT = { day: 3, t: 7200, wind: { from: 250, kn: 12 } } as const;
const level = (harbour = "brehat", contents: LookContents = { guns: true, soldiers: 1, lying: "privateer" }) => lookInLevel(harbour, 1, { ...AT, contents });
function run(w: World, s: number): string[] { const out: string[] = []; for (let i = 0; i < 2 * s; i++) out.push(...stepWorld(w).map((e) => e.type)); return out; }
function up(w: World): void { goTo(w, "aloft"); run(w, 400); expect(w.cabin!.at).toBe("aloft"); }

describe("a look into Bréhat", () => {
  it("shows the lugger's masts over the land from the deck, and her hull from the masthead", () => {
    const w = level(), lugger = thingNamed(w, "masts")!;
    expect(thingNamed(w, "the lugger")).toBeNull(); // nobody knows yet that she is one
    expect(thingSeen(w, lugger)).toMatchObject({ plain: false });
    expect(makeOut(w, lugger)).toBe("masts");
    expect(w.look!.found).toEqual([]);
    up(w);
    expect(thingSeen(w, lugger)).toMatchObject({ plain: true });
    expect(makeOut(w, lugger)).toBe("made-out");
    expect(w.look!.found).toEqual(["vessel"]);
  });
  it("lets him make out the soldiers and the boats from the masthead, and not from the deck", () => {
    const w = level(), of = (id: string) => w.look!.things.find((t) => t.id === id)!;
    for (const id of ["soldiers", "boats"]) expect(thingSeen(w, of(id)), id).toBeNull();
    up(w);
    for (const id of ["soldiers", "boats", "battery", "houses"]) expect(makeOut(w, of(id)), id).toBe("made-out");
  });
  it("brings the alarm ashore, once", () => {
    const w = level(), told = run(w, 1200);
    expect(told.filter((t) => t === "PostAlarmed")).toHaveLength(1);
    expect(told).toContain("AlarmSeen");
  });
  it("is over when he has been up and is down again, and not before", () => {
    const w = level(); expect(lookDone(w)).toBeNull();
    up(w); expect(lookDone(w)).toBeNull();
    goTo(w, "deck"); run(w, 400);
    expect(lookDone(w)).toBe(0);
  });
});

describe("every harbour", () => {
  it.each(LOOK_HARBOURS)("%s: she lies in deep water out of gunshot, and everything there is made out from the masthead", (harbour) => {
    const w = level(harbour, { guns: true, soldiers: 2, lying: "convoy" }), p = LOOK_PLACES[harbour]!;
    expect(chartedDepth(w, p.ship)).toBeGreaterThan(6);
    expect(keptOnDeck(w)).toBeNull();
    for (const b of w.batteries ?? []) expect(Math.hypot(b.x - ours(w).ship.x, b.y - ours(w).ship.y)).toBeGreaterThan(GUNSHOT + 200);
    up(w);
    // Within a quarter of an hour there: the stream carries her past, and one thing opens as another shuts in.
    const plain = new Set<string>();
    for (let i = 0; i < 15; i++) { for (const s of thingsSeen(w)) if (s.plain) plain.add(s.thing.id); run(w, 60); }
    expect(w.look!.things.map((t) => t.id).filter((id) => !plain.has(id))).toEqual([]);
  });
  it("when he has been an hour up there, he is asked if he will come down", () => {
    const w = lookInLevel("brehat", 1); w.cabin = { at: "aloft", moving: null }; w.look!.aloft = 3599;
    expect(lookStep(w)!.remind).toBeUndefined();
    w.look!.aloft = 3600;
    expect(lookStep(w)).toMatchObject({ remind: "You've been an hour at the masthead, sir. Will you come down? (come down)", yes: "come down" });
  });

  it("ends with her, if she is lost on the rocks", () => {
    const w = lookInLevel("brehat", 1); ours(w).bilged = w.t; const e = stepWorld(w).find((x) => x.type === "LookEnded");
    expect(e).toBeDefined(); expect(w.look).toMatchObject({ lost: true, ended: true }); expect(lookReport(w)).toEqual(["The Pelican is lost on the rocks off Bréhat, with her bottom stove in."]);
  });
});
