/**
 * The escorts press a beaten or slack sloop (the-convoy-orders.md, 8): her captain means to close whatever
 * his odds; the sloop beaten and an escort within a cable of her for a minute, the French board and she is
 * taken; the letter is written from a French prison, and the court martial acquits or dismisses.
 */
import { knowTheFrenchIn } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { CABLE } from "../../src/core/units.ts";
import { newCareer } from "../../src/exercise/career.ts";
import { createFirstCommand, firstCommandReport, firstCommandVerdict, recordFirstCommand } from "../../src/exercise/first-command.ts";
import { captainOf } from "../../src/orders/captain.ts";
import { rangeFor, strategyOn, type RuleFacts } from "../../src/orders/captain-rules.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { showColours } from "../../src/orders/colours.ts";
import { beatToQuarters, CLEAR_FOR_ACTION } from "../../src/orders/quarters.ts";
import { ensureGuns, runOut } from "../../src/orders/guns.ts";
import { carryOutDeck } from "../../src/cli/deck.ts";
import { BOARD_CAREFUL_S, MUSTER_S, SLACK_S, TAKEN_S, sloopBeaten } from "../../src/orders/press.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";
import { ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";

const ship = (w: World, id: string) => w.ships.find((x) => x.id === id)!;
const cv = (w: World, id: string) => w.convoy!.vessels.find((x) => x.id === id)!;
function run(w: World, s: number, stop?: (e: GameEvent) => boolean): GameEvent[] {
  const out: GameEvent[] = [];
  for (let i = 0; i < s * 2; i++) {
    const es = stepWorld(w);
    out.push(...es);
    if (stop && es.some(stop)) break;
  }
  return out;
}

/** The first command, the Vigilante knowing us and `cables` off our beam; the rest of the convoy far off. */
function scene(cables = 4): World {
  const w = knowTheFrenchIn(createFirstCommand(1));
  w.officers.enabled = false;
  for (const v of w.ships.slice(1)) if (v.id !== "vigilante") v.ship.x += 100_000;
  const vig = ship(w, "vigilante"), at = bodyToWorld(ours(w).ship, 0, cables * CABLE);
  Object.assign(vig.ship, { x: at.x, y: at.y, heading: ours(w).ship.heading });
  return w;
}
const knowsUs = (w: World) => { cv(w, "vigilante").believes = "enemy"; captainOf(ship(w, "vigilante"))!.fighting = true; };
const beat = (w: World) => { const r = rulingsOf(ours(w)); r.real = true; r.killed = 40; r.wounded = 40; };

describe("the sloop beaten", () => {
  it("in real damage: three in five of her men down, or six feet in the well", () => {
    const w = scene();
    expect(sloopBeaten(w)).toBeNull();
    beat(w);
    expect(sloopBeaten(w)).toBe("men");
  });
});

describe("an escort presses her", () => {
  it("beaten, the escort that knows her means to close, whatever his odds; the first lieutenant warns once", () => {
    const w = scene();
    knowsUs(w);
    beat(w);
    w.officers.enabled = true;
    const out = run(w, 2);
    expect(captainOf(ship(w, "vigilante"))!.pressing).toBe(true);
    const told = out.filter((e) => e.type === "EscortPressing");
    expect(told).toHaveLength(1);
    expect(describeEvent(told[0]!, w)).toBe("First lieutenant: The Vigilante's bearing down on us, sir: she means to board.");
    expect(run(w, 30).some((e) => e.type === "EscortPressing")).toBe(false);
  });

  it("pressing, his rules close in: the close range and the strategy to close", () => {
    const f = { odds: { long: 5, close: 5 }, temperament: "careful", reach: 1000, out: { mine: 0, hers: 0 } } as const;
    expect(rangeFor({ ...f, pressing: true })).toBe(1.75 * CABLE);
    expect(rangeFor(f)).toBeGreaterThan(1.75 * CABLE);
    expect(strategyOn({ ...f, gauge: "mine", pressing: true } as unknown as RuleFacts)).toBe("close");
  });

  it("slack: our guns silent five minutes with the escort in reach, knowing us and firing on us", () => {
    const w = scene(4);
    knowsUs(w);
    const vig = ship(w, "vigilante");
    beatToQuarters(w, vig);
    vig.quarters!.readyAt = w.t;
    run(w, SLACK_S - 30);
    expect(captainOf(vig)!.pressing).toBeFalsy();
    expect(w.gunnery?.next.vigilante).toBeGreaterThan(1);
    run(w, 60);
    expect(captainOf(vig)!.pressing).toBe(true);
  });

  // T83 (career-peer-1): "Our guns have been silent, she takes us for beaten" with "fire as they bear at the
  // Vigilante" standing and no gun bearing. He says why they are silent.
  it("slack with our guns laid on her and none bearing: he says no gun has borne on her", () => {
    const w = scene(4);
    knowsUs(w);
    const vig = ship(w, "vigilante");
    beatToQuarters(w, vig);
    vig.quarters!.readyAt = w.t;
    beatToQuarters(w);
    ours(w).quarters!.readyAt = w.t;
    const st = ensureGuns(ours(w));
    Object.assign(st, { target: "vigilante", fire: "as-they-bear" });
    w.officers.enabled = true;
    const told = run(w, SLACK_S + 60).filter((e) => e.type === "EscortPressing");
    expect(told).toHaveLength(1);
    expect(describeEvent(told[0]!, w)).toBe("First lieutenant: The Vigilante's bearing down on us, sir: no gun of ours has borne on her these five minutes, and she takes us for beaten.");
  });

  // Ticket T30, the playtest (seeds 1, 2, 4, 5): "our guns have been silent" while they fired. Our shots were
  // noted only on the convoy's look steps, one step in twenty.
  it("not slack while our guns fire on her, though no shot falls on the convoy's look", () => {
    const w = scene(4);
    // The escorts' captains judging the range exactly and acting at once (the-imperfect-captain.md): with their errors
    // the Vigilante drifts out of our broadside's arc at 605 s, our guns fall silent, and she rightly takes us for
    // slack five minutes on. What is tried here is our shots' being noted between the convoy's looks.
    for (const v of w.ships) { const ch = captainOf(v)?.character; if (ch) { delete ch.eye; delete ch.react; } }
    showColours(ours(w), "own");
    beatToQuarters(w);
    run(w, CLEAR_FOR_ACTION + 1);
    runOut(w, "starboard");
    runOut(w, "larboard");
    knowsUs(w);
    delete cv(w, "vigilante").active; // her watch on our guns begins now she knows us, not while we cleared for action
    const vig = ship(w, "vigilante");
    beatToQuarters(w, vig);
    vig.quarters!.readyAt = w.t;
    carryOutDeck(w, { kind: "fire", how: "as-they-bear", target: "vigilante" });
    const out: GameEvent[] = [];
    for (let s = 0; s < 2 * SLACK_S; s += 30) {
      cv(w, "vigilante").firedAt = w.t; // she fires on us throughout (her own gunnery is not what is tried here)
      out.push(...run(w, 30));
    }
    expect(out.filter((e) => e.type === "ShotsFired").length).toBeGreaterThan(3);
    expect(captainOf(vig)!.pressing).toBeFalsy();
  });

  it("not slack while she has not fired on us: a sloop manoeuvring for her position is not taken for beaten", () => {
    const w = scene(4);
    knowsUs(w);
    run(w, SLACK_S + 60);
    expect(w.gunnery?.next.vigilante ?? 1).toBe(1);
    expect(captainOf(ship(w, "vigilante"))!.pressing).toBeFalsy();
  });

  it("an escort that does not know us does not press", () => {
    const w = scene(4);
    showColours(ours(w), "french");
    beat(w);
    run(w, 30);
    expect(cv(w, "vigilante").believes).not.toBe("enemy");
    expect(captainOf(ship(w, "vigilante"))!.pressing).toBeFalsy();
  });
});

describe("taken", () => {
  function taken(fought: boolean): World {
    const w = scene(0.6);
    knowsUs(w);
    beat(w);
    if (!fought) { rulingsOf(ours(w)).killed = 0; rulingsOf(ours(w)).wounded = 0; ours(w).ship.water = 1e9; }
    if (fought) rulingsOf(ship(w, "vigilante")).log.push({ by: "us" } as never);
    // A careful captain waits to see her done, then his boarders muster (T83, item 9).
    const out = run(w, BOARD_CAREFUL_S + MUSTER_S + TAKEN_S + 10, (e) => e.type === "ConvoyEnded");
    expect(out.find((e) => e.type === "ConvoyEnded")?.data).toMatchObject({ how: "taken", by: "Vigilante" });
    return w;
  }

  it("beaten, with an escort within a cable of her for a minute, her boarders mustered, she is boarded and taken; the day ends", () => {
    const w = taken(true);
    expect(w.convoy!.ended).toBe("taken");
  });

  it("having fought: the letter from a French prison, and the court martial honourably acquits him; the stain 'lost his ship'", () => {
    const w = taken(true);
    const letter = firstCommandReport(w).join("\n");
    expect(letter).toContain("from a prison in Brest");
    expect(letter).toContain("taken by the French gun-brig Vigilante");
    expect(letter).toContain("honourably acquitted");
    expect(firstCommandVerdict(w)).toBe("taken-fought");
    expect(recordFirstCommand(newCareer("A"), w).stains).toEqual(["lost his ship"]);
  });

  it("taken without a fight: dismissed the service, and the career ends", () => {
    const w = taken(false);
    const letter = firstCommandReport(w).join("\n");
    expect(letter).toContain("dismissed the service");
    expect(letter).toContain("The career ends here");
    expect(firstCommandVerdict(w)).toBe("taken-dismissed");
    expect(recordFirstCommand(newCareer("A"), w).stains).toEqual(["lost his ship without a fight; dismissed the service"]);
  });
});
