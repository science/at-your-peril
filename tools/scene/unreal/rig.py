"""Rig one MetaHuman face, fetch its skin at 2k and save it, with nobody at the keyboard.
Run by Unreal's own Python. FACE is the asset's path; the Epic sign-in must have been made once by hand."""
import os, time, unreal

path = os.environ.get("FACE", "/Game/Trial/Face")
face = unreal.load_asset(path)
people = unreal.get_editor_subsystem(unreal.MetaHumanCharacterEditorSubsystem)
if not face or not people.try_add_object_to_edit(face):
    raise RuntimeError("cannot edit " + path)
try:
    t = time.time()
    rig = unreal.MetaHumanCharacterAutoRiggingRequestParams()
    rig.blocking, rig.report_progress = True, False
    rig.rig_type = unreal.MetaHumanRigType.JOINTS_AND_BLEND_SHAPES
    people.request_auto_rigging(face, rig)
    unreal.log("AYP rigged in %.0f s" % (time.time() - t))
    t = time.time()
    skin = unreal.MetaHumanCharacterTextureRequestParams()
    skin.blocking, skin.report_progress = True, False
    people.request_texture_sources(face, skin)
    unreal.log("AYP skin in %.0f s" % (time.time() - t))
finally:
    if people.is_object_added_for_editing(face):
        people.remove_object_to_edit(face)
unreal.log("AYP saved %s" % unreal.EditorAssetLibrary.save_asset(path, only_if_is_dirty=False))
