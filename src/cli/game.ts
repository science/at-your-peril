/**
 * Starting a level (docs/design/level-menu.md): the world for a scenario, from its name and the
 * options, with the session that plays it and the stores that keep its progress. Kept out of
 * main.ts so it can be tested, and so a level can be started again from the menu: a problem is
 * returned as a message to show, never an exit.
 */
import { flatCalm } from "../weather/wind.ts";
import { careerDaySeed, raidDayOf, raidOptionsFor, type RaidDay } from "./raid-level.ts";
import { isPickup, pickupOptionsFor, royalistsAboard } from "./career-day.ts";
import type { AnchorageDay } from "./anchorage-level.ts";
import { lookDayOf, type LookDay } from "./look-in-level.ts";
import type { SloopArmament } from "../exercise/first-command.ts";
import type { CoveDay } from "./landing-level.ts";
import type { News } from "../exercise/news.ts";
import type { ChartNote } from "../coast/coast.ts";
import { doubtWords } from "../orders/dead-reckoning.ts";
import { officersAre } from "../orders/boats.ts";
import { newCareer, PELICAN_PEOPLE, coveNightOf, serviceDate, serviceHour, shipsOfficers, type Career, type CoveNight, type Officer } from "../exercise/career.ts";
import { named } from "../present/speaker.ts";
import { nextStepAdvice } from "../present/advice.ts";
import { taskAnswer } from "../present/service-answers.ts";
import { trialAdvice } from "../present/trial-advice.ts";
import { anchorageOptionsFor } from "../exercise/service.ts";
import { RENOUF } from "../exercise/jersey.ts";
import { GALE } from "./anchorage-level.ts";
import type { CaptainMind } from "./captain-desk.ts";
import type { OfficerMind } from "../command/officer-mind.ts";
import { trialOpening } from "../exercise/orders.ts";
import type { AutoPause } from "../time/controller.ts";
import type { Providers } from "../command/interpret.ts";
import type { CommandLog } from "./record.ts";
import { findStation, partOfStation, placeAtStation } from "../exercise/board.ts";
import { BEING_BUILT, SCENARIOS } from "./scenarios.ts";
import { setEscorts } from "../orders/consort.ts";
import { askTold, careerStore, keepCareer, keepService, keepLesson, keepLevelRecord, keepProgress, levelStore, progressSource, SAVES_DIR, type CareerKeeper } from "./saves.ts";
import { companyFor } from "../crew/company.ts";
import { spiritsOf, told } from "../exercise/treatment.ts";

/** The company's spirits in a career, when there is one (K5a: the treatment ledger's view). */
const spiritsIn = (c: Career | null | undefined): number | undefined => (c ? spiritsOf(c) : undefined);
import { ours } from "../orders/world.ts";
import { createSession, execute, learn, type Session } from "./session.ts";
import { lessonOf } from "../learn/lessons.ts";
import { paragraphs } from "../exercise/intro.ts";

