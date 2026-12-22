# Taking Sail In, Spilling It, and Canvas That Splits: Research Notes

Researched 2026-12-05 for `docs/design/working-the-sails.md`. The questions were these:

- How was a sail's drive taken off before it was stowed, and how fast?
- How long did the evolutions of sail handling take?
- When did canvas that was let fly, shivering, or clewed up but not furled split?
- Did set canvas split from the wind's pressure alone?
- Did captains keep sail shivering or aback on purpose, instead of taking it in?

The full texts are in `docs/references/sources/` (see its README). Quotations were checked
against those texts unless marked otherwise.

How claims are marked:

- **Unverified:** seen only as quoted by a secondary source, not in the original.
- **Estimate:** a figure reasoned out because no source gave it. Each one says how it was
  reached.

Period quotations come from OCR of the scans, with the long s modernised. Page numbers are as
printed and may be off by one.

How far each source can be trusted for our period:

- **Period sources, 1777 to 1808:** Falconer (1780), Steel (1794), Hutchinson (1777), Lever
  (1808, read in the 1827 printing), and the ships' logs of 1794 to 1805.
- **A generation later, the same rig and practice:** Hall (1831, describing service from 1802
  on), Glascock (1836), Marryat (1829, a novel drawn from his service from 1806), Dana (1840,
  1841, merchant ships), Brady (1848), and Crawford (1851, describing 1803 to 1805).
- **Later, used with care:** Boyd (1860), Luce (1868), Smyth (1867), Beresford (1914, describing
  about 1862). Victorian drill was show drill, and faster than the practice of 1800.

## 1. Two jobs: spilling a sail, then stowing it

Taking a sail in was a deck job followed by a job aloft.

**On deck, the drive comes off.** The halyards are let go, so the yard comes down ("clew
down"). The clewlines (clew garnets on a course) and buntlines gather the sail up under its yard
("clew up", "haul up"). The weather brace is rounded in, so the wind spills out.

- Lever (1808), on reefing a topsail: "the Halliards are let fly, the Clew-lines hauled on, and
  the Weather Brace rounded in, to spill the Sail. The Reef Tackles are hauled out, and the Men
  go on the Yard. (If the Buntlines be kept fast when the Halliards are let go, they assist in
  spilling the Sail.)" (p. 83)
- Lever, on taking in a fore topsail: "the Clew-lines, Down-haul Tackle and Weather Brace are
  well manned, the Halliards are let go, the Weather Brace hauled in, the Weather Sheet started,
  and the Clew-line hauled up: the Bowline is then let go, the lee Sheet started and clewed up,
  and the Buntlines hauled up. The Rolling Tackle is clapped on, and the Men go on the Yard to
  furl the Sail." (p. 86)
- Lever's glossary: "To spill: To take the Wind out of the Sails by the Braces, &c. in order to
  reef or hand them."
- Steel (1794), glossary: "To SPILL. To discharge the wind out of the [cavity or belly] of a
  sail, [when] it is drawn up in the brails, in order to furl or reef it." The bracketed words
  are reconstructed from bad OCR.
- Smyth (1867): to spill is "to shiver the wind out of a sail before furling or reefing it … by
  collecting the sail together, or by bracing it bye."
- Glascock (1836), the order before reefing: "employ every exertion to spill the sail before
  'sending the people aloft'". (pp. 85–86)
- Lever, on reefing: "Before the Topsails are reefed, the Top Gallant Sails are lowered and
  clewed up." The deck works from the top down, but it clews up the upper sails; it does not
  wait for them to be furled.

**Aloft, the sail is stowed.** "The Men go on the Yard to furl the Sail" (Lever). This is the
slow part, mast by mast.

**What a sail in its gear looks like.** Dana (*Two Years Before the Mast*, 1840, ch. XXXI)
describes topgallant sails in a Cape Horn squall: "The halyards were let go and the yard clewed
down, and the sheets started, and in a few minutes the sails smothered and kept in by clewlines
and buntlines." These were merchant seamen, fewer and slower than a man-of-war's.

**Letting go the halyards is not always enough.** Melville (*White-Jacket*, 1850, the Cape Horn
chapter, a United States frigate in 1844): "though the halyards were let go, it was impossible
to clew down the yards, owing to the enormous horizontal strain on the canvas." The yard came
down only when the main topsail split. With the sail full and the ship pressed, the clewlines
and buntlines or the braces must take the wind out first, or the ship must be luffed.

## 2. How fast the drive comes off

- **Letting fly is a matter of seconds.** Falconer (1780), French–English section: "Filer toute
  l'écoute, to let fly a sheet, as in a squall of wind which endangers the ship." Boyd (1860,
  p. 445), on a brace parting: "there would just be time enough between the scends for a quick
  ready officer to start all the principal gear." A scend is the ship's lift to a swell, every 6
  to 12 seconds or so.
