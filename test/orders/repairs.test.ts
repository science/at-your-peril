/**
 * Repairs by order (the-convoy-orders.md, 7): "plug the shot holes", "fother the leak", "repair the rigging",
 * "repair the sails", "fish the mainmast", answered by whoever's work it is. Men go to the work only by the
 * captain's order, as work parties: the hands to spare first, at no cost; then the after guns' crews. The
 * carpenter begs for hands through the first lieutenant.
 */
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { partyMen, partyOf, surplusLeft, trimmersFree } from "../../src/orders/parties.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { FISH_S, FOTHER_MEN, FOTHER_S, orderRepair, repairAnswer, repairWords, RIGGING_MEN } from "../../src/orders/repairs.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { inflowTph, holeDepth } from "../../src/orders/water.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { describeEvent } from "../../src/present/text.ts";

const D = 0.16; // m: a 32-pounder's ball, about

function holed(w: World, reach: boolean[]) {
  const r = rulingsOf(ours(w));
  r.holes = reach.map((ok, i) => ({ z: -0.8, side: i % 2 ? "larboard" : "starboard", d: D, at: w.t, ...(ok ? {} : { unreachable: true }) }));
  r.real = true;
}
function run(w: World, s: number): GameEvent[] {
  const out: GameEvent[] = [];
  for (let i = 0; i < s * 2; i++) out.push(...stepWorld(w));
  return out;
}
const quiet = () => { const w = createFirstCommand(1); w.officers.enabled = false; return w; };

describe("the work answered by whose it is", () => {
  it("the shot holes: the carpenter, with what he has plugged and what he cannot come at", () => {
    const w = quiet();
    holed(w, [true, true, false]);
    run(w, 400);
    expect(repairAnswer(w, { what: "holes" })).toEqual(["Carpenter: I'm plugging them as I find them, sir: two plugged, one I can't come at. A sail fothered over it would stop most of it, with twelve men."]);
    expect(repairAnswer(quiet(), { what: "holes" })).toEqual(["Carpenter: She's tight, sir: no shot holes below."]);
  });

  it("the rigging: the boatswain; the sails: the sailmaker", () => {
    const w = quiet();
    const r = rulingsOf(ours(w));
    r.cut = [{ group: "fore", done: 0 }, { group: "main", done: 0 }];
    expect(repairAnswer(quiet(), { what: "rigging" })).toEqual(["Boatswain: The rigging's all sound, sir."]);
    ours(w).ship.sails["fore-topsail"]!.holes = 0.2;
    expect(repairAnswer(w, { what: "sails" })).toEqual(["Sailmaker: The fore topsail is shot through, sir. I'll patch her when she's handed; to shift her, bend a new one from the sail room."]);
  });
});

