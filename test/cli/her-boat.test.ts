/**
 * T62 played through the REPL (the user's UAT, 2026-12-14, the first command at 127:00): the cutter and the jolly boat
 * away in tow of prizes, the launch aboard kept for the anchors, and a vessel struck.
 * The captain asks where the boats are, orders one in the water, orders her taken, boarded or laid aboard; each time
 * the first lieutenant offers to hail her to send her own boat across. Hailed, she is ours.
 */
import { describe, expect, it } from "vitest";
import { CABLE } from "../../src/core/units.ts";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { boatsAway, quietScene, run, struckAt } from "../orders/prize-scene.ts";

const OFFER = "We've no boat to send, sir, but her people can do the pulling. Shall we hail the Sainte-Anne to send her boat across, with her master and his papers?";
const WHERE = "The cutter is in tow of the Marie-Jeanne with Mr Lisle, and the jolly boat in tow of the Deux Frères with the master's mate. The launch is aboard, kept for the anchors.";

/** Every sailing boat away, the Sainte-Anne struck half a cable off (or as far as asked), the officers listening. */
function boatsGone(off = 0.6 * CABLE): Session {
  const r = startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null });
  if ("error" in r) throw new Error(r.error);
  const w = r.session.clock.world;
  boatsAway(quietScene(w));
  struckAt(w, "sainte-anne", 0, off);
  run(w, 120); // the watch sees her where she now lies, and the book enters her
  struckAt(w, "sainte-anne", 0, off);
  w.officers.enabled = true;
  w.officers.inquiry = null;
  return r.session;
}
const say = (s: Session, line: string) => execute(s, line).join("\n");
const state = (s: Session, id: string) => s.clock.world.convoy!.vessels.find((x) => x.id === id)!.state;

describe("hail a struck vessel to send her boat, with every boat of ours away (T62)", () => {
  it("'where are our boats?' and 'what boat is on board': each boat and where she is, then the offer", () => {
    const s = boatsGone();
    for (const line of ["where are our boats?", "what boat is on board"]) {
      const out = say(s, line);
      expect(out, line).toContain(WHERE);
      expect(out, line).toContain(OFFER);
    }
  });

  it("'put a boat in the water' with none aboard to send: where they are, and the offer; yes hails her, and she is ours", () => {
    const s = boatsGone();
    const out = say(s, "put a boat in the water");
    expect(out).toContain(WHERE);
    expect(out).toContain(OFFER);
    const yes = say(s, "yes");
    expect(yes).toContain("Sainte-Anne ahoy! Send your boat across, with your master and his papers!");
    expect(yes).toContain("A midshipman and three men will go back to her in it, sir.");
    expect(say(s, "next 20")).toContain("Sainte-Anne is ours, sir. A midshipman has gone across in her own boat with three men, and our colours fly over hers. Her master is aboard us with his papers, a prisoner.");
    expect(state(s, "sainte-anne")).toBe("taken");
  });

  it("the order given outright: 'hail the Sainte-Anne to send her boat'", () => {
    const s = boatsGone();
    expect(say(s, "hail the Sainte-Anne to send her boat")).toContain("Sainte-Anne ahoy! Send your boat across, with your master and his papers!");
  });

  it("possession ordered, or boarding her, with no boat to go: the offer", () => {
    for (const line of ["send a boat to take possession of the Sainte-Anne", "board the Sainte-Anne"]) {
      const s = boatsGone();
      const out = say(s, line);
      expect(out, line).toContain(OFFER);
      expect(out, line).not.toContain("not fast yet");
    }
  });

  it("laid aboard: the master says why she keeps way on, and the first lieutenant offers her boat instead", () => {
    const s = boatsGone();
    const out = say(s, "lay the Sainte-Anne aboard");
    expect(out).toMatch(/I've hailed her to keep way on under her [a-z ]+, sir, steering [A-Za-z ]+, so we can range up on her\. She's struck, and doing as she's bid\./);
    expect(out).toContain(OFFER);
  });

  it("beyond hail: we must close her first, and the master offers to; yes closes her", () => {
    const s = boatsGone(5 * CABLE);
    const out = say(s, "hail the Sainte-Anne to send her boat");
    expect(out).toContain("She's beyond hail, sir: we must close her first.");
    expect(out).toContain("Shall I close her?");
    expect(say(s, "yes")).toContain("Close Sainte-Anne");
  });

  it("a second cutter, which the sloop has not (T289), is said to be none of hers in every order that names one: an older command log plays on", () => {
    const s = boatsGone();
    for (const line of ["hoist out the second cutter", "clear away the second cutter", "tow the second cutter", "recall the second cutter", "hoist in the second cutter"]) expect(say(s, line), line).toMatch(/We carry no second cutter, sir\./);
  });
});