- **Bracing to spill acts at once.** Willis (2004, pp. 59, 62): bracing "could be used to spill
  or catch wind in any situation … and its effects were immediate"; "the power of the sails
  could be killed simply by letting the sheets go." Willis is a modern historian; his article is
  in `sources/local/`.
- **A frigate's squall drill.** Hall (*Fragments*, Second Series, ch. IX), the *Theban* and
  *Volage* in a white squall: they saw it "just in time to let fly the sheets and haulyards and
  get the yards down. But even then … we barely succeeded in clewing all up, and preventing the
  sails from being blown to shreds." The Indiamen nearby lost "the whole of their sails … blown
  clean out of the bolt-ropes."
- **Dana's squall drill** (*The Seaman's Friend*, 1841): "put the helm hard up, let go the
  spanker sheet and outhaul, and the main sheet. Clew up royals and topgallant sails, haul down
  flying-jib, haul up the mainsail, and clew down the mizzen topsail." All of it is deck work,
  done together.
- **Spilling a topsail to reef it.** Hall (First Series, ch. XIV): "ease off a little of the lee
  topsail-sheet, so that the weather-brace may be rounded in, upon which the yard settles down
  on the cap, the sail is spilled, the reef-tackle hauled out in a crack."
- **Taking sail in early costs little.** Hutchinson (1777): "There can be but little lost … by
  lowering or taking in sail in good time … as sails may be soon and easily set again when the
  squall is over."
- **The game itself:** heaving to already allows 45 s to haul up the courses
  (`CLEW_UP_COURSES` in `src/crew/manoeuvres.ts`).

**Estimate:** letting fly sheets and halyards together takes almost all the drive off in 5 to 15
seconds; the sail then flogs until it is clewed up. Clewing up a topgallant from the deck takes
under a minute in a man-of-war and up to a few minutes in a merchantman. Clewing a topsail down
to the cap and spilling it takes about a minute. Hauling up a course takes about 45 s, the
game's figure for heaving to. Shivering by the braces takes as long as the braces take to haul,
30 to 60 s, and needs no one aloft.

## 3. How long the evolutions took

In order of date:

- **1756.** Byng's third lieutenant testified it would take "only five minutes to strike and stow
  all of the topgallants and the staysails" of the 90-gun *Ramillies*. **Unverified:** seen in
  Willis (2004), p. 60, citing *The Trial of the Hon. John Byng* (1757), p. 233.
- **1804.** Latouche-Tréville's squadron, chasing Nelson, "made all sail in fourteen minutes."
  **Unverified:** in Willis, p. 58, citing *Mariner's Mirror* 86:3 (2000).
- **1803 to 1805, off Toulon.** Gusts would "compel us to reduce the canvass in ten minutes from
  royals to storm staysails, with top-gallant masts on deck." Crawford, *Reminiscences*, vol. 2,
  pp. 65–66. A fleet at sea in bad weather, with the topgallant masts sent down as well.
- **Day against night.** Hall (First Series, ch. XIV): "The same officer and the very same men,
  who, in day-light, under favourable circumstances, would have lowered, reefed, and hoisted the
  topsails up again, in a few minutes, will often labour for an hour at night, without getting
  the weather-earing out, or a single point tied; and, after all, probably split the sail or
  spring the yard."
