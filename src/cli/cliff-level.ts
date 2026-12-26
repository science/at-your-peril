/**
 * Lanterns on the cliff path (docs/design/the-cliff-path.md; a prototype, started by name, `cliff-path`): HMS Pelican at an
 * anchor off the cove at seven in the evening of the 29th of November 1796, the new moon, dark, with the passengers aboard and
 * the friends' light due in a quarter of an hour. No lugger. While the boat is on the sand people with lanterns come along the
 * top of the cliff, and who they are is drawn by the seed (`drawCliff`, src/orders/cliff.ts).
 */
import { drawCliff } from "../orders/cliff.ts";
import { NOISY } from "../orders/cliff-boat.ts";
import { reckonedOf } from "../orders/dead-reckoning.ts";
import { bearingWords } from "../orders/level-orders.ts";
import { createOfficers } from "../orders/officers.ts";
import { ours, type World } from "../orders/world.ts";
import { COVE, COVE_PLACES } from "./landing-level.ts";
import { AT_ANCHOR, BERTHS, coveAtAnchor, settlePeople } from "./patrol-level.ts";

/** The friends' light first shows a quarter of an hour after the level begins (s). */
const LIGHT_AFTER = 900;

export function cliffLevel(seed = 1): World {
  const berth = BERTHS[1]!, world = coveAtAnchor(seed, berth);
  world.t = AT_ANCHOR;
  settlePeople(world, AT_ANCHOR + LIGHT_AFTER);
  world.shoreParties![0]!.names = ["the young woman", "the count", "his nephew", "the priest"]; // she goes up the sand first, as on any night
  world.service!.surfTold = true; // there is no surf to speak of
  world.aims = ["Land the passengers at the cove before first light", "Keep the landing unseen", "Bring the boat back"];
  const me = ours(world).ship;
  world.cliff = { parties: drawCliff(world, AT_ANCHOR + LIGHT_AFTER), decoy: { side: "west", stage: "alongside", to: { ...NOISY.west }, x: me.x, y: me.y }, landed: [], hurt: 0 };
  world.officers = createOfficers(world);
  world.levelOrders = {
    id: "cliff-path",
    from: "Captain Philippe d'Auvergne, Prince de Bouillon, at Jersey",
    heads: ["The service", "The watch on the cliff", "If soldiers are sent", "The boat on the sand", "Drawing them off"],
    lines: [
      `You lie at an anchor off the coast of Brittany, and the cove bears ${bearingWords(world, reckonedOf(world), COVE)} of you. You are there to land the four persons embarked with you before first light. Their friends will show a light from the head of the cove, three flashes together, from a quarter past seven; answer it with one light, and send the boat. If she has to come off with nobody landed they will show it again, if the beach is quiet; do not send her in again without it. If soldiers come down to the beach they will go home, and not come back that night.`,
      "A path runs along the top of the cliff on both sides of the cove, and behind the beach. Four men with one lantern walk it every night, from a post to the westward to the watch-house on the east point and back again, and rest at each end. They have not been known to go down to the beach unless they saw something there. An officer goes along it now and then to see that they are awake: nobody can say on what night, and he has been known to cover his light.",
      "The friends have used this cove before, and it may be that their light has been remarked. If soldiers are sent there will be thirty or so, from the westward, and they will go down on to the sand. The friends do not know of any tonight.",
      "The people go over the bow one at a time, and each wants some three minutes, and then has the sand to cross in the dark: a hundred and fifty yards of it at seven o'clock, and more every hour until low water about midnight. The points shut in the path from the beach, so that you will see a lantern on it long before the boat does. Your boat has this code with you: one light shown toward the shore, come off; three, danger, lie close. She will make one flash when she takes the sand, and two when they are all out of her.",
      "If you must draw anyone off, a blue light and musketry close under either point should do it; but it will rouse the coast, and soldiers can be down in something over half an hour. If any are landed their friends will take them inland at once and will not come down again that night, and the rest must be landed another time. Hereof nor you nor any of you may fail, as you will answer the contrary at your peril.",
    ],
    places: COVE_PLACES,
  };
  return world;
}
