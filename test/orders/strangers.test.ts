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
import { quartersWords } from "../../src/present/view.ts";
import { ensureGuns } from "../../src/orders/guns.ts";
import { stepConvoy } from "../../src/orders/convoy.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { sail } from "./support.ts";
import { execute, type Session } from "../../src/cli/session.ts";

function session(seed = 1): Session {
  const r = startLevel("first-command", { seed, autoPause: "normal", station: null, save: null, replay: null });
  if ("error" in r) throw new Error(r.error);
  return r.session;
}
const firstCommand = (seed = 1): World => session(seed).clock.world;
/** Put her `nm` miles off at `rel` degrees from our bow, broadside on to us. */
function place(w: World, id: string, nm: number, rel: number): void {
  const me = ours(w).ship, her = ship(w, id).ship, b = ((me.heading + rel) * Math.PI) / 180;
  her.x = me.x + nm * NAUTICAL_MILE * Math.sin(b);
  her.y = me.y + nm * NAUTICAL_MILE * Math.cos(b);
  her.heading = me.heading + rel + 90;
}
/** The other French put far off, out of sight. */
function clearSea(w: World, keep: string[]): void {
  for (const v of w.ships) if (v !== ours(w) && !keep.includes(v.id)) { v.ship.x += 60 * NAUTICAL_MILE; }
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

describe("a stranger's name is not told before it is read (docs/review/mission-1-newcomer.md)", () => {
  it("in the line that says what the guns are about, nor in the first lieutenant's warning as she is left struck", () => {
    const s = session(), w = s.clock.world;
    clearSea(w, ["marie-jeanne"]);
    place(w, "marie-jeanne", 0.3, 90);
    sail(w, 5);
    execute(s, "hoist our colours"); execute(s, "beat to quarters");
    ours(w).quarters!.readyAt = w.t;
    Object.assign(ensureGuns(ours(w)), { target: "marie-jeanne", fire: "as-they-bear" });
    const line = quartersWords(w)!;
    expect(line).toContain("firing as they bear at the ");
    expect(line).not.toContain("Marie");
    const mj = w.convoy!.vessels.find((x) => x.id === "marie-jeanne")!;
    Object.assign(mj, { state: "struck", struckAt: w.t });
    place(w, "marie-jeanne", 0.65, 90);
    const said = stepConvoy(w, []).filter((e) => e.type === "StruckLeftBehind").map((e) => describeEvent(e, w));
    expect(said).toHaveLength(1);
    expect(said[0]).toMatch(/is not yet ours, sir/);
    expect(said[0]).not.toContain("Marie");
  });
});

describe("sails alike told apart, and a briefed name given before she is made out (T144)", () => {
  it("calls strangers alike by where they lie", () => {
    const w = firstCommand();
    clearSea(w, ["deux-freres", "marie-jeanne"]);
    place(w, "deux-freres", 1.2, 45);
    place(w, "marie-jeanne", 1.2, -90);
    sail(w, 120);
    const a = nameOf(w, knownOf(ours(w), "deux-freres")!), b = nameOf(w, knownOf(ours(w), "marie-jeanne")!);
    // By where they lie, or by the period's words for two in company (T150).
    expect(a).toMatch(/^the (?:(?:head|stern|weather|leeward)most [\w-é ]+|[\w-é ]+ on the starboard bow)$/);
    expect(b).toMatch(/^the (?:(?:head|stern|weather|leeward)most [\w-é ]+|[\w-é ]+ on the larboard beam)$/);
    expect(a).not.toBe(b);
  });

  it("takes an order to the one on the starboard bow, or the nearest", () => {
    const s = session(), w = s.clock.world;
    clearSea(w, ["deux-freres", "marie-jeanne"]);
    place(w, "deux-freres", 1.2, 45);
    place(w, "marie-jeanne", 1.6, -90);
    sail(w, 120);
    const name = nameOf(w, knownOf(ours(w), "deux-freres")!);
    const said = execute(s, `close ${name}`).join("\n");
    expect(said).not.toMatch(/Which/);
    const nearest = execute(s, `close the nearest ${name.replace(/^the (?:\w+most )?| on the starboard bow$/g, "")}`).join("\n");
    expect(nearest).not.toMatch(/Which|understand/);
  });

  it("takes the only sail of her rig as likeliest when the order names an escort not yet made out", () => {
    const s = session(), w = s.clock.world;
    clearSea(w, ["vigilante"]);
    place(w, "vigilante", 2, 45);
    sail(w, 90); // her rig read, not yet what she looks to be
    expect(knownOf(ours(w), "vigilante")!.supposed).toBeUndefined();
    const said = execute(s, "close the Vigilante").join("\n");
    expect(said).toMatch(/The brig on the starboard bow is likeliest her, sir\./);
    expect(said).not.toMatch(/Which/);
  });

  it("asks which when no sail of her rig is made out, or two are", () => {
    const s = session();
    expect(execute(s, "close the Vigilante").join("\n")).toMatch(/Which is the Vigilante, sir\? We've not made her out yet\./);
  });
});

describe("no French name said before our people know it (T144)", () => {
  it("in the ruse's first hour and the closing of the gun-brig, every line naming one comes after she is known, supposed or taken", () => {
    const s = session(), w = s.clock.world;
    const fold = (x: string) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const early: string[] = [];
    const lines = ["hoist French colours", "beat to quarters", "close the nearest strange sail", "next 20", "run out the guns",
      "keep station on her larboard beam, half a cable off", ...Array(40).fill("wait 1"), "hoist our colours", ...Array(20).fill("wait 1"),
      "close the Vigilante", ...Array(30).fill("wait 1")];
    for (const line of lines) for (const said of execute(s, line)) for (const n of w.briefing!.names) {
      if (!fold(said).includes(fold(n.name)) || /Which is the/.test(said)) continue;
      const k = knownOf(ours(w), n.id);
      if (!(k?.named || k?.supposed === n.id || w.convoy?.vessels.some((c) => c.id === n.id && c.state === "taken"))) early.push(`[${line}] ${said}`);
    }
    expect(early).toEqual([]);
  });
});
