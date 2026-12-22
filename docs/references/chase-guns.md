# Chase guns: what the game takes from period practice

For `docs/design/chasers.md`. Written from the general naval histories without a fresh search of
sources on the evening of 2026-12-10, so every figure below is marked as an INFERENCE or an
ESTIMATE. A sourced pass would be worth doing before the chase becomes a level of its own.

## What was done

- **Chase ports.** A frigate had no guns permanently mounted to fire ahead or astern. At the bow,
  ports either side of the stem (bow or "bridle" ports) took guns shifted into them for a chase; at
  the stern, the ports in the stern (the cabin's and gunroom's stern windows, or ports cut for them)
  took guns shifted aft. Common knowledge of the period's construction; INFERENCE for the exact
  places used in the game.
- **Which guns.** The long guns of the forecastle and quarterdeck were the usual chase guns of a
  frigate: lighter than the main battery, and already on the decks with the chase ports. Ships whose
  upper works carried only carronades shifted a pair of main-deck long guns. A carronade on its
  slide was fixed to its port and not shifted. INFERENCE.
- **Brigs and sloops** of the Cruizer type carried two long 6-pounders "as bow chasers" in the
  foremost ports (`first-command-ships.md`, section 6.1), shifted into the bow ports for a chase.
- **Shifting** used the gun's own tackles and crew, with handspikes, on a deck cleared for action.
  No period timing was found; the game's 8 seconds a hundredweight (about 3½ minutes for a long 9,
  4½ for a long 12) is an ESTIMATE, to be checked.
- **Arc.** A gun in a bow port could be trained from about right ahead to a couple of points off
  the bow on its side. The game uses the carriage's 25° either side of right ahead for both guns
  (ESTIMATE), which lets either fire a little across the stem.
- **Laying.** Pointing along the ship, the gun rises and falls with the pitch. Period writers on
  gunnery speak of firing "on the rise" for the rigging, as with the roll; the game applies the
  roll's rules to the pitch (INFERENCE).
- **Use.** The chaser fired at the chase's rigging to bring down a spar and slow her; the chased
  fired from her stern ports at the chaser's rigging and bows. The chaser's own bow gun firing
  could slow her a little by the shock (period lore, not modelled).

## A sourced pass (2026-12-11): where the chase guns stood, and the sea

Asked by the user, through define-captain-chart-design, to test his assertion: "Most ships have bow
guns on deck, not firing from gun ports... 3rd rates might have ports for bow guns... in heavy seas the
bow chase guns cannot fire because they are constantly being swamped with water." A web search on
2026-12-11. Where no source settles a point it is marked INFERENCE.

What the sources say:

