/**
 * The words players use (the automated playtest of 2026-12-11, ten games, and the user's own journals): each line
 * below was once answered "I don't understand", taken for a sail plan, or for a course. Typed at the start of the
 * first command, offline, each now gets an answer of its own. A line here that stops being read is a regression;
 * lines not yet read wait in docs/review/rerecord-queue.md for Jev and the model.
 */
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";

const LINES = [
  // Questions about a vessel, and about our own ship.
  "what do you make of her?", "what do you make of that sail?", "what ship is that?", "what is she?", "how far is the Marie-Jeanne?",
  "how far off is the Vigilante?", "range to the Vigilante?", "bearing of the Vigilante?", "how is the Vigilante?", "what of the Deux Frères?",
  "is the Vigilante damaged?", "what's our damage?", "damage report", "report damage", "what damage have we taken?", "state of the ship?",
  "what's the water in the well?", "what vessels are in sight?", "where are the merchants?", "how many prizes have we?",
  // The game's own words, as a captain says them.
  "status report", "report", "sitrep", "carry on", "very well, carry on", "continue", "very good", "make it so", "aye",
  // The guns.
  "engage the Vigilante", "engage the enemy", "fire at will", "fire when ready", "fire the larboard battery", "fire the bow chasers", "fire high",
  "fire low", "load chainshot", "another shot across her bows", "fire another warning shot at the Deux Frères", "shift the bow chasers forward",
  // Colours.
  "show no colours", "hoist false colours", "haul down the colours", "hoist french colurs", "run up our english colors",
  // Boats, prizes and the chase.
  "send a prize crew to the Marie-Jeanne", "away the cutter to the Marie-Jeanne", "man the cutter", "go after the Marie-Jeanne",
  "pursue the Deux Frères", "intercept the Deux Frères", "chase the Deux Frères", "make for the Vigilante", "retrieve the cutter",
  "get the cutter back", "haul the cutter alongside", "signal the prizes to make for Plymouth", "order the Deux Frères to follow me",
  "signal the Marie-Jeanne to close", "send the Marie-Jeanne into Plymouth",
  // The pumps, and orders in a row.
  "pump ship", "man both pumps", "hoist our colours, beat to quarters and close the Vigilante",
];
const NOT_READ = /I don't understand|No such sail plan|Steer what course/;

describe("the words players use, read offline at the start of the first command", () => {
  it.each(LINES)("%s", (line) => {
    const r = startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null });
    if ("error" in r) throw new Error(r.error);
    const s: Session = r.session;
    const out = execute(s, line).join("\n");
    expect(out).not.toMatch(NOT_READ);
    expect(out.trim()).not.toBe("");
  });
});
