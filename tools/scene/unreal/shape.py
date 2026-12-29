"""Write the shape of a figure (as he stands in the studio, in centimetres) and the places of his joints, for fitting a coat in Blender.
FACE the asset, OUT a folder outside the repository: the shape is Epic's content and stays on this machine."""
import json, os, unreal

path, out = os.environ["FACE"], os.environ["OUT"]
people = unreal.get_editor_subsystem(unreal.MetaHumanCharacterEditorSubsystem)
face = unreal.load_asset(path)
if not people.try_add_object_to_edit(face): raise RuntimeError("cannot edit " + path)
unreal.EditorLoadingAndSavingUtils.new_blank_map(False)
actor = people.spawn_meta_human_actor(face)
people.assemble_for_preview(face)
name = path.split("/")[-1]
joints = {}
for c in actor.get_components_by_class(unreal.SkeletalMeshComponent):
    n = c.get_num_bones()
    unreal.log("AYP part %s: %d joints, mesh %s" % (c.get_name(), n, c.get_skeletal_mesh_asset()))
    if not c.get_skeletal_mesh_asset(): continue
    if c.get_name().lower().startswith("body") or not joints:
        for i in range(n):
            b = str(c.get_bone_name(i)); p = c.get_socket_location(b); joints[b] = [p.x, p.y, p.z]
    mesh = unreal.DynamicMesh()
    try:
        got = unreal.GeometryScript_SceneUtils.copy_mesh_from_component(c, mesh, unreal.GeometryScriptCopyMeshFromComponentOptions(), True)
        verts = unreal.GeometryScript_List.convert_vector_list_to_array(unreal.GeometryScript_MeshQueries.get_all_vertex_positions(mesh, False)[1] if isinstance(unreal.GeometryScript_MeshQueries.get_all_vertex_positions(mesh, False), tuple) else unreal.GeometryScript_MeshQueries.get_all_vertex_positions(mesh, False))
        tris = unreal.GeometryScript_MeshQueries.get_all_triangle_indices(mesh, False)
        tris = tris[1] if isinstance(tris, tuple) else tris
        tris = unreal.GeometryScript_List.convert_triangle_list_to_array(tris)
        with open(os.path.join(out, "%s-%s.obj" % (name, c.get_name())), "w") as f:
            for v in verts: f.write("v %.4f %.4f %.4f\n" % (v.x, v.y, v.z))
            for t in tris: f.write("f %d %d %d\n" % (t.x + 1, t.y + 1, t.z + 1))
        unreal.log("AYP wrote %s: %d points" % (c.get_name(), len(verts)))
    except Exception as e:
        unreal.log_warning("AYP could not write %s: %s" % (c.get_name(), e))
marks = [[p.x, p.y, p.z] for p in people.get_face_landmarks(face)]       # where the points of his face are, for what he wears on it (coat/worn.py)
json.dump(marks, open(os.path.join(out, name + "-marks.json"), "w"))
json.dump(joints, open(os.path.join(out, name + "-joints.json"), "w"), indent=0)
unreal.log("AYP joints %d" % len(joints))
people.remove_object_to_edit(face)
