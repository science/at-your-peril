/**
 * The first command's ships judged as they close (T144, docs/design/strangers-as-they-close.md): strangers when first
 * seen though the briefing names them; an escort's name supposed once she is judged a man-of-war of her rig, and
 * confirmed by her ports counted or her colours under fire.
 */
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { knownOf, nameOf, spokenName } from "../../src/orders/known.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { sail } from "./support.ts";

function firstCommand(seed = 1): World {
  const r = startLevel("first-command", { seed, autoPause: "normal", station: null, save: null, replay: null });
  if ("error" in r) throw new Error(r.error);
  return r.session.clock.world;
}
const ship = (w: World, id: string) => w.ships.find((v) => v.id === id)!;
/** Put her `nm` miles from us on our beam, lying across our line of sight (her broadside or her stern to us). */
function bring(w: World, id: string, nm: number, endOn = false): void {
  const me = ours(w).ship, her = ship(w, id).ship;
  her.x = me.x + nm * NAUTICAL_MILE;
  her.y = me.y;
  her.heading = endOn ? 90 : 0;
}

describe("the first command's ships are strangers when first seen (T144)", () => {
  it("knows none of the French by name at the start, though the briefing names them", () => {
    const w = firstCommand();
    for (const id of ["vigilante", "furet", "marie-jeanne", "deux-freres", "sainte-anne"]) {
      const k = knownOf(ours(w), id);
      if (k) expect(k.named, id).toBe(false);
    }
    expect(spokenName(w, "marie-jeanne")).not.toMatch(/Marie-Jeanne/);
  });

  it("puts the briefed name to an escort once he supposes her a man-of-war of her rig", () => {
    const w = firstCommand();
    bring(w, "vigilante", 2, true); // end-on: her ports cannot be counted
    const said = sail(w, 600).filter((e) => e.type === "MadeOut").map((e) => describeEvent(e, w));
    const k = knownOf(ours(w), "vigilante")!;
    if (k.judged!.character === "merchantman") return; // drawn wrong this time: no name to suppose
    expect(k.supposed).toBe("vigilante");
    expect(k.named).toBe(false);
    expect(nameOf(w, k)).toBe("the Vigilante");
    expect(said.join(" ")).toMatch(/looks like an? [\w-]+, sir, by [^:]+: the Vigilante, I should think\./);
  });

  it("confirms the name when her ports are counted", () => {
    const w = firstCommand();
    bring(w, "vigilante", 1.2);
    const said = sail(w, 600).filter((e) => e.type === "MadeOut").map((e) => describeEvent(e, w));
    expect(knownOf(ours(w), "vigilante")!.named).toBe(true);
    expect(said.join(" ")).toMatch(/is a gun-brig of \d+ guns, sir(: the Vigilante)?\./);
    expect(nameOf(w, knownOf(ours(w), "vigilante")!)).toBe("Vigilante");
  });

  it("confirms the name when she fires on us under her colours", () => {
    const w = firstCommand();
    bring(w, "vigilante", 2, true);
    sail(w, 600);
    const k = knownOf(ours(w), "vigilante")!;
    k.supposed = "vigilante";
    w.firedOnUs = ["vigilante"];
    k.made!.colours = { nation: "french", t: w.t };
    sail(w, 5);
    expect(k.named).toBe(true);
  });

  it("puts no name to a merchant by her look: she is the chasse-marée until her stern or her papers", () => {
    const w = firstCommand();
    bring(w, "deux-freres", 1.5);
    sail(w, 600);
    const k = knownOf(ours(w), "deux-freres")!;
    expect(k.named).toBe(false);
    expect(nameOf(w, k)).not.toMatch(/Deux/);
  });
});
