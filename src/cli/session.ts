/**
 * The REPL's command interpreter, kept free of terminal I/O so it can be driven by tests.
 * `execute` runs one command line; `tick` advances real time. Both return lines to print.
 */
import { seaFirst, seaIsHome } from "../orders/going-home.ts";
import { whyNotHome } from "../present/going-home.ts";
import { answersOfFour, fourStay } from "../orders/seats.ts";
import { readLeave } from "../command/hurt-words.ts";
import { answerLeave, AS_YOU_SEND, leaveWanted, SOUND_OR_NONE } from "../orders/kergoat-leave.ts";
import { answeredWords, STILL_ASKS } from "../present/kergoat-words.ts";
import { fromLatLon, type LatLon } from "../core/geo.ts";
import * as Maths from "../core/maths.ts";
import { aimsInHand } from "../present/aims-in-hand.ts";
import { onSand, shutIn } from "../orders/channel-sand.ts";
import { readyForSand } from "../orders/shut-in.ts";
import { boatWaterAnswer, royalistsBelowWords, shipOutsideWords } from "../present/boat-tide-words.ts";
import { pickupOutWords } from "../present/pickup-out-words.ts";
import { DAYBREAK, nightLostWords, nightOutWords } from "../present/night-out-words.ts";
import { landingOutWords } from "../present/landing-out-words.ts";
import { harmLine, lostWords, readyWords } from "../present/shut-in-words.ts";
import { luggerComing } from "../orders/patrol-watch.ts";
import { speaker as frenchSpeaker } from "../orders/disguise.ts";
import { hailedByCorvette } from "../orders/night-hunter.ts";
import { comingWords } from "../present/patrol-words.ts";
import { lanternsNow } from "../orders/cliff-watch.ts";
import { cliffLast, lanternsWords } from "../present/cliff-words.ts";
import type { CoveNight } from "../exercise/career.ts";
import type { RaidDay } from "./raid-level.ts";
import type { AnchorageDay } from "./anchorage-level.ts";
import type { LookDay } from "./look-in-level.ts";
import { leaveRaid, mayLeaveRaid } from "../orders/raid-ashore.ts";
import { aboutTimeWords, secondsUntil } from "../core/clock.ts";
import { ladderPhrase, ladderSecondsLeft } from "../core/ladder.ts";
import { laidAfter, ordersPut, type Laid } from "./laid.ts";
import type { CoveDay } from "./landing-level.ts";
import type { ChartNote } from "../coast/coast.ts";
import { chartFrame } from "../present/chart-frame.ts";
import { nightOrdersWords } from "../orders/night-orders.ts";
import { NoWater } from "../orders/shoal-route.ts";
import { firstLieutenantAway } from "../orders/raid-ashore.ts";
import { escortsNotStruck, leaveTheDay, makeForPort, mayGoHome, mayMakeForPort } from "../orders/convoy.ts";
import { acceptYawBeyond } from "../orders/yaw-fire.ts";
import { raidEndWords, raidLetter } from "../present/raid-words.ts";
import { councilAnswer, councilOpen } from "./raid-deck.ts";
import { createOfficerDesk, officersWaiting, pollOfficers, type OfficerDesk } from "./officer-desk.ts";
import type { OfficerMind } from "../command/officer-mind.ts";
import { startJudging } from "../orders/judged.ts";
import { createDesk, deskWaiting, poll, waitingAlert, type CaptainMind, type Desk } from "./captain-desk.ts";
import { knownOf, nameOf, spokenName, toldByNight } from "../orders/known.ts";
import { studyHer } from "../orders/study.ts";
import { questionCannotWait } from "../orders/stops.ts";
import { directionsFor, masterOnDepths, readDirections, sourceWords } from "../coast/directions.ts";
import { captainFrame } from "../present/captain-frame.ts";
import { depthAnswer } from "../orders/lead.ts";
import { weighTakesAnswer } from "./anchor-deck.ts";
import { leadAskedAt, ridingAnswer, snubbingAnswer } from "../orders/anchor-watch.ts";
import { anchorWhenThere, weighThen, weighingNow, tackleOf } from "../orders/anchors.ts";
import { anchorName, FATHOM } from "../ship/ground-tackle.ts";
import { sameBerth } from "../orders/same-berth.ts";
import { countWords, knotsWords, numberWords, theCount } from "../core/words.ts";
import { soundHerIn, tideAnswer, waterAlong, seawardCourse } from "../orders/pilotage.ts";
import { whereAnswer } from "../orders/land-watch.ts";
import { agroundAnswer, bottomAnswer, draughtAnswer, floatAnswer, moonAnswer } from "../orders/master-asks.ts";
import { gunRangeAnswer, type GunsAsked } from "../orders/gun-range.ts";
import { gunsBearAnswer, gunsReadyAnswer } from "../present/gun-answers.ts";
import { quartersAnswer, struckAnswer } from "../present/state-answers.ts";
import { escortInHand, plainStep } from "../present/plain-step.ts";
import { trialAdvice } from "../present/trial-advice.ts";
import { firstAnswer, nextStepAdvice, weatherlyAdvice } from "../present/advice.ts";
import { raidCloseAnswer, royalistsAnswer } from "../present/raid-answers.ts";
import { caughtByDayAnswer, lightEnough, lightLeftAnswer } from "../present/by-day.ts";
import { shoreSeenAnswer } from "../present/shore-seen.ts";
import { headingAnswer } from "../present/heading-answer.ts";
import { tooEarlyAnswer, wayOffAnswer } from "../present/night-answers.ts";
import { arrivalAnswer, hiddenAnswer, howCloseAnswer, lightAnswer, marksSought, partyAnswer, soldiersAnswer, taskAnswer } from "../present/service-answers.ts";

import { sailWorkWords } from "../ship/groups.ts";
import { anchorToWait, turnFirstAnswer } from "./anchor-deck.ts";
import { asksToTurn, joinToQuestion, turningToWeigh, waitsOnTurn } from "../orders/turn-first.ts";
import { bringOver, carryOutDeck, readyBoatsAnswer, waitForLight, STAND_OUT, list, positionAnswer, prizesAnswer, sightAnswer } from "./deck.ts";
import { colours, nationOf, showColours } from "../orders/colours.ts";
import { isDeckIntent, type DeckIntent, type Directive, type Intent, type IntentKind } from "../orders/directive.ts";
import { chaseAgain, turnBack } from "../orders/yaw.ts";
import { appendFileSync, writeFileSync } from "node:fs";
import { compassName, compassWords, courseName, courseWords, norm180, parseCompass } from "../core/angles.ts";
import { closesAgain, holdsFor } from "../orders/dodge.ts";
import { DODGE_S, dodgeWithin } from "../crew/station.ts";
import { ourSailAnswer, whichAnswer } from "./deck.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import { goTo, seesOut, stationOf, upTheShrouds, type Where } from "../orders/cabin.ts";
import { captainDown, holdLieutenant, RUNNER_S } from "../orders/wounded.ts";
import { beatAnswer } from "../present/beat-words.ts";
import { eraseMarked } from "../orders/channel-entry.ts";
import { eraseWaypoint, waypointOf } from "../orders/waypoints.ts";
import { chartOf, eraseAll, eraseMark, eraseOf, eraseOlderThan, type PencilMark } from "../orders/chart.ts";
import { levelAim, levelStep, makingFor, mustAnswer, noteCaptain, orderedPlace, proposedOrders, refuseProposed, saidOrders, stepForNext, tellStep, toldStep } from "../orders/level-orders.ts";
import { marksSeen, channelStage, tooEarly, guideAway, chartOnDeck } from "../orders/channel.ts";
import { answeredBerth } from "../orders/doubtful-berth.ts";
import { answeredOutside, goesIn } from "../orders/channel-lie-outside.ts";
import { ENTRY } from "../orders/channel-entry.ts";
import { stillProposed } from "../orders/level-orders.ts";
import { ordersText } from "../present/written-orders.ts";
import { entryUnlaid } from "../orders/channel-entry.ts";
import { channelAdvice, leftBehind, standOutAnswer } from "../present/channel-words.ts";
import { markOf, findLandmark, takeBearing } from "../orders/marks.ts";
import { lyingFast } from "../orders/anchor-watch.ts";
import { isSet } from "../ship/ship.ts";
import { sweepsOut, turnsAtAnchor, paceWords, underSweeps } from "../orders/sweeps.ts";
import { orderBookOf, type Told } from "../orders/order-book.ts";
import { distanceWords } from "../core/distance.ts";
import { KNOT, knots, toKnots } from "../core/units.ts";
import { orderHelm } from "../crew/master.ts";
import { estimateWeatherliness, CALM, isSailOrder, issueOrders, objectiveInHand, stepsTogether } from "../orders/orders.ts";
import { errandBoat } from "../orders/landing.ts";
import { raidOpen, runsOn, runsPast, withinPull } from "../orders/run-on.ts";
import { ferryLeft, onBeach, shuttleOf, shuttles, soldiersOf } from "../orders/ferry.ts";
import { tripsFor } from "../orders/trips.ts";
import { belayMarks, vesselWork, type Belayable, type BelayKey, type VesselWork } from "../orders/belay.ts";
import { carryOutBelay, readBelay, readBelayAnswer, takeOver, takesOver, type BelayAsk } from "./belay.ts";
import { compileDirective, FIRST_LIEUTENANT_REFUSALS, OWN_BOAT } from "../orders/compile.ts";
import { boatAsked, boatsAnswer, doneAfloat, herBoatOfferLines } from "./deck.ts";
import { steadyCourse, steadySail, struckVessel } from "../orders/board-prize.ts";
import type { GameEvent, Vessel, World } from "../orders/world.ts";
import type { OrderSpec } from "../orders/types.ts";
import type { Alert } from "../present/alerts.ts";
export type { Alert } from "../present/alerts.ts";
import { NO_PILOT, pilotNowWords, pilotTideWords } from "../present/pilot-words.ts";
import { pilotNow } from "../orders/pilot-counsel.ts";
import { answerTo, castOf, firstLieutenantOf, launchIs, namedAll, naming, orderSpeaker, SPEAKER_NAMES, speakerOf, spoken, type Naming, type Speaker } from "../present/speaker.ts";
import { soundingLines } from "../present/soundings.ts";
import { clockTime, damageReport, damageStatus, declinedAnswer, describeEvent, duration, figureWords, FINDING_NAMES, inquiryQuestion, inquiryWords, lastSignalWords, progressReport, ROLE_NAMES, shipsTime, statusLine, underWayReply } from "../present/text.ts";
import { figureWithOrder } from "../orders/tracked.ts";
import { targetName } from "../orders/firing.ts";
import { awaitBriefed, goForRightShip, noteBriefed } from "../orders/wrong-ship.ts";
import { offerToSignal, owedWord, tellTomorrow } from "../orders/night-signal.ts";
import { friendsGone, shoreAwaitsAnswer, unseenWords } from "../orders/lanterns.ts";
import { ridingToAnchor } from "../orders/boat-officer.ts";
import { BOAT_BLOW, lastPickupGone, leaveForTonight, leaveThemAshore, mayComeAgain, oneNight, riskTheBoat, surfNow, surfOpinion } from "../orders/surf-counsel.ts";
import { lapse, lapsedLately, takeUpAgain } from "../orders/heard.ts";
import { specOf } from "../orders/findings.ts";
import { WAY_TO_COME_UP } from "../orders/round-up.ts";
import { insideTheWind, adviseCaptain, answerQuestion, askOfRake, matterOf, closeInquiry, questionOrders, REPLY_KINDS, sails, takeNearest, speakFreely, type Inquiry, type ReplyKind } from "../orders/officers.ts";
import { settles } from "../orders/settles.ts";
import { keptOnDeck } from "../orders/captain-aloft.ts";
import { staysOnDeck } from "../present/aloft-words.ts";
import { endLook, thingNamed } from "../orders/harbour-look.ts";
import { glassOn, HOW_TO_LOOK, lookReport, sweepShore } from "../present/look-words.ts";
import { lastSignal } from "../orders/midshipman.ts";
import { pilotsWord, type PilotsWord } from "../orders/pilots-word.ts";
import { afterYes, askedApart, ifLight, courseThen, doesThat, doesThatAnd, noAndMore, walkSaid, yesAndMore, yesThen } from "../command/captain-said.ts";
import { interpretReply, isSpeakFreely, replyOffline, saidOver } from "../command/replies.ts";
import type { JournalRow } from "./journal.ts";
import { eventRecord, startRecord, stateRecord, STATE_EVERY, type JournalRecord } from "./journal-record.ts";
import { findTopic, helpFor, HELP_TOPICS, termAsked, topicSpokenOf } from "./help.ts";
import { playersHelp } from "./players-help.ts";
import { placeIn, type Reading } from "../present/reading.ts";
import { allowedWords, bearingFrom, boardOrders, distanceWords as distanceInWords, stationPoint } from "../exercise/orders.ts";
import { abandonTrial, allPartsDone, beginStation, createBoard, endDay, findStation, PARTS, progressNow, trialInHand } from "../exercise/board.ts";
import { bestResult, type NotDone } from "../exercise/result.ts";
import { convoyStatus, firstCommandReport } from "../exercise/first-command.ts";
import { blownOverWords, strangerEndWords } from "./anchorage-level.ts";
import { fighting } from "../orders/boarding.ts";
import { boardingReport } from "../present/boarding-words.ts";
import { meetingReport } from "../present/sortie-words.ts";
import { picketPicture, picketReport } from "../present/picket-words.ts";
import { newsNow, readPassage } from "./news-level.ts";
import { NEWS_LEVEL } from "./news-flow.ts";
import { goesOn, LEVEL_THREE } from "./level-three.ts";
import { accomplishedTasks, type Letter, type Progress } from "../exercise/progress.ts";
import { beaufortForce, beaufortName } from "../weather/beaufort.ts";
import { seaDescription } from "../weather/sea-state.ts";
import { planSailArea, presetArea, resolvePreset, setSailArea } from "../ship/ship.ts";
import { COURSES } from "../crew/manoeuvres.ts";
import { hookOnWhen } from "../crew/boats.ts";
import { boatName, FIRST_CUTTER, heldForWay, noBoatLeft, shoreBoat } from "../orders/boats.ts";
import { followsRun, keepOnAnswer } from "../present/keep-on-words.ts";
import { heaveToWarning, roundUpAnswer } from "../present/coming-to-words.ts";
import { rowThen } from "../orders/sweeps-moves.ts";
import { rowedAnswer, sweepsAnswer } from "../present/sweeps-words.ts";
import { AGROUND, AT_ANCHOR, agoWords, canvasOut, declinedWords, describeOrder, forWords, boardAtWords, layAboardPlan, minutesWords, perceive, secondsWords, speedAnswer, type CaptainView } from "../present/view.ts";
import { rangeWords } from "../core/distance.ts";
import { gunsReadyIn } from "../orders/guns.ts";
import { CLEAR_FOR_ACTION, enemyInSight } from "../orders/quarters.ts";
import { stageWords } from "../orders/stages.ts";
import { contextFor, herVessel, type ParseContext } from "../command/context.ts";
import { findObject } from "../objects/objects.ts";
import { interpret, interpretOffline, type Providers } from "../command/interpret.ts";
import { lexiconWords } from "../command/lexicon.ts";
import { findVessel, FIRE_WORD, readDeck } from "../command/deck-lexicon.ts";
import { findMark } from "../command/slots.ts";
import { normalise } from "../command/normalise.ts";
import { tagsRead } from "../command/tags.ts";
import { wayAnswered } from "../command/kinds.ts";
import { correctSlips, VALUE_WORDS } from "../command/slips.ts";
import { inSeaWords } from "./sea-words.ts";
import { after, hear, learning, lessonLine, look as lookAt, pageOf, resting, wanted, type Learning } from "./learning.ts";
import { lessonLevel, type Lesson } from "../learn/lessons.ts";
import { landsmanAsk, landsmanPlace, landsmanRow, seaLine } from "../command/landsman.ts";
import type { Reply } from "../command/reply.ts";
import { valuesAs } from "../command/decide.ts";
import { AUTO_PAUSE_MODES, MAX_RATE, MIN_RATE, advance, isRate, createClock, pause, resume, runUntil, type AutoPause, type Clock } from "../time/controller.ts";
import { scheduleWindChange } from "../weather/wind.ts";
import { COMMAND_LOG_VERSION, type CommandEntry, type CommandLogHeader } from "./record.ts";
import { envOf, ours } from "../orders/world.ts";
import { conOf } from "../orders/con.ts";
import { heldSails } from "../orders/sails-kept.ts";
import { type InTurn, partTurns, restWords, stands, takesHer, waitAhead, waitLeads } from "../orders/in-turn.ts";
import { orderedOverTheQuestion, withPlainSail, pullToTheLine, goesAsSheLies, takesTheHelm, waitsOnTheLine, overTheLine, sailNow, sailWaits } from "../orders/to-the-line.ts";
import { leftAlone } from "../command/left-alone.ts";
import { readWait, waitMinutes } from "../command/service-words.ts";
import { boatsOut, isThing, waitCome, waitLook, type WaitThing } from "../orders/waits.ts";
import { holdsAnswer, tripAnswer, tripsAnswer } from "../present/boat-answers.ts";
import { dayAnswer, glassNow, staysAnswer, tideInAnswer, windHoldAnswer } from "../present/sky-answers.ts";
import { SAID_ALREADY, thingCome, thingHere, thingLooked, thingNot } from "../present/wait-words.ts";
import { conLine, handsWords, intentions, replyWithHands, underWayAim, whoHasTheShip } from "../present/con.ts";
import { gunCrewsWords, gunsInHand } from "../present/guns-state.ts";
import { lossesAnswer } from "../orders/damage.ts";
import { peopleAnswer } from "../orders/company.ts";
import { lastPumps, pumpsWords, stopPumpsWords, wellAnswer } from "../orders/water.ts";
import { repairWords } from "../orders/repairs.ts";
import { workAnswer, workStatus } from "../orders/work.ts";
import { bendWords, BLOW_HARD, SURF_FAIR, SURF_OPINION, SURF_HARD, SURF_SHUT, sparesDownWords, sparesUpWords, stormWords } from "../present/text.ts";

/** A span of time in the master's words: "twelve minutes". */
const minutesSaid = (s: number): string => { const n = Math.max(1, Math.round(s / 60)); return `${numberWords(n)} minute${n === 1 ? "" : "s"}`; };

const PROGRESS_EVERY = 15 * 60; // game seconds between progress reports while compressing
/** The whole of his aims is not said over within so long (s). ESTIMATE. */
const AIMS_KEPT = 3600;
const NEXT_LIMIT = 240 * 60; // game seconds a bare "next" may run
/** What does not stop the clock: called at a time, waiting for their light, or on a passage and in a raid (run-on.ts). */
type Quiet = true | "light" | "passage";

interface Trace { file: string; rows: string[] }

export interface Session {
  clock: Clock;
  dev: boolean;
  quit: boolean;
  trace: Trace | null;
  /** Lines produced by events and reports, drained by execute/tick. */
  pending: string[];
  /** Orders sent up from the cockpit by a midshipman, with the captain wounded (--nerve; the-captain-wounded.md, W3): each as understood, and when it reaches the deck. */
  runner?: { due: number; line: string; reply: Reply }[];
  /** An order from the cockpit being carried out: not sent up again, nor logged again. */
  carrying?: boolean;
  /** What was ordered to follow something is being put in hand now, by an order given before (in-turn.ts). */
  takingTurn?: true;
  /** What was said of it, to be told after the step's own reports. */
  inTurnSaid?: string[];
  /** The officer's question standing when lines were last handed to the captain (inquiryKey), for the call for orders (T34). */
  heard?: string | null;
  /**
   * The last question an officer put, and when: a yes or no that comes after it lapsed (the matter gone before the
   * captain answered, with the clock running on) is answered by him, not read as an order (T85's raid-night run).
   */
  lastAsked?: { role: Speaker; nature: string; t: number } | null;
  /** The order last advised in brackets by an officer, and by whom: "do that then" gives it. */
  advised?: { order: string; who: Speaker; t: number };
  /** The order the officer last asked back about (T27): a bare name given next completes it. */
  clarified?: string;
  /** The ways the officer gave in a question which (T150 item 5), to the sail each names: an answer by bearing. */
  clarifiedWays?: Record<string, string>;
  /** The kinds of order the question back offered, or the kind asked about (T158): an answer of one of them keeps the first line's words. */
  clarifiedKinds?: IntentKind[];
  /** The order asked about in "Beg pardon, sir: cease firing?" (T148): carried out if the next line is a yes, dropped if a no. */
  confirming?: Reply;
  /**
   * The clock stands stopped for a question asked back ("Belay which, sir?"; T115): the next line that neither answers
   * it, stops the clock itself nor asks again lets the clock go on.
   */
  held?: boolean;
  /** Words aboard (T108): the landsman's words the officers have said the sea's for this game, by row id. */
  seaWordsSaid?: Set<string>;
  /** The landsman's words read in the line being answered, and the sea's line read (none when the officer asked). */
  landsman?: { words: string[]; sea?: string; asked?: true } | null;
  /** "How far to larboard, sir?" (T108): the answer made whole, and the landsman's words of the question. */
  askedHowFar?: { complete: (answer: string) => string; words: string[]; /** A distance is asked for: one said by itself is the answer, and no order of its own. */ run?: true };
  lastReport: CaptainView | null;
  lastReportT: number;
  /** How she was last said to lie, at anchor or aground, the hour left out: said once, and again when it is not the same. */
  liesStill?: string | undefined;
  compressing: boolean;
  /** Watchers called after every step with that step's events (the dev visualizer, recorders). */
  observers: ((world: World, events: GameEvent[]) => void)[];
  /**
   * The long readings among the lines last handed out (all-on-the-page.md, P2): help, letters, reports, how the level ended. The page lays them on
   * paper; the lines themselves are printed as they always were. `marked`: those of the lines not handed out yet.
   */
  readings: Reading[];
  marked: Reading[];
  /** What his officers have laid before him with its orders, at the moment the clock stands at (laid.ts). */
  laid: Laid[];
  /** The world's time when the level, or the day of working up, began: his orders are laid before him on the page while it is still that. */
  beganAt: number;
  /** What is being played, for viewers and recordings. */
  /** A day of the career: the captain writes his own letter when it is done (evening.ts), and the clerk's is not printed. */
  ownLetter?: true;
  meta: { scenario: string | null; seed: number | null; station: string | null; damage?: "umpires" | "real"; escorts?: "as-now" | "coordinated"; calm?: true; night?: number; hour?: "flood" | "middle-watch"; cove?: CoveNight; marines?: number; royalists?: number; blow?: { from: number; kn: number }; stranger?: false; raid?: RaidDay; pickup?: CoveDay; anchorage?: AnchorageDay; look?: LookDay; chartNotes?: ChartNote[]; nextTaught?: true };
  /**
   * Every command from the start of the game, with its game time (the command log). An order
   * understood by a paid tier (Jev or the model) carries the reply, so a replay needs neither.
   */
  history: CommandEntry[];
  /** Auto-pause as the game began, for the command log's header. */
  startAutoPause: AutoPause;
  /** The file the command log is being written to, if any. */
  record: string | null;
  /** The paid tiers of the order parser (Jev, the model), when the player has keys for them. */
  providers: Providers | null;
  /** An order is with a paid tier: game time stands still until it is understood. */
  busy: boolean;
  /** Lines submitted and not yet done, so they are taken in the order typed. */
  line: Promise<unknown>;
  /** How many submitted lines are not yet done: game time stands still until they are. */
  inFlight: number;
  /** Come to in a career, which goes on by itself when the level is left. */
  inCareer?: boolean;
  /** A lesson being played, or a trial with the book beside it (learning.ts). */
  learn?: Learning;
  /** Where he asked to go as he left this level: another's name, or "" for the menu. */
  goOn?: string;
  /** The edition for players (players.ts): its own help, and no dev mode, recording or trace. */
  players?: true;
  /** A bare "next" with no definite end to wait for was asked about: "yes" runs it, anything else drops it. */
  askedNext: boolean;
  /** When it was asked (game s): an officer who has put something since has the next yes (`runOnAsked`). */
  askedNextAt?: number;
  /** He has asked it today, and does not again: "next" with nothing to wait for runs on until something happens (the user, 2027-01-01). */
  nextToldToday?: true;
  /** When the whole of his aims was last told him (game time): asked again soon, he is told the step alone. */
  aimsTold?: number;
  /** The officer's question that "next" put again in place of asking whether to run on (its key): each is so put once. */
  nextPut?: string | null;
  /** "Belay which, sir?" was asked, of these things: the next line may answer it; any other line drops it (belay.ts). */
  askedBelay: Belayable[] | null;
  /** "She's in the water, sir: shall I hoist her in?" was asked of this boat (T113): the next line may answer it; any other line drops it. */
  askedHoistIn?: string | null;
  /** What was in hand just before the captain's last order (belayMarks): a bare "belay" or "belay that" is what it put in hand (T113). */
  beforeLastOrder?: ReadonlyMap<BelayKey, unknown>;
  /** Where the parse journal goes (journal.ts), and the wall clock it is stamped with; null for none. */
  journal: { file: string; now: () => number; nextState?: number } | null;
  /** What is being learnt about the line now being taken, for its journal row. */
  note: Partial<JournalRow> | null;
  /** Working up: the progress the game began with, for the command log's header (a game may sail several days). */
  startProgress: Progress | null;
  /** Working up: the day has ended, and the question about tomorrow is open. */
  dayEnded: boolean;
  /** Told the boat is not back as he stood out with the night over (T218): ordered again, she is left. */
  boatLeft?: true;
  /** The line in hand lets the clock go on once it is carried out (`goOnAfterQuestion`): not stopped, for one who would walk (T231). */
  lettingGo?: boolean;
  /** What he has been told keeps him on deck when he would go aloft: quarters, or an enemy's id (T312). */
  keptSaid?: Set<string>;
  /** Standing out to sea with a raid not begun, he has been asked whether to give it up (T229): the order again does. */
  raidLeft?: true;
  /** When he was asked whether to leave what is left behind, standing out to sea: a yes on the next line leaves it, as the order given again does. */
  askedLeave?: number;
  /** Told that she is fast, on the pickup, when he would have stood out to sea: the order again leaves her to the officers. */
  leftFast?: true;
  /** Working up: save the progress now (cli/saves.ts sets it when there is a save to keep). */
  saveProgress: (() => void) | null;
  /** Whoever answers for the opposing captain, when a live provider is attached (captain-desk.ts); else the coded rules. */
  desk: Desk | null;
  /** Whoever judges our officers' choices (--officers-by-jev; officer-desk.ts); else the coded rules. */
  officerDesk: OfficerDesk | null;
  /** A "next" stopped to wait for an answer: the game time still to run, taken up again once it comes. */
  resume: { left: number; stopOnCompletion: boolean; quiet?: Quiet } | null;
  /** A bare "next" is running: the first lieutenant is not heard to advise it (run-on.ts). */
  nexting?: true;
  /** What she lies to and waits for by the captain's order (T218): an officer's question on the way answered, the wait goes on. */
  waitingFor?: Extract<Intent, { kind: "wait-for" }>;
  waitUntil?: number;
  /** What is to be done when it has come: "wait until dark, then make for the cove". */
  waitThen?: Directive;
  /** The officers' names in this game and who has spoken yet (T49); null in a level that names none. Every line handed out is named here. */
  naming: Naming | null;
}

/** Add to the journal row of the line being taken, if it is being journalled. */
function note(s: Session, fields: Partial<JournalRow>): void {
  if (s.note) Object.assign(s.note, fields);
}

/** The vessel in sight the captain's words name, kept as the one "her" means a while (context.ts, NAMED_S). */
function noteNamed(world: World, text: string): void {
  const ctx = contextFor(world), id = findVessel(normalise(text).text, ctx, findMark);
  if (id && ctx.vessels?.includes(id)) world.named = { id, t: world.t };
}

/**
 * The order `asked` completed by `name`, the captain's answer to "Which vessel, sir?" (T27): the name in
 * place of "her" or "she", or after the order. Null unless `name` is only a name the deck knows and the
 * order is then understood.
 */
function completeClarified(asked: string, name: string, ctx: ParseContext): ReturnType<typeof interpretOffline> | null {
  const bare = name.replace(/[.!?]+$/, "").trim();
  // Her letter is a name of hers (T150).
  if (!findObject(ctx.marks, bare) && !findObject(ctx.marks, tagsRead(normalise(bare).text, ctx))) return null;
  const tries = [asked.replace(/\b(?:her|she)\b/i, bare), `${asked.replace(/[.!?]+$/, "")} ${bare}`];
  for (const line of tries) {
    if (line === asked) continue;
    const r = interpretOffline(line, ctx);
    if (!r.unresolved && r.reply.kind === "directive") return r;
  }
  return null;
}

/** An officer's answer that asks which of several (T158, 3). */
const CHOICE_ASKED = /\bwhich\b[^.!]*\?/i;
/** A thing the order asked about names in general, for the captain's answer to stand in its place: "back a topsail" and "the fore topsail". */
const GENERAL = /\b(?:(?:a|an|the|one|some) )?(?:topsails?|sails?|masts?|marks?|vessels?|ships?|men|people|crews?)\b/i;

/**
 * The open question's order completed by the captain's answer (T158, 3): "steady the people" and "forward guns",
 * "fire a warning shot" and "the Marie-Jeanne", "back a topsail" and "the fore topsail". The answer is a few words;
 * the order completed must be read whole by the lexicon, and be of a kind the question was about. Null otherwise.
 */
function answerChoice(open: string, kinds: readonly IntentKind[] | undefined, answer: string, ctx: ParseContext): ReturnType<typeof interpretOffline> | null {
  const bare = answer.replace(/[.!?]+$/, "").replace(/,?\s*sir$/i, "").trim();
  if (!bare || bare.split(/\s+/).length > 5) return null;
  const o = open.replace(/[.!?]+$/, "").trim();
  const tries = [`${o} at ${bare}`, `${o} on ${bare}`, `${o} to ${bare}`, `${o} ${bare}`, o.replace(/\b(?:her|she)\b/i, bare), o.replace(GENERAL, bare)];
  for (const line of new Set(tries)) {
    if (line === o) continue;
    const r = interpretOffline(line, ctx);
    if (r.unresolved || r.reply.kind !== "directive" || r.reply.directive.then) continue;
    if (kinds && !kinds.includes(r.reply.directive.intent.kind)) continue;
    return r;
  }
  return null;
}

/**
 * An answer of one of the kinds the question back offered, read with the first line's words where it says nothing of
 * its own (T158, 2): "put Mr Lisle forward at the guns", asked "send men to the guns, or steady the people?", answered
 * "steady the people", is Mr Lisle to the forward guns.
 */
function keepFirstWords(reply: Reply, open: string | undefined, kinds: readonly IntentKind[] | undefined, ctx: ParseContext): Reply {
  if (!open || !kinds || reply.kind !== "directive" || reply.directive.then) return reply;
  const said = reply.directive.intent;
  if (!kinds.includes(said.kind)) return reply;
  const read = interpretOffline(open, ctx);
  const first = !read.unresolved && read.reply.kind === "directive" && !read.reply.directive.then && read.reply.directive.intent.kind === said.kind
    ? read.reply.directive.intent : valuesAs(said.kind, normalise(open).text, ctx);
  if (!first || first.kind !== said.kind) return reply;
  return { ...reply, directive: { ...reply.directive, intent: { ...first, ...said } as Intent } };
}

export function createSession(world: World, opts: { autoPause?: AutoPause | boolean; scenario?: string; seed?: number; station?: string; damage?: "umpires" | "real"; escorts?: "as-now" | "coordinated"; calm?: true; night?: number; hour?: "flood" | "middle-watch"; cove?: CoveNight; marines?: number; royalists?: number; blow?: { from: number; kn: number }; stranger?: false; raid?: RaidDay; pickup?: CoveDay; anchorage?: AnchorageDay; look?: LookDay; chartNotes?: ChartNote[]; nextTaught?: true; providers?: Providers; journal?: { file: string; now?: () => number }; captainMind?: CaptainMind; /** The officers' choices judged (A7): by this mind, or (`judged`) by the answers of a log played again. */ officerMind?: OfficerMind; judged?: true; officerWait?: OfficerDesk["wait"] } = {}): Session {
  const clock = createClock(world, { rate: 1, autoPause: opts.autoPause ?? "normal" });
  clock.paused = true; // the captain comes on deck; the game waits for the first order
  const s: Session = { clock, dev: false, quit: false, trace: null, pending: [], readings: [], marked: [], laid: [], beganAt: world.t, lastReport: null, lastReportT: 0, compressing: false, observers: [],
    meta: { scenario: opts.scenario ?? null, seed: opts.seed ?? null, station: opts.station ?? null, ...(opts.damage ? { damage: opts.damage } : {}), ...(opts.escorts ? { escorts: opts.escorts } : {}), ...(opts.calm ? { calm: true as const } : {}), ...(opts.night ? { night: opts.night } : {}), ...(opts.hour ? { hour: opts.hour } : {}), ...(opts.cove ? { cove: opts.cove } : {}), ...(opts.marines ? { marines: opts.marines } : {}), ...(opts.royalists ? { royalists: opts.royalists } : {}), ...(opts.blow ? { blow: opts.blow } : {}), ...(opts.stranger === false ? { stranger: false as const } : {}), ...(opts.raid ? { raid: opts.raid } : {}), ...(opts.pickup ? { pickup: opts.pickup } : {}), ...(opts.anchorage ? { anchorage: opts.anchorage } : {}), ...(opts.look ? { look: opts.look } : {}), ...(opts.chartNotes?.length ? { chartNotes: opts.chartNotes } : {}), ...(opts.nextTaught ? { nextTaught: true as const } : {}) }, history: [], startAutoPause: clock.autoPause, record: null,
    providers: opts.providers ?? null, busy: false, line: Promise.resolve(), inFlight: 0, askedNext: false, askedBelay: null,
    journal: opts.journal ? { file: opts.journal.file, now: opts.journal.now ?? Date.now } : null, note: null,
    startProgress: world.board ? structuredClone(world.board.progress) : null, dayEnded: false, saveProgress: null, desk: null, officerDesk: null, resume: null,
    naming: world.people?.length ? naming(castOf(world.people)) : null };
  attach(s, clock);
  if (opts.captainMind) attachMind(s, opts.captainMind);
  if (opts.officerMind || opts.judged) startJudging(world, "ask", opts.seed);
  if (opts.officerMind) s.officerDesk = createOfficerDesk(opts.officerMind, (t, judged) => logAnswer(s, { t, line: "", judged }), opts.officerWait);
  if (s.desk || s.officerDesk) s.clock.waiting = () => (!!s.desk && deskWaiting(s.desk, s.clock.world)) || (!!s.officerDesk && officersWaiting(s.officerDesk, s.clock.world));
  if (s.journal) {
    appendFileSync(s.journal.file, JSON.stringify(startRecord(world, s.meta.scenario, s.meta.seed, s.meta.calm, s.meta.scenario ? gameHeader(s) : undefined, process.env.AYP_BUILD)) + "\n");
    s.journal.nextState = world.t + STATE_EVERY;
  }
  return s;
}

/** A live provider answers for the opposing captain: the clock waits for it, and each answer goes in the command log. */
function attachMind(s: Session, mind: CaptainMind): void {
  s.desk = createDesk(mind, (t, decision) => logAnswer(s, { t, line: "", decision }));
}

/** A judge's or a captain's answer goes in the command log, for a replay to put in its place. */
function logAnswer(s: Session, entry: CommandEntry): void {
  s.history.push(entry);
  if (s.record) appendFileSync(s.record, JSON.stringify(entry) + "\n");
}

/** Lines that are a thing to be read, and not said aboard: noted for the page, and given back as they are. */
function reading(s: Session, r: Reading): string[] {
  s.marked.push(r);
  return r.lines;
}

const LEAVE = { words: "Leave the level", line: "quit" };
const AGAIN = { words: "Begin again", line: "begin again" }, LESSONS_ALL = { words: "All the lessons", line: "another lesson" };
/** How the level ended, told whoever is to read it, with the way out of it at the foot. */
/** In the career nobody leaves anything: the story goes on from it. */
const GOES_ON = { words: "Go on", line: "quit" };
/** The morning of level 3 is over, and the road home is still before him (level-three.ts). */
const onward = (s: Session): boolean => s.meta.scenario === LEVEL_THREE && goesOn(s.clock.world);
const ending = (s: Session, title: string, lines: string[], buttons = [s.inCareer ? GOES_ON : LEAVE], picture: Pick<Reading, "shows"> = {}): string[] => reading(s, { title, lines, buttons, unasked: true, ...picture });

/** What came of the night that he could not know on board, and how the landing or the pickup was left, for its last page, whichever way he left it. */
const lastOfNight = (world: World): string[] => [...cliffLast(world), ...landingOutWords(world), ...nightLostWords(world), ...pickupOutWords(world)].flatMap((x) => [x, ""]);

