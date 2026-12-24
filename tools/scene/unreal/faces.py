"""The looks a face can wear in the talks, for the studio. A look is how far each muscle goes (MetaHuman's names, 0 to 1; both sides alike unless it ends
in L or R), how the head is held (degrees: turn to his left, nod down, lean to his left), and where the camera stands (degrees round toward his left).
They are held in: these are officers in front of an officer, and a photograph shows the half of what a man means to show."""
import unreal

FOLDER = "/Game/Looks"
LOOKS = {
    # Hears you out.
    "plain": dict(head=(4, 2, 0), eyes=(0, 0), look=16, face=dict(browLateral=.10, eyeSquintInner=.12, mouthPressU=.08, mouthPressD=.08)),
    # The offer comes to him; or a kind word. Glad, and trying not to be seen to be.
    "glad": dict(head=(6, 3, -2), eyes=(0, 0), look=20, face=dict(browRaiseIn=.12, browRaiseOuter=.22, eyeCheekRaise=.42, eyeSquintInner=.18, mouthCornerPull=.34, mouthDimple=.30, mouthPressU=.22, mouthPressD=.22, noseNasolabialDeepen=.20)),
    # Ashamed of being glad, or caught in a doubt: he looks at the table.
    "abashed": dict(head=(10, 11, -3), eyes=(6, 26), look=12, face=dict(browRaiseIn=.34, browLateral=.16, eyeBlink=.18, mouthPressU=.36, mouthPressD=.36, mouthDimple=.16, jawChinRaiseD=.18)),
    # Passed over, or leaned on. It is in the brows, and he has shut his mouth on it.
    "hurt": dict(head=(-3, 5, 2), eyes=(-14, 14), look=22, face=dict(browRaiseIn=.40, browLateral=.34, browDown=.10, eyeSquintInner=.26, mouthPressU=.30, mouthPressD=.30, mouthCornerDepress=.10, jawChinRaiseD=.14, jawClench=.4)),
    # He weighs you.
    "wary": dict(head=(-6, 4, 3), eyes=(5, -3), look=24, face=dict(browDown=.30, browLateral=.24, browRaiseOuterL=.26, eyeSquintInner=.40, mouthPressU=.26, mouthPressD=.26, mouthCornerPullL=.10, jawClench=.35)),
    # Something dry has occurred to him.
    "amused": dict(head=(8, 4, -5), eyes=(-4, -2), look=14, face=dict(browRaiseOuterL=.42, browRaiseInL=.20, browDownR=.10, eyeCheekRaise=.30, eyeSquintInner=.22, mouthCornerPullL=.44, mouthDimpleL=.50, mouthCornerPullR=.14, mouthPressU=.24, mouthPressD=.24, noseNasolabialDeepenL=.3)),
    # Out of the window, at the ships.
    "harbour": dict(head=(26, -1, 0), eyes=(9, -1), look=-42, face=dict(browRaiseIn=.14, browLateral=.10, eyeSquintInner=.30, eyeLowerLidUp=.20, jawOpen=.012)),
    # He has made up his mind, and says it.
    "resolved": dict(head=(1, -1, 0), eyes=(0, 1), look=18, face=dict(browLateral=.26, browDown=.20, eyeWiden=.06, eyeSquintInner=.16, mouthLipsTightenU=.24, mouthLipsTightenD=.24, jawOpen=.03, jawClench=.2)),
}
ALONE = ("jawOpen", "jawLeft", "jawRight", "jawFwd", "mouthLeft", "mouthRight")


def curves(look):
    out = {}
    for k, v in look["face"].items():
        for n in ([k] if k in ALONE or k[-1] in "LR" else [k + "L", k + "R"]): out[n] = max(out.get(n, 0), v)
    side, down = look["eyes"]                                       # degrees; a whole look aside is about 40
    for e in "LR":
        out[("eyeLookLeft" if side > 0 else "eyeLookRight") + e] = abs(side) / 40
        out[("eyeLookDown" if down > 0 else "eyeLookUp") + e] = abs(down) / 40
        if down > 0: out["eyeBlink" + e] = out.get("eyeBlink" + e, 0) + down / 40 * 0.45      # the lid goes down with the eye
    return out


def make(name, face):
    """The look as an animation two frames long, for this face's own skeleton."""
    skeleton = face.get_skeletal_mesh_asset().get_editor_property("skeleton")
    path = f"{FOLDER}/L_{name}"
    if unreal.EditorAssetLibrary.does_asset_exist(path): unreal.EditorAssetLibrary.delete_asset(path)
    f = unreal.AnimSequenceFactory()
    f.set_editor_property("target_skeleton", skeleton)
    seq = unreal.AssetToolsHelpers.get_asset_tools().create_asset(f"L_{name}", FOLDER, unreal.AnimSequence, f)
    look, lib, c = LOOKS[name], unreal.AnimationLibrary, seq.get_editor_property("controller")
    c.set_frame_rate(unreal.FrameRate(30, 1)); c.set_number_of_frames(unreal.FrameNumber(30))
    for k, v in curves(look).items():
        n = "CTRL_expressions_" + k
        lib.add_curve(seq, n, unreal.RawCurveTrackTypes.RCT_FLOAT, False)
        lib.add_float_curve_key(seq, n, 0, v); lib.add_float_curve_key(seq, n, 1, v)
    turn, nod, lean = look["head"]
    P = unreal.RelativeTransformSpace.RTS_PARENT_BONE_SPACE
    for bone, share in (("neck_01", 0.2), ("neck_02", 0.3), ("head", 0.5)):
        t = REST.setdefault(bone, face.get_socket_transform(bone, P))
        whole = face.get_socket_transform(bone, unreal.RelativeTransformSpace.RTS_COMPONENT)
        # Turned about the figure's own axes (z up, y before him), carried into the joint's.
        to = lambda axis, a: unreal.MathLibrary.quat_make_from_euler(unreal.Vector(0, 0, 0)) if not a else unreal.MathLibrary.rotator_from_axis_and_angle(whole.rotation.unrotate_vector(axis), a).quaternion()
        q = t.rotation
        for axis, a in ((unreal.Vector(0, 0, 1), -turn), (unreal.Vector(1, 0, 0), -nod), (unreal.Vector(0, 1, 0), lean)): q = q.multiply(to(axis, a * share)) if hasattr(q, "multiply") else q * to(axis, a * share)
        c.add_bone_curve(bone)
        c.set_bone_track_keys(bone, [t.translation] * 31, [q] * 31, [t.scale3d] * 31)
    unreal.EditorAssetLibrary.save_loaded_asset(seq)
    return seq


REST = {}


def wear(name, actor):
    """Puts the look on his face; gives back where the camera should stand."""
    for f in actor.get_components_by_class(unreal.SkeletalMeshComponent):
        if f.get_name() == "Face":
            seq = make(name, f)
            f.set_update_animation_in_editor(True)
            f.set_animation_mode(unreal.AnimationMode.ANIMATION_SINGLE_NODE)
            f.play_animation(seq, True)
            unreal.log("AYP look %s: %d muscles" % (name, len(curves(LOOKS[name]))))
    return LOOKS[name]["look"]
