"""Renders the app's 3D objects (our own models) to assets/art as transparent WebP.
blender --background --factory-startup --python scripts/render-art.py -- <out folder> [name ...]"""
import math, os, sys
import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

args = sys.argv[sys.argv.index('--') + 1:]
OUT, ONLY = os.path.abspath(args[0]), args[1:]
R = math.radians


def material(name, color, rough, metal=0.0, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = 0.12
    return m


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    global WHITE, BLACK, CHROME, PAPER, INK
    WHITE = material('white', (0.86, 0.86, 0.88), 0.38, coat=0.35)
    PAPER = material('paper', (0.80, 0.80, 0.82), 0.7)
    BLACK = material('black', (0.004, 0.004, 0.005), 0.32, coat=0.45)
    INK = material('ink', (0.015, 0.015, 0.018), 0.5)
    CHROME = material('chrome', (0.86, 0.87, 0.9), 0.1, metal=1.0)


def add(name, data, mat, loc=(0, 0, 0), rot=(0, 0, 0)):
    o = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(o)
    o.location, o.rotation_euler = loc, [R(a) for a in rot]
    data.materials.append(mat)
    return o


def rounded(points, radius, steps=8, closed=False):
    """Rounds every corner of a polyline; the ends of an open one stay put."""
    out, n = [], len(points)
    for i, p in enumerate(points):
        p = Vector(p)
        if not closed and i in (0, n - 1):
            out.append(p)
            continue
        a, b = Vector(points[i - 1]) - p, Vector(points[(i + 1) % n]) - p
        r = min(radius, a.length * 0.49, b.length * 0.49)
        s, e = p + a.normalized() * r, p + b.normalized() * r
        out += [(1 - t) ** 2 * s + 2 * t * (1 - t) * p + t * t * e for t in (k / steps for k in range(steps + 1))]
    return out


def lathe(profile, mat, radius=0.05, ribs=0, loc=(0, 0, 0), rot=(0, 0, 0), seg=160):
    """Spins (radius, height) points round the z axis. `ribs` adds grip ridges to the widest part."""
    pts = rounded(profile, radius)
    widest = max(p[0] for p in pts)
    verts, faces = [], []
    for k in range(seg):
        a = 2 * math.pi * k / seg
        for r, z in pts:
            if ribs and r > widest * 0.97:
                r += 0.018 * math.cos(a * ribs)
            verts.append((r * math.cos(a), r * math.sin(a), z))
    n = len(pts)
    for k in range(seg):
        for i in range(n - 1):
            faces.append((k * n + i, ((k + 1) % seg) * n + i, ((k + 1) % seg) * n + i + 1, k * n + i + 1))
    me = bpy.data.meshes.new('lathe')
    me.from_pydata(verts, [], faces)
    me.validate()
    for p in me.polygons:
        p.use_smooth = True
    return add('lathe', me, mat, loc, rot)


def box(size, mat, bevel=0.05, loc=(0, 0, 0), rot=(0, 0, 0)):
    x, y, z = (s / 2 for s in size)
    me = bpy.data.meshes.new('box')
    me.from_pydata([(i * x, j * y, k * z) for i in (-1, 1) for j in (-1, 1) for k in (-1, 1)], [],
                   [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)])
    o = add('box', me, mat, loc, rot)
    b = o.modifiers.new('bevel', 'BEVEL')
    b.width, b.segments = bevel, 6
    for p in me.polygons:
        p.use_smooth = True
    o.modifiers.new('normals', 'WEIGHTED_NORMAL').keep_sharp = False
    return o


def plate(outline, depth, mat, bevel=0.04, radius=0.0, loc=(0, 0, 0), rot=(0, 0, 0), holes=()):
    """A flat shape in x/z, `depth` thick, facing the camera."""
    c = bpy.data.curves.new('plate', 'CURVE')
    c.dimensions, c.fill_mode = '2D', 'BOTH'
    c.extrude, c.bevel_depth, c.bevel_resolution, c.offset = max(depth / 2 - bevel, 0), bevel, 5, -bevel
    for shape in (outline, *holes):
        pts = rounded(shape, radius, closed=True) if radius else shape
        s = c.splines.new('POLY')
        s.points.add(len(pts) - 1)
        for q, p in zip(s.points, pts):
            q.co = (p[0], p[1], 0, 1)
        s.use_cyclic_u = True
    return add('plate', c, mat, loc, (rot[0] + 90, rot[1], rot[2]))