/** Somebody has told him that she is afloat, before she is told so of herself (ground.ts). */
const AFLOAT_SAID = /\bShe's afloat\b/;
/** The lines as the captain has them, with the readings found among them. `out` has a line for each of `raw`. */
function handedOut(s: Session, raw: readonly string[], lines: string[]): string[] {
  const out = lines.map(launchIs), me = ours(s.clock.world);
  if (me.clearSince !== undefined && raw.some((l) => AFLOAT_SAID.test(l))) me.floatSaid = true;
  s.readings = s.marked.flatMap((r) => { const i = placeIn(raw, r.lines); return i === null ? [] : [{ ...r, lines: out.slice(i, i + r.lines.length) }]; });
  adviceIn(s, raw);
  if (raw.length) { const t = s.clock.world.t; s.laid = laidAfter(s.laid, raw, t, shipsTime(t).slice(0, 5), (order) => placed(s, order)); }
  // One told in a step whose lines are still to be handed out waits for them.
  s.marked = s.pending.length ? s.marked.filter((r) => placeIn(raw, r.lines) === null) : [];
  return out;
}

/** The day done in the career: what is left of it. */
export const OWN_LETTER = "(The level is over: the day is done. Quit to go below: your letter to Admiral Sir Edmund Carrow is still to write.)";

/** The session hears the clock's events and steps. */
function attach(s: Session, clock: Clock): void {
  clock.onEvent = (e) => onEvent(s, e);
  clock.onStep = (w, events) => onStep(s, w, events);
}

function onEvent(s: Session, e: GameEvent): void {
  if (e.type === "TurnTaken") { s.pending.push(...s.inTurnSaid ?? []); delete s.inTurnSaid; return; }
  if (e.type === "NextAdvised" && s.nexting) return; // he has done it already
  if (e.type === "Inquiry") s.lastAsked = { role: e.data!.role as Speaker, nature: String(e.data!.nature), t: e.t };
  const text = describeEvent(e, s.clock.world);
  // The false lights over (the-false-lights.md): what the moon shows, or how she was taken, is the night's last page.
  if (e.type === "FleetNight" && e.data?.what === "ended") {
    s.pending.push("", ...ending(s, "The night is over", [text ?? ""]), "", `(The level is over${e.data.why === "taken" ? ": the Pelican is taken" : ""}. Quit to leave it.)`);
    s.dayEnded = true;
    pause(s.clock);
    return;
  }
  // A harbour looked into, and the captain satisfied (the-captain-aloft.md).
  if (e.type === "LookEnded") {
    s.pending.push("", ...ending(s, s.clock.world.look!.lost ? `The loss of the ${ours(s.clock.world).ship.name}` : "The look is over", lookReport(s.clock.world)), "", s.inCareer ? `(The look is over. Quit to go ${s.clock.world.look!.lost ? "on" : "back to the chart"}.)` : "(The level is over. Quit to leave it.)");
    s.dayEnded = true;
    pause(s.clock);
    return;
  }
  if (e.type === "ShutIn" && e.data?.what === "lost") { s.pending.push(...shipLost(s, e.data.how as "filled" | "daylight")); return; }
  if (text) {
    const line = `[${shipsTime(e.t).slice(0, 5)}] ${text}`;
    // What M. de Kergoat has to tell is laid before him, with the picture of him at the head of it (docs/design/night-pictures.md).
    s.pending.push(...(e.type === "FerryStory" && e.data?.what === "kergoat" ? kergoatPaper(s, line) : [line]));
  }
  if (e.type === "BoatAfloat") s.pending.push(...doneAfloat(s.clock.world, e).map((l) => `[${shipsTime(e.t).slice(0, 5)}] ${l}`));
  // A ship boarded, however it came out (boarding.ts).
  if (e.type === "DeckFight" && e.data?.what === "ended" && !s.clock.world.picket) {
    // In a lesson the last page is the lesson's own, if she is taken (`lessonDone`); if not, he may begin again.
    if (s.learn?.lesson) {
      if (!["carried", "struck"].includes(String(e.data.how))) { s.pending.push("", ...ending(s, "It is over", boardingReport(s.clock.world), [AGAIN, LESSONS_ALL]), "", "(“Begin again” takes it from the beginning.)"); pause(s.clock); }
      return;
    }
    s.pending.push("", ...ending(s, "It is over", boardingReport(s.clock.world)), "", "(The level is over. Quit to leave it.)");
    s.dayEnded = true;
    pause(s.clock);
    return;
  }
  // The corvette that ran ahead of her fleet (picket-watch.ts): the fight is not the end of it.
  if (e.type === "Picket" && e.data?.what === "over") {
    s.pending.push("", ...ending(s, "The day is over", picketReport(s.clock.world), [...(onward(s) ? [{ words: "Go on", line: "go on" }] : []), { words: "The morning again", line: "again" }, LEAVE], picketPicture(s.clock.world)), "", onward(s) ? "(Go on, to what you do about it. Again begins the morning afresh; quit leaves it.)" : "(The level is over. Again begins the morning afresh; quit leaves it.)");
    s.dayEnded = true;
    pause(s.clock);
    return;
  }
  if (e.type === "ConvoyEnded" && !s.clock.world.picket) {
    // The day over, however it ended, nothing more happens (T79, the agent's UAT: her people went on bending a new
    // main course with the sloop taken; T83: the escorts went on firing into her an hour after the fog).
    const w = s.clock.world;
    // The anchorage's stranger (anchoring.md, Decided here 20): no first command's report, and her end in its words.
    if (w.sortie) s.pending.push("", ...ending(s, "The day is over", meetingReport(w)), "", "(The level is over. Quit to leave it.)");
    else if (w.convoy?.stranger) {
      // The gale blown out (J6): the master and the first lieutenant say so before the day closes.
      if (e.data?.how === "blown-over") s.pending.push(...blownOverWords(w).map((x) => `[${shipsTime(e.t).slice(0, 5)}] ${x}`));
      s.pending.push("", ...ending(s, "The level is over", [`(The level is over: ${strangerEndWords(w)}. Quit to leave it.)`]));
    }
    // In the career he writes the letter himself, below, once the level is left (T200, W4).
    else if (s.ownLetter && e.data?.how !== "taken") s.pending.push("", ...ending(s, "The day is done", [firstCommandReport(w)[0]!, "", OWN_LETTER]));
    else s.pending.push("", ...ending(s, "The day is done", firstCommandReport(w)), "", `(The level is over: ${e.data?.how === "taken" ? "the sloop is taken" : "the day is done"}. Quit to leave it.)`);
    s.dayEnded = true;
    pause(s.clock);
  }
  if (e.type === "ServiceEnded" && e.data?.how === "refused") {
    // The landing left for another night (T178 part 2): nothing more happens tonight.
    const last = !!e.data.last, taking = s.clock.world.service?.how === "take-off";
    s.pending.push("", ...ending(s, "The night is over", [...lastOfNight(s.clock.world), last ? `(The night is over, and the landing is given up${oneNight(s.clock.world) ? ": the service has failed" : ""}. Quit to leave it.)` : `(The night is over: ${taking ? "the passengers are left" : "the landing is left"} for tomorrow. Quit to leave it.)`]));
    if (s.clock.world.channel) s.clock.world.channel.over = true; // or the page still asked him to bring her to the entry
    s.dayEnded = true;
    pause(s.clock);
  }
  // Daybreak with the work not done and the ship fast ashore: the night ends there (T218; it ran on for ever). In the pilot's channel shut-in.ts ends it.
  if (e.type === "ServiceEnded" && ["not-landed", "boat-out", "left-ashore"].includes(String(e.data?.how)) && nightAground(s.clock.world) && !s.clock.world.channel) s.pending.push(...nightOver(s));
  // The night's work done (T226, the user: "the mission should be completed basically?"): said, with what is left to do.
  if (e.type === "ServiceEnded" && ["landed", "taken-off"].includes(String(e.data?.how))) s.pending.push("", workDone(s.clock.world, s.inCareer));
  if (e.type === "RaidEnded") {
    // The raid level over (batteries.md, model 10): the letter to the admiral, and nothing more happens.
    const w = s.clock.world;
    s.pending.push("", ...ending(s, "The raid is over", raidLetter(w)), "", `(The raid is over: ${raidEndWords(w)}. Quit to leave it.)`);
    s.dayEnded = true;
    pause(s.clock);
  }
  if (e.type === "DayEnded") s.pending.push(`[${shipsTime(e.t).slice(0, 5)}] Master: The rendezvous, sir. We're come to the end of the day.`, ...closeOfDay(s));
}

/**
 * The day ended by the captain's word, not by the step (T109's yes, T132's yes, order and quit): said and the level
 * closed, then the watchers (the career's save, the week's) told, as the step would have.
 */
function endTheDayNow(s: Session, ended: GameEvent | null): void {
  if (!ended) return;
  onEvent(s, ended);
  onStep(s, s.clock.world, [ended]);
}

function onStep(s: Session, w: World, events: GameEvent[]): void {
  if (s.runner?.length) carryUp(s, w);
  if (w.inTurn) takeTurns(s, w, events);
  for (const watch of s.observers) watch(w, events);
  if (s.journal) journalStep(s.journal, w, events);
  if (s.desk) poll(s.desk, w); // a decision raised in this step is sent at once
  if (s.officerDesk) pollOfficers(s.officerDesk, w);
  if (s.trace) {
    const sh = ours(w).ship, tel = ours(w).tel!;
    s.trace.rows.push([w.t, sh.x, sh.y, sh.heading, sh.u, sh.v, sh.r, sh.rudder, sh.heel, tel.awa, tel.aws, tel.twa, tel.tws, tel.drive, tel.side]
      .map((n) => Number(n.toFixed(4))).join(","));
    if (s.trace.rows.length >= 500) flushTrace(s.trace);
  }
  if (s.compressing && w.t - s.lastReportT >= PROGRESS_EVERY) {
    const v = perceive(w);
    // Below, the cabin sees nothing of her way: no running report (the landing at the chart).
    // Lying at anchor or on the ground she lies as she lay, and it is not said again each quarter of an hour of a night.
    const said = progressReport(v, s.lastReport), still = v.pointOfSail === AT_ANCHOR || v.pointOfSail === AGROUND ? said.replace(/^[^:]*:\d\d[^:]*: /, "") : undefined;
    if (seesOut(w) && (still === undefined || still !== s.liesStill)) s.pending.push(said);
    if (seesOut(w)) s.liesStill = still;
    s.lastReport = v;
    s.lastReportT = w.t;
  }
}

/**
 * The orders from the cockpit that reach the deck in this step (W3): carried out as the captain gave them, without
 * being understood or logged again (the log has the line as he gave it, and a replay sends it up again). An order of
 * the ship's own holds the first lieutenant's fighting; a question, or handing him the fight, does not.
 */