- **Racing to reef at sunset.** Marryat (*Frank Mildmay*, 1829): "We used always to reef
  topsails at sunset … waiting the signal from the admiral to begin; in this exercise there was
  much foolish rivalry, and very serious accidents." And: "Many a sail is split by bad reefing."
- **The 1850s, French ships, quoted by Luce (1868).** All sail made "within fourteen minutes"; a
  topsail shifted "in little more than seven minutes and a half"; the *Bretagne* single-reefed
  her topsails "in rather less than two minutes and twenty-five seconds."
- **About 1862, HMS *Marlborough*, a crack 121-gun ship** (Beresford, *Memoirs*, vol. 1,
  pp. 22–23). The time allowed, then the time made:
  - Up topgallant masts and make all plain sail: 4:00 allowed, 2:40 made.
  - Shift topsails: 6:00 allowed, 4:50 made.

  The OCR of this table is poor; check the page before using a single figure.
- **1869, HMS *Endymion*,** at 7 to 8 knots: "in less than two minutes and a half, the ten
  studding sails together with the ship's square sails from the three royals downwards were all
  furled" (M. N. Draper, *Naval Historical Review*, June 2002, online at navyhistory.au). This
  was Victorian show drill.

**Estimate, for a frigate of 1800:**

- A crack ship in daylight: one reef in all three topsails in 2 to 3 minutes; topgallants and
  royals furled in 1 to 2 minutes; all plain sail made from furled in 5 to 8 minutes.
- An average ship at sea in weather: two to three times as long. Royals down to storm staysails
  in 10 to 15 minutes, which agrees with Crawford's ten minutes and Byng's five minutes for the
  topgallants and staysails alone.
