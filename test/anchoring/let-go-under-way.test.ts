/**
 * An anchor let go while she is being sailed somewhere (found by a playtest, 2026-12-26). "Make for the cove", then "drop anchor" as she tacked: the master let go, and went on making for the
 * cove, calling "Hands wear ship!" and box-hauling her for an hour and forty minutes at the end of her cable. The anchor ends the order she was sailing by.
 */
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute } from "../../src/cli/session.ts";
import { tackleOf } from "../../src/orders/anchors.ts";
import { toKnots } from "../../src/core/units.ts";
import { ours } from "../../src/orders/world.ts";

function sailingIn(minutes: number, tacking = false) {
  const r = startLevel("landing", { seed: 3, autoPause: "off", station: null, save: null }); if ("error" in r) throw new Error(r.error);
  const s = r.session, v = ours(s.clock.world), say = (l: string) => execute(s, l).join("\n");
  say("bend the cables"); say("make for the cove");
  for (let i = 0; i < minutes || (tacking && i < 120 && (!v.crew.manoeuvre || v.crew.manoeuvre.done)); i++) say("wait 1");
  return { s, v, say };
}

describe("an anchor let go under way", () => {
  it.each([["while she tacks", true], ["on a steady course", false]])("%s: the order she sailed by is ended, the sail comes off her, and nobody sails her again", (_, tacking) => {
    const p = sailingIn(30, tacking); expect(p.v.order?.spec.kind).toBe("make-for"); if (tacking) expect(p.v.crew.manoeuvre?.kind).toBe("tack");
    expect(p.say("drop anchor")).toMatch(/Let go, sir\..*I'll get the sail off her\./);
    expect(p.v.order).toBeNull(); expect(p.v.crew.route).toBeNull(); expect(p.v.crew.manoeuvre).toBeNull();
    let said = ""; for (let i = 0; i < 60; i++) said += `${p.say("wait 1")}\n`;
    expect(said).not.toMatch(/Hands (?:wear|about) ship|in irons|box-haul|not stay|tacks and sheets/); expect(said).toMatch(/Brought up, sir/);
    expect(tackleOf(p.v).some((a) => a.where === "down" && !a.dragging)).toBe(true); expect(Object.values(p.v.ship.sails).filter((x) => x.stage === "set")).toEqual([]);
  });

  it("at anchor in a tideway the boat is not to be helped by heaving to: the tide is named, and the risk is his to take", () => {
    const p = sailingIn(30); p.say("drop anchor"); for (let i = 0; i < 60; i++) p.say("wait 1");
    p.v.ship.u = 2.2 / toKnots(1);
    const said = p.say("hoist out the cutter");
    expect(said).toMatch(/The tide's running past us at .+: I'll lower her when it eases, or now, if you'll take the risk\. \(lower her now\)/);
    expect(said).not.toMatch(/heave to|way on/); expect(p.s.clock.world.officers.inquiry?.kind).not.toBe("way-on-for-boat");
  });
});
