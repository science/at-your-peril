/**
 * The night over, and the ship out of the pilot's channel with her work done or part of it (docs/design/the-pilots-channel.md): what is told before the
 * level closes. By docs/references/narrator-style-guide.md. Invented.
 */
import { countWords, theCount } from "../core/words.ts";
import { pilotAway } from "../orders/channel.ts";
import { soldiersOf } from "../orders/ferry.ts";
import type { World } from "../orders/world.ts";
import { hour } from "./sand-words.ts";
import { firstLieutenantOf } from "./speaker.ts";

const capital = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
/** When the land is out of sight, from the order to stand out (s). ESTIMATE. */
const OUT_OF_SIGHT = 5400;

/** Told of the pilot's channel alone, with the four ashore; nothing elsewhere. */
export function nightOutWords(world: World): string[] {
  const four = world.shoreParties?.find((p) => p.kind === "passengers"), men = soldiersOf(world);
  if (!world.channel || !men || four?.where !== "ashore") return [];
  const n = men.ferried!.aboard, all = theCount(men.count), left = men.count - n;
  const away = `By ${hour(world.t + OUT_OF_SIGHT)} the land is out of sight astern, and the hands who have been at the braces and the lead since the afternoon are sent below. You give ${firstLieutenantOf(world)} a course that will keep her out of sight of the coast, and stay on deck until you are sure that nothing has come out after you.`;
  const below = (who: string) => `${who} are between decks, sitting wherever there is room for a man to sit, and the galley fire has been lit again to give them something hot, for most of them came over the gunwale wet to the waist.`;
  const soldiers = !left
    ? `${below(capital(all))} The arms that Captain d'Auvergne has found for them are in the hold under their feet, and when M. de Kergoat hears of it he takes a lantern and goes down to look at the cases before he will eat.`
    : n ? `${below(`${capital(countWords(n))} of ${all}`)} M. de Kergoat has been round them with a lantern and a list, and has given you the ${left === 1 ? "name of the one who is" : `names of ${theCount(left)} who are`} still ashore. He thinks that they will have gone home by now, those of them who still have one, and that they will not come down to that beach a second time.`
    : `${capital(all)} waited on the beach for your boats until you were gone. Captain d'Auvergne has arms in your hold for a company of men that he has not got, and as there is to be no letter about it you will have to tell him so to his face.`;
  const ashore = `The four ${four.met === false ? "are ashore" : "were met upon the beach"}, and by the time that it is light they should be ten miles inland, where you can be of no more use to them until the night on which they are to be fetched.`;
  const pilot = pilotAway(world) ? ["Renouf and the jolly boat's crew were still pulling after you when you made sail. He has been farther than this in an open boat, and in worse weather, and some time tomorrow it should bring them into Jersey with something to say to you."] : [];
  const log = "Mr Penhallow brings you the log to sign. He has written in his best hand that the Pelican stood off and on all night to annoy the enemy's coasting trade, and saw none of it; and he asks you, with a perfectly grave face, whether there is anything that you would wish to add.";
  return [away, soldiers, ashore, ...pilot, log];
}
