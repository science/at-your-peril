/**
 * The user's UAT (2026-12-21, journal 2026-12-21T04-28-56-first-command, t 2978 to 3738): "run the guns in" secured
 * every gun, the bow chasers with them at their bow ports, and "run out the bow chasers" then answered "there
 * already" and did nothing. "Fire a warning shot at the chassee-marie" lost its vessel (the spelling was read by no
 * one), fell back to the last vessel warned, our prize astern, and was refused as "no gun of ours will bear ahead of
 * her" without saying who she was.
 */
import { knownLevel } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { chasersFor } from "../../src/orders/chasers.ts";
import { gunsOf } from "../../src/orders/guns.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { normalise } from "../../src/command/normalise.ts";

function play(): Session {
  const r = knownLevel(startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null }));
  if ("error" in r) throw new Error(r.error);
  return r.session;
}
/** A vessel placed `m` metres off on the relative bearing `rel` (deg), heading as we do. */
function place(w: World, id: string, m: number, rel: number) {
  const me = ours(w).ship, her = w.ships.find((v) => v.id === id)!.ship, h = ((me.heading + rel) * Math.PI) / 180;
  her.x = me.x + m * Math.sin(h);
  her.y = me.y + m * Math.cos(h);
  her.heading = me.heading;
}
const say = (s: Session, l: string) => execute(s, l).join("\n");
function atQuarters(s: Session) {
  say(s, "hoist our colours");
  say(s, "beat to quarters");
  say(s, "wait 4");
  say(s, "wait 4");
}

describe("the bow chasers housed at their ports", () => {
  it("'run out the bow chasers' after the guns were secured runs them out there, and says so", () => {
    const s = play(), w = s.clock.world, v = ours(w);
    atQuarters(s);
    expect(say(s, "shift the bow chasers forward")).toMatch(/Shift the bow chasers, aye aye/);
    say(s, "wait 4");
    say(s, "secure the guns");
    say(s, "wait 4");
    const st = gunsOf(v), bow = chasersFor(v, "bow");
    expect(bow.every((g) => st.state[g.id]!.chase === "bow" && st.state[g.id]!.stage === "secured")).toBe(true);
    const said = say(s, "run out the bow chasers");
    expect(said).not.toMatch(/there already/);
    expect(said).toMatch(/The bow chasers are at their ports, sir: run them out, aye aye/);
    say(s, "wait 4");
    expect(bow.every((g) => st.state[g.id]!.stage === "run-out" && !!st.state[g.id]!.loaded)).toBe(true);
  });

  it("run out already, they are there already", () => {
    const s = play();
    atQuarters(s);
    say(s, "shift the bow chasers forward");
    say(s, "wait 4");
    expect(say(s, "run out the bow chasers")).toMatch(/The bow chasers are there already, sir\./);
  });
});

describe("the warning shot's vessel", () => {
  it("a warning shot with no vessel named goes to the last warned, and the answer names her", () => {
    const s = play(), w = s.clock.world;
    say(s, "hoist our colours");
    place(w, "marie-jeanne", 500, 90);
    expect(say(s, "fire a warning shot at the Marie-Jeanne")).toMatch(/aye aye/);
    say(s, "wait 3");
    place(w, "marie-jeanne", 1000, 180);
    expect(say(s, "fire a warning shot")).toMatch(/No gun of ours will bear ahead of the Marie-Jeanne, sir: she is astern of us, (?:about )?(?:five|five and a half) cables off\./);
  });

  it("the chasse-marée misspelt as the player typed it is still a chasse-marée", () => {
    for (const l of ["the chassee-marie", "the chasee-marie", "the chasse-marie", "the chasse marie", "the chase maree"]) {
      expect(normalise(`fire a warning shot at ${l}`).text, l).toBe("fire a warning shot at the chasse maree");
    }
  });
});
