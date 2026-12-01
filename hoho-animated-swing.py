"""Hoho science playground: animated miniature swing.
Run in Blender 4.x with:
  blender -b --python hoho-animated-swing.py
Outputs .blend and animated .glb beside this script.
"""
from pathlib import Path
import math
import bpy
from mathutils import Vector

# Model dimensions: millimetres. Blender uses metres internally.
ROPE_LENGTH_MM = 46.0
SWING_ANGLE_DEG = 24.0
PERIOD_SEC = 2.0
FPS = 30
CYCLES = 2
OUT = Path(__file__).resolve().parent
MM = 0.001

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
scene.unit_settings.length_unit = 'MILLIMETERS'
scene.render.fps = FPS
scene.frame_start = 1
scene.frame_end = round(FPS * PERIOD_SEC * CYCLES) + 1

def m(coords):
    return Vector(tuple(float(v)*MM for v in coords))

def material(name, rgb, roughness=0.32, metallic=0.0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color=(*rgb,1.0)
    mat.use_nodes=True
    bsdf=mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value=(*rgb,1.0)
    bsdf.inputs["Roughness"].default_value=roughness
    bsdf.inputs["Metallic"].default_value=metallic
    return mat

mint=material("Mint green frame", (0.12,0.70,0.48))
gold=material("Golden yellow bar and seat", (1.0,0.62,0.035))
cream=material("Soft beige rope", (0.82,0.66,0.43),0.62)
base_mat=material("Sand-colored plinth", (0.90,0.78,0.54),0.60)
teal=material("Teal accents", (0.03,0.52,0.52))

def mesh_finish(obj, name, mat, bevel_mm=None):
    obj.name=name
    obj.data.materials.append(mat)
    if bevel_mm:
        b=obj.modifiers.new("Rounded toy edges","BEVEL")
        b.width=bevel_mm*MM
        b.segments=4
        b.affect='EDGES'
        n=obj.modifiers.new("Smooth normal weighting","WEIGHTED_NORMAL")
        n.keep_sharp=True
    return obj

def box(name, center, dimensions, mat, bevel=1.3):
    bpy.ops.mesh.primitive_cube_add(size=1,location=m(center))
    ob=bpy.context.object
    ob.dimensions=m(dimensions)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    return mesh_finish(ob,name,mat,bevel)

def rod(name,a,b,r,mat,vertices=48):
    a,b=m(a),m(b)
    d=b-a
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices,radius=r*MM,
        depth=d.length, location=(a+b)/2)
    ob=bpy.context.object
    ob.rotation_euler=d.to_track_quat('Z','Y').to_euler()
    for poly in ob.data.polygons:
        poly.use_smooth=True
    return mesh_finish(ob,name,mat,min(r*0.22,0.7))

def ball(name,center,r,mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40,ring_count=20,
                                       radius=r*MM,location=m(center))
    ob=bpy.context.object
    for p in ob.data.polygons:p.use_smooth=True
    return mesh_finish(ob,name,mat)

# Fixed stand
stand=bpy.data.objects.new("Fixed_Frame",None)
scene.collection.objects.link(stand)
fixed=[]
fixed.append(box("Rounded display base",(0,0,2),(132,64,4),base_mat,1.8))
fixed.append(rod("Yellow top crossbar",(-53,0,78),(53,0,78),4.4,gold))
for s in (-1,1):
    for t in (-1,1):
        fixed.append(rod(f"Mint leg {s} {t}",(s*54,t*23,4),(s*53,0,78),4.0,mint))
        fixed.append(rod(f"Gold foot {s} {t}",(s*54,t*23,3),(s*54,t*23,8),5.1,gold))
    fixed.append(rod(f"Mint brace {s}",(s*54,-13,36),(s*54,13,36),2.8,mint))
    fixed.append(ball(f"Rounded end joint {s}",(s*53,0,78),5.0,mint))
for ob in fixed: ob.parent=stand

