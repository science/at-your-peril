/** The server of the scenes outlives whatever address is typed at it. */
import { connect, type AddressInfo } from "node:net";
import { expect, it } from "vitest";
import { eveningServer } from "../../src/cli/evening.ts";

/** Asked for just as it is written, which `fetch` would put right first. */
const ask = (port: number, path: string) => new Promise<string>((r, j) => {
  const c = connect(port, "127.0.0.1", () => c.write(`GET ${path} HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n`));
  let s = ""; c.on("data", (d) => (s += d)); c.on("end", () => r(s.split("\r\n")[0]!)); c.on("error", j);
});
it("answers an address it can make nothing of, and goes on", async () => {
  const server = eveningServer("tools/scene");
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const { port } = server.address() as AddressInfo;
  expect(await ask(port, "//?day=costly")).toContain("200");
  expect(await ask(port, "/%")).toContain("404");
  expect(await ask(port, "/index.html")).toContain("200");
  await new Promise((r) => server.close(r));
});
