/**
 * Every order about the guns, and the party for the shore, in every state (docs/design/orders-as-aims.md, A5): it comes about, or
 * somebody says why not. `./scripts/test.sh orders-table` prints it, with the cutter's and the anchors'.
 */
import { describe, expect, it } from "vitest";
import { broken } from "../support/order-table.ts";
import { GUN_COLUMNS, GUN_ROWS, SHORE_COLUMNS, SHORE_ROWS } from "../support/order-table-ship.ts";

describe("every order about the ship, in every state", () => {
  it("the guns", () => { expect(broken(GUN_ROWS, GUN_COLUMNS)).toEqual([]); }, 300_000);
  it("the party for the shore", () => { expect(broken(SHORE_ROWS, SHORE_COLUMNS)).toEqual([]); }, 300_000);
});
