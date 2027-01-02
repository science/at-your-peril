/**
 * The career played a step at a time from the command line (ticket T78), as play.ts plays a level: so that an agent
 * can play a career as a new player would, without the terminal loop (main.ts).
 *
 *   npx tsx src/cli/play.ts career new <name>
 *   npx tsx src/cli/play.ts career say <name> ["<line>" ...] [--seed N]   (the career's prompts: birth, name, pages, choices)
 *   npx tsx src/cli/play.ts career move <name> "<order>" ... [--for N] [--no-picture]   (a day at sea, as play.ts move)
 *   npx tsx src/cli/play.ts career look <name>      (the game's status, or the career's prompt again)
 *   npx tsx src/cli/play.ts career papers <name>    (the papers, as the player reads them)
 *   npx tsx src/cli/play.ts career inspect <name>   (the numbers behind them: for the UAT's notes, not the player's view)
 *
 * - **Kept under games/career-<name>/:** the career's save (`<name>.career.json`, as `npm start -- --save <name>` keeps
 *   it in saves/), the career flow where it stands (`flow.json`), and each day's game (`first-command-<n>.jsonl`, with
 *   its kept session and pictures beside it, as play.ts keeps them).
 * - **The career flow** (career-flow.ts) is the terminal loop's: each `say` opens the career as it stood when its
 *   prompts began and types again the lines typed since (the flow is deterministic), then the new ones. `say` with
 *   no line opens the career from the levels, as choosing Your career does.
 * - **A day at sea** begins when the flow hands over a level (`--seed` on that `say`, else one drawn), and is played
 *   by `move`, as play.ts moves a game. The career is written as the terminal loop writes it (saves.ts,
 *   `beginCareerDay`, `writeCareerDay`, `countCareerAttempt`): when the convoy's day ends, or when `quit` is given,
 *   an honest attempt after half an hour. Then the career's next step is shown.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { drawSeed, gameSeed, seedLine } from "./args.ts";
import { flowLine, flowSaid, openCareer, type CareerFlow, type FlowResult } from "./career-flow.ts";
import { inspectCareer } from "./career.ts";
import { GAMES_DIR, lookFile, moveFile, newGame, save, type PlayOptions } from "./play.ts";
import { askTold, beginCareerDay, careerLevelSeed, careerStore, countCareerAttempt, raidPlayedOf, writeCareerDay, type CareerStore } from "./saves.ts";
import { coveNightOf, serviceDate, serviceHour, shipsOfficers, broughtBack, type Career } from "../exercise/career.ts";
import { strandedAt } from "../orders/landing.ts";
import { toldTomorrow } from "../orders/night-signal.ts";
import { channelNight } from "./channel-night.ts";
import { anchorageEnded, anchorageOptionsFor, channelNightEnded, landingEnded, lookEnded, pickupEnded, raidEnded } from "../exercise/service.ts";
import { anchorageResult, GALE } from "./anchorage-level.ts";
import { lookDayOf, lookResult } from "./look-in-level.ts";
import { careerDaySeed, raidDayOf, raidOptionsFor } from "./raid-level.ts";
import { BEING_BUILT } from "./scenarios.ts";
import { isPickup, pickupOptionsFor, royalistsAboard } from "./career-day.ts";
import { OWN_LETTER } from "./session.ts";
import { askNobody } from "../core/questions.ts";
import { papers } from "../exercise/papers.ts";
import { writeWhole } from "./write-whole.ts";

/** Where the career stands between calls. */
interface CareerState {
  /** The career flow open at the prompts: the career as it stood when it opened (null: none yet), and the lines typed since. */
  /** `places`: 2, typed since a raid asks how it is to be done (T233); true, since the week's choice is by place (T227). A flow kept before then has numbers in it that now mean something else. */
  flow?: { open: Career | null; lines: string[]; places?: true | 2 };
  /** A day at sea under way: its game file, its level, the game time it began at, and whether it is written to the career. */
  /** `service`: a night of mission 2 (mission-2-joined.md), its end written to the career as it comes. */
  game?: { file: string; level: string; t0: number; written?: true; service?: true };
}