- At night, with a weak watch: up to ten times as long (Hall's "a few minutes" against "an
  hour").

The game today takes about 13 minutes per mast, worked in parallel, to go from all plain sail to
storm staysails. That is about right for the stowing. What is wrong is that the courses and
topsails go on drawing for 6 to 11 minutes of it.

## 4. Canvas that splits

### Flogging canvas: let fly, or shaking loose

- **The frigate saved her topsails and lost her topgallants.** Hall (First Series, ch.
  XXXVII): topsail halyards let fly, "the downhaul-tackles, clewlines, and bunt-lines, were all
  ready manned … we succeeded with great difficulty in saving the fore or main-topsails; but the
  top-gallant-sails were blown to pieces." The privateer brig alongside lost "every stitch of
  sail … blown, in one moment, clean out of the bolt-ropes."
- **A topsail with both sheets gone,** Hall (First Series, ch. IV): "a hard gale, soon split our
  main-topsail to threads … the unconfined sail is tugging and tearing to get clear of the yard,
  which bends so fearfully, that even the lower mast sometimes wags about like a reed." Flogging
  canvas strains the spars too.
- **Hutchinson (1777, pp. 112–113),** on topsails in a strong wind: they "are very liable to be
  split and blown to pieces, if proper management is not used." His remedy is to brace the sail
  aback while clewing up, "which will keep it quiet from flapping till it is handed."
- **A royal flogging before the wind.** Boyd (1860, p. 439): "Every bound of the sail shakes the
  top-gallant mast like a whip stick … There is no proper alternative but to let fly the clue
  lines, and let the sail blow to pieces." Dana (*Two Years*, ch. XXV), a royal blown out of its
  gaskets: "The royal must come in or be cut adrift, or the mast would be snapped short off."
- **Lever and Steel on the order of clewing up.** Lever (p. 86): the weather clew is clewed up
  first "because the Sail naturally flies to leeward, and keeps full … for if the lee Sheet were
  eased off first, the Sail might shake so violently as to split." Steel (1794) clews topsails
  up at the mastheads before anchoring because "you run less danger of splitting and tearing the
  sails than by any other method." Falconer's poem *The Shipwreck* (1762), as quoted by Boyd,
  gives the same rule in verse. Boyd himself thought either order equally safe for the sail.
- **Spilling lines.** Falconer (1780): "certain ropes fixed occasionally to the main-sail and
  fore-sail of a ship, in tempestuous weather, for reefing or furling them more conveniently …
  so that the sail, by their effort, is closely and immoveably confined to the yard." Smyth
  (1867): they "keep the sails from blowing away when they are clued up."

### Canvas in its gear, clewed up but not furled

- **It lasts, but it shakes the masts.** Dana (*Two Years*, ch. XXXI): topgallant sails hung "in
  the buntlines, and slatting and jerking as though they would take the masts out of her" while
  two topsails and the mainsail were reefed. They did not split. **Estimate:** that was half an
  hour or more.
- Dana, ch. XXXII: "The mainsail was blowing and slatting with a noise like thunder, when the
  captain came on deck, and ordered it to be furled."
- Boyd (p. 435): gear should be slacked "in calms, or light winds with heavy swell, when great
  strain is produced by violent flapping of the sails."

### Set canvas splitting from the wind alone

The ships' logs show that this was common, more common than spars carrying away:

- ***Neptune*, after Trafalgar, October 1805:** "Set main staysail, which immediately blew to
  pieces … ¼ past 2, it blew to pieces" (the main course). Also: "the main topsail blew to
  pieces." *Logs of the Great Sea Fights*, vol. 2, pp. 232–233.
- ***Britannia*, the same storm:** "Close reefed the topsails. The fore and mizen staysails blew
  out of the bolt rope." Vol. 2, p. 213.
- ***Culloden*, May 1794,** keeping station in the line: "Split the main topsail. Unbent do. and
  bent a new one." The same log has the jib and the mizzen topsail split. Vol. 1.
- **Dana (*Two Years*, ch. XXV):** a close-reefed mizzen topsail, "a comparatively new sail,"
  split "from head to foot, in the bunt."
- **A split sail can save a mast.** *White-Jacket*: the rent main topsail "saved the main-mast."
- **A split sail changes how she rides.** Glascock (1836), a frigate in the Bay of Biscay that
  had split her main topsail: "deprived of the necessary lofty canvas to steady the ship, became
  extremely uneasy, and laboured much."

**The canvas carried in each force,** from Boyd's version of Beaufort's scale (p. 24): force 5,
"royals can be carried"; force 6, "first reef and top-gallant sails"; force 7, "double reefs";
force 8, "treble reefed topsails and courses"; force 9, "close reefs"; force 10, "close reefed
main-topsail"; force 11, "storm staysails". The game's spar ratings are already built on
Beaufort's 1806 version of the same scale.

**Estimate, used for the hazard limits in the plan:**

- Light canvas flogging (royals, topgallants, staysails, jib) in force 7 to 9 is lost within
  seconds to a minute. Its limit is about 22 knots of apparent wind (top of force 5). At 30 %
  over the limit, about 29 knots, the expected life is about a minute.
- Topsails and courses let fly in force 8 or more split within a minute or two unless clewed
  up. Their limit is about 28 knots (top of force 6), so at 36 knots (force 8) they last about a
  minute.
- **A lugger's lugs are heavy canvas, a boat's light** (T181, 2026-12-21). No source was found that names the canvas of
  a lugger's lugs, English or French; what is sourced is what small vessels of other rigs carried, in Steel (1794,
  vol. 1, "The Practice of Sail-making"; No. 1 is the heaviest, No. 8 the lightest):
  - a cutter's mainsail and a sloop's: No. 1 or 2;
  - a smack's mainsail, foresail and jib: No. 1 or 2, every working sail she has;
  - a sloop's jib: No. 2 to 6;
  - a sloop's topsail: No. 6 or 7; her topgallant sail and gaff topsail: No. 8;
  - for comparison, a ship's fore and main topsails: No. 2 or 3; her topgallants and jib: No. 6 or 7;
  - a boat's lug: No. 7 or 8. Kipping (*The Elements of Sailmaking*, 1847, art. 181) has No. 6 or 7.

  **Inference:** a lugger's fore, main and mizzen lugs are her working sails, as the mainsail and foresail are a
  smack's, so they were of the same stout canvas, at least as heavy as a ship's topsail; her topsails were light. Her
  jib is left light, as a ship's is, though a smack's was not. Steel adds of luggers: "In blowing weather they have small
  lug-sails" (LUGGER): they shifted to smaller lugs. The game reefs the ones she has.
