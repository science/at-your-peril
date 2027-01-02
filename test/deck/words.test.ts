import { describe, expect, it } from "vitest";
import { alertParts, clockLine, compassPoint, aloftOrder, inShrouds, ladderOrder, ladderRefusal, ladderWords, markName, mastheadMark, orderName, pencilName, shownIn, slateLines, WORDS_FILTERS } from "../../tools/deck/src/words.ts";
import { captainFrame } from "../../src/present/captain-frame.ts";
import { alertLine, byUrgency, type Alert } from "../../src/present/alerts.ts";
import { thickWeather } from "../../src/cli/thick-weather.ts";

describe("what the masthead has in sight and the deck has not, on the ribbon", () => {
  it("says that he sees her now, and when he first did", () => {
    expect(mastheadMark({ name: "a brig", ago: 20 })).toBe("in sight from the masthead: A brig, just seen");
    expect(mastheadMark({ name: "a brig", tag: "B", ago: 400 })).toBe("in sight from the masthead: B, a brig, first seen 6 min ago");
  });
});

describe("the deck page's words (the-captains-view.md, CV9)", () => {
  it("names the compass points, by the point", () => {
    expect(compassPoint(0)).toBe("N");
    expect(compassPoint(11.25)).toBe("NbE");
    expect(compassPoint(356)).toBe("N");
    expect(compassPoint(-90)).toBe("W");
  });

  it("writes the slate from what the captain is told: her head, the log, the wind, the sail, the orders", () => {
    const told = captainFrame(thickWeather(1)).told;
    const text = slateLines(told).join("\n");
    expect(text).toMatch(/Head W/);
    expect(text).toMatch(/Log \d+(\.\d)? kn/);
    expect(text).toMatch(/Wind N/);
    expect(text).toMatch(/Sail: /);
  });

  it("gives the clock as the ship's time of day, its rate, and whether it is stopped (T29)", () => {
    // The game opens at eight in the morning (START_HOUR): an hour and two minutes in is 09:02.
    expect(clockLine(3725, 20, false)).toBe("09:02:05  ×20");
    expect(clockLine(65, 1, true)).toBe("08:01:05  stopped");
    expect(clockLine(6013, 1, true)).toBe("09:40:13  stopped");
    expect(clockLine(16 * 3600 + 5, 1, false)).toBe("00:00:05  ×1");
  });
});

describe("alerts on the deck page (T145)", () => {
  const told = () => captainFrame(thickWeather(1)).told;
  const danger: Alert = { kind: "danger", t: 3725, who: "Master", text: "Shoal water ahead, sir.", answers: [], urgent: true };
  const waits: Alert = { kind: "question", t: 3600, who: "First lieutenant", text: "Shall I get the spare topsails up, sir?", answers: ["yes", "no"], urgent: false };

  it("an alert as a line: its time, who raised it, his words", () => {
    expect(alertLine(danger)).toBe("[09:02] Master: Shoal water ahead, sir.");
  });

  it("the urgent first, then those that can wait", () => {
    expect(byUrgency([waits, danger])).toEqual([danger, waits]);
  });

  // At the top till 2026-12-28 (the user: it "keeps flashing with text/speech from the master"): coming and going there, they moved every line under them.
  it("puts the urgent alerts at the foot of the slate, flagged, so that nothing above them moves; those that can wait stay off it", () => {
    const lines = slateLines(told(), [], [waits, danger]);
    expect(lines.at(-1)).toBe("⚑ [09:02] Master: Shoal water ahead, sir.");
    expect(lines.slice(0, -1)).toEqual(slateLines(told()));
    expect(lines.join("\n")).not.toMatch(/spare topsails/);
  });

  it("things numbered in it, to be answered by their numbers, are the buttons, and stand off the slate (the newcomer's raid: a paragraph run together, and buttons that said 1 to 5)", () => {
    const plan: Alert = { kind: "question", t: 3725, who: "First lieutenant", text: 'To take the battery, sir: I lead them.\n1. Who leads: I do, sir\n2. How many: thirty men\nGive me a number to change it, sir, or "carry on".', answers: ["carry on", "1", "2", "belay"], urgent: true };
    expect(alertParts(plan)).toEqual({
      text: ["[09:02] First lieutenant: To take the battery, sir: I lead them.", 'Give me a number to change it, sir, or "carry on".'],
      answers: [{ line: "1", words: "1. Who leads: I do, sir", long: true }, { line: "2", words: "2. How many: thirty men", long: true }, { line: "carry on", words: "carry on" }, { line: "belay", words: "belay" }],
    });
    expect(alertParts(waits)).toEqual({ text: ["[09:00] First lieutenant: Shall I get the spare topsails up, sir?"], answers: [{ line: "yes", words: "yes" }, { line: "no", words: "no" }] });
    expect(slateLines(told(), [], [plan]).at(-1)).toBe("⚑ [09:02] First lieutenant: To take the battery, sir: I lead them.");
  });

  it("leaves another vessel's routine business off the slate: our boat in a prize's tow", () => {
    const v = { ...told(), boats: "The cutter is in tow astern of the Deux Frères", boatsRoutine: true as const };
    expect(slateLines(v).join("\n")).not.toMatch(/Deux Frères/);
    expect(slateLines({ ...v, boatsRoutine: undefined }).join("\n")).toMatch(/in tow astern of the Deux Frères/);
  });

  it("the Alerts filter hides the log's lines: the open alerts are shown in their place", () => {
    for (const k of ["captain", "officer", "officer-reply", "ship", "ship-reply"]) expect(shownIn("alerts", k)).toBe(false);
  });
});

