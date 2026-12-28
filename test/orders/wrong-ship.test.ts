/**
 * T184: orders that stay on the wrong ship. An order naming a briefed ship goes to the sail our people take for her; made
 * out later to be another, the officer of the watch says so and offers to go for the right one, and "yes" moves every
 * order that named her. And the first lieutenant's word when an enemy fires on us and the guns have no order for her.
 */
import { idleGunsChecks } from "../../src/orders/wrong-ship.ts";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { knownOf, likeliestFor } from "../../src/orders/known.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { gunsOf } from "../../src/orders/guns.ts";
import { sail } from "./support.ts";
import { keptGame } from "../support/kept.ts";

function session(seed = 1): Session {
  const r = startLevel("first-command", { seed, autoPause: "off", station: null, save: null, replay: null });
  if ("error" in r) throw new Error(r.error);
  return r.session;
}
const ship = (w: World, id: string) => w.ships.find((v) => v.id === id)!;
const say = (s: Session, line: string) => execute(s, line).join("\n");
/** Put her `nm` miles off at `rel` degrees from our bow, broadside on to us and lying still. */
function place(w: World, id: string, nm: number, rel: number): void {
  const me = ours(w).ship, her = ship(w, id).ship, b = ((me.heading + rel) * Math.PI) / 180;
  her.x = me.x + nm * NAUTICAL_MILE * Math.sin(b);
  her.y = me.y + nm * NAUTICAL_MILE * Math.cos(b);
  her.heading = me.heading + rel + 90;
}
function clearSea(w: World, keep: string[]): void {
  for (const v of w.ships) if (v !== ours(w) && !keep.includes(v.id)) v.ship.x += 60 * NAUTICAL_MILE;
}

/** The Deux Frères taken for the Furet, and the orders to close and to fire given her; the Furet still far off. Played once, each test given its own copy. */
const mistakenOnce = keptGame(session, (s) => {
  const w = s.clock.world;
  clearSea(w, ["deux-freres"]);
  place(w, "deux-freres", 2, 40);
  sail(w, 90);
  const k = knownOf(ours(w), "deux-freres")!;
  k.supposed = "furet";
  for (const l of ["hoist our colours", "beat to quarters", "close the Furet"]) say(s, l);
  for (let i = 0; i < 8; i++) say(s, "wait 1");
  k.supposed = "furet";
  delete k.judged;
  say(s, "run out the guns");
  say(s, "fire at the Furet as they bear");
});
const mistaken = (): Session => mistakenOnce().s;
/** The real Furet comes in sight close enough for her ports to be counted. */
function bringFuret(s: Session): string {
  const w = s.clock.world, me = ours(w).ship, her = ship(w, "furet").ship;
  her.x = me.x - 1.1 * NAUTICAL_MILE; her.y = me.y; her.heading = 0;
  let said = "";
  const open = () => w.officers.inquiry?.kind;
  for (let i = 0; i < 15 && open() !== "wrong-ship"; i++) {
    said += say(s, "wait 1") + "\n";
    // The master's word on her sail stands until it is answered, as it would for the captain.
    if (open() === "fighting-sail") said += say(s, "no") + "\n";
  }
  return said;
}

