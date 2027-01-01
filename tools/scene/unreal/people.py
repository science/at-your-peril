"""The game's people as MetaHumans, each made from Epic's own ready-made faces, mixed so that he is none of them. Clean shaven and their hair tied, as
officers' was in 1796. MAN=<name> says which; build() makes him afresh and saves him (which takes his rig away: rig.py), and needs no sign-in."""
import json, math, os, unreal

PRESETS = "/MetaHumanCharacter/Optional/Presets/"
GROOMS = "/MetaHumanCharacter/Optional/Grooms/Bindings/"
# mix: the shares of each ready-made face, on the body of `body`; skin: whose, and where it lies between fair and dark (tone); hair, brows: Epic's names;
# eyes: whose colour of them, and iris what darkens it; browed: the brows' own colour; texture: a skin by its number; beard, moustache: only those who are badly shaved; marks: points of the face moved; freckles: how many, how strong, how red, how dark; colour: of his hair; red: how far each part of the face goes from plain (0) to as red as it can be (1), at full weather; and how much weather he has had.
PEOPLE = {
    # Mr Robert Ashby, first lieutenant, about seven and twenty. The user's choice of three, 2026-12-23, with "a bit more red-mottled skin (just a bit) to
    # reflect life at sea": the cheeks and forehead take most, for with the nose and ears as red he had a cold.
    "Ashby": dict(mix={"Orlando": 0.50, "Lorenzo": 0.22, "Bruce": 0.28}, body="Orlando", skin="Bruce", tone=(0.30, 0.42), hair="Hair_S_LowPonytail", brows="Eyebrows_M_Full",
                  colour={"Melanin": 0.60, "Redness": 0.22, "Roughness": 0.42}, weather=0.5,
                  red={"nose": 0.27, "cheeks": 0.58, "ears": 0.30, "chin": 0.30, "forehead": 0.36, "under_eye": 0.16, "lips": 0.06}),
    # Admiral Sir Edmund Carrow, past sixty: dry, sparing of words, and misses nothing. His looks are a proposal; the game says nothing of them.
    "Carrow": dict(mix={"Walter": 0.62, "Jorge": 0.16, "Bruce": 0.22}, body="Walter", skin="Walter", tone=(0.26, 0.40), hair="Hair_S_LowPonytail", brows="Eyebrows_M_Full",
                   colour={"Melanin": 0.12, "Redness": 0.05, "Whiteness": 0.75, "Roughness": 0.50}, weather=0.7,
                   red={"nose": 0.42, "cheeks": 0.50, "ears": 0.30, "chin": 0.18, "forehead": 0.20, "under_eye": 0.18, "lips": 0.0}),
    # The people of mission 2's opening (docs/design/the-jersey-scenes.md; their looks are told in ../cards.json).
    # Captain d'Auvergne, 42: a long clever face, tired about the eyes. A mixture of ours and no copy of any portrait of him. Refused by the user, with "Bouillon": see "PrinceOne", below.
    "Dauvergne": dict(mix={"Lorenzo": 0.42, "Mikel": 0.22, "Walter": 0.42, "Orlando": 0.12, "Bo": -0.18}, body="Mikel", skin="Mikel", texture=72, tone=(0.36, 0.46), hair="Hair_S_LowPonytail", brows="Eyebrows_M_Full", eyes="Bruce", iris=(.55, .50, .45),
                      colour={"Melanin": 0.62, "Redness": 0.05, "Whiteness": 0.42, "Roughness": 0.60}, filmed={"Melanin": 0.80, "Redness": 0.0, "Whiteness": 0.40, "MelaninVariationFine": 0.45}, browed={"Melanin": 1.0, "Whiteness": 0.0, "MelaninVariationFine": 0.10, "MelaninVariationRough": 0.05, "RootFade": 0.0, "OpacityNear": 1.0}, weather=0.3, red={"nose": 0.25, "cheeks": 0.40, "ears": 0.30, "chin": 0.10, "forehead": 0.15, "under_eye": 0.30, "lips": -0.7},
                      marks={5: (0, -.12, 0), 4: (0, -.14, 0)}),
    # The same captain made older, for the user to choose between them (2026-12-29): about 45, heavier in the face, his brows as dark as his hair, and grey coming.
    "Bouillon": dict(mix={"Lorenzo": 0.36, "Walter": 0.42, "Mikel": 0.12, "Jorge": 0.16, "Orlando": 0.06, "Bo": -0.12}, body="Mikel", skin="Walter", texture=8, tone=(0.38, 0.48), hair="Hair_S_LowPonytail", brows="Eyebrows_M_Dense", eyes="Bruce", iris=(.55, .50, .45),
                     colour={"Melanin": 0.80, "Redness": 0.0, "Whiteness": 0.35, "Roughness": 0.60}, filmed={"Melanin": 0.92, "Redness": 0.0, "Whiteness": 0.42, "MelaninVariationFine": 0.60}, browed={"Melanin": 1.0, "Whiteness": 0.0, "MelaninVariationFine": 0.10, "MelaninVariationRough": 0.05, "RootFade": 0.0, "OpacityNear": 2.0, "OpacityFar": 2.0, "RIntensity": 0.06, "TRTIntensity": 0.02, "Desat": 0.4}, weather=0.45, red={"nose": 0.30, "cheeks": 0.42, "ears": 0.30, "chin": 0.10, "forehead": 0.15, "under_eye": 0.20, "lips": -0.3}),
    # The user refused both of those (2026-12-29): "They resemble Ashby too much. I think the nose. Try to make him more of an aristocratic frenchman." Ashby is Orlando and Lorenzo, and so were they. In
    # these three there is nothing of either: fine bones, a narrow high-bridged nose, heavy eyelids, a small mouth, and his hair powdered. Not yet seen. The one that is chosen becomes "Dauvergne".
    # One is lean and high-nosed, two soft and heavy-lidded with a full lower face, three older and dry. The nose is what tells them from Ashby: thin, and arched high up, where his is broad and straight.
    **{"Prince" + n: dict(mix=mix, moves=moves, body="Victor", skin="Walter", texture=texture, tone=(0.24, 0.36), hair="Hair_S_LowPonytail", brows=brows, eyes="Bruce", iris=(.50, .45, .40),
                          colour={"Melanin": 0.35, "Redness": 0.0, "Whiteness": 0.85, "Roughness": 0.75}, filmed={"Melanin": 0.80, "Redness": 0.0, "Whiteness": 0.85, "MelaninVariationFine": 0.15}, browed={"Melanin": 1.0, "Whiteness": 0.0}, weather=0.15,
                          red={"nose": 0.15, "cheeks": 0.30, "ears": 0.20, "chin": 0.0, "forehead": 0.05, "under_eye": 0.25, "lips": -0.4})
       for n, brows, texture, mix, moves in (
           ("One", "Eyebrows_M_Dense", 100, {"Walter": 0.50, "Vivian": 0.32, "Victor": 0.38, "Bo": -0.20}, {"tip": (0, .15, -.75), "bridge": (0, .90, .15), "brow": (0, -.10, .15), "under": (0, -.05, -.50), "wing": (-.40, .05, -.20), "lid": (0, 0, -.26), "lid_in": (0, 0, -.14), "lid_out": (0, 0, -.36), "brow_mid": (0, 0, .40), "corner": (-.25, 0, -.15), "chin": (0, 0, -.45), "throat": (0, 0, -.35), "jowl": (-.15, 0, -.30)}),
           ("Two", "Eyebrows_M_Natural", 12, {"Walter": 0.52, "Vivian": 0.26, "Jorge": 0.22}, {"tip": (0, .40, -.65), "bridge": (0, 1.0, .10), "brow": (0, -.10, .20), "under": (0, .10, -.40), "wing": (-.35, .10, -.10), "lid": (0, .05, -.32), "lid_in": (0, .05, -.20), "lid_out": (0, .05, -.42), "brow_mid": (0, 0, .40), "corner": (-.40, 0, 0), "chin": (0, -.15, -.10), "throat": (0, .30, -.40), "jowl": (.10, .10, -.15)}),
           ("Three", "Eyebrows_M_Dense", 24, {"Walter": 0.86, "Vivian": 0.40, "Bo": -0.26}, {"tip": (0, .35, -.85), "bridge": (0, 1.10, -.10), "under": (0, .05, -.45), "wing": (-.40, .10, -.05), "lid": (0, 0, -.26), "lid_in": (0, 0, -.16), "lid_out": (0, 0, -.34), "brow_mid": (0, 0, .30), "corner": (-.25, 0, -.10), "chin": (0, .05, -.35), "hollow": (-.35, -.35, 0)}))},
    # The Comte de Kerhallec, 68, and the Chevalier his nephew, 25: Lorenzo's nose is the family's, and both have it, and the same dark eyes.
    "Count": dict(mix={"Lorenzo": 0.62, "Walter": 0.50, "Etta": -0.12}, body="Walter", skin="Walter", texture=20, tone=(0.34, 0.60), hair="Hair_S_RecedeMessy", brows="Eyebrows_M_Unruly", eyes="Kelvin", iris=(.45, .38, .32),
                  colour={"Melanin": 0.05, "Redness": 0.0, "Whiteness": 0.90, "Roughness": 0.50}, browed={"Melanin": 0.40, "Whiteness": 0.50}, weather=0.6, red={"nose": 0.45, "cheeks": 0.45, "ears": 0.25, "chin": 0.10, "forehead": 0.10, "under_eye": 0.20, "lips": 0.0},
                  marks={64: (0, .35, -.30), 59: (0, .15, 0), 6: (0, .40, .05), 65: (0, .1, -.15), 51: (0, 0, -.12), 35: (0, 0, -.12), 52: (0, 0, -.12), 36: (0, 0, -.12), 44: (0, 0, -.10), 20: (0, 0, -.10)}),
    "Armand": dict(mix={"Lorenzo": 0.50, "Mikel": 0.32, "Victor": 0.18}, body="Mikel", skin="Victor", tone=(0.36, 0.50), hair="Hair_S_Casual", brows="Eyebrows_M_Full", eyes="Kelvin", iris=(.32, .27, .22), beard="Beard_S_Stubble", moustache="Mustache_S_Stubble",
                   colour={"Melanin": 1.0, "Redness": 0.0, "Roughness": 0.35}, weather=0.3, red={"nose": 0.15, "cheeks": 0.25, "ears": 0.25, "chin": 0.0, "forehead": 0.05, "under_eye": 0.15, "lips": -0.6},
                   marks={64: (0, .30, -.22), 6: (0, .38, .05), 65: (0, .08, -.10), 21: (-.35, 0, 0), 55: (.35, 0, 0), 28: (-.25, 0, 0), 1: (.25, 0, 0)}),
    # Monsieur Le Moal, about 35, a priest dressed as a small tradesman (the user, 2026-12-29: thin, small, dark and sallow as a Spaniard, callow, like a hawk). His face as first made, a peasant's
    # broad one, is Renouf's now. Mateo's bones and Victor's nose; nothing of Jorge or Bruce, whom Renouf has, and little of Lorenzo, whom the count and his nephew have. Two to choose between, and not yet
    # seen: MAN=AbbeOne and MAN=AbbeTwo, and then the one that is chosen becomes "Abbe".
    **{"Abbe" + n: dict(mix=mix, moves=moves, body="Mateo", body_cm={"Height": 163}, shaved="lip", skin="Mateo", texture=texture, tone=(0.44, 0.74), hair=hair, brows="Eyebrows_M_Dense", eyes="Kelvin", iris=(.40, .33, .26), beard="Beard_S_Stubble", moustache="Mustache_M_Stubble",
                        colour={"Melanin": 1.0, "Redness": 0.0, "Roughness": 0.55}, browed={"Melanin": 1.0}, weather=0.15, red={"nose": 0.15, "cheeks": 0.05, "ears": 0.20, "chin": 0.0, "forehead": 0.0, "under_eye": 0.30, "lips": -0.7})
       for n, hair, texture, mix, moves in (
           ("One", "Hair_S_BobLayered", 60, {"Mateo": 0.95, "Walter": 0.30, "Bo": -0.25}, {"tip": (0, .55, -.40), "bridge": (0, .75, .15), "under": (0, .20, -.25), "wing": (-.35, .10, 0), "angle": (-.45, 0, .20), "jaw": (-.45, 0, .10), "jowl": (-.35, -.05, .10), "hollow": (-.40, -.30, 0), "chin": (0, -.35, .20), "corner": (-.20, 0, 0), "lid_out": (0, 0, -.10)}),
           ("Two", "Hair_S_BobLayered", 108, {"Mateo": 0.86, "Vivian": 0.14, "Victor": 0.12, "Etta": 0.12, "Jorge": -0.24}, {"tip": (0, .45, -.55), "bridge": (0, .95, .00), "under": (0, .15, -.35), "wing": (-.40, .10, 0), "angle": (-.55, 0, .25), "jaw": (-.55, 0, .15), "jowl": (-.45, -.05, .10), "hollow": (-.50, -.40, 0), "chin": (0, -.45, .30), "corner": (-.25, 0, 0)}))},
    # Mademoiselle Corlay, 27: a square brown face with a straight look, wind-burnt, freckled; no beauty. Her hair is drawn back to the nape, and a linen cap goes over it (coat/worn.py).
    "Corlay": dict(mix={"Jelena": 0.34, "Grace": 0.20, "Mikel": 0.26, "Orlando": 0.20}, body="Jelena", skin="Jelena", tone=(0.40, 0.55), hair="Hair_S_LowPonytail", brows="Eyebrows_M_Natural", eyes="Bruce", iris=(.75, .70, .60), freckles=(0.55, 0.45, 0.55, 0.45),
                   colour={"Melanin": 0.92, "Redness": 0.10, "Roughness": 0.60}, browed={"Melanin": 1.0, "Redness": 0.05, "OpacityNear": 1.0, "RootFade": 0, "MelaninVariationFine": 0.10}, weather=0.6, red={"nose": 0.35, "cheeks": 0.50, "ears": 0.20, "chin": 0.10, "forehead": 0.15, "under_eye": 0.05, "lips": -0.2},
                   marks={46: (-.45, 0, -.05), 68: (.45, 0, -.05), 45: (-.10, 0, 0), 67: (.10, 0, 0), 64: (0, -.05, -.05)}),
    # Jean Renouf of Gorey, 50, a smuggler: the face first made for the abbe, which the user chose for him (2026-12-29), without the spectacles and with more weather in it.
    "Renouf": dict(mix={"Jorge": 0.40, "Bruce": 0.25, "Walter": 0.35}, body="Jorge", body_cm={"Height": 175}, skin="Jorge", texture=48, tone=(0.44, 0.56), hair="Hair_S_HairLoss", brows="Eyebrows_M_Messy", eyes="Orlando", iris=(.75, .75, .75), beard="Beard_S_Stubble", moustache="Mustache_M_Stubble",
                   colour={"Melanin": 0.85, "Redness": 0.0, "Whiteness": 0.60, "Roughness": 0.60}, browed={"Melanin": 0.85, "Whiteness": 0.40}, weather=0.75, red={"nose": 0.45, "cheeks": 0.48, "ears": 0.35, "chin": 0.15, "forehead": 0.22, "under_eye": 0.15, "lips": -0.3}),
    # Mr Josiah Penhallow, the master, near sixty. The user, 2026-12-29: "a bit chubbier and jolly", on the way to Santa Claus, with "no beard and not that fat but jollier and reddish complexion from being in the
    # sea for his life". So Jorge's cheeks in Walter's face, no hair on his chin, and the red all the way up. Not yet seen. His coat is to be cut again for his new body.
    "Penhallow": dict(mix={"Walter": 0.54, "Bo": 0.25, "Bruce": 0.21}, moves={"corner": (.45, 0, .90), "cheek": (.40, .70, .35), "lash": (0, .05, .18), "wing": (.60, .20, 0), "tip": (0, .55, .15), "brow_in": (0, 0, .30), "brow_mid": (0, 0, .25), "brow_out": (0, 0, -.20), "hollow": (.35, .35, 0)}, body="Jorge", body_cm={"Height": 172, "Waist": 104}, skin="Walter", texture=40, tone=(0.48, 0.58), hair="Hair_S_BobLayered", brows="Eyebrows_M_Unruly", eyes="Walter",
                      colour={"Melanin": 0.55, "Redness": 0.0, "Whiteness": 0.97, "Roughness": 0.60}, browed={"Melanin": 0.80, "Whiteness": 0.70}, weather=1.0, red={"nose": 0.72, "cheeks": 0.80, "ears": 0.50, "chin": 0.30, "forehead": 0.35, "under_eye": 0.15, "lips": 0.0}),
    # Mr Lisle, second lieutenant, 22 (the paintings mem-lisle-boat and mem-lisle-guns): thin and fair, a narrow face with a long upper lip and a pointed chin, brows that hardly show, pink at the nose. Nothing of Orlando, who is Ashby.
    "Lisle": dict(mix={"Victor": 0.34, "Mateo": 0.30, "Bruce": 0.12, "Lorenzo": 0.12, "Vivian": 0.12}, moves={"corner": (-.35, 0, -.15), "under": (0, 0, .25), "tip": (0, .30, .20), "chin": (0, .15, -.45), "jaw": (-.45, 0, 0), "angle": (-.50, 0, .20), "jowl": (-.55, 0, .05), "hollow": (-.40, -.25, 0)}, body="Mateo", body_cm={"Height": 178},
                  skin="Victor", texture=88, tone=(0.17, 0.46), hair="Hair_S_LowPonytail", brows="Eyebrows_M_Natural", eyes="Bruce", iris=(.75, .80, .85),
                  colour={"Melanin": 0.34, "Redness": 0.18, "Roughness": 0.60}, browed={"Melanin": 0.36, "Redness": 0.12}, weather=0.7, red={"nose": 0.62, "cheeks": 0.45, "ears": 0.42, "chin": 0.12, "forehead": 0.04, "under_eye": 0.05, "lips": -0.5}),
    # The four of 2026-12-30, for the night the hurt were brought off (docs/design/night-pictures.md, "The people"), as chosen among eight and nine trials on two quick sheets. The first mixes had too much of Epic's darker and rounder faces under a pale skin, and all four looked thirty.
    # Mr Rennie, the surgeon, 45, the man of the painting mem-surgeon: long and spare, sandy going grey, a dry eye. He wears no spectacles, for they are Renouf's mark. He is not to be Sir Edmund, who has more of Walter.
    "Rennie": dict(mix={"Walter": 0.50, "Orlando": 0.30, "Lorenzo": 0.30, "Bo": -0.10}, moves={"hollow": (-.50, -.40, 0), "jaw": (-.50, 0, .10), "angle": (-.55, 0, .20), "jowl": (-.40, 0, .10), "chin": (0, 0, -.35), "tip": (0, .30, -.20), "bridge": (0, .45, 0), "lid_out": (0, 0, -.12)}, body="Walter", body_cm={"Height": 181}, skin="Walter", texture=60, tone=(0.26, 0.56),
                   hair="Hair_S_BobLayered", brows="Eyebrows_M_Natural", eyes="Bruce", iris=(.75, .80, .80), colour={"Melanin": 0.42, "Redness": 0.32, "Whiteness": 0.58, "Roughness": 0.65}, browed={"Melanin": 0.45, "Redness": 0.30, "Whiteness": 0.20}, weather=0.35, red={"nose": 0.35, "cheeks": 0.35, "ears": 0.35, "chin": 0.10, "forehead": 0.10, "under_eye": 0.25, "lips": -0.4}),
    # Mr Rennie again, at 28 (the user, 2026-12-31, T298: "young ... not long established in the Navy as a surgeon"). Another man, and not the old one made smooth: narrow and bony, a long straight nose, a wide level mouth, sandy hair thick to the collar, a clear pale skin with some freckles. Of three mixes on the quick sheet this one was chosen (the other two, softer, are RennieThree and RennieFour, below), and his hair made darker. (`filmed`: in the film figure the same numbers came out copper, and the doctor, who stands across the table from him, is the red-haired one.) Not Mr Lisle, who is half Victor and Mateo, nor Mr Ashby (Orlando).
    "RennieTwo": dict(mix={"Bruce": 0.40, "Victor": 0.34, "Walter": 0.26}, moves={"hollow": (-.30, -.25, 0), "jaw": (-.30, 0, .05), "angle": (-.30, 0, .10), "jowl": (-.40, 0, .10), "tip": (0, .25, -.10), "bridge": (0, .35, 0), "chin": (0, .10, -.20)}, body="Mateo", body_cm={"Height": 180}, skin="Victor", texture=88, tone=(0.19, 0.50), freckles=(0.35, 0.40, 0.45, 0.35),
                      hair="Hair_S_BobLayered", brows="Eyebrows_M_Natural", eyes="Bruce", iris=(.60, .70, .70), colour={"Melanin": 0.62, "Redness": 0.62, "Whiteness": 0.0, "Roughness": 0.66}, filmed={"Melanin": 0.58, "Redness": 0.26}, browed={"Melanin": 0.66, "Redness": 0.26}, weather=0.15, red={"nose": 0.30, "cheeks": 0.35, "ears": 0.35, "chin": 0.05, "forehead": 0.05, "under_eye": 0.20, "lips": -0.4}),
    # M. de Kergoat, 46: big-boned and gone thin, a wide face, his nose once broken and set a little to his left. As he comes aboard he has a beard of some weeks, grizzled; at the captain's table he has shaved ("KergoatShaved", below).
    "Kergoat": dict(mix={"Bruce": 0.52, "Lorenzo": 0.26, "Dominic": 0.22}, moves={"bridge": (.22, .25, 0), "tip": (.08, .20, -.15), "hollow": (-.45, -.40, 0), "cheek": (0, -.25, 0), "bone": (.15, 0, 0), "lid_out": (0, 0, -.15)}, body="Walter", body_cm={"Height": 184, "Waist": 80}, skin="Walter", texture=8, tone=(0.34, 0.50),
                    hair="Hair_S_Casual", brows="Eyebrows_M_Full", eyes="Bruce", iris=(.50, .45, .40), beard="Beard_S_Full", moustache="Mustache_S_Full", colour={"Melanin": 0.80, "Redness": 0.0, "Whiteness": 0.55, "Roughness": 0.65}, browed={"Melanin": 0.95, "Whiteness": 0.10}, weather=0.6,
                    red={"nose": 0.35, "cheeks": 0.35, "ears": 0.30, "chin": 0.0, "forehead": 0.15, "under_eye": 0.30, "lips": -0.5}),
    # The royalists' doctor, 46, who has lived in the woods with a beaten band: from Morlaix or thereabouts: a broad freckled man with red hair and a fortnight's red beard.
    "Doctor": dict(mix={"Bruce": 0.44, "Jorge": 0.32, "Walter": 0.24}, moves={"hollow": (-.40, -.35, 0), "corner": (0, 0, -.15), "lid_out": (0, 0, -.18), "under": (0, 0, -.10)}, body="Jorge", body_cm={"Height": 180}, skin="Walter", texture=48, tone=(0.30, 0.52), freckles=(0.60, 0.50, 0.65, 0.45), hair="Hair_S_Casual", brows="Eyebrows_M_Full", eyes="Bruce", iris=(.60, .70, .65), beard="Beard_S_Full", moustache="Mustache_S_Full",
                   colour={"Melanin": 0.58, "Redness": 0.80, "Whiteness": 0.12, "Roughness": 0.70}, browed={"Melanin": 0.50, "Redness": 0.65}, weather=0.9, red={"nose": 0.45, "cheeks": 0.45, "ears": 0.40, "chin": 0.10, "forehead": 0.15, "under_eye": 0.15, "lips": -0.3}),
    # The eldest of the three nursing sisters, 61: small, square and brown, and not to be hurried. No hair is seen under her cap (coat/worn.py). Mademoiselle Corlay has a fifth of Grace.
    "SisterElder": dict(mix={"Grace": 0.46, "Vivian": 0.26, "Lorenzo": 0.28}, moves={"corner": (0, 0, -.15), "jowl": (.25, .05, -.25), "lid_out": (0, 0, -.22), "lid": (0, 0, -.12), "throat": (0, .20, -.20)}, body="Grace", body_cm={"Height": 155}, skin="Grace", texture=20, tone=(0.42, 0.54), hair=None, brows="Eyebrows_M_Natural", eyes="Kelvin", iris=(.50, .45, .40),
                        colour={"Melanin": 0.40, "Redness": 0.0, "Whiteness": 0.75, "Roughness": 0.60}, browed={"Melanin": 0.55, "Whiteness": 0.50}, weather=0.7, red={"nose": 0.30, "cheeks": 0.35, "ears": 0.20, "chin": 0.05, "forehead": 0.10, "under_eye": 0.20, "lips": -0.4}),
    # The youngest of the three, 24, a novice, slight and pale, with chapped lips: her one picture has her asleep. Her hair is seen at one side under the cap, and her brows are fair.
    "SisterYoung": dict(mix={"Celeste": 0.46, "Aera": 0.28, "Jelena": 0.26}, body="Celeste", body_cm={"Height": 158}, skin="Celeste", tone=(0.20, 0.42), hair="Hair_S_PulledBack", brows="Eyebrows_M_Natural", eyes="Bruce", iris=(.62, .60, .55), freckles=(0.25, 0.25, 0.45, 0.35),
                        colour={"Melanin": 0.42, "Redness": 0.10, "Roughness": 0.60}, browed={"Melanin": 0.34}, weather=0.5, red={"nose": 0.35, "cheeks": 0.25, "ears": 0.25, "chin": 0.05, "forehead": 0.05, "under_eye": 0.35, "lips": -0.5}),
    # Mr Thomas Hext, midshipman, 15, who counted the fleet: a small boy for it, a round forehead and a short nose, big ears, a chin that is not done yet. Not Mr Lisle, who is half Victor and Mateo. Neither he nor the next has been seen by the user.
    "Hext": dict(mix={"Lorenzo": 0.3, "Victor": 0.3, "Vivian": 0.2, "Bruce": 0.2}, moves={"jaw": (-0.5, 0, 0.25), "angle": (-0.6, 0, 0.3), "chin": (0, -0.25, 0.5), "jowl": (-0.2, 0.05, 0.2), "cheek": (0.2, 0.4, -0.1), "tip": (0, -0.35, 0.4), "bridge": (0, -0.35, 0), "lid": (0, 0, 0.12), "corner": (0.05, 0, 0.05)}, body="Mateo", body_cm={"Height": 160}, skin="Victor", texture=88, tone=(0.22, 0.46), freckles=(0.35, 0.35, 0.50, 0.40),
                 hair="Hair_S_Casual", brows="Eyebrows_M_Natural", eyes="Bruce", iris=(.55, .50, .42), colour={"Melanin": 0.50, "Redness": 0.22, "Roughness": 0.65}, filmed={"Melanin": 0.60, "Redness": 0.10}, browed={"Melanin": 0.50, "Redness": 0.14}, weather=0.35, red={"nose": 0.0, "cheeks": 0.45, "ears": 0.6, "chin": 0.05, "forehead": 0.0, "under_eye": 0.0, "lips": -0.9}),
    # Lord Spencer, First Lord of the Admiralty, 38: a tall spare man, with a long face and a high forehead. He lived; this is a mixture of ours by his age and no more, and no copy of any portrait of him.
    "Spencer": dict(mix={"Bruce": 0.30, "Victor": 0.35, "Walter": 0.35}, moves={"bridge": (0, .50, .10), "tip": (0, .45, -.25), "hollow": (-.60, -.45, 0), "jaw": (-.80, 0, .10), "angle": (-1.0, 0, .30), "jowl": (-.85, 0, .10), "chin": (0, .15, -.80), "lid_out": (0, 0, -.10), "brow_in": (0, 0, .30), "brow_mid": (0, 0, .15), "corner": (-.20, 0, .20)}, body="Mateo", body_cm={"Height": 183}, skin="Bruce", texture=72, tone=(0.20, 0.44),
                    hair="Hair_S_LowPonytail", brows="Eyebrows_M_Natural", eyes="Bruce", iris=(.60, .62, .60), colour={"Melanin": 0.52, "Redness": 0.22, "Whiteness": 0.42, "Roughness": 0.62}, browed={"Melanin": 0.60, "Redness": 0.14, "Whiteness": 0.0}, weather=0.1, red={"nose": 0.25, "cheeks": 0.30, "ears": 0.25, "chin": 0.05, "forehead": 0.05, "under_eye": 0.25, "lips": -0.5}),
}
PEOPLE["RennieThree"] = {**PEOPLE["RennieTwo"], "mix": {"Walter": 0.36, "Mateo": 0.34, "Kelvin": 0.30}}
PEOPLE["RennieFour"] = {**PEOPLE["RennieTwo"], "mix": {"Kelvin": 0.40, "Victor": 0.26, "Walter": 0.22, "Bruce": 0.12}}
PEOPLE["KergoatShaved"] = {k: v for k, v in PEOPLE["Kergoat"].items() if k not in ("beard", "moustache")}
if os.environ.get("TRIALS"):       # {"AbbeTwo_a": {"of": "AbbeTwo", "hair": ...}}: the same man with some things otherwise, to choose among on a quick sheet (sheet.py)
    for name, other in json.load(open(os.environ["TRIALS"])).items(): PEOPLE[name] = {**PEOPLE[other.pop("of")], **other}