describe("the filters on the officers' words", () => {
  const kinds = ["captain", "officer", "officer-reply", "ship", "ship-reply"] as const;
  const shown = (f: (typeof WORDS_FILTERS)[number]["id"]) => kinds.filter((k) => shownIn(f, k));

  it("shows everything, what the captain has said with the answers to it, the officers and crew, or the ship", () => {
    expect(WORDS_FILTERS.map((f) => f.id)).toEqual(["all", "orders", "captain", "officers", "ship", "alerts"]);
    expect(shown("all")).toEqual([...kinds]);
    // His written orders are in the lines' place under "Orders" (the user's UAT, 2026-12-26).
    expect(shown("orders")).toEqual([]);
    expect(shown("captain")).toEqual(["captain", "officer-reply", "ship-reply"]);
    expect(shown("officers")).toEqual(["officer", "officer-reply"]);
    expect(shown("ship")).toEqual(["ship", "ship-reply"]);
  });

  it("shows a line of no known kind only under all", () => {
    expect(shownIn("all", undefined)).toBe(true);
    expect(shownIn("ship", undefined)).toBe(false);
  });
});

describe("the guns run out, as the quarters line says", () => {
  it("reads each side's guns from the line", async () => {
    const { gunsOut } = await import("../../tools/deck/src/words.ts");
    expect(gunsOut(null)).toEqual({ larboard: false, starboard: false });
    expect(gunsOut("At quarters, clearing for action: six minutes more")).toEqual({ larboard: false, starboard: false });
    expect(gunsOut("At quarters, cleared for action; guns run out, loaded with round")).toEqual({ larboard: true, starboard: true });
    expect(gunsOut("At quarters, cleared for action; starboard guns run out, larboard cast loose")).toEqual({ larboard: false, starboard: true });
    expect(gunsOut("At quarters, cleared for action; starboard guns cast loose, larboard run out")).toEqual({ larboard: true, starboard: false });
    expect(gunsOut("At quarters, cleared for action; guns partly run out")).toEqual({ larboard: true, starboard: true });
  });
});

