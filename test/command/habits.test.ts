/**
 * What a player types who knows the thing and not the game's words for it: lines of the user's own play that the lexicon could not read (the journals of 47 games to
 * 2026-12-30), and only Jev did. A player on the public site has no Jev (docs/design/sharing-the-game.md). `src/command/habits.ts`.
 */
import { describe, expect, it } from "vitest";
import type { ParseContext } from "../../src/command/context.ts";
import { interpretOffline } from "../../src/command/interpret.ts";
import type { Directive } from "../../src/orders/directive.ts";

const vessel = (id: string, name: string, aliases: string[] = []) => ({ id, name, aliases });
const SEA: ParseContext = {
  presets: ["bare poles", "storm staysails", "close-reefed topsails", "double-reefed topsails", "reefed topsails", "topsails", "topgallants", "plain sail", "royals"],
  marks: [vessel("hoy", "the hoy", ["hoy"]), vessel("vigilante", "the Vigilante"), vessel("deux-freres", "the Deux Frères"), vessel("marie-jeanne", "the Marie-Jeanne"), vessel("no1", "No. 1")],
  vessels: ["hoy", "vigilante", "deux-freres", "marie-jeanne"], ours: { boats: ["first-cutter"], prizes: ["marie-jeanne"] },
};
const read = (line: string): unknown => {
  const r = interpretOffline(line, SEA);
  if (r.unresolved || r.reply.kind !== "directive") return null;
  const all: unknown[] = [];
  for (let d: Directive | undefined = r.reply.directive; d; d = d.then) all.push(d.intent);
  return all.length === 1 ? all[0] : all;
};

