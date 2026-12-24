"""Has one man made as Epic makes a figure for film, in place of the quick preview the first stills were taken of: his skin fetched from Epic's service at its
finest (8k for the face), and the whole of him put together by the "UE Cine" pipeline. It needs his rig and the Epic sign-in (rig.py).
  MAN=Ashby  SKIN=8k|4k|2k ("" to keep what he has)  BUILD=1 (0 to fetch only)  WEATHER=0.4 (another strength of the sea's red, people.py)
He is built in /Game/Cine/<MAN>. At the end it lists the size of every picture on his face, since the pipeline can bake a fine skin down without a word."""
import os, sys, time, unreal

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import people as cast

who, fine = os.environ["MAN"], os.environ.get("SKIN", "8k")
path, home = f"/Game/{who}/{who}", "/Game/Cine"
people, assets = unreal.get_editor_subsystem(unreal.MetaHumanCharacterEditorSubsystem), unreal.EditorAssetLibrary
man = unreal.load_asset(path)
if not man or not people.try_add_object_to_edit(man): raise RuntimeError("cannot edit " + path)
try:
    if os.environ.get("WEATHER"): cast.weather(man, float(os.environ["WEATHER"])); unreal.log("AYP weather, saved %s" % assets.save_asset(path, only_if_is_dirty=False))
    if fine:
        size = {"2k": unreal.RequestTextureResolution.RES2K, "4k": unreal.RequestTextureResolution.RES4K, "8k": unreal.RequestTextureResolution.RES8K}
        skin = man.get_editor_property("skin_settings"); want = skin.get_editor_property("desired_texture_sources_resolutions")
        for k in ("face_albedo", "face_normal", "face_cavity"): want.set_editor_property(k, size[fine])
        for k in ("face_animated_maps", "body_albedo", "body_normal"): want.set_editor_property(k, size["4k" if fine != "2k" else "2k"])
        skin.set_editor_property("desired_texture_sources_resolutions", want); people.commit_skin_settings(man, skin)
        got = man.get_editor_property("skin_settings").get_editor_property("desired_texture_sources_resolutions"); unreal.log("AYP asks for %s" % got.get_editor_property("face_albedo"))
        t, ask = time.time(), unreal.MetaHumanCharacterTextureRequestParams()
        ask.blocking, ask.report_progress = True, False
        people.request_texture_sources(man, ask)
        unreal.log("AYP %s's skin at %s in %.0f s; saved %s" % (who, fine, time.time() - t, assets.save_asset(path, only_if_is_dirty=False)))
    if os.environ.get("BUILD", "1") == "1":
        t, how = time.time(), unreal.MetaHumanCharacterEditorBuildParameters()
        how.pipeline_type, how.absolute_build_path, how.common_folder_path = unreal.MetaHumanDefaultPipelineType.CINEMATIC, home, home + "/Common"
        how.enable_wardrobe_item_validation = False
        unreal.log("AYP can be built: %s" % people.can_build_meta_human(man, True))
        try: people.build_meta_human(man, how)
        except RuntimeError as e: unreal.log_warning("AYP the build complained: " + str(e)[:300])      # Python is told of any error logged on the way, even in a part a still does not need
        if not assets.does_asset_exist(f"{home}/{who}/BP_{who}"): raise RuntimeError("he was not built")
        unreal.log("AYP built in %.0f s; saved %s" % (time.time() - t, assets.save_directory(home, only_if_is_dirty=True)))
finally:
    if people.is_object_added_for_editing(man): people.remove_object_to_edit(man)
for a in sorted(x for x in assets.list_assets(home + "/" + who) if "/T_Head_" in x or "/T_Body_" in x or "/BP_" in x):
    o = unreal.load_asset(a); more = ""
    if isinstance(o, unreal.Texture2D): more = "%d x %d" % (o.blueprint_get_size_x(), o.blueprint_get_size_y())
    unreal.log("AYP made %s %s %s" % (type(o).__name__, a.split(".")[0], more))
