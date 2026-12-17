[Player guide](README.md) › Landing people on a beach

# Landing people on a beach

In the game, `help landing` says the same in short.

Some services put people ashore on an enemy coast by night: agents, passengers with letters, a
raiding party. A ship's boat takes them in to a beach and comes back without them, or goes in
again later to bring them off.

## Sending the boat

Hoist out a boat first (`hoist out the cutter`, [The ship's boats](boats.md)). She must lie
alongside, on the boat rope, for the party to go down into her.

- `land the passengers at the cove` (or `put the party ashore`, `take the passengers ashore`, `send
  the cutter to land the passengers`): the first lieutenant sends her. "First lieutenant: Land the passengers at the cove,
  aye aye, sir. Mr Lisle will take them in with muffled oars."
- `take off the shore party` (or `bring off the party`, `pick up the party`): she goes in for people
  ashore, and waits on the beach until they come down to her.
- The party and the place may be left out when there is only one of each.

He pulls in under muffled oars, a little slower than usual and much quieter. He goes in by the
place's own line in from the sea: sent from off to one side, he first makes for that line by water
clear of the rocks, and he comes off along it until the way to the ship is clear, then comes back to
her under sail. If the ship has drifted so that a headland or shoal lies between them, he goes round
it, as the master would, with a fathom under her, rather than steering straight for her across it.

## The surf

At the line where the sea breaks, her officer judges the surf:

- **Under about two feet:** he runs straight in.
- **Up to a metre and a half:** he runs in stern-first, on the coxswain's word. She may broach,
  swamped by a breaker: the people wet, an oar lost, and ten minutes bailing her out before she goes
  on.
- **More than a metre and a half:** he lies off outside the surf for ten minutes to see whether it
  eases. If it does not, he brings the party back to the ship.

## On the beach

She runs up until her keel takes the sand. Each passenger with baggage takes about twenty seconds
to go over the bows, an armed man about ten.

The tide goes on rising and falling while she lies there. On the ebb the water leaves her, and her
crew haul her down the sand after it, about five metres a minute. On a flat strand the water can run
out faster than that, and then she waits for the flood to float her. On the flood she floats where
she lies, and her crew keep her nose on the sand.

## The report

At night nothing of the boat's work is seen from the ship. When she is alongside again, the first
lieutenant passes on her officer's report:

- "The cutter's back, sir. Mr Lisle reports the passengers landed, all four."
- "... landed, all four; she ran in stern-first through a metre of surf."
- "... reports too much surf to land: two metres on the beach. He has brought the passengers back."
- "... she lay dry twenty minutes on the ebb, and was hauled down after the water."

## The landing level

`npm start landing` (or choose it from the level menu) puts you in HMS *Pelican*, 18, hove to three
miles off a small cove at four in the evening of a late autumn night in 1796, the sun about to set and the
wind light from the west. Four passengers are aboard: a count, his nephew, a priest and a young
woman. They are to be landed unseen before first light. Their friends will show a light on the shore.

A way to play it:

1. Wait for the light to go ("The light's going, sir"), and `darken ship`.
2. Toward seven, stand in toward the cove to about a mile off, and `heave to`. Hove to, she
   drifts east, about half a mile in three hours, so ask the master `where is the cove?` and steer
   as he answers ("The cove bears south by west, 1.5 miles, by account, sir."), or the rocks east of
   the cove are under your lee. He answers from his reckoning, which can be out a little. The watch
   reports the land when it is made out ("Land in sight, sir, ..."): by day at once, three miles off;
   on a dark night only close in, about a kilometre off, "a dark shore against the sky".
3. Toward eight the officer of the watch reports the light on the shore and counts its flashes. If
   it shows three, `answer with one light`.
4. `hoist out the cutter`, and when she is in the water, `land the passengers at the cove`.
5. When she is back alongside, her officer's report is passed on deck. With the passengers ashore
   and the boat back, the level ends: "landed unseen". If day breaks with them still aboard, or
   with them ashore and the boat not back, it ends unfinished.

The night is the dark of the moon, 29 November 1796. High water at the cove is about half past six
in the evening, so the tide is falling while the boat is in.

In the god view (`npm start landing -- --viz`) the night layer shows the light, the lantern on
the shore, the water's edge and the surf on the cove's beach, and the cutter's errand as it goes
(see [The god view](god-view.md)).

See also [Night](night.md): the dark, the moon, darkening ship and the lantern signal from the
shore.
