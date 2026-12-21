# The first command's ships judged as they close

Ticket T144 (the user's interview, 2026-12-20), after T133 (`the-glass-far-off.md`). Until now the first command's
French were known by name from the start: the ship's book was first kept with them in sight, and everything in
sight then is known by name. So T133's stage, "what she looks to be", was never heard there. The user chose that they
be judged as they close.

## What the player sees

The briefing (the level's opening, `docs/player/first-command.md`) names the escorts and the convoy and says roughly
where each lies. But each sail is a stranger when first seen, and the officers make her out by the glass's stages:
"a sail", then "a brig", then what she looks to be, her colours, her force.

- **The escorts** are each the only one of their kind in the briefing: the Vigilante the gun-brig, the Furet the
  armed lugger. Once the officers suppose a sail a man-of-war of an escort's rig, they put the briefed name to her:
  "The brig looks like a gun-brig, sir, by the way she handles her canvas: the Vigilante, I should think." From then
  on she is "the Vigilante" in their words and in the captain's orders. The name is a supposition: if they think
  again and she is no man-of-war, it is dropped. If two sails could both be her, the later look has her.
- **The name is confirmed** by her force (her ports counted: "The Vigilante is a gun-brig of 10 guns, sir.") or by
  her colours under fire (she fires on us under them). From then on she is known by name, as before.
- **The merchants** are four chasse-marées alike in rig and size: no officer could tell one from another by her
  look. Each is "the chasse-marée" (or "the lug-rigged sail" while an armed lugger is about) until her name is read
  on her stern within two cables or her papers name her when she is taken.
- **An order naming a ship not yet made out** (the coordinator's ruling, 2026-12-20): when only one sail of her rig is
  in sight and not already put to another name, the officer takes that sail as likeliest and says so ("The brig to
  the north-east is likeliest her, sir."), then the order is carried out on her. When it is truly ambiguous (two
  sails of her rig, or none made out), he asks: "Which is the Vigilante, sir? We've not made her out yet."
- **Sails alike are told apart by where they lie** (my default, for the user's UAT): when two or more strangers share
  a name, each is also called by her bearing as the officers say it, "the chasse-marée on the starboard bow", "the
  chasse-marée on the larboard beam", and the nearest of them "the nearest chasse-marée". The master's "Which
  vessel, sir?" lists them so, and the captain may answer with those words.

## The model

- **The level says so** (`World.briefing`): the names it gives, each escort's id, rig and class word, and that the
  ships are strangers. The book's first keeping records such vessels as not known by name, with no hail (the opening
  has told of them).
- **The supposition** (`Known.supposed`, the briefed vessel's id) is set when a judgement (T133's first or a look
  again) is a man-of-war whose rig is a briefed escort's, and dropped when a later judgement is not. One sail holds a
  briefed name at a time.
- **`nameOf`** gives the supposed name when there is one; the order line's marks carry it as her name.
- **Confirmed:** her force read with a briefed escort's class word, or a shot of hers fired at us while she shows her
  colours, makes her known by name.
- **The order's name** is matched before the parser (a briefed name not yet put to any sail) and answered as above:
  the likeliest sail named, or the question.

## Steps, each test-first

1. The briefing and the book: strangers at the start; the supposition and its words; confirmation.
2. The order line: the supposed name; sails alike told apart by bearing and "the nearest"; the likeliest rule.
3. The level's opening and help; the first command's demo and strategy tests re-timed; measured before and after.
4. Handoff, the UAT guide.