const USAGE = `Usage:
  npx tsx src/cli/play.ts career new <name>
  npx tsx src/cli/play.ts career say <name> ["<line>" ...] [--seed N]
  npx tsx src/cli/play.ts career move <name> "<order>" ["<order>" ...] [--for <minutes>] [--no-picture]
  npx tsx src/cli/play.ts career look|papers|inspect <name>`;

const cmd = (name: string, what: string) => `npx tsx src/cli/play.ts career ${what} ${name}`;
/** The stages that the career's save has all of, as far as they have gone. */
const KEPT: readonly CareerFlow["stage"]["kind"][] = ["evening", "talk"];
const AT_LEVELS = (name: string) => `(At the levels. ${cmd(name, "say")} opens your career again.)`;

function folder(root: string, name: string): string {
  return join(root, GAMES_DIR, `career-${name}`);
}

function readState(dir: string): CareerState {
  const f = join(dir, "flow.json");
  return existsSync(f) ? (JSON.parse(readFileSync(f, "utf8")) as CareerState) : {};
}

function writeState(dir: string, st: CareerState): void {
  writeWhole(join(dir, "flow.json"), JSON.stringify(st, null, 1) + "\n");
}

/** The career flow as it stands: opened from the career as it was, and the lines since typed again. Its last output too. */
function rebuild(store: CareerStore, f: NonNullable<CareerState["flow"]>): { flow: CareerFlow; last: string[] } {
  if (f.open) store.save(f.open);
  else rmSync(store.where, { force: true });
  const o = openCareer(store, { own: true });
  let last: string[] = o.lines;
  for (const line of f.lines) {
    const r = flowLine(o.flow, line);
    if (r.lines.length) last = r.lines;
  }
  return { flow: o.flow, last };
}

/** A flow kept in the middle of a week by the old list's numbers (before T227): the career's save has every day of it, and it is taken up from there. */
function brought(f: NonNullable<CareerState["flow"]>, store: CareerStore): NonNullable<CareerState["flow"]> {
  return f.places === 2 || f.open?.service?.part !== "week" ? f : { open: store.load() ?? f.open, lines: [], places: 2 };
}

