"""Blender: PLY を読んで Decimate（折りたたみ）で点を減らして PLY に書く。doll-hands-feet.py から呼ぶ"""
import sys

import bpy

a, b, ratio = sys.argv[sys.argv.index("--") + 1 :]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.wm.ply_import(filepath=a)
ob = bpy.context.selected_objects[0]
bpy.context.view_layer.objects.active = ob
m = ob.modifiers.new("dec", "DECIMATE")
m.ratio = float(ratio)
m.use_collapse_triangulate = True
bpy.ops.object.modifier_apply(modifier=m.name)
bpy.ops.wm.ply_export(filepath=b, export_selected_objects=True, export_normals=False, export_uv=False, apply_modifiers=True, ascii_format=False, export_triangulated_mesh=True)
print("DONE decimate", len(ob.data.vertices))
