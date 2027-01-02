/**
 * T132 (the user's UAT, 2026-12-19 night): "it's hard to know how to finish the game, and mopping up seems like it should
 * be an optional activity. So quitting after both warships have struck should not be a failure or incomplete mission."
 * Once both escorts have struck the day may be ended: by the first lieutenant's offer, by the captain's order, or by
 * quit; judged as it stands, the merchants not taken counted as escaped.
 */
import { knownLevel } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { keepCareer, type CareerStore } from "../../src/cli/saves.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import type { Career } from "../../src/exercise/career.ts";
import { takePrize } from "../../src/orders/prizes.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import type { World } from "../../src/orders/world.ts";

function play(): Session {
  const r = knownLevel(startLevel("first-command", { seed: 1, autoPause: "normal", station: null, save: null, replay: null }));
  if ("error" in r) throw new Error(r.error);
  return r.session;
}
const say = (s: Session, l: string) => execute(s, l).join("\n");
function memory(): CareerStore & { now(): Career | null } {
  let kept: Career | null = null;
  return { where: "(memory)", now: () => kept, load: () => (kept ? structuredClone(kept) : null), save: (c) => { kept = structuredClone(c); } };
}

/** Both escorts struck long since, not boarded and not waiting on a boat; the Marie-Jeanne ours. */
function escortsStruck(w: World, prize = true): void {
  for (const id of ["vigilante", "furet"]) {
    rulingsOf(w.ships.find((v) => v.id === id)!).beaten = { t: 0, why: "men" };
    const x = w.convoy!.vessels.find((v) => v.id === id)!;
    x.state = "struck";
    x.struckAt = w.t - 2 * 3600;
  }
  if (prize) {
    w.convoy!.vessels.find((x) => x.id === "marie-jeanne")!.state = "taken";
    takePrize(w, w.ships.find((v) => v.id === "marie-jeanne")!);
  }
}