WHO = os.environ.get("MAN", "Ashby")
HIM = PEOPLE[WHO]
FOLDER, HAIR, RED = f"/Game/{WHO}/", HIM["colour"], HIM["red"]
# Traced, hair is lighter and redder than the quick renderer has it.
FILM_HAIR = {**HAIR, **HIM.get("filmed", {}), **{"Ashby": {"Melanin": 0.74, "Redness": 0.0}, "Carrow": {"Redness": 0.0}}.get(WHO, {})}
FILM_BROWS = {**FILM_HAIR, **HIM.get("browed", {}), **{"Carrow": {"Melanin": 0.45, "Whiteness": 0.30}}.get(WHO, {})}      # an old man's brows keep their colour longer than his head
MEN = {WHO: HIM}
if os.environ.get("TRY"):      # TRY=0,0.5,1 makes him once for each strength of weather
    MEN = {"%s_w%s" % (WHO, w.replace(".", "")): dict(HIM, weather=float(w)) for w in os.environ["TRY"].split(",")}

people = unreal.get_editor_subsystem(unreal.MetaHumanCharacterEditorSubsystem)
assets = unreal.EditorAssetLibrary


def coefficients(name):
    face = unreal.load_asset(PRESETS + name)
    if not people.try_add_object_to_edit(face): raise RuntimeError("cannot read " + name)
    try: return list(people.get_face_model_coefficients(face))
    finally: people.remove_object_to_edit(face)


