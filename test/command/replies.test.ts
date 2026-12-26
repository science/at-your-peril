/**
 * The captain's reply to an officer's question (src/command/replies.ts): exact phrases offline,
 * then Jev for his own words, with the question as context. Parsing takes Jev's top answer when it
 * is confident, as the order parser does; the captain's meaning is not a matter of chance.
 */
import { describe, expect, it } from "vitest";
import { decideReply, interpretReply, REPLY_LABELS, replyOffline, saidOver, replyRequest, isSpeakFreely, type ReplyLabel } from "../../src/command/replies.ts";
import type { Classifier } from "../../src/command/jev.ts";

const ASKED = "Shall we take her round it, leaving it to larboard, sir?";

/** A classifier that answers every reply with fixed probabilities, and counts its calls. */
function stub(p: Partial<Record<ReplyLabel, number>>) {
  const calls: string[] = [];
  const probabilities = Object.fromEntries(REPLY_LABELS.map((l) => [l, p[l] ?? 0])) as Record<ReplyLabel, number>;
  const choice = Object.entries(probabilities).sort((a, b) => b[1] - a[1])[0]![0] as ReplyLabel;
  const c: Classifier = {
    async classify() { throw new Error("not an order"); },
    async classifyReply(_asked, said) { calls.push(said); return { choice, probabilities }; },
  };
  return { c, calls };
}

describe("the captain's reply, offline", () => {
  it("reads yes, no, noted and the two silences from their usual words, with or without a sir", () => {
    expect(replyOffline("Aye, sir.")).toBe("yes");
    expect(replyOffline("make it so")).toBe("yes");
    expect(replyOffline("no, leave her as she is")).toBe("no");
    expect(replyOffline("I know it, Mr Hale")).toBe("noted");
    expect(replyOffline("I see it. I mean to.")).toBe("noted");
    expect(replyOffline("Say no more of it")).toBe("silence");
    expect(replyOffline("Don't trouble me with such things")).toBe("silence-kind");
  });

  it("reads 'stand on' as no to a question (T87, the agent's UAT: 'no, stand on' to 'Shall we heave to?')", () => {
    expect(replyOffline("no, stand on")).toBe("no");
    expect(replyOffline("Stand on, Mr Hale")).toBe("no");
    expect(replyOffline("no, hold your course")).toBe("no");
  });

  it("a no with more to it is the stronger: 'no, I know it' is noted; 'no, say no more' is silence", () => {
    expect(replyOffline("No, I know it")).toBe("noted");
    expect(replyOffline("No. Say no more.")).toBe("silence");
  });

  it("is not a reply when the words are something else, or yes and no together", () => {
    expect(replyOffline("steer south")).toBeNull();
    expect(replyOffline("yes, no")).toBeNull();
    expect(replyOffline("I've seen the buoy and I mean to shave it close")).toBeNull();
  });

  it("a yes or no with words that only enlarge on it (J6's UAT: 'yes, bend them', 'no, she'll do as she is')", () => {
    expect(replyOffline("yes, bend them")).toBe("yes");
    expect(replyOffline("Aye, set it, Mr Hale")).toBe("yes");
    expect(replyOffline("no, she'll do as she is")).toBe("no");
    expect(replyOffline("No, it can wait")).toBe("no");
    expect(replyOffline("no, we'll stand on a while")).toBe("no");
    // An order after a no is still an order, read as one.
    expect(replyOffline("no, steer south")).toBeNull();
    expect(replyOffline("yes, and steer south by west a little after")).toBeNull();
  });

  it("knows when the captain lifts a silence", () => {
    expect(isSpeakFreely("You may speak freely, gentlemen")).toBe(true);
    expect(isSpeakFreely("speak freely")).toBe(true);
    expect(isSpeakFreely("no")).toBe(false);
  });
});

describe("the captain's reply, with Jev", () => {
  it("asks one question, naming the officer's question and the captain's words", () => {
    const r = replyRequest(ASKED, "I've seen it");
    expect(r.state).toEqual({ officer_asked: ASKED, captain_replies: "I've seen it" });
    expect(r.questions.reply.type).toBe("choice");
    expect(Object.keys(r.questions.reply.criteria)).toEqual([...REPLY_LABELS]);
  });

  it("takes Jev's answer when it is confident, and calls it unclear when not", () => {
    const answer = (p: Partial<Record<ReplyLabel, number>>) => {
      const probabilities = Object.fromEntries(REPLY_LABELS.map((l) => [l, p[l] ?? 0])) as Record<ReplyLabel, number>;
      return { choice: Object.entries(probabilities).sort((a, b) => b[1] - a[1])[0]![0] as ReplyLabel, probabilities };
    };
    expect(decideReply(answer({ noted: 0.8, no: 0.2 }))).toBe("noted");
    expect(decideReply(answer({ noted: 0.5, no: 0.5 }))).toBe("unclear");
    expect(decideReply(answer({ order: 0.9 }))).toBe("order");
  });

  it("does not ask Jev when the words are exact", async () => {
    const { c, calls } = stub({ yes: 1 });
    expect(await interpretReply("aye aye", ASKED, { jev: c })).toEqual({ label: "yes", tier: "lexicon" });
    expect(calls).toEqual([]);
  });

  it("asks Jev about the captain's own words", async () => {
    const { c, calls } = stub({ noted: 0.85 });
    expect(await interpretReply("I've seen the buoy and I mean to shave it close", ASKED, { jev: c })).toMatchObject({ label: "noted", tier: "jev" });
    expect(calls).toEqual(["I've seen the buoy and I mean to shave it close"]);
  });

  it("with no Jev, words it cannot place are unclear", async () => {
    expect(await interpretReply("I've seen the buoy", ASKED, {})).toEqual({ label: "unclear", tier: null });
  });
});

describe("the question's own words given back", () => {
  const asked = "She'll make little against this stream under topsails, sir. Shall I make sail?";
  it.each(["make sail", "Yes, make sail", "yes, and make sail", "Yes. Make sail, Mr Penhallow.", "aye, make sail"])("%s: a yes", (said) => { expect(saidOver(asked, said)).toBe(true); });
  it.each(["make sail topsails", "no, make sail", "shorten sail", "yes"])("%s: not by this rule", (said) => { expect(saidOver(asked, said)).toBe(false); });
  it("the order named after the question is no part of it, and a choice of two is no yes", () => {
    expect(saidOver("Shall we stand out to sea before daylight? (stand out to sea)", "stand out to sea before daylight")).toBe(true);
    expect(saidOver("Shall we risk it, or come back tomorrow?", "risk it, or come back tomorrow")).toBe(false);
  });
});