export interface LevelOptions {
  seed: number;
  autoPause: AutoPause;
  /** Working up: start at this exercise's start (--station). */
  station: string | null;
  /** The save that keeps the progress; null keeps none (--no-save). */
  save: string | null;
  /** A recording being replayed: its header's progress is used, and nothing is saved. */
  replay?: CommandLog | null;
  providers?: Providers | null;
  /** The parse journal's file for this game, if any. */
  journal?: string | null;
  /** Where the saves are kept (tests use a folder of their own). */
  dir?: string;
  /** Tests may skip working out par. */
  par?: boolean;
  /** Whoever answers for the opposing captain (--live-captain); the coded rules if none. */
  captainMind?: CaptainMind | null;
  /** Whoever judges our officers' choices (--officers-by-jev; T247, A7); the coded rules if none. A replay takes its log's answers. */
  officerMind?: OfficerMind | null;
  /** Whose damage, overriding the level's (--damage; real-damage.md). A replay plays under its own, if it names one. */
  damage?: "umpires" | "real" | null;
  /** How the first command's escorts fight (--escorts; T71): together unless "as-now" (T72). A replay plays under its own. Levels without two escorts ignore it. */
  escorts?: "as-now" | "coordinated";
  /** A flat calm all day, the level's own breeze put off (--calm; sweeps.md). A replay plays under its own. */
  calm?: true;
  /** The ship's company in action (--nerve; T111): world.nerve set. A replay plays under its own. */
  nerve?: true;
  /** Boarding a ship that still fights (--boarding; boarding-while-fighting.md): world.boarding set, and world.nerve with it. A replay plays under its own. */
  boarding?: true;
  /** Our company's quality and belief, for UAT (--company q,b; T111): over the career's spirits. A replay plays its own. */
  company?: { quality: number; belief: number };
  /** Our officers' skills for UAT (--skills; K6a), over the career's. A replay plays its own. */
  skills?: Record<string, number>;
  /** The first command's sloop with her 24-pounder carronades (T99): for the measures only, not kept in a log yet. */
  armament?: SloopArmament;
  /** Played as a part of mission 2 in the career (mission-2-joined.md): the career read, and the night's end written to it. */
  service?: true;
  /** The landing's night, as the career chose it, where no career is read (the career's harness, play-career.ts). */
  night?: number;
  /** When the landing's boat goes in (T170), likewise. */
  hour?: "flood" | "middle-watch";
  /** What the career brings to the cove, likewise (T225): the beach watched, the nephew dead. */
  cove?: CoveNight;
  /** The marines lent for a raid, likewise. */
  marines?: number;
  /** The royalist soldiers aboard for a raid (the-royalists.md, R4), likewise. */
  royalists?: number;
  /** Soldiers aboard in a fight, ours and theirs (--soldiers, --her-soldiers; boarding-while-fighting.md, B8): the levels hand to hand read them. A replay plays its own. */
  soldiers?: number;
  herSoldiers?: number;
  /** The anchorage as a day of the week, likewise (J4): the day's blow, and no stranger. */
  blow?: { from: number; kn: number };
  stranger?: false;
  /** The raid as the career's day, likewise (J6, finding 4). */
  raid?: RaidDay;
  /** The pickup as the career's day, likewise (J6). */
  pickup?: CoveDay;
  /** The anchorage as the career's day, likewise (J6). */
  anchorage?: AnchorageDay;
  /** A harbour looked into from the week, likewise (T312). */
  look?: LookDay;
  /** The captain's own soundings by coast, likewise (T103): the level takes those of its own coast. */
  charts?: Record<string, ChartNote[]>;
  /** He has been taught how `next` waits for a boat (T178 part 4), likewise. */
  nextTaught?: true;
  /** He has been told that his officers may be asked what to do (T262), likewise. */
  askTold?: true;
  /** The road home with the news, as it stands when the chart is laid before him again (news-flow.ts). */
  news?: News;
  /** The edition for players (players.ts): the help without the terminal's part, no dev mode, and nothing said of where things are saved. */
  players?: boolean;
  /** Her officers, where a career has changed them (shipsOfficers). */
  people?: Officer[];
}

/** Told once in a game, as a level opens (T262, the user, 2026-12-28): a note of the control's, and no part of the scene. */
export const ASK_HINT = `(Your officers will tell you what they think, if you ask: "what do I do now?", or "I'd welcome your advice on our situation".)`;

