/**
 * T139 part 4 (the user's interview, 2026-12-20: "the enemy ships should have the same options if feasible"), behind
 * --nerve: a French captain sends an officer to the guns our rake will reach, and an officer there halves a crew's odds
 * at a shock (ce's groupShockOdds, every ship's); her captain may be struck down as ours is, his second taking the deck
 * softening the shock to her people; our first lieutenant sees it within three cables.
 */
import { describe, expect, it } from "vitest";
import { CABLE } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { captainOf, lookOf } from "../../src/orders/captain.ts";
import { groupShockOdds } from "../../src/orders/nerve.ts";
import { beatToQuarters, clearedForAction } from "../../src/orders/quarters.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { groupsNamed, refreshRemedies, remediesOf } from "../../src/orders/remedies.ts";
import { workGuns } from "../../src/orders/routines.ts";
import { lookAtHer } from "../../src/orders/seen.ts";
import { captainDeck, CAPTAIN_AT, herCaptainFalls, strikeCaptain } from "../../src/orders/wounded.ts";
import { ours, stepWorld, type Vessel, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { knowTheFrenchIn } from "../support/briefed.ts";

const ship = (w: World, id: string) => w.ships.find((v) => v.id === id)!;

/** The first command with real damage and nerve, the brig at quarters and fighting us, her people's nerve begun. */
function brigFighting(): { w: World; brig: Vessel } {
  const w = knowTheFrenchIn(createFirstCommand(1));
  w.damage = "real";
  w.nerve = true;
  const brig = ship(w, "vigilante");
  captainOf(brig)!.fighting = true;
  beatToQuarters(w, brig);
  for (let i = 0; i < 3600 && !(brig.nerve && clearedForAction(w, brig)); i++) stepWorld(w);
  rulingsOf(brig);
  return { w, brig };
}

/** Our sloop placed `cables` astern of her, her stern bearing on our beam: we rake her from astern. */
function rakingHerFromAstern(w: World, brig: Vessel, cables = 2): void {
  const us = ours(w).ship, her = brig.ship;
  her.heading = 0;
  us.x = her.x; us.y = her.y - cables * CABLE; us.heading = 90;
}

describe("her officer to the guns our rake will reach (T139 part 4)", () => {
  it("raked from astern, her captain sends an officer to her after guns, once", () => {
    const { w, brig } = brigFighting();
    rakingHerFromAstern(w, brig);
    const l = lookOf(w, brig, captainOf(brig)!)!;
    expect(l.f.sheRakes ?? l.f.sheWillRake).toBe("stern");
    workGuns(l);
    const after = groupsNamed(brig, "after guns");
    const placed = Object.entries(remediesOf(brig).placed);
    expect(placed).toHaveLength(1);
    expect(placed[0]![1]).toEqual(after);
    workGuns(lookOf(w, brig, captainOf(brig)!)!);
    expect(Object.keys(remediesOf(brig).placed)).toHaveLength(1);
  });

  it("the officer there halves the crew's odds at a shock, every step, as ours", () => {
    const { w, brig } = brigFighting();
    rakingHerFromAstern(w, brig);
    const id = groupsNamed(brig, "after guns")[0]!;
    const before = groupShockOdds(w, brig, id, "raked");
    workGuns(lookOf(w, brig, captainOf(brig)!)!);
    stepWorld(w);
    refreshRemedies(w, brig);
    expect(brig.nerve!.officerAt?.[id]).toBeDefined();
    expect(groupShockOdds(w, brig, id, "raked")).toBeCloseTo(before / 2, 6);
  });

  it("not without nerve, and not raked", () => {
    const a = brigFighting();
    workGuns(lookOf(a.w, a.brig, captainOf(a.brig)!)!);
    expect(Object.keys(remediesOf(a.brig).placed)).toHaveLength(0);
    const b = brigFighting();
    rakingHerFromAstern(b.w, b.brig);
    delete b.w.nerve;
    workGuns(lookOf(b.w, b.brig, captainOf(b.brig)!)!);
    expect(Object.keys(remediesOf(b.brig).placed)).toHaveLength(0);
  });
});

describe("her captain struck down, his second taking the deck (T139 part 4)", () => {
  /** A stretch of her open deck swept at his very place, `men` struck. */
  const atHim = (v: Vessel, men: number) => {
    const u = CAPTAIN_AT * v.cls.hull.lwl;
    return [{ deck: captainDeck(v.cls), u0: u - 1, u1: u + 1, men, by: "pelican" }];
  };

  it("a man struck at his place on her quarterdeck may be him, by her own dice; then he fights her no more", () => {
    const { w, brig } = brigFighting();
    for (let i = 0; i < 20 && !captainOf(brig)!.down; i++) strikeCaptain(w, brig, atHim(brig, 10));
    expect(captainOf(brig)!.down).toMatchObject({ by: "pelican" });
    expect(brig.nerve!.shocks.some((s) => s.kind === "captain-down")).toBe(true);
    expect(w.wounded).toBeUndefined(); // ours is not touched
  });

  it("not with nerve off, nor with the umpires", () => {
    const a = brigFighting();
    delete a.w.nerve;
    for (let i = 0; i < 40; i++) strikeCaptain(a.w, a.brig, atHim(a.brig, 10));
    expect(captainOf(a.brig)!.down).toBeUndefined();
    const b = brigFighting();
    b.w.damage = "umpires";
    for (let i = 0; i < 40; i++) strikeCaptain(b.w, b.brig, atHim(b.brig, 10));
    expect(captainOf(b.brig)!.down).toBeUndefined();
  });

  it("his second taking the deck halves the shock to her crews, unless her officers are down already", () => {
    const broke = (officersDown: boolean): number => {
      const { w, brig } = brigFighting();
      let n = 0;
      for (let i = 0; i < 300; i++) {
        for (const g of Object.values(brig.nerve!.groups)) { g.state = "holding"; g.nerve = 0.6; delete g.jolts; }
        brig.nerve!.shocks = officersDown ? [{ t: w.t, kind: "officers-down" }] : [];
        delete captainOf(brig)!.down;
        herCaptainFalls(w, brig, "pelican");
        n += Object.values(brig.nerve!.groups).filter((g) => g.state === "breaking" || g.state === "broken").length;
      }
      return n;
    };
    const softened = broke(false), hard = broke(true);
    expect(softened).toBeGreaterThan(0);
    expect(softened / hard).toBeGreaterThan(0.3);
    expect(softened / hard).toBeLessThan(0.75);
  });

  it("our first lieutenant sees her captain carried below within three cables, once", () => {
    const { w, brig } = brigFighting();
    rakingHerFromAstern(w, brig, 2);
    herCaptainFalls(w, brig, "pelican");
    const said = lookAtHer(w, brig).filter((e) => e.type === "SeenOfHer").map((e) => describeEvent(e, w));
    expect(said.join(" ")).toMatch(/captain is down, sir: they're carrying him below/);
    w.t += 60;
    expect(lookAtHer(w, brig).filter((e) => e.type === "SeenOfHer").map((e) => describeEvent(e, w)).join(" ")).not.toMatch(/captain/);
  });
});
