[Player guide](README.md) › The week before the pickup

# The week before the pickup

After the passengers are landed at the cove, the ship has six days before she goes back to take them
off. The week is those six days. It is played as three choices, each of two days' work, and not sailed hour by hour.

Start it with `npm start the-week` (it is not in the level menu yet). Each week is drawn from its seed:
its weather, and what lies in the harbours. Without `--seed` a new one is drawn and printed.

### With royalist soldiers aboard

`npm start the-week -- --royalists 100` begins the week as it is after a night on which you brought royalist soldiers off
a beach: any number up to 120, which is as many as were waiting there. This is a trial of the rules, and your career has none of
it yet. Their officer is M. de Kergoat, a Breton gentleman, who sits at your council.

- **They go in with your landing parties.** The boats hold seventy: twenty of your own, and as many as fifty of them. If they are few, more
  of your own go, to make fifty in all. Any more than fifty stay in the ship, and are there for the next raid.
- **Up to fifty, the more of them there are, the likelier a raid is to succeed.** They are more men at the wall, they know the lanes in the
  dark, and they can answer a sentry in French. With fifty or more, your officers may even propose Fort-la-Latte.
- **A raid costs about as many men with them as without them,** five killed and fifteen wounded, more or less: a quiet one costs fewer, and a party
  that is beaten off loses more. But it is they who pay for it. While there are twenty of them in the party, nine in ten of those hit are theirs. With
  fewer than twenty it is half and half, and when they are gone every loss is your own.
- **Nobody comes in the place of those who are lost.** The evening's report tells their losses and yours apart. The wounded go to the
  surgeon, and mend in the offing after yours do. The dead are brought off and buried at sea, unless the party was driven off or had too many to carry.
- **You may run out of people.** With too few of your own left on their feet to land a party and work the ship, there is no raid to be had, and the
  first lieutenant says so.

After the pilot's channel, the coast is warned before the week begins if the ship was [on the sand there when the day broke](landing.md#shut-in-over-low-water). For a week by itself, add `--alarmed`. Every battery then has a double guard all week.
A raid is two fifths less likely to succeed, and has twice the killed and wounded. Your officers will still propose one, and one of them will speak against it.

## Three choices

It takes her two days to get to a place, do anything there, and get clear of it again. So you choose three times, on the first, the third and the
fifth mornings, and each choice is two days' work.

- **What you order is done on the first of the two days that allows it.** If the place is near and the wind is right, that is today, and the next day passes at sea.
- **If it cannot be today, it is done tomorrow.** A place may be too far off to reach before dark, or there may be too much sea for a boat to land. She stands for it out of sight, all day and all night,
  and is off it at daylight. You need not order this: the chart says beside the thing *Off it at daylight tomorrow*, or that it waits for the sea to go down.
- **If neither day allows it, the choice is spent,** and the first lieutenant tells you why. The master can tell you only of this morning's wind. He does not know tomorrow's.
- **How a raid is to be done is settled on the day that it is done.** When that is the second day, the morning opens with that question and no other. You may still call it off, and then the choice is spent.
- **When you look into a harbour, you may try for what you find.** The next morning the first lieutenant asks whether you will. If you let her be, she is still on the chart for your next choice.
- **What passes on the day between is told to you** with the evening's report. Nothing is asked of you.

After the last choice she goes back to the cove. In a career the week has five, six or seven days, by the night on which your passengers were landed. The last choice has the one day of a
week of five, and three days in a week of seven.

A week that was begun before this rule, and is kept in a career, goes on with a choice each morning until it ends.

## Each morning that you choose

At eight o'clock the master gives you the wind, and the first lieutenant gives you the ship and the
news. On the first morning he also says what each kind of work is for. Then he asks for your orders,
and the chart of the bay is laid on the table.

The chart has six places on it, numbered from west to east: Bréhat, Saint-Quay, Saint-Brieuc, Erquy, Fréhel and
Saint-Cast. For each it gives how far it lies from the cove and which way, the master's hours to it in this
morning's wind, the lookout post, battery and harbours the chart prints there, and the last thing you have
learned of it, with the day.

- **Type a place's number or its name** (`4`, or `erquy`) to see all that is known there and the few things that
  may be done there, numbered. Type the number of the thing. `back` lays the whole chart out again.
