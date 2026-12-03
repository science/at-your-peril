/** `npm start [scenario] [--seed N] [--no-autopause] [--dev] [--viz [port]] [--replay file]` */
export interface Args {
  scenario: string;
  seed: number;
  autoPause: boolean;
  dev: boolean;
  viz: { port: number } | null;
  replay: string | null;
}

export const DEFAULT_VIZ_PORT = 5174;

export function parseArgs(argv: string[]): Args {
  const args: Args = { scenario: "demo", seed: 1, autoPause: true, dev: false, viz: null, replay: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    if (a === "--seed") args.seed = Number(argv[++i]);
    else if (a === "--no-autopause") args.autoPause = false;
    else if (a === "--dev") args.dev = true;
    else if (a === "--replay") args.replay = argv[++i] ?? null;
    else if (a === "--viz") {
      const next = argv[i + 1];
      args.viz = { port: next !== undefined && /^\d+$/.test(next) ? Number(argv[++i]) : DEFAULT_VIZ_PORT };
    } else if (!a.startsWith("--")) args.scenario = a;
  }
  return args;
}
