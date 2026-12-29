/**
 * Every order about the helm and the sails, in every state (docs/design/orders-as-aims.md, A5): it comes about, or
 * somebody says why not. `./scripts/test.sh orders-table` prints it, with the cutter's and the anchors'.
 */
import { describe, expect, it } from "vitest";
import { broken } from "../support/order-table.ts";
import { SAIL_COLUMNS, SAIL_ROWS, SWEEP_COLUMNS, SWEEP_ROWS } from "../support/order-table-ship.ts";

describe("every order about the ship, in every state", () => {
  it("the helm and the sails", () => { expect(broken(SAIL_ROWS, SAIL_COLUMNS)).toEqual([]); }, 300_000);
  it("the sweeps", () => { expect(broken(SWEEP_ROWS, SWEEP_COLUMNS)).toEqual([]); }, 300_000);
});
