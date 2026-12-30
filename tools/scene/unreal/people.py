"""The game's people as MetaHumans, each made from Epic's own ready-made faces, mixed so that he is none of them. Clean shaven and their hair tied, as
officers' was in 1796. MAN=<name> says which; build() makes him afresh and saves him (which takes his rig away: rig.py), and needs no sign-in."""
import os, unreal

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
    **{"Prince" + n: dict(mix=mix, body="Victor", skin="Victor", texture=8, tone=(0.24, 0.38), hair="Hair_S_LowPonytail", brows="Eyebrows_M_Natural", eyes="Bruce", iris=(.50, .45, .40),
                          colour={"Melanin": 0.35, "Redness": 0.0, "Whiteness": 0.85, "Roughness": 0.75}, filmed={"Melanin": 0.80, "Redness": 0.0, "Whiteness": 0.85, "MelaninVariationFine": 0.15}, browed={"Melanin": 0.95, "Whiteness": 0.10}, weather=0.15,
                          red={"nose": 0.15, "cheeks": 0.30, "ears": 0.20, "chin": 0.0, "forehead": 0.05, "under_eye": 0.25, "lips": -0.4})
       for n, mix in {"One": {"Victor": 0.46, "Vivian": 0.24, "Walter": 0.30}, "Two": {"Victor": 0.34, "Mateo": 0.20, "Walter": 0.46}, "Three": {"Walter": 0.44, "Vivian": 0.38, "Victor": 0.18}}.items()},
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
    "AbbeOne": dict(mix={"Mateo": 0.46, "Victor": 0.38, "Walter": 0.16}, body="Mateo", skin="Mateo", texture=20, tone=(0.42, 0.62), hair="Hair_S_Casual", brows="Eyebrows_M_Dense", eyes="Kelvin", iris=(.40, .33, .26), beard="Beard_S_Stubble", moustache="Mustache_S_Stubble",
                 colour={"Melanin": 1.0, "Redness": 0.0, "Roughness": 0.55}, browed={"Melanin": 1.0}, weather=0.15, red={"nose": 0.15, "cheeks": 0.05, "ears": 0.20, "chin": 0.0, "forehead": 0.0, "under_eye": 0.30, "lips": -0.7}),
    "AbbeTwo": dict(mix={"Victor": 0.52, "Mateo": 0.24, "Lorenzo": 0.24}, body="Mateo", skin="Victor", texture=20, tone=(0.40, 0.60), hair="Hair_S_Casual", brows="Eyebrows_M_Dense", eyes="Kelvin", iris=(.40, .33, .26), beard="Beard_S_Stubble", moustache="Mustache_S_Stubble",
                 colour={"Melanin": 1.0, "Redness": 0.0, "Roughness": 0.55}, browed={"Melanin": 1.0}, weather=0.15, red={"nose": 0.15, "cheeks": 0.05, "ears": 0.20, "chin": 0.0, "forehead": 0.0, "under_eye": 0.30, "lips": -0.7}),
    # Mademoiselle Corlay, 27: a square brown face with a straight look, wind-burnt, freckled; no beauty. Her hair is drawn back to the nape, and a linen cap goes over it (coat/worn.py).
    "Corlay": dict(mix={"Jelena": 0.34, "Grace": 0.20, "Mikel": 0.26, "Orlando": 0.20}, body="Jelena", skin="Jelena", tone=(0.40, 0.55), hair="Hair_S_LowPonytail", brows="Eyebrows_M_Natural", eyes="Bruce", iris=(.75, .70, .60), freckles=(0.55, 0.45, 0.55, 0.45),
                   colour={"Melanin": 0.92, "Redness": 0.10, "Roughness": 0.60}, browed={"Melanin": 1.0, "Redness": 0.05, "OpacityNear": 1.0, "RootFade": 0, "MelaninVariationFine": 0.10}, weather=0.6, red={"nose": 0.35, "cheeks": 0.50, "ears": 0.20, "chin": 0.10, "forehead": 0.15, "under_eye": 0.05, "lips": -0.2},
                   marks={46: (-.45, 0, -.05), 68: (.45, 0, -.05), 45: (-.10, 0, 0), 67: (.10, 0, 0), 64: (0, -.05, -.05)}),
    # Jean Renouf of Gorey, 50, a smuggler: the face first made for the abbe, which the user chose for him (2026-12-29), without the spectacles and with more weather in it.
    "Renouf": dict(mix={"Jorge": 0.40, "Bruce": 0.25, "Walter": 0.35}, body="Jorge", skin="Jorge", texture=48, tone=(0.44, 0.56), hair="Hair_S_HairLoss", brows="Eyebrows_M_Messy", eyes="Orlando", iris=(.75, .75, .75), beard="Beard_S_Stubble", moustache="Mustache_S_Stubble",
                   colour={"Melanin": 0.85, "Redness": 0.0, "Whiteness": 0.60, "Roughness": 0.60}, browed={"Melanin": 0.85, "Whiteness": 0.40}, weather=0.75, red={"nose": 0.45, "cheeks": 0.48, "ears": 0.35, "chin": 0.15, "forehead": 0.22, "under_eye": 0.15, "lips": -0.3}),
    # Mr Josiah Penhallow, the master, near sixty. The user, 2026-12-29: "a bit chubbier and jolly", on the way to Santa Claus, with "no beard and not that fat but jollier and reddish complexion from being in the
    # sea for his life". So Jorge's cheeks in Walter's face, no hair on his chin, and the red all the way up. Not yet seen. His coat is to be cut again for his new body.
    "Penhallow": dict(mix={"Walter": 0.46, "Jorge": 0.34, "Bruce": 0.20}, body="Bruce", skin="Walter", texture=52, tone=(0.48, 0.58), hair="Hair_S_BobLayered", brows="Eyebrows_M_Unruly", eyes="Walter",
                      colour={"Melanin": 0.75, "Redness": 0.0, "Whiteness": 0.92, "Roughness": 0.60}, browed={"Melanin": 0.80, "Whiteness": 0.70}, weather=1.0, red={"nose": 0.72, "cheeks": 0.80, "ears": 0.50, "chin": 0.30, "forehead": 0.35, "under_eye": 0.15, "lips": 0.0}),
}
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
        people.commit_face_state(man)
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
        for slot, key in (("Hair", key_of(man, "Hair", "Hair/WI_" + how["hair"])), ("Eyebrows", key_of(man, "Eyebrows", "Eyebrows/WI_" + how["brows"])),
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