- **Or give the choice outright:** `raid erquy`, `look into binic`, `show her off bréhat`, `lie in the offing`.
- **Or use the chart itself.** The page you play on opens it each morning, and takes you on deck or to the officers' council when
  the day calls for it. (Playing at the terminal alone, open the address the game prints.) *In words*, in its corner, gives you the same morning in words. It is the whole bay on one sheet, with the ship, the cove and the six places where they lie. Press a place, on the chart or in the
  list beside it, to see what is known there; press a thing to do, and the game takes it as if you had typed it. What you
  have learned is pencilled on the sheet: what lay in a harbour and on which day, a battery blown up struck through,
  and in red where the ship has been. You may go from the page to the terminal and back as you like: each follows the other.

- **Or call the officers to council** (type `council`, or its number, or press it on the page): see below.

## The officers' council

You may call your officers to breakfast on any morning that you have a choice to make, once, and you need never do it. It takes two to four minutes. If
you play from the chart's page, it is a scene with pictures, and you come back to the chart when it ends; in the terminal it is told in words. (The pictures are
not painted yet. In their place are cards that say what each will show.) `leave` breaks it off at any moment, and nothing is lost by that.

Five of you sit round a table made for two: Mr Ashby, the first lieutenant; Mr Penhallow, the master; Mr Lisle, the second
lieutenant; Renouf, if you shipped him as pilot at Jersey; and Mr Rennie, the surgeon, when he has wounded to speak for.

- **Each says what he knows,** with where he had it: what the ship has seen, what the chart gives, what a fisherman told. What they
  were told may be false, and they do not know it. The source and the day are given so that you can weigh it. A false story never costs you more
  than a day or a harder approach.
- **Ask about any place,** and then ask any man at the table what he thinks of it.
- **Ask what they would have you do.** Two or three plans are put to you, each by the man who believes in it, and
  somebody objects. They do not want the same things: the first lieutenant wants noise a long way from the cove, the second lieutenant wants a fight,
  and the master wants his ship back.
- **Settle one,** or say that you have something else in mind, or thank them and settle nothing.
- **Or say it in your own words,** once the plans have been put: "we'll do as the master says", "look into Dahouët", "how many men
  would that cost us, Mr Ashby?", "I'll think about it". They are sent to Jev, a service that reads them, so they need a key for it (see
  [Orders](orders.md)); without one, choose by the numbers. If it is not certain that you have decided, you are asked.
- **Or type a choice as it is printed,** or a part of it that is in no other, such as the name of a place. This needs no key.
- **Or give the order in the chart's words,** at any time while they sit: "look into Binic", "we'll go in tonight and raid the battery at Saint-Brieuc". This needs no key either.
- **Ask whether you will be back in time:** "shall we be back at the cove by tomorrow night?" The master answers from the wind he has.
- **What you order of yourself is what is done,** though they are against it. If she has looked into that harbour already, you are told what was there before you settle it.

What you settle is a plan for the week. `go` goes on with it, and so does a plain `yes` straight after the council. On each later morning that you choose, they tell you whether it still stands, must wait
for the wind, or is off, and you may go on with it, call them again and change it, or do any other thing on the chart.
On the chart itself the place it is to be done at lies open, with *Go on with what was settled* at the head of it: one press does it.

Hearing a man and deciding otherwise costs you nothing with him. How it turns out does: a man whose advice you took, and who was
right, stands better with you; a man whom you did not listen to, and who was right, remembers it.

## What may be done with a choice

- **Lie in the offing**, out of sight of the land. No one sees her. The wounded mend, one man in two
  a day, and the coast settles.
- **Show her off a district.** She stands in by day and is seen, at the hour that the master gave for it. The signal post on the headland
  makes smoke, and the alarm runs along the coast.
- **Look into a harbour.** She is seen too, but you learn what lies there, how many guns are in the battery beside it, and whether soldiers turn out on the shore:
  none, a guard of thirty, or a company. What you saw is spoken of afterwards, at breakfast and when a raid on that place is settled. The master has his own soundings from then on,
  and has no more to say against the rocks there. On some days the boats stop a fisherman, who tells what he has seen of the soldiers. He is not always right, and your own eyes are.
- **Raid a battery.** A landing party goes in. It may carry the battery and blow it up, or be
  beaten off. Either way it costs men. The guns may also be only spiked, which silences them for a day. You are always asked first how it is to be done: see below.
- **Cut out a vessel** you have found by looking into her harbour: a privateer lugger at anchor, or a
  gun-boat at her moorings. You are asked first whether you will settle how it is done: see below. A convoy guarded by a corvette is offered too, but your orders forbid you
  to engage a ship of the corvette's force, and the officers will not try it.

