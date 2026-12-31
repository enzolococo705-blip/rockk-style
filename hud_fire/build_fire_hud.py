import bpy, bmesh, os
d = os.path.abspath("hud_fire")
bpy.ops.wm.read_factory_settings(use_empty=True)
def mk_mat(name, col, met=0.0, rough=0.35, em=None, ems=0.0, img=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes.get("Principled BSDF")
    b.inputs["Base Color"].default_value = col
    b.inputs["Metallic"].default_value = met
    b.inputs["Roughness"].default_value = rough
    if em and "Emission Color" in b.inputs:
        b.inputs["Emission Color"].default_value = em
        b.inputs["Emission Strength"].default_value = ems
    if img and os.path.exists(img):
        tx = nt.nodes.new("ShaderNodeTexImage"); tx.image = bpy.data.images.load(img)
        nt.links.new(tx.outputs["Color"], b.inputs["Base Color"])
        if "Emission Color" in b.inputs:
            nt.links.new(tx.outputs["Color"], b.inputs["Emission Color"])
            b.inputs["Emission Strength"].default_value = 0.65
    return m
m_scr = mk_mat("FITS_Screen", (1,1,1,1), 0.0, 0.25, img=os.path.join(d, "fire_hud_ui_it.png"))
m_body = mk_mat("FITS_Carbon", (0.035,0.042,0.068,1), 0.72, 0.30)
m_gold = mk_mat("FITS_Gold", (0.95,0.68,0.16,1), 0.92, 0.20)
m_cyan = mk_mat("FITS_Cyan", (0.15,0.80,1.0,1), 0.1, 0.20, (0.15,0.80,1.0,1), 1.6)
me = bpy.data.meshes.new("FITS_Screen_Me"); bm = bmesh.new()
vs = [bm.verts.new((-0.0082,0.272,-0.136)), bm.verts.new((-0.0082,-0.272,-0.136)), bm.verts.new((-0.0082,-0.272,0.136)), bm.verts.new((-0.0082,0.272,0.136))]
f = bm.faces.new(vs); f.material_index = 0
uv = bm.loops.layers.uv.new("UVMap")
for lp, c in zip(f.loops, [(0,0),(1,0),(1,1),(0,1)]): lp[uv].uv = c
bm.to_mesh(me); bm.free()
scr = bpy.data.objects.new("FIRE_IN_THE_SKY_HUD", me)
bpy.context.collection.objects.link(scr); scr.data.materials.append(m_scr)
parts = [scr]
def box(nm, mat, loc, sz, bev=0.002):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc)
    o = bpy.context.active_object; o.name = nm; o.scale = sz
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bev > 0:
        md = o.modifiers.new("B", "BEVEL"); md.width = bev; md.segments = 2
        bpy.ops.object.modifier_apply(modifier="B")
    if not o.data.uv_layers: o.data.uv_layers.new(name="UVMap")
    o.data.materials.append(mat); parts.append(o)
box("Body", m_body, (0.002,0,0), (0.018,0.584,0.304), 0.005)
box("TopLip", m_body, (-0.008,0,0.144), (0.006,0.574,0.016), 0.0018)
box("BotLip", m_body, (-0.008,0,-0.144), (0.006,0.574,0.016), 0.0018)
box("LeftLip", m_body, (-0.008,0.280,0), (0.006,0.018,0.276), 0.0018)
box("RightLip", m_body, (-0.008,-0.280,0), (0.006,0.018,0.276), 0.0018)
box("GTop", m_gold, (-0.0088,0,0.1375), (0.003,0.548,0.0035), 0.0008)
box("GBot", m_gold, (-0.0088,0,-0.1375), (0.003,0.548,0.0035), 0.0008)
box("GLeft", m_gold, (-0.0088,0.2735,0), (0.003,0.0035,0.278), 0.0008)
box("GRight", m_gold, (-0.0088,-0.2735,0), (0.003,0.0035,0.278), 0.0008)
box("CyanL", m_cyan, (-0.009,0.288,0), (0.004,0.004,0.16), 0.001)
box("CyanR", m_cyan, (-0.009,-0.288,0), (0.004,0.004,0.16), 0.001)
bpy.ops.object.select_all(action="DESELECT")
for o in parts: o.select_set(True)
bpy.context.view_layer.objects.active = scr; bpy.ops.object.join()
bpy.context.scene.cursor.location = (0,0,0); bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(d, "fire_in_the_sky_hud.blend"))
bpy.ops.wm.collada_export(filepath=os.path.join(d, "fire_in_the_sky_hud.dae"), selected=True, apply_modifiers=True, triangulate=True)
bpy.ops.export_scene.gltf(filepath=os.path.join(d, "fire_in_the_sky_hud.glb"), use_selection=True)
bpy.ops.object.light_add(type="AREA", location=(-0.8,-0.3,0.6)); l1 = bpy.context.active_object; l1.data.energy = 28
bpy.ops.object.light_add(type="AREA", location=(-0.7,0.5,-0.2)); l2 = bpy.context.active_object; l2.data.energy = 12
bpy.ops.object.camera_add(location=(-0.88,-0.14,0.07)); cam = bpy.context.active_object
dvec = scr.location - cam.location; cam.rotation_euler = dvec.to_track_quat("-Z","Y").to_euler()
sc = bpy.context.scene; sc.camera = cam; sc.render.resolution_x = 1280; sc.render.resolution_y = 720
sc.render.filepath = os.path.join(d, "preview_blender.png")
try: sc.render.engine = "BLENDER_EEVEE_NEXT"
except: sc.render.engine = "BLENDER_EEVEE"
bpy.ops.render.render(write_still=True)
print("OK BLENDER HUD COMPLETA")