/** The level `name` started: its session and the lines that open it; or why it could not be. */
export function startLevel(name: string, o: LevelOptions): { session: Session; lines: string[]; career?: CareerKeeper } | { error: string } {
  const scenario = SCENARIOS[name];
  if (!scenario) return { error: `No level "${name}". Levels: ${Object.keys(SCENARIOS).join(", ")}` };
  const dir = o.dir ?? SAVES_DIR;
  const replay = o.replay ?? null;
  let source: ReturnType<typeof progressSource>;
  let levels: ReturnType<typeof levelStore> | null = null;
  try {
    source = progressSource(name, o.save, replay, dir);
    if ((scenario.kind === "trial" || scenario.kind === "lesson") && o.save !== null && !replay) {
      levels = levelStore(o.save, dir);
      levels.load(); // a record that cannot be read is found now, not at the first result
    }
  } catch (err) {
    if (o.players) return { error: "(What was saved could not be read, so this cannot be begun.)" };
    return { error: `${(err as Error).message}\nMove the file aside, or start with --save <another name> or --no-save.` };
  }

  // --station: the board laid with the part of working up that holds it (the hoy is in the second).
  const part = o.station ? partOfStation(o.station) : null;
  // A part of mission 2 is played from the career saved under --save (mission-2-joined.md).
  const serviceStore = o.service && o.save !== null && o.save !== undefined && !replay ? careerStore(o.save, dir) : null;
  // The night chosen at Jersey: from the career, or from the log of a night played from it (kept in its header).
  const night = replay ? replay.header.night : serviceStore ? serviceDate(serviceStore.load()) : o.night;
  // When the boat goes in, as the council chose (T170): kept in the header only when it is the middle watch.
  const hourRead = replay ? replay.header.hour : serviceStore ? serviceHour(serviceStore.load()) : o.hour;
  const hour = name === "landing" && hourRead === "middle-watch" ? hourRead : undefined;
  const cove = replay ? replay.header.cove : serviceStore && (name === "landing" || isPickup(name) || name === "pilots-channel") ? coveNightOf(serviceStore.load()) ?? undefined : o.cove;
  // The marines the admiral lent, for a raid from the career (J3), or from the log of one.
  const aboard = serviceStore ? raidOptionsFor(serviceStore.load() ?? { fittings: [] }) : undefined, lent = aboard?.marines;
  // The raid as the career's day (J6, finding 4): her name, the week's day, its wind and sea, and a seed of the
  // week's, so the day played again is the same night. A replay's from its header; the harness's as it passes them.
  const isRaid = name === "raid" || name === "raid-night";
  const at = serviceStore && (isRaid || isPickup(name)) ? serviceStore.load() : null;
  const raidDay = replay ? replay.header.raid : at && isRaid ? raidDayOf(raidOptionsFor(at)) : o.raid;
  // The pickup likewise (J6): the week's last morning's wind, and the week's seed for the night.
  const pickupDay = replay ? replay.header.pickup : at && isPickup(name) ? pickupOptionsFor(at) ?? undefined : o.pickup;
  // Only a raid from the week's morning keeps the week's seed; every other level the career's (careerLevelSeed, j6-more).
  // The anchorage from the week likewise (J6): the week's seed for the day, her name and the day's date.
  const anchorAt = serviceStore && name === "anchorage" ? serviceStore.load() : null;
  const seed = (!replay && at && isRaid ? careerDaySeed(at, name) : null) ?? (!replay && anchorAt && anchorageOptionsFor(anchorAt) ? careerDaySeed(anchorAt, name) : null) ?? o.seed;
  const marines = replay ? replay.header.marines : lent ?? o.marines;
  const royalists = !isRaid && name !== "pickup-bay" ? undefined : replay ? replay.header.royalists : (isRaid ? aboard?.royalists : serviceStore ? royalistsAboard(at) : undefined) ?? o.royalists;
  // The anchorage from the week (J4): the day's blow at the anchorage's own strength, and no stranger.
  const day = serviceStore && name === "anchorage" ? anchorageOptionsFor(serviceStore.load() ?? newCareer("")) : null;
  const blow = replay ? replay.header.blow : day ? { from: day.blow.from, kn: GALE.kn } : o.blow;
  const stranger = replay ? replay.header.stranger : day ? day.stranger : o.stranger;
  const anchorageDay: AnchorageDay | undefined = replay ? replay.header.anchorage : day ? { ship: day.ship, day: day.day, ...(day.first !== undefined ? { first: day.first } : {}), ...(day.pilot ? { pilot: day.pilot } : {}) } : o.anchorage;
  // A harbour looked into for himself (T312): what the week has there.
  const look = replay ? replay.header.look : serviceStore && name.startsWith("look-in") ? lookDayOf(serviceStore.load()) ?? undefined : o.look;
  const { soldiers, herSoldiers } = replay ? replay.header : o; // kept in the header by who is aboard (gameHeader)
  const world = scenario.create(seed, {
    ...(soldiers ? { soldiers } : {}), ...(herSoldiers ? { herSoldiers } : {}),
    ...(source.progress ? { progress: source.progress } : {}), ...(part ? { part } : {}), ...(o.par === false ? { par: false } : {}),
    ...(night ? { night } : {}), ...(hour ? { hour } : {}), ...(cove ? { cove } : {}), ...(marines ? { marines } : {}), ...(royalists ? { royalists } : {}), ...(blow ? { blow } : {}), ...(stranger === false ? { stranger } : {}),
    ...(raidDay ? { raid: raidDay } : {}), ...(pickupDay ? { pickup: pickupDay } : {}), ...(anchorageDay ? { anchorage: anchorageDay } : {}), ...(look ? { look } : {}),
    ...(o.news && !replay ? { news: o.news } : {}),
    ...(o.armament && !replay ? { armament: o.armament } : {}),
  });
  // The captain's own soundings on this coast (T103): from the log played again, else the career's, else as passed.
  const coastName = world.coast?.name;
  const charts = serviceStore ? serviceStore.load()?.charts : o.charts;
  const chartNotes = replay ? replay.header.chartNotes : coastName ? charts?.[coastName] : undefined;
  if (chartNotes?.length) world.chartNotes = structuredClone(chartNotes);
  // What he has been taught once (T178 part 4): from the log played again, else the career's, else as passed; a level may set it too.
  const nextTaught = replay ? replay.header.nextTaught : serviceStore?.load()?.taught?.includes("next") || o.nextTaught;
  if (nextTaught) world.nextTaught = true;
  const damage = replay ? (replay.header.damage ?? null) : (o.damage ?? null);
  if (damage) world.damage = damage;
  // The escorts together (T71, the default since T72): the commodore's orders given before the action, where the level has two escorts.
  setEscorts(world, (replay ? replay.header.escorts : o.escorts) ?? "coordinated");
  // A flat calm all day (--calm), to try the sweeps.
  const calm = replay ? replay.header.calm : o.calm;
  if (calm) flatCalm(world);
  // The ship's company in action (--nerve; T111), off unless given.
  if (replay ? replay.header.nerve : o.nerve) world.nerve = true;
  // Boarding a ship that still fights, and ships that are solid (--boarding): off unless given; the company's nerve goes with it.
  if (replay ? replay.header.boarding : o.boarding) world.boarding = world.nerve = true;
  // The career's company spirits as our people's belief in the captain (the-ships-company-plan.md, K1); a replay its own.
  const saved = replay ? null : scenario.kind === "career" && o.save !== null && o.save !== undefined
    ? careerStore(o.save, dir).load() : serviceStore?.load();
  const spirits = replay ? replay.header.spirits : spiritsIn(saved);
  if (spirits) { world.spirits = spirits; ours(world).company = companyFor(ours(world).cls, { belief: spirits }); }
  // Why they feel so, as the first lieutenant tells it (K5d); a replay its own.
  const mood = replay ? replay.header.mood : saved ? told(saved) : undefined;
  if (mood) world.mood = { ...mood };
  // Our officers' skills (K6a): the career's, only with the ship's company in action on; --skills over them; a replay its own.
  const skills = replay ? replay.header.skills : world.nerve
    ? { ...Object.fromEntries((saved?.people ?? []).filter((p) => p.skill && !p.fate).map((p) => [p.role, p.skill!])), ...o.skills } : undefined;
  if (skills && Object.keys(skills).length) world.skills = { ...skills };
  // A company set for UAT (--company q,b), over the spirits: a raw crew, or one that hates its captain, to try.
  const company = replay ? replay.header.company : o.company;
  if (company) { world.temper = { ...company }; ours(world).company = companyFor(ours(world).cls, company); }
  let station: string | null = null;
  if (o.station) {
    const st = world.board ? findStation(world.board, o.station) : null;
    if (!st) {
      return { error: `--station needs an exercise on the working-up board (npm start working-up -- --station narrows).${world.board ? ` Exercises: ${world.board.stations.map((x) => x.id).join(", ")}` : ""}` };
    }
    placeAtStation(world, st.id);
    station = st.id;
  }

  // The Pelican's officers speak by name in every level she sails, as in the first command (T49; the agent's UAT,
  // 2026-12-19: "Mr Penhallow (Master)" in the first command, "Master" from the landing on, in the same career).
  if (!world.people && ours(world).ship.name === "Pelican") world.people = PELICAN_PEOPLE.map(({ role, name, short, french }) => ({ role, name, short, ...(french ? { french } : {}) }));
  // The career's own, once one of them has left her or been moved up (a playtest, 2026-12-26: Mr Ashby, gone out to the Mediterranean, still answered on deck).
  const officers = replay ? replay.header.people : serviceStore ? shipsOfficers(serviceStore.load()) : o.people;
  if (officers && ours(world).ship.name === "Pelican") officersAre(world, officers);
  // And the pilot, where there is one aboard (T219).
  if (world.pilot && world.people) world.people = [...world.people, { role: "pilot", name: RENOUF.name, short: RENOUF.short }];
  const session = createSession(world, {
    autoPause: o.autoPause, scenario: name, seed, ...(station ? { station } : {}), ...(damage ? { damage } : {}),
    ...(world.escorts ? { escorts: world.escorts } : {}), ...(calm ? { calm } : {}), ...(night ? { night } : {}), ...(hour ? { hour } : {}), ...(cove ? { cove } : {}), ...(marines ? { marines } : {}), ...(royalists ? { royalists } : {}),
    ...(blow ? { blow } : {}), ...(stranger === false ? { stranger } : {}), ...(raidDay ? { raid: raidDay } : {}),
    ...(pickupDay ? { pickup: pickupDay } : {}), ...(anchorageDay ? { anchorage: anchorageDay } : {}), ...(look ? { look } : {}),
    ...(chartNotes?.length ? { chartNotes } : {}), ...(nextTaught ? { nextTaught: true as const } : {}),
    ...(o.providers ? { providers: o.providers } : {}), ...(o.journal ? { journal: { file: o.journal } } : {}),
    // Attached whatever the level: working up's sham fight brings the Circe only when it is begun. With no captain aboard it is never asked.
    ...(o.captainMind ? { captainMind: o.captainMind } : {}),
    ...(replay ? (replay.header.judged ? { judged: true as const } : {}) : o.officerMind ? { officerMind: o.officerMind } : {}),
  });
  if (serviceStore || officers) session.inCareer = true;
  if (o.players) { session.players = true; if (world.exercise) world.exercise.unnumbered = true; }
  if (source.store) keepProgress(session, source.store);
  if (levels) keepLevelRecord(session, name, levels);
  const lesson = lessonOf(name);
  if (lesson) learn(session, lesson, () => { if (levels) keepLesson(levels, name); });
  else if (o.players && scenario.kind === "trial") learn(session, null);
  const career = scenario.kind === "career" && o.save !== null && !replay ? careerStore(o.save, dir) : serviceStore;
  const keeper = serviceStore ? keepService(session, serviceStore, seed ?? 1, name) : career ? keepCareer(session, career) : null;

  // A level that is played by name while it is being built says so there, and not to a captain who has come to it in his career.
  const opens = scenario.describeWorld?.(world) ?? scenario.describe, lines = [o.service ? opens.replace(BEING_BUILT, "") : opens];
  if (world.exercise || world.board) lines.push("", ...execute(session, "orders"), "");
  // A level's written orders (T93): printed at the start, and again by "orders"; its aim of the moment in the status.
  else if (world.levelOrders) lines.push("", ...execute(session, "orders"), "", "(orders reads them again; status gives your aim of the moment.)", "");
  // A landfall: the master says how far he would trust his reckoning (the coordinator's follow-up, 2026-12-17).
  if (world.levelOrders && world.reckoned?.doubt?.by.kind === "land") lines.push(named(session.naming, `Master: ${doubtWords(world)}`), "");
  // Only where they would have an answer; not in a replay, nor in a career that has been told.
  if (!replay && !lesson && !o.askTold && (taskAnswer(world) ?? trialAdvice(world) ?? nextStepAdvice(world)) !== null && !askTold(keeper?.practice ? null : career)) lines.push(ASK_HINT, "");
  const opening = world.board ? [] : trialOpening(world);
  if (opening.length) lines.push(...opening, "");
  if (lesson?.paper && !replay) { const r = paragraphs(...lesson.paper.paragraphs); session.readings.push({ title: lesson.paper.title, lines: r, shut: "Go on deck", unasked: true }); lines.unshift(...r, ""); }
  if (o.players) return { session, lines, ...(keeper ? { career: keeper } : {}) };
  if (source.store) lines.push(`Progress: ${source.store.where} (saved after each exercise; --no-save keeps none)`);
  else if (levels) lines.push(`Progress: ${levels.where} (the menu marks the trial done once accomplished; --no-save keeps none)`);
  else if (replay && world.board) lines.push("Progress: from the recording; a replay saves nothing.");
  if (career && keeper?.practice) lines.push(`Career: ${career.where} has gone past this day, so it is played for practice: nothing is written to the career.`);
  else if (serviceStore) lines.push(`Career: ${serviceStore.where} (the night is written to it when it ends; --no-save keeps none)`);
  else if (career) lines.push(`Career: ${career.where} (the day is written to it when it ends; --no-save keeps none)`);
  return { session, lines, ...(keeper ? { career: keeper } : {}) };
}
