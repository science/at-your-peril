/**
 * T155 item 5 (the user's UAT, journal 2026-12-21T04-28-56, t 2905: "hail the deux freres and order her to strike", answered
 * "not ours to order"): a summons by hail. Within hail (a cable) of a merchant not struck, her master weighs it as he
 * weighs a warning shot fallen near him, by his own dice, and certainly with our guns run out and bearing on him. To an
 * escort, or out of hail, the answer says why; under colours not our own, the first lieutenant asks to hoist them first.
 */
import { describe, expect, it } from "vitest";
import { CABLE, NAUTICAL_MILE } from "../../src/core/units.ts";
import { contextFor } from "../../src/command/context.ts";
import { interpret } from "../../src/command/interpret.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { showColours } from "../../src/orders/colours.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import type { MasterKind } from "../../src/orders/merchant-master.ts";

const cv = (w: World, id: string) => w.convoy!.vessels.find((x) => x.id === id)!;

/** The Deux Frères `cables` off our starboard beam, both hove to, her master of `kind`; our colours `flying`; the rest far off. */
function scene(kind: MasterKind, cables: number, flying: "own" | "french" = "own", id = "deux-freres"): World {
  const w = createFirstCommand(1);
  for (const v of w.ships.slice(1)) v.ship.x += 60 * NAUTICAL_MILE;
  issueOrder(w, { kind: "make-sail", preset: "bare poles" });
  ours(w).ship.u = 0;
  const her = w.ships.find((x) => x.id === id)!, at = bodyToWorld(ours(w).ship, 0, cables * CABLE);
  Object.assign(her.ship, { x: at.x, y: at.y, u: 0 });
  issueOrder(w, { kind: "make-sail", preset: "bare poles" }, her);
  cv(w, id).master = { kind, kept: 1 };
  for (let i = 0; i < 240; i++) stepWorld(w); // sighted
  const k = ours(w).known!.list[id];
  if (k) k.named = true;
  // Put back where she was, lying to: she may have made sail meanwhile.
  const again = bodyToWorld(ours(w).ship, 0, cables * CABLE);
  Object.assign(her.ship, { x: again.x, y: again.y, u: 0, v: 0 });
  showColours(ours(w), flying);
  return w;
}

/** Steps for `seconds`, the events told. */
function run(w: World, seconds: number): string[] {
  const told: string[] = [];
  for (let i = 0; i < 2 * seconds; i++) for (const e of stepWorld(w)) { const d = describeEvent(e, w); if (d) told.push(`${e.type}: ${d}`); }
  return told;
}

describe("a summons by hail (T155, item 5)", () => {
  it("reads the user's line and its other forms as a hail to strike", async () => {
    const w = scene("ordinary", 0.7);
    for (const line of ["hail the deux freres and order her to strike", "hail the deux freres to strike", "order the deux freres to strike her colours", "summon the deux freres to strike"]) {
      const r = JSON.stringify((await interpret(line, contextFor(w), {})).reply);
      expect(r, line).toMatch(/"intent":\{"kind":"hail-boat","vessel":"deux-freres","strike":true\}/);
    }
  });

  it("within hail, a timid master strikes to it", () => {
    const w = scene("timid", 0.7), s = createSession(w);
    expect(execute(s, "hail the deux freres and order her to strike").join("\n")).toMatch(/Deux Frères ahoy! Strike your colours!/);
    run(w, 60);
    expect(cv(w, "deux-freres").state).toBe("struck");
  });

  it("within hail, a stubborn master does not, and the officer of the watch says so", () => {
    const w = scene("stubborn", 0.7), s = createSession(w);
    execute(s, "hail the deux freres and order her to strike");
    const told = run(w, 60).join("\n");
    expect(cv(w, "deux-freres").state).not.toBe("struck");
    expect(told).toMatch(/SummonsRefused: .*The Deux Frères makes no answer to our hail, sir\./);
  });

  it("beyond hail, the answer says so and nothing is hailed", () => {
    const w = scene("timid", 5), s = createSession(w);
    expect(execute(s, "hail the deux freres and order her to strike").join("\n")).toMatch(/She's beyond hail, sir: we must close her first\./);
    run(w, 60);
    expect(cv(w, "deux-freres").state).not.toBe("struck");
  });

  it("to an escort, the answer says why", () => {
    const w = scene("timid", 0.7, "own", "furet"), s = createSession(w);
    expect(execute(s, "hail the furet and order her to strike").join("\n")).toMatch(/The Furet is a man-of-war, sir: she'll strike to our guns, not to a hail\./);
  });

  it("under French colours, the first lieutenant asks to hoist our own first", () => {
    const w = scene("timid", 0.7, "french"), s = createSession(w);
    w.officers.enabled = true;
    expect(execute(s, "hail the deux freres and order her to strike").join("\n")).toMatch(/We must show our own before we summon the Deux Frères to strike\./);
    expect(execute(s, "yes").join("\n")).toMatch(/Deux Frères ahoy! Strike your colours!/);
  });
});
