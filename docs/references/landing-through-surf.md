# Landing a boat through surf

Researched 2026-12-25 for the cutter game (`docs/design/the-cutter-game.md`). It asks how a ship's boat under oars was taken in to an open beach through
breaking seas and off again, what upset her, and whether "keep her bow on to the waves" is right.

**The sources are later than the game.** The mission is in November 1796; the advice below was printed from 1855 to 1921. The seas have not changed and the
boats are of the same kind, so the dangers and the remedies hold, but no source here shows that a lieutenant of 1796 was taught them in these words.

## Sources

1. Austin M. Knight, *Modern Seamanship*, 8th edition (New York: Van Nostrand, 1921), chapter "Handling boats in a surf", pp. 219 to 230. Read in the plain text at
   https://distantreader.org/stacks/trust/uc2/uc2_ark+=13960=t1kh0h00q.txt. It reprints the rules of the Royal National Life-boat Institution whole, and adds notes
   by Lieutenant A. A. Ackerman, United States Navy. The quotations marked (Knight) or (Ackerman) are from this text.
2. RNLI, *The Lifeboat*, vol. 4 no. 34, "Instructions for the Management of Open Boats in Heavy Surfs and Broken Water":
   https://lifeboatmagazinearchive.rnli.org/volume/04/34/instructions-for-the-management-of-open-boats-in-heavy-surfs-and-broken-water?page=246. The same rules as in Knight.
   It says that "a large number of copies have been ordered by the Admiralty for the use of the British Navy". Read through a tool that quotes in fragments.
3. RNLI, *The Lifeboat*, vol. 2 no. 18, October 1855, "Management of Boats in a Surf and Broken Water":
   https://lifeboatmagazinearchive.rnli.org/volume/02/18/management-of-boats-in-a-surf-and-broken-water?page=398. Read through the same tool.

**Not found:** the Admiralty *Manual of Seamanship*'s own passage on surf, and any account of the anchor and line (below) from the eighteenth century.

## What upsets her

- **Running before the sea.** "The one great danger, when running before a broken sea, is that of broaching-to." Her stern is lifted and her bow pressed down into still
  water, while "the crest of the sea, having the actual motion which causes it to break, forces onward the stern". Then either she goes "end-over-end", or her bow is
  turned a little and "she will in a moment be turned round broadside by the sea and be thrown by it on her beam-ends, or altogether capsized" (Knight, the RNLI's rules).
- **Why the rudder fails.** The 1855 article rejects the common account, that it is lifted out: it fails because "it is stationary in" the water, the crest going along as
  fast as the boat does.
- **The cause** is "running from a sea instead of awaiting it", and "the greatest danger consists in following the natural impulse to escape from the advancing seas" (1855).
- **Coming out,** a boat that meets a breaker "inclined slightly from the normal" has her bow "swept rapidly around", till "the gunwale dips and it finally rolls over" (Ackerman).
- **Rocks:** the drift of the boat along the shore should be watched before going in; "it may be set by the current down among rocks or into heavy breakers" (Ackerman).

## What is done about it

- **Lie off and look first.** "Before entering the surf at a strange locality, it is well to lie off it for awhile." "Often a number of the heaviest swells follow each other
  in succession, after which there is a short and comparatively mild interval" (Ackerman).
- **Bow first:** "back the oars against each sea on its approach, so as to stop the boat's way through the water as far as possible", then row in "on the back of the wave".
- **Stern first:** "If the sea be very heavy, or if the boat be very small, and especially if she have a square stern, bring her bow round to seaward and back her in, rowing
  ahead against each heavy surf that cannot be avoided". Knight calls this "probably" the safest way on a flat beach.
- **Where to be:** "As far as possible avoid each sea by placing the boat where the sea will break ahead or astern of her." The outermost line of broken water "is the
  heaviest, and therefore the most dangerous".
- **An anchor outside:** nothing gives "the positive assurance of holding the boat that is given by a surf-line attached to a well-bedded anchor planted outside the surf".
  A hatchet is kept "close to the bowman's hand" to cut it. Its fault is the current: she may drift till "the line to the anchor leads broad off the bow and tends to turn
  the boat" (Ackerman). This is the kedge of the game. The source is of 1901 or later; that it was done in 1796 is likely and not shown.
- **A drogue** towed astern, or a pig of ballast; an oar and not the rudder to steer with; the weights toward the seaward end. (Not in the game but for the steering oar.)
- **Coming off:** "speed must be given to a boat rowing against a heavy surf", but if she has more than she needs "her way may be checked on its approach, which will give
  her an easier passage over it". Do not "meet it at the moment of its breaking or curling over".
- **A steep beach** is another matter: she goes in at full speed and is thrown up it. The game's beach is flat.

## "Bow on to the waves"

The user's guess (2026-12-25) was to keep the cutter bow on to the waves so that she does not capsize.

- **Right coming off,** and right for backing in stern first, which the sources think the safest way in a heavy sea or for a square-sterned boat.
- **Not right running in bow first:** the sea is then astern. It is her stern that must be square to it, and what saves her is to stop.
- **The rule under both** is end on to the sea and never across it.

## Figures in the game that are not from a source

The seas' heights and the length of sets and lulls, the slope of the sand (one in forty), the forces on the boat, what the man on the cliff can see, and the chances of a man
being hurt or drowned are all ESTIMATE, and are marked so in `src/exercise/cutter/`. The speed of a sea in shoal water, the height at which it breaks (0.78 of the depth) and
how it loses height afterwards (Dally, Dean and Dalrymple, 1985) are standard formulas, written from memory and not looked up again for this. The boat's size and speeds are from `ships-boats.md`.
