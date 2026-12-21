/**
 * T49: the officers named in their lines, played. In the first command the Pelican's officers speak by name: in
 * full the first time, then short with the post as the period wrote it, and the call to answer names him. With
 * the names taken out, every line is the line the game printed before: nothing else changed. Working up's
 * Apollo, a level with no names, keeps the posts.
 */
import { knowTheFrench } from "../support/briefed.ts";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { moveGame, newGame } from "../../src/cli/play.ts";
import { execute, interruptPrompt, submit, type Session } from "../../src/cli/session.ts";
import { lineKinds } from "../../src/cli/viz-server.ts";
import { unnamed } from "../../src/present/speaker.ts";
import type { World } from "../../src/orders/world.ts";

const level = (name: string, journal?: string) => {
  const r = startLevel(name, { seed: 1, autoPause: "off", station: null, save: null, replay: null, ...(journal ? { journal } : {}) });
  if ("error" in r) throw new Error(r.error);
  return knowTheFrench(r.session); // the Vigilante named in its orders (T144)
};

const state = (w: World, id: string) => w.convoy!.vessels.find((x) => x.id === id)!.state;

/** The opening of the first command's demo script, to the prize taken by the cutter: everything printed. */
function opening(s: Session): string[] {
  const log: string[] = [];
  const say = (line: string) => log.push(`> ${line}`, ...execute(s, line));
  const until = (done: (w: World) => boolean, limit: number) => {
    const end = s.clock.world.t + limit * 60;
    while (!done(s.clock.world) && s.clock.world.t < end) say("wait 1");
  };
  for (const l of ["hoist French colours", "beat to quarters", "close the Marie-Jeanne", "next 20", "run out the guns",
    "keep station on the Marie-Jeanne's larboard beam, half a cable off"]) say(l);
  until((w) => state(w, "marie-jeanne") === "struck", 60);
  say("yes");
  say("send the cutter to take possession of the Marie-Jeanne");
  until((w) => state(w, "marie-jeanne") === "taken", 30);
  return log;
}

describe("the officers named in their lines (T49)", () => {
  it("in the first command each officer is named in full once, then short, and with the names taken out every line is as before", () => {
    const named = opening(level("first-command"));
    const plain = level("first-command");
    plain.naming = null;
    const posts = opening(plain);

    expect(named.map((l) => unnamed(level("first-command").naming!.cast, l))).toEqual(posts);
    expect(named).not.toEqual(posts);
    const said = named.join("\n");
    for (const [full, short] of [["Mr Robert Ashby, first lieutenant: ", "Mr Ashby (1st Lieut.): "], ["Mr Josiah Penhallow, master: ", "Mr Penhallow (Master): "]] as const) {
      expect(said.split(full).length - 1).toBe(1);
      expect(said.indexOf(full)).toBeLessThan(said.indexOf(short));
    }
    expect(said).not.toMatch(/^(?:\[\d\d:\d\d\] )?(?:⚑ )?(?:First lieutenant|Master): /m);
    expect(said).toContain("Officer of the watch: "); // no watch bill: the officer of the watch keeps his post
  });

  it("the call to answer him names him, in the REPL and the play harness alike", () => {
    const s = level("first-command");
    execute(s, "show no colours");
    const asked = execute(s, "fire at the Vigilante as they bear");
    expect(asked.join("\n")).toContain("Mr Robert Ashby, first lieutenant: We're showing no colours, sir.");
    expect(interruptPrompt(s, asked, null)).toBe("⚑ Answer the first lieutenant: yes; no; or a new order");

    const { log } = newGame("first-command", 1, { par: false });
    const move = moveGame(log, ["show no colours", "fire at the nearest strange sail as they bear"], { minutes: 0, par: false });
    expect(move.lines).toContain("⚑ Answer Mr Ashby: yes; no; or a new order");
  });

  it("the journal and the deck page's words have the same named lines", async () => {
    const dir = mkdtempSync(join(tmpdir(), "names-"));
    try {
      const file = join(dir, "j.jsonl");
      const s = level("first-command", file);
      const out = await submit(s, "beat to quarters");
      expect(out.join("\n")).toContain("Mr Robert Ashby, first lieutenant: ");
      const row = readFileSync(file, "utf8").trim().split("\n").map((l) => JSON.parse(l) as { line?: string; out?: string[] }).find((r) => r.line === "beat to quarters")!;
      expect(row.out).toEqual(out);
      expect(lineKinds(out)).toEqual(out.map(() => "officer"));
      expect(lineKinds(["⚑ Answer Mr Ashby: yes; no; or a new order", "[08:02] Mr Ashby (1st Lieut.): Aye aye, sir."])).toEqual(["officer", "officer"]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("working up's Apollo, with no names, keeps the posts", () => {
    const s = level("hoy");
    expect(s.naming).toBeNull();
    expect(execute(s, "heave to").join("\n")).toMatch(/^Master: /m);
  });
});