describe("ending the first command's day once both escorts have struck (T132)", () => {
  it("the first lieutenant offers it; yes ends the day with the letter, the merchants not taken escaped, judged par", () => {
    const s = play(), w = s.clock.world;
    escortsStruck(w);
    const asked = say(s, "wait 2");
    // A prize taken: the day a success, so T149's offer in place of T132's.
    expect(asked).toContain("The day's work may be counted a success, sir. Shall we gather the prizes and make for the rendezvous, or is there more to be done?");
    const out = say(s, "yes");
    expect(w.convoy!.ended).toBe("made-port");
    expect(out).toContain("Your letter to Admiral Sir Edmund Carrow");
    expect(out).toMatch(/made sail for the rendezvous/);
    expect(out).toContain("The Admiral's answer: he has read your letter with great satisfaction");
    expect(out).toContain("(The level is over: the day is done. Quit to leave it.)");
    // The merchants not taken or struck counted as escaped, as at the fog.
    for (const x of w.convoy!.vessels.filter((v) => v.role === "merchant" && v.id !== "marie-jeanne")) expect(x.state).toBe("escaped");
  });

  it("left with quit, the day ends then, and how it ended is a thing to be read: it is told nowhere else (T242, P5)", () => {
    const s = play();
    escortsStruck(s.clock.world);
    expect(say(s, "quit")).toMatch(/Your letter to Admiral Sir Edmund Carrow/);
    expect(s.quit).toBe(true);
    expect(s.readings).toMatchObject([{ title: "The day is done", unasked: true }]);
  });

  it("not while a struck vessel waits for a boat; told no, he asks again later, not at once", () => {
    const s = play(), w = s.clock.world;
    escortsStruck(w);
    w.convoy!.vessels.find((x) => x.id === "deux-freres")!.state = "struck";
    expect(say(s, "wait 2")).not.toContain("counted a success");
    w.convoy!.vessels.find((x) => x.id === "deux-freres")!.state = "escaped";
    expect(say(s, "wait 2")).toContain("counted a success");
    say(s, "no");
    expect(w.convoy!.ended).toBeNull();
    expect(say(s, "wait 20")).not.toContain("counted a success");
    expect(say(s, "wait 15")).toContain("counted a success");
  });

  it("the order: refused while an escort has not struck; once both have he asks, and yes ends the day (the user, 2027-01-01)", () => {
    const s = play(), w = s.clock.world;
    expect(say(s, "make for port")).toContain("The Vigilante and the Furet have not struck, sir.");
    expect(w.convoy!.ended).toBeNull();
    escortsStruck(w, false);
    expect(say(s, "that will do for today")).toMatch(/Shall we make for the rendezvous all the same\?/);
    expect(w.convoy!.ended).toBeNull();
    const out = say(s, "yes");
    expect(w.convoy!.ended).toBe("made-port");
    expect(out).toContain("Your letter to Admiral Sir Edmund Carrow");
  });

  it("with a struck escort close by and not boarded, the first lieutenant asks first; no carries on, yes ends the day (T147, 8)", () => {
    const s = play(), w = s.clock.world, me = w.ships[0]!.ship;
    escortsStruck(w);
    // The Furet hove to two cables to leeward of us, struck and not boarded.
    const furet = w.ships.find((v) => v.id === "furet")!.ship, lee = ((w.wind.meanDir + 180) * Math.PI) / 180;
    furet.x = me.x + Math.sin(lee) * 370;
    furet.y = me.y + Math.cos(lee) * 370;
    const asked = say(s, "that will do for today");
    expect(asked).toMatch(/The Furet lies under our lee, sir, struck and not boarded\. The Vigilante has struck, and nobody of ours is in her\..* Shall we make for the rendezvous all the same\?/);
    expect(w.convoy!.ended).toBeNull();
    say(s, "no");
    // Told no, he makes no offer of his own a minute after.
    expect(say(s, "wait 1")).not.toMatch(/make for the rendezvous/);
    expect(w.convoy!.ended).toBeNull();
    expect(say(s, "that will do for today")).toMatch(/Shall we make for the rendezvous all the same\?/);
    expect(say(s, "yes")).toContain("Your letter to Admiral Sir Edmund Carrow");
    expect(w.convoy!.ended).toBe("made-port");
  });

  it("no offer once every merchant is taken or gone: the day ends of itself (T147, 7)", () => {
    const s = play(), w = s.clock.world;
    escortsStruck(w);
    for (const x of w.convoy!.vessels) if (x.role === "merchant" && x.state !== "taken") x.state = "escaped";
    // The Vigilante struck seven cables off a minute short of an hour ago: the day waits on her boat till then (agent UAT, game b).
    const me = w.ships[0]!.ship, vig = w.ships.find((v) => v.id === "vigilante")!.ship;
    vig.x = me.x + 1300; vig.y = me.y;
    w.convoy!.vessels.find((x) => x.id === "vigilante")!.struckAt = w.t - 3540;
    const out = say(s, "wait 3");
    expect(out).not.toContain("Shall we");
    expect(w.convoy!.ended).toBe("all-done");
  });

  it("quit before both escorts have struck leaves the day unfinished, and says so", () => {
    const s = play(), store = memory(), keeper = keepCareer(s, store);
    say(s, "wait 1");
    const out = say(s, "quit");
    expect(out).toContain("(The day is left unfinished: the career waits at it.)");
    expect(s.clock.world.convoy!.ended).toBeNull();
    expect(keeper.quit()).not.toBe("written");
  });

  it("quit after both escorts have struck ends the day as the offer does: the letter written, the career goes on", () => {
    const s = play(), w = s.clock.world, store = memory(), keeper = keepCareer(s, store);
    escortsStruck(w);
    const out = say(s, "quit");
    expect(w.convoy!.ended).toBe("made-port");
    expect(out).toContain("your letter to Admiral Sir Edmund Carrow is still to write");
    expect(out).not.toContain("left unfinished");
    expect(keeper.quit()).toBe("written");
    expect(store.now()!.missions["first-command"]?.outcome).toBe("gazetted");
  });

  it("status says the day may be ended once it may", () => {
    const s = play(), w = s.clock.world;
    expect(say(s, "status")).not.toContain("make for port");
    escortsStruck(w, false);
    say(s, "wait 1");
    // Both struck and no prize: may be ended, but no success to tell of (T149).
    expect(say(s, "status")).toContain("Both escorts have struck: you may make for port (make for port, or quit) and let the rest go.");
  });
});
