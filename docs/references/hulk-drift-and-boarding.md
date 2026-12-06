# The Drifting Hulk, Laying Her Alongside and Grappling: Research Notes

Researched 2026-12-05 for `docs/design/working-up.md`, section "5. The hulk: lay her alongside
and grapple". The questions: how fast a dismasted hull drifts and how she lies to the wind; how
a ship of about 1800 laid herself alongside another; how grapnels were used and what parted
them; what happens when two wooden hulls meet; and what figures fit the hulk.

**Unverified** marks a claim seen only in a search excerpt or summary. **Secondhand** marks a
figure taken from a source that reports someone else's measurement, not checked against the
original. **Estimate** marks a figure I reasoned out because no source gave it; each says how.
Period quotations come from OCR of scans, with the long s modernised; a reconstructed word is
marked [thus].

## Main sources

- **Leeway coefficients:** OpenDrift's
  [`OBJECTPROP.DAT`](https://github.com/OpenDrift/opendrift/blob/master/opendrift/models/OBJECTPROP.DAT),
  the US Coast Guard's SAROPS table from Art Allen, updated by Øyvind Breivik in 2011. It holds
  the coefficients Allen (2005, *Leeway Divergence*, CG-D-05-05) derived from Allen and Plourde
  (1999, *Review of Leeway: Field Experiments and Implementation*, CG-D-08-99). DTIC refused
  downloads of both reports, so figures from the table are **secondhand**.
- **Leeway method:** Breivik and Allen (2008), *J. Marine Systems*
  ([arXiv 1111.1102](https://arxiv.org/abs/1111.1102)); Breivik, Allen, Maisondieu and Roth
  (2011), "Wind-induced drift of objects at sea: the leeway field method"
  ([arXiv 1111.0750](https://arxiv.org/abs/1111.0750)).
- **A bulky body measured directly:** Allen et al. (2010), met.no report 17/2010, which includes
  a full-sized 20 ft container
  ([PDF](https://www.met.no/publikasjoner/met-report/met-report-2010/_/attachment/download/a8b16efd-55af-4418-b403-f14aa924b723:14e9e81be5596a1ff441ca0e93eb4c6b2b4348c9/MET-report-17-2010.pdf)).
- **Period seamanship:** David Steel, *The Elements and Practice of Rigging and Seamanship*
  (1794), vol. 2, "The Practice of Working Ships", the boarding sections, pp. 339–344
  ([archive.org](https://archive.org/details/bim_eighteenth-century_the-elements-and-practic_steel-david_1794_2));
  William Falconer, *An Universal Dictionary of the Marine* (1780), entries Aboard, Boarding,
  Fenders, Fire-ship, Grappling ([archive.org](https://archive.org/details/universaldiction00falc)).
- **Later manuals,** used with care: S. B. Luce, *Seamanship* (1866)
  ([archive.org](https://archive.org/details/seamanshipcompf00lucegoog)); G. S. Nares,
  *Seamanship* (1865) ([archive.org](https://archive.org/details/seamanshipinclu00naregoog));
  B. J. Totten, *Naval Text-Book* (1862) ([archive.org](https://archive.org/details/cu31924030898583)).
- **Ships falling aboard each other:** Nelson's narrative of Cape St Vincent, 1797
  ([admiralnelson.info](https://admiralnelson.info/CapeStVincent_Dispatches3.htm)); Cochrane,
  *Autobiography of a Seaman*, vol. 1 ([Gutenberg](https://www.gutenberg.org/ebooks/77060));
  *Shannon* and *Chesapeake*, 1813, via [Wikipedia](https://en.wikipedia.org/wiki/Capture_of_USS_Chesapeake)
  citing Padfield (1968) (**secondhand**).
- **Modern berthing:** Roubos, Groenewegen and Peters (2016), "Berthing velocity of large
  seagoing vessels in the port of Rotterdam", *Marine Structures* 51
  ([author's version](https://pure.tudelft.nl/ws/files/9992640/Authors_version.pdf)); the PIANC
  berthing-energy formula as restated by Pinheiro et al. (LNEC, 2024)
  ([PDF](https://repositorio.lnec.pt/bitstream/123456789/1018196/2/CI4_martech2024_paper_LPINHEIRO_etal_vfinal.pdf)).

A text search of Darcy Lever's *Young Sea Officer's Sheet Anchor* (1827 edition,
[archive.org](https://archive.org/details/youngseaofficers00leve_0)) found no passage on laying a
ship alongside another; "Alongside" and "Boarding" appear only in its glossary.

## 1. How a dismasted hull drifts

### Leeway as search-and-rescue planners define it

"Leeway" here is the motion of a drifting object through the water caused by the wind, measured
against the 10-minute mean wind at 10 m height; the current is added separately (Breivik and
Allen 2008, §2.1). It is split into a **downwind** and a **crosswind** component, each fitted as
`slope × W10 + offset` (slope in per cent of the wind, offset in cm/s). An object strays off the
downwind line because the water on its underwater body and the wind on its topsides each
produce a sideways lift as well as a drag. It may stray left or right, "almost equally
probable", so the model draws the side 50/50. Changing side ("jibing") is rare: OpenDrift's
default is 0.04 per hour (`leeway.py`), about once a day.

### The coefficients nearest a dismasted wooden hull

From `OBJECTPROP.DAT` (**secondhand**); downwind slope, then crosswind slope, as % of W10,
offsets zero unless shown:

- **Fishing vessel, general:** 2.47 %, ±2.76 %. Large scatter (standard deviations 12 and
  9.4 cm/s).
- **Japanese side-stern trawler:** 2.80 %, ±3.13 %. **Korean fishing vessel:** 1.80 %, ±2.01 %.
- **Coastal freighter,** the largest vessel in the table: 1.87 %, ±2.09 %.
- **Dismasted mono-hull sailboat, average:** 3.94 %, +3.98 % right or −0.79 % left.
- **Dismasted sailboat, rudder missing:** 2.42 %, ±0.79 %. **Rudder amidships:** 6.27 %, ±4.01 %.
- **20 ft container, 80 % submerged, 50 cm freeboard,** measured directly: 1.25 % + 3.96 cm/s,
  ±0.19 %; constrained through zero, 1.73 % (met.no 17/2010, Tables 8 and 9).

What they say:

- **Vessels drift at about 2.5–4 % of the 10 m wind.** The fishing vessels' components combine
  to √(2.47² + 2.76²) ≈ 3.7 %; the freighter's to 2.8 %.
- **The angle off downwind is uncertain.** Taken literally, the fishing-vessel and freighter rows
  put them about 48° off downwind. But these are "older object categories studied using the
  indirect method", with far larger scatter than direct measurement (Breivik et al. 2011, §2.5),
  and I could not read how Allen converted them. Directly measured bluff bodies diverge little:
  the container about 9°, the rudderless dismasted sailboat about 18°. I treat 48° as an upper
  bound.
- **A rudder left over matters.** Lashed amidships or hove to, a hull sails off the wind. A
  derelict whose rudder swings free or is gone drifts slower and straighter.

### A force balance gives the same answer (estimate)

Beam-on, the drift is steady when wind on the topsides equals water resistance to sideways
motion: `½ ρair Cd,air L F W² = ½ ρwater Cd,water L T v²`, with F the freeboard and T the draught.
L cancels, so `v / W = √(ρair Cd,air F / (ρwater Cd,water T))`. Take ρair 1.225 and ρwater
1025 kg/m³, Cd,air about 1.0 for a bluff side, and Cd,water about 1.2 (the Apollo's
`crossflowCoeff` of 132 300 N per (m/s)² implies 1.27 on her 41.5 × 4.9 m profile). A hulk with
F = 3.5 m and T = 3.3 m drifts at 3.3 % of the wind; with F = 2.5 m, 2.7 %. That agrees with the
table, so **about 3 %** is well supported.

The Apollo bare of sail, with her `windageArea` drag area of 103.5 m² against the same
`crossflowCoeff`, gives √(½ · 1.225 · 103.5 / 132 300) ≈ **2.2 %**. A frigate with no sail set
would drift *slower* than the hulk. Hove to, her backed and shivering topsails add to her drift
by an amount the game's trim decides (recommendation 4).

### How she lies to the wind

- **Beam-on, or nearly.** A US Navy shiphandling course is reported to say a ship "will lie
  broadside to the wind if not making way", canting according to where her windage lies relative
  to her pivot point (**unverified**, search excerpt of a slide). A model study of a dead bulk
  carrier is reported to find a stable drift at a large angle to the wind (**unverified**,
  abstract only).
- **Why.** A hull at an angle feels a turning moment unless the wind's centre of pressure and
  the water's centre of lateral resistance line up. If the windage centre is aft of the
  underwater centre she turns head to wind; if forward, she falls off (Jurdziński 2020,
  [TransNav 14(3)](https://www.transnav.eu/files/Processes_of_a_Freely_Drifting_Vessel,1052.pdf),
  §2.2).
- **For a hulk of about 1800** (**estimate**): ships trimmed by the stern, which moves the
  lateral resistance aft, and had a raised quarterdeck and stern, which moves the windage aft.
  These roughly cancel, so she lies near beam-on, a point or two either way, yawing slowly. If
  she lies off beam-on she drifts a little towards the end nearer the wind.

I found no period account giving a drift rate for a hulk or dismasted prize. Falconer names the
situation: "To fall aboard of" is "to strike or encounter another ship, when one or both are in
motion; to be driven upon a ship by the force of the wind or current" (1780, "Aboard").

## 2. Laying a ship alongside another

### Steel: bring to to windward and drift down

Steel's advice for boarding a ship at anchor fits a slowly drifting hulk (1794, vol. 2, p. 344):

> It is always easy to board a ship at anchor, when the wind will allow you to approach her
> under sail; and the best way to proceed, is to run her along-side, or to bring-to to windward
> of the ship you wish to attack, keeping her exactly to leeward of you; then drift on board of
> her, by trimming your sails in such a manner, as to keep as near as possible, your broadside
> opposite to that of the adverse ship.

So the design's guess is the period's method, with "run her alongside" as the alternative. Steel
also describes anchoring to windward and veering cable until she lies "board and board", when
"she is in a proper situation to throw her grapnels" (pp. 343–344); the open sea rules that out.

### Steel: running alongside a ship under way

- **To leeward, on a wind** (p. 341): come up "close in the wake", range up "so close upon the
  enemy's lee quarter, that his cat-head may almost touch her quarter gallery"; with the
  forecastle abreast of her mainmast, haul the mizen sheets aft, put the helm hard a-lee and let
  fly the head sheets, and "your ship, coming rapidly to the wind, shivers her sails, and closes
  the opposing vessel side to side". The luff kills her way and swings her side on.
- **To windward** (p. 340): from "within half a pistol shot" on the weather quarter, edge down to
  lay her aboard "either exactly a-breast or a little abaft".
- **Fouling:** round to too short and "you would infallibly get your bowsprit foul of his fore
  shrouds" (p. 342); come up with sails full and you may "engage his bowsprit in the main shrouds
  of the enemy" (p. 341).

These sections may follow Bourdé de Villehuet's *Le Manœuvrier*, which Steel's *System of Naval
Tactics* (1797) translates in part 2 (**unverified** for the 1794 text).

### Which side

- **The lee side has smoother water.** "If there be any swell, or sea, it may be more advisable
  to lay the enemy aboard on the lee-side, as the water is there the smoothest" (Falconer,
  "Boarding"). Nares says boats should board a wreck "to leeward" whenever practicable, because
  the sea to windward is more violent (1865, "Boarding a Wreck or a Vessel ... in a Heavy Sea").
- **The weather side is steadier if the ship drifts faster** (**estimate**, from the mechanics):
  in Steel's method the wind presses the windward ship onto the other, so her grapnel lines stay
  slack. On the lee side of a slower-drifting target she would drift away and load the lines.

### Speed of contact and fenders

No period source gives a speed; the words are "drift", "drop", "gently". Falconer warns that a
swell "may run so high as to expose both the ships to the danger of sinking". When a collision
at anchor cannot be avoided, Luce says to "brace the yards up on the tack opposite to the side
the ship is on", lower the lower-deck ports and lower the quarter boat ("In expectation of being
fouled by another ship"). Boats going alongside a ship hove to should "observe if she have head
or stern way", since with sternway she comes down "settling to leeward and falling off" (p. 338).

Fenders are "pieces of old cable, timber, faggots, or other materials, hung over the side ... to
prevent it from striking or rubbing against a wharf, or key: as also to preserve the smaller
vessel from being damaged by the larger ones" (Falconer, "Fenders"). Totten uses them whenever a
spar comes in over the side, to stop it "rubbing against the side of the ship" (1862, ¶98).

## 3. Grapnels

### Where they were carried and how they were thrown

- **Falconer:** the boat's grappling has "four or five flukes or claws"; the fire-grappling has
  "strong barbs on their points", and "These machines are usually fixed on the yard-arms of a
  ship, in order to grapple any adversary whom she intends to board" ("Grappling").
- **Steel:** "the graplings, which are fixed on the lower yard-arms, at the forecastle,
  gangways, &c. for the purpose of being thrown into the enemy's ship, as soon as along-side; in
  order to confine the vessels together, and give the people an opportunity of getting on board"
  (p. 339).
- **Chain as well as rope.** Fire-grapplings are "either fixed on the yard-arms, or thrown by
  hand, having a chain to confine the ships together" (Falconer, "Fire-ship"); Steel speaks of
  "the chains or hawsers by which the two ships are confined together" (p. 341).
- **Yards braced to reach.** A fire-ship's captain sees "that the yards may be so braced, when he
  falls along-side ... that the sheer-hooks and grapplings fastened to the yard-arms, &c. may
  effectually hook the enemy" (Falconer, "Fire-ship"): the opposite of Luce's advice above.

**A dismasted hulk has no yards or shrouds to hook.** Grapnels thrown by hand from the
forecastle, gangways and quarterdeck would catch her rail, channels, chains, ports and mast
stumps. Yard-arm grapnels need the frigate's yards squared over the hulk's deck. Steel's yard
tables lose their fractions in the OCR; if the main yard is about 24 m, its arm is about 6 m
outboard, so yard-arm grapnels reach the hulk only with less than about 5 m between the hulls
(**estimate**).

### How many, how long, how often they miss

I found no period figure for the number, the time or the misses. Steel's list suggests one or
two at each of four to six places along the side. A 1796 account gives a ship, the *Elize*,
"grapnels at the yard arms" (**unverified**, search excerpt). I found no published Royal Navy
quarter bill naming grapnel men.

### What parts them

- **One ship gathering way.** If the other "sets her courses, or lays all those flat a-back ...
  she may perchance break the grapnels if you have neglected to trim your sails in the same
  manner as hers: for, by making more sail, if the wind be a little fresh, she will shoot a-head
  through the water, and drag the boarder with such force as to break the chains or hawsers"
  (Steel, p. 341).
- **Wind forcing the hulls apart.** *Chesapeake*'s quarter caught on an anchor fluke stowed on
  *Shannon*'s gangway; *Shannon*'s boatswain lashed them together and lost an arm doing it; then
  "the wind tore the two ships apart" (**secondhand**, Wikipedia citing Padfield and Gardiner).
- **Rolling in a swell,** which Falconer gives as a reason not to board at all.

### Spars locking by accident

Ships that met hard locked spars whether they meant to or not. At Cape St Vincent Berry boarded
the *San Nicolas* "supported from our spritsail-yard, which hooked in the mizen-rigging"
(Nelson, 1797). Cochrane in *Speedy*, against *Gamo*: "running under her lee, we locked our yards
amongst her rigging" (*Autobiography*, vol. 1).

## 4. Two hulls meeting

**Energy.** PIANC gives the energy a fender must absorb as `E = ½ M v² C_M C_E C_S C_C`, with v
the speed normal to the fender. `C_M = 1 + 2D/B` (Vasco Costa) adds the water pushed aside with
the hull (Pinheiro et al. 2024). For the Apollo it is 1 + 2 × 4.9 / 11.7 = 1.84, which **matches
the game's `addedMassSway: 0.8`**. C_E, the eccentricity, is 0.5–0.8 for contact off the centre
of mass and near 1 at midships; C_S and C_C are about 1 here. For two free bodies M becomes the
reduced mass `μ = m1 m2 / (m1 + m2)`, each with its added mass. Frigate 1350 t × 1.84 ≈ 2480 t
and hulk 550 t × 1.69 ≈ 930 t give μ ≈ 680 t, and (**estimate**, C_E = 1):

- 0.5 knot (0.26 m/s): about 22 kJ; 1 knot: about 90 kJ;
- 1.5 knots: about 200 kJ; 3 knots: about 800 kJ.

**What modern practice allows.** At Rotterdam, 738 berthings of 200 000 dwt tankers peaked at
13 cm/s, and 14.5 cm/s was recommended as the once-in-1000 design value; container ships touched
at angles of 1.5° or less (Roubos et al. 2016). PIANC's Brolsma curves let small ships berth at
several tenths of a metre per second; I could not read the values for about 1000 t
(**unverified**). Ship-to-ship transfer at sea is reported to limit the final approach to about
0.15 m/s (0.3 knot) in calm weather (**unverified**, an OCIMF table quoted in a 2015 circular).
So 0.5 knot is gentle by any modern standard, and 1.5 knots is several times what any modern
ship is allowed.

**Bounce.** Berthing design assumes nearly all the normal energy is absorbed. Crushing wood and
old-cable fenders give little back; I found no measured value and **estimate** a restitution of
0.1–0.25. Steel-hull collision formulae such as Minorsky's do not transfer to oak.

**What breaks.** From the accounts, Steel and Luce, the parts that stood out met first: channels
and chains, quarter galleries, catheads, port lids and run-out guns, quarter boats, and yards and
bowsprits locking in rigging. The oak side itself was seldom stove at these speeds (**estimate**;
no source ties damage to a speed).

## 5. The hulk herself

No source describes an exercise hulk. Two real ships bracket her (both **secondhand**, from
Wikipedia):

- **Collier** *Bethia*, Hull 1784, later HMS *Bounty*: about 220 tons burthen, 90 ft 10 in
  (27.7 m) long, beam 24 ft 4 in (7.4 m), depth in hold 11 ft 4 in
  ([Wikipedia](https://en.wikipedia.org/wiki/HMS_Bounty)).
- **Banterer-class post ship** (1806): 537 tons burthen, gundeck 118 ft (36 m), beam 32 ft
  (9.75 m), depth in hold 10 ft 6 in ([Wikipedia](https://en.wikipedia.org/wiki/Banterer-class_post_ship)).

The Apollo's 1350 t on 943–956 tons burthen is a ratio of about 1.4, which puts a 537-ton post
ship at about 750 t loaded. Stripped of guns, stores and most ballast, a hulk rides lighter and
higher.

## What this means for the game

The design holds: the hulk lies roughly beam-on, drifts at a few per cent of the wind, and the
period's method is to heave to to windward and drift down. Two findings change details: the
frigate may not drift faster than the hulk, and grapnels must be thrown by hand at a hulk with
no yards.

1. **Drift.** Leeway = k · W10 downwind, plus the current. k = **3 %** (range 2.5–4 %). Add a
   crosswind part of 0–15 % of the downwind part (0–8° off downwind), its sign drawn once from
   the seeded RNG. No jibing within an exercise. If the game's wind is not at 10 m, scale it.
2. **Attitude.** She settles 75–105° off the wind (seeded), returns to it with a time constant
   of a few minutes after a disturbance, and wanders ±5°. Give her yaw dynamics, not a fixed
   heading, so that a frigate pressing on one end swings her.
3. **Body** (**estimates**, an old sixth-rate hulk): waterline length 33 m (27–36), beam 9.5 m
   (7.5–10), draught 3.3 m (3–4), freeboard 3.5 m (2.5–4), displacement 550 t (300–750), sway
   added mass 0.7, crossflow coefficient ½ · 1025 · 1.2 · L · T ≈ **67 000 N per (m/s)²**,
   windage drag area **115 m² beam-on** and 35 m² end-on, about 2 m above the water, plus a few
   m² of mast stumps. She then drifts at 3.2 % of the wind, and the drift stays consistent if any
   figure changes because it falls out of the force balance.
4. **Measure the frigate's hove-to drift before tuning the master** (forces 3 to 5). Bare of
   sail she drifts at 2.2 %, slower than the hulk; hove to she should drift faster.
   - If faster, Steel's method as written: heave to 1–2 cables directly to windward of the hulk,
     abreast of her, and let the difference in drift (typically 0.2–0.8 knot) close the gap.
     That small difference is why it was the gentle method.
   - If slower, heave to directly to leeward and let the hulk come down on her.
   - Either way, steer the closing speed by shivering or filling the main topsail. Steel's luff
     alongside (up her wake, helm hard a-lee, head sheets flown) is the faster, riskier second
     method, and a natural thing for the first lieutenant to warn against.
5. **Contact.** Impulse along the contact normal with the reduced mass including both added
   masses, restitution **0.15** (0.1–0.25). Record the normal speed and ½ μ v². Grade: **gentle
   ≤ 0.5 knot** (about 20 kJ), **firm 0.5–1.5 knots**, **hard ≥ 1.5 knots** (about 200 kJ;
   tunable 1.0–2.0). Report a hard blow by what it carries away: a channel, a chain-plate, a
   quarter gallery, a boat, a port lid. Bow-first contact (headings more than about 30° apart)
   risks the jib-boom or bowsprit fouling her, as Steel warns.
6. **Fenders,** optional, perhaps part of "prepare to grapple": lower restitution and raise the
   gentle limit (to about 0.7 knot).
7. **Hand-thrown grapnels.** Thrown only with rail to rail ≤ **6 m** (4–10; the design's 8 m is
   the upper end), headings within 30°, relative speed ≤ **0.5 knot** (0.3–1.0). **4 to 6**
   grapnels from forecastle, gangways and quarterdeck; each throw 15–30 s, holding with
   probability **0.6** (0.4–0.8, seeded, lower with distance and relative speed). Fast when at
   least two hold, one each side of amidships; hauling taut and lashing takes **30–60 s**.
   Yard-arm grapnels (yards squared, gap under about 5 m) can wait for a rigged target.
8. **Grapnel lines as springs** (**estimates**). Luce's rule: a rope's breaking strain in tons is
   the square of half its circumference in inches, and no rope should bear more than a third of
   it. A 3½-inch line breaks at about 3 t (30 kN); four give about 120 kN. Give each about
   30 kN/m (parting at about 1 m stretch) and damping of 0.3–0.7 of critical. Check: stopping the
   frigate's 1430 t surge mass from 0.5 knot within 0.5 m takes about 100 kN, so the lines part
   when she gathers about half a knot, Steel's "shoot a-head ... and drag the boarder". Lines on
   the hulk's lee side carry load whenever the frigate out-drifts her; on the weather side they
   stay slack, a real reason to choose that side.
9. **Boarders** (no source, **estimates**): across 30–90 s, examining the hulk 2–4 min, back
   30–90 s. The two minutes held fast will normally overlap their visit.
10. **Sea state** (**estimate**, after Falconer's warning): grapnels hold less often from force
    5; from force 6 or a swell over about 2 m, "too much sea to lie alongside, sir".

## Sources not yet read

- Allen and Plourde (1999), CG-D-08-99, DTIC ADA366414, especially pp. B5.8 and B5.9 (fishing
  vessels and the coastal freighter), to see how the large crosswind slopes arose; and Allen
  (2005), CG-D-05-05, DTIC ADA435435, Tables 3-1 and 3-2. DTIC refused automated download.
- PIANC WG33 (2002), *Guidelines for the Design of Fender Systems*, for small-ship berthing
  velocities; the ICS/OCIMF/CDI/SIGTTO *Ship to Ship Transfer Guide* (2nd ed., 2025) for
  approach speeds.
- Bourdé de Villehuet, *The Manoeuverer, or Skilful Seaman* (1788 translation), to confirm the
  source of Steel's boarding sections.
- Brian Lavery (ed.), *Shipboard Life and Organisation, 1731–1815* (Navy Records Society vol.
  138, 1998), for quarter bills or standing orders naming grapnel men and boarders.
- Peter Padfield, *Broke and the Shannon* (1968), for the lashing and the ships parting.
- Steel (1794), vol. 1, the masting and yard tables from a clean scan, for a 38-gun ship's main
  yard.
