/**
 * The private signal (docs/design/the-private-signal.md): the gun-brig challenges a stranger closing
 * her convoy; unanswered within ANSWER_DUE she knows her for an enemy, and every master who sees it
 * doubts her. Ruses buy time: wrong flags, a fouled halyard, flags up and down.
 */
import { knowTheFrenchIn } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { CABLE, NAUTICAL_MILE } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { stepConvoy } from "../../src/orders/convoy.ts";
import { ANSWER_DUE, gainTime, MOST_BOUGHT, ruseTime, seenThroughChance } from "../../src/orders/private-signal.ts";
import { hoistsOf } from "../../src/orders/signals.ts";
import { showColours } from "../../src/orders/colours.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";

const ship = (w: World, id: string) => w.ships.find((x) => x.id === id)!;
const cv = (w: World, id: string) => w.convoy!.vessels.find((x) => x.id === id)!;
const look = (w: World): GameEvent[] => { w.convoy!.nextLook = 0; return stepConvoy(w, []); };

/** French colours; the brig `at` off on our starboard beam, the Sainte-Anne astern of her; the rest far off. */
function scene(at = 0.8 * NAUTICAL_MILE): World {
  const w = knowTheFrenchIn(createFirstCommand(1));
  showColours(ours(w), "french");
  for (const v of w.ships.slice(1)) v.ship.x += 60 * NAUTICAL_MILE;
  for (const [id, out] of [["vigilante", at], ["sainte-anne", at + CABLE]] as const) {
    const p = bodyToWorld(ours(w).ship, 0, out);
    ship(w, id).ship.x = p.x;
    ship(w, id).ship.y = p.y;
  }
  return w;
}

describe("the private signal", () => {
  it("the brig challenges a stranger under French colours closing her convoy, once; the signal midshipman says what it is", () => {
    const w = scene();
    const out = look(w);
    const e = out.find((x) => x.type === "PrivateSignal")!;
    expect(e.significance).toBe(2);
    expect(describeEvent(e, w)).toBe("Signal midshipman: Vigilante's made a signal to us, sir: the private signal, I'd lay money on it. A challenge, and we've no answer to give her.");
    expect(w.convoy!.challenge).toMatchObject({ by: "vigilante", due: w.t + ANSWER_DUE });
    expect(hoistsOf(ship(w, "vigilante")).some((h) => h.kind === "private")).toBe(true);
    expect(look(w).some((x) => x.type === "PrivateSignal")).toBe(false);
  });

  it("no challenge beyond a mile, or with our own colours flying", () => {
    expect(look(scene(1.5 * NAUTICAL_MILE)).some((x) => x.type === "PrivateSignal")).toBe(false);
    const w = scene();
    showColours(ours(w), "own");
    expect(w.convoy!.challenge).toBeUndefined();
    look(w);
    expect(w.convoy!.challenge).toBeUndefined();
  });

  it("unanswered when it falls due, the brig knows us, and a master who sees it keeps half his belief", () => {
    const w = scene();
    look(w);
    const kept = cv(w, "sainte-anne").master!.kept;
    w.t += ANSWER_DUE;
    const out = look(w);
    expect(cv(w, "vigilante").believes).toBe("enemy");
    expect(describeEvent(out.find((x) => x.type === "EscortAlerted")!, w)).toBe("Officer of the watch: Vigilante has hoisted her colours and is clearing for action, sir. She has had no answer to her private signal.");
    expect(cv(w, "sainte-anne").master!.kept).toBeCloseTo(kept / 2);
    expect(hoistsOf(ship(w, "vigilante")).find((h) => h.kind === "private")!.down).toBeDefined();
  });

  it("a ruse buys time: the answer falls due later, our flags go up (jammed half-way for a fouled halyard), and come down when it ends", () => {
    const w = scene();
    look(w);
    const due = w.convoy!.challenge!.due;
    expect(gainTime(w, "foul")).toEqual({ ok: true, ruse: "foul", seconds: 120 });
    expect(w.convoy!.challenge!.due).toBe(due + 120);
    const h = hoistsOf(ours(w)).find((x) => x.kind === "muddle")!;
    expect(h.fouled).toBe(true);
    w.t = w.convoy!.challenge!.due - 20;
    look(w);
    expect(cv(w, "vigilante").believes).toBe("friend");
    w.t += 20;
    look(w);
    expect(cv(w, "vigilante").believes).toBe("enemy");
    expect(hoistsOf(ours(w)).filter((x) => x.kind === "muddle").every((x) => x.down !== undefined)).toBe(true);
    expect(gainTime(w, "wrong")).toEqual({ ok: false, why: "known" });
  });

  it("each ruse used again buys less; the second and later may be seen through; no more than five minutes in all", () => {
    expect(ruseTime("wrong", 0)).toBe(90);
    expect(ruseTime("wrong", 1)).toBe(45);
    expect(ruseTime("wrong", 2)).toBe(22.5);
    expect(ruseTime("muddle", 0)).toBe(60);
    expect([1, 2, 3].map(seenThroughChance)).toEqual([0, 0.2, 0.4]);
    expect(MOST_BOUGHT).toBe(300);
    const w = scene();
    look(w);
    const c = w.convoy!.challenge!;
    c.bought = MOST_BOUGHT - 30;
    c.ruses = ["foul"];
    c.never = true; // a test's: no ruse seen through
    const r = gainTime(w, "wrong");
    expect(r).toEqual({ ok: true, ruse: "wrong", seconds: 30 });
    expect(gainTime(w, "muddle")).toEqual({ ok: false, why: "no more" });
  });

  it("a ruse seen through keeps the time already bought, and no later ruse buys more (the-convoy-orders.md, 2)", () => {
    const w = scene();
    look(w);
    const c = w.convoy!.challenge!;
    c.never = true;
    gainTime(w, "foul");
    const due = c.due;
    delete c.never;
    c.always = true; // a test's: every ruse seen through
    expect(gainTime(w, "wrong")).toEqual({ ok: true, ruse: "wrong", seconds: 0, seen: true });
    expect(c.due).toBe(due);
    expect(c.seen).toBe(true);
    expect(gainTime(w, "muddle")).toEqual({ ok: false, why: "seen" });
    w.t = due - 1;
    look(w);
    expect(cv(w, "vigilante").believes).toBe("friend");
  });

  it("with no ruse named the next untried one is used; with no challenge there is nothing to stall", () => {
    const w = scene();
    expect(gainTime(w)).toEqual({ ok: false, why: "no signal" });
    look(w);
    w.convoy!.challenge!.never = true;
    expect(gainTime(w)).toMatchObject({ ok: true, ruse: "wrong" });
    expect(gainTime(w)).toMatchObject({ ok: true, ruse: "foul" });
    expect(gainTime(w)).toMatchObject({ ok: true, ruse: "muddle" });
  });
});
