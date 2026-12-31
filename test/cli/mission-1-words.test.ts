/**
 * What a stranger typed in the first mission and was not understood in (docs/review/mission-1-newcomer.md): three plays of the live site, where nothing but the lexicon
 * reads him. Each line is said to the game in the state it was typed in, and what comes back is what one of his officers would answer.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { contextFor } from "../../src/command/context.ts";
import { interpretOffline } from "../../src/command/interpret.ts";
import { CABLE } from "../../src/core/units.ts";
import type { Directive } from "../../src/orders/directive.ts";
import { rulingsOf, type Ruling } from "../../src/orders/rulings.ts";
import { keepKnown } from "../../src/orders/known.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { knowTheFrench } from "../support/briefed.ts";

const ruling = (r: Partial<Ruling>): Ruling => ({ t: 0, by: "pelican", kind: "through", men: 0, ...r });
function start(): Session {
  const r = startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null });
  if ("error" in r) throw new Error(r.error);
  return r.session;
}
const put = (w: World, id: string, x: number, y: number) => Object.assign(w.ships.find((v) => v.id === id)!.ship, { x: ours(w).ship.x + x * CABLE, y: ours(w).ship.y + y * CABLE });
/** At the guns, the Vigilante a cable or two off and engaged, the Furet beyond. */
function fight(): Session {
  const s = knowTheFrench(start()), w = s.clock.world;
  put(w, "vigilante", 3, 1); put(w, "furet", 14, 8);
  for (const l of ["hoist our colours", "beat to quarters", "engage the Vigilante", "wait 7"]) execute(s, l);
  w.officers.inquiry = null;
  return s;
}
/** The orders in a line, as read in this world; null when it is not read. */
function read(w: World, line: string): unknown {
  const r = interpretOffline(line, contextFor(w));
  if (r.unresolved || r.reply.kind !== "directive") return null;
  const all: unknown[] = [];
  for (let d: Directive | undefined = r.reply.directive; d; d = d.then) all.push(d.intent);
  return all.length === 1 ? all[0] : all;
}
const TASK = { kind: "ask", about: "task" }, SIGHT = { kind: "ask", about: "sight" };