describe("fothering the leak", () => {
  it("with the idlers (T138, the user): the idlers first, then the hands to spare, and he says which", () => {
    const w = quiet();
    beatToQuarters(w);
    holed(w, [false]);
    const r = orderRepair(w, ours(w), { what: "leak", from: "idlers" });
    expect(r).toMatchObject({ ok: true, men: FOTHER_MEN, idlers: 4, spare: FOTHER_MEN - 4, guns: 0 });
    expect(repairWords(r, { what: "leak", from: "idlers" })).toMatch(/^Twelve men to fother the leak, aye aye, sir: four of the idlers and eight of the hands to spare\./);
  });

  it("at quarters, twelve hands to spare, nobody missed; in twenty minutes the holes he cannot reach let in a quarter", () => {
    const w = quiet();
    beatToQuarters(w);
    holed(w, [false]);
    const spare = surplusLeft(ours(w));
    const r = orderRepair(w, ours(w), { what: "leak" });
    expect(r).toMatchObject({ ok: true, men: FOTHER_MEN, spare: FOTHER_MEN, guns: 0 });
    expect(surplusLeft(ours(w))).toBe(spare - FOTHER_MEN);
    expect(partyMen(partyOf(ours(w), "fother"))).toBe(FOTHER_MEN);
    const h = rulingsOf(ours(w)).holes![0]!;
    const before = inflowTph(h.d, holeDepth(h, 0, ours(w).cls.hull.beam));
    const out = run(w, FOTHER_S + 2);
    const told = out.find((e) => e.type === "Fothered");
    expect(told && describeEvent(told, w)).toBe("Carpenter: The sail's fothered over the leak, sir: she's taking in a quarter of what she was. The men are back at their quarters.");
    expect(h.fothered).toBeDefined();
    expect(partyOf(ours(w), "fother")).toBeUndefined();
    expect(before).toBeGreaterThan(0);
  });

  it("with no hole he cannot reach, there is nothing to fother", () => {
    const w = quiet();
    holed(w, [true]);
    expect(orderRepair(w, ours(w), { what: "leak" })).toEqual({ ok: false, why: "nothing" });
  });

  it("the hands to spare used up, the rest come from the sail trimmers she can spare (T131)", () => {
    const w = quiet();
    beatToQuarters(w);
    holed(w, [false]);
    const spare = surplusLeft(ours(w));
    ours(w).parties = [{ id: "other", from: { surplus: spare - 4 }, since: 0 }];
    expect(orderRepair(w, ours(w), { what: "leak" })).toMatchObject({ ok: true, men: 12, spare: 4, trimmers: 8, guns: 0 });
  });

  it("too few hands to spare and sail trimmers: nobody taken, and he asks before the guns (T131)", () => {
    const w = quiet();
    beatToQuarters(w);
    holed(w, [false]);
    const me = ours(w), spare = surplusLeft(me);
    me.parties = [{ id: "other", from: { surplus: spare - 2, trimmers: trimmersFree(me) }, since: 0 }];
    const r = orderRepair(w, me, { what: "leak" });
    expect(r).toMatchObject({ ok: false, why: "short", short: 10, spare: 2 });
    expect(partyOf(me, "fother")).toBeUndefined();
    expect(repairWords(r, { what: "leak" })).toMatch(/^Fother the leak, sir: there are only two hands to spare\. Shall I take ten from the after guns' crews\?/);
  });

  it("'from the guns' named takes them from the guns at once (T131)", () => {
    const w = quiet();
    beatToQuarters(w);
    holed(w, [false]);
    const me = ours(w), spare = surplusLeft(me);
    me.parties = [{ id: "other", from: { surplus: spare }, since: 0 }];
    expect(orderRepair(w, me, { what: "leak", from: "guns" })).toMatchObject({ ok: true, men: 12, spare: 0, guns: 12, trimmers: 0 });
  });
});

describe("hands for the boatswain", () => {
  it("six men to the rigging knot each brace twice as fast; with the rigging sound they go back", () => {
    const plain = quiet(), helped = quiet();
    for (const w of [plain, helped]) rulingsOf(ours(w)).cut = [{ group: "fore", done: 0 }, { group: "main", done: 0 }];
    expect(orderRepair(helped, ours(helped), { what: "rigging", men: RIGGING_MEN })).toMatchObject({ ok: true, men: RIGGING_MEN });
    stepWorld(plain); stepWorld(helped);
    const span = (w: World) => rulingsOf(ours(w)).cut[0]!.done - w.t;
    expect(span(helped) / span(plain)).toBeCloseTo(0.5, 2);
    run(helped, 3600);
    expect(rulingsOf(ours(helped)).cut).toHaveLength(0);
    expect(partyOf(ours(helped), "rigging")).toBeUndefined();
  });

  it("the boatswain asks for them in his answer, with two pieces or more waiting", () => {
    const w = quiet();
    rulingsOf(ours(w)).cut = [{ group: "fore", done: 0 }, { group: "main", done: 0 }];
    expect(repairAnswer(w, { what: "rigging" })).toEqual(["Boatswain: Two braces and sheets cut, sir: my mates are knotting them one by one. Six more hands and it would go twice as fast."]);
  });
});

describe("fishing a mast", () => {
  it("a wounded lower mast is fished in forty minutes by twelve men, and has back half the strength it lost", () => {
    const w = quiet();
    ours(w).ship.wounded = { "main-lower": 0.4 };
    expect(orderRepair(w, ours(w), { what: "mast", section: "main-lower" })).toMatchObject({ ok: true, men: 12 });
    const out = run(w, FISH_S.lower + 2);
    expect(ours(w).ship.wounded!["main-lower"]).toBeCloseTo(0.7, 6);
    const told = out.find((e) => e.type === "MastFished");
    expect(told && describeEvent(told, w)).toBe("Carpenter: The mainmast's fished, sir: she'll bear more than she did, though not what she was.");
    expect(partyOf(ours(w), "fish:main-lower")).toBeUndefined();
    // Once fished, not again.
    expect(orderRepair(w, ours(w), { what: "mast", section: "main-lower" })).toEqual({ ok: false, why: "fished" });
  });

  it("a sound mast is not fished", () => {
    const w = quiet();
    expect(orderRepair(w, ours(w), { what: "mast", section: "fore-lower" })).toEqual({ ok: false, why: "sound" });
  });
});

describe("in the game", () => {
  function play(): Session {
    const r = startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null });
    if ("error" in r) throw new Error(r.error);
    return r.session;
  }

  it("the carpenter begs for hands through the first lieutenant; yes fothers the leak", () => {
    const s = play();
    const w = s.clock.world;
    execute(s, "beat to quarters");
    holed(w, [false]);
    execute(s, "put eight men on the pumps from the guns"); // the hands to spare kept free for the carpenter (T131)
    const said = execute(s, "wait 11").join("\n");
    expect(said).toContain("Mr Ashby (1st Lieut.): The carpenter begs for hands, sir: there's a shot hole below he can't come at. Shall I give him twelve of the hands to spare to fother it?");
    const yes = execute(s, "yes").join("\n");
    expect(yes).toContain("Twelve men to fother the leak, aye aye, sir, of the hands to spare.");
    expect(partyMen(partyOf(ours(w), "fother"))).toBe(12);
  });

  it("ordered with too few hands to spare and trimmers, he asks; yes takes them from the guns (T131)", () => {
    const s = play();
    const w = s.clock.world;
    execute(s, "beat to quarters");
    holed(w, [false]);
    const me = ours(w);
    me.parties = [{ id: "other", from: { surplus: surplusLeft(me), trimmers: trimmersFree(me) }, since: 0 }];
    const said = execute(s, "fother the leak").join("\n");
    expect(said).toContain("Fother the leak, sir: the hands to spare are all at work. Shall I take twelve from the after guns' crews?");
    expect(partyOf(me, "fother")).toBeUndefined();
    const yes = execute(s, "yes").join("\n");
    expect(yes).toContain("from the after guns' crews");
    expect(Object.keys(partyOf(me, "fother")!.from).every((g) => g !== "surplus" && g !== "trimmers")).toBe(true);
    expect(partyMen(partyOf(me, "fother"))).toBe(12);
  });

  it("the carpenter's request from the after guns' crews names what it would leave, as yes then does (T147, fault 10)", () => {
    const s = play();
    const w = s.clock.world;
    execute(s, "beat to quarters");
    holed(w, [false]);
    execute(s, "put eight men on the pumps from the guns");
    const me = ours(w);
    me.parties = [...(me.parties ?? []), { id: "other", from: { surplus: surplusLeft(me), trimmers: trimmersFree(me) }, since: 0 }];
    const said = execute(s, "wait 11").join("\n");
    const asked = /The carpenter begs for hands, sir: there's a shot hole below he can't come at\. Shall I give him twelve from the after guns' crews to fother it\?( That would leave the [\w-]+ aftermost pairs? of guns without (?:a )?crews?\.| Every pair would keep a crew, the slower for it\.| The idlers would make up their crews[^.]*\.)/.exec(said);
    expect(asked, said).not.toBeNull();
    const yes = execute(s, "yes").join("\n");
    const left = /That leaves the ([\w-]+) aftermost pairs? of guns/.exec(yes)?.[1];
    if (left) expect(asked![1]).toContain(`the ${left} aftermost`);
  });

  it("'fish the mainmast' is answered and the men sent", () => {
    const s = play();
    ours(s.clock.world).ship.wounded = { "main-lower": 0.5 };
    expect(execute(s, "fish the mainmast").join("\n")).toContain("Mr Robert Ashby, first lieutenant: Fish the mainmast, aye aye, sir: twelve men of the watch to the carpenter. Forty minutes.");
  });
});
