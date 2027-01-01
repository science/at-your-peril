"""The colour of a man's skin and hair, put right in his photographs, for the stills (still.py) and for the live rooms (sat.py)."""
import numpy as np

# The least green and blue there may be in his skin, for its red, and how much of the way to it he is brought; then how much his hair is greyed. Sir Edmund's skin was the colour of brick
# in the light of his cabin. Mr Ashby's red is the user's wish, and only the worst of it is taken off: light that has gone through his nose and ears burnt there.
PALE = {"Carrow": (.60, .42, .6, .65), "Ashby": (.35, .24, .9, 0), "Abbe": (.60, .42, .5, 0), "Renouf": (.55, .40, .5, 0), "Dauvergne": (.50, .36, .6, 0), "Bouillon": (.53, .385, .7, 0), "Penhallow": (.42, .29, .4, 0), "Count": (.46, .31, .45, 0),
        "Corlay": (.55, .41, .75, 0), "Lisle": (.44, .29, .3, 0), "Rennie": (.55, .40, .5, 0), "RennieTwo": (.50, .35, .4, 0), "RennieThree": (.50, .35, .4, 0), "RennieFour": (.50, .35, .4, 0), "Kergoat": (.50, .36, .5, 0), "KergoatShaved": (.50, .36, .5, 0), "Doctor": (.46, .31, .4, 0), "SisterElder": (.52, .38, .6, 0), "SisterYoung": (.60, .46, .5, 0)}
for new, old in {"PrinceOne": "Dauvergne", "PrinceTwo": "Dauvergne", "PrinceThree": "Dauvergne", "AbbeOne": "Abbe", "AbbeTwo": "Abbe"}.items(): PALE[new] = PALE[old]
PALE["PrinceOne"] = PALE["PrinceTwo"] = PALE["PrinceThree"] = (.57, .415, .75, 0)      # he is to be pale, and his skin came out the colour of a farmer's


# Whose lips are to be made less pink, and how much: Epic's young men came out as if they were painted.
LIPS = {"Dauvergne": .8, "Bouillon": .8, "Armand": 1.0, "Abbe": .7, "Renouf": .7, "Penhallow": .7, "Corlay": .5, "Count": .5, "Lisle": .9, "Rennie": .7, "RennieTwo": .8, "RennieThree": .8, "RennieFour": .8, "Kergoat": .7, "KergoatShaved": .8, "Doctor": .6, "SisterElder": .5, "SisterYoung": .9}
LIPS.update({"PrinceOne": .8, "PrinceTwo": .8, "PrinceThree": .8, "AbbeOne": .9, "AbbeTwo": .9})


def lips(man, much):
    """What is as blue as it is green and much redder than either is a lip: it is brought toward the colour of the skin about it, and a little darker."""
    red = np.maximum(man[..., 0], 1e-6); r1, r2 = man[..., 1] / red, man[..., 2] / red
    k = much * np.clip((r2 - .82 * r1) / (.16 * r1 + 1e-6), 0, 1) * np.clip((.80 - r1) / .12, 0, 1)
    out = man.copy(); out[..., 2] -= k * np.maximum(man[..., 2] - .74 * man[..., 1], 0); out[..., 0] *= 1 - .14 * k; out[..., 1] *= 1 - .02 * k; return out


def put_right(man, who, collar=0.0, share=1.0):
    """Skin less red, and hair grey and not straw. Gilt has as little blue as skin, but more green, and less blue than hair: it is let alone, and so is his coat.
    `collar`: how far down the picture his collar is, if there is no gilt above it. His hair in the shade is as short of blue as gilt. `share`: how much of it, for by a
    candle everybody is redder, and one put wholly right there looks ill."""
    if who in LIPS: man = lips(man, LIPS[who])
    if who not in PALE: return man
    green, blue, much, grey = PALE[who]; much *= share; red = man[..., 0].copy(); r1, r2 = (man[..., i] / np.maximum(red, 1e-6) for i in (1, 2))
    blues = np.clip((r2 - .40) / .12, 0, 1); blues[:int(collar * len(blues))] = 1
    skin = np.clip((green + .06 - r1) / .12, 0, 1); hair = np.clip((r1 - green - .06) / .08, 0, 1) * blues
    for i, most in ((1, green), (2, blue)):
        man[..., i] += much * skin * np.maximum(red * most - man[..., i], 0)
        man[..., i] += grey * hair * np.maximum(red - man[..., i], 0)
    return man
