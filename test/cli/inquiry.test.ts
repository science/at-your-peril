import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { readCommandLog, replayCommands } from "../../src/cli/record.ts";
import { demo } from "../../src/cli/scenarios.ts";
import { createSession, execute, interruptPrompt, type Session } from "../../src/cli/session.ts";
import { frigateAtSea } from "../orders/support.ts";
import { createObject } from "../../src/objects/objects.ts";
import { submit } from "../../src/cli/session.ts";
import { REPLY_LABELS, type ReplyLabel } from "../../src/command/replies.ts";
import type { Classifier } from "../../src/command/jev.ts";
import { ours } from "../../src/orders/world.ts";
import { inquiryWords } from "../../src/present/text.ts";

/** Jev, stubbed: every reply read as `label`, and every call counted. */
function replyJev(label: ReplyLabel) {
  const calls: string[] = [];
  const probabilities = Object.fromEntries(REPLY_LABELS.map((l) => [l, l === label ? 0.9 : 0.01])) as Record<ReplyLabel, number>;
  const jev: Classifier = {
    async classify() { throw new Error("not an order"); },
    async classifyReply(_asked, said) { calls.push(said); return { choice: label, probabilities }; },
  };
  return { jev, calls };
}

/** Running before a moderate breeze from the north under all sail, studding sails out. */
const running = () => createSession(frigateAtSea({ preset: "all sail", heading: 180, windKn: 13, speedKn: 7 }));

/** Bring her to a beam reach and run on until the master asks about the studding sails. */
/** The master asks: every line of his names him, and a question ends so. */
const asks = (l: string) => l.includes("Master:") && l.endsWith("?");

function untilAsked(s: Session): string[] {
  execute(s, "steer east");
  return execute(s, "wait 15");
}