# Points of a face by name, in centimetres from the tip of the nose: to his left (told for one side, and taken for both), forward, up. Epic numbers them afresh for each face, so they are found by where they are.
FEATURES = {"tip": (0, 0, 0), "bridge": (0, -1.8, 3.4), "brow": (0, -2.6, 6.3), "under": (0, -1.7, -1.4), "wing": (2.0, -2.6, -.1), "chin": (0, -2.9, -8.0), "throat": (0, -8.5, -10.6), "corner": (3.65, -3.7, -2.1), "jowl": (4.5, -6.25, -7.4),
            "jaw": (7.1, -11.5, -5.0), "angle": (8.0, -13.4, -1.9), "hollow": (6.0, -6.8, -3.6), "cheek": (6.1, -5.5, 1.1), "bone": (7.8, -9.1, 3.3), "lid": (3.5, -3.9, 5.0), "lid_in": (2.75, -3.9, 5.1), "lid_out": (4.35, -4.0, 4.95), "lash": (3.5, -4.1, 3.7), "brow_in": (1.4, -2.6, 6.4), "brow_mid": (4.2, -3.3, 6.5), "brow_out": (6.2, -5.6, 5.7), "temple": (8.75, -14.6, 9.8)}


def moved(man, moves):
    """The points these names mean on this face, and how far each goes: outward is outward on both sides."""
    marks = people.get_face_landmarks(man); tip = max(marks, key=lambda p: p.y); wide = 1.0; out = {}
    for name, (dx, dy, dz) in moves.items():
        x, y, z = FEATURES[name]
        for side in (1, -1) if x else (0,):
            at = (tip.x + side * x, tip.y + y, tip.z + z)
            far, k = min((math.dist(at, (p.x, p.y, p.z)), k) for k, p in enumerate(marks))
            if far > 1.6 or k in out: unreal.log_warning("AYP no point for %s on this face (the nearest is %.1f cm off)" % (name, far)); continue
            out[k] = ((side or 1) * dx, dy, dz)      # and a point on the middle line to his left
    return out


