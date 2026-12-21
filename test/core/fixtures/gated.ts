// A command that asks the gate before it does its work, as the sail table script and the fight measures do
// (test/core/gate.test.ts runs it).
import { throughGate } from "../../../src/core/gate.ts";

await throughGate({ mb: 128, workers: [1, 3], mbEach: 128, label: "a gated tool" });
console.log(`workers=${process.env.AYP_GATE_WORKERS ?? "none"} held=${process.env.AYP_GATE_HELD ?? "no"} args=${process.argv.slice(2).join(",")}`);
process.exit(Number(process.argv[2] ?? 0));
