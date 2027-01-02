/**
 * Turns of phrase: an order or a question put another way by its grammar ("get the royals furled", "tell me how fast we're going"), or said with a stranger's verb
 * ("put her on 330"). Until 2027-01-01 only Jev read them, and a player on the public site has no Jev. `src/command/phrases.ts`; what was measured is in
 * docs/review/plain-wordings.md.
 */
import { describe, expect, it } from "vitest";
import type { ParseContext } from "../../src/command/context.ts";
import { interpretOffline } from "../../src/command/interpret.ts";
import type { Directive } from "../../src/orders/directive.ts";

const vessel = (id: string, name: string, aliases: string[] = []) => ({ id, name, aliases });
const SEA: ParseContext = {
  presets: ["bare poles", "storm staysails", "close-reefed topsails", "double-reefed topsails", "reefed topsails", "topsails", "topgallants", "plain sail", "royals", "all sail"],
  marks: [vessel("hoy", "the hoy", ["hoy"]), vessel("vigilante", "the Vigilante"), vessel("marie-jeanne", "the Marie-Jeanne"), vessel("1", "No. 1")],
  vessels: ["hoy", "vigilante", "marie-jeanne"], ours: { boats: ["first-cutter"], prizes: ["marie-jeanne"] },
};
const read = (line: string): unknown => {
  const r = interpretOffline(line, SEA);
  if (r.unresolved || r.reply.kind !== "directive") return null;
  const all: unknown[] = [];
  for (let d: Directive | undefined = r.reply.directive; d; d = d.then) all.push(d.intent);
  return all.length === 1 ? all[0] : all;
};
const to = (deg: number) => ({ kind: "steer", course: { kind: "absolute", deg } });

describe("an order turned about", () => {
  it.each<[string, unknown]>([
    // The verb at the end.
    ["get the royals furled", { kind: "handle-sail", work: "furl", sails: "royals" }],
    ["I want the larboard guns loaded", { kind: "load", side: "larboard" }],
    ["the anchor is to be let go", { kind: "anchor", what: "let-go" }],
    // To the man whose work it is.
    ["have the sailmaker mend the sails", { kind: "repair", what: "sails" }],
    ["have the carpenter sound the well", { kind: "ask", about: "well" }],
    // What is said before it, and why it is given.
    ["see if you can get the anchor up", { kind: "anchor", what: "weigh" }],
    ["the guns are hot, cease firing", { kind: "cease-fire" }],
    // The same order with another verb.
    ["put her on 330", to(330)],
    ["steer steer 060", to(60)],
    ["let her go for another mile", { kind: "keep-on", distanceNm: 1 }],
    ["give me more sail", { kind: "shift-sail", by: "more" }],
    ["get all the sail off her", { kind: "make-sail", preset: "bare poles" }],
    ["work up to windward of the hoy and stay there", { kind: "gauge", target: "hoy" }],
    ["get a line across to the hoy, we will tow her", { kind: "tow", what: "take", vessel: "hoy" }],
    ["lay the main topsail to the mast", { kind: "trim-sail", work: "back", groups: ["main"] }],
    // Where she is to go, and the sail for it.
    ["make towards the hoy under topsails", [{ kind: "make-for", target: "hoy" }, { kind: "make-sail", preset: "topsails" }]],
    // Another vessel told what to do, in the landsman's form of the word too.
    ["order the marie-jeanne to hove to", { kind: "signal-vessel", to: ["marie-jeanne"], steps: [{ kind: "heave-to" }] }],
    ["give 'em a cheer", { kind: "rally", how: "cheer" }],
    // Quarters with no drum.
    ["pass the word for quarters without beating the drum", { kind: "quarters", beat: "to", quietly: true }],
  ])("%s", (line, want) => expect(read(line)).toEqual(want));

  it.each<[string, unknown]>([
    ["tell me whether she has struck", { kind: "ask", about: "struck" }],
    ["tell me what our depth is", { kind: "ask", about: "depth" }],
    ["I want to know if the guns are loaded", { kind: "ask", about: "guns" }],
    ["what time is sunset?", { kind: "ask", about: "hour", of: "day" }],
    ["are we hit?", { kind: "ask", about: "damage" }],
    ["how are the wounded?", { kind: "ask", about: "losses" }],
    ["how far off the shore are we?", { kind: "ask", about: "bearing", of: "land" }],
    ["is the helm mine or yours?", { kind: "ask", about: "con" }],
    ["is the hoy firing at us?", { kind: "make-of", vessel: "hoy" }],
  ])("a question: %s", (line, want) => expect(read(line)).toEqual(want));

  it("takes a run on a bearing for one order, and the next for the second", () => {
    expect(read("run two miles north and heave to")).toEqual([{ ...to(0), distanceNm: 2 }, { kind: "heave-to" }]);
    expect(read("run a mile then north")).toEqual([{ kind: "keep-on", distanceNm: 1 }, to(0)]);
  });
});

