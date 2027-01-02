/**
 * The help system (src/cli/help.ts): in the game, `help` gives a quick reference and the topics,
 * and `help <topic>` one topic; in the repo, the player guide (docs/player/). These tests keep
 * the two honest: every example the help gives must work, every session command must be in it,
 * every topic names a guide page that exists, every link in the guide resolves, and the guide's
 * command reference is the in-game help itself, regenerated (`npx tsx src/cli/help.ts --write`).
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { commandReference, findTopic, HELP_TOPICS, helpIndex, REFERENCE_FILE } from "../../src/cli/help.ts";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute, SESSION_COMMANDS } from "../../src/cli/session.ts";
import { interpretOffline } from "../../src/command/interpret.ts";
import { contextFor } from "../../src/command/context.ts";
import { replyOffline } from "../../src/command/replies.ts";
import { ours } from "../../src/orders/world.ts";

const ROOT = join(import.meta.dirname, "..", "..");
const PLAYER = join(ROOT, "docs", "player");
// Par is left out: no example needs it, and working it out for every example took most of a minute.
const trial = () => createSession(SCENARIOS["triangle"]!.create(1, { par: false }), { scenario: "triangle", seed: 1 });

describe("help in the game", () => {
  it("help marks is the marks on the land, and not the buoys of the trials", () => {
    expect(findTopic("marks")!.body).toMatch(/STEERING BY MARKS ON THE LAND/);
  });

  it("help gives a quick reference and lists every topic with how to ask for it", () => {
    const out = execute(trial(), "help").join("\n");
    expect(out).toBe(helpIndex());
    expect(out).toMatch(/help <topic>/);
    for (const t of HELP_TOPICS) expect(out).toContain(t.id);
    expect(out).toMatch(/docs\/player\/README\.md/);
  });

  it("help <topic> gives the topic, found by its name, another name, or the start of one", () => {
    const s = trial();
    expect(execute(s, "help sails").join("\n")).toBe(findTopic("sails")!.body);
    expect(findTopic("officers")).toBe(findTopic("answer"));
    expect(findTopic("trials")).toBe(findTopic("buoys"));
    expect(findTopic("tim")?.id).toBe("time");
    expect(execute(s, "? orders").join("\n")).toBe(findTopic("orders")!.body);
  });

  it("help on something it does not know says so and lists the topics", () => {
    const out = execute(trial(), "help kraken").join("\n");
    expect(out).toMatch(/No help on "kraken"/);
    for (const t of HELP_TOPICS) expect(out).toContain(t.id);
  });

  it("each topic fits a terminal: at most 45 lines of at most 100 characters, and names its guide page", () => {
    for (const t of HELP_TOPICS) {
      const lines = t.body.split("\n");
      expect(lines.length, t.id).toBeLessThanOrEqual(45);
      for (const l of lines) expect(l.length, `${t.id}: ${l}`).toBeLessThanOrEqual(100);
      expect(t.body, t.id).toContain(`docs/player/${t.guide}`);
    }
    for (const l of helpIndex().split("\n")) expect(l.length, l).toBeLessThanOrEqual(100);
  });
});

describe("the help's examples work", () => {
  it("every example order is understood offline, in a sea trial with its marks (boarding and keeping station: in the hoy trial; the first command, pilotage, the landing and the raid: in their own levels)", () => {
    const world = trial().clock.world;
    const hoy = createSession(SCENARIOS.hoy!.create(1, { par: false }), { scenario: "hoy", seed: 1 }).clock.world;
    // The examples name the French as a player does once they are made out (T144): the names known from the start here.
    const convoyAt = SCENARIOS["first-command"]!.create(1);
    delete convoyAt.briefing;
    const convoy = createSession(convoyAt, { scenario: "first-command", seed: 1 }).clock.world;
    const roads = SCENARIOS.pilotage!.create(1, { par: false });
    const cove = SCENARIOS.landing!.create(1, { par: false });
    const raid = SCENARIOS.raid!.create(1, { par: false });
    for (const t of HELP_TOPICS) for (const e of t.examples.orders ?? []) {
      const it = interpretOffline(e, contextFor(t.id === "boarding" || t.id === "station" || t.id === "towing" ? hoy : t.id === "first-command" ? convoy : t.id === "pilotage" ? roads : t.id === "batteries" || t.id === "royalists" ? raid : t.id === "landing" || t.id === "cove" || t.id === "service" ? cove : world));
      expect(it.unresolved, `${t.id}: "${e}"`).toBe(false);
      expect(it.reply.kind, `${t.id}: "${e}"`).toBe("directive");
    }
  });

  it("every example reply to an officer is read as the kind the help says", () => {
    for (const t of HELP_TOPICS) for (const [said, kind] of t.examples.replies ?? []) expect(replyOffline(said), said).toBe(kind);
  });

  it("every example session command runs without 'I don't understand'", () => {
    for (const t of HELP_TOPICS) for (const c of t.examples.commands ?? []) {
      const s = t.id === "watch" ? createSession(SCENARIOS.hoy!.create(1, { par: false }), { scenario: "hoy", seed: 1 }) : trial(); // the questions about a vessel want a vessel
      if (t.id === "dev") execute(s, "dev on");
      const out = execute(s, c).join("\n");
      expect(out, `${t.id}: "${c}"`).not.toMatch(/I don't understand|No help on/);
    }
  });

  it("every session command is documented in some topic", () => {
    const all = HELP_TOPICS.map((t) => t.body).join("\n");
    for (const c of SESSION_COMMANDS) expect(all, c).toMatch(new RegExp(`(^|[\\s|(])${c.replace(/[?]/g, "\\?")}($|[\\s|,)<\\[])`, "m"));
  });
});

describe("the player guide", () => {
  const pages = readdirSync(PLAYER).filter((f) => f.endsWith(".md"));

  it("the main README links to the guide, and the guide's contents link every page", () => {
    expect(readFileSync(join(ROOT, "README.md"), "utf8")).toContain("docs/player/README.md");
    const contents = readFileSync(join(PLAYER, "README.md"), "utf8");
    for (const p of pages.filter((p) => p !== "README.md")) expect(contents, p).toContain(`(${p})`);
  });

  it("every topic's guide page exists", () => {
    for (const t of HELP_TOPICS) expect(existsSync(join(PLAYER, t.guide)), t.guide).toBe(true);
  });

  it("every relative link in the guide and the README resolves", () => {
    const files = [join(ROOT, "README.md"), ...pages.map((p) => join(PLAYER, p))];
    for (const f of files) {
      for (const m of readFileSync(f, "utf8").matchAll(/\]\(([^)#\s]+)(#[^)]*)?\)/g)) {
        const target = m[1]!;
        if (/^[a-z]+:/.test(target)) continue; // http: and the like
        expect(existsSync(resolve(dirname(f), target)), `${f}: ${target}`).toBe(true);
      }
    }
  });

  it("every page starts with a way back to the contents", () => {
    for (const p of pages.filter((p) => p !== "README.md")) expect(readFileSync(join(PLAYER, p), "utf8").split("\n").slice(0, 4).join("\n"), p).toContain("(README.md)");
  });

  it("the sails page names every sail plan the ship has", () => {
    const text = readFileSync(join(PLAYER, "sails.md"), "utf8");
    for (const plan of Object.keys(ours(trial().clock.world).cls.presets)) expect(text, plan).toContain(plan);
  });

  it("the trials page names every sea trial scenario", () => {
    const text = readFileSync(join(PLAYER, "sea-trials.md"), "utf8");
    for (const name of Object.keys(SCENARIOS).filter((n) => SCENARIOS[n]!.kind === "trial" || SCENARIOS[n]!.kind === "working-up")) expect(text, name).toContain(`npm start ${name}`);
  });

  it("the first command's page names its level", () => {
    expect(readFileSync(join(PLAYER, "first-command.md"), "utf8")).toContain("npm start first-command");
  });

  it("getting started and the sails page name the sail drill", () => {
    for (const page of ["getting-started.md", "sails.md"]) expect(readFileSync(join(PLAYER, page), "utf8"), page).toMatch(/npm (start|run game) sail-drill/);
  });

  // Par is hidden everywhere (the user, 2026-12-11): what it is may be told, and never how much. A sentence about par, or
  // the master's own run that sets it, gives no figure; nor is a count named as what earns the highest grade. The grade's
  // margin (15 per cent) is no figure of par's.
  it("no page and no help topic gives par as a number", () => {
    const FIGURE = /\b(\d+|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|sixty|ninety|hundred)\b/i;
    const sentences = (text: string) => text.split(/\n\s*\n|\n(?=\s*(?:[-*]|\d+\.)\s)|\n(?=#)/).flatMap((p) => p.replace(/\]\([^)]*\)/g, "]").replace(/\s+/g, " ").split(/(?<=[.!?;]["”)*]*)\s/));
    const gives = (x: string) => {
      const said = x.replace(/\b15(%| per cent)/g, "");
      return (/\bpar\b|(?:master's|his) own (?:run|time|fight|gunners)/i.test(said) && FIGURE.test(said)) || /\b(\d+|two|three|four|five|six|seven|eight|nine|ten)\b[^.;:]*\bhighly creditable/i.test(said);
    };
    expect(["Par is 43 minutes.", "2 is creditable, and 5 (what he reaches) highly creditable.", "His own run took forty minutes."].map(gives)).toEqual([true, true, true]);
    const pages = [...readdirSync(PLAYER).filter((f) => f.endsWith(".md")).map((f) => [f, readFileSync(join(PLAYER, f), "utf8")] as const), ...HELP_TOPICS.map((t) => [`help ${t.id}`, t.body] as const)];
    expect(pages.flatMap(([name, text]) => sentences(text).filter(gives).map((x) => `${name}: ${x}`))).toEqual([]);
  });

  it("the command reference is the in-game help, regenerated", () => {
    expect(readFileSync(join(ROOT, REFERENCE_FILE), "utf8")).toBe(commandReference());
  });
});