describe("in the fight", () => {
  let w: World;
  beforeAll(() => { w = fight().clock.world; });
  const VIG = "vigilante";
  it.each<[string, unknown]>([
    // What he asks.
    ["What should we do next?", TASK],
    ["Hurrah! What now, Mr Ashby?", { ...TASK }],
    ["How do I beat her?", TASK],
    ["Are we in range of the Vigilante?", { kind: "ask", about: "guns-bear", of: VIG }],
    ["is she in range", { kind: "ask", about: "guns-bear" }],
    ["Which way is the Vigilante?", { kind: "make-of", vessel: VIG }],
    ["Did we hit her?", { kind: "make-of", vessel: VIG }],
    ["How badly is the Vigilante hurt?", { kind: "make-of", vessel: VIG }],
    ["what damage have we done to her", { kind: "make-of", vessel: VIG }],
    ["What will she do, Mr Ashby?", { kind: "make-of", vessel: VIG }],
    ["Is the Vigilante still ours?", { kind: "ask", about: "struck", of: VIG }],
    ["Why have we turned away from her?", { kind: "ask", about: "intentions" }],
    ["Why west-northwest?", { kind: "ask", about: "intentions" }],
    ["Which way is the enemy?", { kind: "make-of", vessel: VIG }],
    ["Where are they?", SIGHT],
    ["Where did the merchantmen go?", SIGHT],
    ["Where would the convoy have run to, Mr Penhallow?", SIGHT],
    ["Which way did they go?", SIGHT],
    // The guns.
    ["Load the guns with round shot and run them out", [{ kind: "load", shot: "round" }, { kind: "guns", work: "run-out" }]],
    ["Get the guns ready", { kind: "guns", work: "run-out" }],
    ["Hold your fire until we are close", { kind: "fire", how: "as-they-bear", within: "effective" }],
    ["Fire as they bear at both of them", { kind: "fire", how: "as-they-bear", any: true }],
    ["shoot both of them", { kind: "fire", how: "as-they-bear", any: true }],
    ["fire at everything", { kind: "fire", how: "as-they-bear", any: true }],
    ["keep attacking", { kind: "fire", how: "engage" }],
    ["fight on! give them everything we've got", { kind: "fire", how: "engage" }],
    ["clear the decks for action", { kind: "quarters", beat: "to" }],
    // Laying her for it.
    ["Turn so that our guns can hit her", { kind: "yaw" }],
    ["attack the nearest ship", { kind: "fire", how: "engage", target: VIG }],
    ["attack the closest enemy", { kind: "fire", how: "engage", target: VIG }],
    ["get closer to the enemy", { kind: "keep-station", target: VIG, mode: "close" }],
    ["get closer to the Vigilante", { kind: "keep-station", target: VIG, mode: "close" }],
    // Out of it.
    ["retreat", { kind: "keep-station", target: VIG, mode: "separate" }],
    ["run away!", { kind: "keep-station", target: VIG, mode: "separate" }],
    ["break off the action", { kind: "keep-station", target: VIG, mode: "separate" }],
    ["get us out of here", { kind: "keep-station", target: VIG, mode: "separate" }],
    ["disengage", { kind: "keep-station", target: VIG, mode: "separate" }],
    ["escape to the south", { kind: "steer", course: { kind: "absolute", deg: 180 } }],
  ])("%s", (line, intent) => {
    const got = read(w, line);
    expect(got).not.toBeNull();
    expect(got).toMatchObject(intent as object);
  });

  it("takes nothing for more than it says", () => {
    for (const l of ["don't retreat", "never give them everything we've got", "why retreat", "should we run away", "hold your fire until I say"]) {
      expect(JSON.stringify(read(w, l)) ?? "", l).not.toMatch(/"mode":"separate"|"engage"|"effective"/);
    }
  });
});