/** A day at sea begun: the game kept beside the career, its first lines, and how to play it. */
function beginDay(dir: string, name: string, store: CareerStore, level: string, seedFlag: number | null, draw: () => number, o: PlayOptions, service = false): { lines: string[]; game: NonNullable<CareerState["game"]> } {
  // A night of mission 2 has no first command's checkpoint: the career stays at it until its end is written.
  const practice = service ? false : !beginCareerDay(store);
  const at0 = store.load(), raidDay = service && (level === "raid" || level === "raid-night") && at0 ? at0 : null;
  // The raid and the pickup as the career's day (J6): the seed the week's for the day, unless --seed names one.
  const anchorDay = service && level === "anchorage" && at0 && anchorageOptionsFor(at0) ? at0 : null;
  const daySeed = (raidDay ?? anchorDay) && seedFlag === null ? careerDaySeed((raidDay ?? anchorDay)!, level) : null;
  // Every other level the career hands over takes its seed from the career's (J6's UAT, harness).
  const { seed, drawn } = daySeed !== null ? { seed: daySeed, drawn: false } : practice ? gameSeed(seedFlag, draw) : careerLevelSeed(store, seedFlag, draw);
  const n = readdirSync(dir).filter((f) => f.startsWith(`${level}-`) && f.endsWith(".jsonl") && !f.endsWith(".frames.jsonl")).length + 1;
  const file = join(dir, `${level}-${n}.jsonl`);
  const at = store.load(), raid = level === "raid" || level === "raid-night";
  const aboard = service && raid && at ? raidOptionsFor(at) : undefined, lent = aboard?.marines;
  const careerRaid = service && raid && at ? raidDayOf(raidOptionsFor(at)) : undefined;
  const careerPickup = service && isPickup(level) && at ? pickupOptionsFor(at) ?? undefined : undefined;
  // The anchorage from the week (J4): the day's blow at the anchorage's strength, and no stranger.
  const anchoring = service && level === "anchorage" && at ? anchorageOptionsFor(at) : null;
  const day = anchoring ? { blow: { from: anchoring.blow.from, kn: GALE.kn }, stranger: false as const, anchorage: { ship: anchoring.ship, day: anchoring.day, ...(anchoring.first !== undefined ? { first: anchoring.first } : {}), ...(anchoring.pilot ? { pilot: anchoring.pilot } : {}) } } : {};
  const look = service && level.startsWith("look-in") ? lookDayOf(at) : null;
  const g = newGame(level, seed, { ...o, ...(look ? { look } : {}), ...(service && !raid && !anchoring && !look ? { night: serviceDate(at), ...(level === "landing" && serviceHour(at) === "middle-watch" ? { hour: "middle-watch" as const } : {}), ...(coveNightOf(at) ? { cove: coveNightOf(at)! } : {}) } : {}), ...(lent ? { marines: lent } : {}), ...(aboard?.royalists ? { royalists: aboard.royalists } : level === "pickup-bay" && royalistsAboard(at) ? { royalists: royalistsAboard(at)! } : {}), ...(careerRaid ? { raid: careerRaid } : {}), ...(careerPickup ? { pickup: careerPickup } : {}), ...day, ...(service && at?.charts ? { charts: at.charts } : {}), ...(service && at?.taught?.includes("next") ? { nextTaught: true as const } : {}), ...(askTold(practice ? null : store) ? { askTold: true as const } : {}), ...(service && shipsOfficers(at) ? { people: shipsOfficers(at)! } : {}) });
  save(file, g.log);
  return {
    game: { file, level, t0: g.log.end ?? 0, ...(practice ? { written: true as const } : {}), ...(service ? { service: true as const } : {}) },
    lines: ["", ...g.lines.map((l) => l.replace(BEING_BUILT, "")), "", ...(drawn ? [seedLine(level, seed)] : []),
      practice ? "Career: it has gone past this day, so it is played for practice: nothing is written to the career."
        : service ? `Career: ${store.where} (the night is written to it when it ends)` : `Career: ${store.where} (the day is written to it when it ends, or when you quit after half an hour)`,
      `Game: ${file}. Next: ${cmd(name, "move")} "<order>" (quit to leave the day)`],
  };
}

/** What a flow result does: its lines, and a day begun or the levels reached. */
function follow(r: FlowResult, st: CareerState, dir: string, name: string, store: CareerStore, seedFlag: number | null, draw: () => number, o: PlayOptions): string[] {
  if (!r.then) return r.lines;
  delete st.flow;
  if ("level" in r.then) {
    const day = beginDay(dir, name, store, r.then.level, seedFlag, draw, o, !!r.then.service);
    st.game = day.game;
    return [...r.lines, ...day.lines];
  }
  return [...r.lines, "", AT_LEVELS(name)];
}

/** The career opened from the levels: its prompt, as choosing Your career shows it. */
function open(st: CareerState, store: CareerStore): { flow: CareerFlow } & FlowResult {
  const at = store.load();
  st.flow = { open: at ? structuredClone(at) : null, lines: [], places: 2 };
  return openCareer(store, { own: true });
}

