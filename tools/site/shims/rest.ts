/** What the game's modules import of Node and never call when it is played: the build of a stale page, the workers of the measures, the harness's kept games, the paid services' packages. */
const no = (what: string) => (): never => { throw new Error(`${what} is not to be had in the browser`); };
export const spawnSync = no("spawnSync"), spawn = no("spawn"), fork = no("fork"), serialize = no("serialize"), deserialize = no("deserialize"), createRequire = no("createRequire");
export const availableParallelism = (): number => 1;
export const fileURLToPath = (u: string | URL): string => new URL(u).pathname, pathToFileURL = (p: string): URL => new URL(`file://${p}`);
/** The coast is unpacked before the game loads (worker.ts), so there is nothing left to do. */
export const gunzipSync = <T>(b: T): T => b;
export class StringDecoder { write = no("StringDecoder"); }
export class TypeSafe { constructor() { no("Jev")(); } }
export default class Anthropic { constructor() { no("Claude")(); } }
