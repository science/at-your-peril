/**
 * After every test, give the test worker's event loop a turn. Vitest runs a file's tests one after
 * another without one, so a file of long synchronous simulations (a minute or more of them under
 * a loaded full run) leaves the worker's messages to vitest unanswered past vitest's 60-second
 * RPC timeout: the run then fails with "Timeout calling onTaskUpdate" though every test passed.
 */
import { afterEach } from "vitest";

afterEach(() => new Promise<void>((resolve) => setImmediate(resolve)));