A place that she cannot reach by the time the light goes stays on the chart, with the master's reason, and what you order there is done tomorrow. While she
stands for it nobody sees her, and the wounded do not mend. On the last day of the week there is no tomorrow, and nothing is offered there. The master reckons each passage by the day's wind. Running free she goes at her speed. Against the wind she must tack, and
makes good less than half of it. A strong westerly can keep her from the western end of the bay all
day.

The wind changes from day to day, but no gale comes in this week, and all three choices are yours. To ride out a gale at anchor, play the level `anchorage` (see [anchoring.md](anchoring.md)).

## A second raid, and the feint

A battery that is raided wakes all the others. After a raid that anybody saw or heard, whether it succeeded or not, the soldiers at every battery on the coast sit up for you, and they do not leave off for a
quiet day or two. A second raid is then about one fifth less likely to succeed, and costs about half as many killed and wounded again.

You can draw them away. Show the ship off some other place, by day, and land nobody. The soldiers march there, and the next raid is no harder than the first was. To look into a harbour does as well, for the people ashore see her
either way, and you learn what lies there besides. It must be a third place: to be seen where you were last tells them nothing, and to be seen where you mean to go next brings them there to meet you.

So the week's three choices may be spent on a raid, a showing or a look, and a raid somewhere else, and your officers may put that to you at the council. If you choose a second raid with neither between, the first lieutenant says once, before anything is
settled, that they are sitting up for you. The evening's report says whether they were, or had been marched away.

On a coast that was warned already (`--alarmed`) every battery sits up all the week. A second raid is no harder there than the first, and a showing does not help.

**The raid on the Cap d'Erquy, if you play it yourself,** is harder too when it is the second. You find half as many men again in the battery, thirty-three where there were twenty-two, and their sentries awake, so that the party is likelier
to be seen on the climb and to be beaten off. The first lieutenant tells you so with the plan, and that he won't fight it out under the bank. By the cove it succeeds about a quarter less often, or a tenth less often with fifty royalist soldiers in the party. The place for
the landing and the time that the village's soldiers take are what they were.

## Cutting out a vessel: settle how it is done

The game cannot let you play this yet, and what comes of it is left to the dice. The way it is done is yours, though, and
changes the odds. The first lieutenant asks you for it. You may leave all of it to your officers, or have them down to the cabin and settle four things:

- **Who leads.** The first lieutenant does it better; if he is hit, you have lost him for the pickup as well.
- **The hour.** Early, the place is awake. Late, it is asleep; but the master gives the hours of the tide, and a vessel is brought out easily on the ebb and hardly on the
  flood. In a harbour that dries, she sits on the sand at low water and cannot be moved at all.
- **How far they pull.** From a mile the men come to her fresh, and you can see something of it and help. From three miles the ship is not seen, and the men are tired and may lose one another.
- **What they do if she is awake:** board her all the same, come off at the first musket, or as their officer judges.

You do not go with them. From the deck you will see something that may mean one thing or another, and you must decide: leave them to it, call them off with a blue light, or, from a mile, run in and
fire on the battery, which helps boats that have been seen and ruins it for boats that have not. Then they come back, and you are told what it cost. An officer who is hit is off his duty for some days, or
dead, for the rest of the service.

In force 6 or more no boats are sent. Until the boats have gone, `leave` puts it all off, and the day is still to be settled.

## A raid: play it, or leave it to chance

Choosing a raid never settles it. Of the battery on the Cap d'Erquy the game asks you, outside the story, how it is to be done; of any other, the first lieutenant asks
whether you will settle it with him:

- **Play it yourself**, by day or by night. You were at Erquy in March, as a volunteer with Sir Sidney Smith, and went up to those guns, so this raid is yours. She stands in, and you command the raid as a level: you settle where they land, the hour, how many go and what is done to the guns, and you stay on deck while an officer leads the party by your plan. For now only the battery
  on the Cap d'Erquy can be played, and only in your career.
- **Leave it to chance.** Your first lieutenant leads the party, the dice decide, and you hear of it that evening. The
  report says who led it, so that you can tell it from one you played.
- **Settle how it is done,** on any battery but Erquy's. What comes of it is still left to chance, but the plan is yours and changes the odds: see below.
- **Go back** to the chart of the bay, and choose something else.