describe("the master's inquiry, in the game", () => {
  it("he asks, by name of office, and the call for orders names his question", () => {
    const s = running();
    const out = untilAsked(s);
    const said = out.find((l) => asks(l));
    expect(said).toMatch(/studding sails/);
    expect(said).toMatch(/Shall I take them in/);
    // The question was just spoken: the call for orders says only whom to answer (T34).
    expect(out.at(-1)).toBe("⚑ Answer the master: yes; no; or a new order");
    expect(s.clock.paused).toBe(true);
  });

  it("the call for orders shown again, the question no longer among the lines printed, puts it in full (T34)", () => {
    const s = running();
    untilAsked(s);
    expect(interruptPrompt(s)).toBe("⚑ Master: Shall I take in the studding sails? (yes; no; or a new order)");
  });

  it("make it so: he carries out his proposal, as the captain's order", () => {
    const s = running();
    untilAsked(s);
    expect(execute(s, "make it so")[0]).toMatch(/^Master: Aye aye, sir: all plain sail/);
    expect(ours(s.clock.world).sailOrder?.spec).toEqual({ kind: "make-sail", preset: "all plain sail" });
    expect(s.clock.world.officers.inquiry).toBeNull();
    expect(s.clock.paused).toBe(false);
  });

  it("yes and aye are answers too, with or without a sir", () => {
    for (const answer of ["yes", "Aye, sir.", "very well", "do so"]) {
      const s = running();
      untilAsked(s);
      execute(s, answer);
      expect(ours(s.clock.world).sailOrder?.spec, answer).toEqual({ kind: "make-sail", preset: "all plain sail" });
    }
  });

  it("no: he leaves her as she is, and does not ask again for ten minutes", () => {
    const s = running();
    untilAsked(s);
    expect(execute(s, "no, leave them")).toEqual(["Master: Aye aye, sir. We'll not set all plain sail."]);
    expect(ours(s.clock.world).sailOrder).toBeNull();
    expect(execute(s, "wait 9").some((l) => asks(l))).toBe(false);
    expect(execute(s, "wait 2").some((l) => asks(l))).toBe(true);
  });

  it("resume at a question asks it again, and leaves it open (the user, 2026-12-17, T95, replacing T25's rule); under normal auto-pause, a question that cannot wait", () => {
    const s = running();
    s.clock.autoPause = "aggressive"; // the studding sails can wait: under normal, resume runs on (the test after)
    untilAsked(s);
    const q = s.clock.world.officers.inquiry!;
    for (const line of ["resume", "go"]) {
      expect(execute(s, line), line).toEqual([`Master: ${inquiryWords(q, s.clock.world)}`]);
      expect(s.clock.world.officers.inquiry, line).toBe(q);
      expect(ours(s.clock.world).sailOrder, line).toBeNull();
      expect(s.clock.paused, line).toBe(true);
    }
    // Only a no declines it.
    expect(execute(s, "no")).toEqual(["Master: Aye aye, sir. We'll not set all plain sail."]);
    expect(s.clock.world.officers.inquiry).toBeNull();
  });

  it("resume with a question open that can wait carries on, the question standing (T115 with T95; the agent's UAT, 2026-12-19)", async () => {
    // Normal auto-pause: the master's question about the studding sails can wait, so it does not stop the clock, and the
    // clock stopped for something else is not held stopped by it: resume runs on, the question open and flagged.
    const { promptFor } = await import("../../src/cli/session.ts");
    const s = running();
    untilAsked(s);
    const q = s.clock.world.officers.inquiry!;
    expect(s.clock.autoPause).toBe("normal");
    expect(execute(s, "resume")).toEqual([`Carry on (×${s.clock.rate}).`]);
    expect(s.clock.paused).toBe(false);
    expect(s.clock.world.officers.inquiry).toBe(q);
    expect(promptFor(s)).toMatch(/⚑/);
    // Under aggressive auto-pause every question stops the clock, and resume asks it again, as T95 has it.
    const t = running();
    t.clock.autoPause = "aggressive";
    untilAsked(t);
    const r = t.clock.world.officers.inquiry!;
    expect(execute(t, "resume")).toEqual([`Master: ${inquiryWords(r, t.clock.world)}`]);
    expect(t.clock.paused).toBe(true);
  });

  it("resume with no question open carries on, as before", () => {
    const s = running();
    untilAsked(s);
    execute(s, "no");
    expect(execute(s, "resume")).toEqual([`Carry on (×${s.clock.rate}).`]);
  });

  it("a new order instead closes the question", () => {
    const s = running();
    untilAsked(s);
    execute(s, "make sail plain sail");
    expect(s.clock.world.officers.inquiry).toBeNull();
    expect(ours(s.clock.world).sailOrder?.spec).toEqual({ kind: "make-sail", preset: "plain sail" });
  });

  it("replaying a command log puts the same question at the same moment, and takes the same answer", () => {
    const file = join(mkdtempSync(join(tmpdir(), "ayp-inquiry-")), "game.jsonl");
    const a = createSession(demo(1), { scenario: "demo", seed: 1 });
    execute(a, `record ${file}`);
    // Under all plain sail, the studding sails above the plan (T160): on a run he offers them.
    execute(a, "make sail all plain sail");
    execute(a, "steer SE");
    execute(a, "wait 10");
    execute(a, "steer SW");
    const asked = execute(a, "wait 15");
    expect(asked.some((l) => asks(l))).toBe(true);
    const at = a.clock.world.t;
    execute(a, "make it so");
    execute(a, "wait 5");
    execute(a, "quit");

    const log = readCommandLog(readFileSync(file, "utf8"));
    const b = createSession(demo(1), { scenario: "demo", seed: 1, autoPause: log.header.autoPause });
    const inquiries: number[] = [];
    b.observers.push((w, ev) => { for (const e of ev) if (e.type === "Inquiry") inquiries.push(w.t); });
    replayCommands(b, log);
    expect(inquiries).toContain(at);
    expect(ours(b.clock.world).ship).toEqual(ours(a.clock.world).ship);
  });

  it("the first lieutenant's question: a danger ahead; 'I know' is a no, and the officer of the watch still cries out", () => {
    const s = createSession(frigateAtSea({ preset: "all sail", heading: 180, windKn: 13, speedKn: 8 }));
    const w = s.clock.world;
    w.objects.push(createObject("can", { id: "7", name: "the Mewstone buoy", x: ours(w).ship.x, y: ours(w).ship.y - 1600 }));
    execute(s, "steer south");
    const out = execute(s, "wait 15");
    expect(out.find((l) => asks(l))).toMatch(/The Mewstone buoy is right ahead, sir\. As she lies, I fear/);
    expect(out.at(-1)).toBe("⚑ Answer the master: yes; no; or a new order");
    // "I know" is noted: he does not warn again as it nears.
    expect(execute(s, "I know, sir")).toEqual(["Master: Very good, sir."]);
    const cry = execute(s, "wait 15");
    expect(cry.some((l) => asks(l))).toBe(false);
    expect(cry.some((l) => /The Mewstone buoy close aboard, right ahead, sir!/.test(l))).toBe(true);
    expect(cry.at(-1)).toMatch(/^⚑ Officer of the watch: Your orders, sir\?/);
  });
});

