/** What a painted still may cost (tools/scene/paint.ts, docs/design/the-stills.md): the user's limit is never passed. */
import { describe, expect, it } from "vitest";
import { LIMIT, WORST, cost, mayPaint, paint, spentIn } from "../../tools/scene/paint.ts";

describe("the money for pictures", () => {
  it("is counted from what each answer says it used", () => {
    expect(cost({ input_tokens_details: { image_tokens: 1_000_000, text_tokens: 0 }, output_tokens: 0 })).toBeCloseTo(8);
    expect(cost({ input_tokens_details: { image_tokens: 0, text_tokens: 1_000_000 }, output_tokens: 1_000_000 })).toBeCloseTo(35);
  });
  it("counts an answer that does not say as the worst it could be", () => { expect(cost(undefined)).toBe(WORST); });
  it("stops while there is still room for the dearest picture, and holds what is being painted now against it", () => {
    expect(LIMIT).toBe(20);
    expect(mayPaint([], 0)).toBe(true);
    expect(mayPaint([LIMIT - WORST], 0)).toBe(true);
    expect(mayPaint([LIMIT - WORST + 0.01], 0)).toBe(false);
    expect(mayPaint([LIMIT - 2 * WORST + 0.01], 1)).toBe(false);
  });
});

describe("the ledger of what is spent", () => {
  it("is wanted before anything else: without it nothing is painted or spent, and it says to run from the main checkout (T215)", async () => {
    const said: string[] = [], sent: string[] = [];
    const code = await paint(["no-such-job.json", "all"], {
      ledger: "/no-such-folder/spent.jsonl", say: (s) => said.push(s),
      send: async (url) => { sent.push(url); return Response.json({}); },
    });
    expect(code).not.toBe(0);
    expect(sent).toEqual([]);
    expect(said.join("\n")).toMatch(/nothing painted, nothing spent.*main checkout/);
  });
  it("is one line a picture, each with its cost", () => {
    expect(spentIn('{"name":"inn","cost":0.07}\n{"name":"cabin","cost":0.13}\n')).toEqual([0.07, 0.13]);
    expect(spentIn("")).toEqual([]);
  });
});
