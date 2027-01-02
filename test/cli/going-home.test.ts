/**
 * Going home, one order for every level that has an end to be asked for (the user, 2027-01-01): "head to port" and "head out to sea" end the day's business. It cannot be taken back,
 * so an officer asks once, with what is left undone, and a yes ends it; where he may not go yet, he says what stands in the way.
 */
import { describe, expect, it } from "vitest";
import { knowTheFrench } from "../support/briefed.ts";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { firstCommandVerdict } from "../../src/exercise/first-command.ts";
import { keepKnown } from "../../src/orders/known.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { ours, type World } from "../../src/orders/world.ts";

const begin = (level: string): Session => { const r = startLevel(level, { seed: 1, autoPause: "normal", station: null, save: null, replay: null }); if ("error" in r) throw new Error(r.error); return r.session; };
const say = (s: Session, line: string): string => execute(s, line).join("\n");
/** The first command, every vessel made out and known by name. */
const first = (): { s: Session; w: World } => { const s = knowTheFrench(begin("first-command")); return { s, w: s.clock.world }; };
const vessel = (w: World, id: string) => w.convoy!.vessels.find((x) => x.id === id)!;
function strike(w: World, ...ids: string[]): void {
  for (const id of ids) { if (vessel(w, id).role === "escort") rulingsOf(w.ships.find((v) => v.id === id)!).beaten = { t: 0, why: "men" }; Object.assign(vessel(w, id), { state: "struck", struckAt: w.t - 7200 }); }
}
/** Everything lost to sight, as the book has it: all of them run far off, but those named. */
function lose(w: World, ...but: string[]): void {
  const me = ours(w);
  keepKnown(w, me); // seen first, then lost
  for (const x of w.convoy!.vessels) if (!but.includes(x.id)) Object.assign(w.ships.find((v) => v.id === x.id)!.ship, { x: me.ship.x + 60_000, y: me.ship.y });
  keepKnown(w, me);
}
const HOMEWARD = ["head to port", "head out to sea", "make for home", "return to port", "let's go home", "make for Plymouth"];