- Canvas shivering with its sheets home, the wind on its edge, shakes less than canvas let
  fly. Hutchinson braces it aback to keep it quiet. Its limit is set 5 knots above the
  let-fly limit.
- Canvas properly clewed up lasts tens of minutes in a gale, so its limit is about 15 knots
  above the let-fly limit. That is about 37 knots for light canvas and 43 knots for heavy.
  (Tuned to 17 knots in the game, 2026-12-05: the limits are of apparent wind at the sail's
  height, and a ship going to windward in the top of force 6 brings her topgallant yards to about
  36 knots. Clewed-up canvas is held safe through force 6, as the sources imply.)
- Set canvas of the right reef for the wind splits mainly in squalls on top of a gale. The logs
  show canvas going more often than spars, so set canvas fails at about the same load as its
  spar section, a little sooner.

## 5. Keeping sail shivering, aback or in its gear, on purpose

- **Station-keeping in the line.** *Culloden*, 1794: "Made and shortened sail occasionally to
  keep our station in the line. Backed the mizen topsail occasionally." Also: "Backed and filled
  occasionally." The frigate *Phaeton*: "Backed and filled the mizen topsail occasionally …
  keeping close to the Invincible." *Logs*, vol. 1.
- **For hours, instead of furling.** Luce (1868), on fast ships in squadron: they "are obliged
  frequently, besides reducing sail, to back the mizzen topsail, for the purpose of keeping in
  their stations. This is frequently done in preference to furling royals and top-gallant sails.
  A fast-sailing vessel will sometimes keep her station for hours, with her mizzen topsail
  aback."
- **Shivering the mizzen topsail in action.** Admiral Gardner "generally shivered" it; Sir
  Charles Douglas called backing it the "usual method" of checking speed in formation; Captain
  Molloy hauled up "one clew at a time of the mainsail, then the foresail to check speed."
  **Unverified:** in Willis (2004), pp. 62–63, citing the Keppel and Molloy courts martial.
- **Sails in their gear, ready to set.** Clewed-up sails "allowed captains to minimise the
  amount of canvas vulnerable to enemy shot, whilst enabling them to set the sails at very short
  notice." Howe, in 1762, had sails furled with spunyarn ties "in readiness for being set at the
  shortest warning." **Unverified:** in Willis, pp. 58–59, citing the Barrington Papers.
- **Lying in readiness to get away.** Luce: "Two vessels communicating, the weather one braces
  aback her main yard, the lee one her head yards; then, on any sudden emergency, as a squall,
  the weather one throws all aback and drops astern, while the lee one shivers her after yards
  and falls off."
- **Shivering while working.** Lever: a topsail "may be kept shaking by the weather Brace" while
  it is hoisted and while a travelling backstay is set up (p. 85). Steel shivers the head sails
  in wearing to "moderate the great velocity of falling off which the ship has acquired."
- **A later restriction.** Boyd (1860, p. 435): "Backing the mizen topsail is considered very
  objectionable, and in the line is expressly forbidden." This contradicts the practice of 1794
  to 1805 above, and is later doctrine.
- **Risk of shivering for long.** There is little direct evidence. Boyd's warning about flapping
  in a swell, and Nares's (1865) that "in a calm, the lee brace chafes the foot of the main
  topsail", are the nearest. **Estimate:** a sail lifting gently is low risk in moderate wind;
  one flogging in force 6 or more meets the flogging damage above.

## 6. What this means for the game

- **Two stages.** A sail being taken in stops drawing in seconds (let fly) or within about a
  minute (clewed up). It is stowed over the following minutes, mast by mast.