describe("the cable slipped with a buoy on it", () => {
  const slip = { kind: "anchor", what: "slip" }, buoy = { kind: "anchor", what: "buoy" };
  // One piece of work, whichever he names first: the buoy is bent on before the cable goes.
  it.each([
    "slip the cable and put a buoy on it", "slip the cable and leave a buoy on it", "slip the cable with a buoy on it", "slip the cable, but buoy it first", "slip the cable and put a buoy on the end", "slip and leave a buoy", "slip with a buoy", "slip the cable and buoy the anchor",
    "slip it and buoy the end", "buoy the cable and slip", "buoy the cable and slip it", "buoy and slip the cable", "buoy it and slip", "buoy the anchor and slip the cable", "put a buoy on the cable and slip it", "put a buoy on the cable, then slip", "slip the cable then buoy it",
  ])("%s", (line) => expect(read(line)).toEqual(slip));
  it("of the anchor named", () => {
    expect(read("slip the small bower and put a buoy on it")).toEqual({ ...slip, anchor: "small-bower" });
    expect(read("buoy the best bower and slip it")).toEqual({ ...slip, anchor: "best-bower" });
  });
  it("what comes after it is an order of its own", () => {
    expect(read("buoy the cable and slip, then steer north")).toEqual([slip, to(0)]);
    expect(read("buoy the cable then steer north")).toEqual([buoy, to(0)]);
  });
  // A cut cable leaves the anchor its own buoy: none is kept for the next anchor.
  it("cut, and buoyed", () => expect(read("cut the cable and buoy it")).toEqual({ kind: "anchor", what: "cut" }));
  it.each(["buoy the cable", "buoy the cable, ready to slip", "put a buoy on the cable so we can slip it"])("only to be ready: %s", (line) => expect(read(line)).toEqual(buoy));
  it("two anchors named are two orders", () => expect(read("slip the best bower's cable and buoy the small bower")).toEqual([{ ...slip, anchor: "best-bower" }, { ...buoy, anchor: "small-bower" }]));
});

describe("a line that is not to be made out is left", () => {
  it.each([
    "don't get the royals furled", "I want the topsails set, but not the courses", "get the royals furled or reefed", "get the royals furled if it blows", // a "not", an "or", an "if"
    "have the guns loaded?", "have the guns been loaded?", // a question, and not the order to load them
    "get the colours struck", "get the colours brought in", "I want the flag lowered", // whose? And ours would be a surrender
    "get her secured", "I want them loaded", "the hoy is to take in the jib",
    "stop the repairs and put men on the guns", // and not to stop her, and then to repair
    "no colours", "this tack", "that leaves", "with this match", "bring to sail", // half a thing said
    "take that in", "fire on that ship", "tell the hoy to fire on us", "ask the pilot to steer", "have the men wait", "the hoy is to run", "it is to stay",
    "hold on till I say", "get some guns", "I want the hoy", "we must tack", "have the anchor let go when we are in six fathoms",
  ])("%s", (line) => expect(read(line)).toBeNull());

  it("leaves the coast out of the orders about a vessel", () => {
    expect(read("I want some sea room between us and that coast")).toEqual({ kind: "stand-out" });
  });
});