def measured(man, wants):
    """His body to these measures, in centimetres, by Epic's own names for them (a part of the name will do): what he is not told of follows along."""
    all_ = list(people.get_body_constraints(man)); unreal.log("AYP body: " + "; ".join("%s %.0f (%.0f to %.0f)" % (c.name, c.target_measurement, c.min_measurement, c.max_measurement) for c in all_))
    for c in all_:
        for name, cm in wants.items():
            if str(c.name).lower() == name.lower(): c.is_active, c.target_measurement = True, cm
    people.set_body_constraints(man, all_); people.commit_body_state(man)
    unreal.log("AYP body now: " + "; ".join("%s %.0f" % (c.name, c.target_measurement) for c in people.get_body_constraints(man) if c.is_active))


def key_of(man, slot, item):
    return man.internal_collection.try_add_item_from_wardrobe_item(slot, unreal.load_asset(GROOMS + item))


def redden(skin, w, red=None):
    """The sea's red in his face, at strength w: each part of it, and the mottling: broken colour, faint, and brown as much as red. At 8k, and lit so that the pores
    show, the first of it (0.30 strong, saturation 0.75, tone 0.30) was a rash; what had passed for a bloom was the blur of a coarse skin."""
    accents = skin.accents
    for part, far in (red or RED).items():
        region = accents.get_editor_property(part)
        region.redness, region.saturation, region.lightness = 0.5 + 0.5 * far * w, 0.5 + 0.15 * far * w, 0.5 - 0.10 * far * w
        accents.set_editor_property(part, region)
    skin.accents = accents
    spots = skin.freckles
    spots.mask = unreal.MetaHumanCharacterFrecklesMask.TYPE3 if w else unreal.MetaHumanCharacterFrecklesMask.NONE
    spots.density, spots.strength, spots.saturation, spots.tone_shift = 0.45, 0.12 * w, 0.45, 0.55
    skin.freckles = spots