/** The command line's `career ...`. Returns the lines to print. */
export async function careerMain(argv: string[], root = process.cwd(), draw: () => number = drawSeed, o: PlayOptions = {}): Promise<string[]> {
  const args = [...argv];
  const what = args.shift();
  const flag = (f: string): string | null => {
    const i = args.indexOf(f);
    if (i < 0) return null;
    const v = args[i + 1] ?? null;
    args.splice(i, 2);
    return v;
  };
  const seedGiven = flag("--seed"), minutes = flag("--for");
  const noPicture = args.includes("--no-picture");
  if (noPicture) args.splice(args.indexOf("--no-picture"), 1);
  const name = args.shift();
  if (!what || !name || !/^[\w-]+$/.test(name)) return [USAGE];
  const seedFlag = seedGiven === null ? null : Number(seedGiven);
  if (seedFlag !== null && (!Number.isInteger(seedFlag) || seedFlag < 1)) return [USAGE];
  const dir = folder(root, name), store = careerStore(name, dir);
  const begun = existsSync(join(dir, "flow.json"));

  if (what === "new") {
    if (begun) return [`A career called ${name} is kept already, at ${dir}: ${cmd(name, "say")} carries it on, or choose another name.`];
    mkdirSync(dir, { recursive: true });
    const st: CareerState = {};
    const { lines } = open(st, store);
    writeState(dir, st);
    return [...lines, "", `Career kept at ${dir}. Next: ${cmd(name, "say")} "<answer>" ("" for Enter)`];
  }
  if (!begun) return [`No career called ${name}: ${cmd(name, "new")} begins one.`];
  const st = readState(dir);
  if (st.flow) st.flow = brought(st.flow, store);

  if (what === "papers") {
    const c = store.load();
    return c ? papers(c) : ["No career yet: answer the career's questions first."];
  }
  if (what === "inspect") {
    const c = store.load();
    return c ? inspectCareer(c) : ["No career yet."];
  }
  if (what === "look") {
    if (st.game) return lookFile(st.game.file, o);
    if (st.flow) return rebuild(store, st.flow).last;
    return [AT_LEVELS(name)];
  }
  if (what === "say") {
    if (st.game) return [`A day is under way (${st.game.file}): ${cmd(name, "move")} "<order>" plays it, and quit leaves it.`];
    const out: string[] = [];
    let flow: CareerFlow;
    if (st.flow) { const b = rebuild(store, st.flow); flow = b.flow; if (!args.length) out.push(...b.last); }
    else {
      const op = open(st, store);
      flow = op.flow;
      // The career stands at a night or a day to be played: it is begun, as after a quit.
      out.push(...follow(op, st, dir, name, store, seedFlag, draw, o));
      if (op.then) {
        if (args.length) out.push(`(Not typed, as the career has moved on: ${args.map((l) => JSON.stringify(l)).join(", ")}.)`);
        writeState(dir, st);
        return out;
      }
    }
    for (const [i, line] of args.entries()) {
      out.push(`> ${line}`);
      const was = flow.stage.kind, r = await flowSaid(flow, line, o.ask ?? askNobody);
      // The evening, or the talk at the inn, is kept in the career itself, with what was read of it: opened from there, and never asked about again; nor is the line that ended it, which nobody could read a second time.
      if (KEPT.includes(flow.stage.kind) || (KEPT.includes(was) && flow.stage.kind !== was)) st.flow = { open: store.load(), lines: [], places: 2 };
      else if (!r.unread) st.flow!.lines.push(r.kept ?? line);
      out.push(...follow(r, st, dir, name, store, seedFlag, draw, o));
      if (r.then) {
        const rest = args.slice(i + 1);
        if (rest.length) out.push(`(Not typed, as the career has moved on: ${rest.map((l) => JSON.stringify(l)).join(", ")}.)`);
        break;
      }
    }
    writeState(dir, st);
    return out;
  }
  if (what === "move") {
    if (!st.game) return [`No day is under way: ${cmd(name, "say")} goes on with the career.`];
    const g = st.game;
    const m = await moveFile(g.file, args, { minutes: minutes === null ? null : Number(minutes), noPicture }, o);
    const out = [...m.lines];
    const w = m.session.clock.world;
    const raid = g.level === "raid" || g.level === "raid-night", anchorage = g.level === "anchorage";
    if (!g.written && g.service && anchorage && w.convoy?.ended) {
      const c = store.load();
      if (c) store.save(broughtBack(anchorageEnded(c, anchorageResult(w)), w));
      g.written = true;
      out.push("", `(The day at anchor is written to your career. ${cmd(name, "move")} quit to go on with it.)`);
    }
    const over = g.service && !g.written && g.level === "pilots-channel" && (m.session.dayEnded || m.session.quit) ? channelNight(m.session) : null;
    if (over) {
      const c = store.load();
      if (c) store.save(broughtBack(channelNightEnded(c, over, m.session.meta.seed ?? 1), w));
      g.written = true;
      out.push("", `(The night is written to your career. ${cmd(name, "move")} quit to go on with it.)`);
    }
    if (!g.written && g.service && w.look?.ended) {
      const c = store.load();
      if (c) store.save(broughtBack(lookEnded(c, lookResult(w), strandedAt(w)), w));
      g.written = true;
      out.push("", `(The look is written to your career. ${cmd(name, "move")} quit to go on with it.)`);
    }
    if (!g.written && g.service && !raid && !anchorage && g.level !== "pilots-channel" && w.service?.ended) {
      const c = store.load();
      const stranded = strandedAt(w);
      if (c) store.save(broughtBack(isPickup(g.level) ? pickupEnded(c, w.service.ended, stranded, { told: toldTomorrow(w) }) : landingEnded(c, w.service.ended, m.session.meta.seed ?? 1, stranded, { goldLost: !!w.service.goldLost, unsignalled: !!w.service?.unsignalled, nephewKilled: w.service?.beach === "fight" }), w));
      g.written = true;
      out.push("", `(The night is written to your career. ${cmd(name, "move")} quit to go on with it.)`);
    }
    if (!g.written && g.service && raid && w.raidLevel?.ended) {
      const c = store.load();
      if (c) store.save(broughtBack(raidEnded(c, raidPlayedOf(w, w.raidLevel.ended), strandedAt(w)), w));
      g.written = true;
      out.push("", `(The raid is written to your career. ${cmd(name, "move")} quit to go on with it.)`);
    }
    if (!g.written && !g.service && w.convoy?.ended) {
      writeCareerDay(store, w);
      g.written = true;
      // The clerk's letter is not printed, since the captain writes his own (as Session.ownLetter; this session is played again from its log).
      const letter = out.findIndex((l) => l.startsWith("Your letter to Admiral")), over = out.findIndex((l) => l.startsWith("(The level is over:"));
      if (store.load()?.evening && letter >= 0 && over > letter) out.splice(letter, over - letter + 1, OWN_LETTER);
      out.push("", `(The day is written to your career. ${cmd(name, "move")} quit to go on with it.)`);
    }
    if (m.session.quit) {
      const counted = g.written ? "written" : g.service ? "not-counted" : countCareerAttempt(store, w.t - g.t0);
      delete st.game;
      if (counted === "not-counted" && g.service) out.push("", "(The night was left unfinished: the career waits at it.)", "", AT_LEVELS(name));
      else if (counted === "not-counted") out.push("", "(Not counted as an attempt on the career: the day was not done, and less than half an hour of it was played.)", "", AT_LEVELS(name));
      else {
        const op = open(st, store);
        out.push("", ...follow({ ...op, ...(op.then ? {} : thenOf(op.flow)) }, st, dir, name, store, seedFlag, draw, o));
      }
    }
    writeState(dir, st);
    return out;
  }
  return [USAGE];
}

/** An opened career whose flow is already done (nothing more of it) hands back the levels. */
function thenOf(f: CareerFlow): Pick<FlowResult, "then"> {
  return f.stage.kind === "done" ? { then: { menu: true } } : {};
}
