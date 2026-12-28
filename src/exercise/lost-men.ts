/**
 * Who fell (T214, E5). A raid left to the officers, a battery stormed and a vessel cut out are drawn as so many killed, wounded and missing, and not as men; but some of those who go may be the flagship's marines, whom Sir Edmund
 * counts. So the losses are shared between the marines and the seamen by how many of each went (ESTIMATE: a marine is as likely to be hit as a seaman), on dice of their own, so that nothing else drawn for the night is moved. The
 * officer who led is counted by himself.
 */
import { numberWords } from "../core/words.ts";

const FATES = ["killed", "missing", "wounded"] as const;
export type Fates = Record<(typeof FATES)[number], number>;
/** Those lost by a party, the officer who led it apart. */
export interface LostMen { marines: Fates; seamen: Fates; leader?: "killed" | "wounded"; /** The royalist soldiers who went with them (royalists.ts), if there were any. */ royalists?: Fates }

/** The losses as they were drawn, shared one man at a time. `party`: how many went in all, `marines` of them marines and `royalists` of them royalists; `dice`: from 1 to 100, one for each man lost but the leader. */
export function shareLost(cost: { killed: number; wounded: number; missing?: number; leader?: "killed" | "wounded" }, marines: number, party: number, dice: readonly number[], royalists = 0): LostMen {
  const out: LostMen = { marines: { killed: 0, missing: 0, wounded: 0 }, seamen: { killed: 0, missing: 0, wounded: 0 }, ...(cost.leader ? { leader: cost.leader } : {}), ...(royalists ? { royalists: { killed: 0, missing: 0, wounded: 0 } } : {}) };
  let red = marines, theirs = royalists, men = party, k = 0;
  for (const f of FATES) for (let i = (cost[f] ?? 0) - (cost.leader === f ? 1 : 0); i > 0; i--, men--) {
    // The marines are at one end of the die and the royalists at the other, so that nobody is moved by there being none of the one or the other.
    const d = red > 0 || theirs > 0 ? dice[k++ % dice.length]! : 0;
    if (red > 0 && d <= (100 * red) / men) { out.marines[f]++; red--; } else if (theirs > 0 && d > 100 - (100 * theirs) / men) { out.royalists![f]++; theirs--; } else out.seamen[f]++;
  }
  return out;
}

/** The killed and the missing of either: those who do not come back. */
export const goneOf = (f: Fates): number => f.killed + f.missing;

/** Which of the losses just told were marines, in a sentence; nothing, if none were. With royalists in the party it is said of our own. */
export function marinesWords(l: LostMen): string {
  const our = l.royalists ? "our" : "the";
  const parts = (["killed", "wounded", "missing"] as const).flatMap((f) => {
    const n = l.marines[f], all = n + l.seamen[f] + (l.leader === f ? 1 : 0);
    return !n ? [] : [n < all ? `${numberWords(n)} of ${our} ${f}` : n === 1 ? `${our} man ${f}` : `${n === 2 ? "both" : "all"} of ${our} ${f}`];
  });
  if (!parts.length) return "";
  const n = l.marines.killed + l.marines.wounded + l.marines.missing, said = parts.length < 2 ? parts[0]! : `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`;
  return `${said[0]!.toUpperCase()}${said.slice(1)} ${n === 1 ? "is a marine" : "are marines"} from the flagship.`;
}
