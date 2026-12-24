"""The colour of a man's skin and hair, put right in his photographs, for the stills (still.py) and for the live rooms (sat.py)."""
import numpy as np

# The least green and blue there may be in his skin, for its red, and how much of the way to it he is brought; then how much his hair is greyed. Sir Edmund's skin was the colour of brick
# in the light of his cabin. Mr Ashby's red is the user's wish, and only the worst of it is taken off: light that has gone through his nose and ears burnt there.
PALE = {"Carrow": (.60, .42, .6, .65), "Ashby": (.35, .24, .9, 0)}


def put_right(man, who, collar=0.0):
    """Skin less red, and hair grey and not straw. Gilt has as little blue as skin, but more green, and less blue than hair: it is let alone, and so is his coat.
    `collar`: how far down the picture his collar is, if there is no gilt above it. His hair in the shade is as short of blue as gilt."""
    if who not in PALE: return man
    green, blue, much, grey = PALE[who]; red = man[..., 0].copy(); r1, r2 = (man[..., i] / np.maximum(red, 1e-6) for i in (1, 2))
    blues = np.clip((r2 - .40) / .12, 0, 1); blues[:int(collar * len(blues))] = 1
    skin = np.clip((green + .06 - r1) / .12, 0, 1); hair = np.clip((r1 - green - .06) / .08, 0, 1) * blues
    for i, most in ((1, green), (2, blue)):
        man[..., i] += much * skin * np.maximum(red * most - man[..., i], 0)
        man[..., i] += grey * hair * np.maximum(red - man[..., i], 0)
    return man
