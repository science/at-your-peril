# Gunsmoke: smoke hides ships from everyone, by the game's rules

Ticket T204 (the user, 2026-12-22: yes, "measured first"). A plan. Nothing of it is built, and nothing of it lands before
the user has seen the fights measured with it and without it.

Today smoke is a matter of the picture. The deck page draws it, and since T195 it hides what is behind it there; but the
lookouts, the gunners, the officers and the enemy's captains all see through it. The player is the only one it blinds.

## What the period says

Read for this plan. Where a passage is only in our own copies it is given by file and line under `docs/references/sources/`.

- **It could hide an enemy wholly, and a captain stopped his guns for it.** Captain Molloy of the *Caesar*, 1 June 1794, his
  main topsail backed and engaging: "not seeing our opponent for the smoke, I ceased firing; and as it cleared away I observed
  that they had edged down from us and increased their distance" (`logs-of-the-great-sea-fights-vol1.txt`, 11060).
- **How long it took to clear.** The *Constitution* against the *Cyane* and *Levant*, 20 February 1815, a light easterly
  breeze, 200 to 250 yards off. After some 12 minutes of broadsides "the great column of smoke collected under our lee, induced
  us to cease our fire", and "in about 3 minutes, the smoke clearing away, we found ourselves abreast of their headmost ship"
  (her minutes of the action, [printed here](https://www.histoire-de-fregates.com/trafalgar/26-ussconstitution) under a wrong
  caption; [Roosevelt](https://www.gutenberg.org/cache/epub/9104/pg9104-images.html), chapter IX, gives the same three minutes).
- **It was used to manoeuvre.** In the same action she backed astern "under the cover of smoke" to the sternmost ship.
  The *Java* and the *Constitution* both wore in it, December 1812 (Roosevelt, chapter III).
- **It lies longest in light airs.** The *Wasp* and the *Reindeer*, June 1814, in a light breeze and twenty yards apart for ten
  minutes: "the smoke hung over them like a pall" (Roosevelt, chapter VII).
- **It is worst for the ship to leeward.** The *Encyclopaedia Britannica* of 1778 counts among the advantages of the weather
  gauge being "sooner freed from the inconvenience of the smoke of the enemy as well as of our own", and says smoke blown back
  into a ship may deprive those at the guns "for some time of the sight of the enemy"
  ([Naval Tactics](https://jimclifford.ca/early_encyclopedia_britannica/articles/1778/eb_2nd_1778_010129.html), section III).
- **Mastheads stood above it.** At Copenhagen: "Lost sight of our leader in the smoke, but soon after seeing a ship's masthead
  in the same direction" (`logs-of-the-great-sea-fights-vol2.txt`, 7443).
- **Friends were fired into.** Molloy again: ships to leeward "not being able to see us for the smoke kept firing at us", so he
  ceased firing "that they might see my colours" (vol. 1, 11013). A captain at Trafalgar ceased for a minute or two "fearing I
  might from the thickness of the smoke be firing into the Victory" (vol. 2, 18056).
- **Not found:** Sir Howard Douglas on smoke. His treatise is cited elsewhere in the game but was not read for this.

## The model

1. **A cloud for each side fired.** `World.smoke`, a list. The guns of one side of one ship fired within a few seconds of each
   other make one cloud, bigger for more powder. It starts along her side, off the muzzles. Chase guns and batteries make theirs.
2. **It drifts and spreads.** Each step it goes with the wind where it is, and its breadth grows with the way it has gone and
   the time. As it spreads it thins: the same smoke over a greater space. In a calm it hangs. When too thin to matter it is dropped.
3. **It veils as fog does.** `clarity()` already adds up a veil along the line of sight, and a fog bank adds its share. A
   cloud adds its share in the same way, so everyone who reads the rule of sight reads the smoke.
4. **It has a height.** The line from an eye to a hull may pass through it while the line to her topgallants passes over. So the
   rule answers two things: whether she is in sight, and whether her hull is. In most smoke she is still in sight, by her masts.
   The masthead lookout sees over smoke that blinds the deck.
5. **The page draws the world's clouds,** in both views, where the rules have them and as thick, so that eye and rule agree.
   The page may break a cloud into puffs. It may not make smoke the world has not.

No chance is drawn: the same shots and the same wind give the same smoke.

**What fixes the figures.** Two: how much one pound of powder veils, and how fast a cloud spreads. They are set by the
*Constitution*'s action, before any fight is measured: a frigate firing broadsides for 12 minutes in a light breeze must lose a ship
200 yards to leeward, and see her again about three minutes after ceasing. They are then checked against the others above. They
are not set by who wins a fight.

## What follows for each who looks

- **The guns.** A gun captain who cannot see her hull lays by where he last saw it. His error grows with the time since. He
  learns nothing from where his shot falls: `fallSeen` (`firing.ts`) was left for this, and says no.
- **Our officers.** They do not report harm they cannot see (`seen.ts`), read a signal through smoke (`legible` has the word
  "smoke" waiting), or see colours come down until it clears.
- **"We've lost sight of her."** Not said for smoke as it is for fog: it would be said at every broadside. Only when she is
  wholly hidden, masts and all, for half a minute: "I can't make her out for the smoke, sir."
- **Ceasing fire for it.** Her hull hidden from the guns for a minute, the first lieutenant asks once in a fight: "We can't see
  her for our smoke, sir. Shall we cease firing till it clears?" It does not stop the clock at the normal auto-pause.
- **The enemy's captains.** The same rule, by their own eyes. Lost in fog, a captain begins a search, and that would be absurd
  for ten seconds of smoke. So for smoke he goes on by what he expects: where she was, on the course and at the speed she had. A turn
  made in the smoke is hidden from him until it clears. After three minutes he searches as in fog.
- **A turn of ours in the smoke** is therefore a ruse the player can use, as Stewart did. Nothing more is built for it.

## The cost

`clarity()` is asked many times a step, and the step is most of the time of every test. So:

- the clouds are kept few (one for each side fired, not one a gun), and dropped when thin;
- with no smoke in the world the rule costs one test for an empty list;
- a line of sight is tried first against each cloud's circle, as the fog banks are.

`./scripts/test.sh bench` before and after, and a whole fight timed. More than 3% on a fight is looked into before going on.

## Steps

- **S1. The cloud.** `src/weather/smoke.ts`: made, drifted, spread, thinned; its veil on a line with heights. Pure. Tests: the
  *Constitution*'s three minutes, the calm, the fresh breeze, the masthead over it.
- **S2. In the world, read by nobody.** Every gun fired makes its smoke. The golden check must show the game unchanged, but for
  the frames that carry the clouds. The bench.
- **S3. The rule of sight reads it.**
- **S4. The guns:** laying by where she was last seen, and falls unseen.
- **S5. The page draws the world's clouds,** both views; the god view shows them.
- **S6. The officers' words,** help and guide.
- **S7. The captains:** expecting her where she should be. Last, as the likeliest to be changed by the user.
- **S8. The fights measured,** `main` against the branch, the same plans and seeds 1 to 20: wins, men out, the median time to the
  first striking, the ranges at which each side opens and keeps up its fire, and the minutes of each fight in which she is
  hidden, in light airs and in a fresh breeze. The figures go to the user.

**All of the code stays on its branch** until the user has seen the figures (the ticket; the coordinator, 2026-12-23). There is no switch.

## Decided here, for the user to overrule

- One cloud for each side fired within five seconds.
- Guns go on firing into smoke unless told to cease. Molloy ceased by his own order, not by rule.
- A captain expects her for three minutes, the time the *Constitution*'s smoke took to clear, before he thinks her lost.

## Not in this

- Firing into a friend unseen in smoke, though it happened. The guns already hold their fire for a friend in the line.
- Smoke blown back between decks slowing the guns' crews.
- Smoke from a ship on fire.

## Questions for the user, once there are figures

1. Does it go into the game, as measured?
2. Should the enemy's captains cease fire for smoke as ours may, or fire on?