describe("the captain's reply, in the game", () => {
  it("'say no more': he answers that he will, and does not raise it again", () => {
    const s = running();
    untilAsked(s);
    expect(execute(s, "Say no more of it")).toEqual(["Master: Aye aye, sir. I'll say no more of it."]);
    expect(execute(s, "wait 60").some((l) => asks(l))).toBe(false);
  });

  it("'don't trouble me with such things': none of that kind until 'speak freely'; status says who is silenced", () => {
    const s = running();
    untilAsked(s);
    expect(execute(s, "Don't trouble me with such things")).toEqual(["Master: Aye aye, sir. I'll not trouble you with such things again."]);
    expect(execute(s, "status").join("\n")).toMatch(/Silenced: studding sails forward of the beam/);
    expect(execute(s, "You may speak freely")).toEqual(["First lieutenant: Aye aye, sir."]);
    expect(execute(s, "status").join("\n")).not.toMatch(/Silenced/);
  });

  it("his own words go to Jev, with the question; the reading is kept in the command log and replayed without Jev", async () => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-reply-"));
    const file = join(dir, "log.jsonl");
    const { jev, calls } = replyJev("silence");
    const a = createSession(demo(1), { scenario: "demo", seed: 1, providers: { jev } });
    execute(a, `record ${file}`);
    // Under all plain sail, the studding sails above the plan (T160): on a run he offers them.
    execute(a, "make sail all plain sail");
    execute(a, "steer SE");
    execute(a, "wait 10");
    execute(a, "steer SW");
    const asked = execute(a, "wait 15");
    expect(asked.some((l) => asks(l))).toBe(true);
    expect(await submit(a, "Leave off about the studding sails, will you")).toEqual(["Master: Aye aye, sir. I'll say no more of it."]);
    expect(calls).toEqual(["Leave off about the studding sails, will you"]);
    execute(a, "record off");
    const log = readCommandLog(readFileSync(file, "utf8"));
    expect(log.entries.at(-1)).toMatchObject({ line: "Leave off about the studding sails, will you", answer: "silence" });
    const b = createSession(demo(1), { scenario: "demo", seed: 1 }); // no Jev at all
    replayCommands(b, log);
    expect(ours(b.clock.world).ship).toEqual(ours(a.clock.world).ship);
    expect(Object.values(b.clock.world.officers.memory).some((r) => r.silenced)).toBe(true);
  });

  it("an order in his own words while a question is open still goes to the order parser", async () => {
    const { jev } = replyJev("order");
    const s = createSession(frigateAtSea({ preset: "all sail", heading: 180, windKn: 13, speedKn: 7 }), { providers: { jev } });
    untilAsked(s);
    expect(await submit(s, "heave to")).toEqual(expect.arrayContaining(["Master: Heave to, aye aye, sir."]));
    expect(s.clock.world.officers.inquiry).toBeNull();
  });
});
