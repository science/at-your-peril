import { AUTO_PAUSE_MODES, type AutoPause } from "../time/controller.ts";

/** `npm run game [level] [--seed N] [--autopause normal|aggressive|off] [--no-autopause] [--dev] [--viz [port]] [--replay file] [--offline] [--no-journal] [--station exercise] [--save name] [--no-save] [--live-captain]` (npm start takes the same). With no level, the level menu. */
export interface Args {
  /** The level to start at once; null shows the level menu (docs/design/level-menu.md). */
  scenario: string | null;
  seed: number;
  autoPause: AutoPause;
  dev: boolean;
  viz: { port: number } | null;
  replay: string | null;
  /** Understand orders with the lexicon alone: no Jev or Claude calls, even with keys. */
  offline: boolean;
  /** Write the parse journal (journal.ts) under journal/: every line typed and what was made of it. */
  journal: boolean;
  /** Working up: start her at this exercise's start instead of the rendezvous (for UAT). */
  station: string | null;
  /** Working up: the save that keeps her progress, saves/<name>.json; null keeps none (--no-save). */
  save: string | null;
  /**
   * The sham fight: Jev, and Claude when Jev is unsure, command the other ship instead of the coded
   * rules (the-opposing-captain.md, P7). Paid, with keys; off by default until the captain's corpus
   * has been labelled and Jev found to agree (P7's gate).
   */
  liveCaptain: boolean;
}

export const DEFAULT_VIZ_PORT = 5174;

export function parseArgs(argv: string[]): Args {
  const args: Args = { scenario: null, seed: 1, autoPause: "normal", dev: false, viz: null, replay: null, offline: false, journal: true, station: null, save: "captain", liveCaptain: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    if (a === "--seed") args.seed = Number(argv[++i]);
    else if (a === "--no-autopause") args.autoPause = "off";
    else if (a === "--autopause") {
      const mode = argv[++i] as AutoPause;
      if (!AUTO_PAUSE_MODES.includes(mode)) throw new Error("--autopause takes normal, aggressive or off");
      args.autoPause = mode;
    } else if (a === "--dev") args.dev = true;
    else if (a === "--offline") args.offline = true;
    else if (a === "--live-captain") args.liveCaptain = true;
    else if (a === "--no-journal") args.journal = false;
    else if (a === "--replay") args.replay = argv[++i] ?? null;
    else if (a === "--station") args.station = argv[++i] ?? null;
    else if (a === "--save") args.save = argv[++i] ?? null;
    else if (a === "--no-save") args.save = null;
    else if (a === "--viz") {
      const next = argv[i + 1];
      args.viz = { port: next !== undefined && /^\d+$/.test(next) ? Number(argv[++i]) : DEFAULT_VIZ_PORT };
    } else if (!a.startsWith("--")) args.scenario = a;
  }
  return args;
}
