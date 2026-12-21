/**
 * Signalling the prizes, played through the REPL (docs/design/signalling-prizes.md): the Marie-Jeanne taken
 * by the ruse at seed 1, then told by flag signal what to do, in the words a captain uses.
 */
import { knownLevel } from "../support/briefed.ts";
import { beforeAll, describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { keepSession, restoreSession } from "../../src/cli/keep.ts";
import { legible } from "../../src/orders/signals.ts";
import { ours } from "../../src/orders/world.ts";

function started(): Session {
  const r = knownLevel(startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null }));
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
beforeAll(() => {
  const s = started();
  for (const line of ["hoist French colours", "beat to quarters", "close the Marie-Jeanne", "next 20", "run out the guns",
    "keep station on the Marie-Jeanne's larboard beam, half a cable off"]) execute(s, line);
  // On her beam, our own colours shown: she gives the alarm and strikes under our guns (T114; first-command-demo.test.ts).
  let said = "";
  for (let i = 0; i < 60 && !said.includes("On station"); i++) said += execute(s, "wait 1").join("\n");
  execute(s, "hoist our colours");
  for (let i = 0; i < 30 && s.clock.world.convoy!.vessels.find((x) => x.id === "marie-jeanne")!.state !== "struck"; i++) execute(s, "wait 1");
  execute(s, "send the cutter to take possession of the Marie-Jeanne");
  takenSaid = execute(s, "next 20").join("\n");
  if (!takenSaid.includes("Marie-Jeanne is ours")) throw new Error(`not taken:\n${takenSaid}`);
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

  it("'signal the Marie-Jeanne to steer west for three miles and heave to': her pendant, 87 and the west flag; she answers with the jack", () => {
    const s = takenMarieJeanne();
    // Where the sloop lies once she is taken depends on the close; dead to windward or leeward of her, our flags blow
    // end-on to her and she cannot read them (a rule of its own). Close-hauled, the sloop cannot work into her wake
    // (since T46 the prize is under way by then, and "astern" left the sloop dead to leeward); on her lee beam, two
    // cables off, our flags stand well across her line of sight. Wait there until they can be read. Three cables: within
    // one she would be hailed (T174), and keeping station two off the sloop came within it.
    say(s, "keep station on the Marie-Jeanne's starboard beam, three cables off");
    const w = s.clock.world, mj = w.ships.find((v) => v.id === "marie-jeanne")!;
    say(s, "wait 6");
    for (let i = 0; i < 20 && !legible(w, ours(w), mj).ok; i++) say(s, "wait 1");
    expect(say(s, "signal the Marie-Jeanne to steer west for three miles and heave to")).toBe(
      "Signal midshipman: Aye aye, sir: the Marie-Jeanne's pendant, and eighty-seven with the west quarter flag, the course W, and three under the number pendant for the miles; then ninety-two, heave to.");
    expect(say(s, "wait 2")).toContain("Signal midshipman: The Marie-Jeanne answers, sir: our jack at her main.");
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