- **Bridle ports.** A bridle port was a square port cut in the bow, either side of the stem, first for
  the mooring bridles. For a chase a gun was moved into it from the port next aft, to fire as nearly
  right ahead as could be ([Oxford Reference, "bridle-port"](https://www.oxfordreference.com/display/10.1093/oi/authority.20110803095527190)).
  The 1805 Club's dictionary calls it a port in the bow "through which bridles could be run or chase guns
  fired", also called the **main-deck chase-port** ([The 1805 Club Dictionary](https://www.1805club.org/resources/1805_www4/books/Dictionary/42-43/)).
  So the bridle port belonged to a gun deck under a deck above: a ship of the line's gun decks and a
  frigate's main deck. It was not a ship of the line's alone.
- **On a gun deck the bow was crowded.** On a three-decker the bow's shape and the anchor cables took
  the foremost lower-deck ports, and the chase guns used the next ports aft
  ([Sovereign of the Seas](https://en.wikipedia.org/wiki/English_ship_Sovereign_of_the_Seas)).
- **On an open deck.** A bow chaser could be a gun brought up from the gun deck and fired through ports
  cut beside the bowsprit, or a long gun mounted in the bow; a period illustration shows two openings in
  the forecastle bulwark, letting guns fire either side of the bow
  ([Chase gun](https://en.wikipedia.org/wiki/Chase_gun)). A Cruizer-class brig-sloop carried her two long
  6-pounders in the foremost ports, on the open deck
  ([Model Ship World, Cruizer-class brig-sloops](https://modelshipworld.com/topic/1036-cruizer-class-brig-sloops-of-the-royal-navy)).
- **Frigates.** From 1799 Royal Navy frigates were given two bow and two stern chasers as a rule, being
  the ships most often in a chase ([Chase gun](https://en.wikipedia.org/wiki/Chase_gun)).
- **Gun-brigs.** The gun-brigs of 1797 had their heavy pair of forward-firing guns replaced by lighter bow
  chasers; the Bold class carried two long guns in the chase position and ten carronades on the broadside
  ([Gun-brigs of the Royal Navy](https://en.wikipedia.org/wiki/Gunbrig), [Bold-class gun-brig](https://www.wikiwand.com/en/articles/Bold-class_gun-brig)).
- **Accuracy** was poor: one British crew fired seventy-two shots from its bow chasers before hitting
  the sails of the ship it chased ([Chase gun](https://en.wikipedia.org/wiki/Chase_gun)).
- **Ports shut in a seaway.** In a heavy sea the lower battery's ports had to be closed lest the sea flood
  the deck. The French *Thésée* and *Superbe* foundered at Quiberon Bay (1759) with their lower ports open,
  and the *Droits de l'Homme* in 1797 had to close her lower battery, keeping only her upper guns
  ([Gun port](https://en.wikipedia.org/wiki/Gun_port)). No source found says in so many words that a
  bridle port was shut in a seaway; it was a port low in the bow, where the sea comes first (INFERENCE).
- **Bow guns swamped in a head sea.** No source found says it outright for chase guns. It follows from a
  bow plunging into a head sea, with green water coming over the forecastle and the head (INFERENCE,
  and the user's own knowledge of the sea).

Where the user's assertion holds:

- In the classes the game has most (sloops, brigs, gun-brigs, a frigate's forecastle guns), the bow
  chasers stood **on an open deck**, not on a covered gun deck.
- In a heavy head sea such guns **could not be worked**: INFERENCE, but sound, and the game models it.
- Ports for bow guns on a covered gun deck (**bridle ports**) belonged to the larger ships.

Where it does not hold, or needs a qualification:

- **Bow guns on deck still fired through ports:** ports cut in the bulwark of the forecastle or the head,
  beside the bowsprit. They did not fire over the rail.
- **Bridle ports were not only the third rates':** every ship of the line had them on her gun decks, and
  a frigate had them on her main deck under the forecastle (the "main-deck chase-port"). The Thames, a
  32-gun frigate whose main battery stands under the forecastle, shifts her bow guns to bridle ports.
- **Stern chasers** fired from ports in the stern (the gunroom's or the cabin's). The sources found
  say nothing of their being shut in a following sea, and the game leaves them free.

What the game takes (`src/orders/chasers.ts`, `ChaseMount.under`; ESTIMATES):

- **An open deck's bow chaser** (the Apollo's forecastle long 9s, the Albatross's long 6s, the gun-brig's
  long 6) fires through a port in the bulwark beside the head. It bears from 5° across the stem to 45°
  on its own bow (its carriage's 25° about a line 20° to its side). It cannot be worked when the sea
  is 2.5 m or more and comes from within 60° of the bow.
- **A bridle port's gun** (the Thames's main-deck 12s, `under: true`) bears within 25° of right ahead.
  Its port is shut whenever the sea is 2 m or more, from any quarter.
- **The gun-brig** has one long 6 forward, shifted to a port in the bow bulwark (the user's answer,
  2026-12-11). The chasse-marée has none. The lugger has a pair for the stern since T171 (below).

## Luggers firing astern (2026-12-21, for T171)

Asked: did French privateer luggers of the 1790s fire on a chaser over the stern? The evidence is thin. One account says
so directly, and nothing found says they could not.

For it:

- **The *Revanche*, February 1798.** A lugger privateer of Calais, 16 guns and 62 men, "the largest that sailed out of
  Calais", chased for nine hours by the hired armed cutter *Cobourg*. James: "to a smart fire from whose musketry and
  stern-chasers the Cobourg had been exposed for the last two hours of the nine" (William James, *Naval History of Great
  Britain*, vol. 2, p. 228, [archive.org scan](https://archive.org/details/navalhistoryofgr02jameuoft), read in the text).
  He says nothing of where the guns stood, or how many they were. The *Cobourg* had "considerable damage in her spars,
  sails, and rigging" from the whole action.
- Lieutenant Webb's own letter gives the nine hours' chase, then "a running Fight of Two Hours, close alongside", and does
  not speak of stern-chasers ([London Gazette 14094, p. 184](https://www.thegazette.co.uk/London/issue/14094/page/184)).
  So the stern-chasers rest on James alone.

Against it, or silent:

- **The Greenwich model of a French 8-gun lugger of about 1800** (SLR0606,
  [RMG](https://www.rmg.co.uk/collections/objects/rmgc-object-66567)) shows no port in the stern: its photographs have a
  transom of solid planking, with the mizzen's outrigger over the middle of the taffrail.
- The six volumes of James, searched for stern-chasers, stern guns or a taffrail near the word lugger, have the *Revanche*
  alone (a machine-read text, so one could be missed). The accounts found of other luggers taken after long chases do not
  say how they fired. Web searches in French for *canons de retraite* on a *lougre* found nothing.
- Not read: the plans of the *Bon Marcel* (ZAZ4734, 4735) and of the *Coureur* (ZAZ6170; Boudriot and Berti), which would
  show whether their sterns were pierced.

What the game takes: the lugger is modelled on the *Bon Marcel*, a Boulogne privateer of 14 guns and 60 men, a vessel of the
*Revanche*'s kind and crew. She may shift her aftermost pair of long 6s to the stern, one each side of the outrigger.
ESTIMATE: that the guns were shifted from the broadside, that they were a pair, and their places.
