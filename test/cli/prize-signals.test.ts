/**
 * Signalling the prizes, played through the REPL (docs/design/signalling-prizes.md): the Marie-Jeanne taken
 * by the ruse at seed 4, then told by flag signal what to do, in the words a captain uses.
 */
import { CABLE, KNOT } from "../../src/core/units.ts";
import { knownLevel } from "../support/briefed.ts";
import { hoistOnHerBeam, KEEP_ON_HER_BEAM, untilSheStandsToUs } from "./ruse.ts";
import { beforeAll, describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { keepSession, restoreSession } from "../../src/cli/keep.ts";
import { legible } from "../../src/orders/signals.ts";
import { ours } from "../../src/orders/world.ts";

// Any seed will do: each wait is for what happens (T192). Of seeds 1 to 8 it held at one before, played by the clock.
function started(): Session {
  const r = knownLevel(startLevel("first-command", { seed: 4, autoPause: "off", station: null, save: null, replay: null }));
  if ("error" in r) throw new Error(r.error);
  return r.session;
}

/**
 * The Marie-Jeanne taken by the ruse, played once and kept (src/cli/keep.ts): each test goes on from a copy. Every
 * test played the same taking from the start before (decisions.md, 2026-12-17).
 */
let taken: Buffer;
/** What was said as she was taken. */
let takenSaid: string;
/** How far off her he was when he said he was on station three cables off, if he had said it before we made any signal. */
let onStationAt: number | null;
beforeAll(() => {
  const s = started();
  for (const line of ["hoist French colours", "beat to quarters", "close the Marie-Jeanne"]) execute(s, line);
  untilSheStandsToUs((line) => execute(s, line));
  for (const line of ["run out the guns", KEEP_ON_HER_BEAM]) execute(s, line);
  // On her beam, our own colours shown: she gives the alarm and strikes under our guns (T114; ruse.ts).
  hoistOnHerBeam(s);
  execute(s, "send the cutter to take possession of the Marie-Jeanne");
  takenSaid = "";
  for (let i = 0; i < 60 && !takenSaid.includes("Marie-Jeanne is ours"); i++) takenSaid += execute(s, "wait 1").join("\n") + "\n";
  if (!takenSaid.includes("Marie-Jeanne is ours")) throw new Error(`not taken:\n${takenSaid}`);
  // Within a cable of her the first lieutenant hails her and makes no flags (T174): on toward three cables off her other
  // beam, until she lies beyond hail with our flags well across her line of sight (dead to windward or leeward of her
  // they blow end-on to her, and she cannot read them).
  execute(s, "keep station on the Marie-Jeanne's starboard beam, three cables off");
  const w = s.clock.world, mj = w.ships.find((v) => v.id === "marie-jeanne")!;
  const range = () => Math.hypot(ours(w).ship.x - mj.ship.x, ours(w).ship.y - mj.ship.y);
  let said = "";
  for (let i = 0; i < 90 && !(range() > 1.8 * CABLE && legible(w, ours(w), mj).ok && Math.abs(ours(w).ship.u) > 1); i++) said += execute(s, "wait 1").join("\n");
  onStationAt = said.includes("On station") ? range() : null;
  const kept = keepSession(s);
  if (!kept) throw new Error("the first command could not be kept");
  taken = kept;
}, 600_000);

function takenMarieJeanne(): Session {
  const s = started();
  restoreSession(s, taken);
  return s;
}
const say = (s: Session, line: string) => execute(s, line).join("\n");

describe("signalling the prizes, played", () => {
  it("taken, her prize master has his standing orders", () => {
    expect(takenSaid).toContain("Her prize master has his orders: to keep two miles from the enemy.");
  });

  it("ordered to three cables off her other beam, he does not call himself on station at the point under her stern he passes on the way (T177)", () => {
    // He hove to there, 120 m from her, and said "On station".
    if (onStationAt !== null) expect(onStationAt).toBeGreaterThan(2 * CABLE);
    const s = takenMarieJeanne(), w = s.clock.world, mj = w.ships.find((v) => v.id === "marie-jeanne")!;
    let said = "";
    // On station, or hove to near it, she lying to: he says either where he brings up (T191).
    const up = /On station, sir: three cables on Marie-Jeanne's starboard beam\.|Marie-Jeanne lies to, sir: I'll heave to here, by her\./;
    // By her orders she makes sail away from an enemy near her, and may then draw ahead of us; lying still, she cannot.
    let whileStill = "";
    for (let i = 0; i < 120 && onStationAt === null && !up.test(said); i++) {
      const still = Math.hypot(mj.ship.u, mj.ship.v) < KNOT, out = say(s, "wait 1");
      said += out;
      if (still && Math.hypot(mj.ship.u, mj.ship.v) < KNOT) whileStill += out;
    }
    if (onStationAt === null) expect(said).toMatch(up);
    expect(whileStill).not.toContain("draw ahead");
    expect(Math.hypot(ours(w).ship.x - mj.ship.x, ours(w).ship.y - mj.ship.y)).toBeGreaterThan(2 * CABLE);
  });

  it("'signal the Marie-Jeanne to steer west for three miles and heave to': her pendant, 87 and the west flag; she answers with the jack", () => {
    const s = takenMarieJeanne();
    expect(say(s, "signal the Marie-Jeanne to steer west for three miles and heave to")).toBe(
      "Signal midshipman: Aye aye, sir: the Marie-Jeanne's pendant, and eighty-seven with the west quarter flag, the course W, and three under the number pendant for the miles; then ninety-two, heave to.");
    let answer = "";
    // Our flags may blow end-on to her: the midshipman says so, and she answers when we have moved.
    for (let i = 0; i < 60 && !answer.includes("The Marie-Jeanne answers, sir"); i++) answer += say(s, "wait 1");
    expect(answer).toContain("Signal midshipman: The Marie-Jeanne answers, sir: our jack at her main.");
  });

  it("a course off the points is put on the nearest; 'then' joins the steps as 'and' does", () => {
    const s = takenMarieJeanne();
    expect(say(s, "signal the Marie-Jeanne to head 265 for 2 miles then heave to")).toMatch(/^Signal midshipman: W is the nearest point, sir\. Aye aye, sir: the Marie-Jeanne's pendant, and eighty-seven with the west quarter flag, the course W, and two under/);
  });

  it("all prizes to Plymouth; follow me; keep two miles from the Vigilante; annul", () => {
    const s = takenMarieJeanne();
    expect(say(s, "signal the prizes to make for Plymouth")).toContain("Aye aye, sir: the Rendezvous flag, for all our prizes, and seventy-six with the number for Plymouth.");
    expect(say(s, "signal the prizes to follow me")).toContain("eighty-eight, keep in my wake");
    expect(say(s, "order the Marie-Jeanne to keep two miles from the Vigilante")).toMatch(/our private signal to keep her distance, the \w+ quarter flag for the Vigilante, as she bears from us, and two under the number pendant/);
    expect(say(s, "signal the prizes to annul that signal")).toContain("the annul");
  });

  it("refused: a vessel not ours, and no prizes yet", () => {
    const s = takenMarieJeanne();
    expect(say(s, "signal the Vigilante to heave to")).toContain("The Vigilante is not ours to order, sir.");
    expect(say(started(), "signal the prizes to heave to")).toContain("We have no prizes to signal, sir.");
  });
});