def tube(points, width, mat, loc=(0, 0, 0), rot=(0, 0, 0)):
    c = bpy.data.curves.new('tube', 'CURVE')
    c.dimensions, c.bevel_depth, c.bevel_resolution, c.use_fill_caps, c.resolution_u = '3D', width, 8, True, 24
    s = c.splines.new('BEZIER')
    s.bezier_points.add(len(points) - 1)
    for q, p in zip(s.bezier_points, points):
        q.co, q.handle_left_type, q.handle_right_type = p, 'AUTO', 'AUTO'
    return add('tube', c, mat, loc, rot)


def group(objects, loc=(0, 0, 0), rot=(0, 0, 0), scale=1):
    e = bpy.data.objects.new('group', None)
    bpy.context.scene.collection.objects.link(e)
    for o in objects:
        if o.parent is None:
            o.parent = e
    e.location, e.rotation_euler, e.scale = loc, [R(a) for a in rot], (scale,) * 3
    return e


def ring(r, n=72, at=(0, 0)):
    return [(at[0] + r * math.cos(2 * math.pi * k / n), at[1] + r * math.sin(2 * math.pi * k / n)) for k in range(n)]


CROSS = [(-.13, -.4), (.13, -.4), (.13, -.13), (.4, -.13), (.4, .13), (.13, .13), (.13, .4), (-.13, .4), (-.13, .13), (-.4, .13), (-.4, -.13), (-.13, -.13)]
RECT = lambda w, h: [(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)]


def cup():
    wall = lambda z: 0.66 + 0.125 * z
    group([
        lathe([(0, 0), (wall(0), 0), (wall(2.1), 2.1), (0, 2.1)], WHITE, 0.06),
        lathe([(wall(.55) - .05, .55), (wall(.55) + .035, .55), (wall(1.45) + .035, 1.45), (wall(1.45) - .05, 1.45)], BLACK, 0.03),
        lathe([(.8, 2.02), (.99, 2.02), (1.0, 2.17), (.9, 2.2), (.85, 2.48), (.74, 2.5), (.71, 2.38), (0, 2.38)], BLACK, 0.045),
        box((.26, .1, .03), INK, 0.012, (0, -.55, 2.39)),
    ], rot=(0, 16, 0))


def bell():
    dome = [(1.18, .36), (1.2, .42), (1.06, .5)] + [(math.cos(a) * 1.0, .52 + math.sin(a) * .98) for a in (R(6 + 84 * k / 14) for k in range(15))]
    group([
        lathe([(0, 0), (1.32, 0), (1.32, .22), (1.12, .34), (0, .34)], BLACK, 0.06),
        lathe(dome, CHROME, 0.04),
        lathe([(0, 1.45), (.1, 1.45), (.1, 1.62), (.26, 1.64), (.26, 1.78), (0, 1.8)], BLACK, 0.05),
    ], rot=(0, -12, 0))


def dumbbell():
    parts = [lathe([(0, -1.62), (.17, -1.62), (.17, 1.62), (0, 1.62)], CHROME, 0.06)]
    for s in (-1, 1):
        for at, r, w in ((.78, .95, .34), (1.13, .72, .28)):
            parts.append(lathe([(0, at - w / 2), (r, at - w / 2), (r, at + w / 2), (0, at + w / 2)], BLACK, 0.11, rot=(0, 0 if s > 0 else 180, 0)))
        parts.append(lathe([(.26, 1.262), (.26, 1.3), (.44, 1.3), (.44, 1.262)], CHROME, 0.015, rot=(0, 0 if s > 0 else 180, 0)))
        parts.append(lathe([(.14, .5), (.25, .5), (.25, .62), (.14, .62)], CHROME, 0.03, rot=(0, 0 if s > 0 else 180, 0)))
    group([group(parts, rot=(0, 90, 0))], rot=(0, 24, -38))