describe("F6, the ladder (the user, 2026-12-17)", () => {
  it("sends him below from the deck, on deck from below, and back the way he came while on the ladder", () => {
    expect(ladderOrder({ at: "deck", to: null })).toBe("go below");
    expect(ladderOrder({ at: "below", to: null })).toBe("go on deck");
    expect(ladderOrder({ at: "deck", to: "below" })).toBe("go on deck");
    expect(ladderOrder({ at: "below", to: "deck" })).toBe("go below");
    expect(ladderOrder(undefined)).toBe("go below");
  });

  it("knows the game's refusal of the walk while the clock is stopped, and no other line (T231)", () => {
    expect(ladderRefusal(["(The clock is stopped, and the walk takes time: resume first, then go below.)"])).toBe("The clock is stopped, and the walk takes time: resume first, then go below.");
    expect(ladderRefusal(["> go on deck", "(The clock is stopped for the master's question: answer it first, then go on deck.)"])).toBe("The clock is stopped for the master's question: answer it first, then go on deck.");
    expect(ladderRefusal(["Officer of the watch: Aye aye, sir. I have the deck.", "Walking from the deck to your cabin (2 seconds)..."])).toBeNull();
    expect(ladderRefusal(["(You are below.)"])).toBeNull();
    expect(ladderRefusal([])).toBeNull();
  });

  it("shows the walk to the cabin and the climb back with the whole seconds left; nothing off the ladder (T152)", () => {
    expect(ladderWords({ at: "deck", to: "below", arrives: 108 }, 100)).toBe("Walking from the deck to your cabin... 8");
    expect(ladderWords({ at: "deck", to: "below", arrives: 108 }, 100.4)).toBe("Walking from the deck to your cabin... 8");
    expect(ladderWords({ at: "below", to: "deck", arrives: 103 }, 100)).toBe("Climbing from your cabin to the deck... 3");
    // Turned back on the ladder: the other words, and his own count.
    expect(ladderWords({ at: "deck", to: "deck", arrives: 104 }, 100)).toBe("Climbing from your cabin to the deck... 4");
    expect(ladderWords({ at: "deck", to: "below", arrives: 100 }, 100.2)).toBe("Walking from the deck to your cabin... 0");
    expect(ladderWords({ at: "deck", to: null }, 100)).toBeNull();
    expect(ladderWords(undefined, 100)).toBeNull();
  });

  it("counts his climb to the crosstrees and down, and F7 takes him the other way (T312)", () => {
    expect(ladderWords({ at: "deck", to: "aloft", arrives: 220, up: 0.1 }, 100)).toBe("Climbing the shrouds to the crosstrees... 120");
    expect(ladderWords({ at: "aloft", to: "deck", arrives: 220, up: 0.9 }, 100)).toBe("Coming down from aloft... 120");
    expect([undefined, { at: "deck", to: null }, { at: "deck", to: "aloft" }, { at: "aloft", to: null }, { at: "aloft", to: "deck" }].map((c) => aloftOrder(c as never))).toEqual(["go aloft", "go aloft", "come down from aloft", "come down from aloft", "go aloft"]);
    expect(ladderOrder({ at: "aloft", to: null })).toBe("go on deck");
    expect(ladderRefusal(["(The clock is stopped, and the climb takes time: resume first, then go aloft.)"])).toMatch(/^The clock/);
  });

  it("has him in the shrouds, and not on the ladder, only when he is above the deck or going up from it", () => {
    const at = (c: object) => inShrouds(c as never);
    expect([at({ at: "deck", to: "aloft" }), at({ at: "aloft", to: "deck", up: 0.4 }), at({ at: "aloft", to: "below", up: 0.4 })]).toEqual([true, true, true]);
    expect([at({ at: "aloft", to: null, up: 1 }), at({ at: "below", to: "aloft" }), at({ at: "aloft", to: "below" }), at({ at: "deck", to: "below" }), at({ at: "deck", to: null })]).toEqual([false, false, false, false, false]);
  });
});

describe("strange sails lettered on the deck and the chart (T150)", () => {
  it("a lettered sail's mark reads her letter then her words; the chart's pencil the letter and the time; a click puts the letter in the order line", () => {
    expect(markName({ name: "the chasse-marée on the lee bow", tag: "B" })).toBe("B, the chasse-marée on the lee bow");
    expect(markName({ name: "the Vigilante" })).toBe("The Vigilante");
    expect(pencilName({ name: "the lug-rigged sail ahead", tag: "A" })).toBe("A");
    expect(pencilName({ name: "the Furet" })).toBe("the Furet");
    expect(orderName({ name: "the chasse-marée", tag: "B" })).toBe("B");
    expect(orderName({ name: "a strange sail" })).toBe("the strange sail");
  });
});

describe("a struck ship's label says so (T154)", () => {
  it("the deck's mark and the chart's pencil add her state after her name", () => {
    expect(markName({ name: "the chasse-marée on the lee bow", tag: "B", struck: "struck" })).toBe("B, the chasse-marée on the lee bow · struck");
    expect(markName({ name: "the Vigilante", struck: "prize" })).toBe("The Vigilante · prize");
    expect(pencilName({ name: "the lug-rigged sail ahead", tag: "B", struck: "struck" })).toBe("B · struck");
    expect(pencilName({ name: "the Vigilante", struck: "struck" })).toBe("the Vigilante · struck");
    expect(orderName({ name: "the chasse-marée", tag: "B", struck: "struck" })).toBe("B");
  });
});
