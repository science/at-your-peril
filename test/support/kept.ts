/**
 * A game played once and gone on from by several tests (docs/review/test-throughput.md): the opening they share is
 * played the first time one of them asks for it, kept, and each is given its own copy as it stood. The copy is exact,
 * the dice and all (cloneWorld; src/cli/keep.ts), so a test finds what it would have found by playing the opening itself.
 *
 * Made in the test file, by the tests that share it: nothing is kept from one file to the next.
 */
import { keepSession, restoreSession } from "../../src/cli/keep.ts";
import type { Session } from "../../src/cli/session.ts";
import { cloneWorld, type World } from "../../src/orders/world.ts";

/** A world made once by `make`: a copy of it at each call. */
export function keptWorld(make: () => World): () => World {
  let kept: World | null = null;
  return () => cloneWorld((kept ??= make()));
}

/** A game begun by `fresh` and played once by `play`: at each call a fresh session set to where it stood, with what `play` gave back. */
export function keptGame<T>(fresh: () => Session, play: (s: Session) => T): () => { s: Session; played: T } {
  let kept: { game: Buffer; played: T } | null = null;
  return () => {
    if (!kept) {
      const s = fresh(), played = play(s), game = keepSession(s);
      if (!game) throw new Error("the game could not be kept: it holds what a copy would not give back exactly");
      kept = { game, played };
    }
    const s = fresh();
    restoreSession(s, kept.game);
    return { s, played: kept.played };
  };
}