def book(w, d, h, mat, z, turn):
    t = .07
    return group([
        box((w, d, t), mat, .03, (0, 0, h / 2 - t / 2)), box((w, d, t), mat, .03, (0, 0, -h / 2 + t / 2)),
        box((t, d, h), mat, .03, (-w / 2 + t / 2, 0, 0)), box((w - .12, d - .14, h - t * 2), PAPER, .015, (0, 0, 0)),
    ], (0, 0, z + h / 2), (0, 0, turn))


def books():
    book(2.3, 1.7, .48, BLACK, 0, 58)
    book(2.1, 1.55, .42, WHITE, .48, 36)
    top = 1.62
    cap = group([
        lathe([(0, .92), (.62, .92), (.66, 1.5), (0, 1.5)], BLACK, .04),
        box((1.75, 1.75, .08), BLACK, .03, (0, 0, top - .07), (0, 0, 45)),
        lathe([(0, top - .03), (.1, top - .03), (.08, top + .04), (0, top + .05)], WHITE, .02),
        tube([(0, 0, top + .02), (.5, -.28, top + .01), (.83, -.46, top - .04), (.87, -.49, top - .5)], .025, WHITE),
        lathe([(0, 0), (.1, 0), (.06, .34), (0, .36)], WHITE, .03, loc=(.87, -.49, top - .84)),
    ])
    cap.rotation_euler = (R(4), R(-5), R(8))


def capsule(loc, rot):
    half = lambda s: [(0, s * .62)] + [(math.sin(a) * .27, s * (.35 + math.cos(a) * .27)) for a in (R(90 * k / 10) for k in range(1, 11))] + [(.27, 0), (0, 0)]
    return group([lathe(half(1), BLACK, 0), lathe(half(-1), WHITE, 0)], loc, rot)


def medicine():
    bottle = group([
        lathe([(0, 0), (.82, 0), (.82, 1.72), (.6, 1.95), (0, 1.95)], WHITE, .16),
        lathe([(0, 1.9), (.78, 1.9), (.78, 2.5), (0, 2.5)], BLACK, .07, ribs=40, seg=640),
        plate(CROSS, .16, BLACK, .025, .03, (0, -.79, .92)),
    ], rot=(0, 10, 0))
    bottle.location = (.25, 0, 0)
    capsule((-1.2, -.45, .27), (90, 0, -70))
    capsule((-.62, -1.45, .27), (90, 0, 58))


def parcel():
    group([
        box((2.0, 2.0, 1.7), WHITE, .05, (0, 0, .85)),
        box((.42, 2.03, .04), BLACK, .01, (0, 0, 1.7)), box((.42, .04, .62), BLACK, .01, (0, -1.0, 1.41)),
        box((.04, .9, .62), BLACK, .015, (1.0, .38, .6)),
        *[box((.02, w, .34), WHITE, .002, (1.022, y, .64)) for y, w in ((.06, .07), (.18, .03), (.27, .05), (.38, .09), (.49, .03), (.57, .03), (.67, .07))],
        plate([(-.13, 0), (.13, 0), (0, .2)], .03, BLACK, .005, 0, (-.62, -1.0, .55)), box((.07, .03, .26), BLACK, .005, (-.62, -1.0, .42)),
        box((.5, .03, .035), BLACK, .005, (-.62, -1.0, .24)),
    ], rot=(0, 0, -36))


def cutlery():
    fork = [(-.07, -1.25), (.07, -1.25), (.06, .25), (.3, .5), (.3, 1.25), (.19, 1.25), (.17, .62), (.06, .62), (.05, 1.25), (-.05, 1.25), (-.06, .62), (-.17, .62), (-.19, 1.25), (-.3, 1.25), (-.3, .5), (-.06, .25)]
    knife = [(-.1, -1.25), (.1, -1.25), (.1, -.05), (.24, .0), (.24, .75), (.02, 1.27), (-.1, 1.27)]
    plate(fork, .13, CHROME, .035, .05, (-.5, 0, 0), (0, -8, 12))
    plate(knife, .13, BLACK, .035, .06, (.45, 0, 0), (0, 8, -12))


