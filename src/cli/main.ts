/**
 * The text prototype: `npm run game [level] [--seed N] [--autopause normal|aggressive|off] [--no-autopause] [--dev] [--viz [port] | --no-viz] [--replay file] [--offline] [--model] [--no-journal] [--station exercise] [--save name] [--no-save]`
 * (`npm start` takes the same). With no level named, the level menu (docs/design/level-menu.md):
 * every level, with those completed marked; when a level ends the menu comes back, and quit at the
 * menu (or Ctrl-D anywhere) ends the program. A readline loop for orders, and a timer that advances
 * real time while a level runs. Both browser pages are served, unless --no-viz (T112): the deck, where the game is
 * played, at http://localhost:<port>/deck/, and the god view (the truth) at http://localhost:<port>/; each follows
 * each level in turn. A page older than its source, or not built, is built first (page-age.ts).
 *
 * Orders are understood offline by the lexicon. With keys (the environment, or the gitignored
 * credentials/env.production), lines it cannot place go to Jev, and then to Claude with --model, unless --offline.
 * Every line typed goes in the parse journal, journal/<time>-<scenario>.jsonl (journal.ts), unless
 * --no-journal; `npx tsx src/cli/journal.ts` reports on them.
 */
import { existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { gameSeed, newsOptions, npmKept, parseArgs, seedLine, soldiersOptions, weekOptions } from "./args.ts";
import { readCommandLog, replayCommands, type CommandLog } from "./record.ts";
import { JOURNAL_DIR } from "./journal.ts";
import { careerLevelSeed, careerStore, readMenu, type CareerKeeper } from "./saves.ts";
import { bookEnded, bookOpen, roomEnded, roomOpen, chartOpen, flowSaid, openCareer, openShelf, pictureNow, type CareerFlow, type FlowResult } from "./career-flow.ts";
import { sceneHandler } from "./scene-server.ts";
import { councilAt } from "./council-flow.ts";
import { HURT, soundOf } from "../exercise/royalists.ts";
import { openWeek, weekSaid, weekOpen, WEEK_LEVEL, type WeekFlow } from "./week-flow.ts";
import { loadCoast } from "./coast-file.ts";
import { chartCoastOf } from "../present/chart-coast.ts";
import { freshenPages, gamePages, npmBuild, pagesLines } from "./page-age.ts";
import { papers } from "../exercise/papers.ts";
import { wrap } from "../exercise/intro.ts";
import { SCENARIOS } from "./scenarios.ts";
import { CAREER_ENTRY, chooseLevel } from "./levels.ts";
import { playersChoice, playersMenu } from "./players.ts";
import { afterTheMorning, LEVEL_THREE } from "./level-three.ts";
import { carriedOut, NEWS_LEVEL, newsSaid, onFromTheMorning, onShore, openNews, type NewsFlow, type NewsResult } from "./news-flow.ts";
import { sailsOf } from "./news-level.ts";
import { roundsFor } from "./landing-level.ts";
import { startLevel } from "./game.ts";
import { dayKeeper, dropDay, keptDay, putBack, savesNow, takeUp, type KeptDay } from "./kept-day.ts";
import { betweenPaper } from "./between.ts";
import { CHART, DECK, INN, LETTER, SCENE } from "../present/place.ts";
import { ClaudeInterpreter } from "../command/model.ts";
import { askJev } from "../command/ask.ts";
import { askNobody } from "../core/questions.ts";
import { TypeSafeClassifier } from "../command/jev.ts";
import { orderTiers } from "./tiers.ts";
import { loadKeys } from "../command/keys.ts";
import type { Providers } from "../command/interpret.ts";
import { AnthropicCaptain, LiveCaptainMind, TypeSafeCaptain } from "../command/captain-mind.ts";
import type { CaptainMind } from "./captain-desk.ts";
import { JevOfficerMind, TypeSafeOfficer, type OfficerMind } from "../command/officer-mind.ts";
import { execute, promptFor, submit, tick, type Session } from "./session.ts";
import { startVizServer, type VizServer } from "./viz-server.ts";
import { tellPages } from "./tell-pages.ts";
import type { Reading } from "../present/reading.ts";

const TICK_MS = 200;
const PAGE_DIR = join(import.meta.dirname, "..", "..", "tools", "viz", "dist");
/** The captain's view's built page, served at /deck/ (the-captains-view.md). */
const DECK_DIR = join(import.meta.dirname, "..", "..", "tools", "deck", "dist");
/** The scenes in paintings, served at /scene/ (the-lightbox.md). */
const SCENE_DIR = join(import.meta.dirname, "..", "..", "tools", "scene", "dist");
const MENU_PROMPT = "level> ";
/** Told in the pages when a level or the game ends, wherever it was quit from (the user's UAT, 2026-12-17). Not in a career: what comes next there is not the menu. */
const LEVEL_ENDED = "Level ended: back at the level menu.", GAME_ENDED = "The game is ended. Start it again at the terminal.";
/** A day left at sea and come back to (kept-day.ts). */
const TAKEN_UP = "(You are where you left her. The clock is stopped: it starts with your next order, or resume.)";
const MENDED_SINCE = "(The game has been mended since you were last here. Your orders were given again in it, and some things may have fallen out otherwise than they did.)";
const DAY_LOST = "(The day that you left at sea could not be taken up again, and you must begin it afresh. Your career is as it was.)";

async function main(argv: string[]): Promise<void> {
  const args = parseArgs(argv);
  const kept = npmKept(process.env, args.scenario);
  if (kept) console.log(kept);
  // A page older than its source, or never built, is built before the game starts (T112; the user's UAT,
  // 2026-12-18, found a stale page showing an old game).
  const root = join(import.meta.dirname, "..", "..");
  if (args.viz) freshenPages(gamePages(root), npmBuild(root), (line) => console.log(line));
  let log: CommandLog | null = null;
  if (args.replay) {
    log = readCommandLog(readFileSync(args.replay, "utf8"));
    args.scenario = log.header.scenario;
    args.seed = log.header.seed;
    args.autoPause = log.header.autoPause;
    args.station = log.header.station ?? null;
  }
  if (args.station && !args.scenario) args.scenario = "working-up"; // only working up has stations

  const { providers, tiers } = paidTiers(args.offline, args.model);
  const { mind: captainMind, line: captainLine } = liveCaptain(args);
  const { mind: officerMind, line: officerLine } = judgedOfficers(args);
  const rl = createInterface({ input: process.stdin, output: process.stdout, prompt: MENU_PROMPT });
  let viz: VizServer | null = null;
  // Why there are no pages, told by the viz command: --no-viz, or the port taken.
  let noPages = pagesLines(null);
  let closed = false; // input ended (Ctrl-D, or the end of piped input): no more prompts
  // The level being played, and the timer that runs its clock; null at the menu.
  let level: { session: Session; timer: ReturnType<typeof setInterval>; career: CareerKeeper | null; day: ReturnType<typeof dayKeeper> | null } | null = null;
  // The career between levels (career-flow.ts): a new career's birth and name, the intro's pages, the scenes, the skip.
  let flow: CareerFlow | null = null;
  // The week between the landing and the pickup (week-flow.ts): its mornings' choices and evenings' reports.
  let week: WeekFlow | null = null;
  // The road home with the news (news-flow.ts): the chart is a level, and what comes between two charts is on paper.
  let news: NewsFlow | null = null;
  // The replay and --station belong to the level named on the command line, not to later ones.
  let firstLevel = true;
  // Every line is taken in turn, after the one before it is done, so a line typed after "quit"
  // goes to the menu and not to the game that is ending.
  let queue: Promise<unknown> = Promise.resolve();

  // In a level the prompt says whether the clock is stopped (T115): "captain (stopped)>" or "captain>".
  const prompt = (preserve?: boolean) => {
    if (closed) return;
    if (level) rl.setPrompt(promptFor(level.session));
    rl.prompt(preserve);
  };
  /** Where the line being taken was typed: what is asked for at the terminal is not laid over the deck (viz-server.ts). */
  let typed: "page" | "terminal" = "terminal";
  /** It came from a scene's own page, which tells the end of the scene itself. */
  let fromScene = false;
  /** Lines to the terminal and the pages; `reply` when they answer the line just typed. Between levels they are a paper on the page (between.ts). `here`: more, for the terminal alone. `read`: to be read before he goes on to another page. `drawn`: more of what the paper is. `told`: how many of the lines a scene's page has told. */
  const print = (lines: string[], reply = false, aboard = !!level, { read, here = [], drawn, told = 0 }: { read?: Reading; here?: string[]; drawn?: Partial<Reading>; told?: number } = {}) => {
    if (!lines.length) return;
    if (process.stdout.isTTY) process.stdout.write("\r\x1b[K"); // clear the prompt line first
    for (const l of [...lines, ...here]) console.log(l);
    // What a scene's page has told already is a paper by itself, under the one that he comes to.
    const say = () => {
      for (const part of [lines.slice(0, told), lines.slice(told)]) {
        const paper = aboard || !part.length ? undefined : betweenPaper(part, flow ? pictureNow(flow) : news?.shown);
        if (part.length) viz?.log(part, reply, { typed, ...(paper ? { paper: { ...paper, ...drawn } } : {}) });
      }
    };
    // The pages go where he is, and what is told here is on the deck's in words.
    if (aboard) say(); else tellPages(viz, placeNow(), read, say);
    prompt(true);
  };

  /** His papers, at the menu (the-career-frame.md, "The papers"). */
  /** Who reads what the captain writes himself, in his letters: Jev, with a key; nobody without. */
  const ask = !args.offline && loadKeys().typesafe ? askJev({ failed: (e) => console.error(`(Jev did not answer: ${e.message}. A letter goes as you wrote it, and is read by the clerk's nearest wording; anything else you may say again, or choose from what is offered.)`) }) : null;

  const papersAtMenu = (): string[] => {
    try {
      const c = args.save ? careerStore(args.save).load() : null;
      return c ? ["", ...papers(c), ""] : ["No career is saved yet: choose Your career to begin one."];
    } catch (err) { return [`(Could not read the career: ${(err as Error).message})`]; }
  };

  const showMenu = (before: string[] = []) => {
    rl.setPrompt(MENU_PROMPT);
    if (args.players) {
      // What is told before the menu (the end of the story so far) is a paper of its own, or is said above it.
      const { lines, paper, lost } = playersMenu(args.save), above = [...before.filter((l) => !/^\(Not counted/.test(l)), ...lost];
      print([...above, ...lines], false, false, { drawn: { ...paper, menuAt: above.length } });
      return;
    }
    const { lines, problems, sections } = readMenu(args.save), above = [...before, ...problems.map((p) => `(Could not read ${p})`)];
    print([...above, ...lines], false, false, { drawn: { menu: sections, menuAt: above.length } });
  };

  /** A line from a page goes into the same queue as the terminal's, as if typed there. */
  const fromPage = (line: string, where: string, from: "page" | "scene" = "page"): Promise<void> => {
    if (process.stdout.isTTY) process.stdout.write("\r\x1b[K");
    console.log(`> ${line} (${where})`);
    const done = queue.then(() => take(line, from));
    queue = done;
    return done;
  };
  /** The scene in paintings that the career has open, for its page, served with the game's own. */
  const scene = sceneHandler({ dir: SCENE_DIR, at: () => sceneNow(), ended: () => (week ? week.sat ?? null : flow ? bookEnded(flow) : null), say: (what) => fromPage(String(what), "from the scene's page", "scene"),
    rooms: { at: () => roomNow(), ended: () => (flow ? roomEnded(flow) : null), say: (line) => fromPage(line, roomNow()?.room === "inn" ? "from the inn's page" : "from the letter's page", "scene") },
    week: { at: () => chartNow(), say: (line) => fromPage(line, "from the chart"), coast: () => chartCoastOf(loadCoast()), passages: { at: () => weekNow()?.passages ?? [], keep: (list) => { const w = weekNow(); if (w) w.passages = list; } } }, where: () => (toRead ? DECK : placeNow()) });
  /** The scene that is open: the career's; or the officers' council, in the career's week or the week played by itself (T227). */
  const sceneNow = () => (week ? councilAt(week) : flow ? bookOpen(flow) : null);
  /** The letter after the first command, or the talk at the inn (P5). */
  const roomNow = () => (!week && flow ? roomOpen(flow) : null);
  /** The chart of the bay, when a morning of the week is open: the career's week, or the week played by itself. */
  const chartNow = () => (week ? weekOpen(week) : flow ? chartOpen(flow) : null);
  const weekNow = () => (week ?? (flow?.stage.kind === "week" ? flow.stage.flow : null))?.week ?? null;
  /** The page that he should be at (all-on-the-page.md, P4); the deck's too for a scene whose page is not built. */
  const placeNow = (): string => (level || !existsSync(join(SCENE_DIR, "scene.html")) ? DECK : sceneNow() ? SCENE : chartNow() ? CHART : roomNow() ? (roomNow()!.room === "inn" ? INN : LETTER) : DECK);
  /** Whether what was told last is still to be read before he goes on: the deck lays it before him. */
  let toRead = false;
  /** Whether it has been said where the chart may be seen: once each time the week is opened. */
  let chartTold = false;
  /** Whether the pages' addresses have been said: with the menu or a level they are; the career or the week, opened by name, says them with its first lines. */
  let pagesTold = false;
  /** Where the scene may be seen, said at the terminal as it is come to: a page goes there of itself. */
  const sceneLines = (): string[] => {
    const book = sceneNow()?.said.length === 0 || !!roomNow()?.fresh, chart = !!chartNow(), first = chart && !chartTold;
    chartTold = chart;
    if (!viz) return [];
    const way = pagesTold ? [] : ["", ...pagesLines(viz.url)];
    pagesTold = true;
    if (!(book || first)) return way;
    if (first && !book) return [...way, "", ...wrap(`(The chart itself, to choose from there or here: ${viz.url}scene/week.html)`)];
    return [...way, "", `(In paintings, and played there or here: ${viz.url}scene/)`];
  };

  /** What the career flow hands back: its lines printed, then the level it names begun, or the menu. */
  const follow = async (r: FlowResult, ended?: Reading): Promise<boolean> => {
    const told = fromScene ? r.told ?? 0 : 0, past = r.lines.slice(told, r.read ?? 0), before = past.some((l) => l.trim()) ? { title: betweenPaper(past)?.title ?? "Your career", lines: past } : undefined;
    // How the level ended comes before it, if it is told only as he leaves.
    const read = ended ? { title: ended.title, lines: [...ended.lines, ...(before ? ["", ...before.lines] : [])] } : before;
    if (r.then) { flow = null; chartTold = false; }
    if (r.then && "level" in r.then) {
      if (r.lines.length) print(r.lines);
      return begin(r.then.level, !!r.then.service, true, read);
    }
    if (r.then) { showMenu([...r.lines, ""]); return true; }
    rl.setPrompt("> ");
    toRead = !!read && placeNow() !== DECK;
    print(r.lines, false, false, { here: sceneLines(), ...(toRead ? { read } : {}), told });
    return true;
  };

  /** The career saved under --save, opened at the step it stands at (the-career-frame.md, "The career flow"). */
  const toCareer = async (before: string[] = [], ended?: Reading): Promise<boolean> => {
    let r: ReturnType<typeof openCareer>;
    try { r = openCareer(args.save ? careerStore(args.save) : null, { own: !!ask, players: !!args.players }); } catch (err) {
      print([args.players ? "(Your career could not be read.)" : `(Could not read the career: ${(err as Error).message})`]);
      return false;
    }
    flow = r.flow;
    return follow({ ...r, lines: [...before, ...r.lines], ...(r.read ? { read: before.length + r.read } : {}) }, ended);
  };

  /** A new career asked for at the players' menu, or the careers put by (saves.ts, `CareerShelf`). With none begun, the first is begun. */
  const toShelf = async (what: "new" | "old"): Promise<boolean> => {
    const store = args.save ? careerStore(args.save) : null;
    if (!store || (what === "new" && !existsSync(store.where))) return toCareer();
    const r = openShelf(store, what, { own: !!ask, players: true });
    flow = r.flow;
    return follow(r);
  };

  /** Whether the career level `name` would be practice: a career is saved and has gone past it, or ended. */
  const practice = (name: string): boolean => {
    try {
      const c = args.save ? careerStore(args.save).load() : null;
      return !!c && (c.ended !== undefined || c.path[0] !== name);
    } catch { return false; }
  };

  /**
   * Go to the level `name`. "Your career", or a career level the career stands at and not being replayed, goes
   * through the career flow: a new career's birth and name, the pages, and the level once they are done. A
   * career level the career has gone past is played for practice. True once it has begun or the flow is open.
   */
  const go = async (name: string): Promise<boolean> => {
    if (name === CAREER_ENTRY) return toCareer();
    if (name === WEEK_LEVEL) {
      const { seed, drawn } = gameSeed(args.seed);
      const opened = openWeek(seed, { ...(args.royalists === undefined ? {} : { royalists: soundOf(HURT + args.royalists, HURT), gorey: true }), ...(args.alarmed ? { alarmed: true } : {}), hours: true });
      week = { ...opened.flow, ...(ask ? { own: true as const } : {}) };
      chartTold = false;
      rl.setPrompt("> ");
      print([...opened.lines, ...(drawn ? [seedLine(name, seed, weekOptions(args))] : [])], false, false, { here: sceneLines() });
      return true;
    }
    if (name === NEWS_LEVEL && !(firstLevel && log)) {
      const { seed, drawn } = gameSeed(args.seed);
      news = openNews(seed, { ...(args.hurt ? { hurt: true } : {}), ...(args.hermine ? { hermine: true } : {}) });
      if (drawn) console.log(seedLine(name, seed, newsOptions(args)));
      return begin(name);
    }
    if (SCENARIOS[name]?.kind === "career" && !(firstLevel && log) && !practice(name)) return toCareer();
    return begin(name);
  };

  /** What the road home hands back: its paper, and the chart laid before him again, or the menu. */
  const along = async (r: NewsResult): Promise<void> => {
    if (r.then && "menu" in r.then) { news = null; showMenu([...r.lines, ""]); return; }
    if (r.then && "morning" in r.then) { news = null; if (!(await go(LEVEL_THREE))) showMenu(); return; }
    if (r.then) { if (r.lines.length) print(r.lines); if (!(await begin(NEWS_LEVEL))) { news = null; showMenu(); } return; }
    rl.setPrompt("> ");
    print(r.lines);
  };

  /** The pages, up with the game and before any level (all-on-the-page.md, P3): the menu and the career's questions are played there. */
  const servePages = async (): Promise<void> => {
    if (!args.viz) return;
    const port = args.viz.port;
    viz = await startVizServer(null, {
      port,
      staticDir: PAGE_DIR,
      deckDir: DECK_DIR,
      // A line from either page goes into the same queue as the terminal's, as if typed there: "quit" in a level
      // returns to the menu, at the menu it ends the game, and the menu's choices work (the user's UAT, 2026-12-17).
      onLine: (line) => fromPage(line, "from the visualizer"),
      scene,
    }).catch((err: NodeJS.ErrnoException) => {
      // Both pages are served by default (T112), so a second game finds the port taken: it goes on in the terminal.
      noPages = [err.code === "EADDRINUSE"
        ? `(Port ${port} is in use, perhaps by another game: this one has no pages. --viz <port> serves them on another.)`
        : `(The pages could not be served: ${err.message})`];
      console.log(noPages[0]);
      args.viz = null;
      return null;
    });
  };

  /** Start the level `name`; false (with the reason printed) if it cannot be. `left`: the day he left, begun again as it was and taken up where he left it (kept-day.ts). */
  const begin = async (name: string, service = false, fromCareer = false, read?: Reading, left?: KeptDay): Promise<boolean> => {
    const replay = firstLevel ? log : null, station = firstLevel ? args.station : null;
    firstLevel = false;
    const journal = args.journal ? journalFile(name) : null;
    // A new seed for every new game (V1), unless --seed or a replay fixed it for the run.
    // A level the career hands over takes its seed from the career's (J6's UAT), unless a replay fixes it.
    const { seed, drawn } = left ? { seed: left.seed, drawn: false } : fromCareer && !replay ? careerLevelSeed(args.save ? careerStore(args.save) : null, args.seed) : gameSeed(news?.news.seed ?? args.seed);
    if (left) putBack(args.save!, left.saves);
    const day = args.keepDay && args.save && !replay ? dayKeeper(args.save, { level: name, seed, service, fromCareer, journal }, process.env.AYP_BUILD ?? null) : null;
    // --damage overrides the level's (real-damage.md); a replay plays under the mode its log names, else under --damage.
    const rounds = roundsFor(name, args);
    const started = startLevel(name, { seed, autoPause: args.autoPause, station, save: args.save, replay: replay && args.damage && !replay.header.damage ? { ...replay, header: { ...replay.header, damage: args.damage } } : replay, providers, journal, captainMind: replay ? null : captainMind, officerMind, damage: args.damage, escorts: args.escorts, ...(args.calm ? { calm: true as const } : {}), ...(args.nerve ? { nerve: true as const } : {}), ...(args.boarding ? { boarding: true as const } : {}), ...(args.company ? { company: args.company } : {}), ...(args.skills ? { skills: args.skills } : {}), ...(args.attention !== undefined ? { pickup: { attention: args.attention } } : {}), ...(args.royalists ? { royalists: args.royalists } : {}), ...(args.soldiers ? { soldiers: args.soldiers } : {}), ...(args.herSoldiers ? { herSoldiers: args.herSoldiers } : {}), ...(args.alarmed && name.startsWith("raid") ? { raid: { warned: true as const } } : {}), ...(rounds ? { pickup: { rounds } } : {}), ...(args.night && name === "pilots-channel" ? { night: args.night } : {}), ...(news ? { news: news.news } : {}), ...(service ? { service: true as const } : {}), ...(args.players ? { players: true } : {}) });
    if ("error" in started) {
      print([started.error, ""]);
      return false;
    }
    const { session } = started;
    const again = left ? await takeUp(session, left, takingUp) : null;
    viz?.place(DECK, read);
    viz?.use(session);
    if (left?.legs) viz?.rule(left.legs);
    if (left?.passages) viz?.layPassages(left.passages);

    console.log(["", ...started.lines, ...(drawn ? [seedLine(name, seed, soldiersOptions(args))] : [])].join("\n"));
    viz?.log(started.lines, false, { typed: "terminal" }); // the level's opening, on the deck too; the page lays his orders before him of itself
    if (viz) { console.log(pagesLines(viz.url).join("\n")); pagesTold = true; }
    if (journal) console.log(`Journal: ${journal} (every line typed; npx tsx src/cli/journal.ts reports on them)`);
    rl.setPrompt(promptFor(session));
    if (replay) {
      console.log(`Replaying ${replay.entries.length} orders from ${args.replay} (seed ${seed})...`);
      print(replayCommands(session, replay), false, true);
      execute(session, "pause");
      print([...execute(session, "status"), "", "Replay done. The game waits here: carry on with any order (or resume)."], false, true);
    } else if (again) {
      // What was said before is among the words again, and no paper of it is laid before him afresh.
      session.readings = session.readings.map(({ unasked: _was, ...r }) => r);
      viz?.log(again, false, { typed: "terminal" });
      print([...execute(session, "status"), "", TAKEN_UP, ...(left!.build === (process.env.AYP_BUILD ?? null) ? [] : [MENDED_SINCE])], false, true);
    } else if (session.learn?.lesson) print(["", "Nothing moves until you give an order."], false, true); // and no line of the ship's figures: he cannot read it yet
    else print([...execute(session, "status"), "", `Type help for the orders${session.inCareer ? "" : `, quit to go back to the ${args.players ? "beginning" : "levels"}`}. The clock starts with your first order (or resume).`], false, true);
    if (args.dev) print(execute(session, "dev on"), false, true);
    if (left?.journal) rmSync(left.journal, { force: true }); // all that was in it is in the new one
    level = { session, timer: setInterval(() => { print(tick(session, TICK_MS / 1000)); day?.keep(session, viz?.ruled(), viz?.passages()); }, TICK_MS), career: started.career ?? null, day };
    return true;
  };

  /** One line typed: a choice at the menu, or a line for the game. */
  const take = async (line: string, from: "terminal" | "page" | "scene" = "terminal"): Promise<void> => {
    typed = from === "terminal" ? "terminal" : "page";
    fromScene = from === "scene";
    toRead = false;
    // A line from a page between levels is shown there as typed; in a level the game's own echo does it.
    if (from !== "terminal" && !level) viz?.log([`> ${line}`]);
    if (line.trim() === "viz") {
      print(viz ? pagesLines(viz.url) : noPages, false, true);
      return;
    }
    if (flow) {
      if (!(await follow(await flowSaid(flow, line, ask ?? askNobody)))) showMenu();
      return;
    }
    if (week) {
      const r = await weekSaid(week, line, ask ?? askNobody);
      if (r.then) { week = null; showMenu([...r.lines, ""]); }
      else print(r.lines, false, false, { here: sceneLines() });
      return;
    }
    if (news && !level) { await along(newsSaid(news, line)); return; }
    if (!level && args.players) {
      const choice = playersChoice(line);
      if ("level" in choice) { if (!(await go(choice.level.name))) showMenu(); }
      else if ("papers" in choice) print(papersAtMenu());
      else if ("shelf" in choice) { if (!(await toShelf(choice.shelf))) showMenu(); }
      else if ("error" in choice) print([choice.error]);
      else showMenu();
      return;
    }
    if (!level) {
      const choice = chooseLevel(line);
      if ("quit" in choice) { print([GAME_ENDED]); rl.close(); }
      else if ("level" in choice) { if (!(await go(choice.level.name))) showMenu(); }
      else if ("papers" in choice) print(papersAtMenu());
      else if (choice.error) print([choice.error]);
      else prompt();
      return;
    }
    const { session, timer } = level;
    viz?.log([`> ${line}`]);
    const out = await submit(session, line);
    if (session.quit) {
      clearInterval(timer);
      const keeper = level.career, { day } = level, on = session.goOn;
      level = null;
      // A passage ordered at the chart: what comes of it is told on paper, and the chart laid before him again (news-flow.ts).
      const { road } = session.clock.world;
      if (news && road) news.news = road.news;
      if (news && road?.order) { day?.done(); viz?.use(null); await along(carriedOut(news, road.order, sailsOf(session.clock.world, road.order.craft))); return; }
      if (news && road?.ashore) { day?.done(); viz?.use(null); await along(onShore(news)); return; }
      news = null;
      // On from the morning of level 3 to the road home with the news, by what came of it (level-three.ts).
      if (on === NEWS_LEVEL && session.clock.world.picket) {
        day?.done(); viz?.use(null);
        const next = onFromTheMorning(session.meta.seed ?? 1, afterTheMorning(session.clock.world));
        news = next.flow; await along(next.result);
        return;
      }
      // On from a lesson or a trial to where he asked to go (learning.ts): another lesson, the same again, or his command.
      if (on !== undefined) { day?.done(); for (const l of out) console.log(l); viz?.use(null); if (!on || !(await go(on))) showMenu(); return; }
      const ended = session.readings.find((x) => x.unasked); // told as he quit, and not before
      for (const l of out) console.log(l);
      viz?.log(keeper || args.players ? out : [...out, LEVEL_ENDED], true, { typed });
      viz?.use(null); // ashore: the ship just left is not shown behind the menu
      // A career level quit: the attempt counted, then the career's next step (the scenes, or the choice to play again or skip).
      const after = keeper?.quit();
      day?.done(); // what there is to keep of it is in the saves now
      if (after === "written" || after === "counted") { if (!(await toCareer([""], ended))) showMenu(); }
      // A day of the week left unfinished: the career asks what he will do, and does not end there (T229).
      else if (after === "not-counted" && keeper?.service && (session.meta.scenario ?? "").startsWith("raid")) { if (!(await toCareer([""]))) showMenu(); }
      else if (after === "not-counted" && keeper?.service) showMenu(["", "(The night was left unfinished: the career waits at it.)", ""]);
      else showMenu(after === "not-counted" ? ["", "(Not counted as an attempt on the career: the day was not done, and less than half an hour of it was played.)", ""] : [""]);
    } else if (out.length) print(out, true);
    else prompt();
  };

  rl.on("line", (line) => { queue = queue.then(() => take(line)); });
  rl.on("close", () => {
    closed = true;
    // Finish the lines already typed (one may be with Jev or Claude) before quitting.
    void queue.then(async () => {
      if (level) {
        clearInterval(level.timer);
        if (!level.session.quit) execute(level.session, "quit");
        level.career?.quit(); // an honest attempt is counted even when the input ends
      }
      await (viz?.close() ?? Promise.resolve());
      process.exit(0);
    });
  });

  console.log("At Your Peril: a ship that sails.");
  console.log(tiers);
  if (captainLine) console.log(captainLine);
  if (officerLine) console.log(officerLine);
  queue = queue.then(servePages);
  const left = args.keepDay && args.save && !log ? keptDay(args.save) : null;
  if (left) {
    queue = queue.then(async () => {
      firstLevel = false;
      // One that will not be played again is let go, and the saves are left as they stood when he was last at sea.
      const now = savesNow(args.save!);
      try { if (await begin(left.level, left.service, left.fromCareer, undefined, left)) return; } catch (err) { console.error(err); }
      putBack(args.save!, now);
      dropDay(args.save!);
      showMenu(["", DAY_LOST, ""]);
    });
  } else if (args.scenario) {
    const name = args.scenario;
    queue = queue.then(async () => {
      if (await go(name)) return;
      if (log) process.exit(1); // a recording that cannot be replayed: nothing to choose instead
      showMenu();
    });
  } else queue = queue.then(() => {
    if (viz) { console.log(["", ...pagesLines(viz.url)].join("\n")); pagesTold = true; }
    showMenu([""]);
  });
}

/** How much of a day left at sea has been gone through again: told to whoever began the program, if it listens (the site's page: docs/design/the-public-site.md). */
function takingUp(part: number): void { process.send?.({ takenUp: part }); }

/** A new journal file for this game, under journal/ in the project (gitignored). */
function journalFile(scenario: string): string {
  const dir = join(import.meta.dirname, "..", "..", JOURNAL_DIR);
  mkdirSync(dir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  return join(dir, `${stamp}-${scenario}.jsonl`);
}

/** The paid tiers of the order parser, for the keys the player has; and a line saying which. Claude only with --model (T148). */
function paidTiers(offline: boolean, model: boolean): { providers: Providers | null; tiers: string } {
  const t = orderTiers(offline ? { typesafe: false, anthropic: false } : loadKeys(), { offline, model });
  const providers: Providers = {};
  if (t.jev) providers.jev = new TypeSafeClassifier();
  if (t.model) providers.model = new ClaudeInterpreter();
  return { providers: t.jev || t.model ? providers : null, tiers: t.line };
}

/** --live-captain: Jev, and Claude when Jev is unsure, for the opposing captain, with the keys the player has; and a line saying so. */
function liveCaptain(args: { liveCaptain: boolean; offline: boolean; replay: string | null }): { mind: CaptainMind | null; line: string | null } {
  if (!args.liveCaptain) return { mind: null, line: null };
  if (args.offline) return { mind: null, line: "Her captain: the coded rules (--offline overrides --live-captain)." };
  if (args.replay) return { mind: null, line: "Her captain: his answers from the recording." };
  const keys = loadKeys();
  if (!keys.typesafe && !keys.anthropic) return { mind: null, line: "Her captain: the coded rules (no keys for Jev or Claude)." };
  const mind = new LiveCaptainMind(keys.typesafe ? new TypeSafeCaptain() : null, keys.anthropic ? new AnthropicCaptain() : null);
  const who = [keys.typesafe && "Jev", keys.anthropic && (keys.typesafe ? "Claude when Jev is unsure" : "Claude")].filter(Boolean).join(", ");
  return { mind, line: `Her captain: ${who} (paid; not yet calibrated against your labels: the-opposing-captain.md, P7).` };
}

/** --officers-by-jev: Jev for the officers' choices, with his key; and a line saying so. */
function judgedOfficers(args: { officersByJev: boolean; offline: boolean; replay: string | null }): { mind: OfficerMind | null; line: string | null } {
  if (!args.officersByJev) return { mind: null, line: null };
  if (args.offline) return { mind: null, line: "The officers' choices: the coded rules (--offline overrides --officers-by-jev)." };
  if (args.replay) return { mind: null, line: "The officers' choices: as the recording has them." };
  if (!loadKeys().typesafe) return { mind: null, line: "The officers' choices: the coded rules (no key for Jev)." };
  return { mind: new JevOfficerMind(new TypeSafeOfficer()), line: "The officers' choices: Jev (a fraction of a cent each hour of play; docs/review/officers-judged.md)." };
}

void main(process.argv.slice(2));