describe("a sail that cannot be her is not taken for her", () => {
  it("a chasse-marée whose ports are counted is not likeliest the armed lugger", () => {
    const s = session(), w = s.clock.world;
    clearSea(w, ["deux-freres"]);
    place(w, "deux-freres", 1, 45);
    sail(w, 300);
    const k = knownOf(ours(w), "deux-freres")!;
    expect(k.made?.force).toBeDefined();
    expect(likeliestFor(w, ours(w), "furet")).toBeNull();
    expect(say(s, "close the Furet")).toMatch(/Which is the Furet, sir\? We've not made her out yet\./);
    // A merchant's name may still be put to her.
    expect(likeliestFor(w, ours(w), "deux-freres")?.id).toBe("deux-freres");
  });
  it("nor is one he judges a merchantman", () => {
    const s = session(), w = s.clock.world;
    clearSea(w, ["deux-freres"]);
    place(w, "deux-freres", 2.5, 45);
    sail(w, 90);
    const k = knownOf(ours(w), "deux-freres")!;
    delete k.made!.force;
    k.judged = { ...(k.judged ?? {}), character: "merchantman" } as typeof k.judged;
    expect(likeliestFor(w, ours(w), "furet")).toBeNull();
  });
});

describe("one sail at a time is called by a name", () => {
  it("the Furet known, no other sail is supposed her", () => {
    const s = mistaken(), w = s.clock.world;
    bringFuret(s);
    expect(knownOf(ours(w), "furet")!.named).toBe(true);
    expect(Object.values(ours(w).known!.list).filter((k) => k.supposed === "furet")).toEqual([]);
  });
});

describe("the right ship made out after the order was given", () => {
  it("the officer of the watch says so by name, and offers to go for her; yes moves the course and the guns", () => {
    const s = mistaken(), w = s.clock.world;
    expect(gunsOf(ours(w)).target).toBe("deux-freres");
    const said = bringFuret(s);
    expect(w.officers.inquiry?.kind).toBe("wrong-ship");
    expect(said).toMatch(/Officer of the watch: The sail we took for the Furet is another, sir: that's the Furet, [^.]+\. Shall we go for her\?/);
    const yes = say(s, "yes");
    expect(yes).toMatch(/Close (?:the )?Furet/);
    expect(gunsOf(ours(w)).target).toBe("furet");
    expect(gunsOf(ours(w)).fire).toBe("as-they-bear");
    expect(ours(w).order?.spec).toMatchObject({ target: "furet" });
  });
  it("no leaves them as they are, and he does not ask again", () => {
    const s = mistaken(), w = s.clock.world;
    bringFuret(s);
    say(s, "no");
    let again = 0;
    for (let i = 0; i < 20; i++) { say(s, "wait 1"); if (w.officers.inquiry?.kind === "wrong-ship") again++; }
    expect(again).toBe(0);
    expect(gunsOf(ours(w)).target).not.toBe("furet");
  });
  it("says nothing when the sail taken for her was the right one", () => {
    const s = session(), w = s.clock.world;
    clearSea(w, ["furet"]);
    place(w, "furet", 1.8, 40);
    sail(w, 90);
    say(s, "close the Furet");
    let asked = false;
    for (let i = 0; i < 40; i++) { say(s, "wait 1"); asked ||= w.officers.inquiry?.kind === "wrong-ship"; }
    expect(knownOf(ours(w), "furet")!.named).toBe(true);
    expect(asked).toBe(false);
  });
  it("nor when the captain never named her: the nearest sail closed, and the Furet made out", () => {
    const s = session(), w = s.clock.world;
    clearSea(w, ["deux-freres"]);
    place(w, "deux-freres", 2, 40);
    sail(w, 90);
    say(s, "close the nearest strange sail");
    bringFuret(s);
    expect(w.officers.inquiry?.kind).not.toBe("wrong-ship");
  });
});

describe("the guns idle under an enemy's fire", () => {
  /** The Furet known and firing on us within reach; our guns out and loaded, laid on nothing. Played once, as `mistaken`. */
  const underFireOnce = keptGame(session, (s) => {
    const w = s.clock.world;
    clearSea(w, []);
    for (const l of ["hoist our colours", "beat to quarters"]) say(s, l);
    for (let i = 0; i < 8; i++) say(s, "wait 1");
    say(s, "run out the guns");
    bringFuret(s);
    const me = ours(w).ship, her = ship(w, "furet").ship;
    her.x = me.x - 400; her.y = me.y; her.heading = 0;
  });
  const underFire = (): Session => underFireOnce().s;
  it("the first lieutenant says so once, and offers to engage her; yes lays the guns on her", () => {
    const s = underFire(), w = s.clock.world;
    let said = "";
    const open = () => w.officers.inquiry?.kind;
    for (let i = 0; i < 12 && open() !== "guns-idle"; i++) {
      said += say(s, "wait 1") + "\n";
      if (open() && open() !== "guns-idle") say(s, "no");
    }
    expect(said).toMatch(/1st Lieut\.\): The Furet's firing on us, sir, and our guns have no orders for her\. Shall we engage her\?/);
    say(s, "yes");
    expect(gunsOf(ours(w)).target).toBe("furet");
    expect(gunsOf(ours(w)).fire).toBe("as-they-bear");
  });
  it("laid on another ship, he says which", () => {
    const s = underFire(), w = s.clock.world;
    const far = ship(w, "vigilante").ship, me = ours(w).ship;
    far.x = me.x + 1.5 * NAUTICAL_MILE; far.y = me.y; // on the other side, out of reach
    ours(w).known!.list.vigilante = { ...knownOf(ours(w), "furet")!, id: "vigilante", named: true, supposed: undefined }; // known by name
    say(s, "fire at the Vigilante as they bear");
    let said = "";
    for (let i = 0; i < 12 && !/firing on us/.test(said); i++) {
      said += say(s, "wait 1") + "\n";
      if (w.officers.inquiry && w.officers.inquiry.kind !== "guns-idle") say(s, "no");
    }
    expect(said).toMatch(/The Furet's firing on us, sir, and our guns are laid on the Vigilante\. Shall we engage her\?/);
  });
  it("laid on another who is within our reach, he does not ask unless a gun bears on her: two of them firing on us, he asked for each by turns, a yes for one undoing the other (scripts/yes-man.ts, 2026-12-28)", () => {
    const s = underFire(), w = s.clock.world, us = ours(w).ship;
    const other = ship(w, "vigilante").ship, furet = ship(w, "furet").ship;
    ours(w).known!.list.vigilante = { ...knownOf(ours(w), "furet")!, id: "vigilante", named: true, supposed: undefined };
    const asked = (ahead: number, out: number) => {
      const h = (us.heading * Math.PI) / 180;
      Object.assign(other, { x: us.x + 300 * Math.sin(h), y: us.y + 300 * Math.cos(h) }); // right ahead: no gun bears on her
      Object.assign(furet, { x: us.x + ahead * Math.sin(h) + out * Math.cos(h), y: us.y + ahead * Math.cos(h) - out * Math.sin(h) });
      Object.assign(w.convoy!.vessels.find((x) => x.id === "furet")!, { firedAt: w.t }); w.firedOnUs = ["furet"]; delete w.convoy!.lastShot;
      return idleGunsChecks(w).length;
    };
    say(s, "fire at the Vigilante as they bear");
    expect(asked(-350, 0)).toBe(0); // right astern: the guns would do no more laid on her
    expect(asked(0, 350)).toBe(1); // abeam
  });
  it("not with the guns ordered to fire at her", () => {
    const s = underFire(), w = s.clock.world;
    say(s, "fire at the Furet as they bear");
    for (let i = 0; i < 10; i++) { say(s, "wait 1"); expect(w.officers.inquiry?.kind).not.toBe("guns-idle"); }
  });
});

describe("the first command as it was found (seed 5, the lugger first)", () => {
  it("the merchant taken for the Furet at six minutes past eight; the real one made out, he asks before nine", () => {
    const s = session(5), w = s.clock.world;
    w.damage = "real";
    for (const l of ["hoist our colours", "beat to quarters", "steer NE", "wait 5", "steer NE", "wait 1", "close the Furet", "wait 1", "run out the guns", "fire at the Furet as they bear"]) say(s, l);
    expect(gunsOf(ours(w)).target).toBe("deux-freres");
    let said = "";
    for (let i = 0; i < 50 && w.officers.inquiry?.kind !== "wrong-ship"; i++) said += say(s, "wait 1") + "\n";
    expect(said).toMatch(/The sail we took for the Furet is another, sir/);
    say(s, "yes");
    expect(gunsOf(ours(w)).target).toBe("furet");
  }, 300_000);
});

describe("an order naming a ship not made out yet", () => {
  /** The Furet asked for with only a merchant in sight, her ports counted; then she comes up. */
  function askedFor(...lines: string[]): { s: Session; said: string } {
    const s = session(), w = s.clock.world;
    clearSea(w, ["deux-freres"]);
    place(w, "deux-freres", 1, 45);
    sail(w, 300);
    for (const l of ["hoist our colours", "beat to quarters"]) say(s, l);
    for (let i = 0; i < 8; i++) say(s, "wait 1");
    say(s, "run out the guns");
    for (const l of lines) expect(say(s, l)).toMatch(/Which is the Furet, sir/);
    return { s, said: bringFuret(s) };
  }
  it("is offered again when she is made out, and yes carries out what was ordered", () => {
    const { s, said } = askedFor("close the Furet", "fire at the Furet as they bear"), w = s.clock.world;
    // Nobody calls her the Furet before she is made out: "The lugger will bear on our larboard side", and not her name.
    const known = said.search(/I should think|is a lugger of/);
    expect(known).toBeGreaterThan(0);
    expect(said.slice(0, said.lastIndexOf("\n", known))).not.toMatch(/Furet/);
    expect(said).toMatch(/Officer of the watch: That's the Furet(?:, I should think)?, sir, [^.]+\. Shall we go for her\?/);
    const logged = s.history.length;
    say(s, "yes");
    expect(ours(w).order?.spec).toMatchObject({ kind: "keep-station", mode: "close", target: "furet" });
    expect(gunsOf(ours(w))).toMatchObject({ target: "furet", fire: "as-they-bear" });
    expect(s.history.length).toBe(logged + 1); // the orders are not logged a second time: a replay gives them by the yes
  });
  it("is not, for a question about her", () => {
    const { s } = askedFor("where is the Furet?");
    expect(s.clock.world.officers.inquiry?.kind).not.toBe("wrong-ship");
  });
});

describe("the first command as it was found (seed 8, the Marie-Jeanne first)", () => {
  it("only merchants in sight, he will not call one the Furet; stood towards and made out, he offers to go for her", () => {
    const s = session(8), w = s.clock.world;
    w.damage = "real";
    let said = "";
    const run = (l: string) => { const x = say(s, l); said += x + "\n"; return x; };
    const until = (f: () => boolean, m: number) => { for (let i = 0; i < m && !f(); i++) run("wait 1"); };
    const state = (id: string) => w.convoy!.vessels.find((c) => c.id === id)!.state;
    for (const l of ["hoist French colours", "beat to quarters", "close the nearest strange sail", "next 20", "run out the guns", "keep station on her larboard beam, half a cable off"]) run(l);
    until(() => /On station, sir/.test(said), 60);
    run("hoist our colours");
    until(() => state("marie-jeanne") === "struck", 30);
    run("send the cutter to take possession of the Marie-Jeanne");
    until(() => state("marie-jeanne") === "taken", 30);
    run("wait 3");
    expect(run("close the Furet")).toMatch(/Which is the Furet, sir\? We've not made her out yet\./);
    expect(gunsOf(ours(w)).target ?? null).not.toBe("deux-freres");
    run("fire at the Furet as they bear");
    const me = ours(w).ship, her = ship(w, "furet").ship;
    run(`steer ${Math.round(((Math.atan2(her.x - me.x, her.y - me.y) * 180) / Math.PI + 360) % 360)}`);
    said = "";
    const open = () => w.officers.inquiry?.kind;
    for (let i = 0; i < 60 && open() !== "wrong-ship"; i++) { run("wait 1"); if (open() && open() !== "wrong-ship") run("no"); }
    expect(said).toMatch(/Officer of the watch: That's the Furet(?:, I should think)?, sir, [^.]+\. Shall we go for her\?/);
    run("yes");
    expect(gunsOf(ours(w)).target).toBe("furet");
    expect(ours(w).order?.spec).toMatchObject({ target: "furet" });
  }, 300_000);
});
