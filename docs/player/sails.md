[Player guide](README.md) › Sails

# Sails

In the game: `help sails`.

## Sail plans

You do not order sails one by one. You order a sail plan: a named set of sails that a captain
of the period would recognise. Type `sails` in the game to list them. In the order the game
lists them, roughly from storm canvas up to the most she can spread:

1. **bare poles**: no sail at all. For a storm, or to drift.
2. **storm staysails**: small, strong fore-and-aft sails, for a gale.
3. **close-reefed topsails**: the topsails reefed as small as they go.
4. **courses and close-reefed topsails**: the big lowest sails (the courses) as well, reefed.
5. **double-reefed topsails**: two reefs taken in the topsails, with the courses, the jib and
   the spanker (the fore-and-aft sail at the stern).
6. **double-reefed topsails and topgallants**: with the topgallants above them.
7. **reefed topsails**: one reef in the topsails, with the courses, jib and spanker.
8. **reefed topsails and topgallants**
9. **topsails**: the topsails full, with the jib and spanker but no courses: the working sail
   of a warship, easy to handle and quick to change.
10. **plain sail**: topsails, topgallants, courses, jib and spanker.
11. **all plain sail**: plain sail with the royals (the highest square sails) and the
    staysails.
12. **all sail**: everything, studding sails included.

A reef ties part of a sail up to its yard, making it smaller. "Reefed topsails" has one reef
in, "double-reefed" two, "close-reefed" all of them.

**A brig's balance reef.** A brig has no mizzen mast, so under close-reefed topsails (plans 3 and 4) a
brig-sloop or a gun-brig also sets her boom mainsail, the big fore-and-aft sail at the stern, with the
**balance reef** in it: a slanting reef that leaves only the strip along the gaff and the after edge,
about a quarter of the sail. It holds her head up to the wind, where she would otherwise fall off with
the wheel hard over. By name the sail takes three ordinary reefs and then this one: `reef the boom
mainsail`, a reef at a time.

Under that sail, without the courses and from force 6, a brig steered as close to the wind as she can
lie may come up too far and be caught head to wind. So the master sails her half a point fuller, and
says so: "I'll keep her half a point fuller under this canvas, sir: any closer and she may be taken
aback." Name a course closer than that and he steers it, with a warning: "She'll lie it, sir, but it's
close for this canvas: she may be taken aback." If she is, he boxes her off without waiting to be
told, turning her head back off the wind with the head yards aback, and takes up your order again.

## Orders

- `make sail topsails`, or simply `topsails`, `set topsails`, `shorten sail to topsails`.
- `make sail plain sail`, `set plain sail`, `make all plain sail`.
- `reef topsails` or `take a reef in the topsails`: reefed topsails.
- `make sail all sail`, or `set studding sails`, or `crowd sail`.
- `bare poles`, `take in all sail`, `hand all sail`.

## A plan is the master's to keep

A plan you name leaves the master the sails, with your plan as the most he may set: "Aye aye,
sir: topsails. All hands to shorten sail. I have the sails, sir." From then on he works the sails
under it as he does under "all she'll bear". As she alters course or the wind changes, he sets or
takes in the staysails, the spanker and the jibs for her point of sail, reefs when the wind rises,
and shakes the reefs out when it falls. He never sets more than your plan: under topsails no
course or topgallant goes up, and under fighting sail the courses stay hauled up and the
topgallants in. If she could carry more, he asks, as he would of a plan in your own hands.

Ordered to close a ship, keep station on her or keep a speed, he keeps to your plan as well. If
she cannot keep up under it, he says it is your plan that holds her, and what she would carry:
"Furet has the heels of us, sir, under fighting sail, as you ordered. She'd carry all sail."
Order more sail ("make all sail", "carry all the sail she'll bear") if you want her to close.

A sail you order by name stays yours: "Set the fore course, aye aye, sir. The fore course is
yours, sir; I keep the rest." He leaves it as you ordered it until you name a plan again or give
him the sails. Taking in a course, a topgallant, a royal or a studding sail is different: it
lowers the plan he keeps. So "haul up the courses" under plain sail leaves him the sails, under
plain sail without the courses. Hauling up the courses is a plan named even when the sails are
yours: "make fighting sail" or "up courses" gives him the sails under fighting sail.

With no plan named (at the start of a level, say) the sails are yours, and a sail you order by
name leaves them so. His own sail work on the ship, bringing her to an anchor or shortening sail
for a tow, ends any plan you named.

Asked "what are your intentions?", he says so: "carry what serves her, and no more than topsails".
Keeping station or a speed, he works the sails under your plan too
([Keeping station](station-keeping.md)).

