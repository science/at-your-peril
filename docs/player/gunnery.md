[Player guide](README.md) › The great guns

# The great guns

In the game: `help gunnery` (or `help guns`), `help firing`, and `help mark`.

Apollo carries 44 guns: 26 long 18-pounders on her upper deck, 13 a side; on the quarterdeck 2
long 9-pounders and 10 32-pounder carronades (short, light guns of great weight of shot, for close
range); on the forecastle 2 long 9-pounders and 4 carronades. The guns on each side are numbered
from forward on each deck, so the foremost on the upper deck is "number one".

The guns can be cast loose, loaded, run out, laid and fired, at a mark among other things (`npm
start great-guns`, below), and fought against a lesser frigate in a sham fight with blank powder,
with umpires to rule on every shot (`npm start sham-fight`, below).

## The words of command

The orders are the period's own words of command for the great guns.

At sea the guns are housed: run in, the ports shut, each gun lashed against the side, and loaded,
as a ship kept them. Clearing for action casts every gun loose (see [Cleared for action
first](#cleared-for-action-first)), so after `beat to quarters` the guns stand cast loose and
loaded behind shut ports, waiting for the word to run out.

- `run out your guns` (or `run out the larboard battery`, `run out`). The ports are triced up and
  the guns hauled out by their tackles until the muzzles stand outside the side. Loaded and cast
  loose already, that takes seconds: about fifteen for a well-drilled crew, and five more for the
  ports. Each side hauls its guns uphill when she heels away from it, and takes about two seconds
  longer for every degree. Empty guns are loaded first, and guns secured again are cast loose
  first. "Starboard guns run out, sir."
- `cast loose your guns` (or `cast loose`, `cast loose the starboard guns`). Only for guns
  secured again at quarters: the lashings come off, and the crew lay out the rammer, sponge and
  handspikes. A minute and a half for an average crew; a well-drilled crew is quicker. "Guns cast
  loose, sir." Otherwise: "The guns are cast loose already, sir."
- `load with grape` (or `load`, `load your guns`, `load the starboard guns with double shot`,
  `double shot your guns`). The guns are cast loose if need be and loaded, but not run out.
  "Starboard guns loaded with grape, sir."
- `run the guns in` (or `run in the starboard guns`, `run in the bow chasers`). The guns run out
  are hauled in from their ports, a few seconds' work. They stay cast loose and loaded, the crews at
  them, and run out again in seconds: "Guns run in, sir." Securing them is another thing.
- `secure your guns` (or `house the guns`, `secure the starboard battery`). The guns are run in,
  the ports shut, and each gun lashed against the side. A minute and a half.

- `draw the charges and reload` (or `reload with fresh powder`, `reload the starboard guns with
  fresh powder`). Any gun holding a stale charge has it drawn and is loaded again from fresh
  powder. Clearing for action does this already, so the answer is usually "All the guns are
  loaded with fresh powder already, sir." Before quarters: "The gunner draws the sea charges and
  loads fresh as she clears for action."

Name a side (`starboard`, `larboard`, or `port` for larboard) to work only that side's guns.
Without one, each crew works both guns of its pair.

These are orders like any other: you may give them in your own words, and through an officer
("tell the gunner to run out the guns", "Mr Hale, fire as they bear"). The words above are the
ones the game reads without help; with keys present, other wordings go to Jev and Claude.

## Loading

A gun is loaded in the period's order: sponged, the cartridge rammed home, a wad, the shot, another
wad. Then it is run out, and pointed and fired (firing comes next).

- **The shot.** Round shot unless you order otherwise: `round`, `double` (two round shot, for close
  range), `bar` and `chain` (for the rigging), `grape` and `canister` (or `case`, for men on an open
  deck). Guns already loaded with another shot, the first lieutenant says so and asks: "They're loaded
  with round, sir. Shall I draw it and load with grape?" Yes, and the shot is drawn (the gun run in
  first if it is out) and the guns loaded again with the shot ordered, which takes the time of
  loading and running out; no, and they keep it until it is fired and take the new shot when next
  loaded. What the different shot do comes with firing.
- **Before quarters.** A shot named before she is cleared for action is kept, and the guns take it as
  she clears: "Aye aye, sir: the guns will be loaded with double shot when we beat to quarters and
  clear for action." Loaded at sea with another shot, he asks to draw it as she clears: "They're
  loaded with round, sir. Shall I draw it and load with double shot as she clears for action?"
  A fire order given while she clears is kept the same way: "Aye aye, sir: once she's cleared for
  action, in six minutes, I'll run out and fire by broadsides."
- **How long.** Loading and running out a long 18-pounder takes an average crew about a minute and
  three quarters: a minute and a half to load, and the rest to run it out. With pointing and firing, a round takes two minutes. A well-drilled crew fires a
  round in about 100 seconds: Collingwood wanted three broadsides in five minutes. A crack crew does
  it in about 70 seconds: the *Dreadnought*'s three in three and a half minutes, in 1805. A new
  ship's company is slower. A lighter gun is quicker, and a carronade quickest: an average crew
  fires a 32-pounder carronade in about 72 seconds, a third quicker than a long 6-pounder. Quick
  service at close quarters was what the carronade was for.
- **One crew to a pair.** One crew serves each gun and the gun opposite it across the deck, as in
  the period, and it loads only one of them at a time. So loading both broadsides takes twice as
  long as one, and fighting both sides will fire each at half the rate. Casting loose, running out
  and securing need fewer hands, and both guns of a pair are worked together.
- **Men missing.** A gun with men missing from its crew is worked slower, and with fewer than half
  of them it cannot be worked at all. Men are taken from the guns by the umpires' rulings in the sham
  fight, by shot in a real fight, and by work parties such as the pumps.
- **Making up the crews.** At quarters the first lieutenant makes up a crew fallen under half by its
  losses, to its full number: from crews that can no longer work their guns, then from the idlers
  (the cook and his mates, the cooper, the servants: a third of the officers and idlers, four in the
  sloop), then from the hands to spare among the sail trimmers. The crews with most men left are made
  up first, then the forward ones. A crew thinned by a work party or a boat's crew is made up the same
  way, the idlers first, every man it gave, and he says so: "The after guns' crews are made up from
  the idlers." Only when none are left does a pair go short. With no men left to make a crew up, he
  says which guns are silent and what would free men: "The number
  five, six and eight guns can't be worked, sir: I've no more hands to make up their crews. Securing
  the pumps would give me seven." Ask `how many guns can we work?` (or `fight?`) or `why are the guns not firing?`.
- **The marines and the sail trimmers.** `send the marines to man the guns` (or `man the guns with the
  marines`), `put the sail trimmers on the guns`, or both named, gives him leave to make up the crews from
  them as well, after the idlers and the hands to spare: the marines, and the sail trimmers up to half of
  them in all.
  Men taken from the sails make her slower to handle: "Aye aye, sir: the sail trimmers to the guns. Four
  men from the sails: she'll be slower handled." Given before quarters, he says he will do it at quarters.
  The leave ends when the retreat is beaten.
- **Every crew to one side.** Each crew serves a pair of guns, one on either side, and loads one at a
  time. "Man the larboard guns with every crew" (or "all crews to the larboard guns") has every crew
  work its larboard gun alone: that side is loaded and run out without waiting on the other, and the
  starboard guns are left as they stand, neither loaded, run out nor fired. "Shift them to the
  starboard guns" turns them all across; "man both sides" (or "every crew to its own guns") sends each
  crew back to its pair. "When will the guns be ready?" says where the crews are; the retreat ends it.
- **Housed loaded.** Securing the guns does not draw their charges: a ship kept her guns loaded.
- **Fresh and stale powder.** A charge left in a gun at sea goes damp in the sea air and is stale.
  Clearing for action, the officers of the quarters draw every stale charge and load fresh from the
  magazine, as a good gunner did. A charge loaded at quarters is fresh. (A less skilled set of
  officers would leave the stale charges in and fire them, with more misfires. Every officer
  aboard is skilled for now.)

## Engaging her

`engage the brig`, `attack her`, `engage the enemy`: the guns fire as they bear on her. If she is
beyond the reach of our broadside (the carronades' reach, in a ship armed with them), the master first
closes her on her quarter, out of her broadside's arc, to two cables (or less, for short guns), and
then keeps her on our beam, where the broadside bears. He says so: "The brig is beyond our guns, sir:
I'll close her on her quarter to 2 cables, and bring her on our beam." `fire at will` and `fire as
they bear` only fire: the helm stays yours. See also taking the weather gauge and raking her
([Keeping station](station-keeping.md)).

Engaging another ship while the master is engaging one, or keeping station on one, replaces that
order. If the new ship is already within reach, he keeps her on our beam on the side we are on, at
the range she is (one to two cables): "I'll keep the Furet on our beam, sir, 2 cables off." When the
ship he is fighting strikes, he leaves off, and the helm is yours: "Vigilante has struck, sir: I
leave off engaging her. You have the ship." A ship that has struck is no target: "engage the
Vigilante" is answered "Vigilante has struck, sir."

## Firing

There are four ways of firing. The first three are standing orders: they stand until another is given or fire
ceases. The fourth is one broadside, now.

- **As they bear** (`fire as they bear`): each gun on its own, as soon as it is ready and she lies in its arc.
- **By broadsides, kept up** (`fire by broadsides`): each side together, of itself, as soon as it bears, and again
  as soon as it is reloaded.
- **Held for your word** (`stand by to fire`): loaded and run out, and nothing fired until you say `fire`.
- **One broadside now** (`fire a broadside`).

`how are we firing?`, `what's the status of the guns?` and the status line name the way the guns are firing.

- `fire as they bear` (or `fire as you bear`, `open fire`, `fire on the cask as they bear`, `fire
  the great guns as they bear`). The standing order, as Broke gave it: each gun fires
  as soon as it is loaded, run out and pointed and she lies in its arc. Give it early, before she
  is in position: it stands until you cease firing. "Fire as they bear, aye aye, sir. No gun bears
  on her yet," if guns are run out and none bears. A gun captain firing at will holds his fire
  while she is far beyond his gun's reach: the long guns open at eight or nine cables, the
  carronades at about four. A broadside you order fires at any range.
- `fire a broadside` (or `fire the starboard broadside`, `give her a broadside`). Every gun of the
  side she lies on (or the side named) that is ready fires at one moment, once. "Starboard
  broadside fired, sir: twenty-two guns." If they are still running out, or none bears, you are
  told.
- `fire by broadsides` (or `hold your fire for a broadside`, `fire broadsides as they are ready`). A
  standing order, as `fire as they bear` is, and kept up without a word from you: "Fire by broadsides,
  aye aye, sir: each side together as she bears, and again as soon as they're loaded." Each side holds
  its fire until every gun of it that can be worked is loaded and run out (a gun with under half its
  crew left cannot be, and is not waited for). The broadside fires together when most of it bears on
  her within the gun captains' range, at the moment in the roll, and the side reloads and holds again.
  The first lieutenant says a broadside is ready only of the side she lies on, and only while it waits
  for her to bear: "Larboard broadside ready, sir: it goes as soon as she bears." This is the order
  for when she must turn to bring her guns to bear, with the enemy ahead: the whole broadside is
  ready for the moment she lies across. The report stops the game only under aggressive auto-pause.
  `fire as they bear` goes back to each gun firing in its own time. `how are we firing?` (or
  `what are we aiming at?`) says which. Name the vessel to lay the guns on her as well: `fire by
  broadsides at the Vigilante`.
- `stand by to fire` (or `stand by to fire a broadside`, `stand by for a broadside`, `hold your fire till I
  give the word`, `hold your fire until I say`, `fire on my word`, `on my word`, `load and hold`, `wait for my word to fire`). The guns
  held for your word: "Stand by to fire, aye aye, sir: the guns loaded and run out, and held for your
  word." Nothing fires of itself. Once the side she lies on is ready, the first lieutenant says "Larboard
  guns ready, sir: on your word"; once it bears, "Larboard guns bear, sir!", which stops the game, as the
  moment is yours. Then `fire` (or `fire now`, `give fire`, `let them have it`, `fire a broadside`) fires the broadside, and
  the guns load and hold again. A bare `fire` is read so only while the guns are held; otherwise you are
  asked which you mean. `fire as they bear` or `fire by broadsides` ends it. (Falconer's exercise of 1780
  ends "Point your guns", then "Fire"; "stand by" is the period's word for being ready at an order, used
  of the guns here as our inference.)
- `yaw to fire as the broadside is ready` (or `yaw and fire each broadside as it's ready`, `yaw to fire
  on the brig whenever a broadside is ready`, `fire by broadsides at the brig, yawing as each broadside is
  ready`). Fire by broadsides, and let the master bring each
  broadside to bear: she keeps her course or her station, and each time the broadside on the side
  she lies toward is ready, he yaws her until it bears, it fires, and he brings her back at once:
  "I'll yaw her to NW to bring the starboard broadside to bear, sir, and come back to N once it's
  fired." He does this within the range at which most of the broadside does good work. Beyond that,
  out to where three quarters of the broadside still reaches and the gun captains would fire it, he
  does not yaw. The first lieutenant asks once: "The
  starboard broadside's ready, sir, but the Vigilante is four cables off: some effect at this range,
  but beyond the guns' best work, which is three. Shall we yaw her and fire at this range?" `yes`
  holds until the range changes band: closing within the best work, or opening beyond it again, he
  asks again next time. Out of the gun captains' range nothing is fired or asked. `fire as they
  bear` or `cease fire` ends it. `how are we firing?` says "firing by broadsides, yawing her to bring
  each to bear".
- **No gun run out.** An order to fire with no gun run out (for a broadside, none of that side) is
  not carried out. The first lieutenant offers the remedy: "The guns are not run out, sir. Shall I
  run out the starboard guns?" He names the side the target bears on, or the lee side when it lies
  ahead or astern. `yes` runs them out and keeps your order: they fire as they bear, or the
  broadside goes once they are all out. Not at quarters, he offers to beat to quarters instead.
- `aim at her rigging` (or `aim high`, `aim at her masts`, `fire at her rigging`), `aim at her hull` (or `aim low`), and
  `sweep her decks` (or `aim at her people`, `fire into her waist`), laid level at her bulwarks, where
  her people are.
- **The aim follows the shot unless you give one.** With no aim given, chain and bar are laid for
  her rigging, grape and canister for her decks, round and double shot for her hull, and the first
  lieutenant says so when you order the shot: "Load with chain shot, aye aye, sir. We'll lay for her
  rigging." An aim you give stands for every shot until you give another. It lays the guns and
  fires none: "They've no order to fire yet."
- **His advice on a poor match,** said once with the order, which is still obeyed:
  - chain or bar at her hull: "Chain will do little to her hull, sir: round shot would serve." They
    are two half-balls joined, and go through a side only very close;
  - grape or canister at her rigging: "Grape won't hurt her masts, sir, but close in it'll clear her
    tops." Grape cuts rigging, and within a cable and a half it puts out the men aloft, a few to each
    mast; once her tops are cleared it finds no one there. Her topmen are among her sail trimmers,
    so her sails are worked slower. Her grape does the same to yours;
  - round shot at her rigging: "That's the French way, sir." It wounds a mast more than any other
    shot but double;
  - grape or canister beyond the reach he gives when asked how far it will carry (about a cable and a
    half for grape from a long 18-pounder, half a cable for canister): "Too far for grape, sir.";
  - double shot beyond its reach (about four cables): "Double shot won't carry true beyond four cables, sir."
- `what are we aiming at?` (or `how are the guns laid?`, `what shot are the guns loaded with?`):
  the first lieutenant says what each side's guns hold, and then their shot and aim: "Starboard
  guns: chain shot, laid for her rigging. Larboard: round shot, for her hull."
- `cease firing` (or `cease fire`, `hold your fire`, `stop firing`).
- **The target.** The guns fire at what they are laid on: the cask at the mark, or the ship
  engaged. Naming it is fine ("fire on the cask"); naming another is answered "We're laid on the
  cask, sir."

The guns need something to fire at. The great-guns exercise gives them a mark (below), and the
sham fight will give them a ship; without one, "There's nothing to fire at, sir."

**The arc.** A gun can be trained with handspikes about 25 degrees forward or aft of the beam.
Outside that she does not bear.

**Laying for the range.** Each gun's captain judges the range by eye, and knows where his gun
throws its shot at each elevation with the charge he has: a long 18-pounder grazes at about 1,200
yards laid at 2 degrees, 1,600 at 4, 2,150 at 7. He misjudges the range more the farther she is:
about one part in seven at a thousand metres for an average crew, less for a well-drilled one. He
keeps his misjudgement from round to round, as she closes or opens, until he sees where his shot
falls (below).

**The heel.** The guns are fixed to the deck, so the heel tilts them with it, and the carriage can
raise a gun only about 9 degrees and lower it only about 4.

- Heeled toward her, the low side points down. Its captains make up the heel with elevation, but
  past the carriage's limit they cannot, and a far target is out of reach: the shot falls short.
  Heeled 10 degrees, the low side's guns can lie no higher than level.
- Heeled away from her, the high side points up. It reaches farther, but close aboard it cannot be
  depressed enough, and its shot flies over her hull into her rigging.

Choose the side, or shorten sail to bring her upright.

**The roll.** In a seaway a gun's captain waits for the right moment in the roll:

- for her hull, as the ship comes upright ("when the vessel is nearest on an even keel"), twice a
  roll;
- for her rigging, as his side rises, once a roll.

A frigate rolls in about eight seconds, so the wait is a few seconds at most; in a smooth sea there
is none. He fires a little early or late, and the roll at that moment throws the shot high or low:
a well-drilled crew errs less. A broadside fires at one moment, with the same error for every gun.
Firing as they bear, each gun takes its own moment.

**The round.** A gun fired recoils inboard. Its crew sponge it, load it, run it out and point it
again while it is wanted out: two minutes for an average crew at a long 18-pounder, about 100
seconds for a well-drilled one, about 70 for a crack one. Those are the means. Each gun's round is
its own, some quicker and some slower, and some gun captains are a little quicker than others. So a
first broadside goes nearly together, and after a few rounds of firing as they bear the guns fire
one by one along her side.

**The shot in flight.** Each shot then flies through the air, slowed by it and falling as it goes.
A long gun's ball reaches a ship 500 yards off in a second or two, and the first grazes of a long
18-pounder fall where the period's tables put them: about 1,200 yards laid at 2 degrees, 1,600 at
4, 2,150 at 7. A carronade's ball is much slower: about 220 yards laid level, as Captain Sir Howard
Douglas measured, well short of what the printed tables of the day claimed. The gun captains know
their own guns and are not misled. Even well laid, no two shots fly alike: the ball fits its bore
loosely and the powder varies, so each leaves a little off its line and elevation.

- A shot goes through any sail in its way, and through her rigging (her shrouds and stays), and
  flies on; it is stopped by her hull or a mast. A topgallant mast is a third as thick as a lower
  mast: harder to hit, easier to cut.
- Fired into her bow or stern, along her length, it rakes her. Her stern is flat and thin. Her bow
  is rounded and massively built, so a shot from ahead mostly meets it at a slant, through thick
  timber.
- A brig's side is thinner than a frigate's, and thinnest where her guns stand: 0.21 m in the
  *Pelican*, where the Apollo has 0.42 m. At her wales, near the water, it is 0.33 m.
- A shot that meets her planks at a shallow slant, less than about 20 degrees to their face, glances
  off and does no harm. Not at her stern: that is thin planking and glass, and a ball goes in there
  at any slant.
- Heeled away from the guns, she shows her bottom, and a shot there strikes below her waterline.
- A shot that meets the sea at a low angle grazes it and skips on; gunners counted on the ricochet.
  The flatter it comes in, the less way it loses: about a fourteenth at one degree, a fifth at
  three. One that falls steeply, or has lost its way, sinks.
- Double shot is two balls, slower: about half the range. Bar and chain shot tumble: about four
  fifths. Grape is nine balls that spread as they go, about three and a half yards across at 100;
  canister many smaller ones, spreading three times as fast. They are laid at her upper works, where
  her people are; round shot for the hull is laid between wind and water.
- Blank powder throws no ball, but in a sham fight each shot is flown the same, as if it had: the
  umpires rule on where it would have struck.

**How far the guns reach.** Ask "what is the range of our guns?" (or "how far do the carronades
reach?", "how far will grape carry?") and the first lieutenant gives each kind of gun aboard, worked
from the same flight of the shot the guns fire by:
- *point blank*: where a ball laid level first grazes the sea;
- *good work*: the farthest a ball can be laid so that half the shot aimed at a ship's side would
  strike her. Past it, a small error in judging the range sends the shot over or short;
- *the most elevation*: where it first grazes when laid as high as the carriage allows;
- then double, chain, grape and canister, each by the range of its good work.

**Whether the guns bear, and when they will be ready.** Ask "will the guns bear on her?" (or on a
vessel by name, or "can we bring the guns to bear?") and the first lieutenant names the side that
bears, with how its guns stand: "and they're ready", "as they're ready" while they are loading, or
"once they're run out". If neither broadside bears, he says where she lies and the head that brings
one to bear, choosing the smaller turn to a head she will lie: "No, sir: she's on the starboard bow.
Bring her head to NW and the starboard guns bear." Ask "when will the guns be ready?" (or of one side)
and he gives a time for each side, from every gun's own crew: once they have fired and the reload
runs ragged, a span ("Starboard: three ready now, the rest between one and two minutes, sir"). The
times count from when she is cleared for action; not at quarters, he says how long clearing takes.

**Free fire and range limits.** "Fire only within effective range" (or "fire as they bear within
effective range", "hold your fire till she is within effective range") has each gun firing as they
bear hold until she is within its good work with the shot it holds: a carronade holds where a long
gun fires. The first lieutenant then does not tell you she is beyond our good work, for the guns are
holding till she is not. "Fire as they bear on any enemy" (or "free fire") has each side fire at the
nearest armed enemy in sight that its guns bear on, the guns' target first if it bears: with an
escort on either beam, both broadsides are fought. Merchantmen are not fired on unless named. Both
orders stand until you cease fire or beat the retreat, and may be given together ("fire as they bear
on any enemy within effective range"). A broadside ordered is fired at the target at your word,
whatever the range.

Name carronades, long guns or the chasers, and he gives that kind only.

**Watching the fall of shot.** The gun captains watch where their shot falls and lay the next round
by it.

- Firing as they bear, each gun captain sees his own shot's first splash, or its strike, against
  the point he aimed at: short or over, and to which side. He takes part of that miss out of his
  estimate of the range, and lays off her bearing by part of the miss to the side. A well-drilled
  crew judges the fall better and corrects more from its first shots. Every crew corrects less as
  the rounds go on, weighing each new shot against those before it, because each shot also has its
  own errors and a gun captain who chases every one never settles.
- A broadside's splashes rise together and no gun captain can tell his own. The officer of each
  deck's quarters judges the deck's fall as a whole, from the middle of its shot, corrects every
  gun of the deck by the same amount, and reports it: "Short, sir. I've told them to give it more
  elevation." "Over, sir. They're to lay them lower." "Fair on her, sir." Fallen to one side, the
  guns are trained further forward or aft. When the main deck and the quarterdeck fell
  differently, he names both. These reports do not stop the game under normal auto-pause.
- A gun laid at the carriage's limit (the low side heeled short, the high side over) teaches
  nothing: its captain knows it could not be laid as he wanted.
- With blank powder, the umpires call where each notional shot would have fallen, and the deck
  corrects from that just as from a splash: "The umpire calls it short, sir."
- A target crossing ahead teaches the crews to lead her, by seeing their shot fall astern of her.
- Visibility is perfect for now. When gunsmoke, fog and darkness come, a fall that cannot be seen
  will teach nothing.

On a target moored 900 metres off, a crack crew firing as they bear brings its estimates within
about 2% of the range in six rounds; a raw crew takes longer.

## Bow and stern chasers

Every gun bears on the beam, within about 25 degrees of it. To fire ahead in a chase, or astern
when you are chased, guns are shifted to the chase ports at the bow or the stern.

- **The orders:** `shift guns to the bow ports` (or `man the bow chasers`, `run out the bow
  chasers`, `move the guns forward for chasing`); `man the stern chasers` (or `shift guns to the
  stern ports`, `shift the chase guns aft`); `return the chasers to their broadside ports` (or
  `house the chase guns`). The first lieutenant answers.
- **Firing the chasers alone:** `fire the bow chasers` (or `fire the stern chasers`, `fire the chase
  guns`, `fire the bow chasers at the brig`). The chase guns fire as they bear. The broadside holds its
  fire, loaded, for when she yaws and her side bears. "Fire the bow chasers, aye aye, sir. The broadside
  holds its fire." `fire as they bear` then lets every gun fire; `cease fire` stops them all.
- **The broadside with the chasers out:** two chasers run out are not the broadside. Ordered to fire
  as they bear (or to engage) with only the chasers out, the first lieutenant has them fire and asks
  "Only the bow chasers are run out, sir. Shall I run out the starboard guns?", naming the side she
  would fight. Yes runs that broadside out, and it fires as it bears.
- **Which guns:** each class has its own. The Apollo shifts her two forecastle long 9-pounders to
  the bow and her two quarterdeck long 9s to the stern. The Thames shifts the foremost and
  aftermost pairs of her long 12s, the bow pair to the bridle ports on her main deck. The brig-sloop
  shifts her two long 6-pounders to the bow only. The French gun-brig has one long 6 forward. A
  carronade is never shifted, and the lugger and the chasse-marée have none.
- **How long:** at quarters and cleared for action, each gun is run in and hauled to its new port
  by its own crew, about 8 seconds for every hundredweight of gun (3½ minutes for a long 9, a
  little over 2 for a long 6), less for a well-drilled crew. Then it is loaded and run out there.
  The first lieutenant gives the whole time when you order it, the shift, the loading and the
  running out ("about four minutes, before they are loaded and run out"), and says "The bow chasers
  are run out, sir: two long 9-pounders" when they are ready.
- **Secured at their ports:** securing the guns houses the chasers where they stand. `run out the bow
  chasers` then runs them out there ("The bow chasers are at their ports, sir: run them out, aye
  aye"); run out already, "The bow chasers are there already, sir."
- **What they bear on:** it depends on where the gun stands.
  - A bow gun on an open deck (a forecastle, or a sloop's or brig's flush deck) fires through a port
    in the bulwark beside the head. It bears from a little across the stem to four points on its
    own bow.
  - A bridle port on a frigate's main deck bears about right ahead, 25 degrees either way.
  - A stern port bears right astern, 25 degrees either way.
  - A shifted gun no longer bears on the beam, and a broadside never includes it.
- **The sea:** in a heavy head sea (waves of about 2½ metres and more, coming from within five
  points of the bow) green water comes over the bow, and bow chasers on an open deck cannot be worked.
  A bridle port is kept shut in any sea of 2 metres or more. The first lieutenant says so once:
  "The sea's coming green over the bow, sir: the bow chasers can't be worked." Stern chasers are
  not stopped.
- **Beating the retreat** sends the chase guns back to their broadside ports, in the time a shift
  takes: "Beat the retreat, aye aye, sir. The chase guns go back to their ports: three minutes."
- **The enemy's chase guns:** a French captain chasing you shifts his bow chasers and fires at your
  rigging; fleeing, his stern chasers. He shifts them back when you come abeam.
- **Firing:** under `fire as they bear` a chase gun fires when it is ready, the chase lies in its
  arc and within reach. Pointing along the ship, it rises and falls with her pitch, not her roll.
  The gun captain fires as the bow (or stern) passes level for her hull, or as it rises for her
  rigging. Fired early or late, the pitch throws the shot high or low, as the roll does a
  broadside gun's. A shot fired into a chase from astern enters her stern and rakes her.
- **Not in the sham fight:** the Port Admiral's orders forbid it ("The Port Admiral's orders are
  that we fight with our broadsides, sir"), and at the other exercises of working up as well.
- **In the god view** a chase gun is drawn at the bow or the stern, its muzzle along the ship, with
  a ring while it is being shifted.

## The warning shot

One gun fired across a vessel's bows tells her to heave to. "Fire a warning shot at the Deux
Frères", "a shot across her bows", "put a shot across the Marie-Jeanne's bows" or "fire a shot
ahead of her"; with no vessel named ("another shot across her bows"), at the vessel last warned, else
the one the guns are laid on.

- **The gun.** The first lieutenant chooses a loaded gun whose training covers a point a cable
  ahead of her, allowing for her way while the shot flies: a long six before a carronade, the
  foremost first.
- **Not at quarters,** only the long sixes can fire one. One gun's crew casts it loose and fires
  it in about two minutes ("The long six will be cast loose and fired in two minutes.").
- **At quarters,** any loaded gun on her side; run out already, it fires at the next moment in
  the roll, otherwise within half a minute.
- **When no gun bears** ahead of her (she lies astern, or too far forward for the guns' 25° of
  training), he says so, naming her and where she lies: "No gun of ours will bear ahead of the
  Marie-Jeanne, sir: she is astern of us, five cables off. Put her on our beam, and a gun will bear." A warning
  shot ordered with no vessel named is for the last vessel warned, and he names her. Chasing her from astern, the bow chasers would bear: he says "Beat to quarters and
  shift the bow chasers forward, and they will" (at quarters already, only "Shift the bow chasers
  forward"). At quarters, "shift the bow chasers forward"
  ([chasers](commands.md)) brings them to the bow ports, and the warning shot is then theirs. A gun
  that stops bearing for two minutes while it waits is given up.
- **Under false colours** he asks to hoist your own first, as for any gun ([False
  colours](first-command.md#false-colours)).

The gun is heard five miles off, like any other, and it can hit her. In the first command a
merchant's master weighs it as a shot fallen near him; if he does not strike, the first
lieutenant says so a minute after the shot, if she has not struck by then: "Deux Frères stands on, sir:
the shot has not brought her to." A warning shot that falls too far from her for her master to mark
it is told too: "The shot fell wide of Deux Frères, sir: she stands on." Only shot laid on her is
said to have not brought her to; shot at an escort falling about her is not.

### The summons by hail

Within hail of a merchant, a cable, you may summon her instead of firing: `hail the Deux Frères and
order her to strike` (or "hail her to strike", "order the Deux Frères to strike her colours",
"summon her to strike"). The officer of the watch hails her ("Deux Frères ahoy! Strike your
colours!"), and some seconds later her master answers as he would a warning shot fallen near him:
a timid master strikes, an ordinary one may, a stubborn one will not. With your guns run out and
bearing on him he strikes for certain. If he does not, the officer of the watch says so: "The Deux
Frères makes no answer to our hail, sir." Either way he knows you for an enemy now.

- Beyond hail: "She's beyond hail, sir: we must close her first."
- An escort is a man-of-war, and strikes to your guns, not to a hail.
- Under colours not your own, the first lieutenant asks to hoist them first; yes hoists them and
  makes the hail.

## Firing at a mark

`npm start great-guns`, or "The great guns at a mark" in the level menu. Captain Broke of the
*Shannon* exercised his people by firing at a beef cask with a four-foot square of canvas on it,
three shot a gun at 300 to 400 yards, and his men "always cut it to pieces". The exercise is his,
and like his it is a trial of accuracy, not of speed: the orders say so, and that you are not bound
to fire all your rounds from one station.

- The cask lies moored a mile and a half off, with Apollo under topsails on a beam reach. Held on,
  her course passes it on her lee beam. The orders name it as the guns' target, and the Port Admiral
  allows four broadsides, counting the charge already in the guns: it issues filled cartridges for
  three round shot more for every gun of one broadside, 66 rounds, and the gun is loaded already.
  Clearing for action, the gunner draws the damp sea charges and loads fresh from the ship's own
  stores, and the first lieutenant tells you so: "That gives us four good broadsides from the
  allowance, sir, and I'd not trouble the Port Admiral with the particulars." Every gun of the
  broadside fires its four rounds: 88 in all.
- `beat to quarters`, then `bring to by the cask`: the master works her to her firing station and
  heaves to with the cask on her lee beam some 550 yards off. Hove to she drifts down on it at
  nearly a knot, so run the lee guns out on the way (`run out the starboard guns`, once cleared
  for action) and `fire as they bear` as soon as she lies to.
- The clock starts with the first gun fired at the cask ("First gun, sir. I have noted the time")
  and stops when the last shot has fallen. Only the first 88 shot fired at the cask count, the four
  broadsides of the orders. Both sides' guns hold a fresh charge once she is cleared, so firing both
  sides would give 110: the exercise ends at the fall of the 88th, and whatever is left in the guns
  is the ship's own. When the 88th is fired the first lieutenant says so: "That's the eighty-eight
  shot allowed fired, sir: no more will be counted." If the guns are still firing as they bear he
  adds "Shall I cease firing?", and `yes` ceases fire, so the rounds left are not thrown after the
  cask for nothing. The retreat is offered once they have ceased.
- The last cartridges go into the guns as they are loaded, so when the gunner reports "That's the
  last of the powder served out, sir: twenty-two guns have a round in them still", there is one
  more round to come from each gun that has fired. Keep firing as they bear and the exercise ends
  when the last of them falls. If the cask drifts out of every run-out gun's arc, the first
  lieutenant says so after a minute: "The cask no longer bears, sir: twenty-two guns have a round
  in them." If you would rather not fire them (the cask no longer bears, or she has drifted too
  close), `cease fire`, `secure the guns` or `beat the retreat`: the exercise ends
  there, and the tally says how many were left in the guns. Leaving them unfired costs nothing
  but the hits they might have made.
- When every gun run out on a side has fired its last round, the first lieutenant says so, and what
  the other side holds: "The larboard guns are out of powder, sir: each has fired its last round.
  The starboard guns have twenty-two rounds in them still." Short of the 88, bring the cask onto
  that side's beam to fire them, or give them up.
- **Close enough to be called effective.** Broke's people did not always sink the cask, "but the
  shot always went close enough to be called effective". Every shot that would have struck the hull
  of a frigate lying where the cask lies, broadside on to you, is counted so. Nothing marks her out
  on the water: lay for the canvas, and the shot that miss it narrowly count. A quarter of your
  rounds (22) close enough passes the exercise.
- **On the mark.** Each shot through the canvas or into the cask counts besides: 2 is creditable.
  To be highly creditable you must do as well as the master and the gunner do on one of their best
  days, and they do not say how many that is. Shot fired from nearer than 300 yards counts for
  nothing, though it is fired.
- **The time** does not grade: the exercise has an hour and a half, from the first gun to the last
  shot's fall. You need not fire all the rounds in one approach. Broke's distance was 300 to 400
  yards, and the nearer she is the more shot go home: hold your fire until she drifts within 400
  yards, `cease fire` as she comes to 300, and `bring to by the cask` again. From close under its
  lee the master stands off, comes round onto the reach a little short of the station and heaves to
  there once more, the cask on the lee beam: a quarter of an hour or more. Come down again, and again
  while the powder lasts. Fired so, the master's own gunners do far
  better than from his station, and reach par oftener than they miss it.
- The tally: "The last shot's fallen, sir: 88 rounds in 6 minutes 40 seconds, inside the 1½ hours
  allowed; 41 close enough to be called effective; 2 on the mark, 1 through the canvas and 1 in the
  cask." `course` and `status` show it as it goes ("the mark: 44 fired, 23 effective, 2 on it").

**Pointing.** Close aboard, where a misjudged range hardly moves the shot, what counts is how
closely each gun captain points his gun, and a well-drilled crew points closer: part of each shot's
spread is the gun's own (the ball loose in its bore), part his. For the same reason he takes little
of one shot's miss out of his laying close aboard, where that miss is mostly the shot's own
scatter, and much of it far off, where he may have misjudged the range by a hundred metres. In a
calm, three shot a gun at 350 yards, a raw crew puts about 6 of 66 on the mark, an average one 7 and
a crack one 9. In a seaway the roll throws more of them high or low.

## The sham fight

`npm start sham-fight`, or "The sham fight" in the level menu. In 1789 the fleet at Plymouth
fought a sham fight with blank powder before the King, each captain acting his damage by a script.
The Port Admiral's version puts an umpire aboard each ship, to rule on every shot by where it struck
and how fast it was going, so that what you do decides the result.

- HMS *Circe*, a Thames-class 32 with long 12-pounders and 24-pounder carronades, lies hove to two
  miles beyond a start line, to windward or to leeward by the day, cleared for action. As you cross
  the line she fills and comes on. Her captain is eager or careful by the day; he fights by coded
  rules, seeing your ship as she is. With `--live-captain` and keys, Jev decides for him instead,
  and Claude when Jev is unsure; while the game waits on Claude it says
  `[System alert: game paused, waiting for advanced AI decision-making]`. That mind is not yet
  calibrated against the game's own judges, so it may fight oddly.
- **How her captain fights.** Her people are raw, so she closes, whether her captain is eager or
  careful, to fight where even a raw crew can hardly miss. Close in she tries to cross your bow or
  stern and rake you; the master warns you ("The Circe looks to be on course to rake us, sir. If you
  intend to close with her, we'll just have to take it. If you want me to turn away from the fire, just
  say so."), and `turn away` puts your broadside to her. A ship
  that follows dead astern of her, keeping station on her beam while she keeps station on yours, is
  raked when she turns. Badly hurt (a fifth of her people out of action) with you hardly touched,
  she hauls off with you on her quarter, her guns still bearing: go after her, or the clock runs on.
  She keeps clear of the marks.
- **She is not the same captain twice.** Each game draws a new seed (shown as the game opens), and
  with it her captain's character: the range he likes, how soon he sees you standing to cross his
  bow or stern, how long he thinks, how firmly he keeps to a plan, how well he judges the range by
  eye, and how quick he is to act on a change. He judges the range as a captain does, by her look,
  and holds where he believes his range is, so it wanders, and he may stand too close or lie too far
  off for a while; he is slow to put his helm over when she has moved, and slow to change the range
  he means. Hauling off, if he cannot open the range under his fighting canvas he crowds sail to do
  it. In light airs, with under two knots of way, he does not turn for a rake and stands on for way
  before he tacks, unless you are close aboard. Now and then his hands bungle a tack, and a brig or a lugger hangs in stays and falls back on
  her old tack: minutes lost. He fights by the doctrine above about three times in four, and
  otherwise by another sound plan, keeping to it a while. Within the fight he learns: each time you
  stand to cross him he watches for it sooner, and raked once at an end he will not offer it you
  again for a while. His reflexes never vary: too close, he hauls off; given a raking chance, he
  takes it; raked, he turns his broadside to you. A trick that worked once may not work again.
  (`--seed N` plays the same game again, the same man included.)
- **After you say `turn away` to the master's raking warning,** he steers the turn for the minute, and
  then takes up the station or the chase again.
- The second lieutenant comes aft as the orders are read: a prime seaman drinking with the
  *Circe*'s people learned that they are lubbers to a man. It is true: her gunnery is raw. You
  should outsail and outgun her, so long as you do not close where even they can hardly miss.
- Each ship has ten rounds of blank a gun. The guns are pointed at her already. Clear for action
  (`beat to quarters`), cross the start, close her (`keep station on her lee beam, two cables
  off`), run out and `fire as they bear`.
- **The umpires.** Ours reports what he rules against us, and what he makes of our fire on her:
  "Umpire: I make it three shot through the Circe's side, sir. I rule seven of her people out of
  action." He gathers a broadside's strikes and reports them together.
  - A ball goes through only if it is fast enough for the oak at that place, and the slant it
    strikes at makes the oak thicker to it: 0.42 m at the Apollo's side, 0.38 m at the *Circe*'s,
    half as much again at the bow, an eighth at the bulwarks and the stern. Long guns pierce her
    close in; a carronade's slower ball, or one the sea has slowed, may lodge and do
    nothing, and the umpire says so. A ball that glances off is reported too.
  - A ball through her runs on along her deck, and the harm it does is by how far it runs there:
    two or three men out of action on average for a ball across her beam, about three and a half
    for one at 45 degrees, and three times as many as across her beam for one along her length
    from ahead or astern: "I make it two shot in at the Circe's stern, raking her fore and aft,
    sir." A ball must run level with the deck to sweep it; one fired upward into it from close
    below crosses it at a slant and does less. The men put out are those along its path, and every
    gun whose carriage lies in its way may be dismounted, one after another down her deck. It may
    wound a lower mast in its way, start a leak below the water, or shoot away the wheel.
  - In the rigging a ball holes the canvas by the size of its hole: a round shot's a small part of
    a course and a larger one of a topgallant, chain's six times as much. Holed canvas is weaker: in
    light airs it draws on, but in a breeze it splits under the wind's strain. Shot to rags, half
    its canvas gone, a sail is shot away and its sheets let fly.
    Through a mast's shrouds and stays it may cut a brace or sheet, which holds its yard until the
    boatswain's mates reeve it anew, five to ten minutes each in turn; or a stay, which leaves the
    mast at half its strength until a preventer is set up in its place, two to five minutes (four
    fifths of its strength then), and the stay is knotted, fifteen to thirty minutes more. A crack
    crew is at the short end, a raw one at the long; hove to, the work goes a fifth quicker. Under a press of sail in a fresh breeze such a
    mast may carry away, and while it stands unstayed the master asks to take in its topgallants. A
    ball wounds a mast, and enough of them shoot it away. With real damage (the first command) a
    topmast or lower mast shot away goes over the side, as one carried away by the wind does: the
    wreck drags along her lee side, slows her, pulls her head toward it and masks the guns it lies
    across, until the boatswain's party has cut it away, five minutes for a topmast and ten for a
    lower mast. The umpires' notional mast leaves no wreck. "Cut away the wreck" sends as many hands
    again, and it is clear in half the time left. "Save the wreck" (or "get the spars aboard") has the
    boatswain's party get it alongside and aboard in place of cutting it away: an hour for a topmast,
    an hour and a half for a lower mast or the bowsprit, the wreck dragging the while; then its spars
    are on the booms and its sails in the sail room as spares. In a sea of two metres or more a wreck
    left alongside pounds her side and stoves a plank by the waterline every four minutes, which the
    carpenter plugs as he plugs a shot hole.
  - Each shot has its work. Round shot is the hull's. Chain and bar do a quarter as much to a mast
    and three to four times as much to rigging, and hole a sail several times as much; in the hull
    they seldom go through a side. Grape and canister barely scratch a mast and cut rigging less
    often than chain; close in they put out the men in her tops; through her stern they sweep her
    deck; and passing just over her rail they strike her people on deck, whose heads and shoulders
    stand above it ("Our grape over the Circe's rail, sir.").
  - The *Circe*'s captain loads grape inside a cable and a half, round shot to rake you at any
    range, and otherwise round shot at your hull. If he is careful he goes by the French manual:
    chain at your rigging within two cables, and every gun fired as his side rises, so that a ball
    that misses your hull may take your rigging. Every gun of a broadside has the one kind of shot.
  - Winning the exchange, he goes in to a cable and a quarter to finish you with grape, whatever
    range he fought at before: when you are clearly the worse hurt, when your people have fallen
    lately at twice his rate, or when your fire has slackened by half while he hurts you. He
    holds to it while you are the worse hurt. Losing the exchange lately, or with a fifth of his
    own people out, he does not go in.
  - Once he has begun to rake you, or to bring his broadside to bear, he follows you round as you
    turn rather than think again. Passing you on the opposite course within reach, he keeps his
    broadside on you and comes round with you, rather than turning away for a station on your beam.
  - Run from him beyond his reach (hauling off to refit, say) and he follows. If he has gained less
    than a cable in ten minutes he crowds sail, royals and studding sails, to press you home; ten
    minutes more under it and no nearer, he gives it up, hauls his wind and lies to, putting right
    what he can, until you come within his reach again or half an hour has passed.
  - The rulings are carried out: thinned crews load slower, a dismounted gun stays silent, fewer
    sail-trimmers work the braces slower, and without the wheel she steers by relieving tackles
    (rigged in two minutes, the wheel repaired in ten).
  - A ship is ruled beaten with a third of her company out of action, or half the guns of one
    broadside dismounted, or her wheel and two sets of braces (fore, main or mizzen) gone at
    once. "The umpires rule the Circe beaten, sir. She has hauled down her colours: cease
    firing!" Our guns cease firing then, whatever the standing order was.
- **Judging.** The clock runs from the start line until she is ruled beaten, inside the time
  allowed. If we are ruled beaten, or both ships fire away all their blank, the exercise is lost.
  A lucky ball can lose it even for the better ship: a wheel shot away, braces cut, a mast gone.
  "If you want a rematch, the Admiralty will likely grant it": quit and start the sham fight
  again, and you meet her on another day, in another wind, under another captain (in working up,
  end the day: she is laid again tomorrow). The master's own fight, which sets par, can be lost
  the same way; it is then fought again, so par is always a winning time.
  The ships are not to close within half a cable: every closer approach is a foul, 15 minutes on
  your time. No guns are shifted to the bow or stern ports for chasing: the Port Admiral wants to
  see the ships fight with their broadsides, so neither ship can fire dead ahead or astern. Par is
  the master and first lieutenant's own fight on the same day, by the same coded tactics her
  captain uses (with the better guns and people they keep the range, outside her carronades,
  until she is clearly the worse hurt, then go in to finish her); a grade is lowered for losses
  half as many again as theirs, or for using half as much powder again. The master's remark as she strikes gives the time, the men and
  guns ruled out of action on both sides, and the rounds fired. `course` shows it all as it goes.
- `beat the retreat` afterwards lifts every ruling: the men marked with red lead come up again,
  and the guns, sails and spars are as they were.

## The powder

Every ship, ours and the enemy's, carries filled powder for 80 rounds of each gun aboard, and shot
of every kind (round, grape, chain) for as many. The shot is never counted; the powder is, and it
can run out. In an exercise the Port Admiral issues a day's allowance in its place: so many rounds a
gun, blank for a sham fight or filled cartridges for firing at a mark. Every gun loaded takes one
cartridge.

- The gunner reports when a quarter is left: "The gunner reports a quarter of the powder left, sir:
  eleven rounds of blank."
- And when it is gone: "The powder's all gone, sir: the gunner has no more filled cartridges." After
  that, guns ordered out are run out empty, and `load` is answered "We've no powder left, sir."
- `status` shows what is left: "blank powder for 11 rounds of 55". Her own magazine is shown once
  she is at quarters or has fired: "powder for 1404 rounds of 1440".
- With the powder gone, when every gun run out on a side has fired its last round, the first
  lieutenant says so: "The larboard guns are out of powder, sir: each has fired its last round. The
  starboard guns have twenty-two rounds in them still."
- Ask him at any time: `which guns are loaded?`, `are the larboard guns loaded?`, `how much powder
  have we left?`. `How are the guns manned?` puts their crews first: "Every pair of guns has its crew,
  sir." or "Two pairs of guns are without crews, sir." He answers for the side you name first, then the other, then the powder: "None of
  the larboard guns has a round in it, sir; all twenty-two starboard guns have. The gunner has no
  more powder to serve." In a real fight he says what is in the magazine: "The gunner has 1404
  rounds in the magazine." At the mark he adds how many of the 88 shot allowed have been fired. "The
  lee guns" and "the weather guns" are taken by the wind as it blows.

## Cleared for action first

The guns cannot be cast loose until the ship is at quarters and cleared for action:

- `beat to quarters` first. Clearing for action takes six minutes for this well-drilled company
  (see [Boarding the hoy](boarding.md)). It includes casting every gun loose from its sea lashings
  and drawing the stale charges: the guns stand cast loose and loaded, ports shut, when she is
  cleared.
- Before that the first lieutenant says "We're not at quarters, sir", or "We're not cleared for
  action yet, sir", with the minutes left.
- `beat the retreat` secures every gun of its own accord.

## Ports awash

The ship heels with the wind and rolls with the sea. A port on the low side comes nearer the water,
and if its sill goes under at the bottom of her roll it cannot be opened:

- "The starboard ports are under at every roll, sir: we cannot open them. Thirteen guns of the
  starboard battery are in."
- A gun already run out through a port that goes under is run in and the port shut. You are told
  once, when it begins.
- When the port is clear again, the gun is run out again of its own accord. In gusts this may happen
  many times: you are told that the guns are out when she has been steady for a minute and a half.

Apollo's upper-deck port sills stand seven and a half feet (2.3 m) above the water, so they go
under at about 21 degrees of heel and roll together: under a press of sail with the wind on the
beam in a fresh breeze, with a sea running. Fight under topsails, or shorten sail to bring her upright. A ship of
the line's lower-deck ports, lower still, were shut far more often. The quarterdeck and forecastle
guns stand higher and are seldom troubled.

## The officers at the guns

Cleared for action against a ship, the officers tell you what they see without being asked:

- The lieutenant of the main deck, as she comes into a battery's arc (25 degrees either side of the
  beam) within what the guns carry at full elevation: "Starboard guns bear, sir." If that side is
  not run out he says so, with the order that fires on her (a button under Alerts: "Our guns are not run out. (fire at the Sentinelle as they bear)"), and which side is: "The Circe bears to starboard, sir, and our guns are
  run out to larboard. (run out the starboard guns)" He says nothing while you fire as they bear on that side, for the guns say
  it, and nothing again until she has been out of the arc for a minute. When another ship comes to
  bear than the last he spoke of, he names her: "Larboard guns bear on the Furet, sir."
- The first lieutenant, by dead reckoning of both ships as they go: "The Circe will bear on our
  starboard side in two minutes, sir." He says it once for each time she comes, again only if the
  time changes in his words ("in a minute"), and not while we are turning, when a reckoning on our
  present head would be wrong. With the two ships circling he does not say it again of the same side
  until she has borne on the other, or a quarter of an hour has gone by.
- The lieutenant of the deck, when the heel keeps his guns from being laid on her: "We're firing
  over her, sir: with this heel the larboard guns won't depress enough to bear on her hull" (the
  weather side, close aboard), or "Our starboard guns are falling short, sir" (the lee side, far
  off). Once in five minutes for each side, and only when the heel is the cause: a gun that could
  not reach her even on an even keel is not the heel's fault, and he says nothing of it. With the
  deck within four degrees of level he does not name the heel: "she's at the edge of their reach, and
  they're laid as high as they'll go" (or, over her, "she's too close under the guns").
- The officer of the watch, of what can be seen of her: "The Circe's fore topsail is flying loose,
  sir: she has let fly the sheets" (the umpire has ruled it shot away), and "The Circe's fire is
  slackening, sir" (half the shot of the three minutes before, she bearing on you throughout).
- The master asks, as he does of the sail and the course: when she will cross your bow or stern
  within the minute and rake you, or rakes you now ("The Circe looks to be on course to rake us, sir. If you
  intend to close with her, we'll just have to take it. If you want me to turn away from the fire, just say
  so."). `turn away` or `yes` has him make the turn that brings her abeam; `hold on` or `no` keeps your course. **He
  asks this once for each ship in a fight.** If you hold on, or answer with an order of your own, he only says it when she
  rakes you ("The Circe is raking us across the stern, sir!"), not more than once in five minutes and then
  less often, and normal auto-pause does not stop for it (aggressive does). `turn away from the
  fire` still does it at any time while she rakes you. If you had him turn away from a course of your own, or lying to, he asks again the next time she comes to
  rake you, in fewer words ("Shall we alter course four points to starboard, sir?"). If you are closing a ship, keeping station on her or
  chasing her, he does not: your order takes the sloop back under the fire, and he tells you so ("If she rakes us again then,
  we'll have to take it, unless you give me a course."). When two of them rake you by turns, and turning from the one gives you to the
  other, he says that once ("Turn from her and the Vigilante has us again: we'll have to take it from the one or the other, unless
  you give me a course.") and asks no more about either in that fight. To be out of the fire for good, give him a course away from them. Once you have beaten the
  retreat and beaten to quarters again, it is a new fight, and he asks as at first.
- The master asks, too, when the heel keeps the guns of the side bearing on her from reaching her ("She's
  heeling too much for the starboard guns to reach the Circe, sir. Shall I shorten sail to
  double-reefed topsails?"). Answer `yes` or `no`, or give another order.
- **Turning away while the master has the ship.** While he is closing her
  or keeping station on her, `turn away` is a step within that order. He steers the turn for
  the minute and then takes up the order again: "Aye aye, sir: I'll steer NW for the minute, and
  then close Vigilante again. If she rakes us again then, we'll have to take it, unless you give me a
  course." With little way on her she is slow to come round, and he holds the turn till she is, four minutes at the
  most. If she was steering a course, or lying to, he turns "till she's past
  raking us", and keeps the enemy abeam while going back would have us raked again, for up to ten
  minutes. He offers no turn on to shoal water, and while he turns her from one enemy's rake he does not ask to
  turn from another's.
- **The master cannot tell whether she is ready to fire.** He goes by what shows from the deck: how she lies, that she is an enemy with
  guns, and that her people are at quarters. So he may warn you of a broadside that does not come.
- The first lieutenant asks when you fire as they bear at a vessel beyond the range at which most of
  your broadside does good work with the shot it holds, but still within reach of some gun, a minute after she lies a tenth beyond it, and
  again each ten minutes it holds: "The Vigilante is four cables off, sir, beyond our carronades' good
  work: they'll do little past three and a half cables. Shall we close her to three cables?" A sloop of
  carronades does good work to the carronades' range, not her long guns'; an enemy with long guns
  will lie off beyond it and hurt you while you hardly touch her. `yes` has the master keep station on
  her beam, on the side she lies, at the range he named.

- The first lieutenant, of the enemy's shot and aim, once it reaches you: "The Vigilante is firing chain
  at our rigging, sir", "Grape, sir: the Vigilante is sweeping our deck", "The Vigilante is firing
  high, at our masts and rigging, sir", and when she changes back, "The Vigilante is back to round
  shot at our hull, sir". He knows it as a man on deck would, from what arrives: chain and bar howl
  through the air and cut the rigging, grape comes in a rattle of small balls, and where her shot
  strikes or flies over shows her aim. So he says it after her first broadside of the new shot or aim
  reaches you, never when her captain orders it. A ball or two in the rigging is not a change: he goes
  by most of her last eight shot. Round shot at your hull is what every enemy fires first, and is
  not reported. He says each change once, and only within two minutes of it. At long range (four
  cables and more) her shot scatters, and he may take a high aim for the hull and change his mind.
  In the sham fight her powder is blank and nothing arrives, so he passes on the umpires' word by the
  same rule, after her first ruled broadside of the new shot or aim: "The umpires rule the Circe
  firing chain at our rigging, sir."

"Guns run out, sir" is said once for each order, not again as the guns run out after each round.

## What you see

- `status` names the guns once they are worked, what they hold, the standing order to fire and
  the powder: "At quarters, cleared for action; starboard guns run out, loaded with grape; larboard
  cast loose, loaded with double shot; firing as they bear at the Circe's rigging; the last broadside
  fell short; blank powder for 11 rounds of 55".
- In the god view (`--viz`), the "gun ports" layer marks each gun at its port: a dot when cast
  loose (filled if loaded, hollow if empty), a muzzle beyond the side when run out, a ring while its
  crew is at work or loading it, blue when its port is awash. The "fall of shot (table)" layer draws
  each shot of the last twenty seconds from its muzzle to where its gun captain expects it to graze:
  red as laid, amber when the heel left it short, violet when it flew over, faint for blank; once it
  has fallen, a thin line joins that to where it fell. The
  "shot in flight" layer draws each ball where it truly is, with a tail along its path, a blue ring
  where it grazed, a white ring where it sank, and a cross where it struck: red on her hull, amber
  through a sail, yellow on a mast. The Guns panel counts each side's guns by stage, what they are
  loaded with, how many are loading, ready and held in by the sea, the shot just fired, the shot in
  flight and what struck in the last ten seconds, the gun captains' estimates of the range (the
  middle error and the spread) and their line, how the last broadside fell, and the powder left. The chart of heel shows heel and roll together.
- At the mark, the god view draws the cask with its canvas across the way it faces, her firing
  station with a dashed line to the cask, and a ring 300 yards round it within which shot is not
  counted. A shot through the canvas is a white cross, one in the cask a red one. The trial panel
  counts the shot fired, those from too near, and those on the mark, through the canvas and in the
  cask.
