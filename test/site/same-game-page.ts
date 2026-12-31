/** The golden check's games (scripts/golden.ts) played in a browser's own page, for same-game.test.ts: built there with the site's stand-ins for Node. `process` is on the page before this is. */
import { goldenRun } from "../../scripts/golden.ts";
(globalThis as unknown as Record<string, unknown>).sameGame = (names: string[]) => names.map((n) => { const { hash, lines } = goldenRun(n); return { hash, lines }; });