- **Three ways to take the drive off without stowing:** shiver it (braces), clew it up and leave
  it in its gear, or let fly. Each can be undone quickly, and each leaves canvas exposed.
- **Canvas splits.** It splits most easily when let fly, less easily when shivering, and much
  less easily when clewed up. Set canvas splits under overpressure, a little before its spar
  carries away.
- **Flogging canvas strains its mast.** Dana, Hall and Boyd all describe masts whipping under
  flogging sails. A sail flogging above its limit should add to its spar section's stress.
- **Reefing spills the sail** for the length of the reef (Lever, Hall, Glascock).
- **The regulation is to furl; the cunning captain backs and fills.** Both are period practice:
  Luce's "in preference to furling royals and top-gallant sails" is exactly the choice the plan
  gives the player.

## 7. Laying sails aback to stop her, and what it risked

Researched 2026-12-08 for `docs/design/laying-aback.md` (step L1). The question was the user's:
was backing sails a way to stop a ship quickly, and what did it risk? Quotations are from the
texts in `docs/references/sources/` except where marked.

### What it was for

- **Falconer (1780), ABACK:** sails "are laid aback, to effect an immediate retreat, without
  turning to the right or left; or, in the sea-phrase, to give the ship stern-way, in order to
  avoid some danger discovered before her in a narrow channel; or when she has advanced beyond
  her station in the line of battle, or otherwise." They are laid so "by slackening their
  lee-braces, and hauling in the weather ones; so that the whole effort of the wind is exerted
  on the fore-part of their surface, which readily pushes the ship astern, unless she is
  restrained by some counteracting force."
- **Smyth (1867), ABACK:** "They are laid aback, when this is purposely effected to deaden her
  way by rounding in the weather-braces; and taken aback, when brought to by an unexpected
  change of wind, or by inattention in the helmsman."

### In the line and in action

- ***Culloden*, 1 June 1794** (*Logs*, vol. 1): "shot up on the starboard quarter of the
  Invincible; backed mizen topsail, not to go ahead of her." Later, hailed by the *Barfleur*:
  "hauled up the foresail and backed main and mizen topsails, to let him go ahead (he having his
  mizen topsail aback)."
