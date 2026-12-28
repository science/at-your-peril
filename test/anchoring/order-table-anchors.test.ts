/** Every order about the anchors, in every state they can be in (docs/design/orders-as-aims.md, A6): it comes about, or somebody says why not. */
import { describe, expect, it } from "vitest";
import { ANCHOR_COLUMNS, ANCHOR_ROWS, broken } from "../support/order-table.ts";

const OWED = ["belay weighing | weighing, at the bow", "cut | two anchors down"];

describe("every order about the anchors, in every state", () => {
  it("comes about, or somebody says why not", () => {
    expect(broken(ANCHOR_ROWS, ANCHOR_COLUMNS, OWED)).toEqual([]);
  }, 300_000);
});