describe("a player's own way of saying it", () => {
  it.each<[string, unknown]>([
    // All the sail she will bear.
    ...["Set all the sails she'll bear", "set all the sail she can hold", "make all the sail she will carry", "increase to all sail she will hold", "all sails she will bear", "put on all the sail she will bear", "put up all sails she'll carry",
      "make all sails she will bear", "give her all the sail she can take"].map((l): [string, unknown] => [l, { kind: "carry-sail" }]),
    // So many knots.
    ["set speed 4 knots", { kind: "keep-speed", kn: 4 }],
    ["set speed to 4.5 knots", { kind: "keep-speed", kn: 4.5 }],
    ["make our speed 3 knots", { kind: "keep-speed", kn: 3 }],
    ["make speed 4 knots", { kind: "keep-speed", kn: 4 }],
    ["set the speed at 1 knot", { kind: "keep-speed", kn: 1 }],
    ["give me 5 knots from the sails", { kind: "keep-speed", kn: 5 }],
    ["give me half a knot above the hoy", { kind: "keep-station", target: "hoy", mode: "match", gainKn: 0.5 }],
    ["give me 1 knot more than the hoy", { kind: "keep-station", target: "hoy", mode: "match", gainKn: 1 }],
    ["set speed a half knot faster than the hoy", { kind: "keep-station", target: "hoy", mode: "match", gainKn: 0.5 }],
    ["set speed half knot slower than the hoy", { kind: "keep-station", target: "hoy", mode: "match", gainKn: -0.5 }],
    // A course.
    ["sail close to the wind on the larboard tack", { kind: "full-and-by", tack: "larboard" }],
    ["sail close by the wind", { kind: "full-and-by" }],
    ["fully and by", { kind: "full-and-by" }],
    ["set heading 135 degrees", { kind: "steer", course: { kind: "absolute", deg: 135 } }],
    ["set 065 with all the sails she'll carry", [{ kind: "steer", course: { kind: "absolute", deg: 65 } }, { kind: "carry-sail" }]],
    ["heave us to", { kind: "heave-to" }],
    ["hove to", { kind: "heave-to" }],
    // The sails.
    ["set topsails only", { kind: "make-sail", preset: "topsails" }],
    ["set sails to double reefed topsails only", { kind: "make-sail", preset: "double-reefed topsails" }],
    ["repair our sails", { kind: "repair", what: "sails" }],
    // The guns.
    ["fire on the vigilante with guns as they bear", { kind: "fire", how: "as-they-bear", target: "vigilante" }],
    ["fire guns at the vigilante as they bear", { kind: "fire", how: "as-they-bear", target: "vigilante" }],
    ["fire guns in broadside", { kind: "fire", how: "broadside" }],
    ["fire at the hull of the vigilante", { kind: "aim", aim: "hull" }],
    ["switch to grape", { kind: "load", shot: "grape" }],
    ["use roundshot", { kind: "load", shot: "round" }],
    ["load ball shot", { kind: "load", shot: "round" }],
    ["load ball into the guns", { kind: "load", shot: "round" }],
    ["run the guns out", { kind: "guns", work: "run-out" }],
    ["move the bow guns forward", { kind: "chasers", port: "bow" }],
    ["put our chasers forward", { kind: "chasers", port: "bow" }],
    ["have the men give a cheer", { kind: "rally", how: "cheer" }],
    // The boats, and other ships.
    ["bring us alongside the vigilante for boarding", { kind: "lay-aboard", target: "vigilante" }],
    ["lay us aboard the hoy", { kind: "lay-aboard", target: "hoy" }],
    ["make fast to the hoy", { kind: "lay-aboard", target: "hoy" }],
    ["order the vigilante's captain to come aboard", { kind: "hail-boat", vessel: "vigilante" }],
    ["signal the vigilante to send their captain to us", { kind: "hail-boat", vessel: "vigilante" }],
    ["plot a course to intercept the vigilante", { kind: "intercept", target: "vigilante" }],
    ["put the cutter in the water and tow her", { kind: "hoist", way: "out", boat: "first-cutter", tow: true }],
    // Questions.
    ["what's the damage report?", { kind: "ask", about: "damage" }],
    ["gun status", { kind: "ask", about: "guns" }],
    ["What's our depth here?", { kind: "ask", about: "depth" }],
    ["what's the status of our anchor", { kind: "ask", about: "anchor" }],
    ["what about the vigilante", { kind: "make-of", vessel: "vigilante" }],
    ["what distance is the vigilante?", { kind: "make-of", vessel: "vigilante" }],
    // The second handful.
    ["top sails", { kind: "make-sail", preset: "topsails" }],
    ["bar poles", { kind: "make-sail", preset: "bare poles" }],
    ["full and by with all plain sail", [{ kind: "full-and-by" }, { kind: "make-sail", preset: "plain sail" }]],
    ["back all our sails", { kind: "trim-sail", work: "stop" }],
    ["set the sails aback", { kind: "trim-sail", work: "stop" }],
    ["lay the yards aback", { kind: "trim-sail", work: "stop" }],
    ["tack to port", { kind: "tack" }],
    ["veer away", { kind: "steer", course: { kind: "wind", deg: -11.25 } }],
    ["put a shot over the vigilante's bow", { kind: "fire", how: "warning", target: "vigilante" }],
    ["put a shot over the bow of the vigilante", { kind: "fire", how: "warning", target: "vigilante" }],
    ["give the vigilante a warning shot", { kind: "fire", how: "warning", target: "vigilante" }],
    ["fire on all enemies as the guns bear", { kind: "fire", how: "as-they-bear", any: true }],
    ["fire guns as they bear on any warship", { kind: "fire", how: "as-they-bear", any: true }],
    ["give the boatswain idlers to mend the sails", { kind: "repair", what: "sails", from: "idlers" }],
    ["grapple the vigilante", { kind: "grapple", target: "vigilante" }],
    ["board the vigilante", { kind: "boarders", what: "away", target: "vigilante" }],
    ["send the boarders to the hoy", { kind: "boarders", what: "away", target: "hoy" }],
    ["signal the prizes to close to us", { kind: "signal-vessel", to: "prizes", steps: [{ kind: "close" }] }],
    ["signal marie-jeanne to take course 150", { kind: "signal-vessel", to: ["marie-jeanne"], steps: [{ kind: "course", heading: 150 }] }],
    ["dispatch the cutter to take the vigilante", { kind: "boat", what: "possess", boat: "first-cutter", vessel: "vigilante" }],
    ["put the cutter in the water on the larboard side", { kind: "hoist", way: "out", boat: "first-cutter" }],
    ["what is the tide?", { kind: "ask", about: "tide" }],
    ["What's the tide and current now?", { kind: "ask", about: "tide" }],
    ["Are we grounded?", { kind: "ask", about: "aground" }],
    ["will the guns bear on vigilante?", { kind: "ask", about: "guns-bear", of: "vigilante" }],
    ["what is our quarters status?", { kind: "ask", about: "quarters" }],
    ["What's our draught on the Pelican?", { kind: "ask", about: "draught" }],
    ["What's our bearing and distance from the hoy?", { kind: "make-of", vessel: "hoy" }],
    ["what's the vigilante's course and speed", { kind: "make-of", vessel: "vigilante" }],
    // The lessons by a stranger who had never sailed (docs/review/lessons-stranger.md): the steps' own words among them.
    ["take in more sail", { kind: "shift-sail", by: "less" }],
    ["take in some more sail", { kind: "shift-sail", by: "less" }],
    ["turn through the wind", { kind: "tack" }],
    ["turn her through the wind, and set off the other way", { kind: "tack" }],
    ["go to No. 1 and stop next to it", { kind: "bring-to", target: "no1" }],
    ["sail to the hoy and stop", { kind: "bring-to", target: "hoy" }],
    ["go towards the hoy", { kind: "make-for", target: "hoy" }],
    ["catch the hoy", { kind: "keep-station", target: "hoy", mode: "close" }],
    ["catch up with the hoy", { kind: "keep-station", target: "hoy", mode: "close" }],
    ["chase the hoy and board her", { kind: "lay-aboard", target: "hoy" }],
    ["go alongside the hoy and board her", { kind: "lay-aboard", target: "hoy" }],
    ["stay next to the vigilante", { kind: "keep-station", target: "vigilante", mode: "station" }],
    ["fight the vigilante", { kind: "fire", how: "engage", target: "vigilante" }],
    ["run out the guns on the right", { kind: "guns", work: "run-out", side: "starboard" }],
    ["run the guns out on the left side", { kind: "guns", work: "run-out", side: "larboard" }],
    ["fire at the hoy as we go by", { kind: "fire", how: "as-they-bear", target: "hoy" }],
    ["fire at the hoy when we pass it", { kind: "fire", how: "as-they-bear", target: "hoy" }],
    ["go round No. 1 keeping it on the right", { kind: "round", mark: "no1", side: "starboard" }],
    ["round No. 1 and keep it on the starboard side", { kind: "round", mark: "no1", side: "starboard" }],
    ["round No. 1, keeping it on the starboard hand", { kind: "round", mark: "no1", side: "starboard" }],
    ["go to the finish line", { kind: "sail-course" }],
    ["cross the start line", { kind: "sail-course" }],
    ["sail between the mark boat and the pin buoy", { kind: "sail-course" }],
    ["bring our guns to bear on the vigilante", { kind: "yaw", target: "vigilante" }],
    ["turn right until the guns bear on the vigilante", { kind: "yaw", target: "vigilante" }],
    ["look for the lugger", { kind: "ask", about: "sight" }],
    ["look for her", { kind: "ask", about: "sight" }],
  ])("%s", (line, intent) => expect(read(line)).toEqual(intent));

  it("takes nothing for more than it says", () => {
    expect(read("don't set all the sails she'll bear")).not.toEqual({ kind: "carry-sail" });
    expect(read("set speed 40 knots")).not.toEqual({ kind: "keep-speed", kn: 40 });
    expect(read("fire at the hull of the church")).toBeNull();
  });
});