## A step at a time

You can also order a step from the sail she carries, without naming a plan:

- `shorten sail` (or `take in sail`, `take in sails`, `reduce sail`, `shorten sail to slow us down`): one step
  less sail.
- `make more sail` (or `set more sail`): one step more.
- `take another reef` (or `take in a reef`): one more reef in the topsails, keeping the rest of
  the sail as it is where a plan allows.
- `shake out a reef`, or `shake out the reefs`: one reef fewer, taking nothing else in.

The officer names the plan the step comes to: `Aye aye, sir: reefed topsails and topgallants.
All hands to shorten sail.` A step is taken from the plan the hands are making if a change is
already in hand, so `shorten sail` twice in quick succession takes two steps.

Shortening sail follows the order a ship of war took in canvas as the wind rose, after
Beaufort's scale of 1806:

1. all sail
2. all plain sail (the studding sails in)
3. plain sail (the royals and staysails in)
4. reefed topsails and topgallants (a reef in the topsails)
5. reefed topsails (the topgallants handed)
6. double-reefed topsails
7. courses and close-reefed topsails
8. close-reefed topsails (the courses handed)
9. storm staysails
10. bare poles

`make more sail` climbs the same steps.

From sails that are not on this list (topsails alone, double-reefed topsails and topgallants, or
sails set by name that match no plan), a step works the topsails only, when they are set:

- `shorten sail` takes one reef in each topsail and leaves every other sail as it is: "Take a reef
  in the topsails, aye aye, sir." Under topsails, jib and spanker that gives single-reefed
  topsails with the same jib and spanker. (It used to go to the nearest smaller plan, which from
  topsails is close-reefed topsails: three reefs, with the headsails and spanker handed.)
- `make more sail` shakes one reef out of each topsail that has one: "Shake a reef out of the
  topsails, aye aye, sir."
- The reports when done: "Topsails reefed, sir." and "A reef shaken out of the topsails, sir."

When the topsails cannot give the step (no topsail set; close-reefed already, for shortening;
no reef in them, for making more), the step goes to the nearest plan by canvas, as before.
Shortening never sets a sail she does not have, and making more never takes one in. When there is
no step to take, the officer says so: `She has no sail left to shorten, sir.`

The master shakes out a single reef in the same way when he holds a speed for you, has no table
to choose a plan by, and finds her too slow ([Keeping station](station-keeping.md)). Too fast, he
is already holding every sail spilled, and a reef in a shivering topsail slows her little. There
he weighs a reef in the topsail that is drawing, a reef in every topsail, or the next plan down,
against bearing the excess ([Keeping station](station-keeping.md)).

Under the standing order to carry all she can, a step is taken from what the master has set,
and it ends the standing order.