describe("what comes back", () => {
  it("our broadside to be brought to bear, and no anchor down: she is yawed, and nobody speaks of a spring", () => {
    const s = fight();
    expect(execute(s, "Bring our broadside to bear on her").join("\n")).not.toMatch(/spring|cable, sir\./);
  });

  it("a signal he doesn't know: there's no answer to give, and time can be gained", () => {
    const s = fight();
    s.clock.world.convoy!.challenge = { by: "vigilante", since: s.clock.world.t } as never;
    for (const l of ["Can we answer the signal somehow?", "what do we answer?", "answer the private signal"]) expect(execute(s, l).join("\n"), l).toMatch(/no answer to give her.*\(gain time\)/);
  });

  it("home before they've struck: why not, by names that are known, and where she was lost", () => {
    expect(execute(start(), "can we go home now?").join("\n")).toContain("The convoy's warships have not struck, sir.");
    const s = fight(), w = s.clock.world;
    put(w, "furet", 400, 0); put(w, "vigilante", 380, 0); keepKnown(w, ours(w));
    expect(execute(s, "make for port").join("\n")).toMatch(/The Vigilante and the Furet have not struck, sir, and we've lost sight of them\./);
  });

  it("the chase given up: she's kept as she goes, till he says where", () => {
    const s = fight();
    execute(s, "chase the Furet");
    for (const l of ["Break off the chase", "We are not gaining on her. Break off the chase"]) expect(read(s.clock.world, l), l).toMatchObject({ kind: "steer", course: { kind: "relative", deg: 0 } });
    for (const l of ["Can we catch her?", "are we gaining on her"]) expect(read(s.clock.world, l), l).toMatchObject({ kind: "make-of" });
  });

  it("nearer, with a ship engaged: nearer to her", () => {
    const s = fight();
    expect(execute(s, "get closer!").join("\n")).toMatch(/Close Vigilante to/);
  });

  it("we surrender: the answer there is, and not that it isn't understood", () => {
    for (const l of ["I surrender", "we surrender!", "I want to surrender the ship"]) expect(execute(fight(), l).join("\n"), l).toMatch(/the game gives none/);
  });

  it("how badly she is hurt: what can be seen of it from our deck", () => {
    const s = fight(), w = s.clock.world, log = rulingsOf(w.ships.find((v) => v.id === "vigilante")!).log;
    for (let i = 0; i < 9; i++) log.push(ruling({ kind: "sail", sail: "main-topsail" }));
    expect(execute(s, "How badly is she hurt?").join("\n")).toMatch(/her canvas full of holes/);
  });

  it("a course asked by how far, and answered in degrees, is so far to that hand and no compass course", () => {
    const s = start(), w = s.clock.world, h = ours(w).ship.heading;
    expect(execute(s, "turn left").join("\n")).toContain("How far to larboard, sir?");
    execute(s, "90 degrees");
    const o = ours(w).crew.helm.order as { heading: number };
    expect(Math.round(((h - o.heading) + 360) % 360)).toBe(90);
  });

  it("the lost are given with where they were last seen", () => {
    const s = fight(), w = s.clock.world;
    put(w, "furet", 400, 0); keepKnown(w, ours(w));
    for (let i = 0; i < 4; i++) execute(s, "wait 1");
    expect(execute(s, "where are they?").join("\n")).toMatch(/Lost to sight: Furet, last seen [NESWby ]+, [\w ]+ from here/);
  });
});

describe("five strange sails at the start", () => {
  it.each(["Head for the nearest one, please, and let us get a better look at her", "Go towards the closest ship", "head for the nearest", "follow the nearest sail"])("%s", (line) => {
    const s = start();
    execute(s, "wait 1");
    const got = read(s.clock.world, line) as { kind: string; target?: string };
    expect(["make-for", "keep-station", "chase"]).toContain(got?.kind);
  });

  it("a sail by her letter, however he goes to her", () => {
    const s = start(), w = s.clock.world;
    execute(s, "wait 2");
    const k = Object.values(ours(w).known!.list).find((x) => x.tag)!;
    for (const l of [`go to ${k.tag}`, `head for ${k.tag}`, `sail to ${k.tag}`]) expect(read(w, l), l).toMatchObject({ kind: "make-for" });
  });

  it("the enemy, before any is made out: what there is in sight", () => {
    const s = start();
    execute(s, "wait 1");
    for (const l of ["Which way is the enemy?", "where is the enemy"]) expect(read(s.clock.world, l), l).toMatchObject(SIGHT);
  });

  it("away, or nearer, with no ship in hand: which, and not that it isn't understood", () => {
    const s = start();
    execute(s, "wait 1");
    for (const l of ["run away", "retreat", "Break off the action"]) expect(execute(s, l).join("\n"), l).toMatch(/Which vessel, sir/);
    expect(execute(s, "Oops, wrong way, turn around").join("\n")).toMatch(/Tack or wear/);
  });

  it("to look for them: where they were last seen, or what there is in sight", () => {
    for (const l of ["Search for the convoy", "find them again", "look for the merchantmen"]) expect(read(start().clock.world, l), l).toMatchObject(TASK);
  });
});

describe("the game's own matters", () => {
  it("time to be hurried, and the day to be begun again: the control says how", () => {
    for (const l of ["speed up time", "skip ahead", "make time go faster", "fast forward"]) expect(execute(start(), l).join("\n"), l).toMatch(/^\(.*x20.*next.*\)$/);
    for (const l of ["start over", "restart the mission", "can I try this again?", "begin again"]) expect(execute(start(), l).join("\n"), l).toMatch(/^\(.*quit.*\)$/);
  });
});