def calendar():
    group([
        box((2.0, .42, 1.9), WHITE, .14), box((2.04, .46, .56), BLACK, .13, (0, 0, .72)),
        *[tube([(x, -.3, .72), (x, -.3, 1.15), (x, 0, 1.26), (x, .26, 1.1)], .07, CHROME) for x in (-.5, .5)],
        tube([(-.42, -.24, -.28), (-.13, -.24, -.55), (.45, -.24, .1)], .085, BLACK),
    ], rot=(-8, 6, 24))


def star():
    plate([((1.2 if k % 2 == 0 else .62) * math.sin(math.pi * k / 5), (1.2 if k % 2 == 0 else .62) * math.cos(math.pi * k / 5)) for k in range(10)],
          .6, BLACK, .11, .3, rot=(0, 10, 26))


def pin():
    head = [(0, 0), (.1, .12)] + [(math.cos(a) * .85, 1.75 + math.sin(a) * .85) for a in (R(-28 + 118 * k / 20) for k in range(21))]
    group([lathe(head, BLACK, .05), lathe([(0, 0), (.42, 0), (.42, .16), (0, .16)], WHITE, .05, loc=(0, -.74, 1.8), rot=(90, 0, 0))], rot=(0, 12, 8))


def bag():
    group([
        box((1.8, .85, 1.9), WHITE, .1), box((1.83, .88, .5), BLACK, .08, (0, 0, -.3)),
        *[tube([(-.42, y, .7), (-.4, y, 1.25), (0, y, 1.55), (.4, y, 1.25), (.42, y, .7)], .06, BLACK) for y in (-.46, .46)],
    ], rot=(0, 6, 30))


def tick():
    group([
        lathe([(0, -.22), (1.15, -.22), (1.15, .22), (0, .22)], BLACK, .12, rot=(90, 0, 0)),
        lathe([(.92, 0), (.92, .05), (1.0, .05), (1.0, 0)], CHROME, .01, loc=(0, -.2, 0), rot=(90, 0, 0)),
        tube([(-.5, -.27, .02), (-.15, -.27, -.36), (.52, -.27, .4)], .13, WHITE),
    ], rot=(-6, 0, 26))


def bill():
    zig = [(-.85 + 1.7 * k / 10, -1.25 + (.16 if k % 2 else 0)) for k in range(11)]
    group([
        plate(zig + [(.85, 1.25), (-.85, 1.25)], .16, WHITE, .035, .04),
        *[box((w, .05, .12), BLACK, .02, (-.55 + w / 2, -.09, z)) for w, z in ((.7, .85), (1.1, .42), (1.1, .12), (1.1, -.18))],
        box((.42, .05, .2), BLACK, .03, (.34, -.09, -.68)),
    ], rot=(-8, 9, 26))


def ticket():
    side = lambda s: [(s * 1.35 - s * .24 * math.sin(math.pi * k / 10), -s * .24 * math.cos(math.pi * k / 10)) for k in range(11)]
    group([
        plate([(-1.35, -.75), (1.35, -.75)] + side(1) + [(1.35, .75), (-1.35, .75)] + side(-1), .2, BLACK, .05),
        *[box((.045, .03, .14), WHITE, .01, (.55, -.105, z)) for z in (-.52, -.26, 0, .26, .52)],
        plate([((.4 if k % 2 == 0 else .2) * math.sin(math.pi * k / 5), (.4 if k % 2 == 0 else .2) * math.cos(math.pi * k / 5)) for k in range(10)], .1, WHITE, .03, .05, (-.38, -.11, 0)),
    ], rot=(-8, -20, 24))


def wallet():
    group([
        box((1.5, .1, .9), WHITE, .04, (-.1, .06, .62), (0, -5, 0)), box((1.5, .1, .9), CHROME, .04, (.12, .2, .5), (0, 4, 0)),
        box((2.2, .62, 1.6), BLACK, .16), box((.85, .74, .52), BLACK, .13, (.78, 0, .05)),
        lathe([(0, 0), (.13, 0), (.13, .07), (0, .07)], CHROME, .03, loc=(.62, -.37, .05), rot=(90, 0, 0)),
    ], rot=(-8, 8, 26))