# Swing pivot: the X axis is exactly aligned with the top crossbar.
# It remains fixed in position; only rotation_euler.x is animated.
pivot_z=78.0
seat_z=pivot_z-ROPE_LENGTH_MM-2.0
pivot=bpy.data.objects.new("Swing_Pivot",None)
scene.collection.objects.link(pivot)
pivot.empty_display_type='PLAIN_AXES'
pivot.empty_display_size=0.01
pivot.location=m((0,0,pivot_z))
bpy.context.view_layer.update()
moving=[]
moving.append(box("Golden swing seat",(0,0,seat_z),(35,17,5),gold,2.0))
moving.append(box("Teal seat trim",(0,0,seat_z+2.0),(34,16,1.0),teal,0.45))
for s in (-1,1):
    moving.append(rod(f"Swing rope {s}",(s*12.5,0,seat_z+2.0),
                      (s*12.5,0,pivot_z),1.75,cream))
    moving.append(ball(f"Seat rope cap {s}",(s*12.5,0,seat_z+2.0),2.5,gold))
    # Rounded rope-top sleeve attached to moving pendulum.
    moving.append(rod(f"Top sleeve {s}",(s*12.5-1.4,0,pivot_z),
                      (s*12.5+1.4,0,pivot_z),4.7,gold))
# Parent with inverse transform so the existing local geometry stays at the
# same world position when the animation starts.
for ob in moving:
    world=ob.matrix_world.copy()
    ob.parent=pivot
    ob.matrix_world=world

# Sample a repeating smooth sinusoidal swing. 0° at start/end, same phase.
pivot.rotation_mode='XYZ'
for frame in range(scene.frame_start,scene.frame_end+1):
    t=(frame-1)/FPS
    angle=math.radians(SWING_ANGLE_DEG)*math.sin(2*math.pi*t/PERIOD_SEC)
    pivot.rotation_euler=(angle,0.0,0.0)
    pivot.keyframe_insert(data_path="rotation_euler",index=0,frame=frame)
pivot.animation_data.action.name="Hoho_Swing_Loop"
for fc in pivot.animation_data.action.fcurves:
    for kp in fc.keyframe_points:
        kp.interpolation='LINEAR'
    fc.modifiers.new('CYCLES')
scene.frame_set(1)

# Convenient view in the Blender file.
def aim_camera(camera,target):
    direction=m(target)-camera.location
    camera.rotation_euler=direction.to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=m((170,-215,125)))
camera=bpy.context.object
camera.name="Presentation_Camera"
aim_camera(camera,(0,0,39))
camera.data.type='ORTHO'
camera.data.ortho_scale=0.195
scene.camera=camera
for name,loc,power,size in [
    ('Key', (90,-90,160),18,0.12),
    ('Fill',(-100,-30,110),8,0.10),
    ('Rim',(0,100,145),15,0.11)]:
    bpy.ops.object.light_add(type='AREA',location=m(loc))
    light=bpy.context.object;light.name=name
    light.data.energy=power;light.data.shape='DISK';light.data.size=size
    aim_camera(light,(0,0,40))
scene.world=bpy.data.worlds.new("Soft studio")
scene.world.use_nodes=True
scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(0.45,0.56,0.62,1)
scene.world.node_tree.nodes.get('Background').inputs[1].default_value=0.5

# Select just the swing hierarchy, so GLB contains the model and animation
# but no presentation camera/light elements.
bpy.ops.object.select_all(action='DESELECT')
for ob in [stand,pivot,*fixed,*moving]:
    ob.select_set(True)
bpy.context.view_layer.objects.active=pivot
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'hoho-animated-swing.blend'))
bpy.ops.export_scene.gltf(filepath=str(OUT/'hoho-animated-swing.glb'),
    export_format='GLB',use_selection=True,export_animations=True,
    export_frame_range=True,export_apply=True)
print("Saved animated swing:",OUT)