- ***Caesar*, 1 June 1794,** her rudder jammed (Captain Molloy's report, *Logs*, vol. 1): "we
  therefore continued with the three topsails aback, engaged with the two van ships, but at a
  greater distance than I wished."
- ***Monmouth* at Camperdown, 1797** (*Logs*, vol. 1): "we hove all aback to engage the ship
  astern of her", and then "bore round up, ran athwart his hawse, raked him, and backing
  alongside him to leeward engaged him very close for 40 minutes, when he struck".
- **Hutchinson (1777),** attacking a ship that lies to: "run right down, and bring to with the
  top-sails aback, close on the enemy's weather quarter", then go astern to rake her: "in making
  the stern board with the helm a-weather and the after sails sharp aback, your ship rather gains
  ground to windward, whilst the enemy with the maintop-sail only aback drives to leeward and
  shoots a-head".
- **The frigate actions of 1812 and 1813. Unverified:** from Roosevelt, *The Naval War of 1812*
  (1882), read at Project Gutenberg and not held in `sources/`; he follows James and Brighton
  for the *Shannon*. The quotations are his narration.
  - *Guerriere*, waiting for the *Constitution*, 19 August 1812: "she hauled up her courses, took
    in her top-gallant sails, and at 4.30 backed her main-top sail." Note the topgallants taken
    in first.
  - *United States* against the *Macedonian*, 25 October 1812: she "laid her main-topsail aback
    and made heavy play with her long guns".
  - *Shannon*, waiting for the *Chesapeake*, 1 June 1813: she "bore away with her foresail
    brailed up, and her main top-sail braced flat and shivering", and later "to keep under
    command and be able to wear if necessary, the Shannon filled her main top-sail and kept a
    close luff, and then again let the sail shiver."
  - *Chesapeake*, coming up: Lawrence "luffed up within 50 yards upon the Shannon's starboard
    quarter, and squared his main-yard", which is the brake to keep from ranging past her.
  - *Argus* against the *Pelican*, 14 August 1813: "Lieutenant Allen luffed into the wind and
    threw the main-top-sail aback."

### Out of action

- **Coming to an anchor.** Boyd (1860): under topsails "you can then feel your way with the
  topsails, deaden it with a check of the braces, freshen it with a small addition of canvas, or
  stop it by throwing aback." Dana (*The Seaman's Friend*, 1841): "lay all flat aback, and the
  moment the headway ceases, let go your first anchor".
- **In narrow water.** Dana: "Fill away and shoot ahead, or throw all aback and force her
  astern, as occasion may require." Boyd: shoals close ahead are avoided "by taking in the fore
  and aft sails, throwing all aback, and making a stern board."
- **Two ships speaking.** Lever (1808): "the Courses brailed up, the Top-Gallant Sails lowered,
  and sometimes clewed up, the Helm put a-lee, and one of the Topsails laid aback." A weather
  ship come too close "braces her Mizen Topsail sharp aback, squares the Head Yards, drops her
  Mainsail", and "the Head Yards being square, drive her a-stern". Luce (1868): "on any sudden
  emergency, as a squall, the weather one throws all aback and drops astern".
- **A man overboard.** Luce: before the wind, "round her to immediately with the head yards
  aback." Hall (1831): "the best authorities recommend that, if possible, the ship should not
  merely be hove aback when a man falls overboard, but that she ought to be brought completely
  round on the other tack." Brady (1848): handled wrongly "the ship will fly-to too much, gain
  sternway, and risk the boat in lowering down."

### What it risked

- **The masts.** Luce, on heaving to: "If a vessel has a rapid headway when the necessity for
  heaving to occurs, it would be advisable to settle down the top-gallant sails and royals, or
  clew them up; for these sails, when thus thrown aback, receive the full impulse of the wind …
  and the mast thus pressed has not a sufficient support from its stay." Luce, of a steamer
  under sail: "if going very fast, slow down before luffing around, otherwise the sails as they
  fetch aback may bring too great a strain on the fore-and-aft stays." Smyth, BROACH-TO: "In
  extreme cases the sails are caught flat aback, when the masts would be likely to give way, or
  the ship might go down stern foremost." Lever's and the *Guerriere*'s topgallants lowered or
  taken in before the topsail was backed are the same care in practice.
- **The rudder.** Boyd: "in stern-way, when the rudder is over to either side, much strain is
  brought on the braces and pintles. Consequently when ships are taken aback in a squall or sea
  way, it is usual to secure the helm amidships." Brady, of a ship struck aback while scudding:
  "the ship might get too rapid sternway, which would be dangerous in a heavy sea."
- **It is not instant.** Luce: "a vessel, with good headway on, will range ahead some distance
  after the sails are all thrown flat aback."
- **Weather.** Dana, of boxing her off with the head yards aback: it "can only be performed in
  good weather and light winds, as it usually gives a vessel sternway."
- **Taken aback by accident.** The logs after Trafalgar (*Logs*, vol. 2): "Taken aback in a hard
  squall. Braced round." with no harm noted; and a ship in tow "cut off from the Conqueror in
  consequence of her being taken aback. Carried away our jib boom."
- **The canvas and the running rigging: nothing found.** No source read here has a sail split or
  a rope parted by backing done on purpose.
- **No figure anywhere** for how much weaker a mast is against a load from ahead, nor for the
  speed of a sternboard. Both are estimates in the plan.

### What this means for the game

- Backing is the ordinary brake of a square-rigged ship, in three strengths: the mizzen topsail
  aback to check her; one topsail aback against another full to stop and lie (heaving to); all
  aback to stop as fast as she can.
- The courses are hauled up, not backed. "Back the main yard" is the period's phrase.
- The care taken was of the upper masts: topgallants lowered or clewed up first when she had
  way on or the wind was fresh.
- With sternway the helm goes amidships.
