/**
 * A landsman's word taken, and answered in the sea's (T108, docs/design/words-aboard.md): the lexicon reads a line it
 * cannot read as typed with the landsman's words put into the sea's, and says which were used.
 */
import { describe, expect, it } from "vitest";
import { interpretOffline } from "../../src/command/interpret.ts";
import { seaLine } from "../../src/command/landsman.ts";
import { contextOf, loadCorpus } from "./corpus.ts";

const corpus = loadCorpus();
const ctx = contextOf(corpus, corpus.groups.find((g) => g.id === "steer-quarter-point")!);
const read = (line: string) => interpretOffline(line, ctx);
const sameAs = (landsman: string, sea: string) => {
  const a = read(landsman), b = read(sea);
  expect(b.reply.kind, sea).toBe("directive");
  expect(a.reply, landsman).toEqual(b.reply);
  return a;
};

describe("the sea's line for a landsman's (T108)", () => {
  it("puts larboard and starboard for left and right where they name a side or a turn", () => {
    expect(seaLine("2 points to the left")?.text).toBe("2 points to larboard");
    expect(seaLine("fire the right broadside")?.text).toBe("fire the starboard broadside");
    expect(seaLine("turn left")?.text).toBe("turn larboard");
    expect(seaLine("left 10 degrees")?.text).toBe("larboard 10 degrees");
  });

  it("leaves the sea's own uses of right alone, and lines with no landsman's word", () => {
    expect(seaLine("make for the hoy right ahead")).toBeNull();
    expect(seaLine("steer north")).toBeNull();
  });
});

describe("the lexicon reads a landsman's order as the sea's (T108)", () => {
  it("sides", () => {
    expect(sameAs("two points to the left", "two points to larboard").landsman?.words).toEqual(["left"]);
    sameAs("alter course two points to the right", "alter course two points to starboard");
    sameAs("fire the left guns", "fire the larboard guns");
    sameAs("left ten degrees", "larboard ten degrees");
  });

  it("speed, stopping and going straight", () => {
    expect(sameAs("speed up", "make more sail").landsman).toEqual({ words: ["faster"], sea: "make more sail" });
    sameAs("go faster", "make more sail");
    sameAs("slow down", "take in sail");
    sameAs("stop", "heave to");
    sameAs("reverse", "lay all aback");
    sameAs("go straight ahead", "steady as she goes");
  });

  it("sails and the boat", () => {
    sameAs("put up more sails", "make more sail");
    sameAs("take down the sails", "take in sail");
    sameAs("take down all the sails", "take in all sail");
    sameAs("launch the boat", "hoist out the boat");
  });

  it("a line read as typed keeps its reading and is no landsman's", () => {
    for (const line of ["turn right ten degrees", "stop firing", "stop her", "two points to port", "port the helm"]) {
      const r = read(line);
      expect(r.reply.kind, line).toBe("directive");
      expect(r.landsman, line).toBeUndefined();
    }
  });

  it("asks where the landsman's word has two sea meanings, or no amount", () => {
    const round = read("turn her round");
    expect(round.reply).toEqual({ kind: "clarify", question: "Turn her round, sir? Tack or wear?", options: ["tack", "wear"] });
    expect(round.landsman?.words).toEqual(["turn-round"]);
    const left = read("turn left");
    expect(left.reply).toEqual({ kind: "clarify", question: "How far to larboard, sir?", verb: "steer" });
    expect(left.landsman?.words).toEqual(["left"]);
  });
});

describe("veer to fire, as the yaw (T108, W6)", () => {
  const hoyCtx = contextOf(corpus, corpus.groups.find((g) => g.id === "yaw-hoy")!);
  const readHoy = (line: string) => interpretOffline(line, hoyCtx);

  it("puts yaw for veer, turn or swing to fire", () => {
    expect(seaLine("veer to fire")?.text).toBe("yaw to fire");
    expect(seaLine("veer off and fire")?.text).toBe("yaw to fire");
    expect(seaLine("turn her to fire on the hoy")?.text).toBe("yaw to fire on the hoy");
    expect(seaLine("swing round and fire at the hoy")?.text).toBe("yaw to fire on the hoy");
    expect(seaLine("veer to fire on the hoy as she's ready")?.text).toBe("yaw to fire on the hoy as each broadside is ready");
    expect(seaLine("turn and fire each in turn")?.text).toBe("yaw to fire as each broadside is ready");
    expect(seaLine("veer and fire on the hoy as they bear")?.text).toBe("yaw to fire on the hoy");
  });

  it("the lexicon reads it as the yaw, and says the word was veer", () => {
    const a = read("veer to fire");
    expect(a.reply).toEqual(read("yaw to fire").reply);
    expect(a.landsman?.words).toEqual(["veer-to-fire"]);
    expect(readHoy("veer off and fire on the hoy").reply).toEqual(readHoy("yaw and fire on the hoy").reply);
  });

  it("as she's ready, the standing yaw (75's each)", () => {
    const a = readHoy("veer to fire on the hoy as she's ready");
    expect(a.reply).toEqual(readHoy("yaw to fire on the hoy as each broadside is ready").reply);
    expect(a.reply.kind === "directive" && a.reply.directive.intent).toMatchObject({ kind: "yaw", each: true });
    expect(readHoy("veer and fire on the hoy as they bear").reply).toEqual(readHoy("yaw and fire on the hoy").reply);
  });

  it("leaves the cable's veer to the anchor's order", () => {
    expect(seaLine("veer to sixty fathoms")).toBeNull();
    expect(read("veer to sixty fathoms").landsman).toBeUndefined();
  });
});
