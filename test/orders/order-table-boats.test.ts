/**
 * Every order about the cutter, in every state she can be in (docs/design/orders-as-aims.md, A6): it comes about, or somebody says why not. The whole
 * table, by night and at a distance too, is `./scripts/test.sh orders-table`.
 */
import { describe, expect, it } from "vitest";
import { BOAT_COLUMNS, BOAT_ROWS, broken } from "../support/order-table.ts";

/** Known of and not yet mended: a case here that comes right must be taken off. */
const OWED: string[] = [];
const STATES = /^(aboard|being hoisted out|alongside|in tow astern|out|coming back(, told .*)?|out, three miles, told to follow us|out, by night, told to follow us)$/;

describe("every order about the cutter, in every state", () => {
  it("comes about, or somebody says why not", () => {
    expect(broken(BOAT_ROWS.filter((r) => STATES.test(r.state)), BOAT_COLUMNS, OWED)).toEqual([]);
  }, 300_000);
});
