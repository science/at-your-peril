import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createSession, execute, submit, tick } from "../../src/cli/session.ts";
import type { ModelInterpreter } from "../../src/command/model.ts";
import type { Reply } from "../../src/command/reply.ts";
import { F5_WEATHERLINESS, frigateAtSea, sail } from "../orders/support.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { createWorld } from "../../src/orders/world.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { demo, SCENARIOS } from "../../src/cli/scenarios.ts";
import { ours } from "../../src/orders/world.ts";

const session = (opts?: { autoPause?: boolean | "normal" | "aggressive" | "off" }) => createSession(frigateAtSea({ heading: 90, speedKn: 6 }), opts);

describe("the REPL session", () => {
  it("waits paused for the captain's first order", () => {
    const s = session();
    expect(tick(s, 10)).toEqual([]);
    expect(s.clock.world.t).toBe(0);
  });

  it("takes orders in a seaman's words, and acknowledges them", () => {
    const s = session();
    expect(execute(s, "steer SE by S")).toEqual(["Master: Aye aye, sir."]);
    expect(ours(s.clock.world).order?.spec).toEqual({ kind: "steer", heading: 146.25 });
    expect(execute(s, "make sail topsails")[0]).toMatch(/topsails/);
    expect(ours(s.clock.world).sailOrder?.spec).toEqual({ kind: "make-sail", preset: "topsails" });
    execute(s, "full and by larboard");
    expect(ours(s.clock.world).order?.spec).toEqual({ kind: "full-and-by", tack: "larboard" });
    execute(s, "beat to N by E 3");
    expect(ours(s.clock.world).order?.spec).toEqual({ kind: "beat-to", bearing: 11.25, distanceNm: 3 });
    execute(s, "come about");
    expect(ours(s.clock.world).order?.spec.kind).toBe("tack");
    // Sail is still being made from the order before, so there are two things in hand; "belay" is the last order given,
    // the tack (T113), and he does not ask which.
    expect(execute(s, "belay")).toEqual(["Master: Belay the tack, aye aye, sir. Steady as she goes."]);
    expect(ours(s.clock.world).order).toBeNull();
    expect(ours(s.clock.world).sailOrder?.spec).toEqual({ kind: "make-sail", preset: "topsails" });
  });

  it("shortens sail or makes more a step from what she carries, and names the plan", () => {
    const s = session(); // under plain sail
    expect(execute(s, "shorten sail")).toEqual(["Master: Aye aye, sir: reefed topsails and topgallants. All hands to shorten sail. I have the sails, sir."]);
    expect(ours(s.clock.world).sailOrder?.spec).toEqual({ kind: "make-sail", preset: "reefed topsails and topgallants" });
    expect(execute(s, "shorten sail again")).toEqual(["Master: Aye aye, sir: reefed topsails. All hands to shorten sail."]);
    expect(execute(s, "shake out a reef")).toEqual(["Master: Aye aye, sir: plain sail. All hands to make sail."]);
    const bare = createSession(frigateAtSea({ preset: "bare poles" }));
    expect(execute(bare, "shorten sail")).toEqual(["Master: She has no sail left to shorten, sir."]);
  });

  it("hove to, making sail fills her, and shortening sail is done as she lies", () => {
    const s = createSession(demo(1)); // hove to under topsails, wind NE: on her starboard side
    expect(execute(s, "reef topsails")).toEqual(["Master: Aye aye, sir: reefed topsails. All hands to shorten sail; the courses stay hauled up while she lies to, and are set when she fills away."]);
    expect(ours(s.clock.world).crew.manoeuvre?.phase).toBe("hove to");
    expect(execute(s, "make all plain sail, then steer W")).toEqual(["Master: Aye aye, sir: all plain sail. All hands to make sail. Fill away, and steer W. I have the sails, sir."]);
    expect(ours(s.clock.world).crew.manoeuvre).toBeNull();
    const t = createSession(demo(1));
    expect(execute(t, "make all the sail she can carry")).toEqual(["Master: Aye aye, sir. I'll carry all the sail she'll bear, and shift it as the wind serves. Fill away: full and by, starboard tack. I have the sails, sir."]);
  });

  it("sails: the plans, then any canvas out but not set (working-the-sails.md, R2)", () => {
    const s = session();
    expect(execute(s, "sails")).toHaveLength(1);
    ours(s.clock.world).ship.sails["fore-course"]!.stage = "gear";
    const out = execute(s, "sails");
    expect(out[0]).toMatch(/topsails/);
    expect(out[1]).toBe("In their gear: fore course.");
  });

  it("says so when it does not understand", () => {
    const s = session();
    expect(execute(s, "splice the mainbrace")[0]).toMatch(/don't understand/);
    expect(execute(s, "steer nowhere")[0]).toMatch(/Steer what course/);
    expect(execute(s, "make sail kites")[0]).toMatch(/No such sail plan/);
    expect(execute(s, "help")[0]).toMatch(/steer <course>/);
  });

  it("an order or belay answers the call for orders: the clock runs again", () => {
    const s = session();
    execute(s, "steer S");
    expect(s.clock.paused).toBe(false);
    execute(s, "pause");
    execute(s, "belay");
    expect(s.clock.paused).toBe(false);
    execute(s, "pause");
    execute(s, "status");
    execute(s, "help");
    expect(s.clock.paused).toBe(true);
  });

  it("runs in real time at the chosen rate, and pauses", () => {
    const s = session();
    execute(s, "steer E");
    execute(s, "x5");
    tick(s, 2);
    expect(s.clock.world.t).toBe(10);
    execute(s, "pause");
    tick(s, 2);
    expect(s.clock.world.t).toBe(10);
    expect(execute(s, "x0")[0]).toMatch(/x1 to x100/);
    expect(execute(s, "x101")[0]).toMatch(/x1 to x100/);
    expect(s.clock.paused).toBe(true);
  });

  it("takes any whole rate from x1 to x100", () => {
    const s = session();
    execute(s, "steer E");
    expect(execute(s, "x7")).toEqual(["Time ×7."]);
    tick(s, 2);
    expect(s.clock.world.t).toBe(14);
    execute(s, "x3");
    tick(s, 2);
    expect(s.clock.world.t).toBe(20);
  });

  it("aggressive auto-pause: an order done is a call for orders", () => {
    const s = session({ autoPause: "aggressive" });
    execute(s, "steer S");
    execute(s, "resume");
    const out = tick(s, 300); // coming round, then steady on the course: the order is done
    expect(s.clock.paused).toBe(true);
    expect(out.at(-1)).toMatch(/Your orders, sir\?/);
    expect(out.some((l) => /Steady, sir/.test(l))).toBe(true);
  });

  it("with auto-pause off, reports events and runs on", () => {
    const s = session({ autoPause: false });
    execute(s, "steer S");
    execute(s, "resume");
    const out = tick(s, 300);
    expect(s.clock.paused).toBe(false);
    expect(s.clock.world.t).toBe(300);
    expect(out.some((l) => /Steady, sir/.test(l))).toBe(true);
  });

  it("auto-pause normal, aggressive or off: chosen in the REPL, shown in the status", () => {
    const s = session();
    expect(s.clock.autoPause).toBe("normal");
    expect(execute(s, "autopause aggressive")).toEqual(["Auto-pause aggressive: the clock stops after every report, sail set and tacks done included."]);
    expect(s.clock.autoPause).toBe("aggressive");
    expect(execute(s, "status").at(-1)).toMatch(/auto-pause aggressive\.$/);
    expect(execute(s, "autopause off")).toEqual(["Auto-pause off."]);
    expect(execute(s, "autopause on")).toEqual(["Auto-pause normal: the clock stops for trouble, questions and objectives, not for sail set or a tack done."]);
    expect(s.clock.autoPause).toBe("normal");
    expect(execute(s, "autopause")).toEqual(["Auto-pause is normal (autopause normal, aggressive or off)."]);
  });

  it("normal auto-pause: sail set and a tack done in real time leave the clock running", () => {
    // Seed 2: topgallants in force 5, a spar carries away about one tack in eight, which would stop the clock.
    const s = createSession(frigateAtSea({ heading: 360 - 61.875, speedKn: 6, seed: 2 }));
    execute(s, "make sail reefed topsails and topgallants");
    execute(s, "come about");
    execute(s, "x5");
    const out: string[] = [];
    // The reef: clewed down, a band tied in, hoisted again (working-the-sails.md, R3): about six minutes.
    for (let i = 0; i < 90; i++) out.push(...tick(s, 1));
    expect(out.join("\n")).toMatch(/She's under /);
    expect(out.join("\n")).toMatch(/She's round, sir/);
    expect(out.join("\n")).not.toMatch(/⚑/);
    expect(s.clock.paused).toBe(false);
  });

  it("'next' runs on until the order is done, with progress reports on the way", () => {
    const s = session();
    execute(s, "beat to N 2");
    const out = execute(s, "next");
    expect(out.some((l) => /fetched the mark/.test(l))).toBe(true);
    expect(out.some((l) => /The mark bears/.test(l))).toBe(true); // a progress report
    expect(s.clock.paused).toBe(true);
  });

  it("takes a course for a distance, in cables or miles", () => {
    const s = session();
    expect(execute(s, "steer ESE 9.3 cables")).toEqual(["Master: Aye aye, sir: ESE for 9.3 cables."]);
    expect(ours(s.clock.world).order?.spec).toEqual({ kind: "steer", heading: 112.5, distanceNm: 0.93 });
    // (Courses she can lie, the wind being north: one inside it the master questions first, under-way.md, U4.)
    execute(s, "steer 230 for 2 miles");
    expect(ours(s.clock.world).order?.spec).toEqual({ kind: "steer", heading: 230, distanceNm: 2 });
    execute(s, "steer S a mile");
    expect(ours(s.clock.world).order?.spec).toEqual({ kind: "steer", heading: 180, distanceNm: 1 });
    execute(s, "beat to NE 5 cables");
    expect(ours(s.clock.world).order?.spec).toEqual({ kind: "beat-to", bearing: 45, distanceNm: 0.5 });
    execute(s, "beat to NE 2 miles");
    expect(ours(s.clock.world).order?.spec).toEqual({ kind: "beat-to", bearing: 45, distanceNm: 2 });
  });

  it("'next' runs the distance, then the master reports it run and asks for orders", () => {
    const s = session();
    execute(s, "steer ESE 9.3 cables");
    const out: string[] = [];
    // Other reports (strain aloft) may stop her on the way: "next" again until the order is done.
    for (let i = 0; i < 5 && ours(s.clock.world).order; i++) out.push(...execute(s, "next"));
    expect(out.some((l) => /Steady, sir/.test(l))).toBe(false); // steady on the course is not the end of it
    expect(out.some((l) => /We've run our 9\.3 cables, sir/.test(l))).toBe(true);
    expect(s.clock.paused).toBe(true);
    expect(ours(s.clock.world).order).toBeNull();
  });

  it("understands orders in plain speech, not only the canonical words", () => {
    const s = session();
    expect(execute(s, "set a course ESE 9.3 cables")).toEqual(["Master: Aye aye, sir: ESE for 9.3 cables."]);
    expect(ours(s.clock.world).order?.spec).toEqual({ kind: "steer", heading: 112.5, distanceNm: 0.93 });
    execute(s, "Master, bring her round to two-thirty if you please");
    expect(ours(s.clock.world).order?.spec).toEqual({ kind: "steer", heading: 230 });
    execute(s, "two points to starboard");
    expect(ours(s.clock.world).order?.spec).toEqual({ kind: "steer", heading: 252.5 });
    execute(s, "course 090");
    expect(ours(s.clock.world).order?.spec).toEqual({ kind: "steer", heading: 90 });
    execute(s, "pause");
    execute(s, "go about");
    expect(ours(s.clock.world).order?.spec.kind).toBe("tack");
    expect(execute(s, "belay that")).toEqual(["Master: Belay the tack, aye aye, sir. Steady as she goes."]);
    expect(ours(s.clock.world).order).toBeNull();
  });

  it("asks when an order lacks something, and does nothing until told", () => {
    const s = session();
    expect(execute(s, "steer")).toEqual(["Officer of the watch: What course, sir?"]);
    expect(ours(s.clock.world).order).toBeNull();
    expect(s.clock.paused).toBe(true);
  });

  it("carries out a sequence from one order, reporting each step", () => {
    const s = session();
    expect(execute(s, "wear ship and then steer south")).toEqual(["Master: Wear ship, aye aye, sir. Then steer S."]);
    expect(ours(s.clock.world).queue?.specs).toEqual([{ kind: "steer", heading: 180 }]);
    const out: string[] = [];
    // "next" sees the wear through; the open course after it is run on only when the captain says yes.
    // In force 5 she splits the mizzen topgallant as she comes round, and the master asks to bend the spare: a step more.
    for (let i = 0; i < 16 && (ours(s.clock.world).order || ours(s.clock.world).queue); i++) out.push(...execute(s, s.askedNext ? "yes" : "next"));
    expect(out.some((l) => /She's round, sir, .* Now steer S\./.test(l))).toBe(true);
    expect(out.some((l) => /Steady, sir: S\./.test(l))).toBe(true);
  });

  it("in dev mode, an order that starts like a dev command is still an order", () => {
    const s = session();
    execute(s, "dev on");
    expect(execute(s, "set a course ESE 9.3 cables")).toEqual(["Master: Aye aye, sir: ESE for 9.3 cables."]);
    expect(execute(s, "set fore-course")[0]).toMatch(/fore course set/);
  });

  it("keeps the dev commands behind dev mode", () => {
    const s = session({ autoPause: false });
    expect(execute(s, "wind N 30")[0]).toMatch(/don't understand/);
    execute(s, "dev on");
    expect(execute(s, "wind N 30 1")[0]).toMatch(/30 kn over 1 minutes/);
    execute(s, "wait 5");
    expect(Math.round(s.clock.world.wind.meanSpeed / (1852 / 3600))).toBe(30);
    execute(s, "rudder 10");
    expect(ours(s.clock.world).crew.helm.order).toEqual({ kind: "rudder", angle: 10 });
    execute(s, "furl fore-topgallant");
    expect(ours(s.clock.world).ship.sails["fore-topgallant"]!.stage).toBe("furled");
  });

  it("writes a CSV trace of the ship's state in dev mode", () => {
    const s = session({ autoPause: false });
    const file = join(mkdtempSync(join(tmpdir(), "ayp-")), "trace.csv");
    execute(s, "dev on");
    execute(s, `trace ${file}`);
    execute(s, "wait 1");
    execute(s, "trace off");
    const lines = readFileSync(file, "utf8").trim().split("\n");
    expect(lines[0]).toMatch(/^t,x,y,heading/);
    expect(lines).toHaveLength(1 + 120);
  });

  it("lets observers watch every step, with that step's events", () => {
    const s = session();
    const seen: { t: number; events: string[] }[] = [];
    s.observers.push((w, events) => seen.push({ t: w.t, events: events.map((e) => e.type) }));
    execute(s, "come about");
    execute(s, "wait 1");
    expect(seen).toHaveLength(120);
    expect(seen[0]!.t).toBe(0.5);
    expect(seen.some((x) => x.events.includes("ManoeuvrePhase"))).toBe(true);
  });

  it("quits", () => {
    const s = session();
    execute(s, "quit");
    expect(s.quit).toBe(true);
  });
});

describe("orders the offline parser cannot place", () => {
  const stub = (reply: Reply, gate?: Promise<void>): ModelInterpreter => ({
    interpret: async () => { await gate; return reply; },
  });

  it("go to the model when a key is set; the game waits while it thinks", async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => { release = r; });
    const s = createSession(frigateAtSea({ heading: 90, speedKn: 6 }), { providers: { model: stub({ kind: "directive", directive: { intent: { kind: "make-sail", preset: "topsails" }, then: { intent: { kind: "steer", course: { kind: "absolute", deg: 330 } } } } }, gate) } });
    execute(s, "steer E");
    const pending = submit(s, "make sail topsails while you steer 330");
    const t0 = s.clock.world.t;
    tick(s, 5);
    expect(s.clock.world.t).toBe(t0); // stopped while the order is being understood
    release();
    expect(await pending).toEqual(["Master: Aye aye, sir: topsails. All hands to shorten sail, and steer NW by N. I have the sails, sir."]); // plain sail before
    expect(s.history.at(-1)).toMatchObject({ t: t0, line: "make sail topsails while you steer 330", reply: { kind: "directive" } });
    tick(s, 5);
    expect(s.clock.world.t).toBeGreaterThan(t0);
  });

  it("a sail order and a course in one line: both are given at once, and a later sail order keeps the course (UAT 2026-12-05)", async () => {
    // The journal's line and the model's recorded reply: "set all plain sail and set course east".
    const directive = { intent: { kind: "make-sail", preset: "all plain sail" }, then: { intent: { kind: "steer", course: { kind: "absolute", deg: 90 } } } } as const;
    const world = SCENARIOS["working-up"]!.create(1);
    const s = createSession(world, { providers: { model: stub({ kind: "directive", directive }) } });
    expect(await submit(s, "set all plain sail and set course east")).toEqual(["Master: Aye aye, sir: all plain sail. All hands to make sail, and steer E. I have the sails, sir."]);
    expect(ours(world).crew.helm.order).toMatchObject({ kind: "course", heading: 90 });
    tick(s, 9.5);
    execute(s, "make all sail she can carry"); // Jev read the captain's own words as this order
    tick(s, 300);
    // East was within six points of that wind (NE): she is taken aback, but the course stands.
    expect(ours(world).crew.helm.order).toMatchObject({ kind: "course", heading: 90 });
    expect(ours(world).sailOrder?.spec.kind).toBe("carry-sail");
  });

  it("without a key, the officer says he does not understand", async () => {
    const s = session();
    expect(await submit(s, "make sail topsails while you steer 330")).toEqual(["Officer of the watch: I don't understand, sir. (help lists the orders)"]);
  });

  // The page of help that holds the words for the thing he spoke of (2027-01-01): a player with no key has no other way to find them.
  it.each([
    ["do something clever with the cutter", "help boats"], ["the anchor wants looking at somehow", "help anchor"], ["make the guns nicer", "help gunnery"],
    ["let the topsails do as they like", "help sails"], ["wobble the sweeps", "help sweeps"], ["hoy flags somehow", "help signals"],
  ])("names the page of help that has the words: %s", async (line, page) => {
    expect((await submit(session(), line)).join(" ")).toMatch(new RegExp(`I don't understand, sir\\. \\(${page} has the words for it; help lists everything\\.\\)`));
  });
  it("names none when the line speaks of two things, or of none", async () => {
    for (const line of ["the cutter and the anchor, somehow", "flibber it"]) expect((await submit(session(), line)).join(" ")).toMatch(/\(help lists the orders\)/);
  });

  it("lines the offline parser understands never call the model", async () => {
    const s = createSession(frigateAtSea(), { providers: { model: { interpret: async () => { throw new Error("called"); } } } });
    expect(await submit(s, "steer 200")).toEqual(["Master: Aye aye, sir."]);
    expect(await submit(s, "status")).toHaveLength(4);
  });

  it("lines are taken in the order typed, even while one is with the model", async () => {
    const s = createSession(frigateAtSea(), { providers: { model: stub({ kind: "directive", directive: { intent: { kind: "tack" } } }) } });
    const a = submit(s, "put her about smartly like a good fellow");
    const b = submit(s, "steer 200");
    expect(await a).toEqual(["Master: Ready about, sir. Aye aye."]);
    expect(await b).toEqual(["Master: Aye aye, sir."]);
    expect(s.history.map((h) => h.line)).toEqual(["put her about smartly like a good fellow", "steer 200"]);
  });

  it("a failed call is reported, and the game goes on", async () => {
    const s = createSession(frigateAtSea(), { providers: { model: { interpret: async () => { throw new Error("network down"); } } } });
    expect((await submit(s, "make sail topsails while you steer 330"))[0]).toMatch(/Beg pardon, sir.*network down/);
    expect(s.busy).toBe(false);
  });
});

describe("the REPL in a sea trial", () => {
  const trialSession = async () => {
    const { createTrial } = await import("../../src/exercise/trials.ts");
    return createSession(createTrial("windward-leeward", 1, { par: false }));
  };

  it("lists the marks and the course", async () => {
    const s = await trialSession();
    expect(execute(s, "marks").join("\n")).toMatch(/No\. 1 .*cables/);
    const course = execute(s, "course").join("\n");
    expect(course).toMatch(/Windward and leeward/);
    expect(course).toMatch(/No\. 1, to larboard/);
  });

  it("takes orders about the marks", async () => {
    const s = await trialSession();
    expect(execute(s, "round no. 1")).toEqual(["Master: Round No. 1. Aye aye, sir. I have the helm, sir."]);
    expect(ours(s.clock.world).order?.spec).toMatchObject({ kind: "round", mark: "1" });
    execute(s, "round 1 to starboard");
    expect(ours(s.clock.world).order?.spec).toMatchObject({ kind: "round", mark: "1", side: "starboard" });
    expect(execute(s, "make for the mark boat")).toEqual(["Master: Make for the mark boat, aye aye, sir."]);
    expect(execute(s, "beat to no 1")[0]).toMatch(/Make for No\. 1/);
    expect(execute(s, "sail the course")).toEqual(["Master: Sail the course, aye aye, sir."]);
    expect(execute(s, "bring to by the mark boat")[0]).toMatch(/Bring to by the mark boat/);
    expect(execute(s, "round no. 9")[0]).toMatch(/no\. 9/i);
  });

  it("reads the captain his orders for the trial", async () => {
    const s = await trialSession();
    const o = execute(s, "orders").join("\n");
    expect(o).toMatch(/^By the Port Admiral at Plymouth/);
    expect(o).toMatch(/at your peril\.$/);
    expect(execute(session(), "orders")[0]).toMatch(/no written orders/i);
  });

  it("outside a trial there is no course to sail", () => {
    expect(execute(session(), "sail the course")[0]).toMatch(/no course/i);
  });
});

describe("'next' only runs unasked when there is a definite end to wait for", () => {
  const yes = /no end to wait for.*yes/is;

  it("he asks once in a day, and says so; after that it runs on until something happens (the user, 2027-01-01)", () => {
    const s = session();
    execute(s, "steer 270");
    expect(execute(s, "next").join("\n")).toMatch(yes);
    expect(s.clock.world.t).toBe(0);
    const again = execute(s, "next").join("\n"), t = s.clock.world.t;
    expect(t).toBeGreaterThan(0);
    expect(again).not.toMatch(/no end to wait for/);
    execute(s, "steer 191");
    expect(execute(s, "next").join("\n")).not.toMatch(/no end to wait for/);
    expect(s.clock.world.t).toBeGreaterThan(t);
  });

  it("told no, he does not ask it again that day: the captain has only to give it once more", () => {
    const s = session();
    execute(s, "steer 191");
    expect(execute(s, "next").join("\n")).toMatch(/I'll not ask it again today/);
    expect(execute(s, "no")).toEqual(["Master: Very good, sir."]);
    execute(s, "next");
    expect(s.clock.world.t).toBeGreaterThan(0);
  });

  it("a course with no distance has no end: 'next' asks first, and time stands still", () => {
    const s = session();
    execute(s, "steer 191");
    const out = execute(s, "next");
    expect(out.join("\n")).toMatch(yes);
    expect(out.join("\n")).toMatch(/steer S by W/);
    expect(s.clock.world.t).toBe(0);
  });

  it("'yes' runs on as 'next' would, stopping as it always does", () => {
    const s = session();
    execute(s, "steer 191");
    execute(s, "next");
    const out = execute(s, "yes");
    expect(s.clock.world.t).toBeGreaterThan(0);
    expect(s.clock.world.t).toBeLessThanOrEqual(240 * 60);
    expect(s.clock.paused).toBe(true);
    expect(out.some((l) => /\| S/.test(l))).toBe(true); // the status line
  });

  it("'no', or any other command, lets the question drop", () => {
    const s = session();
    execute(s, "steer 191");
    execute(s, "next");
    expect(execute(s, "no")).toEqual(["Master: Very good, sir."]);
    execute(s, "yes");
    expect(s.clock.world.t).toBe(0);
    const other = session();
    execute(other, "steer 191");
    execute(other, "next");
    execute(other, "status");
    execute(other, "yes");
    expect(other.clock.world.t).toBe(0);
  });

  it("with no order at all, 'next' asks too", () => {
    const s = session();
    expect(execute(s, "next").join("\n")).toMatch(/no orders in hand.*yes/is);
    expect(s.clock.world.t).toBe(0);
  });

  it("'next <minutes>' and 'wait' are bounded by the captain, so they never ask", () => {
    const s = session({ autoPause: false }); // the master would speak up and stop the clock
    execute(s, "steer 191");
    execute(s, "next 3");
    expect(s.clock.world.t).toBeGreaterThan(0);
    expect(s.clock.world.t).toBeLessThanOrEqual(180);
    const t = s.clock.world.t;
    execute(s, "wait 2");
    expect(s.clock.world.t).toBe(t + 120);
  });

  it("a sail order in hand is something definite to wait for", () => {
    const s = session();
    execute(s, "steer 191");
    execute(s, "make sail topsails");
    expect(execute(s, "next").join("\n")).not.toMatch(yes);
    expect(s.clock.world.t).toBeGreaterThan(0);
  });

  it("a sequence runs to the end of its definite steps and stops where an open course begins", () => {
    const s = session();
    execute(s, "wear ship and then steer south");
    const out: string[] = [];
    for (let i = 0; i < 5 && ours(s.clock.world).order?.spec.kind === "wear"; i++) out.push(...execute(s, "next"));
    expect(out.some((l) => /She's round, sir, .* Now steer S\./.test(l))).toBe(true);
    expect(ours(s.clock.world).order?.spec).toEqual({ kind: "steer", heading: 180 });
    expect(s.clock.paused).toBe(true);
    expect(execute(s, "next").join("\n")).toMatch(yes);
  });

  it("the call for orders offers 'next' only when there is something to see through", () => {
    const s = session({ autoPause: "aggressive" });
    execute(s, "steer S");
    execute(s, "resume");
    const done = tick(s, 300); // the course order is done: nothing left in hand
    expect(done.at(-1)).toMatch(/Your orders, sir\?/);
    expect(done.at(-1)).not.toMatch(/next/);
    execute(s, "beat to N 2");
    execute(s, "make sail topsails");
    let out: string[] = [];
    for (let i = 0; i < 60 && !s.clock.interrupt; i++) out = tick(s, 10);
    expect(ours(s.clock.world).order?.spec.kind).toBe("beat-to");
    expect(out.at(-1)).toMatch(/Your orders, sir\?.*next/);
  });
});

describe("a tack the master cannot promise (the-first-command.md, 'Missing stays')", () => {
  it("the tack is put in hand, and he says his doubt after the order is acknowledged; nothing waits on the captain", () => {
    // (T50: seed 6, his chance 0.7; since the rudder's drag and the helm's dampener seed 3's fell to 0.2, an inquiry.)
    const world = createWorld({ cls: APOLLO, name: "Apollo", preset: "topsails", heading: 62, speedKn: 4, wind: { from: 0, kn: 10 }, waveHeight: 3, seed: 6, weatherliness: F5_WEATHERLINESS });
    issueOrder(world, { kind: "full-and-by" });
    sail(world, 240);
    const s = createSession(world);
    const out = execute(s, "tack");
    const doubt = out.findIndex((l) => l === "Master: I can't promise she'll stay, sir, in this swell.");
    expect(doubt, out.join("\n")).toBeGreaterThan(0);
    expect(ours(world).crew.manoeuvre?.kind).toBe("tack");
    expect(world.officers.inquiry).toBeNull();
    expect(s.clock.paused).toBe(false);
  });
});