Making or taking in sail takes the crew a few minutes. The officer reports when it is done:
`[08:04] She's under plain sail, sir.` See [Deck and aloft](#deck-and-aloft) for how the work
goes, and how soon a sail stops drawing.

## The standing order: carry all she can

`make all sail she can carry` (or "set all the sail she'll bear", "carry all she will bear",
"crack on") is a standing order to
the master. He sets the most sail she will bear for the wind and her point of sail, and keeps
shifting it himself as the wind changes or she alters course. He reports each change: studding
sails come in when the wind comes forward ("Taking in the studding sails, sir, now we're
close-hauled: they'll not draw with the wind forward."), even while the hands are still setting
them: he calls them in half a minute after she hauls her wind. He sets studding sails only once
the wind has kept abaft the beam for three minutes, not for a short board. It lasts until you
order a sail plan yourself, which he then keeps as the most he may set
([A plan is the master's to keep](#a-plan-is-the-masters-to-keep)).

## Too much sail, and too little

More sail means more speed until it is more than she can bear. Then she heels further, the
masts and yards are strained, and in a strong gust something can carry away (break and be
lost). The master watches the strain and will ask to shorten sail ("She's over-pressed, sir,
and I'm afraid of the spars.").

A course may go with the order: `make all sail she'll bear for course N`, or `plain sail, steering
NNE`, is both orders.

When he has the sails himself ("all the sail she'll bear") he does not ask. He leaves something in
hand for the gusts, and if a mast complains he takes sail in at once.

He also notices when she could carry more and is losing speed for it, and asks whether to make
more sail. See [Officers and their questions](officers.md).

## Studding sails

Studding sails (said "stuns'ls") are extra sails set on booms run out beyond the ends of the
yards, for light and moderate winds from astern. They draw only with the wind abaft the beam,
that is, coming from behind her side. With the wind forward of the beam they do no good and
strain the booms, and the master will propose taking them in.

## Deck and aloft

The work on a sail is done in two places, by different men at the same time.

- **On deck,** each sail's own hands let go its halyards and sheets and haul it up under its yard
  (clewing up), or sheet it home and hoist it again. Every deck job in an order goes on at once.
- **Aloft,** the topmen of each mast loose a furled sail before it can be set, furl a sail that
  has been clewed up, and tie in or shake out reefs. They do one sail at a time on each mast:
  from the top down when shortening sail, from the deck up when making it.

So a sail being taken in stops drawing within about 15 seconds, when it is spilled (its halyard
let go, its sheets started). It flogs until it is clewed up, within a minute, and then hangs in
folds "in its gear" until the topmen furl it. From all plain sail to storm staysails, every sail
stops drawing within 20 seconds, but stowing them all takes an average crew about ten minutes.
A well-drilled crew is quicker at all of it, and a gale slows everyone.

Making sail runs the other way. A sail in its gear is sheeted home and hoisted, and draws within
a minute. A furled sail must first be loosed aloft, so a topsail set from furled draws after
about two minutes. A reef is tied in with the sail clewed down, so the topsail gives no drive for
the four minutes or so the reef takes, and is hoisted again after.

While the hands are at it, `status` says what they are doing, after the orders: `crew: clewing
up the fore course, the main course; furling the fore topgallant`.

## Working sails by name

A sail plan changes every sail at once. You can also give orders for particular sails and leave
the rest as they are, or as the change already in hand will leave them. Name one sail ("the fore
topsail", "the main topgallant", "the mainsail" for the main course, "the foresail" for the fore
course, "the driver" for the spanker, and in a brig "the boom mainsail", which stands in the
spanker's place), or a kind of sail on every mast: the royals, topgallants, topsails, courses,
headsails (the jib), staysails, the spanker, or everything (every sail except the studding sails).

- `clew up the topgallants`: the sails are gathered up to their yards by their clews and left in
  their gear, not furled. A course is "hauled up", a staysail or the jib "hauled down", the
  spanker "brailed up"; all of these read. The sail stops drawing within 15 seconds and is
  clewed up within a minute, with no one going aloft. It can be set again within a minute.
- `furl the royals` (or `hand`, `stow`): clewed up if need be, then the topmen go aloft and stow
  the sail on its yard. Safe in any wind, but setting it again means loosing it aloft first.
- `set the courses` (or `sheet home the courses`): drawing again, from its gear within a minute,
  from furled after it has been loosed. A sail that is split stays split. `set the topsails`
  without anything else is still the plan "topsails"; say `sheet home the topsails` to set only
  them.
- `let fly the topgallant sheets` (or `let go the topsail halyards`): the sheets are let go and
  the sail spills its wind within 5 seconds, the fastest way to take the drive off. It then flogs
  until it is clewed up. In a strong wind that is the likeliest way to split a sail.
- `reef the fore topsail` (or `take a reef in the main topsail`): one reef in one sail, the
  others left drawing. `reef the topsails` still reefs all three as the plan "reefed topsails",
  and `take another reef` is still one more reef in every topsail.

The officer acknowledges in the words for the sail ("Haul up the courses, aye aye, sir.") and
reports when the work is done ("Courses hauled up, sir."). An order with nothing to do is
refused: "The royals are furled already, sir.", "The courses are not set, sir.", "The fore
topgallant is split, sir." A sail order for named sails replaces any sail plan or standing sail order
before it; its sails are worked from the sail plan as it stood or was coming to.

Why choose? Furled is safe and slow to set. In its gear, a sail is ready at once, but in a gale it
flogs (see below). Let fly is fastest of all and hardest on the canvas.

## Fighting sail

For action a ship of the period hauled up her courses and took in her topgallants, and fought
under topsails, jib and spanker. The courses are the lowest sails, so the guns' flash and burning
wads can set them alight. They also hide the view from the quarterdeck, and want men at the
braces who are needed at the guns.

- `haul up the courses and take in the topgallants`: the order as it was given. `up courses` and
  `clew up the courses` say the same of the courses alone.
- `make fighting sail`, `fighting tops` or `battle sails`: these are taken as that order. The
  first time in a game the master says what the sea calls it ("For action we haul up the courses
  and take in the topgallants, sir").
- `let fall the courses` (or `let fall the foresail`, `haul aboard the tacks`): the courses set
  again, from their gear within a minute. You might do this to catch a ship that runs, to win the
  weather gauge, or in light airs.

**The master offers it.** He asks when all of these hold:
- she is at quarters with her courses set;
- an armed enemy man-of-war is within a mile and closing;
- the wind is above light airs;
- you are not chasing a ship that runs from you, nor working for the weather gauge.

He asks "Shall I haul up the courses and take in the topgallants?" once in a fight, whatever the
answer, and says how near she is: within a mile, within half a mile, or close aboard (inside about
two cables). A brig's one course is named as one ("Shall I haul up the fore course...?"), and the
answer and the report say the topgallants are taken in ("Fore course hauled up and the topgallants
taken in, sir."). It stops the clock under normal auto-pause. If you leave the question unanswered (you
resume the clock without a word, or auto-pause is off) for two minutes, and the enemy is still
closing and inside half a mile, he does it himself and says so: "I've hauled up the courses, sir,
as she's closing."

**Keeping station with fighting sail.** Keeping station on an enemy at quarters with the courses
hauled up, the master keeps her pace by the topsails, spilling them as he must. He sets no course,
topgallant or studding sail to do it, so a faster enemy may draw away; let fall the courses
(`let fall the courses`) if you want her speed back, and he goes back to his usual table. A brig hauls up only her fore course,
because her main lower sail is the boom mainsail. If you let the courses fall in action he obeys,
and says he would have them up again before she fires.

**A course afire.** Each gun fired may set alight a course that is set, in her own ship or in a
ship within musket shot (about a cable). The chance is small for one gun, but adds up over a close
fight: about one fight in five fought under courses sees one burn. The sail is lost. Men are taken
from the sails to fight the fire aloft, and go back when it is out. A fire too big for them comes
down on deck, and is fought there like any other fire. When our people can make out another ship's
sails, the officer of the watch tells her course afire ("The Vigilante's fore course is afire, sir!"),
and then its going out or its coming down on her deck, if they see it. The French take the same risk, and haul up
their courses within a mile as you do; a lugger keeps her lugs.

**The sails wetted.** Clearing for action, the sail trimmers hoist buckets to the tops and wet the
sails. Wet, a course is about a quarter as likely to take fire (an estimate). The canvas dries in
about forty minutes, so while she stays at quarters they wet it again every half hour, and the
second lieutenant says so ("The sails are wetted again, sir."). `wet the sails` (or `wet down the
canvas`, `get water on the sails`) has it done at once, at quarters or not. The French wet theirs
by the same routine. For now every ship keeps this routine; a poorly run ship that lets it slip
unless ordered is on the roadmap.

## Furled, in its gear, or split

A sail can be furled (stowed on its yard), set, or in its gear (clewed up but not stowed). When
she heaves to, the courses are spilled, then hauled up into their gear and left there while she
lies to. A sail plan ordered while she lies to ("make all plain sail") is set without them, and the
courses with the rest when a course fills her away.

A sail can also split: torn by the wind or by shot, it draws no more until a new sail is bent in
its place (below, "Spare sails"). The officer of the watch reports it at once ("The main topsail
has split, sir!"), the game stops, and the Port Admiral's letter notes it. The next sail order
furls what is left of it.

Canvas splits in two ways:

- **Pressed too hard.** Drawing canvas is rated with its spar. Carry more sail than the wind
  allows and, in a gust, a sail is likely to split before its spar carries away. That often
  saves the spar.
- **Flogging.** Canvas that is out but not drawing shakes, and in a strong wind it can shake
  itself to pieces. The light sails (royals, topgallants, staysails and the jib) are the first to
  go. As a guide, at the height of the sail:
  - let fly, its sheets let go: light canvas is safe to about 22 knots of wind, the topsails,
    courses and spanker to about 28. A lugger's big lugs are stout canvas like a topsail, a boat's lugs are light;
  - shivering, or spilled while it is being clewed up: about 5 knots more;
  - hanging in its gear, clewed up: about 17 knots more. Canvas clewed up in a squall at force 5
    or 6 is safe as long as you like, even going to windward; left hanging into a gale, it blows
    loose in time.

  Flogging canvas above its limit also jerks at its spar and strains it.

  The master watches for this. A minute after he sees canvas shivering or in its gear in a wind
  that will split it (now, or at the top of the present force), he asks to fill it or furl it.
  See [Officers](officers.md).

`sails` lists the plans, then any canvas in its gear, let fly or split:

```
In their gear: fore course, main course.
Split: main topgallant.
```

## Spare sails

A King's ship carried two suits of sails: one bent to the yards and stays, and one spare in the
sail room on the orlop deck. So the sail room holds one spare of every sail, except the royals
and studding sails, which have none. The storm canvas is a third suit (below).

```
bend a new fore topsail       the spare roused up and bent ("shift the fore topsail",
                              "send up a new main topsail", "replace the jib")
bend new sails                every split sail that has a spare
get the spare topsails up     the topsails' spares roused up into the tops before action
strike the spare topsails below   struck down into the sail room again ("send the spare
                              topsails down", "strike the spares down into the sail room")
bend the storm canvas         storm sails bent in place of the staysails and spanker
bend the ordinary canvas again   ("shift back to the ordinary canvas") when the gale is over
```

A holed sail stays bent and drawing what it can until it splits, as in the period: the master never
shifts it himself. Named in an order ("bend a new fore topsail") it is shifted for its spare.

Before an action a careful captain had the spare topsails got up from the sail room into the tops,
ready to bend. `get the spare topsails up` ("rouse up the spare topsails") does it: hands off the
sail trimmers at quarters (six for each topsail), or the watch, about seven minutes for an average
crew. A topsail shot through afterwards is shifted without waiting for its spare to come up. When you
beat to quarters with an enemy in sight and more than a mile off, the first lieutenant offers it once; if they are up already,
got up before the drum beat, he does not.

When the action is over they go back below, out of the weather. After you beat the retreat with
spares still in the tops, the first lieutenant offers once to strike them down into the sail room,
when things have settled: ten minutes or more after the retreat, every gun secured, no boat of yours
away taking possession of a prize, and no vessel struck to you and not yet taken.
`strike the spare topsails below` does it at any time: a party of the watch (off the sail trimmers
at quarters), in about the time they took to get up, and he says when the last is below. A spare on
its way up comes back down in the time it has been going. Ordered at quarters with an enemy in sight,
he says they will be wanted aloft if a topsail is shot away, and asks whether you want it done all
the same.

Bending a new sail takes three pieces of work. The watch on deck rouses the spare up from the
sail room while the topmen of its mast unbend the split sail and send it down. Then the topmen
sway up the new sail and bend it to the yard (or to its stay, gaff or boom). The topmen of one
mast bend one sail at a time; the other masts' topmen work at the same time. For an average
crew in a moderate breeze, a topsail takes about seventeen minutes, a course nearer half an hour, a
jib or staysail about thirteen, a topgallant sail about nine. A crack crew does it in half the time
(a topsail in about eight minutes); a raw crew takes nearly twice as long. A strong wind slows the
work. Hove to or lying still, the work aloft goes a fifth quicker, because the yard is steady.
If the sail was drawing when it split, or the sail plan wants it, it is set once it is bent.

Who decides:

- With the sails the master's ("make all sail she can carry", keeping a speed or a station) and
  the ship not at quarters, he has a split sail shifted himself and tells you.
- With the sails yours, or at quarters, he asks first ("The main course's split, sir, and there's
  a spare in the sail room. Shall I have it bent?"). At quarters the topmen and hands at the
  tackle come off the sail trimmers: twelve men for a topsail, sixteen for a course, fewer for
  the lighter sails. Fewer trimmers make all sail work slower until they go back.

**Storm canvas.** A ship carried one suit of storm sails of the stoutest canvas, bent in a gale in
place of the ordinary sails on the same stays and gaff. In a ship: the fore and main storm staysails
in place of the fore topmast staysail and the main staysail, and the storm mizzen in place of the
spanker. In a brig: a storm jib, the fore storm staysail and a main trysail in place of the boom
mainsail. Luggers and boats have none; they reef. A storm sail spreads about three fifths of the
ordinary staysail's canvas (the trysail and storm mizzen under half the spanker's) and hardly ever
splits. `bend the storm canvas` shifts all three, each by the topmen of its mast in the time a new
sail takes; the ordinary canvas goes back in the sail room. The "storm staysails" sail plan then
sets the storm sails. In a whole gale (force 10) the master asks "Shall I bend the storm canvas?",
and when it has taken off to a strong breeze (force 6), whether to bend the ordinary canvas again.

The sailmaker repairs the split sail once it is sent down, and it goes back in the sail room as
the spare: some hours for a topsail, a day's work for a course. A sail carried away with its yard
cannot be replaced at sea.

## Balance when damaged aloft

A ship's sails forward turn her head away from the wind, and her sails aft turn it towards it.
Lose sails at one end, and the helm has to hold her against the others. With her boom mainsail
or spanker gone she carries lee helm and falls off; with her head sails gone she gripes up into
the wind. Too much helm and she will not keep her course at all.

Helm costs her way. A rudder put over drags against the water as it turns her: little with a few
degrees of helm, a good deal hard over. A ship that must carry hard helm to hold her course is
slowed by it, and slowed she answers her helm less, so she needs more. The rudder turns her more
the further it is put over, up to about 35 degrees; past that it stalls. The helmsman does not
chase every yaw the sea gives her head: small corrections he makes slowly, a large one at once.

Pitching costs her drive. Head to a sea she pitches, and her masts swing fore and aft, shaking
some of the wind out of her sails: a few percent in a moderate head sea, at most about one part in
twelve. With the sea on the beam or abaft she loses nothing by it. She pitches at the period she
meets the waves: faster when beating into the sea, slower running before it, which the bow and
stern chasers feel when they are laid.

Damaged aloft, the master keeps her in balance with the sails, as the period's seamanship books
direct: if she carries hard helm for a minute, or is flying up into the wind, he takes in sail on
the side that overpowers her, one sail at a time, the farthest from her middle first. Forward that
is the flying jib, then the jib, then the fore topmast staysail, then the fore royal and
topgallant. Aft it is a reef in the spanker or boom mainsail, then the spanker itself; brailed up
at once if she is flying up. Where he can he first sets a whole staysail or jib on the other side
in place of the one lost. With the sails his he does it and tells you ("She's carrying a deal of
lee helm with the main course and boom mainsail gone, sir, and will not keep her course: I'm
hauling down the flying jib."). With the sails yours he asks. When the damage changes, for
instance a new sail bent, he sets again what he took in.

## Shivering a sail

To slow her without taking sail in, shiver a sail: the yards are braced round until the sail
lies edge-on to the wind, so it flaps ("shivers") and draws nothing. Fill it, and the yards are
braced back until it draws again. Bracing a topsail yard round takes about ten seconds, and the
sail draws less and less as it comes; the spanker's sheet is let go, and it spills at once. Then
the ship herself takes a minute or two to lose or gather the way. Taking in sail takes the hands
minutes; shivering takes seconds, which is why it is the way to match another vessel's speed
when ranging up alongside her.

- `shiver the main topsail`: also the fore and mizzen topsails, and the spanker. A topsail is
  shivered with its mast's other square sails, because they are braced together.
- `shiver the topsails`: all three at a word, each that is not shivering already. `fill the
  topsails` fills them again.
- `fill the main topsail` draws again; `fill the sails` fills every sail shivered or spilled.
- `spill the sails` (or `spill everything`): every sail spills its wind at once and stays set,
  ready to draw again with `fill the sails`. It stops her quickly when you have not yet decided
  what sail to carry. Before the wind, braced yards cannot spill the square sails, so those are
  clewed up into their gear instead; `fill the sails` sets them again.

"Spill the sails and set topsails" (or "spill everything but the topsails") is simply the plan
topsails: every sail taken in begins by being spilled.

As a guide, in force 4 on a reach under topsails she makes about 6 knots. With the main topsail
shivered, about 5; with all three topsails shivered, about 4; with the spanker shivered as well,
about 3½. Shivering is refused while she is going about or hove to, because the yards are
braced for that.

## Laying her aback

A square sail is aback when its yard is braced round until the wind strikes its forward side.
It then pushes the ship astern. This was the square-rigged ship's brake: it takes her way off in
about half the time that spilling the sails does.

- `lay all aback` (or `all aback`, `stop her`, `stop the ship`, `back all sails`): the quick
  stop. The main and mizzen topsails are laid aback and every other sail is spilled. Close-hauled
  under topsails in a moderate breeze she is under two knots in about forty seconds, where
  spilling takes eighty. When her way is off (under half a knot) the backed yards are brought to
  shivering, so that every sail is left spilled and she neither goes ahead nor astern, and you
  are told: "The way is off her, sir: every sail spilled." She then drifts. `fill the sails`
  gets her under way again, and sets again anything that was taken in for the stop. To stop and
  lie to under control, `heave to` instead (see [Orders](orders.md)).
- With the wind abaft the beam no yard will lie aback, because the yards cannot be braced far
  enough round. That is so for one yard (`back the main topsail`) as for all of them. No yard is
  braced, and the master says what would serve: "Nothing will lie aback with the wind abaft the
  beam, sir: to check her way we must shorten sail, or come to the wind. Shall I round to?" Yes
  heaves her to, which brings her up to the wind and stops her. Or take in sail yourself
  (`shorten sail`, `make sail topsails`), or steer nearer the wind and give the order again.
- `back the main topsail` backs one mast's yards, to slow her while the rest draw. Several
  masts can be backed at a word: `back the main and mizzen topsails`. `back the topsails` means
  those two, the after yards; the fore topsail is backed by name. `back the main yard` and `back
  the mainsail` mean the main topsail aback with the mainsail hauled up, as the period meant by
  them. The mast's course is always hauled up when its yards are backed. `fill the main
  topsail`, or `fill the sails`, draws again.

**The risk.** A mast is stayed to bear a load from astern. Against a sail pressing it from
ahead it has only its forward stays, and it is weaker: the topgallant masts most, the topmasts
less. The master allows for it:

- Where the sails above the topsail would put a mast over its limit aback, he takes them in
  first, spilling everything meanwhile, and asks: "The topgallant masts will not stand it aback
  in this, sir. Shall I take in the topgallants first?" Say yes, or nothing, and the yards are
  backed when the sails are in (most of a minute). Say no and they are backed at once ("Aback at
  once, aye aye, sir."), at the masts' risk. Under all plain sail with the royal set this
  happens even in a moderate breeze; under topsails alone it does not happen below a strong
  breeze.
- Where the topmast would not stand even its topsail aback, he shivers the yards and asks
  "Shall I shiver them instead?"
- `lay all aback at once` and `back the main topsail at once` tell him not to wait.
- With a vessel or a mark close ahead (she would touch it within a minute and a half) he does
  not wait of himself, and says so: "No time to shorten sail, sir: all aback as she is!"

How long an overloaded mast stands depends on how far over its limit it is: a tenth over, about
ten minutes; a third over, about a minute; half as much again, some twenty seconds.

If she is left with yards aback she gathers sternway. At half a knot astern the helm is put
amidships and you are told (see [Orders](orders.md)).

## Sweeps

A brig-sloop, a gun-brig or a lugger carries **sweeps**: long, heavy oars worked by several men
each, through small ports low in her side between the gunports. In a calm the sails do nothing,
and the rudder does nothing either, because no water passes it. The sweeps are then the only way
to move her or to turn her. The period's brigs swept for hours in a chase, and closed an enemy by
them in a calm: the *Seagull* did so in 1808 to bring her carronades within range of a Danish brig's
long guns, and was lost when her sweeps were shot away.

- **"Out sweeps"** ("man the sweeps", "sweep her"): every sweep manned. The Pelican's 16 sweeps
  take four minutes to get out and 48 men, and give her 2 knots in a flat calm. The master says
  "Sweeps out and manned, sir" when they are pulling.
- **"Ready the sweeps"** ("get the sweeps ready", "clear away the sweeps"): cast loose and laid along by their ports, which is three
  of the four minutes. The men stay at their stations. It can be done under sail, whatever her speed, and "out sweeps" then takes
  a minute. "Secure the sweeps" undoes it. Ordered out before they are ready, they carry on from where they are.
- **"How are the sweeps?"** ("what are the sweeps doing?", "what can we do with the sweeps?"): the master says how they stand, how
  fast she would go under them, and what they can be told to do.
- **"Man half the sweeps"**: every other sweep on each side, so she still goes straight. Half the
  men give about 0.7 of the speed.
- **"Sweeps only"** ("under the sweeps"): the sweeps out, and what sail she has taken in.
- **A speed.** With no sail set and the sweeps out, "make one knot" has the men pull for that and no harder. If you ask
  for more than they can give, the master says what they can. He makes no sail for it. The slate has a line for the sweeps, with the speed you ordered
  and the most they will do.
- **"Lay in the sweeps"** ("in sweeps", "rest the men at the sweeps"): in after two minutes, and
  the men go back to their stations.
- **"Relieve the men at the sweeps"** ("fresh hands to the sweeps"): fresh men in their place.

**Moved by the sweeps.** With no sail set, and the sweeps out or going out, she is rowed and not sailed. No order to move her then
makes sail, tacks or wears.

- **A distance.** "Proceed 100 yards", "move ahead a cable", "go ahead 50 fathoms": they pull her that far, back water, and stop her
  there. If she has too much way on her to be stopped in the distance, the master says how far she will run.
- **A turn.** "Turn her around" turns her end for end where she lies, one side pulling and the other backing. So does any course: "north".
  From one knot in nine knots of wind she is round in about five minutes, and forty yards from where she began. Near
  ground he takes her round on the side with the deeper water.
- **Stopping.** "Stop her", "hold water", "take the way off her": the men back water till the way is off her, and lie on their oars.
- **Lying on their oars.** Stopped, or hove to, they hold her where she is until you order a course, a distance or a speed.

**Not out yet.** With no sail set and the sweeps *made ready*, a course, a distance or a turn gets them out by itself: "I'll get the sweeps out for
it, sir." With them laid in, no way on her and the ground close, he asks whether to get them out for it, and makes no sail unasked.

With sail set, or the sweeps in, say the sweeps by name: "use the sweeps to move us forward 100 yards", "have the sweeps turn us around".
They are got out for it, and the sail comes off her.

**Turning.** With the sweeps out, the helm still says where she is to head. The men on one side
pull and those on the other back their sweeps, and she turns on the spot: a quarter of the compass
in about three minutes. It serves at anchor too: with the sweeps manned, "steer north"
turns her head to north and holds it there, so that she is pointing the way you mean to go when the
anchor comes up. A wind makes it slower, and may keep her a little short of the course until then.

**Light air.** The sweeps help in a light air and do nothing once the sails draw: a blade pushes
only while it moves aft faster than she moves ahead, and past 4 knots it does not. The master will
not get them out then ("She's going faster than we could pull her, sir"), nor in a sea of a metre
and a half ("We'll not pull her in this sea, sir").

**The men, and the guns.** Out of action the watch rows. At quarters the men come from the hands
to spare first and then from the gun crews, whole crews, the aftmost first (one crew works each
pair of guns, larboard and starboard), and the first lieutenant says what that leaves: "The after
guns' crews are at the sweeps, sir. That leaves the four aftermost pairs of guns without crews."
Half the sweeps leave fewer.

**Tiring.** After an hour at the sweeps the men tire, and she slows by about an eighth. Relieve
them, or lay the sweeps in: a quarter of an hour's spell rests them. At quarters the fresh men come
from guns still manned, and men back at their guns from the sweeps load a tenth slower for half an
hour.

**The officers offer them.** Becalmed, with an order that means her to move and no way on her, the
master asks: "She'll not answer her helm in this, sir. Shall I get the sweeps out?" Once a breeze
fills the sails and she makes 3 knots: "The sails are doing the work now, sir. Shall I lay in the
sweeps?" At quarters in a calm, with an enemy whose broadside at that range outweighs ours (her
long guns reaching where our carronades do not), the first lieutenant asks whether to sweep down
on her, at the cost of the after guns' crews. After an hour at the sweeps he asks to relieve the
men. "Yes" gives the order; "no" leaves it, and he will raise it again if it still matters.

**No wind's eye.** In a calm the wind is too light to fill a sail, so there is nothing to keep out
of: the master steers straight for where he is going, and never tacks or wears her to get there.
Hove to, the men at the sweeps lie on their oars. A calm is also no time to expect "taken aback":
the master does not report it with no wind to back a sail. The status says she is becalmed, and
the officer of the watch says nothing of the vane wandering until a breeze comes.

**Sweeps shot away.** In action a ball striking her side while the sweeps are out may break one,
about one ball in eight with every sweep out (fewer with half). It pulls no more, and its men go
back to their stations. The first lieutenant tells it: "They've shot away three of the sweeps,
sir." With every one gone ("We've no sweeps left, sir") she can neither move nor turn in a calm,
which is how the *Seagull* was lost.

**The French sweep too.** The *Vigilante* and the *Furet* carry sweeps, and their captains get them
out in a calm when they are fighting, to go where their plans take them: holding the range their
long guns like, or coming onto your quarter. They pay the same price in men at the guns, and lay
them in when a breeze fills their sails.

**To try them:** `npm start first-command -- --calm` plays the first command in a flat calm all day
([The first command](first-command.md)).

## The sail drill

`npm start sail-drill` puts her full and by under all plain sail in a moderate breeze (force 4)
from the north. It holds for ten minutes, then rises steadily to a near gale (force 7) over the
next fifty, so each way of working the sails can be tried in the wind it is meant for:

1. In force 4, `spill the sails` and watch her lose way with nothing taken in; `fill the sails`
   and she gathers way again. `clew up the courses`, then `set the courses`: hauled up and
   sheeted home again in a minute each, nobody aloft.
2. `storm staysails`, and halfway through the furling, `plain sail`: what is still in its gear is
   sheeted home at once, and what is furled is loosed first. Nothing done is done twice.
3. As it freshens, shorten sail. In force 6, `clew up the topgallants`: in their gear they are
   safe in this wind. In force 7 they are not, and the master will ask to furl them.
4. In force 7, `let fly the topgallant sheets`, as for a squall: the drive is off in seconds, and
   the canvas may not survive.
5. `shiver the main topsail` in force 7, and when the master asks to fill it, say `no`.

Next: [Time and pausing](time.md).
