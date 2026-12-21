/**
 * Jev-only orders (jev-only-orders.md, T148): an order Jev was sure of but asked about ("Beg pardon, sir: cease
 * firing?") is carried out on a yes, and dropped on a no.
 */
import { describe, expect, it } from "vitest";
import { createSession, submit } from "../../src/cli/session.ts";
import { VERBS, type Classifier, type Verb } from "../../src/command/jev.ts";
import { frigateAtSea } from "../orders/support.ts";

/** Jev sure of one verb, and that the words are negated. */
const sure = (verb: Verb): Classifier => ({
  classify: async () => ({
    verb: { choice: verb, probabilities: Object.fromEntries(VERBS.map((v) => [v, v === verb ? 0.99 : 0.01 / (VERBS.length - 1)])) as Record<Verb, number> },
    question: 0.01, negated: 0.95, offTopic: 0.01, multi: 0.01,
  }),
});

describe("an order asked about, then confirmed", () => {
  it("is carried out on a yes, logged with the order so a replay needs no Jev", async () => {
    const s = createSession(frigateAtSea({ heading: 90, speedKn: 6 }), { providers: { jev: sure("tack") } });
    expect(await submit(s, "don't hang about, put her round on the other tack")).toEqual(["Officer of the watch: Beg pardon, sir: tack?"]);
    expect(await submit(s, "yes")).toEqual(["Master: Ready about, sir. Aye aye."]);
    expect(s.history.at(-1)).toMatchObject({ line: "yes", reply: { kind: "directive", directive: { intent: { kind: "tack" } } } });
  });

  it("is dropped on a no", async () => {
    const s = createSession(frigateAtSea({ heading: 90, speedKn: 6 }), { providers: { jev: sure("tack") } });
    await submit(s, "don't tack");
    expect(await submit(s, "no")).toEqual(["Officer of the watch: Very good, sir."]);
    expect(s.clock.world.ships[0]!.crew.manoeuvre).toBeFalsy();
  });

  it("is forgotten once another order is given", async () => {
    const s = createSession(frigateAtSea({ heading: 90, speedKn: 6 }), { providers: { jev: sure("tack") } });
    await submit(s, "don't tack");
    await submit(s, "steer 100");
    expect(await submit(s, "yes")).not.toEqual(["Master: Ready about, sir. Aye aye."]);
  });
});
