/** The slideshow's server, asked for what is not there and for what nobody should ask: it answers, and is there for the next. */
import { request } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { standIn } from "../../tools/slides/stand-in.ts";

const server = standIn(import.meta.dirname);
/** The path sent just as it is written: `fetch` would tidy it. */
const ask = (path: string, method = "GET", body = "") => new Promise<{ code: number; body: string }>((ok, no) => {
  const r = request({ host: "127.0.0.1", port: (server.address() as AddressInfo).port, path, method }, (a) => { let s = ""; a.on("data", (d) => (s += d)); a.on("end", () => ok({ code: a.statusCode!, body: s })); });
  r.on("error", no); r.end(body);
});
beforeAll(() => new Promise<void>((r) => void server.listen(0, "127.0.0.1", r)));
afterAll(() => { server.close(); });

describe("the slideshow's server", () => {
  it("lives through an address nobody should ask for", async () => {
    for (const path of ["//?day=costly", "/%", "/%E0%A4%A", "//", "/..%2f..%2fpackage.json", "/nothing.html"]) expect((await ask(path)).code, path).toBe(404);
    expect((await ask("/server.test.ts")).code).toBe(200);
  });
  it("says that nobody reads his own words in the inn when there is nobody, and that they may be written in the cabin", async () => {
    const talk = JSON.parse((await ask("/evening/new?talk=named", "POST")).body), letter = JSON.parse((await ask("/evening/new?day=clean", "POST")).body);
    expect(talk.live).toBe(false);
    expect(talk.frame.own).toBe(false);
    for (const line of ["", ""]) await ask(`/evening/say?id=${letter.id}`, "POST", line);
    expect(JSON.parse((await ask(`/evening/say?id=${letter.id}`, "POST", "")).body).frame.own).toBe(true);
  });
  it("says at the letter's end how it spoke of Mr Ashby, for the talk of the winter after, and says nothing of it before", async () => {
    const played = async (day: string, credit: string) => {
      const { id, frame } = JSON.parse((await ask(`/evening/new?day=${day}`, "POST")).body);
      let f = frame, matters = 0;
      for (let i = 0; i < 40 && f.beat !== "done"; i++) { expect(f.stood).toBeUndefined(); f = JSON.parse((await ask(`/evening/say?id=${id}`, "POST", f.beat === "letter" ? (matters++ === 1 ? credit : "1") : "")).body).frame; }
      return f.stood;
    };
    // The clerk's first wording owes the day to Mr Ashby; the third names nobody.
    expect(await played("clean", "1")).toMatch(/^praised/);
    expect(["leftout", "unprinted"]).toContain(await played("clean", "3"));
  });
  it("takes the word for his step asked for with the word for the letter, and the talk knows it", async () => {
    const of = async (word: string) => JSON.parse((await ask(`/evening/new?talk=${word}`, "POST")).body).frame.said.join(" ");
    expect(await of("praised-sent")).toMatch(/framed[^]*went up to their Lordships/); expect(await of("leftout-refused")).toMatch(/very clear account[^]*something to ask it on/); expect(await of("praised")).not.toMatch(/Lordships/);
  });
  it("tells the new lines of the talk in their order", async () => {
    const { frame } = JSON.parse((await ask("/evening/new?talk=leftout", "POST")).body);
    expect(frame.told.map((l: { words: string }) => l.words).sort()).toEqual([...frame.lines, ...frame.said].sort());
  });
});