function carryUp(s: Session, w: World): void {
  const due = s.runner!.filter((o) => w.t >= o.due - 1e-9);
  if (!due.length) return;
  s.runner = s.runner!.filter((o) => !due.includes(o));
  for (const o of due) {
    if (o.reply.kind === "directive" && holdsTheFight(o.reply.directive)) holdLieutenant(w);
    // What is waiting to be told keeps its place: carrying out an order gives back all that waits, and would put this order's words before the last one's.
    const waiting = s.pending;
    s.pending = [];
    const out = carriedOut(s, () => run(s, o.line, o.reply, false) as string[]);
    const at = `[${shipsTime(w.t).slice(0, 5)}]`;
    s.pending.unshift(...waiting, `${at} ${spoken("first-lieutenant", `Your order, sir: ${o.line}${/[.?!]$/.test(o.line) ? "" : "."}`)}`, ...out.map((x) => (/^\[\d/.test(x) ? x : `${at} ${x}`)));
  }
  if (s.clock.autoPause !== "off") pause(s.clock);
}

/** An order carried out by the game, and not logged again: the log has the line it comes of, and a replay comes to it in the same way. */
function carriedOut(s: Session, does: () => string[]): string[] {
  const kept = s.history.length, { record, landsman, held, carrying } = s;
  s.carrying = true;
  s.record = null;
  try { return does(); } finally {
    s.carrying = carrying ?? false;
    s.record = record;
    s.landsman = landsman;
    s.held = held;
    s.history.length = kept;
  }
}

/** What was ordered to be done after something else (in-turn.ts), looked at after each step: put in hand when that is done, or said not to have been. */
function takeTurns(s: Session, w: World, events: GameEvent[]): void {
  if (s.dayEnded) { delete w.inTurn; return; }
  const waiting = s.pending, { paused, interrupt } = s.clock, open = w.officers.inquiry;
  s.pending = [];
  const said = goOnInTurn(s, w, events), at = `[${shipsTime(w.t).slice(0, 5)}]`, lines = [...s.pending, ...said].map((x) => (/^\[\d/.test(x) ? x : `${at} ${x}`));
  s.pending = waiting;
  s.clock.paused = paused;
  s.clock.interrupt = interrupt;
  // He is asked something of it that will not wait.
  const asks = w.officers.inquiry;
  const stops = !!asks && asks !== open && questionCannotWait(asks.kind);
  // Told after what the step itself had to tell: that what went before is done.
  if (lines.length || stops) { s.inTurnSaid = lines; events.push({ t: w.t, type: "TurnTaken", significance: stops ? 3 : 0, data: {} }); }
}

/** All that can be put in hand now of what was ordered to follow, and what is said of it. */
function goOnInTurn(s: Session, w: World, events: readonly GameEvent[]): string[] {
  const out: string[] = [];
  for (let t = w.inTurn; t; t = w.inTurn) {
    const wait = waitAhead(t), how = wait ? (waitedOut(s, wait, t.until) ? "done" : "doing") : stands(w, t, events);
    if (how === "doing" || (how === "done" && w.officers.inquiry && questionCannotWait(w.officers.inquiry.kind))) return out;
    delete w.inTurn;
    if (how === "not") { out.push(notGoneOn(t)); return out; }
    const { turn, ...next } = t.rest;
    if (next.intent.kind === "wait-for" && next.then) { out.push(...waitInTurn(s, w, next.intent, next.then, turn ?? "")); continue; }
    s.takingTurn = true;
    try { out.push(...carriedOut(s, () => run(s, turn || "as ordered", { kind: "directive", directive: next }, false) as string[])); } finally { delete s.takingTurn; }
    if (s.dayEnded) delete w.inTurn;
  }
  return out;
}

/** What he has not gone on to, said plainly. */
const notGoneOn = (t: InTurn): string => spoken("officer-of-the-watch", `I've not gone on to the rest of it, sir: ${restWords(t.rest)}. Give the word if you'd have it done.`);

/** A wait in the middle of a line, come to (the time runs on as he lets it): she lies to where she is, unless she is lying already. */
function waitInTurn(s: Session, w: World, wait: Extract<Intent, { kind: "wait-for" }>, rest: Directive, words: string): string[] {
  const v = ours(w), look = isThing(wait.what) ? waitLook(w, wait.what) : null;
  if (isThing(wait.what) && look?.is === "not") return [thingNot(w, wait.what, look), notGoneOn({ first: [wait], rest, base: w.nextOrderId })];
  const hour = wait.what === "hour" ? secondsUntil(w.t, wait.at ?? "") : null, until = look?.is === "coming" ? look.at : hour !== null ? w.t + hour : undefined;
  w.inTurn = { first: [wait], rest, base: w.nextOrderId, ...(until !== undefined ? { until } : {}) };
  if (look?.is === "here" || waitedOut(s, wait, until)) { w.inTurn.until = w.t; return []; }
  const out = [spoken("officer-of-the-watch", `We're to ${words} now, sir, and then ${restWords(rest)}.`)];
  out.push(...liesTo(w, wait.what));
  return out;
}

/** An order of his own for the ship while something waits to follow the last: that is not gone on to. The thing itself, ordered now, is only sooner. */
function overtakes(w: World, d: Directive): string[] {
  const t = w.inTurn, sooner = t && !t.rest.then && !d.then && JSON.stringify(d.intent) === JSON.stringify(t.rest.intent);
  let helm = false;
  for (let x: Directive | undefined = d; x; x = x.then) helm ||= x.turn !== undefined || takesHer(x.intent);
  if (!t || (!sooner && !helm)) return [];
  delete w.inTurn;
  return sooner ? [] : [notGoneOn(t)];
}

/** Every step of an order but a question and "fight her as you see fit" is the captain's own fight. */
function holdsTheFight(d: Directive): boolean {
  for (let x: Directive | undefined = d; x; x = x.then) if (x.intent.kind !== "ask" && x.intent.kind !== "discretion") return true;
  return false;
}

function flushTrace(trace: Trace): void {
  if (trace.rows.length) appendFileSync(trace.file, trace.rows.join("\n") + "\n");
  trace.rows = [];
}

function drain(s: Session, extra: string[] = []): string[] {
  const out = [...s.pending, ...extra];
  s.pending = [];
  s.heard = inquiryKey(s.clock.world.officers.inquiry);
  return out;
}

/** One question put to the captain, told from another, or from the same asked again. */
export const inquiryKey = (q: Inquiry | null): string | null => (q ? `${q.kind}|${q.matter}|${q.at}` : null);

/** Whether there is no first lieutenant on deck to speak: he leads a party ashore (the T90 UAT), or the career has lost him. */
const noFirstLieutenant = (world: World): boolean => firstLieutenantAway(world) || (!!world.peopleChanged && !!world.people && !world.people.some((p) => p.role === "first-lieutenant"));
/** Who puts what stands open: the officer of the watch, in the first lieutenant's place. */
export const standInAlert = (world: World, who: string): string => (who === ROLE_NAMES["first-lieutenant"] && noFirstLieutenant(world) ? ROLE_NAMES["officer-of-the-watch"] : who);
/** With no first lieutenant on deck, the officer of the watch answers in his place. */
function standIn(world: World, lines: string[]): string[] {
  if (!noFirstLieutenant(world)) return lines;
  return lines.map((l) => l.replace(/^((?:\[\d\d:\d\d\] )?(?:⚑ )?)First lieutenant: /, "$1Officer of the watch: "));
}

/** Advance real time by `wallSeconds` (call from a timer). */
export function tick(s: Session, wallSeconds: number): string[] {
  const raw = ticked(s, wallSeconds);
  return handedOut(s, raw, namedAll(s.naming, standIn(s.clock.world, raw)));
}

function ticked(s: Session, wallSeconds: number): string[] {
  if (s.inFlight > 0) return drain(s); // the captain's order is being understood: time stands still
  if (s.clock.world.council) return drain(s); // the raid's council sits: time stands still
  if (s.clock.waiting?.()) { const alert = s.desk ? waitingAlert(s.desk, s.clock.world) : null; return drain(s, alert ? [alert] : []); }
  if (s.resume) { const r = s.resume; s.resume = null; return compress(s, r.left, r.stopOnCompletion, r.quiet); }
  if (resting(s.learn)) resume(s.clock);
  const wasPaused = s.clock.paused;
  advance(s.clock, wallSeconds);
  const extra = !wasPaused && s.clock.paused && s.clock.interrupt && !s.dayEnded ? [interruptPrompt(s)] : [];
  // Said last, after what happened; and not at all when the officer of the watch has just asked for his orders.
  if (s.learn?.stopped) { delete s.learn.stopped; if (!extra.length) extra.push("(The clock is stopped: there is something for you to do. The book has it.)"); }
  return drain(s, extra);
}

/** The order that answers a light seen ashore, put to the captain while it waits for one. */
const ANSWER_THEM = "answer the light";

/**
 * Whether "Run on until something turns up?" still waits for its yes: not when an officer has asked or proposed something since. Left standing with the clock running, it had
 * the captain's yes to "Shall we weigh?", twice, and the ship lay in till morning (a newcomer's play, 2026-12-30).
 */
const runOnAsked = (s: Session): boolean => {
  const world = s.clock.world, since = Math.max(world.officers.inquiry?.at ?? -Infinity, world.levelOrders?.proposed?.t ?? -Infinity, s.lastAsked?.t ?? -Infinity);
  return s.askedNext && !(since > (s.askedNextAt ?? Infinity));
};

/** What the first lieutenant has proposed, if it was the last thing put to the captain, and so has his plain yes, though another officer's question is open. */
const stepHasTheYes = (s: Session): ReturnType<typeof proposedOrders> =>
  lastPut(s) ? proposedOrders(s.clock.world) : null;
const lastPut = (s: Session): boolean => !runOnAsked(s) && !s.confirming && (s.lastAsked?.t ?? -Infinity) <= (s.clock.world.levelOrders?.proposed?.t ?? -Infinity);
/** And so long as it lies before him with nobody's question open, his plain no: a yes is heard for five minutes, but what may be refused on the page is refused. */
const stepHasTheNo = (s: Session): ReturnType<typeof proposedOrders> => stepHasTheYes(s) ?? (lastPut(s) && !s.clock.world.officers.inquiry ? stillProposed(s.clock.world) : null);

/** A yes or a no said to the officer whose question is open, by his name ("yes, Mr Penhallow"; "Renouf, no"): his, whoever has spoken since. Null if it is neither. */
function saidByName(world: World, text: string): ReplyKind | null {
  const q = world.officers.inquiry, name = q && askerOf(world, q)?.toLowerCase(), parts = text.toLowerCase().replace(/[.!]+$/, "").split(/\s*,\s*/);
  if (!name || parts.length < 2) return null;
  const rest = parts.filter((x) => x !== name);
  return rest.length < parts.length ? replyOffline(rest.join(", ")) : null;
}
const askerOf = (world: World, q: Inquiry): string | undefined => world.people?.find((p) => p.role === q.role)?.short;

/** The alerts open now, the question or the call for orders first, then the dangers; a question of routine last. Reads the session; draws nothing. */
export function alertsOf(s: Session): Alert[] {
  const world = s.clock.world, o = world.officers, q = o.inquiry, out: Alert[] = [], question: Alert[] = [];
  const stopped = s.clock.paused && !!s.clock.interrupt && !s.dayEnded;
  const sits = s.dayEnded ? null : councilOpen(world);
  if (sits) out.push({ kind: "question", t: world.t, who: ROLE_NAMES["first-lieutenant"], ...sits, urgent: true });
  else if (q) {
    // The first lieutenant's proposal has the plain yes: under this question they name whose they are (2026-12-30: the master's "yes" hove up the anchor).
    const whose = stepHasTheYes(s) && q.role !== "first-lieutenant" ? askerOf(world, q) : undefined;
    question.push({
      kind: "question", t: q.at, who: q.kind === "leave-aboard" ? "M. de Kergoat" : ROLE_NAMES[q.role], text: inquiryWords(q, world),
      answers: (choiceWords(q) ?? (whose ? `yes, ${whose}; no, ${whose}` : "yes; no")).split("; "), urgent: q.nature === "danger" || q.nature === "strain" || stopped,
    });
    // A thing of routine stands after every danger, and not before (lessons-stranger.md).
    if (!specOf(q.kind).routine) out.push(...question.splice(0));
  } else if (stopped) {
    out.push({
      kind: "orders", t: s.clock.interrupt!.t, who: SPEAKER_NAMES["officer-of-the-watch"], text: "Your orders, sir?",
      answers: [...(shoreAwaitsAnswer(world) ? [ANSWER_THEM] : []), "resume", ...(objectiveInHand(world) || errandBoat(world) || runsOn(world) ? ["next"] : []), "belay"], urgent: true,
    });
  }
  // What an officer has laid before him with its orders, while the clock stands where it was said (laid.ts); a question put as one is above.
  if (s.clock.paused && !s.dayEnded && !s.quit) for (const l of s.laid) if (l.t === world.t && !(q && ROLE_NAMES[q.role] === l.who)) out.push({ kind: "choice", ...l, urgent: false });
  // The step the first lieutenant has put to him lies there till it is done or the aim has moved on, the clock running or not.
  const put = s.dayEnded || s.quit || makingFor(world) || ours(world).boats.work ? undefined : world.levelOrders?.proposed, step = put && levelStep(world)?.remind;
  if (put && step) {
    const { text, answers } = ordersPut(step, (order) => placed(s, order)), told = ordersPut(put.words, (order) => placed(s, order)).answers;
    if (answers.length && answers.join() === told.join() && !(q?.role === "first-lieutenant") && !out.some((a) => answers.every((x) => a.answers.includes(x)))) out.push({ kind: "choice", t: put.t, who: ROLE_NAMES["first-lieutenant"], text, answers, urgent: false });
  }
  // The night's work over, however it went, and the ship free to go: the way out of it is laid before him, whoever has spoken of it.
  if (s.clock.paused && !s.dayEnded && !s.quit && nightDone(world) && !guideAway(world) && (channelStage(world) ?? "offing") === "offing" && !out.some((a) => a.answers.includes("stand out to sea"))) {
    out.push({ kind: "choice", t: world.t, who: ROLE_NAMES["first-lieutenant"], text: `There's nothing more for us to do here, sir. Shall we stand out to sea${world.sky?.dark ? " before daylight" : ""}${s.inCareer ? "" : ", or leave it there"}?`, answers: ["stand out to sea", ...(s.inCareer ? [] : ["quit"])], urgent: false });
  }
  const told = new Set<string>();
  for (const f of o.findings) {
    if (f.nature !== "danger") continue;
    const matter = matterOf(f), m = o.memory[matter];
    if (!m || m.goneSince !== null || told.has(matter) || (q && q.matter === matter)) continue;
    told.add(matter);
    if (world.t - m.at > (specOf(f.kind).news ?? Infinity)) continue;
    // The pilot's "stand off" is past when it is time to stand in, though there is no water yet: it stood beside his own order to make for the entry.
    if (f.kind === "bar-water" && (f.facts.from || f.facts.early) && !tooEarly(world)) continue;
    const said = inquiryWords({ kind: f.kind, facts: f.facts, proposal: null }, world), { text, answers } = said.includes("(") ? ordersPut(said, (order) => placed(s, order)) : { text: said, answers: [] };
    // Told yes, a matter that is put only as a question has nothing more in it: it stood there with no button, as if it had not been answered.
    if (m.accepted && text.endsWith("?")) continue;
    // The order that would meet it has its button, and what is laid before him above is not put twice; nor is an earlier warning of the same man's that wants the same order.
    const same = (a: Alert) => answers.length > 0 && a.who === ROLE_NAMES[f.role] && a.kind !== "question" && a.answers.join() === answers.join();
    if (out.some((a) => a.kind === "danger" && same(a) && a.t > m.at)) continue;
    for (let i = out.length - 1; i >= 0; i--) if (same(out[i]!)) out.splice(i, 1);
    out.push({ kind: "danger", t: m.at, who: ROLE_NAMES[f.role], text, answers, urgent: true });
  }
  // What the first lieutenant asks with its order beside it may be told no, and is not put again: with the one button, there was no way to refuse it but to leave it there (a night's play, 2027-01-01).
  const asked = s.dayEnded || !stepHasTheNo(s) ? null : ordersPut(world.levelOrders!.proposed!.words, (order) => placed(s, order)).answers.join();
  const refusable = (a: Alert) => a.kind === "choice" && asked !== null && a.who === ROLE_NAMES["first-lieutenant"] && a.text.endsWith("?") && a.answers.length === 1 && a.answers[0] === asked; // two orders to choose between are an answer each
  return [...out, ...question].map((a) => ({ ...a, text: launchIs(a.text), ...(refusable(a) ? { answers: [...a.answers, "no"] } : {}), who: standInAlert(world, a.who) }));
}

/**
 * The call for orders; "next" is offered only when there is an order with a definite end to see through.
 * An officer's question asked since `before` (the question standing when lines were last handed over) and
 * spoken by him in `printed`, the lines shown with this call, is not put again: the call says only whom to
 * answer (T34). Otherwise, the call shown again or the question asked earlier, it is put in full.
 */
export const interruptPrompt = (s: Session, printed: readonly string[] = s.pending, before: string | null | undefined = s.heard) => {
  const q = s.clock.world.officers.inquiry;
  // A question offering two courses names them as the answers (T147, 4): "heave to; wait".
  const answers = q ? choiceWords(q) ?? "yes; no" : "";
  if (q?.kind === "leave-aboard" && printed.some((l) => l.includes("M. de Kergoat"))) return `⚑ Answer M. de Kergoat: ${answers}; or a new order`;
  if (q && inquiryKey(q) !== before && printed.some((l) => !l.startsWith("⚑") && speakerOf(l) === q.role)) {
    return `⚑ ${answerTo(q.role)}: ${answers}; or a new order`;
  }
  if (q) return `⚑ ${spoken(q.role, inquiryQuestion(q, s.clock.world))} (${answers}; or a new order)`;
  const w = s.clock.world;
  return `⚑ ${SPEAKER_NAMES["officer-of-the-watch"]}: Your orders, sir? (${shoreAwaitsAnswer(w) ? `${ANSWER_THEM}; ` : ""}resume${objectiveInHand(w) || errandBoat(w) || anchorInHand(w) || runsOn(w) ? " or next" : ""} to ${ridingToAnchor(ours(w)) ? "lie as we are" : "stay the course"}; belay; or a new order)`;
};


/**
 * The session's own command words (time, reports, the log), as opposed to orders to the ship.
 * The help documents every one (test/cli/help.test.ts); rates (x5) and dev mode's are apart.
 */
export const SESSION_COMMANDS = ["help", "?", "below", "chart", "erase", "directions", "study", "status", "st", "sails", "marks", "orders", "night", "course", "board", "begin", "abandon", "letters", "shiver", "spill", "fill", "back", "grapple", "boarders", "cast", "beat", "clear", "secure", "pause", "resume", "go", "carry", "continue", "sitrep", "belay",
  "next", "wait", "autopause", "record", "dev", "quit", "exit"];

/**
 * Run one command line, using only what the game understands offline (the lexicon). With a
 * stored reply (from a command log), apply that instead of parsing the line.
 */
export function execute(s: Session, line: string, reply?: Reply, answer?: ReplyKind): string[] {
  const own = !!s.learn && !s.note, t = s.clock.world.t;
  if (own) s.note = {};
  const raw = run(s, line, reply, false, answer) as string[];
  if (own) { raw.push(...learnt(s, line, t)); s.note = null; }
  return handedOut(s, raw, namedAll(s.naming, standIn(s.clock.world, raw)));
}

/**
 * A lesson begun (learning-the-ropes.md), or the book laid beside a trial: watched from now on, and its end told as it comes. `passed` is told when a lesson is done.
 */
export function learn(s: Session, lesson: Lesson | null, passed?: (id: string) => void): void {
  s.learn = learning(lesson, passed);
  s.observers.push(() => { if (lookAt(s.learn!, s.clock)) { s.pending.push(...lessonDone(s)); pause(s.clock); }
    else if (wanted(s.learn!, s.clock)) { pause(s.clock); s.learn!.stopped = true; } });
}
/** The line just taken is part of what he has shown that he can do; and it may be the last of it. */
function learnt(s: Session, line: string, t: number): string[] {
  if (!s.learn || s.quit) return [];
  hear(s.learn, line, t, s.note);
  if (!lookAt(s.learn, s.clock)) return [];
  pause(s.clock);
  return lessonDone(s);
}
/** The lines that he has ruled at the chart, as the page has them now: for a lesson in which that is a thing to be done, whether or not her clock runs. */
export function ruledLines(s: Session, legs: readonly { a: LatLon; b: LatLon }[]): void {
  if (!s.learn || s.quit) return;
  const at = (p: LatLon) => fromLatLon(s.clock.world.origin, p);
  s.learn.ruled = legs.map((l) => ({ a: at(l.a), b: at(l.b) }));
  if (lookAt(s.learn, s.clock)) { pause(s.clock); s.pending.push(...lessonDone(s)); }
}
/** The lesson's last page, with the ways on from it. */
function lessonDone(s: Session): string[] {
  const l = s.learn!.lesson!, next = after(l), w = s.clock.world;
  return ["", ...reading(s, { title: l.title, lines: (l.closing?.(w) ?? l.ending).flatMap((x, i) => (i ? ["", x] : [x])), unasked: true,
    buttons: [...(l.again?.(w) ? [AGAIN] : []), next ? { words: `Next: ${next.title}`, line: "next lesson" } : { words: "Take command", line: "take command" }, { words: "Stay and sail on", line: "sail on", shuts: true }, LESSONS_ALL] })];
}
/** A line that is said of the lesson, and not to the ship; null if it is none. */
function ofTheLesson(s: Session, line: string): string[] | null {
  const l = s.learn, said = l && lessonLine(l, line, s.meta.scenario ?? "");
  if (!l || !said) return null;
  note(s, { kind: "command" });
  if ("read" in said) { const p = pageOf(l, s.clock); return [p.amiss, p.say, p.line ? `Write: ${p.line}` : p.key ? `${p.key.words} (or write: ${p.key.line})` : undefined, p.more].filter((x): x is string => !!x); }
  if ("stay" in said) return ["(The lesson is done, and the ship is yours for as long as you like.)"];
  if ("know" in said) { l.passed?.(l.lesson!.id); const n = after(l.lesson!); s.goOn = n ? lessonLevel(n.id) : ""; }
  else s.goOn = "go" in said ? said.go : "";
  s.quit = true;
  return [];
}

/**
 * Run one command line as the captain types it: lines are taken in turn, and an order the
 * offline parser cannot place goes to the paid tiers, if the player has keys, while game time
 * stands still. The reply is kept in the command log, so a replay calls no service.
 */
export function submit(s: Session, line: string): Promise<string[]> {
  s.inFlight++;
  const done = s.line.then(async () => {
    const world = s.clock.world, t = world.t, q = world.officers.inquiry;
    s.note = s.journal || s.learn ? { ...(q ? { inquiry: { kind: q.kind, role: q.role, question: inquiryWords(q, world) } } : {}) } : null;
    try {
      const raw = await understand(s, line);
      raw.push(...learnt(s, line, t));
      const out = handedOut(s, raw, namedAll(s.naming, standIn(s.clock.world, raw)));
      writeJournal(s, line, t, out);
      return out;
    } finally {
      s.note = null;
    }
  }).finally(() => { s.inFlight--; });
  s.line = done.catch(() => undefined);
  return done;
}

/** Lines that let the time go by, or only look at how things stand. */
const LETS_TIME_BY = /^\s*(?:n|next|wait|resume|go on|carry on|pause|faster|slower|speed|time|status|orders|help|x\d+|\d+x)\b/i;

/** The body of submit: offline first, then the paid tiers. */
async function understand(s: Session, line: string): Promise<string[]> {
  // The captain's order: the first lieutenant's reminder waits again (T93). Letting the time go by is none: with nothing typed but "next 15" he held his tongue all night of the light on the beach (T284).
  if (!LETS_TIME_BY.test(line)) noteCaptain(s.clock.world);
  const apart = saidApart(s, line);
  if (apart) { const said: string[] = []; for (const l of apart) said.push(...await understand(s, l)); return eachOnce(said); }
  const first = run(s, line, undefined, true);
  if (first !== ESCALATE) return first;
  s.busy = true;
  let reply: Reply;
  let unresolved = false, failed = false;
  try {
    // A question is open: Jev reads the words as a reply to it first. An order of his own goes on to the order parser.
    const q = s.clock.world.officers.inquiry;
    if (q && s.providers!.jev?.classifyReply) {
      const reading = await interpretReply(line, inquiryWords(q, s.clock.world), s.providers!);
      if (reading.jev) note(s, { reading: { label: reading.label, p: reading.jev.probabilities[reading.jev.choice] ?? 0 } });
      if ((REPLY_KINDS as string[]).includes(reading.label)) {
        note(s, { tier: reading.tier });
        return run(s, line, undefined, false, reading.label as ReplyKind) as string[];
      }
    }
    const it = await interpret(line, contextFor(s.clock.world), s.providers!);
    reply = it.reply;
    unresolved = it.unresolved;
    note(s, {
      tier: it.tier, reply: it.reply,
      ...(it.escalated ? { escalated: it.escalated } : {}),
      ...(it.jev?.length ? { jev: it.jev.map((j) => ({ clause: j.clause, verb: j.answers.verb.choice, p: j.answers.verb.probabilities[j.answers.verb.choice] ?? 0, outcome: j.outcome.status })) } : {}),
    });
  } catch (err) {
    failed = true;
    reply = { kind: "no-order", message: `Beg pardon, sir? (The order could not be read: ${(err as Error).message})` };
  } finally {
    s.busy = false;
  }
  const out = run(s, line, reply, false) as string[];
  if (unresolved) note(s, { kind: "not-understood" });
  if (failed) note(s, { kind: "error" });
  return out;
}

/** The journal's record of the game (journal-record.ts): each event, and every game minute the vessels' state. */
function journalStep(j: NonNullable<Session["journal"]>, w: World, events: GameEvent[]): void {
  const rows = events.map((e) => JSON.stringify(eventRecord(w, e)));
  if (w.t >= (j.nextState ?? 0) - 1e-9) {
    rows.push(JSON.stringify(stateRecord(w)));
    j.nextState = w.t + STATE_EVERY;
  }
  if (rows.length) appendFileSync(j.file, rows.join("\n") + "\n");
}

/** One row of the parse journal for a line the captain typed (none for a blank line). */
function writeJournal(s: Session, line: string, t: number, out: string[]): void {
  if (!s.journal || !s.note || !line.trim()) return;
  const n = s.note;
  const row: JournalRow = {
    v: 1, wall: new Date(s.journal.now()).toISOString(), t, scenario: s.meta.scenario, seed: s.meta.seed,
    line: line.trim(), kind: n.kind ?? "command", tier: n.tier ?? null,
    ...(n.inquiry ? { inquiry: n.inquiry } : {}), ...(n.answer ? { answer: n.answer } : {}), ...(n.reading ? { reading: n.reading } : {}),
    ...(n.jev ? { jev: n.jev } : {}), ...(n.escalated ? { escalated: n.escalated } : {}), ...(n.reply ? { reply: n.reply } : {}),
    ...(n.corrected ? { corrected: n.corrected } : {}),
    ...(n.landsman ? { landsman: n.landsman } : {}),
    out,
  };
  appendFileSync(s.journal.file, JSON.stringify(row) + "\n");
}

const ESCALATE = Symbol("escalate");
// Not "n": a bare N is north at sea, whatever question is open (T162).
/** The night's work done, and the captain asked whether to stand out to sea: what his no to it is kept as (level-orders.ts, `refused`). */
const OUT_OF_IT = "stand out";
const YES_NO = ["yes", "y", "no"];
/** A yes, or a no, to "Beg pardon, sir: cease firing?" (T148). */
const CONFIRM_YES = /^(?:yes|y|aye|aye aye|yes sir|aye sir|aye aye sir|make it so|carry on|do so|that's it|that is it|so i did|i did)[.!]*$/i;
const BARE_REPLY = /^(?:yes|no)(?:,? (?:sir|please|thank you))*[.!]*$/i;
const CONFIRM_NO = /^(?:no|no sir|belay that|never mind|not that|nothing of the kind)[.!]*$/i;
/** A yes or no this long after a question that lapsed (s) is taken for its answer. */
const LAPSED_S = 300;

/**
 * Does the game place this line as it stands, offline: a command, a deck order, an answer to the
 * officer's open question, or an order the lexicon reads whole? (A question back does not count:
 * "match her spead" asks which vessel, and "match her speed" is an order.)
 */
function placed(s: Session, text: string): boolean {
  const world = s.clock.world, lower = text.toLowerCase();
  const [cmd, ...rest] = lower.split(" ");
  if (!cmd) return true;
  if ((cmd === "record" && !s.players) || ((cmd === "quit" || cmd === "exit") && !rest.length)) return true;
  if (s.askedBelay && readBelayAnswer(text, s.askedBelay)) return true;
  if (s.askedHoistIn && replyOffline(text)) return true;
  if (s.dayEnded) return true; // the day's end reads its own few words
  if (world.officers.inquiry && (replyOffline(text) || saidOver(inquiryWords(world.officers.inquiry, world), text))) return true;
  if (isSpeakFreely(text) || isCommand(s, cmd, rest, text.slice(cmd.length).trim(), runOnAsked(s))) return true;
  const it = interpretOffline(text, contextFor(world));
  // A vessel named that none answers to (T60) is not placed: a slip in her name is put right before he says he knows no such vessel.
  return !it.unresolved && it.reply.kind === "directive" && !namesUnknown(it.reply.directive);
}

/** An order that names a vessel none in sight answers to, kept in the captain's words (T60). */
function namesUnknown(d: Directive | undefined): boolean {
  for (; d; d = d.then) if (d.intent.kind === "boat" && d.intent.named !== undefined) return true;
  return false;
}

/** The words the game knows, here and now: the lexicon's, the deck orders', the session's, and the names in sight. */
function knownWords(s: Session): Set<string> {
  const ctx = contextFor(s.clock.world);
  const names = [...ctx.presets, ...ctx.marks.flatMap((m) => [m.name, ...(m.aliases ?? [])])].flatMap((n) => n.toLowerCase().split(/[^a-z]+/));
  return new Set([...lexiconWords(), ...SESSION_COMMANDS, ...VALUE_WORDS, ...names, "tomorrow", "save", "noted", "silence", "speak", "freely", "motions"]);
}

/**
 * Slips of the pen (alongside-by-hand.md, A7): a line the game cannot place as typed, which it can
 * place with its slips put right, is taken as corrected. The acknowledgement names the order as he
 * took it; the journal keeps the correction.
 */
function slipsPutRight(s: Session, line: string): string {
  const text = line.trim().replace(/\s+/g, " ");
  if (!text || placed(s, text)) return line;
  const fixed = correctSlips(text, knownWords(s));
  if (!fixed || !placed(s, fixed.text)) return line;
  note(s, { corrected: fixed.fixes });
  return fixed.text;
}

/**
 * The line after a question the clock was stopped for (T115): if it asked again (belay which, "Beg pardon", how far,
 * next what), the clock stays stopped for that; if it stopped the clock itself, an officer's question is open, or the
 * day is over, it stays stopped; otherwise the question is dropped and the clock goes on.
 */
function goOnAfterQuestion(s: Session, typed: string): void {
  if (!s.clock.paused) return;
  if (s.askedBelay || s.clarified !== undefined || s.askedHowFar || runOnAsked(s)) { s.held = true; return; }
  if (CLOCK(typed).trim().toLowerCase().split(/\s+/)[0] === "pause" || s.clock.world.officers.inquiry || s.dayEnded || s.quit) return;
  resume(s.clock);
}

/**
 * The game's prompt: it says when the clock is stopped (T115, the user's UAT: nothing showed it), and with ⚑ that an
 * officer's question is open, asked with the clock running on.
 */
export function promptFor(s: Session): string {
  return `captain${s.clock.world.officers.inquiry ? " ⚑" : ""}${s.clock.paused ? " (stopped)" : ""}> `;
}

/** The bracketed order in an officer's last answer, if there was but one and it can be given: what "do that then" means (captain-said.ts). */
function adviceIn(s: Session, raw: readonly string[]): void {
  const t = s.clock.world.t;
  for (const l of raw) {
    // The prompt of a stopped clock advises nothing: "do as he says" was "belay" (played on the page, 2026-12-29).
    if (/Your orders, sir\?/.test(l)) continue;
    const who = speakerOf(l), { answers } = who && l.includes("(") ? ordersPut(l, (order) => placed(s, order)) : { answers: [] as string[] };
    if (who && answers.length === 1 && !/^(?:resume|next|pause|help)\b/.test(answers[0]!)) s.advised = { order: answers[0]!, who, t };
  }
}

/**
 * The line as the orders in it (captain-said.ts): "do that then" is the order just advised, or a yes where an officer waits for one; "yes, and steer northwest"
 * is the yes and the order after it, where the order was dropped without a word (docs/review/mission-2-rehearsal.md). Null for any other line.
 */
function saidApart(s: Session, line: string): string[] | null {
  const world = s.clock.world, q = world.officers.inquiry;
  if (s.askedBelay || s.askedHoistIn || s.confirming || world.council || s.dayEnded) return null;
  const his = asPilotSays(s, line);
  if (his) return his.word.now === "order" ? [his.word.order, ...(his.rest ? [his.rest] : [])] : his.rest ? [line.slice(0, line.length - his.rest.length).replace(/[\s,.;!]+(?:and|then|but)?\s*$/i, ""), his.rest] : null;
  if (NOW_ALONE.test(line) && (sailWaits(world) || q?.kind === "line-first")) return null; // said of the sail that waits (runLine), and of no advice
  // "Is there still daylight enough for it? If so, in we go": the question is answered, and the order given if there is.
  const so = q ? null : ifLight(line);
  if (so && placed(s, so.ask) && placed(s, so.order)) return lightEnough(world) ? [so.ask, so.order] : [so.ask];
  const proposed = q || runOnAsked(s) ? null : proposedOrders(world);
  const asked = q ? inquiryWords(q, world) : proposed ? world.levelOrders!.proposed!.words : null;
  if (asked !== null) {
    if (replyOffline(line) || (q && (choiceAnswer(q, line) || saidOver(asked, line)))) return null;
    if (doesThat(line)) return ["yes"];
    const rest = afterYes(line, asked, (l) => placed(s, l));
    // With Jev to read it, an answer to a question goes to him whole; without him the yes or the no is taken, and the rest read by itself (T284: "yes, give him the men").
    const alone = proposed || !s.providers?.jev;
    return rest === null ? yesThen(line) ?? (alone ? yesAndMore(line) ?? noAndMore(line) : null) : rest ? ["yes", rest] : ["yes"];
  }
  const a = s.advised, does = a && world.t - a.t <= ADVICE_HOLDS ? doesThatAnd(line) : null;
  if (does && (does.who === "any" || does.who === a!.who)) return [a!.order, ...(does.rest ? [does.rest] : [])];
  // Nothing advised lately, and one thing laid before him yet among the alerts, with its orders: that, and the first of them ("do as he says, Mr Penhallow", 2026-12-29).
  const laid = !does && doesThatAnd(line), put = laid ? alertsOf(s).filter((x) => x.answers.length && x.kind !== "orders" && (laid.who === "any" || x.who === SPEAKER_NAMES[laid.who])) : [];
  if (laid && new Set(put.map((x) => x.answers[0])).size === 1) return [put[0]!.answers[0]!, ...(laid.rest ? [laid.rest] : [])];
  const reads = (l: string) => placed(s, l);
  return askedApart(line, reads) ?? (reads(line) ? null : courseThen(line, reads));
}
/**
 * "Do as the pilot says" (T284): the course he called by the marks, though he puts no order in brackets; and "do that" said of it, with nothing advised since. Null for any other line, or
 * when what he said last was advice with its order in it.
 */
function asPilotSays(s: Session, line: string): { word: PilotsWord; rest: string } | null {
  const world = s.clock.world, does = world.channel && world.pilot ? doesThatAnd(line) : null, called = world.pilot?.called, a = s.advised, q = world.officers.inquiry;
  if (!does || (does.who !== "pilot" && does.who !== "any") || (q && (does.who === "any" || q.role === "pilot"))) return null;
  const since = called && world.t - called.t <= ADVICE_HOLDS && called.t >= (a?.t ?? -Infinity);
  if (a && world.t - a.t <= ADVICE_HOLDS && !since && (does.who === "any" || a.who === "pilot")) return null;
  if (does.who === "any" && !since) return null;
  const word = pilotsWord(world);
  return word.now === "none" && does.who === "any" ? null : { word, rest: does.rest };
}
/** He has no course from the pilot to put her on: said, and none of his own put in its place. */
function pilotSaidWords(world: World, w: Exclude<PilotsWord, { now: "order" }>): string {
  if (w.now === "steered") return `She's steered so already, sir, as he called for: ${w.order.replace(/^steer /, "")}.`;
  if (w.now === "none") return "He has called for no course yet, sir.";
  if (w.now === "dark") return "He can't see his marks now, sir, to call for anything by them.";
  return `The last he called for was ${w.order.replace(/^steer /, "")}, sir, at ${aboutTimeWords(w.at)}, and she's not where she was then. I'd not put her on it now without his word.${marksSeen(world) ? " (how do the marks stand?)" : ""}`;
}
/** Advice given this long ago (s) is what "do that" means yet. */
const ADVICE_HOLDS = 300;

/** Two questions with one answer have it once. */
const eachOnce = (said: string[]): string[] => said.filter((l, i, all) => !l || all.indexOf(l) === i);

/** One line, answered in the sea's words where the captain used a landsman's (T108, words-aboard.md). */
function run(s: Session, typed: string, given: Reply | undefined, escalate: boolean, answered?: ReplyKind): string[] | typeof ESCALATE {
  const apart = !given && !answered && !escalate ? saidApart(s, typed) : null;
  if (apart) return eachOnce(apart.flatMap((l) => run(s, l, undefined, false) as string[]));
  s.landsman = null;
  const held = s.held;
  s.held = false;
  s.lettingGo = held && !s.clock.world.officers.inquiry;
  const out = runLine(s, typed, given, escalate, answered);
  delete s.lettingGo;
  if (out === ESCALATE) { s.held = held; return out; }
  // Any officer's answer that ends asking which ("Bear on which vessel, sir?"): the next line may name one (T158, 3).
  const last = out.at(-1);
  if (s.clarified === undefined && last && !last.startsWith("(") && CHOICE_ASKED.test(last)) s.clarified = typed.trim();
  if (held) goOnAfterQuestion(s, typed);
  // Read by Jev or the model: the landsman's words found in the line, for the officer's word of them (no sea line to name).
  if (!s.landsman && given?.kind === "directive") {
    const found = seaLine(normalise(typed).text);
    if (found) s.landsman = { words: found.used.map((u) => u.id) };
  }
  const l = s.landsman;
  s.landsman = null;
  if (!l?.words.length) return out;
  note(s, { landsman: l.words });
  // The officer's question is only his question: the word of it comes with the order he is given.
  return l.asked ? out : inSeaWords(s, out, l);
}

/** An order with "now" in it; and "now" by itself, or the like, said of what an officer has put off. */
const AT_ONCE = "(?:right |just )?(?:now|at once|immediately|instantly|right away|straight ?away|directly|this (?:minute|instant|moment|second))";
const NOW_IN = new RegExp(`\\b${AT_ONCE}[.!]*$`, "i");
const NOW_ALONE = new RegExp(`^(?:(?:no|yes|mr \\w+|penhallow|master)[,.!]? )*(?:(?:i (?:said|mean|meant|want (?:it|them)|want the sails?)|(?:do|set|make) (?:it|them|that|so|the sails?|sail)|give me (?:the )?sails?) )?${AT_ONCE}[.!]*$|^(?:don't|do not|no need to|never) (?:you )?wait\\b[^,;]*$`, "i");
const SAIL_NOW = {
  now: "Aye aye, sir: I'm setting the sail now. She'll fall off to leeward before she gathers way.",
  anchor: "Aye aye, sir: I'll set the sail as soon as the anchor's up, then, and not wait for the line.",
};

/** "Stop the clock", "start the clock": the game's own controls, in the words that are first thought of (T284). */
const CLOCK = (typed: string): string => { if (/^\s*un-?pause\s*[.!]*\s*$/i.test(typed)) return "resume"; const m = /^\s*(?:(stop|pause|hold|freeze)|(start|resume|restart|run|unpause)) (?:the )?(?:clock|time|game)\s*[.!]*\s*$/i.exec(typed); return m ? (m[1] ? "pause" : "resume") : typed; };

function runLine(s: Session, said: string, given: Reply | undefined, escalate: boolean, answered?: ReplyKind): string[] | typeof ESCALATE {
  const typed = CLOCK(said), line = given === undefined && answered === undefined ? slipsPutRight(s, typed) : typed;
  // Asked to leave him alone, or to call him if there is anything: time runs on till there is (left-alone.ts).
  const peace = given === undefined && answered === undefined ? leftAlone(line) : null;
  // The clock is to run in any case: he goes below as it does.
  if (peace?.below && stationOf(s.clock.world).at !== "below") goTo(s.clock.world, "below");
  if (peace) return [spoken("officer-of-the-watch", "Aye aye, sir. You'll be called if there's need."), ...execute(s, peace.say)];
  const text = line.trim().replace(/\s+/g, " ");
  const lower = text.toLowerCase();
  const world = s.clock.world;
  const [cmd, ...rest] = lower.split(" ");
  const arg = text.slice(cmd ? cmd.length : 0).trim();
  const alone = rest.length === 0;

  try {
    if (!cmd) return [];
    const lesson = given === undefined && answered === undefined ? ofTheLesson(s, text) : null;
    if (lesson) return lesson;
    const his = given === undefined && answered === undefined ? asPilotSays(s, text) : null;
    if (his && his.word.now !== "order") { note(s, { kind: "question" }); return [spoken("master", pilotSaidWords(world, his.word))]; }
    // "Now": the sail he has ordered, which the master would put off till she is up to the line (to-the-line.ts), or asks to.
    if (NOW_ALONE.test(text)) {
      if (world.officers.inquiry?.kind === "line-first") return runLine(s, "no", undefined, escalate);
      if (sailWaits(world)) { resume(s.clock); return drain(s, [spoken("master", SAIL_NOW[sailNow(world)])]); }
    }
    // A question about "next" is answered by the very next line, or dropped.
    const asked = runOnAsked(s);
    s.askedNext = false;
    // So is "Belay which, sir?": the thing named, "the last" or "all". Any other line closes it.
    const belayAsked = s.askedBelay;
    s.askedBelay = null;
    const which = belayAsked && readBelayAnswer(text, belayAsked);
    if (which) {
      const entry: CommandEntry = { t: world.t, line: text };
      s.history.push(entry);
      if (s.record) appendFileSync(s.record, JSON.stringify(entry) + "\n");
      note(s, { kind: "belay" });
      return belayLine(s, which);
    }
    // So is "Shall I hoist her in?" after a boat belayed in the water (T113): yes hoists her in; any other answer leaves her.
    const hoistAsked = s.askedHoistIn;
    s.askedHoistIn = null;
    const hoistReply = hoistAsked ? replyOffline(text) : null;
    if (hoistAsked && hoistReply) {
      const entry: CommandEntry = { t: world.t, line: text };
      s.history.push(entry);
      if (s.record) appendFileSync(s.record, JSON.stringify(entry) + "\n");
      note(s, { kind: "answer", answer: hoistReply, tier: "lexicon" });
      if (hoistReply !== "yes") return [spoken("first-lieutenant", "Very good, sir: she lies alongside.")];
      s.beforeLastOrder = belayMarks(world);
      return drain(s, carryOutDeck(world, { kind: "hoist", way: "in", boat: hoistAsked }));
    }
    // So is "We'll leave the battery for tonight, then, sir?": yes is the order to stand out given again, and no goes on with it (the user, 2027-01-01: "a yes ends it").
    const leaveAsked = s.askedLeave !== undefined && !((world.officers.inquiry?.at ?? -Infinity) > s.askedLeave) ? replyOffline(text) : null;
    delete s.askedLeave;
    if (leaveAsked === "yes" || leaveAsked === "no") {
      const entry: CommandEntry = { t: world.t, line: text };
      s.history.push(entry);
      if (s.record) appendFileSync(s.record, JSON.stringify(entry) + "\n");
      note(s, { kind: "answer", answer: leaveAsked, tier: "lexicon" });
      if (leaveAsked === "yes") return carriedOut(s, () => runLine(s, "stand out to sea", undefined, false) as string[]);
      delete s.raidLeft; delete s.boatLeft;
      return [spoken("first-lieutenant", "Very good, sir.")];
    }
    // The raid's council (batteries.md, model 8): while it is open, every line is an answer to it, but for the game's
    // own help and status (T90: they were answered "Beg pardon").
    if (world.council && cmd !== "record" && cmd !== "help" && !(cmd === "status" && alone) && !((cmd === "quit" || cmd === "exit") && alone)) {
      const entry: CommandEntry = { t: world.t, line: text };
      s.history.push(entry);
      if (s.record) appendFileSync(s.record, JSON.stringify(entry) + "\n");
      note(s, { kind: "command" });
      return councilAnswer(world, text);
    }
    // On the road home with the news, a passage laid off at the chart is carried out: the chart is done with till she is there (news-flow.ts).
    const carried = world.road ? /^carry out(?: the)?(?: passage)?\s+(.+)$/i.exec(text) : null;
    if (carried) {
      note(s, { kind: "command" });
      const read = readPassage(world, carried[1]!.split(/\s+/));
      if ("refused" in read) return [read.refused];
      world.road = { news: newsNow(world), order: read.order };
      s.quit = true;
      return [];
    }
    if (world.road?.news.at.kind === "port" && /^(?:go )?(?:ashore|on shore)[.!]?$/i.test(text)) { note(s, { kind: "command" }); world.road = { news: newsNow(world), ashore: true }; s.quit = true; return []; }
    if (cmd === "record" && !s.players) { note(s, { kind: "command" }); return record(s, rest[0] === "off" ? null : arg); }
    if ((cmd === "quit" || cmd === "exit") && alone) {
      note(s, { kind: "command" });
      // The first command's day (T132): both escorts struck, quit ends it as making for the rendezvous does, the letter
      // written and the career gone on; before then it is left unfinished, and said so.
      const c = world.convoy, firstCommand = !!c && !c.stranger && !c.ended && !s.dayEnded;
      let ended: string[] = [];
      if (firstCommand && mayMakeForPort(world)) {
        s.pending.push(spoken("first-lieutenant", "Aye aye, sir: we'll make for the rendezvous, and let the rest go."));
        endTheDayNow(s, makeForPort(world));
        // Quitting already: the level's "quit to leave it" is not wanted.
        ended = drain(s).filter((l) => !/^\(The level is over: .*Quit to leave it\.\)$/.test(l));
      }
      s.quit = true;
      if (s.trace) flushTrace(s.trace);
      if (s.record) record(s, null);
      if (ended.length) return ended;
      return [spoken("first-lieutenant", "Very good, sir."), ...(firstCommand ? ["(The day is left unfinished: the career waits at it.)"] : [])];
    }
    if (s.dayEnded) return afterTheDay(s, text, cmd, rest, arg);
    // Asked whether he would be called when there is something to do, "next" says so (call-offer.ts).
    if (world.officers.inquiry?.kind === "call-offered" && alone && cmd === "next" && !answered) return runLine(s, "yes", undefined, escalate);
    // `resume` at an officer's question asks it again (the user, 2026-12-17, T95, replacing T25's rule that it was a no):
    // only a no, or an order that answers or overrides it, declines it. The question stays open, the clock as it was.
    // Under normal auto-pause a question that can wait never stopped the clock (T115), so it does not hold it stopped
    // either (nor any question with auto-pause off): resume runs on, the question open and flagged (the agent's UAT, 2026-12-19: after "Sail ho!" the spare
    // topsails were asked again at every resume, and the clock never ran).
    const holds = (k: string) => s.clock.autoPause === "aggressive" || (s.clock.autoPause === "normal" && questionCannotWait(k));
    if (world.officers.inquiry && alone && (cmd === "resume" || cmd === "go") && !answered && holds(world.officers.inquiry.kind)) {
      note(s, { kind: "command" });
      return [spoken(world.officers.inquiry.role, inquiryWords(world.officers.inquiry, world))];
    }
    // What the first lieutenant has just proposed ("Shall we send the boats?"), told in answer to "next" or of himself: a yes orders it (a newcomer's play, 2026-12-27).
    // Told after an officer's question that is still open, it is what was last put to him, and the question is put again when it is done.
    const named = given === undefined && !answered ? saidByName(world, text) : null;
    const proposal = given === undefined && !asked && !s.confirming && !answered && !named && (s.lastAsked?.t ?? -Infinity) <= (world.levelOrders?.proposed?.t ?? -Infinity) ? proposedOrders(world) : null;
    const toIt = proposal ? replyOffline(text) : null;
    if (proposal && toIt === "yes") {
      const was = world.officers.inquiry;
      delete world.levelOrders!.proposed;
      const said = runLine(s, proposal.order, undefined, false) as string[];
      const open = world.officers.inquiry;
      if (open) return open === was ? [...said, spoken(open.role, inquiryWords(open, world))] : said;
      if (!proposal.then.length) return said;
      const words = `(${proposal.then.join("; ")})`;
      world.levelOrders!.proposed = { words, t: world.t };
      return [...said, spoken("first-lieutenant", `And then, sir? ${words}`)];
    }
    if (toIt === "no" || (!proposal && given === undefined && !asked && !answered && !named && world.levelOrders?.proposed && stepHasTheNo(s) && replyOffline(text) === "no")) {
      const no = ordersPut(world.levelOrders!.proposed!.words, (order) => placed(s, order)).answers.join();
      s.laid = s.laid.filter((l) => l.answers.join() !== no); // refused, it lies there no longer
      refuseProposed(world);
      const entry: CommandEntry = { t: world.t, line: text };
      s.history.push(entry);
      if (s.record) appendFileSync(s.record, JSON.stringify(entry) + "\n");
      note(s, { kind: "answer", answer: "no", tier: "lexicon" });
      return [spoken("first-lieutenant", "Very good, sir.")];
    }
    // An officer's question is answered before the line is read as an order. A reply Jev read
    // (or the command log kept) is logged with it, so a replay needs no Jev.
    const lowered = answered ? null : lowerNow(s, text);
    if (lowered) return lowered;
    const answer = answered ?? named ?? (world.officers.inquiry ? choiceAnswer(world.officers.inquiry, text) : null)
      ?? (world.officers.inquiry && !(asked && alone && YES_NO.includes(cmd)) ? replyOffline(text) ?? (saidOver(inquiryWords(world.officers.inquiry, world), text) ? "yes" : null) : null);
    if (answer && world.officers.inquiry) {
      const entry: CommandEntry = answered ? { t: world.t, line: text, answer } : { t: world.t, line: text };
      s.history.push(entry);
      if (s.record) appendFileSync(s.record, JSON.stringify(entry) + "\n");
      note(s, { kind: "answer", answer, ...(answered ? {} : { tier: "lexicon" as const }) });
      // Asked on the way while she lies waiting for something (T218): answered, the wait goes on, unless the answer moves her.
      const waiting = s.waitingFor, helm = world.officers.inquiry.proposal;
      const called = world.officers.inquiry.kind === "call-offered" && answer === "yes";
      const said = answerOfficer(s, answer);
      if (called) return said; // the wait is begun, and goes on past a question on the way
      if (!waiting || s.dayEnded || world.officers.inquiry || (answer === "yes" && helm && !WAITS_ON.has(helm.kind))) { delete s.waitingFor; delete s.waitThen; return said; }
      return [...said, ...thenDone(s, waiting, waitFor(s, waiting, true))];
    }
    delete s.waitingFor;
    delete s.waitThen;
    // A question that lapsed before it was answered: the officer who asked says there is no need now.
    // If the matter stands yet, it is before him again, and this is his answer (heard.ts).
    const late = !world.officers.inquiry && !asked ? lapsedLately(world) : null;
    const lapsed = late ?? (s.lastAsked && !world.officers.inquiry && !asked && world.t - s.lastAsked.t <= LAPSED_S ? s.lastAsked : null);
    if (lapsed && replyOffline(text)) {
      const again = takeUpAgain(world);
      if (again === "answer") return runLine(s, text, undefined, escalate);
      const entry: CommandEntry = { t: world.t, line: text };
      s.history.push(entry);
      if (s.record) appendFileSync(s.record, JSON.stringify(entry) + "\n");
      note(s, { kind: "answer", answer: replyOffline(text)!, tier: "lexicon" });
      if (again === "asks") { pause(s.clock); return drain(s, [spoken(lapsed.role, inquiryWords(world.officers.inquiry!, world))]); }
      s.lastAsked = null;
      return drain(s, [spoken(lapsed.role, lapsed.nature === "danger" ? ours(world).ship.aground ? "It's too late for that, sir: she's ashore." : "No need now, sir: she's clear of it." : "No need now, sir: that's past.")]);
    }
    if (isSpeakFreely(text)) {
      const entry: CommandEntry = { t: world.t, line: text };
      s.history.push(entry);
      if (s.record) appendFileSync(s.record, JSON.stringify(entry) + "\n");
      speakFreely(world);
      note(s, { kind: "speak-freely", tier: "lexicon" });
      return [spoken("first-lieutenant", "Aye aye, sir.")];
    }
    // "Beg pardon, sir: cease firing?" (T148): a yes carries out the order asked about, a no lets it go; any other line forgets it.
    const confirming = given === undefined ? s.confirming : undefined;
    if (given === undefined) delete s.confirming;
    if (confirming && CONFIRM_YES.test(text.trim())) given = confirming;
    else if (confirming && CONFIRM_NO.test(text.trim())) {
      const entry: CommandEntry = { t: world.t, line: text };
      s.history.push(entry);
      if (s.record) appendFileSync(s.record, JSON.stringify(entry) + "\n");
      note(s, { kind: "answer", answer: "no", tier: "lexicon" });
      return [spoken("officer-of-the-watch", "Very good, sir.")];
    }
    // An order is understood before it is logged: one the paid tiers must read is logged with their reply.
    const command = given === undefined && isCommand(s, cmd, rest, arg, asked);
    let understood = command || given ? null : interpretOffline(text, contextFor(world));
    // The vessel he names in an order or a question is "her" a while after (the deck worker's replay, 2026-12-18).
    if (!command) noteNamed(world, text);
    // "Which vessel, sir?" answered with her name alone (T27): the order asked about, on her.
    const asked0 = s.clarified, ways = s.clarifiedWays, kinds0 = s.clarifiedKinds;
    delete s.clarified; delete s.clarifiedWays; delete s.clarifiedKinds;
    // Or by the bearing he gave (T150 item 5): the answer, whatever else the words might be read as.
    const byWay = ways ? wayAnswered(text, ways) : null;
    // A bare choice answers the question open, before anything else reads it (T158, 3: "forward guns", the answer to
    // "Which, sir?", was read afresh as shifting the chasers).
    const chosen = asked0 && !command && !byWay && !s.askedHowFar ? answerChoice(asked0, kinds0, text, contextFor(world)) : null;
    if (chosen) { understood = chosen; given = undefined; }
    if ((understood?.unresolved || byWay) && asked0) understood = completeClarified(asked0, byWay ?? text, contextFor(world)) ?? understood;
    // "How far to larboard, sir?" answered "two points" (T108): two points to larboard.
    const howFar = s.askedHowFar;
    delete s.askedHowFar;
    // "90 degrees" is as many degrees to that hand, and not the course due east that the words alone would be (mission-1-newcomer.md).
    const ran = howFar?.run && understood?.reply.kind === "directive" && !understood.reply.directive.then && understood.reply.directive.intent.kind === "keep-on";
    // Asked in yards, a number by itself is yards, and not the course it is to the helm.
    const yards = !!howFar?.run && /^\d+$/.test(normalise(text).text);
    if (howFar && (ran || yards || understood?.unresolved || /^\W*(?:about |by )?[\w -]+ (?:degrees?|deg|points?)\W*$/i.test(text) && !/^\W*(?:steer|turn|come|head|go|set)\b/i.test(text))) {
      const sea = howFar.complete(yards ? `${normalise(text).text} yards` : text), r = interpretOffline(sea, contextFor(world));
      if (!r.unresolved && r.reply.kind === "directive") understood = howFar.words.length ? { ...r, landsman: { words: howFar.words, sea: normalise(sea).text } } : r;
    }
    if (understood?.landsman) s.landsman = understood.landsman;
    // A yes or a no with nothing asked (the user's plays, 2026-12-27): said so, and nothing done; a no to a question of which is an answer, that it is neither.
    if (understood && !howFar && BARE_REPLY.test(text) && (asked0 === undefined ? understood.unresolved || understood.reply.kind === "no-order" : understood.unresolved && /^no\b/i.test(text))) {
      const entry: CommandEntry = { t: world.t, line: text };
      s.history.push(entry);
      if (s.record) appendFileSync(s.record, JSON.stringify(entry) + "\n");
      note(s, { kind: asked0 === undefined ? "no-order" : "answer", ...(asked0 === undefined ? {} : { answer: "no" as const }), tier: "lexicon" });
      return [spoken("officer-of-the-watch", asked0 === undefined ? "There's no question waiting on you, sir." : "Very good, sir.")];
    }
    // A line that begins "belay" and names nothing known is a belay still, never sent on to be asked about as something else (T113).
    const belayLead = !command && /^belay\b/i.test(text.trim());
    if (escalate && understood?.unresolved && s.providers && !belayLead) {
      // The question stays open while the line is sent up: the reply comes back to this line (T158, 2).
      if (asked0 !== undefined) { s.clarified = asked0; if (kinds0) s.clarifiedKinds = kinds0; if (ways) s.clarifiedWays = ways; }
      return ESCALATE;
    }
    // A bare "fire", with nobody to send it up to: asked which, as Jev asks (fixture fire-which).
    if (understood?.unresolved && FIRE_WORD.test(understood.text)) understood = { ...understood, unresolved: false, reply: { kind: "clarify", verb: "fire", question: "As each gun bears, sir, or a broadside, all together?" } };
    const entry: CommandEntry = given && understood === null && !command ? { t: world.t, line: text, reply: given } : { t: world.t, line: text };
    s.history.push(entry);
    if (s.record) appendFileSync(s.record, JSON.stringify(entry) + "\n");
    if (command) { note(s, { kind: readBelay(text) ? "belay" : "command" }); return sessionCommand(s, cmd, rest, arg, asked)!; }

    // An answer to "send men to the guns, or steady the people?" keeps what the first line said (T158, 2).
    const reply = keepFirstWords(given ?? understood!.reply, chosen ? undefined : asked0, kinds0, contextFor(world));
    if (understood) note(s, understood.unresolved ? { tier: null } : { tier: "lexicon", reply });
    if (belayLead && (understood?.unresolved || reply.kind === "clarify" || reply.kind === "no-order")) { note(s, { kind: "belay" }); return belayLine(s, { what: "which" }); }
    // The captain in the cockpit (--nerve, W3): the order goes up by a midshipman, and is carried out when he gets there.
    if (reply.kind === "directive" && captainDown(world) && !s.carrying) {
      (s.runner ??= []).push({ due: world.t + RUNNER_S, line: text, reply });
      note(s, { kind: "order" });
      resume(s.clock); // the midshipman takes time to reach the deck (T115)
      return [`(You send a midshipman up to the first lieutenant with the order: "${text}".)`];
    }
    // A briefed name no sail has been put to (T144): asked which, though the parser had something else to ask.
    const unmade = (reply.kind === "clarify" || reply.kind === "no-order") && !command ? unmadeNamed(world, text) : null;
    if (unmade) {
      note(s, { kind: "clarify" });
      if (understood) s.clarified = text;
      if (!ASKS.test(text)) awaitBriefed(world, briefedIn(world, text), text);
      return [spoken("officer-of-the-watch", `Which is the ${unmade}, sir? We've not made her out yet.`)];
    }
    if (reply.kind === "clarify") {
      note(s, { kind: "clarify" });
      s.clarified = reply.complete ?? text;
      if (reply.ways) s.clarifiedWays = reply.ways;
      const kinds = reply.options ?? (reply.verb ? [reply.verb] : undefined);
      if (kinds) s.clarifiedKinds = kinds;
      if (reply.confirm) s.confirming = { kind: "directive", directive: reply.confirm };
      const asked = understood?.landsman?.asked ? landsmanAsk(seaLine(understood.text)?.text ?? understood.text) : null;
      const blank = reply.blank;
      if (blank) s.askedHowFar = { complete: (answer) => blank.replace("___", answer.replace(/^\W*(?:yes|no|about|for|by|make it|say)\b[\s,]*/i, "").replace(/[.!?]+$/, "")), words: [], run: true };
      if (asked?.ask.complete) s.askedHowFar = { complete: (answer) => asked.ask.complete!(answer, asked.m), words: understood!.landsman!.words };
      // A landsman's order for the helm, with the master at it, is his to ask about (the agent's UAT, 2026-12-19).
      return [spoken(reply.by ?? (understood?.landsman?.asked && conOf(world).helm === "master") ? "master" : "officer-of-the-watch", reply.question)];
    }
    if (reply.kind === "no-order") {
      note(s, { kind: understood?.unresolved ? "not-understood" : "no-order" });
      return [spoken("officer-of-the-watch", understood?.unresolved ? notUnderstood(s, text, understood.verbs) : reply.message)];
    }
    // An order of his own is his answer to whatever was proposed; a question is not.
    if (world.levelOrders?.proposed && reply.kind === "directive" && reply.directive.intent.kind !== "ask" && reply.directive.intent.kind !== "measure") delete world.levelOrders.proposed;
    // "Bring her head to the west": at anchor or rowed it is the sweeps' work; with way on her it is a course (the user, 2026-12-31).
    if (reply.kind === "directive" && reply.directive.intent.kind === "sweeps" && typeof reply.directive.intent.turn === "number") {
      const v = ours(world);
      if (!v.crew.moored && !underSweeps(v) && !v.ship.aground && v.ship.u >= WAY_TO_COME_UP) reply.directive = { ...reply.directive, intent: { kind: "steer", course: { kind: "absolute", deg: reply.directive.intent.turn } } };
    }
    if (reply.kind === "directive") reply.directive = homeOrSea(world, reply.directive, text);
    // An order of several parts, one of them to wait for another (in-turn.ts): what is to be done first now, and the rest when that is done.
    const past = world.inTurn ? overtakes(world, reply.directive) : [];
    const { now, rest: later } = waitLeads(reply.directive) >= 0 ? { now: reply.directive, rest: null } : partTurns(reply.directive);
    if (later || past.length) {
      const base = world.nextOrderId, open = world.officers.inquiry, again = s.takingTurn;
      const said = carriedOut(s, () => runLine(s, text, { ...reply, directive: now }, false) as string[]);
      if (!later || s.dayEnded || s.quit) return [...past, ...said];
      const first: Intent[] = [];
      for (let x: Directive | undefined = now; x; x = x.then) first.push(x.intent);
      const turn: InTurn = { first, rest: later, base, ...(world.officers.inquiry && world.officers.inquiry !== open ? { asked: true as const } : {}) };
      world.inTurn = turn;
      const more = goOnInTurn(s, world, []);
      // Said once, as he gives it.
      const follows = world.inTurn === turn && !again ? [spoken("officer-of-the-watch", `When that's done, sir: ${restWords(later)}.`)] : [];
      return [...past, ...said, ...more, ...follows];
    }
    // The orders on deck are carried out at once, alongside the orders in force, and answered by those who carry them
    // out (every-order-understood.md, O3); the rest of a sequence is compiled as before.
    const there = anchoringThere(reply.directive);
    if (there) reply.directive = there.directive;
    const { acts, rest: others } = deckActs(reply.directive);
    const deckSaid: string[] = [];
    // An order naming a briefed vessel no sail has been put to, taken to the likeliest (T144).
    const likeliest = reply.kind === "directive" ? takenAsLikeliest(world, text, contextFor(world)) : null;
    if (likeliest) deckSaid.push(likeliest);
    if (reply.kind === "directive" && world.briefing) noteBriefed(world, briefedIn(world, text));
    if (acts.length) {
      const work = vesselWork(world), was = conOf(world);
      s.beforeLastOrder = belayMarks(world);
      for (const a of acts) {
        // "Turn away from the fire" (T261): the master's offer, open or not, and yes to it.
        if (a.kind === "turn-away" && askOfRake(world)) {
          const turned = answerOfficer(s, "yes");
          if (acts.length === 1 && !others) { note(s, { kind: "order" }); return turned; }
          deckSaid.push(...turned);
          continue;
        }
        // The captain himself aloft, or down (T312): one of his own walks, and answered as one.
        if (a.kind === "go-aloft") {
          const went = goToStation(s, a.down ? "deck" : "aloft");
          if (acts.length === 1 && !others) { note(s, { kind: "command" }); return went; }
          deckSaid.push(...went);
          continue;
        }
        // Of the four, while he asks of them: they are to stay, or to go down into her (seats.ts).
        const ofFour = answersOfFour(world, a);
        if (ofFour) {
          const told = answerOfficer(s, ofFour);
          if (acts.length === 1 && !others) { note(s, { kind: "order" }); return told; }
          deckSaid.push(...told);
          continue;
        }
        // To go home, when that is what he has been asked: the order again is his yes, and so it is to the first lieutenant's own offer of it (going-home.ts).
        if (a.kind === "make-port" && ["make-for-port", "leave-the-day"].includes(String(world.officers.inquiry?.proposal?.kind))) {
          note(s, { kind: "order" });
          return [...deckSaid, ...answerOfficer(s, "yes")];
        }
        const asked = () => { const p = world.officers.inquiry?.proposal; return p?.kind === "send-early" ? p.also?.length ?? 0 : 0; };
        const open = world.officers.inquiry, had = asked(), said = carryOutDeck(world, a);
        if (open && world.officers.inquiry === open && asked() > had) deckSaid.pop(); // asked of the one boat, and now of the others too: one question (asksBeforeLight)
        // The order does what an officer has just asked about: it is his answer (T193). Refused, the question stands.
        if (open && !open.orders && world.officers.inquiry === open && settles(a, open.proposal) && said.some((l) => DONE.test(l))) closeInquiry(world);
        deckSaid.push(...said);
      }
      // An answer that asks which ("Which, sir? The forward guns, ...", "At which vessel, sir?"): the next line may name one (T158, 3).
      if (deckSaid.some((l) => CHOICE_ASKED.test(l))) { s.clarified = text; s.clarifiedKinds = acts.map((a) => a.kind); }
      // What the master leaves off and who has the ship now are his to say: on his own line of the answer, or a line of his own.
      const his = deckSaid.findIndex((l) => l.startsWith(`${ROLE_NAMES.master}: `));
      if (his >= 0) deckSaid[his] = replyWithHands(deckSaid[his]!, leftOff(work, world), was, world);
      else {
        const hands = replyWithHands("", leftOff(work, world), was, world).trim();
        if (hands) deckSaid.push(spoken("master", hands));
      }
      note(s, { kind: "order" });
      // Going home (the user, 2027-01-01): the day stands still for his answer; or why he may not, and it goes on. With no officer to ask, it ends at once.
      if (acts.some((a) => a.kind === "make-port")) {
        if (!world.officers.enabled && (world.board || mayGoHome(world))) return world.board ? endTheDay(s) : (endTheDayNow(s, makeForPort(world)), drain(s));
        if (world.officers.inquiry?.at === world.t && ["make-for-port", "leave-the-day"].includes(world.officers.inquiry.proposal?.kind ?? "")) { pause(s.clock); return [...deckSaid, ...drain(s)]; }
      }
      // Every order starts the clock (T115), but an officer's question still open waits on the captain (T95).
      if (!others) {
        // Over his chart before she sails, what he marks there and asks of it lets her lie (T248): the clock runs at his first order to the ship.
        const atChart = !!world.channel?.planning && acts.every((a) => a.kind === "lay-off" || a.kind === "waypoint" || a.kind === "measure");
        if (!world.officers.inquiry) { if (!atChart) resume(s.clock); }
        // The surf (T178 part 2): the clock waits for his answer, as when the question is put unordered.
        else if (world.officers.inquiry.at === world.t && questionCannotWait(world.officers.inquiry.kind)) pause(s.clock);
        // "Come back tomorrow" on a night too rough for the boat: the night is over.
        // With M. de Kergoat on deck and his men alongside, the night is not ended over his head (kergoat-leave.ts).
        if (acts.some((a) => a.kind === "another-night") && leaveWanted(world)) return answerHimFirst(s, deckSaid);
        if (acts.some((a) => a.kind === "another-night") && nightAground(world)) return nightOver(s);
        if (acts.some((a) => a.kind === "another-night") && !["leave-the-night", "friends-gone"].includes(String(world.officers.inquiry?.kind)) && world.officers.inquiry?.kind !== "no-word-ashore") endTheDayNow(s, leaveForTonight(world));
        return [...deckSaid, ...drain(s)];
      }
    }
    // The course that he would turn her to, ordered over his question: that is a yes to it, and he asked it again (2026-12-31).
    if (others && !deckSaid.length && world.officers.inquiry?.kind === "turn-first") {
      const rest = compileDirective(world, others), to = Number(world.officers.inquiry.facts.heading);
      if ("specs" in rest && rest.specs.length === 1 && rest.specs[0]!.kind === "steer" && Math.abs(norm180(rest.specs[0]!.heading - to)) <= 12) return runLine(s, "yes", undefined, escalate);
    }
    // "Weigh anchor, then steer east", and the master asks first whether to turn her (T254): the course waits on the answer with the weighing.
    if (others && world.officers.inquiry?.kind === "turn-first" && world.officers.inquiry.at === world.t) {
      const rest = compileDirective(world, others), before = inquiryWords(world.officers.inquiry, world);
      if ("specs" in rest && joinToQuestion(world, rest.specs)) {
        pause(s.clock);
        const asks = inquiryWords(world.officers.inquiry!, world), said = deckSaid.map((l) => l.replace(before, asks));
        // Given by itself, over the question: what it now is, for the course was joined to it and nothing said at all (2026-12-30).
        return [...(said.length ? said : [spoken("master", asks)]), ...drain(s)];
      }
    }
    let directive = others ?? reply.directive;
    // "Heave to and wait for her": the wait lies to of itself, and she was hove to twice over (T284). With no boat to wait for, she is hove to.
    if (directive.intent.kind === "heave-to" && directive.then?.intent.kind === "wait-for") directive = directive.then.intent.what === "boat" && !errandBoat(world) && !boatsOut(world) ? { intent: directive.intent } : directive.then;
    // "Wait for the light" (T218): she lies to, and time runs on to it.
    if (directive.intent.kind === "wait-for") {
      note(s, { kind: "order" });
      if (directive.then) s.waitThen = directive.then;
      // "The boat", with none away but those going to and fro for the soldiers: it is those he waits for.
      const waits = directive.intent.what === "boat" && !errandBoat(world) && boatsOut(world) ? { kind: "wait-for", what: "boats" } as const : directive.intent;
      return [...deckSaid, ...thenDone(s, waits, waitFor(s, waits))];
    }
    const compiled = compileDirective(world, directive);
    if ("error" in compiled) { note(s, { kind: "refused" }); return [...deckSaid, spoken(FIRST_LIEUTENANT_REFUSALS.has(compiled.error) ? "first-lieutenant" : "master", compiled.error)]; }
    if ("offered" in compiled) { note(s, { kind: "refused" }); return [...deckSaid, `${ROLE_NAMES[world.officers.inquiry!.role]}: ${inquiryWords(world.officers.inquiry!, world)}`]; }
    if ("belay" in compiled) { note(s, { kind: "belay" }); return [...deckSaid, ...belayLine(s, { what: "any" })]; }
    if ("ask" in compiled) {
      note(s, { kind: "question" });
      // The master has nothing to advise: the plain next step of our orders, from the first lieutenant, where there is one (T262).
      if (compiled.ask === "advice") {
        const his = hisAdvice(s), task = his === null ? taskAnswer(world) : null;
        if (task !== null) toldStep(world, task);
        return [...deckSaid, task !== null ? spoken("first-lieutenant", task) : spoken(fighting(world) ? "first-lieutenant" : "master", his ?? AS_SHE_IS)];
      }
      if (compiled.ask === "first") return [...deckSaid, spoken("master", firstAnswer(world))];
      if (compiled.ask === "signal" && compiled.of === "answer") return [...deckSaid, answerWords(world)];
      if (compiled.ask === "signal") return [...deckSaid, lastSignalWords(lastSignal(world))];
      if (compiled.ask === "guns") return [...deckSaid, ...(compiled.crews ? [gunCrewsWords(world)] : []), gunsInHand(world, compiled.side)];
      if (compiled.ask === "losses") return [...deckSaid, ...lossesAnswer(world)];
      if (compiled.ask === "people") return [...deckSaid, ...peopleAnswer(world)];
      if (compiled.ask === "well") return [...deckSaid, ...wellAnswer(world)];
      if (compiled.ask === "damage") return [...deckSaid, ...damageReport(world)];
      if (compiled.ask === "sight" && compiled.of === "land") return [...deckSaid, spoken("master", shoreSeenAnswer(world, compiled.side === "larboard" || compiled.side === "starboard" ? compiled.side : undefined))];
      if (compiled.ask === "sight" && world.cliff) return [...deckSaid, spoken("officer-of-the-watch", lanternsWords(lanternsNow(world)))];
      if (compiled.ask === "sight") return [...deckSaid, spoken("master", sightAnswer(world))];
      if (compiled.ask === "prizes") return [...deckSaid, spoken("first-lieutenant", prizesAnswer(world))];
      // The work in hand (T61): every party, its men, where they came from and the time left; the job asked about first.
      if (compiled.ask === "work") return [...deckSaid, spoken("first-lieutenant", workAnswer(world, ours(world), compiled.job))];
      if (compiled.ask === "boat") return [...deckSaid, ...boatAsked(world, compiled.of ?? FIRST_CUTTER, compiled.who)];
      if (compiled.ask === "boats") return [...deckSaid, ...boatsAnswer(world)];
      if (compiled.ask === "which") return [...deckSaid, whichAnswer(world)];
      if (compiled.ask === "sail") return [...deckSaid, spoken("master", ourSailAnswer(world))];
      if (compiled.ask === "depth" && compiled.of === "deep") return [...deckSaid, deepWaterAnswer(world)];
      if (compiled.ask === "depth") return [...deckSaid, spoken("master", depthAnswer(world, ours(world)))];
      if (compiled.ask === "anchor" && compiled.of === "weigh") return [...deckSaid, spoken("first-lieutenant", weighTakesAnswer(ours(world), world))];
      if (compiled.ask === "anchor") return [...deckSaid, spoken("master", ridingAnswer(world, ours(world)))];
      if (compiled.ask === "snubbing") return [...deckSaid, spoken("master", snubbingAnswer(world, ours(world)))];
      if (compiled.ask === "tide" && compiled.of === "early") { const a = tooEarlyAnswer(world); return [...deckSaid, spoken(a.who, a.words)]; }
      // With a pilot aboard, how the tide sets is his to say (T219).
      if (compiled.ask === "tide" && (compiled.of === "high" || compiled.of === "low" || compiled.of === "turn")) return [...deckSaid, spoken("master", tideInAnswer(world, compiled.of))];
      if (compiled.ask === "tide" && world.service?.water) return [...deckSaid, spoken("master", `${tideAnswer(world)} ${boatWaterAnswer(world)}`)];
      if (compiled.ask === "party" && compiled.of === "royalists" && world.service?.water) return [...deckSaid, spoken("first-lieutenant", royalistsBelowWords(world))];
      if (compiled.ask === "tide") return [...deckSaid, spoken("master", tideAnswer(world)), ...(world.pilot ? [spoken("pilot", pilotTideWords(pilotNow(world)!))] : [])];
      if (compiled.ask === "pilot") return [...deckSaid, world.pilot ? spoken("pilot", pilotNowWords(pilotNow(world)!)) : spoken("master", NO_PILOT)];
      if (compiled.ask === "sweeps") return [...deckSaid, spoken("master", sweepsAnswer(world))];
      if (compiled.ask === "beat") return [...deckSaid, spoken("master", beatAnswer(world, compiled.of ?? ""))];
      if (compiled.ask === "bearing") return [...deckSaid, spoken("master", whereAnswer(world, compiled.of ?? "land"))];
      // The ground under her and the sky (T91): from the lead, the chart, his tables and his almanac.
      if (compiled.ask === "aground") return [...deckSaid, spoken("master", agroundAnswer(world, ours(world)))];
      if (compiled.ask === "float") return [...deckSaid, spoken("master", floatAnswer(world, ours(world)))];
      if (compiled.ask === "bottom") return [...deckSaid, spoken("master", bottomAnswer(world, ours(world)))];
      if (compiled.ask === "draught") return [...deckSaid, spoken("master", draughtAnswer(ours(world)))];
      if (compiled.ask === "speed") return [...deckSaid, spoken("officer-of-the-watch", speedAnswer(world))];
      if (compiled.ask === "heading") return [...deckSaid, spoken("officer-of-the-watch", headingAnswer(world))];
      if (compiled.ask === "gun-range") return [...deckSaid, spoken("first-lieutenant", gunRangeAnswer(ours(world), compiled.of as GunsAsked | undefined))];
      // The guns (T96 item 4): whether they bear on her, and when they will be ready.
      if (compiled.ask === "guns-bear") return [...deckSaid, spoken("first-lieutenant", gunsBearAnswer(world, compiled.of))];
      if (compiled.ask === "guns-ready") return [...deckSaid, spoken("first-lieutenant", gunsReadyAnswer(world, compiled.side === "larboard" || compiled.side === "starboard" ? compiled.side : undefined))];
      if (compiled.ask === "hour" && compiled.of === "day") return [...deckSaid, spoken("master", dayAnswer(world))];
      if (compiled.ask === "hour" && compiled.of === "light") return [...deckSaid, spoken("master", lightLeftAnswer(world))];
      if (compiled.ask === "hour") return [...deckSaid, spoken("officer-of-the-watch", `It's ${aboutTimeWords(world.t)}, sir.`)];
      if (compiled.ask === "weather" && compiled.of === "stays") return [...deckSaid, spoken("master", staysAnswer(world))];
      if (compiled.ask === "weather" && compiled.of === "hold") return [...deckSaid, spoken("master", windHoldAnswer(world))];
      if (compiled.ask === "weather") return [...deckSaid, spoken("master", weatherAnswer(world))];
      if (compiled.ask === "surf") return [...deckSaid, ...(compiled.of === "boat" ? cutterOut(world) : []), ...surfAnswer(world)];
      // The night's service (T218): what is asked of us, the light, the passengers, the shore's eyes, and how near and how soon.
      if (compiled.ask === "task") {
        const told = s.aimsTold !== undefined && world.t - s.aimsTold < AIMS_KEPT, task = taskAnswer(world, told);
        if (!told) s.aimsTold = world.t;
        if (task !== null) toldStep(world, task);
        return [...deckSaid, task !== null || fighting(s.clock.world) ? spoken("first-lieutenant", task ?? advice(s)) : spoken("master", advice(s))];
      }
      if (compiled.ask === "light") return [...deckSaid, spoken("first-lieutenant", (compiled.of === "looked-for" && marksSought(world)) || lightAnswer(world))];
      if (compiled.ask === "party" && compiled.of === "way-off") return [...deckSaid, spoken("first-lieutenant", wayOffAnswer(world))];
      if (compiled.ask === "party") return [...deckSaid, spoken("first-lieutenant", (compiled.of === "trips" ? tripsAnswer : compiled.of === "trip" ? tripAnswer : compiled.of === "holds" ? holdsAnswer : compiled.of === "royalists" ? royalistsAnswer : compiled.of === "soldiers" ? soldiersAnswer : partyAnswer)(world))];
      if (compiled.ask === "hidden" && compiled.of === "day") return [...deckSaid, spoken("first-lieutenant", caughtByDayAnswer(world))];
      if (compiled.ask === "hidden") return [...deckSaid, spoken("first-lieutenant", hiddenAnswer(world))];
      if (compiled.ask === "arrival") return [...deckSaid, spoken("master", arrivalAnswer(world))];
      const raidNear = compiled.ask === "how-close" && !world.service ? raidCloseAnswer(world) : null;
      if (raidNear) return [...deckSaid, spoken("first-lieutenant", raidNear.boats), spoken("master", raidNear.water)];
      if (compiled.ask === "how-close" && world.service?.water) return [...deckSaid, spoken("master", shipOutsideWords(world))];
      if (compiled.ask === "how-close") return [...deckSaid, spoken("master", howCloseAnswer(world))];
      if (compiled.ask === "moon") return [...deckSaid, spoken("master", moonAnswer(world))];
      // Whether we are at quarters, and whether she has struck (T148, c).
      if (compiled.ask === "quarters") return [...deckSaid, spoken("first-lieutenant", quartersAnswer(world))];
      if (compiled.ask === "struck") return [...deckSaid, spoken("officer-of-the-watch", struckAnswer(world, compiled.of))];
      if (compiled.ask === "position") return [...deckSaid, spoken("master", positionAnswer(world))];
      return [...deckSaid, spoken("master", compiled.ask === "con" ? whoHasTheShip(world) : intentions(world))];
    }
    note(s, { kind: "order" });
    s.beforeLastOrder = belayMarks(world);
    // A course that rounds to the nearest she will lie is taken as full and by, without asking (T91).
    let specs = takeNearest(world, compiled.specs);
    // M. de Kergoat waiting for his leave: an order that would end the night waits on his answer (kergoat-leave.ts).
    if (specs[0]!.kind === "steer" && specs[0]!.seaward && leaveWanted(world) && (world.service?.ended || friendsGone(world)) && !standOutAnswer(world)) return answerHimFirst(s, deckSaid);
    // Off to sea with the night's work over (T187, 3): the night ends, as when it is left for tomorrow.
    if (specs[0]!.kind === "steer" && specs[0]!.seaward && nightAground(world) && world.service!.how === "take-off") {
      // Those who were fetched are aboard, or it is day: "come back tomorrow" is no name for leaving her to the officers.
      if (s.leftFast) return [...deckSaid, ...nightOver(s)];
      s.leftFast = true;
      return [...deckSaid, spoken("master", "She's fast ashore, sir: she must be got off first. (stand out to sea again leaves that to the officers, and ends the night; or wait until she floats)")];
    }
    delete s.leftFast; // any other order goes on with the ship
    if (specs[0]!.kind === "steer" && specs[0]!.seaward && nightAground(world)) return [spoken("master", `She's fast ashore, sir: she must be got off first. (${oneNight(world) ? "call off the landing" : "come back tomorrow"} leaves her to the officers, and ends the night)`)];
    // From inside the bar there is the channel to go out by first, and that is the captain's to order (channel-words.ts).
    const byChannel = specs[0]!.kind === "steer" && specs[0]!.seaward ? standOutAnswer(world) : null;
    if (byChannel) { const left = leftBehind(world); return [...deckSaid, spoken("master", saidOrders(world, byChannel)), ...(left ? [spoken("first-lieutenant", left)] : [])]; }
    if (specs[0]!.kind === "steer" && specs[0]!.seaward && world.service?.ended && guideAway(world) && !s.boatLeft) {
      s.boatLeft = true; s.askedLeave = world.t;
      return [...deckSaid, spoken("first-lieutenant", "The jolly boat's pulling after us yet, sir, with five men in her. Shall we leave them? (heave to picks them up; stand out to sea leaves them, and ends the night)")];
    }
    const at = shuttles(soldiersOf(world)?.ferried)[0], jolly = at && shuttleOf(soldiersOf(world)!.ferried, at);
    if (specs[0]!.kind === "steer" && specs[0]!.seaward && world.service?.ended && jolly && !s.boatLeft) {
      s.boatLeft = true; s.askedLeave = world.t;
      return [...deckSaid, spoken("first-lieutenant", `The ${boatName(ours(world).cls, at!)}'s not back yet, sir${jolly.load ? `, and she has ${countWords(jolly.load)} of the soldiers in her` : ""}. Shall we leave her? (stand out to sea leaves her, and ends the night; next waits for her)`)];
    }
    if (specs[0]!.kind === "steer" && specs[0]!.seaward && world.service?.ended && errandBoat(world) && !s.boatLeft) {
      s.boatLeft = true; s.askedLeave = world.t;
      return [...deckSaid, ...leftUndone(world).map((l) => `${l} Shall we leave her? (stand out to sea leaves her, and ends the night; next waits for her)`)];
    }
    // The raid not begun, or given up (T229, the user): asked once, and the order again ends the night. Any order between, and he goes on with it.
    const seaward = specs[0]!.kind === "steer" && !!specs[0]!.seaward, leaving = s.raidLeft;
    delete s.raidLeft;
    if (seaward && mayLeaveRaid(world)) {
      if (leaving) { closeInquiry(world); s.pending.push(spoken("master", STAND_OUT)); endTheDayNow(s, leaveRaid(world)); return [...deckSaid, ...drain(s)]; }
      s.raidLeft = true; s.askedLeave = world.t;
      deckSaid.push(spoken("first-lieutenant", "We'll leave the battery for tonight, then, sir? (stand out to sea again gives it up, and ends the night; any other order goes on with it)"));
    }
    if (specs[0]!.kind === "steer" && specs[0]!.seaward && (nightDone(world) || (s.boatLeft && world.service?.ended))) return [...deckSaid, ...nightOver(s)];
    // The last of the pickup's nights, and too late for a boat: standing out is leaving them there (surf-counsel.ts).
    if (specs[0]!.kind === "steer" && specs[0]!.seaward && lastPickupGone(world) && !ours(world).ship.aground) {
      onStep(s, world, [leaveThemAshore(world)]); // the career writes it by the event
      return [...deckSaid, ...nightOver(s)];
    }
    // The friends gone from the beach, and no other night for it: standing out is leaving it, whether or not the first lieutenant's question of it is open yet. He went on advising
    // it, and the master would not have it: the night could not be ended (a newcomer's play, 2026-12-28).
    if (specs[0]!.kind === "steer" && specs[0]!.seaward && oneNight(world) && !world.service!.ended && friendsGone(world) && !boatsOut(world) && !ours(world).ship.aground) {
      closeInquiry(world);
      s.pending.push(spoken("master", STAND_OUT));
      endTheDayNow(s, leaveForTonight(world));
      return [...deckSaid, ...drain(s)];
    }
    // The way out ordered with the master's question of the lee sand unanswered: the sail ordered before it is not lost by that (to-the-line.ts).
    const over = orderedOverTheQuestion(world, specs);
    if (over && "asks" in over) { pause(s.clock); return [...deckSaid, ...drain(s, [spoken("master", inquiryWords(world.officers.inquiry!, world))])]; }
    if (over && "goes" in over) specs = over.goes;
    // An order of his own answers any question put to him; a bare compass letter is only a course, and leaves it open (T162).
    // What was to follow an order given before is none, and what he has been asked since stands (in-turn.ts).
    if (!/^[nsew]$/i.test(text.trim()) && !s.takingTurn) closeInquiry(world);
    // Sent where she is being brought to an anchor, or rides already, or is to be anchored: one end, and the anchoring stands (same-berth.ts).
    const berth = there && (there.anchor.fathoms !== undefined || there.anchor.anchor) ? null : sameBerth(world, specs);
    if (berth && berth.how !== "going") {
      resume(s.clock);
      return [...deckSaid, ...drain(s, [spoken("master", berth.how === "coming" ? "That's where I'm bringing her to an anchor now, sir." : `We're at ${berth.name} now, sir, and riding to ${anchorName(berth.anchor)}. (weigh anchor, if you'd shift her berth)`)])];
    }
    const anchorThere: AnchorDeck | null = berth ? { kind: "anchor", what: "come-to", ...(berth.depth !== undefined ? { fathoms: berth.depth / FATHOM } : {}), ...(berth.anchor ? { anchor: berth.anchor } : {}) } : there?.anchor ?? null;
    if (specs.some((x) => WINDWARD_ORDERS.includes(x.kind))) refreshWeatherliness(world);
    // Being pulled up to the pilot's line, the way out and more sail are for when she is there (to-the-line.ts).
    if (overTheLine(world, specs, NOW_IN.test(text))) { resume(s.clock); return [...deckSaid, ...drain(s, [spoken("master", SAIL_NOW[sailNow(world, specs)])])]; }
    const asIs = goesAsSheLies(world, specs);
    if (asIs) { const c = specs[0] as Extract<OrderSpec, { kind: "steer" }>; resume(s.clock); return [...deckSaid, ...drain(s, [spoken("master", `Aye aye, sir: ${courseName(c.heading)}.${asIs.sail ? " She'll not come up to the line on that, so I'm setting the sail as she lies." : ""}`)])]; }
    if (waitsOnTheLine(world, specs)) {
      resume(s.clock);
      return [...deckSaid, ...drain(s, [spoken("master", `Aye aye, sir: as soon as she's up to the line.${specs.some((x) => x.kind !== "steer") ? " (now, to have it set at once)" : ""}`)])];
    }
    if (takesTheHelm(world, specs)) deckSaid.push(spoken("master", "The sail's to wait till she's up to the line, then, sir."));
    // The master may question it first (a tack she will not stay through): the question waits on the captain.
    // A tack he cannot promise goes ahead, and he says so after the order is acknowledged.
    // Being turned by the sweeps before she weighs (T254): what would sail her waits till she is free; another course is where she is turned.
    if (turningToWeigh(world) && (specs[0]!.kind === "under-way" || sails(specs[0]!)) && !(specs.length === 1 && turnsAtAnchor(ours(world), specs[0])) && waitsOnTurn(world, specs)) {
      resume(s.clock);
      return [...deckSaid, ...drain(s, [spoken("master", `Aye aye, sir: ${specs.map((x) => describeOrder(x)).join(", then ")}, as soon as the anchor's up.`)])];
    }
    const heard = questionOrders(world, specs);
    if (heard?.type === "Inquiry") { pause(s.clock); return [...deckSaid, ...drain(s, [spoken(world.officers.inquiry!.role, inquiryWords(world.officers.inquiry!, world))])]; }
    // At anchor, an order to get her under way waits on the anchors: the master weighs first (anchors.ts, weighThen).
    if (specs[0]!.kind === "under-way" && asksToTurn(world, specs)) { pause(s.clock); return [...deckSaid, ...drain(s, [spoken("master", inquiryWords(world.officers.inquiry!, world))])]; }
    const weighing = specs[0]!.kind === "under-way" ? weighFirst(world, specs) : null;
    if (weighing) {
      resume(s.clock);
      return [...deckSaid, ...drain(s, [weighing])];
    }
    if (weighingNow(ours(world)) && !["make-sail", "handle-sail", "carry-sail", "shiver", "spill", "keep-on"].includes(specs[0]!.kind)) {
      const up = weighThen(world, ours(world), specs);
      resume(s.clock);
      if (up) return [...deckSaid, ...drain(s, [spoken("master", `Aye aye, sir: ${specs.map((x) => describeOrder(x)).join(", then ")}, as soon as the anchor's up, in ${minutesSaid(up.seconds)}.`)])];
    }
    const ordered = issueAndAcknowledge(world, specs), bringing = ours(world).comingTo;
    // To be anchored there and not here: this anchoring is left for that one, and not given up.
    if (anchorThere && bringing && bringing.phase !== "veering") delete ours(world).comingTo;
    const said = ordered + (anchorThere ? anchorThereSaid(world, anchorThere) : "");
    resume(s.clock); // an order answers the call for orders
    const then = specs.slice(stepsTogether(specs)).map((x) => describeOrder(x)).join(", then ");
    const doubt = heard ? describeEvent(heard, world) : null;
    // A struck vessel laid aboard with no boat of ours to send (T62): the first lieutenant offers her own boat instead.
    const laid = specs[0]!.kind === "lay-aboard" && struckVessel(world, specs[0]!.target) ? herBoatOfferLines(world, specs[0]!.target) : [];
    return [...deckSaid, ...drain(s, [spoken(orderSpeaker(specs[0]!), said + (then ? ` Then ${then}.` : "")), ...(doubt ? [doubt] : []), ...laid, ...(specs[0]!.kind === "steer" && specs[0]!.seaward ? leftUndone(world) : [])])];
  } catch (err) {
    // The master can find no way in with water enough on this tide (the-coast.md, CS12): he says so, and she goes on as she was.
    if (err instanceof NoWater) return [spoken("master", "I can find no way there with a fathom under her keel on this tide, sir.")];
    note(s, { kind: "error" });
    return [spoken("officer-of-the-watch", `I don't understand, sir: ${(err as Error).message}`)];
  }
}

/** An order on deck, read whole ("stop firing" is the guns', not a belay: the deck orders were read first before they joined the parser). */
function readsAsDeck(s: Session, line: string): boolean {
  return readDeck(normalise(line).text, contextFor(s.clock.world)) !== null;
}

type AnchorDeck = Extract<DeckIntent, { kind: "anchor" }>;
/** "Make for the cove, then anchor": the anchor is for the place she is sent to, and not for where she lies; taken out of the line, to be kept until she is there. */
function anchoringThere(d: Directive): { directive: Directive; anchor: AnchorDeck } | null {
  const next = d.then?.intent;
  if (d.intent.kind !== "make-for" || d.then?.then || next?.kind !== "anchor" || (next.what !== "come-to" && next.what !== "let-go")) return null;
  const { then: _, ...directive } = d;
  return { directive, anchor: next };
}
function anchorThereSaid(world: World, o: AnchorDeck): string {
  const r = anchorWhenThere(world, ours(world), { ...(o.fathoms !== undefined ? { depth: o.fathoms * FATHOM } : {}), ...(o.anchor ? { anchor: o.anchor } : {}) });
  if (!r) return "";
  return ` I'll bring her to an anchor ${o.fathoms !== undefined ? `in ${numberWords(Math.round(o.fathoms))} fathoms ` : ""}when we're there${r.bending ? `, and we'll have the cable bent in ${minutesSaid(r.bending)}` : ""}.`;
}

/** A directive's orders on deck, carried out at once, and the rest of its sequence (none if nothing is left). */
function deckActs(d: Directive): { acts: DeckIntent[]; rest: Directive | null } {
  const acts: DeckIntent[] = [], others: Directive[] = [];
  for (let step: Directive | undefined = d; step; step = step.then) {
    // What comes after a wait is for when it is over.
    if (step.intent.kind === "wait-for") { for (let x: Directive | undefined = step; x; x = x.then) others.push(x.then ? { ...x } : x); break; }
    // "Round her up, then let go the anchor" (T273): one thing, and the anchor is for when her way is off.
    const next = step.then?.intent;
    if (step.intent.kind === "round-up" && next?.kind === "anchor" && ["let-go", "come-to", "moor"].includes(next.what)) {
      acts.push(next.what === "let-go" ? { ...next, what: "come-to" } : next);
      step = step.then!;
      continue;
    }
    // "... let go, and turn her head out": moored so, by the one order (moor.ts).
    const had = acts.at(-1);
    if (step.intent.kind === "sweeps" && (step.intent.turn === "out" || typeof step.intent.turn === "number") && had?.kind === "anchor" && (had.what === "let-go" || had.what === "come-to")) {
      acts[acts.length - 1] = { ...had, what: "moor", head: step.intent.turn };
      continue;
    }
    if (isDeckIntent(step.intent)) acts.push(step.intent);
    else others.push({ ...(step.to ? { to: step.to } : {}), intent: step.intent });
  }
  if (!acts.length) return { acts, rest: d };
  const rest = others.reduceRight<Directive | null>((then, x) => (then ? { ...x, then } : x), null);
  return { acts, rest };
}

/** An order on deck taken up, by its answer: "aye aye", or the anchor let go at once. A refusal says neither. */
const DONE = /\baye\b|\bLet go, sir\./i;

/** Orders that need the master's figures for how close she lies under the sail set now. */
const WINDWARD_ORDERS: string[] = ["beat-to", "full-and-by", "tack", "sail-course", "round", "make-for", "bring-to", "chase"];

/** What the officer says to each answer that is not a yes. */
const ANSWERED: Record<Exclude<ReplyKind, "yes">, string> = {
  no: "Aye aye, sir.",
  noted: "Very good, sir.",
  silence: "Aye aye, sir. I'll say no more of it.",
  "silence-kind": "Aye aye, sir. I'll not trouble you with such things again.",
};

/** The orders in words, as he repeats them. */
const orderedWords = (specs: OrderSpec[]): string => specs.map((x) => (x.kind === "under-way" ? "get her under way" : describeOrder(x))).join(", then ");
/** She is weighed, and the orders given when she is free (anchors.ts, weighThen): what the master says of it; null if she cannot be. */
function weighFirst(world: World, specs: OrderSpec[]): string | null {
  const up = weighThen(world, ours(world), specs);
  return up && spoken("master", `Aye aye, sir. I'll weigh first: ${minutesSaid(up.seconds)} at the capstan, then ${orderedWords(specs)}.`);
}

/** The captain answers an officer's question: yes issues the officer's proposal as the captain's order. */
function answerOfficer(s: Session, answer: ReplyKind): string[] {
  const world = s.clock.world;
  noteCaptain(world);
  s.lastAsked = null;
  const asked = world.officers.inquiry;
  const specs = answerQuestion(world, answer);
  if (asked) answeredOutside(world, asked, answer === "yes");
  if (asked) answeredBerth(world, asked, answer);
  resume(s.clock);
  // The officer who asked answers, and carries out what he proposed.
  // The helm and the sails are the master's, though it was the pilot who asked: "Make for the entry, aye aye, sir. I have the helm" was the smuggler's (a newcomer's play, 2026-12-28).
  const who = asked?.role === "pilot" && answer === "yes" ? "master" : asked?.role ?? "master";
  // A plain no names what he will not do (the user, 2026-12-12), from the question's purpose where it has one.
  const declined = answer === "no" && asked && !asked.orders ? ` ${declinedAnswer(asked) ?? declinedWords(asked.proposal)}` : "";
  // The boat risked in the surf, or the landing left for tomorrow (T178 part 2, surf-counsel.ts).
  const landing = answerLanding(s, asked, answer);
  if (landing) return landing;
  if (!specs) return drain(s, [spoken(who, ANSWERED[answer === "yes" ? "no" : answer] + declined)]);
  // Yes to the first lieutenant's offer to recall the boat: the captain's order on deck, said as it is (recalling-the-boat.md, R2).
  const recall = specs.length === 1 && specs[0]!.kind === "recall-boat" ? specs[0]! : null;
  if (recall?.kind === "recall-boat") return drain(s, carryOutDeck(world, { kind: "boat", what: "recall", boat: recall.boat }));
  // Yes to his offer of a tow (towing.md Q7): the order on deck, answered as it is.
  const tow = specs.length === 1 && specs[0]!.kind === "tow" ? specs[0]! : null;
  if (tow?.kind === "tow") return drain(s, carryOutDeck(world, { kind: "tow", what: "take", vessel: tow.vessel }));
  // Yes to the master's offer to weigh before the sail or helm ordered at anchor (T93, item 4): the orders wait on it.
  if (asked?.kind === "riding-sail" && answer !== "yes") {
    // Left at anchor: a plan of sail is set as she lies, if he would have it; nothing that would sail her is put in hand (T223).
    const plans = (asked.orders ?? []).filter((x) => x.kind === "make-sail");
    if (plans.length) return drain(s, [spoken("master", issueAndAcknowledge(world, plans))]);
    return drain(s, [spoken("master", `Aye aye, sir. ${ours(world).layingBack ? "I'll go on laying her back." : "She'll lie to her anchor as she is."}`)]);
  }
  if (asked?.kind === "riding-sail" && asked.proposal.kind === "anchor" && asked.proposal.deck.what === "lay-back") return drain(s, carryOutDeck(world, asked.proposal.deck));
  if (asked?.kind === "riding-sail" && asked.orders) {
    if (asksToTurn(world, asked.orders)) { pause(s.clock); return drain(s, [spoken("master", inquiryWords(world.officers.inquiry!, world))]); }
    const weighing = weighFirst(world, asked.orders);
    if (weighing) return drain(s, [weighing]);
  }
  // His offer to turn her before he weighs (T254, turn-first.ts): any answer but yes weighs her as ordered.
  if (asked?.kind === "turn-first") {
    const said = answer === "yes" || answer === "no" ? [] : [spoken("master", ANSWERED[answer])];
    return drain(s, [...said, ...turnFirstAnswer(world, asked, answer === "yes", orderedWords, (x) => { const l = weighFirst(world, x); return l ? [l] : []; })]);
  }
  // Yes to getting the sweeps out for the move he ordered (T273, sweeps-moves.ts).
  if (asked?.kind === "row-her" && answer === "yes") {
    const r = rowThen(world, asked.orders!);
    return drain(s, [spoken("master", "why" in r ? r.why : issueAndAcknowledge(world, r.specs))]);
  }
  // Yes to pulling her to the pilot's line before sail is set on her (to-the-line.ts): the orders wait till she is there.
  if (asked?.kind === "line-first" && answer === "yes" && asked.facts.plain) return drain(s, [spoken("master", issueAndAcknowledge(world, withPlainSail(world, asked.orders!)))]);
  if (asked?.kind === "line-first" && answer === "yes" && asked.facts.far) return drain(s, bringOver(world, asked.orders!));
  if (asked?.kind === "line-first" && answer === "yes") {
    pullToTheLine(world, asked.orders!);
    return drain(s, [spoken("master", "Aye aye, sir. I'll pull her up to it under the sweeps, and set the sail as soon as she's there.")]);
  }
  // Yes to the first lieutenant's offer of an officer to the guns she will rake (T139, 3): the order on deck.
  if (specs.length === 1 && specs[0]!.kind === "rally") return drain(s, carryOutDeck(world, specs[0]!.deck));
  // Yes to an officer's offer at the anchors (anchor-watch.ts): the order on deck, answered as it is.
  const anchor = specs.length === 1 && specs[0]!.kind === "anchor" ? specs[0]! : null;
  if (asked?.kind === "anchor-to-wait" && anchor) return drain(s, anchorToWait(world, !!asked.facts.open));
  if (anchor?.kind === "anchor") return drain(s, carryOutDeck(world, anchor.deck));
  // Yes to his offer to draw the shot in the guns and load with the shot ordered (T91): the order on deck.
  const draw = specs.length === 1 && specs[0]!.kind === "draw" ? specs[0]! : null;
  if (draw?.kind === "draw") return drain(s, carryOutDeck(world, { kind: "load", shot: draw.shot, fresh: true, ...(draw.side ? { side: draw.side } : {}) }));
  // Yes to the master's offer of the deep-sea lead (the pickup at the chart, 2026-12-18): the order on deck.
  if (specs.length === 1 && specs[0]!.kind === "deep-sea-lead") return drain(s, carryOutDeck(world, { kind: "lead", what: "deep" }));
  // Yes to the master unsure of her place (T206): sail shortened to sound, and a man in each chains.
  if (specs.length === 1 && specs[0]!.kind === "sound-in") {
    const kn = specs[0]!.kn;
    soundHerIn(world, kn);
    return drain(s, [spoken("master", `Aye aye, sir. I'll bring her down to ${knotsWords(kn)}, with a man in each chains.`)]);
  }
  // Yes to his offer to take the leadsman out of the chains at anchor (the agent's UAT, 2026-12-19): the order on deck,
  // and not asked again while she rides there.
  // Yes to making her ready for the ground in the pilot's channel (channel-sand.ts): the night told, and the evening over.
  if (specs.length === 1 && specs[0]!.kind === "morning-tide") return nightOnSand(s);
  if (specs.length === 1 && specs[0]!.kind === "guide") return drain(s, carryOutDeck(world, { kind: "guide", want: specs[0]!.want }));
  if (specs.length === 1 && specs[0]!.kind === "answer-light") return drain(s, carryOutDeck(world, { kind: "show-light", count: 1 }));
  // Yes to having the passengers down into her before the light (seats.ts).
  if (specs.length === 1 && specs[0]!.kind === "embark") {
    const { boat, party, then } = specs[0]!;
    if (!then) return drain(s, carryOutDeck(world, { kind: "embark", boat, named: true, party }));
    return drain(s, carryOutDeck(world, then.kind === "take-off" ? { ...then, four: true as const } : { kind: "land", boat, named: true, party }));
  }
  // Yes to the four going in with the cutter, their friends being met (before-light.ts).
  if (specs.length === 1 && specs[0]!.kind === "four-in") return drain(s, carryOutDeck(world, { kind: "land", boat: specs[0]!.boat, named: true, party: "passengers" }));
  // Yes to having both boats ready before the light (boats-ready.ts).
  if (specs.length === 1 && specs[0]!.kind === "boats-ready") return drain(s, readyBoatsAnswer(world).map((l) => spoken("first-lieutenant", l)));
  if (specs.length === 1 && specs[0]!.kind === "darken") return drain(s, carryOutDeck(world, { kind: "lights", on: false }));
  if (specs.length === 1 && specs[0]!.kind === "leadsman-out") { leadAskedAt(ours(world)); return drain(s, carryOutDeck(world, { kind: "lead", what: "stop" })); }
  // Yes to yawing and firing beyond the guns' best work (T107 part 3): held until the range changes band.
  if (specs.length === 1 && specs[0]!.kind === "yaw-beyond") { acceptYawBeyond(world); return drain(s, [spoken("first-lieutenant", "Aye aye, sir.")]); }
  // Yes to going for the ship he named (T184, wrong-ship.ts): the guns and the course moved to her; or the guns laid on her.
  if (specs.length === 1 && specs[0]!.kind === "go-for") {
    const p = specs[0]!, target = p.target;
    if (p.lines) return carryKept(s, p.lines, p.name);
    if (!p.from) return drain(s, carryOutDeck(world, { kind: "fire", how: "as-they-bear", target }));
    const guns = ours(world).guns?.target === p.from, moved = goForRightShip(world, p);
    const laid = guns ? [spoken("first-lieutenant", `Aye aye, sir: the guns are for ${targetName(p.name)} now.`)] : [];
    return drain(s, [...(moved.length ? [spoken("master", issueAndAcknowledge(world, moved))] : []), ...laid]);
  }
  // Yes to his offer to leave the rest of the anchorage's day to the officers (T109): the day ends at once.
  if (specs.length === 1 && specs[0]!.kind === "leave-the-day") {
    s.pending.push(spoken("first-lieutenant", "Aye aye, sir."));
    endTheDayNow(s, world.look ? endLook(world) : leaveTheDay(world));
    return drain(s);
  }
  // Yes to his offer to make for the rendezvous, both escorts struck (T132): the day ends at once.
  if (specs.length === 1 && specs[0]!.kind === "make-for-port") {
    if (specs[0]!.day) return endTheDay(s);
    // One of them come in sight again since he was asked.
    if (!mayGoHome(world)) return drain(s, [spoken("first-lieutenant", whyNotHome(world))]);
    s.pending.push(spoken("first-lieutenant", "Aye aye, sir."));
    endTheDayNow(s, makeForPort(world));
    return drain(s);
  }
  // Yes to his offer to hail a struck vessel for her boat (T62): the order on deck.
  const hail = specs.length === 1 && specs[0]!.kind === "hail-boat" ? specs[0]! : null;
  if (hail?.kind === "hail-boat") return drain(s, carryOutDeck(world, { kind: "hail-boat", vessel: hail.vessel }));
  // His question before firing under false colours (the-first-command.md): the colours as answered, then
  // the fire order as the captain gave it, answered as any fire order is (not at quarters, none bear...).
  const hoist = specs.length === 1 && specs[0]!.kind === "colours" && specs[0]!.then ? specs[0]! : null;
  if (hoist?.kind === "colours" && hoist.then) {
    // Our colours flying already (T83 d, the prize waiting), nothing is hoisted.
    const flying = colours(ours(world)) === nationOf(ours(world));
    showColours(ours(world), hoist.show);
    const said = hoist.show === "own" && !flying ? [spoken("first-lieutenant", "Hoist our colours!")] : [];
    if (hoist.then.how === "possess") return drain(s, [...said, ...carryOutDeck(world, { kind: "boat", what: "possess", boat: hoist.then.boat, vessel: hoist.then.target })]);
    // Then the lay-aboard as the captain ordered it, answered by the master (the-convoy-orders.md, 4).
    if (hoist.then.how === "lay-aboard") return drain(s, [...said, spoken("master", issueAndAcknowledge(world, [{ kind: "lay-aboard", target: hoist.then.target, name: hoist.then.name }]))]);
    // Then the hail for her boat (T62).
    if (hoist.then.how === "hail") return drain(s, [...said, ...carryOutDeck(world, { kind: "hail-boat", vessel: hoist.then.target, ...(hoist.then.strike ? { strike: true as const } : {}) })]);
    if (hoist.then.how === "chasers") return drain(s, [...said, ...carryOutDeck(world, { kind: "fire", how: "chasers", ...(hoist.then.port ? { port: hoist.then.port } : {}), ...(hoist.then.target ? { target: hoist.then.target } : {}) })]);
    return drain(s, [...said, ...carryOutDeck(world, { kind: "fire", how: hoist.then.how, ...(hoist.then.side ? { side: hoist.then.side } : {}), ...(hoist.then.target ? { target: hoist.then.target } : {}) })]);
  }
  // Yes to his offer to turn away from a rake while he cons a station: a step within it (ticket T20), not the end.
  const dodge = asked?.kind === "rake-coming" && specs.length === 1 && specs[0]!.kind === "steer" ? specs[0]! : null;
  // The turn is for the minute, and the order he goes back to is the captain's own: the first time, he says what comes of it, for he will not ask again (T261).
  const takes = dodge && !asked!.facts.again && closesAgain(ours(world)) ? " If she rakes us again then, we'll have to take it, unless you give me a course." : "";
  if (dodge?.kind === "steer" && dodgeWithin(ours(world).crew, dodge.heading, world.t, undefined, dodge.rake)) {
    const st = ours(world).crew.station!, name = spokenName(world, st.vessel) ?? String(asked!.facts.name ?? "her"); // the order he goes back to (T83)
    const then = st.mode === "close" ? `close ${name} again` : `take up our station on ${name} again`;
    return drain(s, [spoken("master", `Aye aye, sir: I'll steer ${compassName(dodge.heading)} for the minute, and then ${then}.${takes}`)]);
  }
  // With no station, the turn is for the minute, or longer while she would rake us again (dodge.ts), and then back to the helm order in force (T83: hove to, she sailed on).
  // In the middle of a yaw, what the yaw would have gone back to, the yaw given up; chasing her, the chase again (the
  // agent's UAT, 2026-12-19: "steer ENE for the minute, and then come back to ENE", the yaw's heading, and the chase lost).
  const yawing = dodge?.kind === "steer" && ours(world).yaw && !ours(world).yaw!.conned ? ours(world).yaw! : null;
  if (yawing) delete ours(world).yaw;
  const back = dodge?.kind === "steer" ? (yawing ? yawing.back ?? null : turnBack(ours(world)) ?? chaseAgain(ours(world))) : null;
  if (dodge?.kind === "steer" && back) {
    issueOrders(world, [{ ...dodge, forS: DODGE_S }, back.spec]);
    // Turned already as far as she needs, he has only to keep the enemy there: not "steer E, and then come back to E".
    if (back.spec.kind === "steer" && compassName(back.spec.heading) === compassName(dodge.heading)) return drain(s, [spoken("master", `Aye aye, sir: I'll keep her abeam till she's past raking us, and then steer ${compassName(dodge.heading)}.`)]);
    return drain(s, [spoken("master", `Aye aye, sir: I'll steer ${compassName(dodge.heading)} ${holdsFor(back.spec) ? "till she's past raking us" : "for the minute"}, and then ${back.words}.${takes}`)]);
  }
  if (specs.some((x) => WINDWARD_ORDERS.includes(x.kind))) refreshWeatherliness(world);
  // His question was about the captain's own orders: carried out regardless, he says so as he is told to.
  const told = asked?.orders && answer !== "yes" && answer !== "no" ? `${ANSWERED[answer]} ` : "";
  return drain(s, [spoken(who, told + issueAndAcknowledge(world, specs))]);
}

/**
 * "Belay": stop what it names. With several things in hand and none named, the game pauses and the
 * officer asks which; the next line answers him. Belaying anything answers a question he had open.
 */
/** She is not to be weighed after all: she lies as she did, and he may ask the same when he is next told to weigh. */
function notWeighed(s: Session, asked: Inquiry): string[] {
  const world = s.clock.world, n = asked.facts.away?.split("|").length ?? 0;
  delete ours(world).turnAsked;
  closeInquiry(world);
  resume(s.clock);
  return drain(s, [spoken("master", `Aye aye, sir: we'll lie at anchor${n ? `, and wait for the ${n > 1 ? "boats" : "boat"}` : ""}.`)]);
}
function belayLine(s: Session, ask: BelayAsk): string[] {
  const world = s.clock.world, was = conOf(world);
  // The last order is waiting in his question of it, "Is she to go all the same?": to belay it is a no.
  if ((ask.what === "last" || ask.what === "any") && world.officers.inquiry?.kind === "early-for-men") return answerOfficer(s, "no");
  // So is the weighing in the master's, whether to turn her head first: "or belay, and she waits for the boat". What else is in hand, a boat on the tackles, is let alone.
  const weighing = world.officers.inquiry?.kind === "turn-first" ? world.officers.inquiry : null;
  if (weighing && (ask.what === "last" || ask.what === "any" || ask.what === "anchor")) return notWeighed(s, weighing);
  const r = carryOutBelay(world, ask, s.beforeLastOrder);
  if (weighing && "refused" in r) return notWeighed(s, weighing);
  // What is in hand after a belay was not put there by an order: "belay that" again asks, or stops the one thing left.
  if (!("asked" in r)) s.beforeLastOrder = belayMarks(world);
  // The guns, the grapnels and the boats are the first lieutenant's; the course and the sail the master's.
  const his = (k: string) => k === "firing" || k === "grapnels" || k === "boat" || k === "anchor";
  const who = his(ask.what) || ("stopped" in r && r.stopped.every(his)) ? "first-lieutenant" : "master";
  if ("asked" in r) {
    s.askedBelay = r.among;
    s.held = true;
    pause(s.clock);
    return drain(s, [spoken(who, r.asked)]);
  }
  if (r.offerHoistIn) s.askedHoistIn = r.offerHoistIn;
  // What was to follow is belayed with what goes before it; and it is all there is to belay, where that cannot be (in-turn.ts).
  const waits = world.inTurn, all = waits && (ask.what === "last" || ask.what === "any" || stands(world, waits, []) === "not") ? waits : null;
  if (all) delete world.inTurn;
  if ("refused" in r) return drain(s, all ? [spoken("officer-of-the-watch", `Aye aye, sir. We'll not go on to the rest of it: ${restWords(all.rest)}.`)] : [spoken(who, r.refused)]);
  closeInquiry(world);
  resume(s.clock);
  const hands = handsWords(was, conOf(world), world);
  return drain(s, [spoken(who, `${r.done}${hands ? ` ${hands.lead ?? hands.tail}` : ""}`), ...(all ? [notGoneOn(all)] : [])]);
}

/** A line that begins as a helm order, and one that speaks of the sails. */
const STEER_LEAD = /^(?:steer|set|course|head|come|bear|keep|lay|helm|bring)\b/;
const SAIL_WORD = /\b(?:sail|sails|canvas|topsails?|courses|reef(?:ed|s)?|plain|poles|staysails?|topgallants?|royals?|jibs?|spanker)\b/;
/** The captain's word to carry on, as a report is made: the clock runs again (playtest 2026-12-11). */
/** The words of a session command, without the commas and stops a player types ("very well, carry on."). */
const sessionWords = (cmd: string, rest: string[]) => [cmd, ...rest].join(" ").replace(/[,.!?;:]/g, "").replace(/\s+/g, " ").trim();
const STATUS_WORDS = ["status report", "report", "sitrep", "ship's state", "state of the ship"];
const CARRY_ON = new Set(["aye", "aye aye", "aye sir", "carry on", "very good", "very well", "very well carry on", "very good carry on", "continue", "make it so", "very good mr bowles", "thank you carry on", "keep going", "go on", "let's go", "carry on as you are", "carry on as we are", "leave her to it", "leave them to it", "leave him to it", "leave her be"]);

/**
 * An officer's either-or question answered by naming one of its choices (the agent's UAT, 2026-12-19, the
 * coordinator's default: "Shall I heave to, or wait?" answered "wait"): the first choice is his proposal, a yes; the
 * other is a no. Yes and no answer it as before.
 */
const CHOICES: Readonly<Record<string, { yes: RegExp; no: RegExp; when: (f: Record<string, string | undefined>) => boolean; say: readonly [string, string] }>> = {
  // "If you intend to close with her, we'll just have to take it. If you want me to turn away from the fire, just say so" (T261).
  "rake-coming": {
    say: ["turn away", "hold on"],
    yes: /^(?:(?:yes|aye) )?(?:please )?turn (?:(?:us|her|the ship) )?(?:away|aside)(?: from (?:it|her|him|them|(?:(?:the|her|his|their) )?(?:fire|broadside|guns)))?(?: (?:please|then|now))?$/,
    no: /^(?:no )?(?:(?:we'?ll|we will|we shall|we must|i'?ll) )?(?:just )?(?:(?:have to )?take it|hold on|stand on)(?: then)?$|^(?:no )?(?:i|we) (?:intend|mean|want|wish) to (?:close|hold on|stand on|take it|fight|engage)(?: (?:with )?(?:her|him|them))?$/,
    when: () => true,
  },
  // "Shall we risk it, or come back tomorrow?" (T178 part 2). To come back is the right answer, and most ways of saying it
  // speak of tomorrow, of tonight or of how rough it is. A question of the captain's own is no answer.
  "surf-counsel": {
    say: ["risk it", "come back tomorrow"],
    yes: /^(?!.*(?:\btomorrow\b|\banother night\b|\bnot\b|n't\b|\bnever\b|\bno\b))(?:yes |aye |very well )?(?:(?:we|we'?ll|we will|i'?ll|i will|let'?s|we must|we'?ll have to) )?(?:risk|chance) (?:it|her|them|the (?:boat|cutter|surf))(?: tonight| all the same| anyway| then)?$|^(?:yes |aye )?(?:send|take) (?:her|them|the (?:boat|cutter|passengers))(?: in(?: tonight| anyway| all the same)?| anyway| all the same)$|^(?:yes |aye )?(?:we'?ll go|go|it must be) tonight$/,
    no: /^(?!(?:what|when|how|where|why|who|will|would|is|are|can|could|call|wait until)\b)(?:.*\b(?:tomorrow|another night|next night|not tonight|too (?:rough|dangerous|risky|great a risk|much (?:surf|sea|swell|risk)))\b.*|.*\b(?:not|never|no|don'?t|won'?t|can'?t|cannot|shan'?t|mustn'?t) (?:to |take |worth )?(?:the )?(?:risk|chance|risking)\b.*|(?:we'?ll |we will )?stand (?:off|out)(?: to sea)?(?: for tonight)?|(?:we'?ll )?(?:come|go) back(?: again)?|(?:we'?ll )?wait(?: a (?:day|night))?)$/,
    when: () => true,
  },
  // The lead against the berth (doubtful-berth.ts): let go here, or go on by the lead.
  "doubtful-berth": {
    say: ["anchor here", "stand on"],
    yes: /^(?:yes )?(?:(?:anchor|let go|bring her to|let her lie)(?: (?:here|her here|the anchor|the anchor here|an anchor here|where we are|all the same|anyway))*)$/,
    no: /^(?:no )?(?:(?:stand|go|keep|carry|sail) (?:on|off|in)(?: .*)?|find out(?: .*)?)$/,
    when: () => true,
  },
  // Anchored outside the pilot's sands (channel-lie-outside.ts): to do it from there, or only till there is water on the bar.
  "lie-outside": {
    say: ["lie here", "wait for the water"],
    yes: /^(?:yes )?(?:(?:we|we'?ll|we will|i'?ll|let'?s|let us) )?(?:(?:lie|stay|stop|remain) (?:here|outside|where we are|as we are)(?: for the night| tonight)?(?: and .*boats.*)?|(?:leave it to|use|send) the boats(?: .*)?)$/,
    no: /^(?:no )?(?:(?:we|we'?ll|we will|i'?ll|let'?s|let us|we) )?(?:only )?(?:wait|we wait)(?: (?:for|till|until) .*)?$/,
    when: () => true,
  },
  // "Shall I show them two lights first?": to speak of tomorrow is to say yes to it.
  "no-word-ashore": {
    say: ["show them two lights", "go without"],
    yes: /^(?:yes )?(?:(?:show|give|make) (?:them )?(?:the )?two(?: lights?)?|(?:signal|tell|let) (?:them|the shore|the friends)(?: know)?(?: .*)?|(?:we'?ll )?(?:come back )?tomorrow(?: night)?|(?:we'?ll )?wait(?: for (?:it|the light|their light))?|do (?:so|it|that))$/,
    no: /^(?:no )?(?:(?:go|leave|stand out|sail)(?: (?:now|them|to sea|at once))* (?:without(?: (?:a word|it|signalling|the signal))?)|leave them|no (?:lights?|signal)|(?:don'?t|do not) (?:signal|show)(?: .*)?|go without)$/,
    when: () => true,
  },
  "early-for-men": {
    say: ["send her in", "keep her here"],
    yes: /^(?:yes )?(?:(?:send|let) (?:her|it|them(?: both| all)?|(?:both|all)(?: of them)?|the (?:boats?|cutter|jolly boat|launch))(?: go)?(?: in)?(?: now| all the same| anyway)?|(?:go |let her )?(?:in |go )?(?:all the same|anyway|and wait)|(?:she'?s|she is) to (?:go|wait)(?: .*)?)$/,
    no: /^(?:no )?(?:keep her(?: here)?|(?:we'?ll |let'?s )?wait(?: .*)?|not yet)$/,
    when: () => true,
  },
  "no-light": {
    say: ["wait for it", "send her in"],
    yes: /^(?:yes )?(?:we'?ll |we will |let'?s )?wait(?: then| for (?:it|them|their light|the light|the signal)| till (?:they show it|we see it|it shows))?$/,
    no: /^(?:no )?(?:send (?:her|them|it|the (?:boat|cutter|passengers))(?: in(?: now| all the same| anyway)?| now| all the same| anyway)|go in(?: now| anyway)?|(?:we'?ll|we will) not wait(?: for it)?|(?:don'?t|do not) wait(?: for it)?|in with (?:her|them)|land them(?: now| anyway)?)$/,
    when: () => true,
  },
  "call-offered": {
    say: ["call me", "no"],
    yes: /^(?:yes )?(?:(?:do|please) )?(?:call me(?: then| when it shows| when you see it)?|wake me(?: then| when it shows)?|(?:we'?ll |let'?s )?wait(?: then| for (?:it|the light|their light)| till (?:it shows|then|we see it))?)$/,
    no: /^(?:no )?(?:(?:don'?t|do not) call me|I'?ll (?:stay|be) on deck)$/i,
    when: () => true,
  },
  "way-on-for-boat": {
    say: ["heave to", "wait"],
    yes: /^(?:heave (?:her )?to(?: then| for (?:it|her|the boat))?|bring her to)$/,
    no: /^(?:wait|we'?ll wait|wait (?:then|for (?:it|the way(?: to come off)?)|a while|till it'?s off)|stand on|keep (?:her )?going)$/,
    when: (f) => f.lower === "yes",
  },
  "prize-waiting": {
    say: ["send her", "she'll keep"],
    yes: /^(?:send|signal) (?:the |her |our |a )?(?:boat|cutter|jolly boat|launch|her|it|them|one)?(?: to (?:her|him|the \w+))?(?: now| over| across)?$/,
    no: /^(?:she'?ll keep|she will keep|let her keep|she can keep|keep|wait|later|leave her(?: for now)?|not yet|after(?:wards)?)$/,
    when: (f) => !!f.enemy,
  },
};

/**
 * "Lower her now" (T147 fault 5, the user's option (a)): the third answer to the master's "heave to, or wait?" asked of a
 * plain hoist out, which lowers her with the way on and takes the risk of her being stove.
 */
const LOWER_NOW = /^(?:lower (?:her|it|the (?:boat|cutter|launch|jolly boat|pinnace|gig|yawl))(?: away)?(?: now)?|lower away|lower now|lower her anyway|chance it)$/;
const lowerNowAsked = (q: { kind: string; facts: Record<string, string | undefined> }) => q.kind === "way-on-for-boat" && q.facts.now === "yes";

/** What the captain may say to M. de Kergoat (kergoat-leave.ts); and the paper on which what he says is laid, with the picture of him and a button for each. */
const HIS_ANSWERS = [AS_YOU_SEND, SOUND_OR_NONE];
const kergoatPaper = (s: Session, line: string): string[] => reading(s, { title: "M. de Kergoat", lines: [line], shows: "kergoat-news", unasked: true, ...(leaveWanted(s.clock.world) ? { buttons: HIS_ANSWERS.map((x) => ({ words: `"${x}."`, line: x, shuts: true as const })) } : {}) });

/** The two answers a question offering two courses takes, for the prompt (T147, 4), or null for a yes-or-no question. */
function choiceWords(q: { kind: string; facts: Record<string, string | undefined> }): string | null {
  if (q.kind === "leave-aboard") return HIS_ANSWERS.join("; ");
  const c = CHOICES[q.kind];
  if (!c || !c.when(q.facts)) return null;
  // The last night they wait: there is no tomorrow to come back on.
  if (q.kind === "surf-counsel" && q.facts.last) return "risk it; wait";
  return lowerNowAsked(q) ? `${c.say[0]}; ${c.say[1]}; lower her now` : `${c.say[0]}; ${c.say[1]}`;
}

/**
 * The captain's "lower her now": the question closed, the boat lowered with the way on, and the risk said. It is taken
 * too while a boat waits at the falls with no question open, as he says when she is ready (T187, 5).
 */
function lowerNow(s: Session, text: string): string[] | null {
  const world = s.clock.world, open = world.officers.inquiry, q = open && lowerNowAsked(open) ? open : null;
  if (!q && !heldForWay(world)) return null;
  const said = text.toLowerCase().replace(/[.,!?;:]+/g, " ").replace(/\bsir\b/g, "").replace(/\s+/g, " ").trim();
  if (!LOWER_NOW.test(said)) return null;
  const entry: CommandEntry = { t: world.t, line: text };
  s.history.push(entry);
  if (s.record) appendFileSync(s.record, JSON.stringify(entry) + "\n");
  note(s, { kind: "answer", answer: "no", tier: "lexicon" });
  noteCaptain(world);
  if (q) {
    s.lastAsked = null;
    answerQuestion(world, "no");
  }
  resume(s.clock);
  hookOnWhen(ours(world).boats, "now");
  return drain(s, [spoken("master", "Lower away, aye aye, sir: she may be stove against the side as she takes the water.")]);
}

/**
 * The answer to "Shall we risk it, or come back tomorrow?" (T178 part 2): yes risks the boat, and carries out the order
 * to land if he asked before it; no leaves the landing for tonight, which ends the night. And yes to the master's
 * question whether to leave a fair night. Null for any other question or answer.
 */
function answerLanding(s: Session, asked: Inquiry | null, answer: ReplyKind): string[] | null {
  const world = s.clock.world;
  // M. de Kergoat has his answer (kergoat-leave.ts): he thanks the captain; or disputes it, and asks again, the clock standing; or will be put on shore.
  if (asked?.kind === "leave-aboard") {
    if (answer !== "yes" && answer !== "no") { pause(s.clock); return drain(s, [STILL_ASKS]); }
    const how = answerLeave(world, answer === "yes"), said = answeredWords(world, how);
    if (how === "disputes") pause(s.clock);
    return drain(s, how === "disputes" ? kergoatPaper(s, said) : [said]);
  }
  if (asked?.kind === "surf-counsel" && answer === "yes") {
    riskTheBoat(world);
    const order = asked.proposal.kind === "risk-boat" ? asked.proposal.order : undefined;
    return drain(s, order ? carryOutDeck(world, order) : [spoken("first-lieutenant", "Aye aye, sir. I'll pick the cutter's crew myself, and we'll send her in when you give the word.")]);
  }
  // Called when their light shows (call-offer.ts): it is "wait for the light", said for him.
  if (asked?.kind === "call-offered" && answer === "yes") return waitFor(s, { kind: "wait-for", what: "light" });
  // A boat for the soldiers before anybody has shown (2026-12-29): yes sends her in to wait for them.
  if (asked?.kind === "early-for-men" && asked.proposal.kind === "send-early") return drain(s, answer === "yes" ? [asked.proposal.order, ...(asked.proposal.also ?? [])].flatMap((x) => carryOutDeck(world, { ...x, ...(asked.facts.four ? { without: true as const } : {}) } as typeof x))
    : [spoken("first-lieutenant", `Aye aye, sir. ${asked.facts.both ? "They'll stay as they are" : "She'll stay as she is"} till they show.`)]);
  // The four not to go in the boat got ready, or ordered in (seats.ts): she goes without them, if she was ordered in.
  if (asked?.kind === "seats-offered" && asked.proposal.kind === "embark" && answer === "no") {
    fourStay(world, asked.proposal.boat);
    const then = asked.proposal.then;
    if (then) return drain(s, carryOutDeck(world, { kind: "take-off", boat: asked.proposal.boat, named: true, party: "soldiers", without: true }));
  }
  if (asked?.kind === "four-next" && asked.proposal.kind === "four-in" && answer === "no") fourStay(world, asked.proposal.boat);
  if ((asked?.kind === "launch-offered" || asked?.kind === "boat-idle") && answer === "yes" && asked.proposal.kind === "send-early") return drain(s, carryOutDeck(world, asked.proposal.order));
  // The light not seen (T187, 2): not to wait carries out the order he gave; to wait keeps it till the light shows (T247).
  if (asked?.kind === "no-light" && asked.proposal.kind === "wait-for-light") {
    if (answer === "no" && world.service) world.service.lightAsked = true;
    return drain(s, answer === "no" ? carryOutDeck(world, asked.proposal.order) : [spoken("first-lieutenant", waitForLight(world, asked.proposal.order))]);
  }
  if (leaveWanted(world) && answer && (asked?.kind === "no-word-ashore" || (answer === "yes" && (asked?.kind === "leave-the-night" || asked?.kind === "friends-gone")))) return answerHimFirst(s);
  // Before the night is left, two lights to the friends ashore (T225): no leaves them with no word, and it is kept that he was told.
  if (asked?.kind === "no-word-ashore") {
    if (answer !== "yes" && answer !== "no") return null;
    if (answer === "yes") return twoLightsFirst(s);
    world.service!.unsignalled = true;
    s.pending.push(spoken("master", outWords(world)));
    endTheDayNow(s, leaveForTonight(world));
    return drain(s);
  }
  if ((asked?.kind !== "surf-counsel" || answer !== "no") && ((asked?.kind !== "leave-the-night" && asked?.kind !== "friends-gone") || answer !== "yes")) return null;
  // The last night they wait (T218): there is no tomorrow to come back on.
  if (asked.kind === "surf-counsel" && !mayComeAgain(world)) return drain(s, [spoken("first-lieutenant", "Aye aye, sir: we'll lie off, and see if it goes down. They'll not wait past daybreak.")]);
  // At the pickup his question has the two lights in it, and yes to it is yes to them: she goes when they have been seen (2026-12-29).
  if (asked.kind === "surf-counsel" && owedWord(world) && world.service?.how === "take-off") return twoLightsFirst(s);
  if (offerToSignal(world)) { pause(s.clock); return drain(s, [spoken("first-lieutenant", inquiryWords(world.officers.inquiry!, world))]); }
  s.pending.push(spoken("master", outWords(world)));
  endTheDayNow(s, leaveForTonight(world));
  return drain(s);
}

/** What would end the night is put by until M. de Kergoat has his answer: his question again, and the clock waits. */
function answerHimFirst(s: Session, said: string[] = []): string[] {
  closeInquiry(s.clock.world);
  pause(s.clock);
  return [...said, ...drain(s, [STILL_ASKS])];
}

/** Two lights to those ashore, and the night left when they have been seen: now, or when their own light shows, or shows again. */
function twoLightsFirst(s: Session): string[] {
  const world = s.clock.world, told = tellTomorrow(world);
  if (told === "wait") return drain(s, [spoken("first-lieutenant", "Aye aye, sir: we'll wait for it, and I'll show them the two myself.")]);
  if (told !== "told") return drain(s, [spoken("signal-midshipman", `Two lights toward the shore, sir. ${told.shown && told.unseen ? unseenWords(told.unseen) : ""}`.trim())]);
  s.pending.push(spoken("signal-midshipman", "Two lights toward the shore, aye aye, sir. Theirs has gone in."), spoken("master", outWords(world)));
  endTheDayNow(s, leaveForTonight(world));
  return drain(s);
}

function choiceAnswer(q: { kind: string; facts: Record<string, string | undefined> }, text: string): "yes" | "no" | null {
  if (q.kind === "leave-aboard") return readLeave(text);
  const c = CHOICES[q.kind];
  if (!c || !c.when(q.facts)) return null;
  const said = text.toLowerCase().replace(/’/g, "'").replace(/[.,!?;:]+/g, " ").replace(/\bsir\b/g, "").replace(/\s+/g, " ").trim();
  return c.yes.test(said) ? "yes" : c.no.test(said) ? "no" : null;
}

/** What the officer says to a line he could not place, naming the order he did recognise. */
function notUnderstood(s: Session, text: string, verbs?: string[]): string {
  const presets = Object.keys(ours(s.clock.world).cls.presets);
  // Only a line that is plainly about the helm or the sails is answered so (playtest 2026-12-11: "what do you
  // make of her?" and "signal the Marie-Jeanne to take course 150" were not).
  if (verbs?.length === 1 && verbs[0] === "steer" && STEER_LEAD.test(text)) return `Steer what course, sir? (${text.replace(/^\S+\s*/, "")})`;
  if (verbs?.length === 1 && verbs[0] === "make-sail" && SAIL_WORD.test(text)) return `No such sail plan, sir. Try: ${presets.join("; ")}`;
  // In a lesson the words that will be understood are beside him (learning-the-ropes.md).
  if (s.learn?.lesson && !s.learn.over) return "I don't understand, sir. (The book says what is best done now, with the words for it: press it, or Alt+B.)";
  // What he spoke of is known, if not what he would have done with it: the page of help with the words for that (2027-01-01).
  const about = topicSpokenOf(text);
  return about ? `I don't understand, sir. (help ${about} has the words for it; help lists everything.)` : "I don't understand, sir. (help lists the orders)";
}

/** "Begin the landing", "begin the raid": an order to the ship, and no exercise on working up's board (misread-orders.md). */
const BEGUN_ORDER = /^(?:the |a |our )?(?:landing|raid|attack|assault|loading|ferry|bringing)\b/;

/** The session's own commands (time, reports, dev mode), as opposed to orders to the ship. */
function isCommand(s: Session, cmd: string, rest: string[], arg: string, asked: boolean): boolean {
  const alone = rest.length === 0;
  if (asked && alone && YES_NO.includes(cmd)) return true;
  const count = rest.length <= 1 && (alone || /^\d+(?:\.\d+)?$/.test(rest[0]!));
  if (cmd === "help" || cmd === "?" || termAsked([cmd, ...rest].join(" "))) return true;
  if (alone && ["status", "st", "sails", "marks", "orders", "course", "chart", "pause", "resume", "go"].includes(cmd)) return true;
  if (cmd === "night" && rest.join(" ") === "orders") return true;
  if (!asked && CARRY_ON.has(sessionWords(cmd, rest))) return true;
  if (STATUS_WORDS.includes(sessionWords(cmd, rest))) return true;
  if (stationWord(cmd, rest)) return true;
  if (!asked && (civility(s, [cmd, ...rest].join(" ")) || gameAsked([cmd, ...rest].join(" ")) || signalAsked(s.clock.world, [cmd, ...rest].join(" ")))) return true;
  if (eraseWords(cmd, rest)) return true;
  if (cmd === "study" && rest.length > 0) return true;
  if (cmd === "directions" && (alone || (rest.length === 1 && /^\d+$/.test(rest[0]!)))) return true;
  if (readBelay([cmd, ...rest].join(" ")) && !readsAsDeck(s, arg ? `${cmd} ${arg}` : cmd)) return true;
  if (takesOver([cmd, ...rest].join(" "))) return true;
  if ((alone && (cmd === "board" || cmd === "abandon")) || (cmd === "begin" && !alone && !BEGUN_ORDER.test(arg.toLowerCase()))) return true;
  if (cmd === "letters" && (alone || (rest.length === 1 && rest[0] === "all"))) return true;
  // Working up's day (the board): "that will do for today" is the game's. Everywhere else it is the order to go home, read by the parser (going-home.ts).
  if (endsTheDay(cmd, rest) && s.clock.world.board) return true;
  if (/^x\d+$/.test(cmd) && alone) return true;
  if ((cmd === "next" || cmd === "wait") && count) return true;
  if (cmd === "wait" && waitMinutes(rest.join(" ")) !== null) return true;
  if (callWords(cmd, rest) !== null) return true;
  if (cmd === "dev" && !s.players && (alone || (rest.length === 1 && ["on", "off"].includes(rest[0]!)))) return true;
  if (cmd === "autopause" && (alone || (rest.length === 1 && ["on", "off", ...AUTO_PAUSE_MODES].includes(rest[0]!)))) return true;
  return s.dev && devHandles(s, cmd, arg);
}

function sessionCommand(s: Session, cmd: string, rest: string[], arg: string, asked: boolean): string[] | null {
  const world = s.clock.world;
  if (asked && YES_NO.includes(cmd)) return cmd.startsWith("y") ? runOn(s) : [spoken("master", "Very good, sir.")];
  if (cmd === "help" || cmd === "?") return helpRead(s, arg);
  const civil = civility(s, [cmd, ...rest].join(" ")) ?? gameAsked([cmd, ...rest].join(" ")) ?? signalAsked(world, [cmd, ...rest].join(" "));
  if (civil) { note(s, { kind: "question" }); return civil; }
  const to = stationWord(cmd, rest);
  // Where a night begins at the chart (`planning`), he is on the ship's books on deck already, and in his cabin on the page till the clock runs: going up is what the page's button does.
  if (to === "deck" && world.channel?.planning && s.clock.paused) { resume(s.clock); return [`Carry on (×${s.clock.rate}).`]; }
  if (to) {
    // Words aboard (T108): "go downstairs" is going below; the officer of the watch says the sea's word once a game.
    const place = landsmanPlace([cmd, ...rest].join(" ")), went = goToStation(s, to);
    if (!place?.note) return went;
    note(s, { landsman: [place.id] });
    const told = (s.seaWordsSaid ??= new Set());
    if (told.has(place.id)) return went;
    told.add(place.id);
    return [...went, spoken("officer-of-the-watch", landsmanRow(place.id)!.note!)];
  }
  const rub = eraseWords(cmd, rest);
  if (rub) return erase(s, rub);
  if (cmd === "study" && rest.length) return studyCommand(s, rest);
  if (cmd === "chart") return chartWords(s);
  if (cmd === "directions") return directionsWords(s, rest[0]);
  if (cmd === "status" || cmd === "st" || STATUS_WORDS.includes(sessionWords(cmd, rest))) return status(s);
  if (CARRY_ON.has(sessionWords(cmd, rest))) { resume(s.clock); return [`Carry on (×${s.clock.rate}).`]; }
  if (cmd === "sails") return [Object.keys(ours(world).cls.presets).join("; "), ...canvasOut(world)];
  const term = termAsked([cmd, ...rest].join(" "));
  if (term) return [term];
  if (cmd === "marks") return marks(s);
  if (cmd === "night" && rest.join(" ") === "orders") return [nightOrdersWords(world)];
  if (cmd === "orders") {
    const text = ordersText(world);
    const written = text.flatMap((p, i) => (i ? ["", p] : [p])), standing = [...howTheyStand(world), ...inHand(world)];
    if (!written.length && !standing.length) return [spoken("first-lieutenant", "There are no written orders, sir.")];
    return reading(s, { title: "Your orders", lines: [...written, ...(written.length && standing.length ? [""] : []), ...standing] });
  }
  if (cmd === "course") return course(s);
  const day = endsTheDay(cmd, rest);
  if ((cmd === "board" || cmd === "begin" || cmd === "abandon" || cmd === "letters") && !world.board) return [spoken("first-lieutenant", "There's no working-up board in these orders, sir.") + (s.players ? "" : " (npm start working-up)")];
  if (day) return endTheDay(s);
  if (cmd === "letters") return letters(s, rest[0] === "all");
  if (cmd === "board") return boardList(s);
  if (cmd === "begin") return begin(s, arg);
  if (cmd === "abandon") {
    const ex = trialInHand(world);
    if (!ex) return [spoken("first-lieutenant", "We have no exercise in hand, sir.")];
    abandonTrial(world);
    return [spoken("first-lieutenant", `Very good, sir. We give up ${lowerFirst(ex.title)}.`)];
  }
  if (cmd === "pause") { pause(s.clock); return ["Paused."]; }
  if (cmd === "resume" || cmd === "go") { resume(s.clock); return [`Carry on (×${s.clock.rate}).`]; }
  if (/^x\d+$/.test(cmd)) {
    const rate = Number(cmd.slice(1));
    if (!isRate(rate)) return [`Rates: any whole number from x${MIN_RATE} to x${MAX_RATE} (x5, x7, x20).`];
    s.clock.rate = rate;
    resume(s.clock);
    return [`Time ×${rate}.`];
  }
  if (cmd === "autopause") {
    if (rest[0] === undefined) return [`Auto-pause is ${s.clock.autoPause} (autopause normal, aggressive or off).`];
    s.clock.autoPause = rest[0] === "on" ? "normal" : (rest[0] as AutoPause);
    return [AUTO_PAUSE_WORDS[s.clock.autoPause]];
  }
  if (cmd === "next") {
    // At the moment that an officer has asked in the pilot's channel, his question is put once more before the night goes on without it: the tide waits for neither, and
    // "next" ran by the pilot's "Shall we stand in for the entry?" and the master's of the light at the bar (a newcomer's play, 2026-12-30). The second runs on.
    const put = world.officers.inquiry;
    // He is not left standing at the gangway for a word (kergoat-leave.ts): "next" never runs past him.
    if (rest[0] === undefined && put?.kind === "leave-aboard") return [STILL_ASKS];
    if (rest[0] === undefined && world.channel && put?.at === world.t && s.nextPut !== inquiryKey(put)) { s.nextPut = inquiryKey(put); return [spoken(put.role, inquiryWords(put, world))]; }
    // A boat lying idle with men on the beach waits for his word, and the tide for neither: the second "next" ran on fifty-six minutes with her alongside (an independent player's nights, 2027-01-01).
    if (rest[0] === undefined && put?.kind === "boat-idle") return [spoken(put.role, mustAnswer(inquiryWords(put, world)))];
    const step = rest[0] === undefined ? stepForNext(world) : null;
    if (step) return [spoken("first-lieutenant", step)];
    // Among the French fleet by night he waits for what is seen, not for a course to be steadied on or a sail set (the-false-lights.md).
    if (rest[0] === undefined && ((world.nightFleet && !world.nightFleet.ended) || (world.sortie && !world.sortie.watch.over) || (world.handToHand && !world.handToHand.ended) || (world.picket && !world.picket.watch?.over))) return compress(s, NEXT_LIMIT, !!ours(world).order && !["steer", "make-sail", "full-and-by"].includes(ours(world).order!.spec.kind));
    // With a boat away on a landing, there is something to wait for, and no need to ask (T178 part 4).
    if (rest[0] !== undefined || objectiveInHand(world) || errandBoat(world) || shuttles(soldiersOf(world)?.ferried).length || anchorInHand(world) || (world.service && !world.service.ended)) return rest[0] !== undefined ? compress(s, Number(rest[0]) * 60, true) : runOn(s);
    s.askedNext = true;
    s.askedNextAt = world.t;
    // Typed again from habit, it is no answer (the rule of 2026-12-03), and he says what is (T187, 8).
    // The night's work done, there is nothing to wait for but the run out to sea (T226).
    // But in the pilot's channel she has still to be got out: the jolly boat waited for, or the next step told.
    const inChannel = (channelStage(world) ?? "offing") !== "offing", jolly = world.channel?.guide?.stage;
    if (errandDone(world) && inChannel && ours(world).crew.moored) {
      if (jolly === "lowering" || jolly === "going") return compress(s, NEXT_LIMIT, true);
      // Told once: "next" again is to run on, and he is asked whether to.
      const step = tellStep(world);
      if (step) { s.askedNext = false; return [spoken("first-lieutenant", step)]; }
    }
    // Some of the soldiers to be had from outside the sands: that first, and told once.
    if (nightDone(world) && !inChannel && ours(world).crew.moored && tripsFor(world)?.boats.some((b) => b.trips)) {
      const step = tellStep(world);
      if (step) { s.askedNext = false; return [spoken("first-lieutenant", step)]; }
    }
    // Over the bar with the jolly boat pulling after her: the way is to be taken off her first, and then she is waited for (docs/review/mission-2-whole.md: "nothing
    // here to wait for", and the captain's yes to that left them to find their own way to Jersey).
    if (nightDone(world) && !inChannel && guideAway(world)) {
      s.askedNext = false;
      if (ours(world).ship.u <= PICKS_UP) return compress(s, NEXT_LIMIT, true, undefined, () => !guideAway(world));
      const step = tellStep(world) ?? levelStep(world)?.remind;
      if (step) return [spoken("first-lieutenant", step)];
      // Not well clear of the sands yet, where she lies to for her: on till there is a word to say of it ("there's nothing here to wait for", said twice with the boat on her way back; an independent player's nights, 2027-01-01).
      const ran = compress(s, NEXT_LIMIT, true, undefined, () => !guideAway(world) || !!levelStep(world)?.remind);
      const then = guideAway(world) && !s.clock.interrupt && !s.dayEnded ? tellStep(world) : null;
      if (then) ran.splice(-1, 0, spoken("first-lieutenant", then));
      return ran;
    }
    // He has said no to that: he is asked whether to run on, and not that again.
    if (nightDone(world) && !inChannel && !world.levelOrders?.refused?.includes(OUT_OF_IT)) {
      // Told of the soldiers already, and "next" again: it is not true that there is nothing to wait for (played from outside, 2026-12-28).
      const men = ours(world).crew.moored && tripsFor(world)?.boats.some((b) => b.trips);
      const words = men ? "There's time yet for the boats to bring some of the soldiers off, sir. Shall we leave them, and stand out to sea? (stand out to sea; or send the cutter and the jolly boat for the soldiers)"
        : `${errandDone(world) ? "The night's work is done, sir, and there's nothing here to wait for" : "There's no more to be done here tonight, sir"}. Shall we stand out to sea? (stand out to sea${s.inCareer ? "" : "; or quit"})`;
      // A yes is to that, and not to running on; it ran the clock on, and he asked again.
      if (world.levelOrders) { s.askedNext = false; world.levelOrders.proposed = { words, t: world.t, key: OUT_OF_IT }; }
      return [spoken("first-lieutenant", words)];
    }
    // An officer's question is open, with its own yes and no beside it: it is put again, once, and no other yes is asked for over it; "next" after that is to run on.
    const open = world.officers.inquiry;
    if (open && s.nextPut !== inquiryKey(open)) { s.askedNext = false; s.nextPut = inquiryKey(open); return [spoken(open.role, inquiryWords(open, world))]; }
    // In the pilot's channel she is on her way out, or shut in and waiting for the morning tide: the bar, the lead, the lights and the officers call him, and he is asked for no yes.
    const outward = inChannel && (ours(world).crew.moored ? !!shutIn(world) : !ours(world).ship.aground);
    if (runsOn(world) || outward) { s.askedNext = false; return runOn(s); }
    if (s.nextToldToday) { s.askedNext = false; return runOn(s); }
    s.nextToldToday = true;
    return [spoken("master", nextQuestion(world))];
  }
  const call = callWords(cmd, rest);
  if (call !== null) return callAt(s, call);
  if (cmd === "wait") return compress(s, (rest.length === 0 ? 10 : waitMinutes(rest.join(" "))!) * 60, false);
  const ask = readBelay([cmd, ...rest].join(" "));
  if (ask) return belayLine(s, ask);
  const mine = takesOver([cmd, ...rest].join(" "));
  if (mine) return [spoken("master", takeOver(s.clock.world, mine))];
  if (cmd === "dev" && !s.players) { s.dev = rest[0] !== "off"; return [`Dev mode ${s.dev ? "on" : "off"}.`]; }
  return s.dev ? devCommand(s, cmd, rest, arg) : null;
}

/** The soldiers that came aboard the ship we are fighting (B8). */
const theirSoldiers = (world: World): number => world.ships.find((v) => v !== ours(world) && v.soldiers)?.soldiers?.began ?? 0;
/** All this game was begun with, as a command log's header keeps it, and the journal's start record: enough to lay the same game again. */
function gameHeader(s: Session): CommandLogHeader {
  return {
    type: "commands", v: COMMAND_LOG_VERSION, scenario: s.meta.scenario ?? "demo", seed: s.meta.seed ?? 1, autoPause: s.startAutoPause,
    ...(s.meta.station ? { station: s.meta.station } : {}),
    ...(s.startProgress ? { progress: s.startProgress } : {}),
    ...(s.meta.damage ? { damage: s.meta.damage } : {}),
    ...(s.meta.escorts ? { escorts: s.meta.escorts } : {}),
    ...(s.meta.calm ? { calm: true as const } : {}),
    ...(s.clock.world.nerve ? { nerve: true as const } : {}),
    ...(s.clock.world.boarding ? { boarding: true as const } : {}),
    ...(s.clock.world.judging ? { judged: true as const } : {}),
    ...(s.clock.world.temper ? { company: { ...s.clock.world.temper } } : {}),
    ...(s.clock.world.spirits ? { spirits: s.clock.world.spirits } : {}),
    ...(s.clock.world.mood ? { mood: { ...s.clock.world.mood } } : {}),
    ...(s.clock.world.skills ? { skills: { ...s.clock.world.skills } } : {}),
    ...(s.meta.night !== undefined ? { night: s.meta.night } : {}),
    ...(s.meta.hour !== undefined ? { hour: s.meta.hour } : {}),
    ...(s.meta.cove ? { cove: s.meta.cove } : {}),
    ...(s.meta.marines ? { marines: s.meta.marines } : {}),
    ...(s.meta.royalists ? { royalists: s.meta.royalists } : {}),
    ...(ours(s.clock.world).soldiers ? { soldiers: ours(s.clock.world).soldiers!.began } : {}),
    ...(theirSoldiers(s.clock.world) ? { herSoldiers: theirSoldiers(s.clock.world) } : {}),
    ...(s.meta.blow ? { blow: s.meta.blow } : {}),
    ...(s.meta.stranger === false ? { stranger: false as const } : {}),
    ...(s.meta.raid ? { raid: s.meta.raid } : {}),
    ...(s.meta.pickup ? { pickup: s.meta.pickup } : {}),
    ...(s.meta.anchorage ? { anchorage: s.meta.anchorage } : {}),
    ...(s.meta.look ? { look: s.meta.look } : {}),
    ...(s.meta.chartNotes ? { chartNotes: s.meta.chartNotes } : {}),
    ...(s.meta.nextTaught ? { nextTaught: true as const } : {}),
    ...(s.clock.world.peopleChanged && s.clock.world.people ? { people: s.clock.world.people.filter((p) => p.role !== "pilot") } : {}),
  };
}

/** `record <file>`: write the command log so far and keep it up; `record off` ends it. */
function record(s: Session, file: string | null): string[] {
  if (!file) {
    if (!s.record) return ["Not recording."];
    appendFileSync(s.record, JSON.stringify({ type: "end", t: s.clock.world.t }) + "\n");
    const was = s.record;
    s.record = null;
    return [`Recording to ${was} ended.`];
  }
  writeFileSync(file, [gameHeader(s), ...s.history].map((r) => JSON.stringify(r)).join("\n") + "\n");
  s.record = file;
  return [`Recording orders to ${file} (${s.history.length} so far). Replay with npm start -- --replay ${file}`];
}

const AUTO_PAUSE_WORDS: Record<AutoPause, string> = {
  normal: "Auto-pause normal: the clock stops for trouble, questions and objectives, not for sail set or a tack done.",
  aggressive: "Auto-pause aggressive: the clock stops after every report, sail set and tacks done included.",
  off: "Auto-pause off.",
};

/** The clock to be hurried, or the day begun again, in a player's own words: neither is an order, and the control is named for him (mission-1-newcomer.md). */
function gameAsked(said: string): string[] | null {
  const words = said.replace(/[^a-z' ]/gi, "").trim().toLowerCase();
  if (/^(?:can (?:i|we) |please |let's |how do i |make )?(?:speed|hurry|fast forward|skip|jump|advance|run)(?: up)?(?: the)?(?: (?:time|clock|game|things|ahead|forward|on))+(?: (?:up|ahead|faster|forward))?$|^(?:make )?(?:time|the clock|the game) (?:go |run |pass )?(?:faster|quicker)$|^fast forward$|^faster time$|^(?:make|let|have) (?:the )?(?:time|hours?|clock) (?:go by|pass|run|run on|go on|move|go)$|^pass (?:the )?time$/.test(words))
    return ["(x20 hurries the clock, any number to x100, and x1 is a second for a second. next runs on until something happens, and wait 10 for ten minutes.)"];
  if (/^(?:can (?:i|we) |please |i want to |let me |how do i )?(?:start|begin|try|do|play|restart)(?: (?:this|it|that|the (?:mission|day|level|game|fight|battle)))?(?: (?:over|again|afresh|from the (?:beginning|start)))(?: again)?$|^(?:can (?:i|we) |please |i want to |how do i )?(?:restart|reset)(?: (?:this|it|the (?:mission|day|level|game)))?$/.test(words))
    return ["(quit leaves this unfinished. Choose it again at the menu, or go on with your career there, and it begins again from the first.)"];
  return null;
}

const NO_ANSWER = spoken("first-lieutenant", "We've no answer to give her, sir: it's not in our books. We can gain time while she waits for one. (gain time)");

/** "What can we answer?" (found in play, 2026-12-30): to the lugger's lights or a hail, what may be said back; to a signal, what it was, the midshipman seeing to the pendant; to nothing, that nothing has been made to us. */
function answerWords(world: World): string {
  const lugger = luggerComing(world);
  if (lugger?.how === "challenge" || lugger?.how === "hail") return spoken("first-lieutenant", comingWords(lugger));
  if (world.convoy?.challenge && !world.convoy.challenge.ended) return NO_ANSWER;
  if (hailedByCorvette(world)) return spoken("first-lieutenant", frenchSpeaker(world) ? "She wants to know what ship we are, sir, and it must be said in French. (hail her in French)" : "She wants to know what ship we are, sir, and none of us has the French to tell her.");
  return lastSignalWords(lastSignal(world));
}

/** The French private signal, and what we are to do about it: we have no answer to it, and can gain time (the-private-signal.md). */
function signalAsked(world: World, said: string): string[] | null {
  const c = world.convoy?.challenge;
  if (!c || c.ended) return null;
  const words = said.replace(/[^a-z' ]/gi, "").trim().toLowerCase();
  if (!/^(?:(?:can|could|should|shall|do|must) (?:we|i) )?(?:answer|reply to|respond to)(?: (?:her|the|that|this|their|its|french|private))* ?(?:signals?|flags|hoist|challenge)?(?: (?:somehow|with something|in any way))?$|^(?:what|how) (?:can|could|should|shall|do|must|would) (?:we|i) (?:answer|reply|respond)(?: (?:to )?(?:her|it|that|the signal|her signal|that signal|them))?$/.test(words)) return null;
  return [NO_ANSWER];
}

/** What is said to a man before anything is asked of him: a newcomer's first line as often as not (learning-the-ropes.md). */
function civility(s: Session, said: string): string[] | null {
  const words = said.replace(/[^a-z' ]/gi, "").trim().toLowerCase(), h = Number(clockTime(s.clock.world.t).slice(0, 2));
  if (/^(?:hello|hi|hey|ahoy|good (?:morning|day|afternoon|evening)|hello there|ahoy there)(?: (?:sir|master|gentlemen|everyone|all|mr \w+|there))?$/.test(words))
    return [spoken("master", `Good ${h < 12 ? "morning" : h < 18 ? "afternoon" : "evening"}, sir. She's yours when you want her. ("what do I do now?")`)];
  if (/^(?:who are you|who's there|who is there|who is on deck|who's on deck|who are my officers|who am i talking to|what are your names|what is your name|what's your name)$/.test(words))
    return [spoken("master", "The sailing master, sir. I see to the sailing of her, and where she is."), spoken("first-lieutenant", "And I to the people and the guns, sir. Say what you want done, and it will find the man whose work it is.")];
  if (/^(?:ok|okay|thanks|many thanks|well done|good|great|good work|good job|nice|nice work|sorry|my mistake|no thanks|never mind)(?: (?:sir|everyone|all|mr \w+))?$/.test(words)) return [spoken("officer-of-the-watch", "Sir.")];
  return null;
}
/** "go below", "below", "go on deck", "on deck": where the captain is to go (the-chart-table.md, model 1). */
function stationWord(cmd: string, rest: string[]): Where | null {
  const words = [cmd, ...rest].join(" ");
  if (words === "go below" || words === "below") return "below";
  if (words === "go on deck" || words === "on deck") return "deck";
  return landsmanPlace(words)?.to ?? walkSaid(words);
}

/** What the captain rubs out (the-chart-table.md, model 4). */
type Rub = { all: true } | { older: number } | { mark: string } | { name: string };

const SPAN: Record<string, number> = { minute: 60, hour: 3600, day: 86400 };

/**
 * A study the deck page asks for as the glass is held on her (T126): carried out as the typed control is, and journalled
 * with what it showed or why not, since the page's studies are not lines the captain typed (the user's Furet, never
 * studied, could not be told from the journal). The words it gives back are not shown: the frame carries the study.
 */
export function studyFromPage(s: Session, line: string): string[] {
  const out = execute(s, line);
  if (s.journal) {
    const world = s.clock.world, words = line.trim().split(/\s+/).slice(1).filter((w) => w !== "harm" && w !== "steady" && w !== "found");
    const vessel = words.join(" ");
    const shown = captainFrame(world).things.find((t) => t.id === vessel)?.study;
    const rec: JournalRecord = {
      rec: "study", t: world.t, wall: new Date(s.journal.now()).toISOString(), line, vessel,
      ...(shown && out.length && !out[0]!.startsWith("(") ? { shown: { course: shown.course, speedKn: shown.speedKn, sails: shown.sails, ...(shown.harm !== undefined ? { harm: shown.harm } : {}) } } : { why: out.join(" ") || "nothing shown" }),
    };
    appendFileSync(s.journal.file, JSON.stringify(rec) + "\n");
  }
  return out;
}

/** A place's name as it is typed without its accents: "brehat", "le legue". */
const plainLetters = (x: string): string => x.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/-/g, " ");

/**
 * "study <mark> found": a mark on the land that the glass has been held upon till he made it out; "study <mark>": its bearing.
 * "study <vessel> [harm] [steady]": a vessel held in the middle of the glass (the-captains-view.md, "Studying a ship
 * through the glass"). The deck page sends it after two seconds' hold, and with "harm" after five; it can be typed too.
 * A game control, kept in the command log, not an order: it moves nothing.
 */
function studyCommand(s: Session, rest: string[]): string[] {
  const world = s.clock.world, words = new Set<string>(rest.filter((w) => w === "harm" || w === "steady" || w === "found"));
  const name = rest.filter((w) => !words.has(w)).join(" ").toLowerCase().replace(/^(?:the|a) /, "");
  // One of the pilot's marks: its bearing is taken, once a hold (the-pilots-channel.md, PC5).
  const mark = seesOut(world) ? markOf(world, name) : null;
  if (mark && words.has("found")) { findLandmark(world, mark); return []; }
  if (mark) return words.has("harm") ? [] : [spoken("master", takeBearing(world, mark))];
  // A thing in a harbour looked into: held in the glass it is made out. No bearing is taken of it: it is on no chart.
  const ashore = seesOut(world) && !words.has("harm") ? thingNamed(world, name) : null;
  if (ashore) return [glassOn(world, ashore)];
  // In words alone, the glass run along the shore.
  if (world.look && seesOut(world) && (name === "" || ["shore", "land", "harbour", "road", world.look.place.replace(/-/g, " "), plainLetters(world.look.name)].includes(plainLetters(name)))) return [sweepShore(world)];
  const id = studiedId(world, name) ?? name;
  const r = studyHer(world, id, { steady: words.has("steady"), harm: words.has("harm") });
  if (!r.ok) {
    return [r.why === "below" ? (upTheShrouds(world) > 0 ? "(You are in the shrouds, with both hands for yourself: the glass waits till you are there.)" : "(You are below: the glass is on deck.)") : r.why === "own-boat" ? "(Our own boat: there is nothing to study.)"
      : r.why === "not-in-sight" ? "(She is not in sight from the deck.)" : `(No vessel known as "${name}" is in sight.)`];
  }
  const f = captainFrame(world).things.find((t) => t.id === id)?.study;
  const k = ours(world).known?.list[id];
  if (!f || !k) return [];
  const who = nameOf(world, k), kn = f.speedKn, speed = kn < 0.25 ? "lying still" : `steering ${compassName(f.course)}, ${halfWords(kn)} knot${kn === 1 ? "" : "s"}`;
  const harm = r.harmTooFar ? "too far to make out her harm" : f.harm;
  // Her force counted already (T147, 13): the glass shows the captain no less than his officers made out.
  const her = world.ships.find((v) => v.id === id)!, counted = k.made?.force !== undefined && !toldByNight(world, id) ? `${stageWords(her.cls, "force")}, by her ports counted; ` : "";
  const read = r.nameRead ? [`You read her name on her stern: ${who.startsWith("the ") ? who : `the ${who}`}.`] : [];
  return [...read, `Through the glass, ${who.startsWith("a ") ? who : `the ${who.replace(/^the /, "")}`}: ${speed}; ${f.sails ?? `${counted}too far to make out her sails`}${harm ? `; ${harm}` : ""}.`];
}

/** The vessel a study names: by her id (as the deck page sends it), or by the name the ship knows her by, never her true one. */
function studiedId(world: World, name: string): string | undefined {
  const plain = (n: string | null | undefined) => (n ?? "").toLowerCase().replace(/^(?:the|a) /, "");
  const book = ours(world).known?.list ?? {};
  return world.ships.find((v) => v.id.toLowerCase() === name)?.id
    ?? world.ships.find((v) => { const k = book[v.id]; return !!k && (plain(spokenName(world, v.id)) === name || plain(nameOf(world, k)) === name); })?.id
    ?? studiedByContext(world, name);
}

/** As an order names her (T147, 13): by any name the parser knows her by ("the brig" for the brig-sloop), or "her". */
function studiedByContext(world: World, name: string): string | undefined {
  const ctx = contextFor(world), plain = (n: string) => normalise(n).text.replace(/^(?:the|a) /, "");
  if (name === "her" || name === "she") return ctx.watch?.her ?? herVessel(ctx);
  const said = plain(name);
  return ctx.marks.find((m) => (ctx.vessels ?? []).includes(m.id) && [m.name, ...m.aliases].some((n) => plain(n) === said))?.id;
}

/** "3½", "½", "6": a speed to the half knot as the deck says it. */
function halfWords(kn: number): string {
  const whole = Math.floor(kn);
  return kn === whole ? String(whole) : `${whole === 0 ? "" : whole}½`;
}

/** "erase all", "erase older than 15 minutes" (hours, days, "an hour"), "erase mark 3", "erase <name>"; "rub out" for "erase". */
function eraseWords(cmd: string, rest: string[]): Rub | null {
  const words = cmd === "rub" && rest[0] === "out" ? rest.slice(1) : cmd === "erase" ? rest : null;
  if (!words?.length) return null;
  const said = words.join(" ");
  if (said === "all" || said === "everything" || said === "the chart") return { all: true };
  const older = /^older than (\d+(?:\.\d+)?|an?|one) (minute|hour|day)s?$/.exec(said);
  if (older) return { older: (/^\d/.test(older[1]!) ? Number(older[1]) : 1) * SPAN[older[2]!]! };
  const mark = /^mark (\d+)$/.exec(said);
  if (mark) return { mark: mark[1]! };
  return { name: said.replace(/^the /, "") };
}

/** Help, to be read: the topics it names may be opened from it, and the list of them from any. */
function helpRead(s: Session, arg: string): string[] {
  const theirs = s.players ? playersHelp(arg) : null, body = theirs?.body ?? helpFor(arg), topic = theirs ? theirs.topic : findTopic(arg);
  const topics = (theirs?.topics ?? HELP_TOPICS).map((t) => t.id).filter((id) => !topic || new RegExp(`\\bhelp ${id}\\b`).test(body));
  return reading(s, { title: topic ? `Help: ${topic.title.charAt(0).toLowerCase()}${topic.title.slice(1)}` : "Help", lines: [body], ...(topics.length ? { topics } : {}), ...(topic ? { buttons: [{ words: "All the topics", line: "help" }] } : {}) });
}

/**
 * The sailing directions for the coast she is on (T104, docs/design/sailing-directions.md): a book in the cabin. With no
 * number, the sets by title and source; with one, that set's words, Faden's with his own note on his French fathoms.
 */
function directionsWords(s: Session, which?: string): string[] {
  const world = s.clock.world, c = stationOf(world);
  if (captainDown(world)) return [NO_CHART];
  if (c.at !== "below" || c.moving) return ["(The sailing directions are below. Go below to read them.)"];
  const sets = world.coast ? directionsFor(world.coast.name) : [];
  if (!sets.length) return ["(The sailing directions say nothing of this coast.)"];
  if (which === undefined)
    return reading(s, { title: "Sailing directions", choose: "directions ", lines: [`SAILING DIRECTIONS for ${world.coast!.name}:`, ...sets.map((d, i) => `  ${i + 1}. ${d.title} (${sourceWords(d)})`), `(directions 2 reads the second.)`] });
  const d = sets[Number(which) - 1];
  if (!d) return [`(There are ${sets.length} sets of directions for this coast: directions 1 to ${sets.length}.)`];
  const master = masterOnDepths(world, d);
  return [...reading(s, { title: d.title, lines: [`${d.title.toUpperCase()}: ${sourceWords(d)}`, "", ...readDirections(d).flatMap((p, i) => (i ? ["", p] : [p]))], buttons: [{ words: "The other directions", line: "directions" }] }), ...(master ? ["", spoken("master", master)] : [])];
}

const NO_CHART = "(There is no chart in the cockpit: it is in your cabin, with the master.)";

const rubbedOut = (n: number) => `(Rubbed out ${n} mark${n === 1 ? "" : "s"}.)`;

/** The eraser, at the chart table only. The printed buoys are ink. */
function erase(s: Session, rub: Rub): string[] {
  const world = s.clock.world, c = stationOf(world);
  if (captainDown(world)) return [NO_CHART];
  if ((c.at !== "below" || c.moving) && !chartOnDeck(world)) return ["(The chart is below. Go below to work on it.)"];
  // The waypoints are his own marks, and each goes by itself (T244).
  if ("all" in rub) { const n = eraseAll(world), kept = world.waypoints?.length ? " (The waypoints stay: rub each out by its name.)" : ""; return [`${n ? rubbedOut(n) : "(There is no pencil on the chart.)"}${kept}`]; }
  if ("older" in rub) { const n = eraseOlderThan(world, rub.older); return [n ? rubbedOut(n) : "(Nothing on the chart is so old.)"]; }
  if ("mark" in rub) return [eraseMark(world, rub.mark) ? rubbedOut(1) : "(There is no such mark on the chart.)"];
  const name = rub.name, same = (x: string) => x.toLowerCase().replace(/^the /, "") === name;
  const waypoint = waypointOf(world, name);
  if (waypoint) { eraseWaypoint(world, waypoint); return [rubbedOut(1)]; }
  if (eraseMarked(world, name)) return [rubbedOut(1)];
  const printed = world.objects.find((o) => same(o.name) || o.aliases.some(same));
  if (printed) return [`(${printed.name} is printed in ink.)`];
  const of = chartOf(world).marks.find((m) => same(m.name) || m.of === name)?.of;
  if (!of) return ["(There is nothing of that name on the chart.)"];
  return [rubbedOut(eraseOf(world, of))];
}

/**
 * How the captain's orders stand (the-chart-table.md, model 5), as he has been told: each part, its
 * state, the time and the line that told him, and the first lieutenant's warnings against it.
 */
function howTheyStand(world: World): string[] {
  const parts = orderBookOf(world).flatMap((x) => x.parts);
  if (!parts.length) return [];
  const out = ["How they stand:"];
  let last: Told | null = null;
  for (const p of parts) {
    out.push(p.state === "standing" ? `  ${p.words}.` : `  ${p.words}: ${p.state}${p.told ? `, ${clockTime(p.told.t)}` : ""}.`);
    // The line that told him, once where two parts were told by the same report.
    const line = p.told && p.told.event !== last?.event ? describeEvent(p.told.event, world) : null;
    if (line) out.push(`    ${line}`);
    if (p.told) last = p.told;
    for (const w of p.warnings) { const said = describeEvent(w.event, world); if (said) out.push(`    ${clockTime(w.t)}: ${said}`); }
  }
  return out;
}

/** What he has ordered and has not come about yet (T247): the boat recalled, the anchor to be let go. */
function inHand(world: World): string[] {
  const aims = aimsInHand(world), t = world.inTurn;
  return [...(aims.length ? ["In hand:", ...aims.map((a) => `  ${a.words}, ordered ${clockTime(a.at)}: ${a.stands}.`)] : []), ...(t ? [`To follow: ${restWords(t.rest)}.`] : [])];
}

/** The chart in words (the text game's chart table): each pencil mark by its number, with the time written beside it. */
function chartWords(s: Session): string[] {
  const world = s.clock.world, c = stationOf(world);
  if (captainDown(world)) return [NO_CHART];
  if ((c.at !== "below" || c.moving) && !chartOnDeck(world)) return ["(The chart is below. Go below to work on it.)"];
  const marks = chartOf(world).marks, head = `The chart, ${clockTime(world.t)}.`;
  const lead = [...pilotsPencil(world), ...castsWords(world)];
  if (!marks.length) return [`${head} Nothing in pencil: only the printed buoys.`, ...lead];
  const own = [...marks].reverse().find((m) => m.kind === "position");
  return [`${head} In pencil:`, ...marks.map((m) => `  ${m.id}. ${markWords(m, own)}, ${clockTime(m.t)}.`), ...lead];
}

/** What the pilot aboard has pencilled on the sheet (T219). */
function pilotsPencil(world: World): string[] {
  const p = world.pilot;
  return p?.notes.length ? [`  In the pilot's hand: ${p.notes.map((n) => `${n.name} ("${n.words}")`).join("; ")}.`] : [];
}

/** The casts last pencilled, newest last: the time, the depth and the bottom, as the sheet has them ("18:40 9 s"). */
const CASTS_LISTED = 8;
function castsWords(world: World): string[] {
  const casts = chartFrame(world).casts ?? [];
  if (!casts.length) return [];
  const shown = casts.slice(-CASTS_LISTED).map((c) => `${c.when} ${c.fathoms === null ? "no bottom" : `${Math.floor(c.fathoms)}${c.bottom ? ` ${c.bottom}` : ""}`}`);
  return [`  The lead, the last casts pencilled: ${shown.join("; ")}.`];
}

function markWords(m: PencilMark, own: PencilMark | undefined): string {
  const name = m.name.charAt(0).toUpperCase() + m.name.slice(1);
  if (m.kind === "position") return `Her position, ${m.fixed ? "fixed by cross bearings" : "reckoned"}`;
  if (m.kind === "bearing" && m.by === "glass") return `The ${m.name} bore ${String((Math.round(m.bearing) + 180) % 360).padStart(3, "0")}°`;
  if (m.kind === "bearing") return `${name} from the masthead, bearing ${String(Math.round(m.bearing) % 360).padStart(3, "0")}°`;
  const figure = m.course !== null && m.speedKn !== null ? `, steering ${compassName(m.course)} at ${Math.round(m.speedKn)} knots` : "";
  if (!own || own.kind !== "position") return `${name}${figure}`;
  const dx = m.x - own.x, dy = m.y - own.y, miles = Maths.hypot(dx, dy) / NAUTICAL_MILE;
  return `${name}, ${miles.toFixed(1)} miles ${compassName((Maths.atan2(dx, dy) * 180) / Math.PI)} of her position at ${clockTime(own.t)}${figure}`;
}

/** The captain goes below to the chart, or up on deck. The officer of the watch has the deck while he is below. */
function goToStation(s: Session, to: Where): string[] {
  const world = s.clock.world, was = stationOf(world);
  // Wounded (--nerve; wounded.ts): in the cockpit for the rest of the mission.
  if (captainDown(world)) return [to === "deck" ? "(The surgeon will not hear of it: you are to lie still in the cockpit.)" : "(You are below, in the cockpit.)"];
  // In the road at Gorey, which the game has no picture of (news-level.ts).
  if (to === "deck" && world.road?.news.at.kind === "port") return ["(Mr Ashby has the deck, and she lies to her anchor. Your business is here at the chart, or on shore: type ashore.)"];
  // The walk takes game time: with the clock stopped he would stand on the ladder for ever (T231, the user: "it should tell the player: resume time first").
  const there = was.moving ? was.moving.to === to : was.at === to, high = upTheShrouds(world) > 0;
  if (s.clock.paused && !there && !s.lettingGo) {
    const q = world.officers.inquiry, go = to === "below" ? "go below" : to === "aloft" ? "go aloft" : high ? "come down" : "go on deck";
    const holds = q && (s.clock.autoPause === "aggressive" || (s.clock.autoPause === "normal" && questionCannotWait(q.kind)));
    return [holds ? `(The clock is stopped for the ${ROLE_NAMES[q.role].toLowerCase()}'s question: answer it first, then ${go}.)` : `(The clock is stopped, and the ${to === "aloft" || high ? "climb" : "walk"} takes time: resume first, then ${go}.)`];
  }
  // Aloft only where there is no fight (T312): the first lieutenant says why once, and after that it is a word in brackets.
  const kept = to === "aloft" && !there ? keptOnDeck(world) : null;
  if (kept) {
    const told = (s.keptSaid ??= new Set()), key = kept.why === "quarters" ? "quarters" : kept.id;
    if (told.has(key)) return [kept.why === "quarters" ? "(Not at quarters.)" : `(Not within gunshot of ${kept.name}.)`];
    told.add(key);
    return [spoken("first-lieutenant", staysOnDeck(kept))];
  }
  const went = goTo(world, to);
  if (!went.ok) return [was.moving ? `(You are on your way ${to === "below" ? "below" : to === "aloft" ? "aloft" : high ? "down" : "on deck"}.)` : `(You are ${to === "below" ? "below" : to === "aloft" ? "at the crosstrees" : "on deck"}.)`];
  // The walk, with its time, said once (T152).
  const n = ladderSecondsLeft(went.seconds, 0), walk = `${ladderPhrase(to, high)} (${n} second${n === 1 ? "" : "s"})...`;
  if (to === "aloft") return [spoken("first-lieutenant", "Aye aye, sir. I have the deck."), walk, ...(world.look && !world.look.aloft && !world.look.told ? ((world.look.told = true), [HOW_TO_LOOK]) : [])];
  return to === "below" && !high ? [spoken("officer-of-the-watch", "Aye aye, sir. I have the deck."), walk] : [walk];
}

/** In the shrouds, going up or coming down (T312). */
const climbing = (world: World): boolean => stationOf(world).moving !== null && (stationOf(world).moving!.to === "aloft" || upTheShrouds(world) > 0);
/** Where he is between one place and another: in the shrouds if he is on them, and otherwise as given. */
const shroudsOr = (world: World, ladder: string): string => { const to = stationOf(world).moving?.to; return to === "aloft" ? "in the shrouds, going aloft" : upTheShrouds(world) > 0 ? "in the shrouds, coming down" : ladder; };

/** The line at a stop while he is below: the time, and her head by the tell-tale compass; nothing the cabin cannot see. */
function belowLine(world: World): string {
  const c = stationOf(world), hurt = captainDown(world);
  const where = hurt ? (c.moving ? "being carried below, wounded" : "in the cockpit, wounded") : c.moving ? shroudsOr(world, `on the ladder, going ${c.moving.to === "below" ? "below" : "on deck"}`) : "below at the chart";
  // The cockpit has no tell-tale compass, nor have the shrouds: it hangs in his cabin.
  return hurt || climbing(world) ? `${clockTime(world.t)} | ${where}` : `${clockTime(world.t)} | ${compassName(ours(world).ship.heading)} by the tell-tale compass | ${where}`;
}

/** Below, `status` gives only what the cabin knows: the tell-tale compass, the master's last heave of the log, the orders he gave. */
function statusBelow(s: Session): string[] {
  const world = s.clock.world, c = stationOf(world), v = perceive(world);
  const hurt = captainDown(world);
  const where = hurt ? (c.moving ? "Being carried below, wounded." : "In the cockpit, wounded.") : c.moving ? `${shroudsOr(world, `on the ladder, going ${c.moving.to === "below" ? "below" : "on deck"}`).replace(/^./, (x) => x.toUpperCase())}.` : "Below, at the chart table.";
  // The master's last heave of the log, each hour and at each change, kept on the slate he works his reckoning from
  // (21's pickup, 2026-12-18); before he has hove it, the log as the captain left the deck.
  const hove = world.reckoned?.log, last = hove && (!c.log || hove.t >= c.log.t) ? hove : c.log;
  const log = last ? ` The log gave ${last.kn} knots${"drift" in last && last.drift ? ", her drift," : ""} at ${clockTime(last.t)}.` : "";
  const lines = [hurt || climbing(world) ? `${where} ${clockTime(world.t)}.` : `${where} ${clockTime(world.t)}. Heading ${compassName(ours(world).ship.heading)} by the tell-tale compass.${log}`];
  const orders = [v.order, v.sailOrder].filter(Boolean).join("; ");
  lines.push(`Orders: ${orders || "none"}`);
  lines.push(`${s.clock.paused ? "Paused" : `Time ×${s.clock.rate}`}, auto-pause ${s.clock.autoPause}.`);
  return lines;
}

function status(s: Session): string[] {
  if (!seesOut(s.clock.world)) return statusBelow(s);
  const v = perceive(s.clock.world);
  const lines = [...(stationOf(s.clock.world).at === "aloft" ? ["Aloft, at the crosstrees."] : []), statusLine(v)];
  // The level's aim of the moment (T93).
  const aim = levelAim(s.clock.world);
  if (aim) lines.push(`Aim: ${aim}`);
  // Aground, she is not hove to whatever her yards say (T87).
  const ground = ours(s.clock.world).ship.aground;
  if (ground) lines.push(`Aground ${ground.at === "forefoot" ? "forward" : ground.at === "heel" ? "aft" : "amidships"}${ground.bottom === "unknown" ? "" : `, on ${ground.bottom}`}.`);
  lines.push(...soundingLines(s.clock.world).map((l) => `${l}.`));
  // Laying her aboard, the stage he is at; alongside with the order done, he goes on keeping her there.
  const helm = !v.alongside ? v.order : v.order ? `${v.order} (${v.alongside.words})` : `keep ${v.alongside.name} alongside (${v.alongside.words})`;
  const orders = [helm, v.sailOrder].filter(Boolean).join("; ");
  lines.push(`Orders: ${orders || "none"}${v.activity ? ` | crew: ${v.activity}` : ""}${v.mark ? ` | mark ${v.mark.bearingName}, ${v.mark.distanceNm} mi` : ""}`);
  const con = conLine(s.clock.world);
  lines.push(`Con: ${con}`);
  if (v.quarters) lines.push(`${v.quarters}.`);
  if (v.boats) lines.push(`${v.boats}.`);
  if (v.colours) lines.push(`Colours: ${v.colours}.`);
  // The disguise while it holds (T127, the agent's UAT: status showed neither).
  const disguise = ours(s.clock.world).disguise;
  if (disguise?.below) lines.push("The people below, all but a dozen hands.");
  if (disguise?.slack) lines.push("A slack ship: a coaster's rig and trim.");
  if (s.clock.world.convoy && !s.clock.world.convoy.stranger) lines.push(convoyStatus(s.clock.world));
  const damage = damageStatus(s.clock.world);
  if (damage) lines.push(damage);
  // The parties at work, with their time left (T61).
  const work = workStatus(s.clock.world, ours(s.clock.world));
  if (work) lines.push(work);
  lines.push(`${s.clock.paused ? "Paused" : `Time ×${s.clock.rate}`}, auto-pause ${s.clock.autoPause}.`);
  const silenced = s.clock.world.officers.silenced;
  if (silenced.length) lines.push(`Silenced: ${silenced.map((k) => FINDING_NAMES[k]).join(", ")} (speak freely to lift)`);
  return lines;
}

/** The night's work over, however it went, no boat still away, and the ship free to go: standing out ends it (T187, 3). */
function nightDone(world: World): boolean {
  return !!world.service?.ended && !errandBoat(world) && !shuttles(soldiersOf(world)?.ferried).length && !ours(world).ship.aground;
}

/** The night's work over, however it went, and the ship fast ashore: nothing more is to be done of it tonight (T218). */
function nightAground(world: World): boolean {
  return !!world.service?.ended && !!ours(world).ship.aground;
}
const FAST_ASHORE = "She's fast, sir, and there's nothing more to be done tonight but get her off: I'll have every anchor and every hand at it with the flood.";

/** The day has broken already on the night's work in the pilot's channel. */
const OUT_BY_DAY = "Aye aye, sir. I'll stand her out to sea, and the sooner that coast is out of sight of us the better.";

/** What the master says as the night is left: he stands her out to sea, or, with her fast on the ground, sees to getting her off. */
const outWords = (world: World): string => ours(world).ship.aground ? FAST_ASHORE : world.channel && world.t >= DAYBREAK ? OUT_BY_DAY : STAND_OUT;

/** How many of the men on the beach were brought off, where the level has any (ferry.ts). */
function broughtOff(world: World): string {
  const p = soldiersOf(world), n = p?.ferried!.aboard ?? 0;
  return p ? `, and ${n === p.count ? `all ${theCount(n)} ${p.name.replace(/^the /, "")}` : n ? `${countWords(n)} of ${theCount(p.count)} ${p.name.replace(/^the /, "")}` : `none of ${p.name}`} brought off` : "";
}

/** The night ended by standing out to sea: the master says so, and nothing more happens. */
function nightOver(s: Session): string[] {
  const sv = s.clock.world.service!;
  const boat = errandBoat(s.clock.world), left = boat ? `, and the ${boatName(ours(s.clock.world).cls, boat.id)} is not back` : "";
  const how = sv.ended === "landed" ? "the passengers are ashore" : sv.ended === "taken-off" ? "the passengers are aboard" : sv.how === "take-off" ? "they are still ashore" : boat ? "the passengers went in the boat" : "the landing was not made";
  closeInquiry(s.clock.world);
  s.dayEnded = true;
  if (s.clock.world.channel) s.clock.world.channel.over = true;
  pause(s.clock);
  return drain(s, [spoken("master", outWords(s.clock.world)), "", ...ending(s, "The night is over", [...lastOfNight(s.clock.world), ...(nightAground(s.clock.world) ? [] : nightOutWords(s.clock.world)).flatMap((x) => [x, ""]), `(The night is over: ${how}${broughtOff(s.clock.world)}${nightAground(s.clock.world) ? ", and she lies fast ashore" : ""}${left}.${harmLine(s.clock.world)} Quit to leave it.)`])]);
}

/** The night's work done, outside the story: and in the pilot's channel, what is left of it. */
function workDone(world: World, inCareer = false): string {
  const leave = inCareer ? "" : ", or quit now to leave it";
  const within = (channelStage(world) ?? "offing") !== "offing", left = ferryLeft(world), men = soldiersOf(world)?.name ?? "";
  if (within) return `(The passengers are landed. ${left ? `${men.replace(/^./, (x) => x.toUpperCase())} are coming down to the beach, ${countWords(left)} of them to be brought off; and she` : "She"} has still to be got out.)`;
  const shore = onBeach(world), time = tripsFor(world)?.boats.some((b) => b.trips), royalists = men.replace(/^the /, "");
  if (left && !shore) return `(The passengers are landed. ${countWords(left).replace(/^./, (x) => x.toUpperCase())} of the ${royalists} are coming off in the boats. When they are aboard, stand out to sea before daylight${leave.replace(",", ";")}.)`;
  if (left) return `(The passengers are landed. T${theCount(shore).slice(1)} ${royalists} are upon the beach yet${time ? ", and the boats may bring some of them off from here while there is water" : ", and the water will have left it before a boat sent from here could come to them"}. Stand out to sea before daylight${leave}.)`;
  return `(The night's work is done. Stand out to sea before daylight${leave}.)`;
}

/** The tide lost in the pilot's channel, and the first lieutenant told to see to her (shut-in.ts): the captain plays the night on. */
function nightOnSand(s: Session): string[] {
  const world = s.clock.world, sand = !!onSand(world) && !ours(world).crew.moored;
  return drain(s, [spoken("first-lieutenant", readyWords(readyForSand(world), sand)), "(The night goes on, and she is yours till the morning tide: next runs it on to whatever comes.)"]);
}

/** The ship lost upon the sands: filled by the field-piece's shot, or there yet at daylight. */
function shipLost(s: Session, how: "filled" | "daylight"): string[] {
  const world = s.clock.world, landed = !!world.shoreParties?.some((p) => p.kind === "passengers" && p.where === "ashore");
  closeInquiry(world);
  s.dayEnded = true;
  world.channel!.over = world.channel!.wrecked = true;
  pause(s.clock);
  return ["", ...ending(s, "The Pelican is lost", [...lostWords(world, { how, landed }).flatMap((x) => [x, ""]), `(The night is over: ${landed ? "the passengers are ashore" : "the landing was not made"}${broughtOff(world)}, and the ship is lost upon the sands.${harmLine(world)} Quit to leave it.)`])];
}

/** Standing out to sea with the night's work not done (T187, 3): the first lieutenant says what is left. */
function leftUndone(world: World): string[] {
  const boat = errandBoat(world), sv = world.service;
  if (boat) return [spoken("first-lieutenant", `The ${boatName(ours(world).cls, boat.id)}'s not back to us, sir.`)];
  const works = shuttles(soldiersOf(world)?.ferried)[0];
  if (works) return [spoken("first-lieutenant", `The ${boatName(ours(world).cls, works)}'s not back to us, sir.`)];
  if (!sv || sv.ended) return [];
  if (sv.how === "take-off") return [spoken("first-lieutenant", "We've not got them off yet, sir.")];
  return [spoken("first-lieutenant", `We've ${world.shoreParties?.find((p) => p.id === sv.party)?.name ?? "them"} aboard still, sir. (${oneNight(world) ? "call off the landing gives it up: there is no other night" : "come back tomorrow leaves it for tonight"})`)];
}

/** "What's the weather like?" (T218): the wind and the sea, as he has them now, and the glass. */
function weatherAnswer(world: World): string {
  const kn = toKnots(world.wind.meanSpeed), glass = `. The glass is ${glassNow(world)}`;
  return `The wind's ${compassWords(world.wind.meanDir)}, sir, a ${beaufortName(beaufortForce(kn))}, and the sea ${seaDescription(world.sea.waveHeight)}${glass}.`;
}

/** Whether the boat can be got into the water where she lies, by the same wind the hoisting out is risked in (T225): no question of the beach. */
function cutterOut(world: World): string[] {
  if (world.service?.how === "take-off" || noBoatLeft(world)) return [];
  const name = boatName(ours(world).cls, shoreBoat(world));
  return [spoken("first-lieutenant", beaufortForce(toKnots(world.wind.meanSpeed)) >= BOAT_BLOW ? `It blows too hard to hoist the ${name} out here, sir.` : `We can hoist the ${name} out safely enough here, sir: it's the surf on that beach I'd ask about.`)];
}

/**
 * "Which way is the deep water?" (a playtest, 2026-12-26): the point of the compass where the chart gives most water from
 * where she is reckoned, near at hand and further on, and of those as good the nearest to her head. The pilot's to say, with one aboard.
 */
function deepWaterAnswer(world: World): string {
  const his = !!world.pilot, who = his ? "pilot" as const : "master" as const, sir = his ? "Captain" : "sir", head = ours(world).ship.heading;
  if (!world.coast) return spoken("master", "There's deep water all round us, sir.");
  const all = Array.from({ length: 16 }, (_, i) => ({ h: i * 22.5, water: waterAlong(world, i * 22.5) })), most = Math.max(...all.map((x) => x.water));
  const good = all.filter((x) => x.water >= 0.95 * most).sort((a, b) => Math.abs(norm180(a.h - head)) - Math.abs(norm180(b.h - head)));
  if (good.length === all.length) return spoken(who, `There's as much water one way as another by the chart, ${sir}.`);
  return spoken(who, `To the ${compassWords(good[0]!.h)}, ${sir}, by the chart, from where I put us. (steer ${compassWords(good[0]!.h)})`);
}

/** "How is the surf?" (T187, 4): what the master sees of it, and what the first lieutenant makes of it for the boat. */
function surfAnswer(world: World): string[] {
  const now = surfNow(world);
  if (!now) return [spoken("master", "We've nobody to send to a beach here, sir.")];
  if (now === "too far") return [spoken("master", "It's too far off to tell yet, sir: we must stand in nearer the beach to see it.")];
  return [describeEvent(now.seen, world)!, spoken("first-lieutenant", now.shut ? SURF_SHUT : now.rough ? (world.service?.how === "take-off" ? BLOW_HARD : SURF_HARD) : SURF_FAIR)];
}

/** The most way on her (m/s) with which the jolly boat can hook on, as channel-lead.ts has it: two knots. */
const PICKS_UP = 2 * KNOT;

/** Whether the night's service is done: her people landed, or taken off. */
const errandDone = (world: World): boolean => world.service?.ended === "landed" || world.service?.ended === "taken-off";

/** Work at one of our anchors that will end of itself (T226): a cable bent, veered or hove in, an anchor weighed, catted, laid out; or she is laid back on her cable (T223), or the master is bringing her to one ("no orders in hand to see through", when he had the ship to anchor her: a newcomer's play, 2026-12-28). */
const anchorInHand = (world: World): boolean => !!turningToWeigh(world) || !!ours(world).layingBack || !!ours(world).comingTo || tackleOf(ours(world)).some((a) => a.work);

/**
 * A bare "next" with no definite end in sight: say so, and ask before running on. Run on, she
 * would stand on until something turned up, for hours of game time.
 */
function nextQuestion(world: World): string {
  const o = ours(world).order;
  const why = o ? `There's no end to wait for, sir: "${describeOrder(o.spec)}" holds till told otherwise.`
    : "There are no orders in hand to see through, sir: she'll carry on as she is.";
  return `${why} Run on until something turns up, four hours at most? I'll not ask it again today. (yes; or give a time: next 30, wait 30)`;
}

/**
 * Run time compressed: "next" stops when an order completes, and when the order with a definite
 * end it was waiting for is done (a sequence reaching an open course); both stop on interrupts.
 */
/** What does not stop the clock while the captain has asked to be called at a time: reminders, and the wind's reports; but waiting for their light, its being overdue does (T224: the stream carries her while she waits). */
const QUIET_WHILE_CALLED = new Set(["LevelReminder", "WindShift", "WindRising", "WindFalling", "LandSighted"]);

function compress(s: Session, maxSeconds: number, stopOnCompletion: boolean, quiet?: Quiet, till?: () => boolean): string[] {
  s.compressing = true;
  s.lastReport = perceive(s.clock.world);
  s.lastReportT = s.clock.world.t;
  const world = s.clock.world;
  const until = till ?? (stopOnCompletion && objectiveInHand(world) ? () => !objectiveInHand(world) : stopOnCompletion && anchorInHand(world) ? () => !anchorInHand(world) : undefined);
  const hush = quiet === "passage" ? { quiet: runsPast } : quiet ? { quiet: (e: GameEvent) => QUIET_WHILE_CALLED.has(e.type) && !(quiet === "light" && e.data?.late) } : {};
  // Waiting for a boat, he is called as she is sighted again, and not only when she is alongside.
  // Weighing, he is called at each stage (T226, the user: "next" should take us to up and down): there he casts her, and makes sail.
  const call = stopOnCompletion ? { stopAt: (e: GameEvent) => (e.type === "SightedAgain" && e.data?.id === errandBoat(world)?.id) || e.type === "AnchorUpAndDown" || e.type === "AnchorAweigh" } : {};
  const r = runUntil(s.clock, until ? { maxSeconds, stopOnCompletion, until, ...hush, ...call } : { maxSeconds, stopOnCompletion, ...hush, ...call });
  s.compressing = false;
  if (r.reason === "waiting") {
    // Game time stands still for an answer; "next" goes on from here once it comes (tick).
    s.resume = { left: r.left ?? 0, stopOnCompletion, ...(quiet ? { quiet } : {}) };
    const alert = s.desk ? waitingAlert(s.desk, s.clock.world) : null;
    return drain(s, alert ? [alert] : []);
  }
  // At the close of the day the question about tomorrow is the last word.
  const tail = s.dayEnded ? [] : [seesOut(s.clock.world) ? statusLine(perceive(s.clock.world)) : belowLine(s.clock.world)];
  if (r.reason === "interrupt") { if (!s.dayEnded) tail.push(interruptPrompt(s)); }
  else pause(s.clock);
  return drain(s, tail);
}

/**
 * A bare "next" with something to wait for: on a long passage of the master's, and in a raid, past what is routine (run-on.ts). In a raid, steering in by a course
 * of his own, he is called when she is near enough to send the party from, and told so.
 */
function runOn(s: Session): string[] {
  const world = s.clock.world, on = runsOn(world) || raidOpen(world), near = on && !objectiveInHand(world) && !anchorInHand(world) && !ours(world).boats.work && !withinPull(world) ? () => withinPull(world) : undefined;
  s.nexting = true;
  const out = compress(s, NEXT_LIMIT, true, on ? "passage" : undefined, near);
  delete s.nexting;
  const step = near?.() && !s.clock.interrupt && !s.dayEnded ? tellStep(world) : null;
  if (step) out.splice(-1, 0, spoken("first-lieutenant", step));
  return out;
}

/** The time named by "call me at ..." or "wait until ..." (J7 5), or null if the line is neither. */
function callWords(cmd: string, rest: string[]): string | null {
  // "Wait until dark", "wait until we see the light" are orders to lie to and wait (T218), read by the parser.
  // So too with an order to follow: "wait until half past five, then make for the cove".
  if (cmd === "wait" && rest.slice(1).includes("then")) return null;
  // "Wait until we are off the cove": a place to come to, and no hour.
  if (cmd === "wait" && /^(?:until|till) (?:we|we're|she|she's) /.test(rest.join(" "))) return null;
  if (cmd === "wait" && (rest[0] === "until" || rest[0] === "till") && rest.length > 1) return readWait(normalise([cmd, ...rest].join(" ")).text) ? null : rest.slice(1).join(" ");
  if (cmd === "call" && rest[0] === "me" && rest[1] === "at" && rest.length > 2) return rest.slice(2).join(" ");
  return null;
}

/**
 * "Call me at eight" (J6's UAT, finding 19; mission-2-joined.md J7 5): time runs on to the hour named, past the first
 * lieutenant's reminders and the wind's reports, stopping before it only for trouble, an officer's question or a call
 * under the night orders. At the hour the officer of the watch says so.
 */
function callAt(s: Session, said: string): string[] {
  const world = s.clock.world, secs = secondsUntil(world.t, said);
  if (secs === null) return [spoken("officer-of-the-watch", "At what time, sir? (call me at eight, or wait until 20:00)")];
  const target = world.t + secs, hour = aboutTimeWords(target).replace(/ in the \w+$/, "");
  const out = [spoken("officer-of-the-watch", `Aye aye, sir: I'll call you at ${hour}, or sooner for anything in your night orders.`), ...compress(s, secs, false, true)];
  if (world.t >= target - 1e-6) out.splice(s.dayEnded ? out.length : out.length - 1, 0, spoken("officer-of-the-watch", `${hour.charAt(0).toUpperCase()}${hour.slice(1)}, sir, as you asked.`));
  return out;
}

/**
 * "Wait for the light", "wait until dark", "wait here until half past five", "wait for the boat" (T218): the ship lies to
 * where she is, if she is not lying already, and time runs on to what is waited for, stopping sooner as for "call me at".
 */
function waitFor(s: Session, w: Extract<Intent, { kind: "wait-for" }>, again = false): string[] {
  const world = s.clock.world, v = ours(world);
  const dark = () => !!world.sky?.dark;
  if (w.what === "light") {
    const lanterns = world.lanterns ?? [];
    // No light to look for, or it has shown already: what there is to say of it.
    if (!lanterns.length || world.service?.ended || lanterns.some((l) => l.answered !== undefined || l.watch?.reported !== undefined)) return [spoken("first-lieutenant", lightAnswer(world))];
  }
  s.waitingFor = w;
  if (w.what === "light" && world.levelOrders) world.levelOrders.called = true;
  if (!again) delete s.waitUntil;
  if (w.what === "dark" && dark()) return [spoken("officer-of-the-watch", "It's dark already, sir.")];
  if (w.what === "daylight" && !dark()) return [spoken("officer-of-the-watch", "It's daylight already, sir.")];
  if (w.what === "boat" && !errandBoat(world)) return [spoken("first-lieutenant", "We've no boat away, sir.")];
  if (w.what === "hour" && secondsUntil(world.t, w.at ?? "") === null) return callAt(s, w.at ?? "");
  // The tide, the bar, the moon, the boats, the surf (orders/waits.ts): here already, or not to be had, and nothing is run on.
  const thing = isThing(w.what) ? w.what : null, look = thing && !again ? waitLook(world, thing) : null;
  if (look && look.is !== "coming") delete s.waitingFor;
  if (look?.is === "here") return [thingHere(world, thing!)];
  if (look?.is === "not") return [thingNot(world, thing!, look)];
  const out: string[] = [];
  if (!world.officers.inquiry || world.officers.inquiry.kind === "call-offered" || !questionCannotWait(world.officers.inquiry.kind)) lapse(world);
  // On her way to the cove, where the light is to be seen, she goes on to it and waits there (a playtest, 2026-12-26: hove to two miles and a half off, she drifted out to five).
  const spec = v.order?.spec, to = w.what === "light" && !w.here && makingFor(world) && spec?.kind === "make-for" ? orderedPlace(world, spec.target) : null;
  // Hove to off the place already, she is the master's to keep there (keep-off.ts): an order to heave to would leave her to the stream.
  if (!to) out.push(...liesTo(world, w.what));
  if (thing) return waitForThing(s, thing, look?.is === "coming" ? look : null, out);
  // The hour come round while a question stood: the wait is over, not a day longer.
  if (w.what === "hour") { s.waitUntil ??= world.t + secondsUntil(world.t, w.at!)!; if (again && world.t >= s.waitUntil - 1) return out; return [...out, ...callAt(s, w.at!)]; }
  if (w.what === "boat") return [...out, ...compress(s, NEXT_LIMIT, true, undefined, () => waitedOut(s, w))];
  const say = w.what === "light" ? `we'll ${to ? `go on for ${to.name}` : "lie here"}, and watch for their light. I'll call you the moment it shows, or for anything in your night orders` : `we'll lie here till ${w.what === "dark" ? "it's dark" : "daylight"}${thenWords(s)}`;
  if (!again) out.push(spoken("officer-of-the-watch", `Aye aye, sir: ${say}.`));
  const was = dark();
  return [...out, ...compress(s, w.what === "light" ? NEXT_LIMIT : 86_400, false, w.what === "light" ? "light" : true, w.what === "light" ? () => waitedOut(s, w) : () => dark() !== was)];
}

/** She is to lie where she is while something is waited for: hove to, unless she lies already. For her way to come off, the sweeps are stopped, and what is taking it off her is let go on with it. */
function liesTo(w: World, what: string): string[] {
  const v = ours(w), m = v.crew.manoeuvre?.kind, sail = v.sailOrder?.spec;
  if (m === "heave-to" || w.keepOff || v.ship.aground || ridesNow(v)) return [];
  if (what === "way" && underSweeps(v)) return carryOutDeck(w, { kind: "sweeps", work: "stop" });
  if (what === "way" && ((v.order?.spec.kind === "round-up" && v.order.status === "active") || (sail?.kind === "make-sail" && sail.preset === "bare poles"))) return [];
  return [spoken("master", issueAndAcknowledge(w, [{ kind: "heave-to" }]))];
}

/** At anchor, or with one just let go: she is not to be hove to. */
const ridesNow = (v: Vessel): boolean => !!v.crew.moored || tackleOf(v).some((a) => a.where === "down");

/** The time run on to a thing waited for, and the officer whose business it is saying that it has come. `look`, as the wait begins; null, going on with it after a question. */
function waitForThing(s: Session, what: WaitThing, look: { at?: number; told?: number } | null, out: string[]): string[] {
  const world = s.clock.world, v = ours(world);
  if (look?.at !== undefined) s.waitUntil = look.at;
  const lies = v.ship.aground || ridesNow(v) ? "wait" : "lie here";
  if (look) out.push(spoken("officer-of-the-watch", `Aye aye, sir: we'll ${lies} ${thingLooked(world, what, look.told)}${thenWords(s)}.`));
  const lines = compress(s, 86_400, false, true, () => waitCome(world, what, s.waitUntil));
  if (!waitCome(world, what, s.waitUntil)) return [...out, ...lines];
  delete s.waitingFor;
  // Before the status line, and the prompt after it if something else stopped her as it came.
  if (!s.dayEnded && !lines.some((l) => SAID_ALREADY[what]?.test(l))) lines.splice(Math.max(0, lines.length - (lines.at(-1)?.startsWith("⚑") ? 2 : 1)), 0, thingCome(world, what));
  return [...out, ...lines];
}

/** Whether what was waited for has come. */
function waitedOut(s: Session, w: Extract<Intent, { kind: "wait-for" }>, until = s.waitUntil): boolean {
  const world = s.clock.world;
  if (isThing(w.what)) return waitCome(world, w.what, until);
  switch (w.what) {
    case "dark": return !!world.sky?.dark;
    case "daylight": return !world.sky?.dark;
    case "light": return (world.lanterns ?? []).some((l) => l.watch?.reported !== undefined);
    case "boat": return !errandBoat(world);
    case "hour": return until !== undefined && world.t >= until - 1;
  }
}

/** The rest of the line, as the officer of the watch says it over: ", and then make for the cove". */
function thenWords(s: Session): string {
  const said = s.waitThen && restWords(s.waitThen);
  if (said) return `, and then ${said}`;
  const c = s.waitThen && !deckActs(s.waitThen).acts.length ? compileDirective(s.clock.world, s.waitThen) : null;
  return c && "specs" in c && c.specs.length ? `, and then ${c.specs.map((x) => describeOrder(x)).join(", then ")}` : "";
}

/** The order after the wait, carried out once what was waited for has come; broken off by a report, he is reminded of it; a question open, it is kept for the answer. */
function thenDone(s: Session, w: Extract<Intent, { kind: "wait-for" }>, lines: string[]): string[] {
  const d = s.waitThen, world = s.clock.world;
  if (!d || (world.officers.inquiry && !waitedOut(s, w))) return lines;
  const words = thenWords(s).replace(/^, and then /, "");
  delete s.waitThen;
  if (s.dayEnded) return lines;
  if (!waitedOut(s, w)) return words ? [...lines, spoken("officer-of-the-watch", `You'd have had us ${words} after that, sir. Give the word when you're ready.`)] : lines;
  // With something on deck in it, its parts are each in turn (in-turn.ts).
  if (d.turn !== undefined) { const { turn, ...next } = d; return [...lines, ...carriedOut(s, () => runLine(s, turn || "as ordered", { kind: "directive", directive: next }, false) as string[])]; }
  const { acts, rest } = deckActs(d), out = acts.flatMap((a) => carryOutDeck(world, a));
  const c = rest ? compileDirective(world, rest) : null;
  if (c && "specs" in c) out.push(spoken(orderSpeaker(c.specs[0]!), issueAndAcknowledge(world, c.specs)));
  else if (c && "error" in c) out.push(spoken("master", c.error));
  resume(s.clock);
  return [...lines, ...out];
}

/** An officer's proposals that leave her lying where she waits. */
const WAITS_ON = new Set<string>(["anchor", "lead", "deep-sea-lead", "leadsman-out", "bend", "repair", "pumps", "darken", "answer-light"]);

/** `marks`: the buoys and boats in sight, nearest first. */
function marks(s: Session): string[] {
  const v = perceive(s.clock.world);
  const lines = v.marks.map((m) => `${m.name} (${m.describe}): ${m.bearingName}, ${m.relative}, ${m.rangeCables === null ? "hull down" : rangeWords(m.rangeCables / 10)}`);
  // What the masthead has and the deck has not, and what was lost in fog (the-captains-view.md, model 3).
  for (const r of v.reported ?? []) lines.push(`${capitalFirst(r.name)}: reported from the masthead, ${r.bearingName}, ${r.relative}`);
  for (const l of v.lost ?? []) lines.push(`${capitalFirst(l.name)}: lost in the fog ${agoWords(l.ago)}, last seen ${l.bearingName}, ${rangeWords(l.rangeCables / 10)}`);
  if (!lines.length) return [spoken("master", "Nothing in sight, sir.")];
  return lines;
}

const capitalFirst = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

const lowerFirst = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

/** `begin <exercise>`: lay out one of the board's trials. */
function begin(s: Session, name: string): string[] {
  const world = s.clock.world;
  const st = findStation(world.board!, name);
  if (!st) return [spoken("first-lieutenant", "There's no such exercise in our orders, sir. Type board for the list.")];
  const refused = beginStation(world, st.id);
  if (refused) return [spoken("first-lieutenant", refused)];
  return [spoken("first-lieutenant", `Very good, sir: ${lowerFirst(st.title)}. The clock starts as she crosses the start line.`)];
}

/** `board`: every exercise on the working-up board, where it lies, and how it has gone today. */
function boardList(s: Session): string[] {
  const world = s.clock.world, b = world.board!;
  const out = [`Working up, day ${b.day}. Wind ${compassName(b.wind)}, force ${beaufortForce(toKnots(world.wind.meanSpeed))}.`];
  const inHand = trialInHand(world);
  for (const st of b.stations) {
    const today = b.results.filter((r) => r.trial === st.id);
    const best = bestResult(today);
    const p = stationPoint(world, st.exercise);
    const where = `${distanceInWords(Maths.hypot(p.x - ours(world).ship.x, p.y - ours(world).ship.y))} ${compassName(bearingFrom(ours(world).ship, p))}`;
    const allowed = st.exercise.limit !== null ? `, allowed ${allowedWords(st.exercise.limit)}` : "";
    const last = today.at(-1);
    const how = best ? `, today: ${best.grade} (${duration(best.total!)})` : last ? `, today: ${NOT_DONE[last.reason!]}` : "";
    const rec = b.progress.tasks[st.id];
    const before = rec?.accomplished ? `, best: ${rec.grade} (${duration(rec.total!)}, day ${rec.day})` : "";
    out.push(`  [${best || rec?.accomplished ? "x" : " "}] ${st.title}: ${where}${allowed}${before}${how}${inHand?.trial === st.id ? " (in hand)" : ""}`);
  }
  return out;
}

/** Why a trial was not accomplished, in words. */
export function notDoneWords(r: NotDone): string {
  return NOT_DONE[r];
}

const NOT_DONE: Record<NotDone, string> = { "outside the time": "outside the time allowed", "mark missed": "a mark missed", abandoned: "given up", "day ended": "unfinished at the close of the day", "boat stove": "the boat stove", "too few hits": "too few shot close enough to be called effective", "ruled beaten": "ruled beaten by the umpires", "powder spent": "the powder spent on both sides", bilged: "bilged on the rocks" };

/** `course`: the trial, its legs and how far she has got. */
function course(s: Session): string[] {
  const w = s.clock.world, ex = w.exercise;
  if (!ex) return [spoken("master", "There's no course laid out, sir.")];
  const name = (id: string) => w.objects.find((o) => o.id === id)?.name ?? id;
  const v = perceive(w).trial!;
  const out = [`${ex.title}.`];
  if (ex.kind === "course") {
    const p = ex.progress;
    out.push(`  start: between ${name(ex.course.start[0])} and ${name(ex.course.start[1])}${p.started ? " (crossed)" : ""}`);
    ex.course.legs.forEach((l, i) => {
      const what = l.kind === "mark" ? `${name(l.mark)}, to ${l.side}` : `the gate between ${name(l.ends[0])} and ${name(l.ends[1])}`;
      const split = p.splits.find((x) => x.leg === i);
      out.push(`  ${i + 1}. ${what}${split ? ` (${duration(split.elapsed)})` : i === p.leg && p.started ? " (next)" : ""}`);
    });
    out.push(`  finish: between ${name(ex.course.finish[0])} and ${name(ex.course.finish[1])}${p.finished ? " (finished)" : ""}`);
  } else if (ex.kind === "board") {
    out.push(`  cross the start line between ${name(ex.boarding.start[0])} and ${name(ex.boarding.start[1])}${ex.progress.started ? " (crossed)" : ""}`);
    out.push(`  chase ${name(ex.boarding.vessel)}, lay her aboard, grapple and board her${ex.progress.taken ? " (taken)" : ex.progress.fast ? " (fast alongside)" : ""}`);
  } else if (ex.kind === "mark") {
    const p = ex.progress;
    out.push(`  bring to with ${name(ex.mark.target)} on your lee beam, some ${Math.round(ex.mark.range / 0.9144 / 50) * 50} yards off`);
    const nearest = Math.round(ex.mark.minRange / 0.9144 / 50) * 50;
    out.push(`  fire four rounds for every gun of one broadside, the charge in the guns and three issued, from no nearer than ${nearest} yards: ${p.fired} fired${p.started ? `, ${p.effective} effective, ${p.hits} on the mark (${p.canvas} through the canvas, ${p.cask} in the cask)` : ""}${p.near ? `, ${p.near} from too near` : ""}`);
  } else if (ex.kind === "lead") {
    const p = ex.progress, t = w.t;
    const out1 = p.outT !== null ? ` (${duration(p.outT - p.startT!)})` : p.started ? " (in hand)" : "";
    out.push(`  1. lying to by ${name(ex.leading.mark)}, hoist out the cutter${out1}, and send her away${p.awayT !== null ? " (away)" : ""}`);
    const station = p.led > 0 ? ` (${p.onStation ? "in station now" : p.awayT !== null && !p.finished && p.inT === null ? "out of station now" : "done"}; ${duration(Math.round(p.offStation))} out of it in ${duration(Math.round(p.led))})` : "";
    out.push(`  2. follow her two cables astern, turning where she turns, and answer her signals${station}`);
    const in1 = p.finished ? ` (${duration(p.finishT! - p.inT!)})` : p.inT !== null ? ` (in hand, ${duration(t - p.inT)})` : "";
    out.push(`  3. when she signals her course completed, recall her and hoist her in${in1}`);
    if (p.blows) out.push(`  run foul of the cutter: ${p.blows === 1 ? "once" : `${p.blows} times`}`);
  } else if (ex.kind === "engage") {
    const p = ex.progress, enemy = w.ships.find((v) => v.id === ex.engage.enemy)?.ship.name ?? ex.engage.enemy;
    out.push(`  1. cross the start line${p.started ? " (crossed)" : ""}`);
    out.push(`  2. engage the ${enemy} until the umpires rule her beaten, not closing within half a cable${p.fouls ? ` (${p.fouls === 1 ? "one foul" : `${p.fouls} fouls`})` : ""}`);
    const of = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
    if (p.started) out.push(`  ruled out of action: ours ${of(p.menOut, "man", "men")} and ${of(p.gunsOut, "gun")}; hers ${of(p.herMen, "man", "men")} and ${of(p.herGuns, "gun")}; ${of(p.powderUsed, "cartridge")} used`);
  } else if (ex.kind === "pilotage") {
    const p = ex.progress;
    out.push(`  bring her to an anchor within ${Math.round(ex.pilotage.within / 185.2 * 10) / 10} cables of ${ex.pilotage.berth.name}, to lie afloat at low water${p.finished ? " (brought up)" : ""}`);
    if (p.groundings) out.push(`  taken the ground: ${p.groundings === 1 ? "once" : `${p.groundings} times`}`);
  } else {
    out.push(`  heave to within ${Math.round(ex.station.within / 185.2 * 10) / 10} cables of ${name(ex.station.object)} and hold her there ${duration(ex.station.hold)}`);
  }
  if (v.elapsed !== null) out.push(`  time: ${duration(v.elapsed)}${v.penalties ? `, ${duration(v.penalties)} in penalties` : ""}`);
  // Par is never shown (the user, 2026-12-11): it grades the trial, and the master says how it went in words.
  const r = ex.result;
  if (r) out.push(`  result: ${r.accomplished ? `accomplished, ${r.grade}` : `not accomplished, ${r.reason}`}`);
  return out;
}

/** The canvas she carries, or is making if a change of sail is in hand (m²). */
function canvasInHand(world: World): number {
  const { target, plan } = ours(world).crew.sails;
  if (target) return presetArea(ours(world).cls, target);
  if (plan) return ours(world).cls.sails.reduce((sum, spec) => sum + planSailArea(spec, { set: plan[spec.id]!.stage === "set", reef: plan[spec.id]!.reef }), 0);
  return setSailArea(ours(world).ship, ours(world).cls);
}

/**
 * Issue the captain's orders and say what is done. Heaving to or hove to, a sail order either
 * fills her (the helm order she fills on is named) or is worked as she lies, the courses kept
 * hauled up.
 */
/**
 * Issues the orders and acknowledges the first, with the order given alongside it when that is a
 * sail order ("all plain sail ..., and steer E"). The rest of a sequence is read back by the caller.
 */
function issueAndAcknowledge(world: World, specs: OrderSpec[]): string {
  const before = vesselWork(world), was = conOf(world);
  const said = issueAndSay(world, specs) + nothingToSteerBy(world, specs[0]!);
  return replyWithHands(said, leftOff(before, world, specs), was, world);
}

/** Steering, turning or a speed ordered with no way on her, and nothing that would give her any (T247): he takes the order, and says why it will not come about yet. */
function nothingToSteerBy(world: World, spec: OrderSpec): string {
  const me = ours(world), still = Math.abs(me.ship.u) < 0.5 && !sweepsOut(me) && !lyingFast(me);
  const turns = spec.kind === "steer" || (spec.kind === "keep-on" && !me.ship.aground) || spec.kind === "full-and-by" || spec.kind === "wear" || spec.kind === "tack";
  if (turns && me.ship.aground && Math.abs(me.ship.u) < 0.5) return " But she's aground, and won't turn till she floats.";
  if (!still || !(turns || spec.kind === "keep-speed")) return "";
  if (world.wind.meanSpeed < CALM) return " But there's not a breath, and she has no way on her to steer by.";
  return turns && me.crew.sails.plan === null && !Object.values(me.ship.sails).some(isSet) ? " But she's under bare poles, with no way on her to steer by: she wants sail first." : "";
}

const ON_A_VESSEL = new Set<OrderSpec["kind"]>(["lay-aboard", "keep-station", "match-course"]);
/**
 * An order has ended some of the master's work on a vessel (laying her aboard, a station, her
 * course, her speed): he says that he leaves it off. Not when the order is itself new work on a
 * vessel, which says what it is.
 */
function leftOff(before: VesselWork[], world: World, specs: OrderSpec[] = []): string {
  if (specs.some((x) => ON_A_VESSEL.has(x.kind))) return "";
  const now = vesselWork(world);
  const ended = before.filter((b) => !now.some((n) => n.key === b.key));
  if (!ended.length) return "";
  return ` I leave off ${list(ended.map((w, i) => (i ? w.again : w.label)))}.`;
}

function issueAndSay(world: World, specs: OrderSpec[]): string {
  const first = specs[0]!;
  const alongside = stepsTogether(specs) === 2 ? describeOrder(specs[1]!) : null;
  const canvas = canvasInHand(world);
  const lying = ours(world).crew.manoeuvre?.kind === "heave-to";
  // Bound for the pilot's entry again, he means to go in after all (channel-lie-outside.ts).
  if (specs.some((x) => x.kind === "make-for" && x.target === ENTRY)) goesIn(world);
  const issued = issueOrders(world, specs);
  const acknowledged = issued.spec.kind === "under-way" ? `${underWayReply(world, issued.why, first.kind === "steer")}${first.kind === "keep-on" ? ` Then she'll go on ${forWords(first)}.` : ""}`
    // Hove to, and told to proceed so far (T266): the filling away is said with it.
    : lying && first.kind === "full-and-by" && forWords(first) && !goingRound(world) ? `Aye aye, sir: I'll fill away, and keep her full and by ${forWords(first)}.`
    : `${acknowledge(first, world, canvas)}${first.kind === "keep-on" && specs.length === 1 ? followsRun(world) : ""}`;
  // An order about a vessel: the master says what the watch makes of her, or how long until it has her figure.
  const about = specs.slice(0, alongside ? 2 : 1).find((x) => x.kind === "keep-station" || x.kind === "match-course");
  const figure = about && (about.kind === "keep-station" || about.kind === "match-course") ? figureWithOrder(world, about.target) : null;
  const her = figure ? ` ${figureWords(figure)}` : "";
  const said = (!alongside ? acknowledged
    : first.kind === "make-sail" ? acknowledged.replace(/\.$/, `, and ${alongside}.`)
    : `${acknowledged} And ${alongside}.`) + her;
  if (!lying || !isSailOrder(first)) return said;
  if (!ours(world).crew.manoeuvre) {
    if (alongside) return `${acknowledged} Fill away, and ${alongside}.`;
    const helm = ours(world).order?.spec;
    return `${said} Fill away: ${helm?.kind === "full-and-by" ? describeOrder(helm) : "steady as she goes"}.`;
  }
  // Kept hove to, the order took sail in; a plan with the courses in it would read as more canvas.
  if (first.kind !== "make-sail" || !COURSES.some((id) => resolvePreset(ours(world).cls, first.preset)[id]?.set)) return said;
  return `Aye aye, sir: ${first.preset}. All hands to shorten sail; the courses stay hauled up while she lies to, and are set when she fills away.`;
}

/**
 * Going about for an order on the other tack (ticket T1): what the master adds, or null if he is not.
 * Wearing because she will not stay, he says so as the wear begins (WearsInstead).
 */
function goingRound(world: World): string | null {
  const { crew } = ours(world);
  if (!crew.then || !crew.manoeuvre) return null;
  if (crew.manoeuvre.kind === "tack") return ": ready about!";
  return crew.manoeuvre.insteadOfTack ? "." : ": I'll wear her round.";
}

/** `canvas`: what she carried, or was making, before the order: a plan with less is shortening sail. */
function acknowledge(spec: OrderSpec, world: World, canvas: number): string {
  // Bare poles again, with none on her or the last of it coming in: nobody is sent to make sail (the user's game played on, 2026-12-28).
  const atBarePoles = Object.values(ours(world).ship.sails).some((x) => x.stage !== "furled") ? "The hands are at it now, sir: bare poles." : "She has no sail on her now, sir: she's under bare poles.";
  switch (spec.kind) {
    case "tow": return "Aye aye, sir.";
    case "anchor": return "Aye aye, sir.";
    case "rally": return "Aye aye, sir.";
    case "hail-boat": return "Aye aye, sir.";
    case "signal-gun": return `A gun to ${spec.to}, aye aye, sir.`;
    case "deep-sea-lead": return "Aye aye, sir.";
    case "leadsman-out": case "sound-in": case "darken": case "answer-light": case "guide": case "morning-tide": return "Aye aye, sir.";
    case "leave-the-day": case "go-for": return "Aye aye, sir.";
    case "make-for-port": case "risk-boat": case "wait-for-light": case "take-his-men": case "send-early": case "four-in": case "call-for-light": case "boats-ready": case "embark": case "another-night": case "tell-tomorrow": return "Aye aye, sir.";
    case "yaw-beyond": return "Aye aye, sir.";
    case "draw": return "Aye aye, sir.";
    case "repel-boarders": return "Repel boarders, aye aye, sir!";
    case "steer": if (spec.seaward) return `Aye aye, sir. I'll stand her out to sea: ${compassName(spec.heading)}, and ${distanceWords(spec.distanceNm!)} of it will give us an offing.`;
      if (turnsAtAnchor(ours(world), spec)) return `Aye aye, sir: the sweeps shall turn her head to ${courseName(spec.heading)}, and hold it there.`;
      if (underSweeps(ours(world)) && !ours(world).ship.aground && !spec.seaward) return `${spec.getOut ? "I'll get the sweeps out for it, sir. " : ""}${rowedAnswer(world, spec)}`;
      if (spec.distanceNm === undefined && spec.forS === undefined && insideTheWind(world, spec.heading)) return `Aye aye, sir: her head up to ${courseName(spec.heading)}. She'll lose her way as she comes to the wind, and she'll not lie so for long.`;
      return spec.distanceNm === undefined && !(spec.forS !== undefined && spec.regardless) ? `Aye aye, sir${goingRound(world) ?? "."}` : `Aye aye, sir: ${courseName(spec.heading)} ${forWords(spec)}.`;
    case "keep-on": return keepOnAnswer(world, spec);
    case "full-and-by": {
      const round = goingRound(world);
      // A course ordered that rounds to the nearest she lies, taken without asking (T91): the course said.
      const at = spec.nearest === undefined ? "" : `: ${compassName(spec.nearest)}`, run = forWords(spec) && ` ${forWords(spec)}`;
      if (spec.wanted !== undefined) return `She'll not lie ${courseName(spec.wanted)}, sir. I've put her as near it as she'll go: ${compassName(spec.nearest!)}, full and by${run}.`;
      if (round === null) return `Full and by${run}, sir${at}.`;
      const tack = `Full and by on the ${spec.tack ?? (norm180(envOf(world).wind.dir - ours(world).ship.heading) >= 0 ? "larboard" : "starboard")} tack${run}, sir`;
      return at ? `${tack}${at}.${round === "." ? "" : ` ${round.charAt(2).toUpperCase()}${round.slice(3)}`}` : `${tack}${round}`;
    }
    case "tack": return spec.regardless ? "We'll try her, sir. Ready about!" : "Ready about, sir. Aye aye.";
    case "wear": return "Wear ship, aye aye, sir.";
    case "heave-to": return `Heave to, aye aye, sir.${heaveToWarning(world)}`;
    case "round-up": return roundUpAnswer(world);
    case "refit": return ours(world).order?.refit === "lying-to" ? "Aye aye, sir: she's clear of their guns, so I'll heave to and refit here." : "Haul off and refit, aye aye, sir: I'll stand away out of their reach and heave to.";
    case "make-sail": if (!canvas && !presetArea(ours(world).cls, spec.preset)) return atBarePoles;
      return `Aye aye, sir: ${spec.preset}. All hands to ${presetArea(ours(world).cls, spec.preset) < canvas ? "shorten" : "make"} sail.`;
    case "carry-sail": return "Aye aye, sir. I'll carry all the sail she'll bear, and shift it as the wind serves.";
    case "handle-sail": {
      // The courses let fall again at quarters with an enemy in sight (T125): he obeys, and would have them up again.
      if (spec.work === "set" && spec.sails.some((id) => COURSES.includes(id)) && ours(world).quarters && enemyInSight(world)) {
        const them = spec.sails.length > 1 || /courses/.test(spec.name) ? "them" : "it";
        return `Let fall ${spec.name}, aye aye, sir. I'll have ${them} up again before we fire, if I may.`;
      }
      const words = sailWorkWords(spec.work, spec.name).order;
      // Under a plan the captain named, a sail ordered singly is his: the master leaves it as ordered (T160).
      const held = heldSails(world), his = conOf(world).sailWork === "plan" && spec.sails.every((id) => held.includes(id));
      const name = spec.name.replace(/^the /, ""), are = spec.sails.length > 1 || /s$/.test(name) ? "are" : "is";
      const yours = his ? ` The ${name} ${are} yours, sir; I keep the rest.` : "";
      return `${words.charAt(0).toUpperCase()}${words.slice(1)}, aye aye, sir.${spec.work === "let-fly" ? " Let go the sheets!" : ""}${yours}`;
    }
    case "fill": return `Fill ${spec.name}, aye aye, sir.`;
    case "beat-to": return `Aye aye, sir. We'll work up to it.`;
    case "sail-course": return "Sail the course, aye aye, sir.";
    case "round": return `Round ${spec.name}${spec.side ? `, leaving it to ${spec.side}` : ""}. Aye aye, sir.`;
    case "make-for": return `Make for ${spec.name}, aye aye, sir.`;
    case "chase": {
      if (spec.how === "intercept") return `Aye aye, sir: I'll steer to head off ${spec.name}.`;
      if (spec.how !== "rake") return `Make for ${spec.name}, aye aye, sir.`;
      // Raking her: the master crosses her stern; the guns fire as they bear if they can (the-masters-close-orders.md).
      const guns = ours(world).order?.rake?.guns;
      const then = guns === "firing" ? " The guns will fire as they bear as we cross."
        : guns === "colours" ? " We're not under our own colours, sir: hoist them, and order the guns to fire as we cross."
        : " The guns are not run out, sir: we'll cross her stern, and they'll fire as you order.";
      return `Aye aye, sir: I'll cross ${spec.name}'s stern, half a cable under it.${then}`;
    }
    case "bring-to": return `Bring to by ${spec.name}, aye aye, sir.`;
    case "lay-aboard": {
      const task = ours(world).crew.task;
      const struck = struckVessel(world, spec.target);
      // He says plainly why she makes sail (T62: the user could not tell whether she was fighting on while struck).
      const hail = struck ? ` I've hailed her to keep way on under her ${steadySail(struck.cls)}, sir, steering ${compassName(steadyCourse(world))}, so we can range up on her. She's struck, and doing as she's bid.` : "";
      return `Lay ${spec.name} aboard${boardAtWords(spec.at)}, aye aye, sir.${hail}${task?.kind === "alongside" ? ` ${layAboardPlan(world, task, spec.side !== undefined)}` : ""}`;
    }
    case "shiver": return spec.groups.length === 1 && spec.groups[0] === "spanker" ? `Brail up ${spec.name}, aye aye, sir.` : `Shiver ${spec.name}, aye aye, sir.`;
    case "keep-station": case "match-course": case "keep-speed": {
      if (spec.kind === "keep-speed" && !ours(world).crew.speed && underSweeps(ours(world))) return paceWords(world, ours(world), spec.kn);
      // It takes her minutes to lose her way or gather it (T222): he says he will tell the captain, who else thinks it is not being done.
      const tell = spec.kind === "keep-speed" ? ours(world).crew.speed?.tell : undefined;
      const after = !tell ? "" : tell.down ? " She'll be a few minutes losing her way: I'll tell you when she's down to it." : " I'll tell you when she has it.";
      const words = describeOrder(spec); return `${words.charAt(0).toUpperCase()}${words.slice(1)}, aye aye, sir.${after}`;
    }
    case "quarters": return spec.beat === "to" ? `Beat to quarters, aye aye, sir! She'll be cleared for action in ${minutesWords(CLEAR_FOR_ACTION)}.` : "Beat the retreat, aye aye, sir.";
    case "hook-on": return spec.when === "now" ? "Hook on at once, aye aye, sir." : "Aye aye, sir: we'll hook on when the way is off her.";
    case "recall-boat": return "Aye aye, sir.";
    case "cease-fire": return "Cease firing, aye aye, sir.";
    case "bend": return spec.storm !== undefined ? stormWords(world, spec.storm, ours(world).crew.bending?.last ?? []) : spec.up ? sparesUpWords(world, ours(world).crew.bending?.roused ?? []) : spec.down ? sparesDownWords(world, ours(world).crew.bending?.struck ?? []) : bendWords(world, ours(world).crew.bending?.last ?? []);
    case "pumps": { const last = lastPumps(ours(world)); return spec.stop ? stopPumpsWords(1) : last ? pumpsWords(last) : "Aye aye, sir."; }
    case "sweeps": {
      // As the order on deck is answered, with what it costs the guns at quarters (the agent's UAT, 2026-12-19).
      const said = ours(world).sweeps?.said;
      const turning = spec.turn !== undefined && sweepsOut(ours(world)) ? spec.guns ? `I'll bring her head round to ${courseWords(spec.turn)}, and lay them in when she's there.` : `I'll bring her head round to ${courseWords(spec.turn)}, and hold it there.` : "";
      return said ? [said.master, turning, said.lieutenant ?? ""].filter(Boolean).join(" ") : "Aye aye, sir.";
    }
    case "repair": { const last = ours(world).repairs?.last; return last ? repairWords(last, spec) : "Aye aye, sir."; }
    case "colours": return !spec.then ? (spec.show === "own" ? "Hoist our colours! Aye aye, sir." : "Aye aye, sir.") : spec.show === "own" ? "Hoist our colours! Aye aye, sir, and fire as you ordered." : "Aye aye, sir. Fire!";
    case "under-way": return underWayReply(world);
    case "back-sails": return spec.when === "now" ? "Aback at once, aye aye, sir." : spec.when === "shiver" ? "Aye aye, sir: shivering." : `Aye aye, sir: ${spec.name} first.`;
    case "guns": {
      const then = spec.then === "as-they-bear" ? ", and fire as they bear" : spec.then === "broadside" ? ", and fire a broadside when they are out" : spec.then === "by-broadside" ? ", and fire by broadsides" : spec.then === "held" ? ", and hold them for your word" : "";
      return `Run out the ${spec.side} guns, aye aye, sir${then}. They'll be run out in ${secondsWords(gunsReadyIn(world, spec.side))}.`;
    }
  }
}

/**
 * The master's answer to "what would you advise?" (under-way.md, U6): the question he puts, left open
 * for the captain's yes, and the game waits on it; what he is about, if he has the work in hand; or
 * null with nothing to say, when she does very well as she is.
 */
function hisAdvice(s: Session): string | null {
  const world = s.clock.world;
  // M. de Kergoat's question is the captain's, and no officer advises him of it (kergoat-leave.ts).
  if (leaveWanted(world)) return "It's for you to say who comes aboard her, sir. He's waiting to be told.";
  // In a lesson he says what the book says, in his own words (learning-the-ropes.md); with a question of his own open, that comes first.
  const taught = s.learn?.lesson && !world.officers.inquiry ? pageOf(s.learn, s.clock).officer : undefined;
  if (taught) return taught.words;
  // Too close in to anchor on a lee shore (T100): that comes first, then whatever he would have her do to claw off.
  const lee = world.officers.findings.find((f) => f.kind === "lee-shore" && f.facts.close === "yes");
  const first = lee ? inquiryWords({ kind: lee.kind, facts: lee.facts, proposal: null }, world) : "";
  const channel = channelAdvice(world);
  if (channel && world.channel && entryUnlaid(world)) world.channel.shown = true; // how the entry is laid off (channel-aims.ts)
  if (channel) return channel;
  // The lugger upon us comes before anything else he might advise (the-patrol-lugger.md).
  const lugger = ours(world).ship.aground ? null : luggerComing(world);
  if (lugger) return [first, comingWords(lugger)].filter(Boolean).join(" ");
  const q = adviseCaptain(world), boat = q?.kind === "surf-counsel" ? surfOpinion(world) : null;
  if (boat) return SURF_OPINION[boat]; // the question put is the first lieutenant's: asked, the master gives his own opinion of it
  if (q) { pause(s.clock); return [first, inquiryWords(q, world)].filter(Boolean).join(" "); }
  if (first) return first;
  // Aground, he says how he means to get her off (T91), before anything he holds.
  const ground = ours(world).ship.aground ? nextStepAdvice(world) : null;
  if (ground) return ground;
  const aim = underWayAim(world);
  if (aim) return `I'm getting her under way, sir: I'll ${aim}.`;
  // One of them within reach of our guns already: what to do about her, and no more of whom to begin with (docs/review/mission-1-newcomer.md).
  if (escortInHand(world) && plainStep(world)) return null;
  // Both escorts to fight: which he would not leave till last (T171), before what he is about.
  const foes = weatherlyAdvice(world);
  if (foes) return foes;
  const con = conOf(world);
  // The captain at the helm himself on the night's service: the next step toward it, and not only what sail he carries (a playtest, 2026-12-26).
  const next = con.helm !== "master" && world.service && !world.service.ended ? nextStepAdvice(world) : null;
  if (next) return next;
  // A sea trial with nothing in hand that serves it: its next step (trial-advice.ts).
  const trial = trialAdvice(world);
  if (trial) return trial;
  // He has only the sails, and there is a plain step to be taken: that, from the first lieutenant (T262).
  if (con.helm !== "master" && plainStep(world)) return null;
  if (con.helm === "master" || con.sails === "master") return intentions(world);
  // With the level's aim in hand (the raid, the anchorage), the next step toward it (T91).
  return nextStepAdvice(world);
}
/** The master's answer with nothing to advise, and no orders to go by. */
const AS_SHE_IS = "She's doing very well as she is, sir.";
const advice = (s: Session): string => hisAdvice(s) ?? AS_SHE_IS;

/** "That will do for today", and the like: the captain ends the day of working up. */
const DAY_END_WORDS = ["that will do for today", "that'll do for today", "that will do for the day", "end the day"];
function endsTheDay(cmd: string, rest: string[]): boolean {
  return DAY_END_WORDS.includes([cmd, ...rest].join(" ").replace(/[.!]+$/, ""));
}

/** The captain ends the day: an exercise in hand is cut short, the letters are read, and the game asks about tomorrow. */
function endTheDay(s: Session): string[] {
  const world = s.clock.world;
  const ex = trialInHand(world);
  const warn = ex?.progress.started ? ` ${ex.title} will go down as not accomplished, sir.` : "";
  closeInquiry(world);
  endDay(world, "dismissed");
  // The world changed without a step: tell the watchers (the god view's server, the save).
  for (const watch of s.observers) watch(world, []);
  pause(s.clock);
  return drain(s, [`First lieutenant: Very good, sir.${warn} I'll tell the master we're done for the day.`, ...closeOfDay(s)]);
}

/** Words for an offing and no more: in the open sea there is no land to take it from. */
const OFFING_ONLY = /\b(?:land|shore|coast|offing|claw)\b/i;

/** "Head to port" and "head out to sea" are one order (going-home.ts): on the French coast she is taken out to sea, and in the open sea the day is ended. */
function homeOrSea(world: World, d: Directive, text: string): Directive {
  if (d.intent.kind === "make-port" && seaFirst(world)) return { ...d, intent: { kind: "stand-out" } };
  if (d.intent.kind === "stand-out" && !d.then && !OFFING_ONLY.test(text) && seaIsHome(world) && seawardCourse(world, ours(world)) === null) return { ...d, intent: { kind: "make-port" } };
  return d;
}

/** At the close of the day: saved, the letters (or that there is nothing to report), and the question about tomorrow. */
function closeOfDay(s: Session): string[] {
  const b = s.clock.world.board!;
  s.dayEnded = true;
  closeInquiry(s.clock.world);
  if (b.results.length) s.saveProgress?.();
  const out: string[] = [];
  if (!b.letters.length) out.push(spoken("first-lieutenant", "Nothing was performed today, sir: there is nothing to report to the Port Admiral."));
  const letters = b.letters.flatMap((l, i) => [...(i ? [""] : []), ...letterLines(l)]);
  if (letters.length) out.push("", ...ending(s, "The day's letters", letters, [{ words: "Stand out again tomorrow", line: "tomorrow" }, { words: "Save and quit", line: "save and quit" }]));
  out.push("", dayEndQuestion(s));
  return out;
}

function dayEndQuestion(s: Session): string {
  return spoken("first-lieutenant", dayEndWords(s));
}

function dayEndWords(s: Session): string {
  return allPartsDone(progressNow(s.clock.world))
    ? "We have no further orders yet, sir. Another day's exercise, or shall I see her secured? (tomorrow; or save and quit)"
    : "Shall we stand out again tomorrow, sir, or shall I see her secured? (tomorrow; or save and quit)";
}

/** A letter as read out: who it is from, then its paragraphs. */
function letterLines(l: Letter): string[] {
  return [`A letter from ${l.from} (day ${l.day}):`, ...l.paragraphs.flatMap((p) => ["", ...p.split("\n").map((x) => `  ${x}`)])];
}

/** `letters`: the latest day's letters, or with `all` every one received. */
function letters(s: Session, all: boolean): string[] {
  const b = s.clock.world.board!;
  const ls = [...b.progress.letters, ...b.letters];
  if (!ls.length) return [spoken("first-lieutenant", "No letters yet, sir.")];
  const last = Math.max(...ls.map((l) => l.day));
  return reading(s, { title: "Your letters", lines: (all ? ls : ls.filter((l) => l.day === last)).flatMap((l, i) => [...(i ? [""] : []), ...letterLines(l)]) });
}

const TOMORROW_WORDS = ["tomorrow", "yes", "y", "aye", "next day", "another day", "stand out again", "stand out tomorrow"];
const SECURE_WORDS = ["no", "n", "secure", "secure her", "see her secured", "save and quit", "save and exit"];
/** What may still be asked once the day has ended: reports and the written word, not orders or time. */
const AFTER_THE_DAY = ["help", "?", "board", "letters", "orders", "status", "st", "marks", "course", "sails"];
/** What may still be asked once a level with no board has ended (the sloop taken, T79). */
const AFTER_THE_LEVEL = ["help", "?", "status", "st", "sails"];

/** A line after the day has ended: tomorrow, secure her and leave, a report, or "the day is done". */
function afterTheDay(s: Session, text: string, cmd: string, rest: string[], arg: string): string[] {
  const world = s.clock.world;
  const entry: CommandEntry = { t: world.t, line: text };
  s.history.push(entry);
  if (s.record) appendFileSync(s.record, JSON.stringify(entry) + "\n");
  note(s, { kind: "command" });
  // No board: the first command's day over (T79). Reports may still be read; nothing else is done.
  if (!world.board) {
    if (AFTER_THE_LEVEL.includes(cmd) && (rest.length === 0 || cmd === "help" || cmd === "?")) return sessionCommand(s, cmd, rest, arg, false)!;
    // On from it to the road home with the news, where the program can (main.ts, `goOn`).
    if (onward(s) && /^(go on|on|next|yes)[.!]?$/i.test(text.trim())) {
      s.quit = true; s.goOn = NEWS_LEVEL;
      if (s.trace) flushTrace(s.trace);
      if (s.record) record(s, null);
      return [];
    }
    // The corvette's morning offered again (level-3-the-fight.md): the level begun afresh, where the program can (main.ts, `goOn`).
    if (world.picket && /^(again|(play|try) (it|the morning|the level) again|the morning again|yes)[.!]?$/i.test(text.trim())) {
      s.quit = true; s.goOn = s.meta.scenario === LEVEL_THREE ? LEVEL_THREE : "picket";
      if (s.trace) flushTrace(s.trace);
      if (s.record) record(s, null);
      return ["(The morning again, from before sunrise.)"];
    }
    // The page's way out, a button on the night's last paper, goes with that paper; it is laid before him again with this (2026-12-30: put away, only the typed word was left).
    return ending(s, "The day is done", [spoken("first-lieutenant", world.convoy?.ended === "taken" || world.nightFleet?.ended?.why === "taken" ? "The sloop is the enemy's, sir: we have no more orders to give. (quit to leave the level)"
      : world.channel?.wrecked ? "The ship is lost, sir: there are no more orders to give. (quit to leave the level)"
      : "The day is done, sir: there is no more to be done today. (quit to leave the level)")]);
  }
  const words = text.toLowerCase().replace(/[.!?]+$/, "");
  if (TOMORROW_WORDS.includes(words)) return newDay(s);
  if (SECURE_WORDS.includes(words)) {
    s.quit = true;
    if (s.trace) flushTrace(s.trace);
    if (s.record) record(s, null);
    return [spoken("first-lieutenant", "Very good, sir. I'll see her secured.")];
  }
  const alone = rest.length === 0;
  if (AFTER_THE_DAY.includes(cmd) && (alone || cmd === "help" || cmd === "?" || (cmd === "letters" && rest[0] === "all"))) {
    return sessionCommand(s, cmd, rest, arg, false)!;
  }
  return [spoken("first-lieutenant", `The day is done, sir. ${dayEndWords(s)}`)];
}

/**
 * The next day of working up, in the same game: the board laid again in the new day's wind from
 * the progress saved at the close of this one (an empty day is sailed again), the ship back by the
 * rendezvous, and the Port Admiral's orders read. A replay does the same from the same line.
 */
function newDay(s: Session): string[] {
  const old = s.clock.world, b = old.board!;
  const par = b.stations.some((x) => x.exercise.par !== null);
  const world = createBoard(b.seed, { progress: progressNow(old), par });
  const clock = createClock(world, { rate: s.clock.rate, autoPause: s.clock.autoPause });
  clock.paused = true;
  attach(s, clock);
  s.clock = clock;
  s.beganAt = world.t;
  s.dayEnded = false;
  s.askedNext = false;
  delete s.nextToldToday;
  s.lastReport = null;
  s.lastReportT = 0;
  const nb = world.board!;
  const orders = boardOrders(world, accomplishedTasks(nb.progress));
  return [
    spoken("first-lieutenant", `Very good, sir. The ${ordinal(nb.day)} day of working up${nb.part > b.part ? `, and the first of its ${ordinal(nb.part)} part: ${PARTS[nb.part]!.name}` : ""}: the wind is from the ${compassName(nb.wind)}, and she lies under topsails by the rendezvous.`),
    "", ...reading(s, { title: "Your orders", lines: orders.flatMap((p, i) => (i ? ["", p] : [p])) }), "", ...status(s),
  ];
}

const ORDINALS = ["", "first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth"];
const ordinal = (n: number) => ORDINALS[n] ?? `${n}th`;

/** The master's figures for how close she lies, for the sail she has set and the wind. */
function refreshWeatherliness(world: World): void {
  const sails = perceive(world).sails;
  if (!ours(world).cls.presets[sails]) return;
  ours(world).crew.weatherliness = estimateWeatherliness(ours(world).cls, sails, Math.max(6, Math.round(toKnots(world.wind.meanSpeed))));
}

const sailNamed = (world: World, arg: string) => ours(world).cls.sails.find((x) => x.id === arg || x.name === arg.toLowerCase());

/** Dev mode's commands; "set" and "furl" only for a sail she has, so "set a course" is an order. */
function devHandles(s: Session, cmd: string, arg: string): boolean {
  if (cmd === "set" || cmd === "furl") return !!sailNamed(s.clock.world, arg);
  return ["rudder", "wind", "trace"].includes(cmd);
}

function devCommand(s: Session, cmd: string, rest: string[], arg: string): string[] | null {
  const world = s.clock.world;
  if (cmd === "rudder") {
    ours(world).order = null;
    orderHelm(ours(world).crew, { kind: "rudder", angle: Number(rest[0]) });
    return [`Rudder ${Number(rest[0])}°.`];
  }
  if (cmd === "set" || cmd === "furl") {
    const sail = sailNamed(world, arg);
    if (!sail) return [`No sail "${arg}". Sails: ${ours(world).cls.sails.map((x) => x.id).join(", ")}`];
    ours(world).ship.sails[sail.id]!.stage = cmd === "set" ? "set" : "furled";
    return [`${sail.name} ${cmd === "set" ? "set" : "furled"}.`];
  }
  if (cmd === "wind") {
    const dir = parseCompass(rest[0] ?? "");
    const kn = Number(rest[1]);
    const over = Number(rest[2] ?? 5) * 60;
    if (dir === null || !Number.isFinite(kn)) return ["wind <dir> <kn> [minutes]"];
    scheduleWindChange(world.wind, { at: world.t, over, toDir: dir, toSpeed: knots(kn) });
    return [`The wind will go to ${rest[0]!.toUpperCase()} ${kn} kn over ${over / 60} minutes.`];
  }
  if (cmd === "trace") {
    if (rest[0] === "off" || !rest[0]) {
      if (s.trace) flushTrace(s.trace);
      s.trace = null;
      return ["Trace off."];
    }
    const file = arg;
    writeFileSync(file, "t,x,y,heading,u,v,r,rudder,heel,awa,aws,twa,tws,drive,side\n");
    s.trace = { file, rows: [] };
    return [`Tracing to ${file}.`];
  }
  return null;
}

/** A line that asks something, and orders nothing. */
const ASKS = /\?\s*$|^(?:where|what|which|who|how|is|are|can|do|does|has|have|why|when)\b/i;

/**
 * Orders for a briefed ship given before she was made out (T184, wrong-ship.ts), carried out now as the captain gave them,
 * and not logged again: the log has his yes, and a replay carries them out by it. With none that is an order, she is closed.
 */
function carryKept(s: Session, lines: readonly string[], name: string): string[] {
  const world = s.clock.world, kept = s.history.length, record = s.record, carrying = s.carrying, note = s.note;
  const orders = lines.map((line) => ({ line, reply: interpretOffline(line, contextFor(world)).reply })).filter((o) => o.reply.kind === "directive");
  const out: string[] = [];
  s.carrying = true;
  s.record = null;
  s.note = null;
  try {
    for (const o of orders.length ? orders : [{ line: `close ${targetName(name)}`, reply: undefined }]) out.push(...run(s, o.line, o.reply, false) as string[]);
  } finally {
    s.record = record;
    s.note = note;
    s.history.length = kept;
    if (carrying === undefined) delete s.carrying; else s.carrying = carrying;
  }
  return out;
}

/** The briefed ships a line names, by id (T184, wrong-ship.ts). */
function briefedIn(world: World, text: string): string[] {
  const said = normalise(text).text;
  return world.briefing!.names.filter((n) => new RegExp(`\\b${normalise(n.name).text}\\b`).test(said)).map((n) => n.id);
}

/** The briefed name a line gives that no sail in sight has been put to, and none is likeliest (T144). */
function unmadeNamed(world: World, text: string): string | null {
  const said = normalise(text).text;
  return contextFor(world).briefed?.unmade.find((n) => new RegExp(`\\b${normalise(n).text}\\b`).test(said)) ?? null;
}

/**
 * An order that named a briefed vessel by the one sail likeliest hers (T144): the officer says so, and the name is
 * supposed of her from then on. Returns his line, or null.
 */
function takenAsLikeliest(world: World, text: string, ctx: ParseContext): string | null {
  const said = normalise(text).text;
  const l = ctx.briefed?.likely.find((x) => new RegExp(`\\b${normalise(x.briefed).text}\\b`).test(said));
  if (!l) return null;
  const k = knownOf(ours(world), l.id), b = world.briefing!.names.find((n) => n.name.toLowerCase() === l.briefed)!;
  if (k) k.supposed = b.id;
  return spoken("officer-of-the-watch", `${l.name.charAt(0).toUpperCase()}${l.name.slice(1)} is likeliest her, sir.`);
}
