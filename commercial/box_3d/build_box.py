import bpy, bmesh, os, math
from mathutils import Vector
d = os.path.abspath("commercial/box_3d")
bpy.ops.wm.read_factory_settings(use_empty=True)
def mk_mat(name, col, met=0.1, rough=0.35, em=None, ems=0.0, img=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes.get("Principled BSDF")
    b.inputs["Base Color"].default_value = col; b.inputs["Metallic"].default_value = met; b.inputs["Roughness"].default_value = rough
    if em and "Emission Color" in b.inputs:
        b.inputs["Emission Color"].default_value = em; b.inputs["Emission Strength"].default_value = ems
    if img and os.path.exists(img):
        tx = nt.nodes.new("ShaderNodeTexImage"); tx.image = bpy.data.images.load(img)
        nt.links.new(tx.outputs["Color"], b.inputs["Base Color"])
        if ems > 0 and "Emission Color" in b.inputs:
            nt.links.new(tx.outputs["Color"], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = ems
    return m
m_body = mk_mat("FITS_Box_Body", (1,1,1,1), 0.08, 0.42, img=os.path.join(d, "box_sides_ui.png"), ems=0.06)
m_lid  = mk_mat("FITS_Box_Lid", (1,1,1,1), 0.08, 0.40, img=os.path.join(d, "box_top_ui.png"), ems=0.05)
m_rib  = mk_mat("FITS_Ribbon_Gold", (0.90,0.78,0.52,1), 0.65, 0.26, img=os.path.join(d, "ribbon_satin_gold.png"), ems=0.02)
m_cyan = mk_mat("FITS_Trim_Gold", (0.86,0.74,0.48,1), 0.92, 0.20)
parts = []
def mk_box(nm, mat, loc, sz, bev=0.004, mode="side"):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc)
    o = bpy.context.active_object; o.name = nm; o.scale = sz
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bev > 0:
        md = o.modifiers.new("B", "BEVEL"); md.width = bev; md.segments = 2; bpy.ops.object.modifier_apply(modifier="B")
    bm = bmesh.new(); bm.from_mesh(o.data); uv = bm.loops.layers.uv.verify()
    for f in bm.faces:
        n = f.normal
        for lp in f.loops:
            p = lp.vert.co - Vector(loc)
            if mode == "side":
                if abs(n.x) > 0.6:
                    u = (p.y/sz[1] + 0.5) if n.x > 0 else (0.5 - p.y/sz[1]); v = p.z/sz[2] + 0.5
                elif abs(n.y) > 0.6:
                    u = (0.5 - p.x/sz[0]) if n.y > 0 else (p.x/sz[0] + 0.5); v = p.z/sz[2] + 0.5
                else: u, v = 0.04, 0.04
            elif mode == "lid":
                if abs(n.z) > 0.6: u, v = p.x/sz[0] + 0.5, p.y/sz[1] + 0.5
                else: u, v = 0.04, 0.04
            else:
                u = (p.x + p.y)/(max(sz[0],sz[1])) + 0.5; v = p.z/sz[2] + 0.5
            lp[uv].uv = (max(0.0,min(1.0,u)), max(0.0,min(1.0,v)))
    bm.to_mesh(o.data); bm.free(); o.data.materials.append(mat); parts.append(o); return o
base = mk_box("BoxBase", m_body, (0,0,-0.025), (0.35,0.35,0.18), 0.005, "side")
mk_box("CyanSeam", m_cyan, (0,0,0.062), (0.356,0.356,0.005), 0.001, "flat")
mk_box("BoxLid", m_lid, (0,0,0.088), (0.376,0.376,0.048), 0.0045, "lid")
mk_box("RibX", m_rib, (0,0,0.088), (0.380,0.038,0.052), 0.0018, "rib")
mk_box("RibY", m_rib, (0,0,0.088), (0.038,0.380,0.052), 0.0018, "rib")
mk_box("BowKnot", m_rib, (0,0,0.123), (0.044,0.044,0.024), 0.007, "rib")
def add_bow():
    me = bpy.data.meshes.new("Bow_Me"); bm = bmesh.new(); uv = bm.loops.layers.uv.new("UVMap")
    def loop(ang, L, H, W, z0):
        dx, dy = math.cos(ang), math.sin(ang); sx, sy = -dy, dx
        dv, sv = Vector((dx,dy,0)), Vector((sx,sy,0)); N = 26; rings = []
        for i in range(N + 1):
            s = 2.0 * math.pi * i / float(N)
            rad = L * math.sin(s * 0.5); z = z0 + H * (0.62 * math.sin(s * 0.5) + 0.34 * math.sin(s))
            w = W * (0.34 + 0.66 * math.sin(s * 0.5))
            dr, dz = 0.5 * L * math.cos(s * 0.5), H * (0.31 * math.cos(s * 0.5) + 0.34 * math.cos(s))
            tl = math.hypot(dr, dz) or 1.0; nv = Vector((-dx*dz/tl, -dy*dz/tl, dr/tl)); ht = 0.0018
            c = dv * rad + Vector((0,0,z))
            rings.append([bm.verts.new(c - sv*(w*0.5) - nv*ht), bm.verts.new(c + sv*(w*0.5) - nv*ht), bm.verts.new(c + sv*(w*0.5) + nv*ht), bm.verts.new(c - sv*(w*0.5) + nv*ht)])
        for i in range(N):
            a, b = rings[i], rings[i+1]; u0, u1 = i/float(N), (i+1)/float(N)
            for k in range(4):
                k2 = (k+1)%4; f = bm.faces.new([a[k], a[k2], b[k2], b[k]]); f.smooth = True
                for lp, c2 in zip(f.loops, [(u0,0),(u0,1),(u1,1),(u1,0)]): lp[uv].uv = c2
    def tail(ang, L, W):
        dv, sv = Vector((math.cos(ang), math.sin(ang), 0)), Vector((-math.sin(ang), math.cos(ang), 0))
        M = 12; rings = []
        for i in range(M + 1):
            t = i / float(M); rad = 0.012 + t * L; z = 0.120 - 0.006 * t + 0.003 * math.sin(t * 6.283)
            w = W * (0.45 + 0.55 * t); ht = 0.0016; notch = -0.018 if i == M else 0.0
            c = dv * rad + Vector((0,0,z)); cm = c + dv * notch
            rings.append([bm.verts.new(c-sv*(w*0.5)-Vector((0,0,ht))), bm.verts.new(cm-Vector((0,0,ht))), bm.verts.new(c+sv*(w*0.5)-Vector((0,0,ht))), bm.verts.new(c+sv*(w*0.5)+Vector((0,0,ht))), bm.verts.new(cm+Vector((0,0,ht))), bm.verts.new(c-sv*(w*0.5)+Vector((0,0,ht)))])
        for i in range(M):
            a, b = rings[i], rings[i+1]; u0, u1 = i/float(M), (i+1)/float(M)
            for k in range(6):
                k2 = (k+1)%6; f = bm.faces.new([a[k], a[k2], b[k2], b[k]]); f.smooth = True
                for lp, c2 in zip(f.loops, [(u0,0),(u0,1),(u1,1),(u1,0)]): lp[uv].uv = c2
    for ag in [0.785, 2.356, 3.927, 5.498]: loop(ag, 0.105, 0.056, 0.036, 0.114)
    for ag in [0.0, 3.1416]: loop(ag, 0.072, 0.064, 0.030, 0.118)
    tail(-0.55, 0.148, 0.036); tail(-2.59, 0.148, 0.036)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new("Bow", me); bpy.context.collection.objects.link(o); o.data.materials.append(m_rib); parts.append(o)
add_bow()
bpy.ops.object.select_all(action="DESELECT")
for o in parts: o.select_set(True)
bpy.context.view_layer.objects.active = base; bpy.ops.object.join(); base.name = "FIRE_IN_THE_SKY_BOX"
bpy.context.scene.cursor.location = (0,0,0); bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(d, "fire_in_the_sky_box.blend"))
bpy.ops.wm.collada_export(filepath=os.path.join(d, "fire_in_the_sky_box.dae"), selected=True, apply_modifiers=True, triangulate=True)
bpy.ops.export_scene.gltf(filepath=os.path.join(d, "fire_in_the_sky_box.glb"), use_selection=True)
bpy.ops.object.light_add(type="AREA", location=(0.7,-0.9,0.8)); bpy.context.active_object.data.energy = 45
bpy.ops.object.light_add(type="AREA", location=(-0.8,-0.6,0.5)); bpy.context.active_object.data.energy = 25
bpy.ops.object.camera_add(location=(0.56,-0.68,0.34)); cam = bpy.context.active_object
cam.rotation_euler = (Vector((0,0,0.03)) - cam.location).to_track_quat("-Z","Y").to_euler()
sc = bpy.context.scene; sc.camera = cam; sc.render.resolution_x = 1280; sc.render.resolution_y = 720
sc.render.filepath = os.path.join(d, "preview_box.png")
try: sc.render.engine = "BLENDER_EEVEE_NEXT"
except: sc.render.engine = "BLENDER_EEVEE"
bpy.ops.render.render(write_still=True); print("OK SCATOLA 3D CREATA!")