describe("the first command", () => {
  it("both escorts struck: asked once, with what is left undone, and yes ends the day", () => {
    for (const line of HOMEWARD) {
      const { s, w } = first(); strike(w, "vigilante", "furet", "deux-freres");
      const asked = say(s, line);
      expect(asked, line).toMatch(/The Vigilante, the Furet and the Deux Frères have struck, sir, and nobody of ours is in them\. .*Shall we make for the rendezvous all the same\?/);
      expect(w.convoy!.ended, line).toBeNull(); expect(s.clock.paused).toBe(true);
      expect(say(s, "yes"), line).toContain("Your letter to Admiral Sir Edmund Carrow");
      expect(w.convoy!.ended).toBe("made-port"); expect(s.dayEnded).toBe(true);
    }
  });

  it("the order given again is his yes; a no goes on with the day", () => {
    const { s, w } = first(); strike(w, "vigilante", "furet");
    say(s, "head to port"); expect(say(s, "no")).not.toContain("letter"); expect(w.convoy!.ended).toBeNull();
    say(s, "head to port"); expect(say(s, "head to port")).toContain("Your letter to Admiral Sir Edmund Carrow");
  });

  it("the warships not beaten and in sight: what stands in the way, and nothing is asked", () => {
    const { s, w } = first();
    expect(say(s, "head to port")).toMatch(/The Vigilante and the Furet have not struck, sir\./);
    expect(say(s, "head out to sea")).toMatch(/The Vigilante and the Furet have not struck, sir\./);
    expect(w.officers.inquiry?.kind).not.toBe("make-for-port"); expect(w.convoy!.ended).toBeNull();
  });

  it("everything lost to sight, he may go home, and the day is judged as at the fog (mission-1-newcomer.md, question 4)", () => {
    const { s, w } = first(); strike(w, "vigilante"); lose(w);
    expect(say(s, "status")).toMatch(/There is none of them in sight: you may look for them, or make for port\./);
    expect(say(s, "let's go home")).toMatch(/There's none of them in sight now, sir\. The Vigilante has struck, and nobody of ours is in her\. The Furet has not struck\. Shall we give up the search, and make for the rendezvous\?/);
    const said = say(s, "yes");
    expect(said).toContain("With none of them in sight, you make sail for the rendezvous off Ushant, and the day is done.");
    expect(said).not.toMatch(/Both escorts having struck/);
    expect(said).toContain("Furet did not strike, and was lost to sight."); // and in no fog: he went home before it
    expect(w.convoy!.ended).toBe("made-port"); expect(firstCommandVerdict(w)).toBe("some");
    for (const x of w.convoy!.vessels) if (x.role === "merchant") expect(x.state).toBe("escaped");
  });

  it("one of them in sight, he may not; nor before any of them has been seen", () => {
    const { s, w } = first(); lose(w, "furet");
    expect(say(s, "head to port")).toMatch(/have not struck, sir/); expect(w.officers.inquiry?.kind).not.toBe("make-for-port");
    const r = begin("first-command");
    expect(say(r, "head to port")).toMatch(/warships have not struck, sir/);
  });

  it("she comes in sight again before he has answered: the day is not ended", () => {
    const { s, w } = first(); lose(w); say(s, "head to port");
    Object.assign(w.ships.find((v) => v.id === "furet")!.ship, { x: ours(w).ship.x + 2000, y: ours(w).ship.y }); keepKnown(w, ours(w));
    expect(say(s, "yes")).toMatch(/have not struck, sir/); expect(w.convoy!.ended).toBeNull();
  });

  it("quit in the middle of a day with none in sight leaves it unfinished, as before: it is the way to begin it again", () => {
    const { s, w } = first(); lose(w);
    expect(say(s, "quit")).toMatch(/The day is left unfinished/); expect(w.convoy!.ended).toBeNull();
  });
});

describe("the other levels", () => {
  it("a raid: out to sea, asked once, and the order again gives it up", () => {
    for (const line of HOMEWARD) {
      const s = begin("raid");
      expect(say(s, line), line).toMatch(/We'll leave the battery for tonight, then, sir\? \(stand out to sea again gives it up/); expect(s.dayEnded).toBe(false);
      expect(say(s, line), line).toMatch(/The raid is over/); expect(s.dayEnded).toBe(true);
    }
    const s = begin("raid"); say(s, "head to port"); expect(say(s, "no")).toMatch(/Very good, sir/); expect(say(s, "yes")).not.toMatch(/The raid is over/);
    say(s, "head to port"); expect(say(s, "yes")).toMatch(/The raid is over/); expect(s.dayEnded).toBe(true);
  });

  it("the landing: she is taken out to sea, what is left is said, and the night goes on", () => {
    for (const line of HOMEWARD) {
      const s = begin("landing-patrol");
      expect(say(s, line), line).toMatch(/I'll stand her out to sea: .*We've the passengers aboard still, sir\. \(come back tomorrow leaves it for tonight\)/s); expect(s.dayEnded).toBe(false);
    }
  });

  it("three Frenchmen come out to look at us: she is taken out to sea, and the day ends as it does", () => {
    for (const line of HOMEWARD) { const s = begin("called-on-deck"); expect(say(s, line), line).toMatch(/I'll stand her out to sea: /); expect(s.dayEnded).toBe(false); }
  });

  it("the anchorage: not before the gale has blown itself out; then he asks, and yes ends the day", () => {
    const s = begin("anchorage"), w = s.clock.world;
    expect(say(s, "head to port")).toMatch(/There's a gale looked for, sir, and we're to lie here till it has blown itself out\./);
    w.convoy!.blow = { gale: true, easedSince: null }; w.wind.meanSpeed = 16;
    expect(say(s, "head to port")).toMatch(/It has not blown itself out yet, sir/);
    w.wind.meanSpeed = 5; w.convoy!.blow = { gale: true, easedSince: w.t - 3700 }; for (const x of w.convoy!.vessels) x.state = "escaped";
    expect(say(s, "head to port")).toMatch(/Shall I leave the rest of the day to the officers\?/);
    expect(say(s, "yes")).toMatch(/The level is over/); expect(s.dayEnded).toBe(true);
  });

  it("working up: asked once, with the exercise that is not finished, and yes ends the day as \"that will do for today\" does", () => {
    for (const line of ["head to port", "head out to sea", "return to port"]) {
      const s = begin("working-up");
      expect(say(s, line), line).toMatch(/Shall we make an end of the day's exercises, sir\?/); expect(s.dayEnded).toBe(false);
      expect(say(s, "yes")).toMatch(/Shall we stand out again tomorrow/); expect(s.dayEnded).toBe(true);
    }
  });

  it("a trial, and the sham fight: what ends it now", () => {
    for (const level of ["triangle", "sham-fight"]) for (const line of ["head to port", "head out to sea", "let's go home"]) {
      const s = begin(level);
      expect(say(s, line), `${level}: ${line}`).toMatch(/sir, and it's not done\. \(quit gives it up\)/); expect(s.dayEnded).toBe(false);
    }
  });

  it("with no day's business to end, it says so; and of a convoy that is not there, nothing", () => {
    for (const level of ["demo", "sail-drill", "learn-sail"]) { const s = begin(level), said = say(s, "head to port"); expect(said, level).toMatch(/There's no business here to be ended, sir: she's yours for as long as you like\. \(quit leaves her\)/); }
  });

  it("the prototypes: what stands in the way", () => {
    expect(say(begin("false-lights"), "head to port")).toMatch(/Not while there's dark left to lead them astray in, sir\./);
    expect(say(begin("boarders"), "head to port")).toMatch(/We're fast to her, sir/);
    expect(say(begin("hand-to-hand"), "head to port")).toMatch(/She has to be beaten first, sir/);
    for (const line of HOMEWARD) expect(say(begin("picket"), line), line).toMatch(/Plymouth's a hundred and thirty miles off, sir/);
    expect(say(begin("the-news"), "head to port")).toMatch(/We'll lay it off on the chart, sir/);
  });
});