The cove where you are to take the passengers off is under the Cap d'Erquy. The first time you choose a raid there, your first lieutenant says that it will rouse the place, and that he would look for
soldiers on the cliff afterwards. He says it before anything is settled, and only once in the week: if you have heard it from him at the council, he does not repeat it.

**In force 6 or more no boat can land a party on this coast.** The question says so. Left to chance on such a day, they
stand in, look at the sea on the shore, and come back with nobody sent and nobody hurt. Your people think the better of you for it, once in the week, whether you were playing the raid or
had left it to chance.

### Settling a raid that you cannot play

For Bréhat, Saint-Quay, the Pointe du Roselier and Fort-la-Latte you may have the officers down to the cabin in the afternoon and settle four things. The ground is different at each, and they tell you of it:

- **Where they land.** Close under the guns is quick, and is often heard. The far beach is seldom watched, but the walk in the dark takes an hour or more, and a party can lose its way.
- **The hour.** At seven the place is awake; at four it is asleep, but from the far beach it may be light before they are back. The master gives the tide, which matters most for getting off. At Saint-Quay and at the
  Roselier the sands dry, and boats left at low water are on dry land. At Bréhat the stream runs hard except about the turn. Under Fort-la-Latte there is always water.
- **Who stays with the boats.** Ten men and an officer on the beach keep the boats afloat and cover the party as it comes down, and are missed at the wall.
- **What is done to the guns.** Spikes take five minutes, and the guns fire again in a day or so. To burst them and blow up the magazine takes forty minutes, in which soldiers may come; and it finishes the battery.

You do not go with them. From the deck you will see something that may mean one thing or another, and must decide: let them alone, call them back with rockets, or send in the twenty men who are waiting in the last boat. If there is
nothing to be seen at all, you may show a light for them to steer by, which others will see too. When they are back, you are told what came of what you did, even if it was nothing.

If you were lent marines by the flagship, they go in with the party. They are counted among its men, and do not change the odds. You are told if any of the men lost were marines, and only those who are left go in the next time; the admiral will want to know how many come back.

Fort-la-Latte is a castle, and is far harder than the rest. A district that you have already roused is harder than a quiet one.

If you change your mind in the cabin, or `leave` before the party has gone, nobody is landed and the day is still to be settled. If both of your lieutenants are hurt or lost there is nobody to settle it with, and the master's
mate leads the party in his own way.

## Getting back to the cove

She is wanted off the cove at dusk on the day after the last. On the last day the master tells you if what you mean to do would leave her too long a passage back in that wind: a raid at Bréhat, twenty-four miles off, with a light wind to beat against, may do it if the party goes in early, and will not if it goes in towards morning.
If she is late, the first of the nights is lost, and she goes in on the next.

## Each evening

A day left to your officers is reported that evening by the first lieutenant. The dice that decide it
are the week's own, weighted by what the French know of you. In your career one kind of day may be sailed by you
instead, as a level: the raid on the battery at Erquy, if you choose to play it. Its evening report says what you did.

What a day costs stays with the ship for the rest of the week. Men killed, or left ashore when a
party could not be brought off, leave her short of her company, and every party your officers lead
afterwards is weaker by that share. If the first lieutenant is killed or taken, the master gives the
reports from then on, and the officers' parties are led by the master's mate, a fifth weaker again.
Wounded, he is on the surgeon's list for three days. In your career an officer lost is gone from
your people, and marines lent by the admiral and lost cost you his good opinion. He asks for them back when the service is over.

## What the French know

The coast has a watch in every district. Every time she is seen, every raid and every vessel taken
makes them more watchful there, and a little less so far away: the troops go to the noise. Quiet days
let it settle again. You are never told how watchful they are as a number. The chart shows only what you have seen or been told, never what the French are doing unseen. You learn it as a captain
would: from fishermen, from the smoke on the headlands, and from more patrol craft where they are
roused. Armed craft lying under a battery make a raid on it harder. When the whole coast is roused, a
French corvette comes out of Saint-Malo to look for you, and your officers keep away from her.

## The week's end

On the seventh morning the first lieutenant sums up the week: each of the three choices and what came of it, what it cost, the prizes, and
the word on the coast about Erquy, where the pickup will be. The quieter Erquy is, the easier the
pickup will be: after a raid there, or on an alarmed coast, a round of the militia walks the beach by night, and the report says so
([The pickup](landing.md#the-pickup)). Type `quit` at any morning to leave the week.
