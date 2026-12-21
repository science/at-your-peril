/**
 * An officer sent aloft with a glass (T133, question 6; docs/design/the-glass-far-off.md): while he is at the
 * masthead it reads her stages with a glass, and he reports from there; he is away from the deck, coming down when
 * the people go to quarters or when his boat is called away.
 */
import { describe, expect, it } from "vitest";
import { F5_WEATHERLINESS, frigateAtSea, sail } from "./support.ts";
import { addVessel, ours, type World } from "../../src/orders/world.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { canMakeOut } from "../../src/orders/stages.ts";
import { callDown, CLIMB_S, glassAloft, sendAloft } from "../../src/orders/aloft.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { describeEvent } from "../../src/present/text.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";

const miles = (n: number) => n * NAUTICAL_MILE;

/** A very clear day of thirty miles; a brig hull down from our deck, `nm` miles east, broadside on, not yet in the book. */
function brigOff(nm: number): World {
  const w = frigateAtSea({ preset: "bare poles", speedKn: 0, heading: 0 });
  w.visibility = { clear: miles(30) };
  const me = ours(w).ship;
  const b = addVessel(w, { id: "brig", cls: ALBATROSS, name: "Sylphe", preset: "bare poles", heading: 0, speedKn: 0, x: me.x + miles(40), y: me.y, weatherliness: F5_WEATHERLINESS });
  b.nation = "french";
  sail(w, 30);
  b.ship.x = me.x + miles(nm);
  return w;
}
const brig = (w: World) => w.ships.find((v) => v.id === "brig")!;

describe("an officer aloft with a glass (T133)", () => {
  it("goes up in a minute, and the masthead then reads with a glass what it could not by eye", () => {
    const w = brigOff(15);
    // At fifteen miles her courses are below the deck's horizon; the masthead by eye cannot make out her rig.
    expect(canMakeOut(w, ours(w), "deck", brig(w), "rig")).toBe(false);
    expect(canMakeOut(w, ours(w), "masthead", brig(w), "rig")).toBe(false);
    const r = sendAloft(w);
    expect(r).toEqual({ ok: true, officer: "Mr Lisle" });
    expect(glassAloft(w, ours(w))).toBe(false);
    sail(w, CLIMB_S + 1);
    expect(glassAloft(w, ours(w))).toBe(true);
    expect(canMakeOut(w, ours(w), "masthead", brig(w), "rig")).toBe(true);
  });

  it("reports from the masthead in his own name", () => {
    const w = brigOff(15);
    sendAloft(w);
    const said = sail(w, 600).filter((e) => e.type === "MadeOut").map((e) => describeEvent(e, w));
    expect(said[0]).toBe("Mr Lisle, at the masthead: Deck there! The strange sail is a brig, sir.");
  });

  it("is not sent twice, and is called down", () => {
    const w = brigOff(15);
    sendAloft(w);
    expect(sendAloft(w)).toEqual({ ok: false, why: "already", officer: "Mr Lisle" });
    expect(callDown(w)).toEqual({ ok: true, officer: "Mr Lisle" });
    expect(ours(w).aloft).toBeUndefined();
    expect(callDown(w)).toEqual({ ok: false });
  });

  it("comes down to his guns when the people go to quarters, and is not sent up at quarters", () => {
    const w = brigOff(15);
    sendAloft(w);
    sail(w, CLIMB_S + 1);
    beatToQuarters(w);
    const down = sail(w, 5).filter((e) => e.type === "AloftDown");
    expect(down.map((e) => describeEvent(e, w))).toEqual(["Officer of the watch: Mr Lisle has come down from the masthead to his guns, sir."]);
    expect(ours(w).aloft).toBeUndefined();
    expect(sendAloft(w)).toEqual({ ok: false, why: "quarters", officer: "Mr Lisle" });
  });
});