OBJECTS = {f.__name__: f for f in (cup, bell, dumbbell, books, medicine, parcel, cutlery, calendar, star, pin, bag, tick, bill, ticket, wallet)}
BIG = {'cup', 'bell', 'dumbbell', 'books', 'medicine', 'parcel'}
# How far the camera looks down.
TILT = {'bell': 16, 'books': 24, 'parcel': 28, 'medicine': 16, 'cup': 14}


def light(name, loc, size, power, target=(0, 0, 1)):
    d = bpy.data.lights.new(name, 'AREA')
    d.shape, d.size, d.size_y, d.energy = 'RECTANGLE', size[0], size[1], power
    o = bpy.data.objects.new(name, d)
    bpy.context.scene.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()


def studio(name):
    s = bpy.context.scene
    world = bpy.data.worlds.new('world')
    s.world = world
    world.use_nodes = True
    # Dark below, a thin bright horizon and a light sky: what makes the chrome look like chrome and keeps the black deep.
    nodes, links = world.node_tree.nodes, world.node_tree.links
    coord, split, ramp = nodes.new('ShaderNodeTexCoord'), nodes.new('ShaderNodeSeparateXYZ'), nodes.new('ShaderNodeValToRGB')
    links.new(coord.outputs['Generated'], split.inputs[0])
    links.new(split.outputs['Z'], ramp.inputs[0])
    links.new(ramp.outputs[0], nodes['Background'].inputs['Color'])
    stops = ramp.color_ramp.elements
    stops[0].position, stops[0].color = 0, (.07, .07, .08, 1)
    stops[1].position, stops[1].color = .95, (1, 1, 1, 1)
    for at, v in ((.06, .55), (.14, .06), (.4, .12), (.62, .6)):
        stops.new(at).color = (v, v, v * 1.04, 1)
    nodes['Background'].inputs['Strength'].default_value = .55
    light('key', (-5, -5, 6), (3.5, 3.5), 420)
    light('strip', (4.5, -4, 2), (.9, 6), 150)
    light('rim left', (-4.5, 4, 3), (1.6, 5), 330)
    light('rim right', (5, 4, 4), (2, 5), 420)
    light('top', (0, 0, 7.5), (4, 4), 200)

    cam = bpy.data.cameras.new('camera')
    cam.lens = 90
    c = bpy.data.objects.new('camera', cam)
    s.collection.objects.link(c)
    s.camera = c
    a = R(TILT.get(name, 8))
    c.location = Vector((0, -11 * math.cos(a), .9 + 11 * math.sin(a)))
    c.rotation_euler = (Vector((0, 0, .9)) - c.location).to_track_quat('-Z', 'Y').to_euler()
    size = 720 if name in BIG else 320
    s.render.resolution_x = s.render.resolution_y = size
    # Fill the square with the object, whatever its size.
    for _ in range(3):
        bpy.context.view_layer.update()
        deps = bpy.context.evaluated_depsgraph_get()
        xs, ys = [], []
        for o in s.objects:
            if o.type in ('MESH', 'CURVE'):
                e = o.evaluated_get(deps)
                for v in e.to_mesh().vertices:
                    p = world_to_camera_view(s, c, e.matrix_world @ v.co)
                    xs.append(p.x), ys.append(p.y)
                e.to_mesh_clear()
        k = .97 / max(max(xs) - min(xs), max(ys) - min(ys))
        cam.shift_x = (cam.shift_x + (max(xs) + min(xs)) / 2 - .5) * k
        cam.shift_y = (cam.shift_y + (max(ys) + min(ys)) / 2 - .5) * k
        cam.lens *= k

    s.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'OPTIX'
    prefs.get_devices()
    for d in prefs.devices:
        d.use = True
    s.cycles.device = 'GPU'
    s.cycles.samples, s.cycles.use_denoising = 256, True
    s.render.film_transparent = True
    s.view_settings.view_transform = 'Standard'
    s.render.image_settings.file_format, s.render.image_settings.color_mode, s.render.image_settings.quality = 'WEBP', 'RGBA', 88
    s.render.filepath = os.path.join(OUT, name + '.webp')
    bpy.ops.render.render(write_still=True)


bpy.ops.preferences.addon_enable(module='cycles')
for name, build in OBJECTS.items():
    if not ONLY or name in ONLY:
        reset()
        build()
        studio(name)