def weather(man, w):
    """Another strength of it, on a man already made and open to be edited."""
    skin = man.get_editor_property("skin_settings"); redden(skin, w); people.commit_skin_settings(man, skin)


def build_one(name, how, parts):
    path = f"/Game/{name.split('_')[0]}/{name}"
    if assets.does_asset_exist(path): assets.delete_asset(path)
    man = assets.duplicate_asset(PRESETS + how["body"], path)
    if not people.try_add_object_to_edit(man): raise RuntimeError("cannot edit " + path)
    try:
        people.remove_face_rig(man)
        mix = how["mix"]
        people.set_face_model_coefficients(man, [sum(s * parts[n][i] for n, s in mix.items()) for i in range(len(next(iter(parts.values()))))])
        if how.get("marks"):                    # points of his face moved, in centimetres: to his left, forward, up (sheet.py with LANDMARKS=1 says where each is)
            people.translate_face_landmarks(man, list(how["marks"]), [unreal.Vector(*d) for d in how["marks"].values()])
        if how.get("moves"):                    # the same by the names of FEATURES
            by = moved(man, how["moves"]); people.translate_face_landmarks(man, list(by), [unreal.Vector(*d) for d in by.values()])
        people.commit_face_state(man)
        if how.get("body_cm"): measured(man, how["body_cm"])       # after his face, for his head goes with his height
        skin, his = man.get_editor_property("skin_settings"), unreal.load_asset(PRESETS + how["skin"]).get_editor_property("skin_settings").skin
        own = skin.skin
        own.face_texture_index, own.roughness = how.get("texture", his.face_texture_index), 1.06      # texture: one of Epic's skins by its number (sheet.py with SKINS), if it is nobody's
        own.u, own.v = how["tone"]
        skin.skin = own
        redden(skin, how["weather"], how["red"])
        if how.get("freckles"):
            spots = skin.freckles; spots.mask = getattr(unreal.MetaHumanCharacterFrecklesMask, "TYPE%d" % how.get("spots", 1)); spots.density, spots.strength, spots.saturation, spots.tone_shift = how["freckles"]; skin.freckles = spots
        people.commit_skin_settings(man, skin)
        if how.get("eyes"):
            eyes = unreal.load_asset(PRESETS + how["eyes"]).get_editor_property("eyes_settings")
            for side in ("eye_left", "eye_right") if how.get("iris") else ():
                eye = eyes.get_editor_property(side); iris = eye.iris; iris.global_tint = unreal.LinearColor(*how["iris"], 1); eye.iris = iris; eyes.set_editor_property(side, eye)
            people.commit_eyes_settings(man, eyes); people.commit_makeup_settings(man, unreal.MetaHumanCharacterMakeupSettings())      # Epic's women are painted
        worn = man.internal_collection.default_instance
        none = unreal.MetaHumanPaletteItemKey()
        for slot, key in (("Hair", key_of(man, "Hair", "Hair/WI_" + how["hair"]) if how.get("hair") else none), ("Eyebrows", key_of(man, "Eyebrows", "Eyebrows/WI_" + how["brows"])),
                          ("Beard", key_of(man, "Beard", "Beards/WI_" + how["beard"]) if how.get("beard") else none), ("Mustache", key_of(man, "Mustache", "Mustaches/WI_" + how["moustache"]) if how.get("moustache") else none)):
            worn.set_single_slot_selection(slot_name=slot, item_key=key)
    finally:
        people.remove_object_to_edit(man)
    unreal.log("AYP built %s, saved %s" % (path, assets.save_asset(path, only_if_is_dirty=False)))


def build(names=None):
    """Makes afresh the man MAN says, or all of these."""
    men = {n: PEOPLE[n] for n in names} if names else MEN
    parts = {n: coefficients(n) for n in {n for how in men.values() for n in how["mix"]}}
    for name, how in men.items(): build_one(name, how, parts)


def dress(man, who=WHO):
    """The colour of his hair and brows. It can be set only once he is put together in a level."""
    HAIR = PEOPLE[who]["colour"]
    worn = people.get_preview_collection(man).default_instance      # the one on show, not the one saved
    for slot in worn.get_slot_selection_data():
        if str(slot.selection.slot_name) not in ("Hair", "Eyebrows", "Beard", "Mustache"): continue
        found = worn.get_instance_parameters(item_path=unreal.MetaHumanPaletteItemPath(item_key=slot.selection.selected_item))
        for p in found:
            its = {**HAIR, **PEOPLE[who].get("browed", {})} if str(slot.selection.slot_name) == "Eyebrows" else HAIR
            if str(p.name) in its: p.set_float(value=its[str(p.name)])
        unreal.log("AYP %s can take: %s" % (slot.selection.slot_name, ", ".join(sorted(str(p.name) for p in found))))
    people.on_edit_preview_collection(man)
