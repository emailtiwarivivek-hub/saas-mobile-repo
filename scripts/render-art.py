"""Renders the app's 3D objects (our own models) to assets/art as transparent WebP.
blender --background --factory-startup --python scripts/render-art.py -- <out folder> [name ...]
Set ART_DRAFT=1 for a quick, noisier look."""
import math, os, sys
import bmesh, bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

args = sys.argv[sys.argv.index('--') + 1:]
OUT, ONLY = os.path.abspath(args[0]), args[1:]
DRAFT = bool(os.environ.get('ART_DRAFT'))
R = math.radians
TAU = 2 * math.pi


# ---------------------------------------------------------------- materials

def material(name, color, rough, metal=0.0, coat=0.0, grain=None):
    """`grain` is (texture scale, relief strength, height in units): fine noise relief, so paper and leather are not plastic."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nodes, links = m.node_tree.nodes, m.node_tree.links
    b = nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = 0.06
    if grain:
        scale, strength, height = grain
        coord, bump = nodes.new('ShaderNodeTexCoord'), nodes.new('ShaderNodeBump')
        tex = nodes.new('ShaderNodeTexVoronoi' if name.startswith('leather') else 'ShaderNodeTexNoise')
        tex.inputs['Scale'].default_value = scale
        links.new(coord.outputs['Object'], tex.inputs['Vector'])
        links.new(tex.outputs[0], bump.inputs['Height'])
        bump.inputs['Strength'].default_value, bump.inputs['Distance'].default_value = strength, height
        links.new(bump.outputs[0], b.inputs['Normal'])
    return m


PAINTS = {}


def paint(color, rough=0.24, coat=0.55, metal=0.0, grain=None, name='paint'):
    """A material from a '#rrggbb' colour, made once for each object."""
    key = (color, rough, coat, metal, grain, name)
    if key not in PAINTS:
        srgb = [int(color[i:i + 2], 16) / 255 for i in (1, 3, 5)]
        linear = tuple(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in srgb)
        PAINTS[key] = material(name, linear, rough, metal, coat, grain)
    return PAINTS[key]


RED, YELLOW, TEAL, GREEN, BLUE, VIOLET = '#e2402c', '#ffbc1f', '#0fa391', '#1fb45c', '#2f62e8', '#6c4ef2'
BROWN, BURGUNDY, NAVY, CREAM = '#6b3b22', '#8c1d33', '#28307a', '#fff3df'


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    PAINTS.clear()
    g = globals()
    g['GOLD'] = paint('#ffbe4a', 0.13, 0, 1.0)
    g['WHITE'] = material('white', (0.88, 0.88, 0.90), 0.28, coat=0.5)
    g['PAPER'] = material('paper', (0.84, 0.84, 0.85), 0.75, grain=(60, .12, .01))
    g['SHADE'] = material('shade', (0.42, 0.42, 0.45), 0.6)
    g['SATIN'] = material('satin', (0.011, 0.011, 0.013), 0.42)
    g['RUBBER'] = material('rubber', (0.014, 0.014, 0.016), 0.5, grain=(90, .1, .01))
    g['INK'] = material('ink', (0.012, 0.012, 0.015), 0.55)
    g['CHROME'] = material('chrome', (0.88, 0.89, 0.92), 0.07, metal=1.0)
    g['STEEL'] = material('steel', (0.62, 0.63, 0.66), 0.24, metal=1.0)


# ---------------------------------------------------------------- building blocks

def add(name, data, mat, loc=(0, 0, 0), rot=(0, 0, 0)):
    o = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(o)
    o.location, o.rotation_euler = loc, [R(a) for a in rot]
    data.materials.append(mat)
    return o


def mesh(name, verts, faces, mat, loc=(0, 0, 0), rot=(0, 0, 0)):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.validate()
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)  # a spun shape meets itself at its poles
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-6)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    return add(name, me, mat, loc, rot)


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


def lathe(profile, mat, radius=0.05, loc=(0, 0, 0), rot=(0, 0, 0), seg=192, relief=None, fine=0):
    """Spins (radius, height) points round the z axis. `relief(angle, r, z)` is added to the radius; `fine` is the
    longest step along the profile, for relief that changes with the height."""
    pts = rounded(profile, radius)
    if fine:
        dense = [pts[0]]
        for p in pts[1:]:
            a, n = dense[-1], max(1, math.ceil((p - dense[-1]).length / fine))
            dense += [a.lerp(p, k / n) for k in range(1, n + 1)]
        pts = dense
    verts, faces, n = [], [], len(pts)
    for k in range(seg):
        a = TAU * k / seg
        for r, z in pts:
            q = r + (relief(a, r, z) if relief and r > 1e-4 else 0)
            verts.append((q * math.cos(a), q * math.sin(a), z))
    for k in range(seg):
        for i in range(n - 1):
            faces.append((k * n + i, ((k + 1) % seg) * n + i, ((k + 1) % seg) * n + i + 1, k * n + i + 1))
    return mesh('lathe', verts, faces, mat, loc, rot)


def box(size, mat, bevel=0.05, loc=(0, 0, 0), rot=(0, 0, 0)):
    x, y, z = (s / 2 for s in size)
    o = mesh('box', [(i * x, j * y, k * z) for i in (-1, 1) for j in (-1, 1) for k in (-1, 1)],
             [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], mat, loc, rot)
    b = o.modifiers.new('bevel', 'BEVEL')
    b.width, b.segments = min(bevel, min(size) * .49), 6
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


def text(words, size, mat, loc=(0, 0, 0), rot=(0, 0, 0), depth=.03):
    c = bpy.data.curves.new('text', 'FONT')
    c.body, c.size, c.extrude, c.bevel_depth, c.bevel_resolution, c.offset = words, size, depth / 2, .006, 3, size * .022
    c.align_x, c.align_y = 'CENTER', 'CENTER'
    return add('text', c, mat, loc, (rot[0] + 90, rot[1], rot[2]))


def tube(points, width, mat, loc=(0, 0, 0), rot=(0, 0, 0), twist=0):
    """A round cord through the points. `twist` winds that many strands into a rope."""
    c = bpy.data.curves.new('tube', 'CURVE')
    c.dimensions, c.bevel_depth, c.bevel_resolution, c.use_fill_caps, c.resolution_u = '3D', width, 8, True, 24
    s = c.splines.new('BEZIER')
    s.bezier_points.add(len(points) - 1)
    for q, p in zip(s.bezier_points, points):
        q.co, q.handle_left_type, q.handle_right_type = p, 'AUTO', 'AUTO'
    o = add('tube', c, mat, loc, rot)
    if not twist:
        return o
    c.bevel_depth = 0
    bpy.context.view_layer.update()
    line = [v.co.copy() for v in o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh().vertices]
    bpy.data.objects.remove(o)
    path = [line[0]]
    for p in line[1:]:
        n = max(1, math.ceil((p - path[-1]).length / (width * .35)))
        a = path[-1]
        path += [a.lerp(p, k / n) for k in range(1, n + 1)]
    strands, side = [], None
    for k in range(twist):
        c = bpy.data.curves.new('strand', 'CURVE')
        c.dimensions, c.bevel_depth, c.bevel_resolution, c.use_fill_caps = '3D', width * .62, 5, True
        s = c.splines.new('POLY')
        s.points.add(len(path) - 1)
        side, run = None, 0
        for i, p in enumerate(path):
            along = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
            side = (side - along * side.dot(along)).normalized() if side else along.orthogonal().normalized()
            run += (p - path[i - 1]).length if i else 0
            a = TAU * k / twist + run / width * 1.1
            s.points[i].co = (*(p + (side * math.cos(a) + along.cross(side) * math.sin(a)) * width * .5), 1)
        strands.append(add('strand', c, mat, loc, rot))
    return group(strands)


def group(objects, loc=(0, 0, 0), rot=(0, 0, 0), scale=1):
    e = bpy.data.objects.new('group', None)
    bpy.context.scene.collection.objects.link(e)
    for o in objects:
        if o.parent is None:
            o.parent = e
    e.location, e.rotation_euler, e.scale = loc, [R(a) for a in rot], (scale,) * 3
    return e


def normal(pos, x, z, e=1e-3):
    return (pos(x + e, z) - pos(x - e, z)).cross(pos(x, z + e) - pos(x, z - e)).normalized()


def wrap(o, pos, step=.05):
    """Lays a flat part (x/z, facing the camera) onto the surface `pos(x, z)`."""
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    me.transform(o.matrix_world)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    for axis in (0, 2):
        lo, hi = min(v.co[axis] for v in bm.verts), max(v.co[axis] for v in bm.verts)
        for k in range(1, math.ceil((hi - lo) / step)):
            cut, across = Vector((0, 0, 0)), Vector((0, 0, 0))
            cut[axis], across[axis] = lo + (hi - lo) * k / math.ceil((hi - lo) / step), 1
            bmesh.ops.bisect_plane(bm, geom=[*bm.verts, *bm.edges, *bm.faces], dist=1e-6, plane_co=cut, plane_no=across)
    for v in bm.verts:
        x, y, z = v.co
        v.co = pos(x, z) - normal(pos, x, z) * y
    for f in bm.faces:
        f.smooth = True
    bm.to_mesh(me)
    bm.free()
    bpy.data.objects.remove(o)
    new = bpy.data.objects.new('wrapped', me)
    bpy.context.scene.collection.objects.link(new)
    new.modifiers.new('normals', 'WEIGHTED_NORMAL').keep_sharp = False
    return new


FLAT = lambda x, z: Vector((x, 0, z))


def sheet(x0, z0, x1, z1, mat, pos=FLAT, lift=0.0, thick=.02, teeth=None, bevel=.006):
    """A thin rectangle laid on `pos`, `lift` in front of it. `teeth` is (count, height) for a torn bottom edge."""
    nx = max(2, math.ceil((x1 - x0) / .03)) if not teeth else teeth[0] * 2
    nz = max(2, math.ceil((z1 - z0) / .03))
    verts, faces = [], []
    for j in range(nz + 1):
        for i in range(nx + 1):
            x, z = x0 + (x1 - x0) * i / nx, z0 + (z1 - z0) * j / nz
            if teeth and j == 0 and i % 2:
                z += teeth[1]
            verts.append(pos(x, z) + normal(pos, x, z) * (lift + thick))
    n = nx + 1
    for j in range(nz):
        for i in range(nx):
            faces.append((j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i))
    o = mesh('sheet', verts, faces, mat)
    s = o.modifiers.new('solid', 'SOLIDIFY')
    s.thickness, s.offset = thick, -1
    if bevel:
        b = o.modifiers.new('bevel', 'BEVEL')
        b.width, b.segments, b.limit_method, b.angle_limit = min(bevel, thick * .4), 3, 'ANGLE', R(50)
    o.modifiers.new('normals', 'WEIGHTED_NORMAL').keep_sharp = False
    return o


def stitches(points, mat=None, gap=.1, size=.016, closed=False):
    """Short raised threads along a path facing the camera."""
    path, out = [Vector(p) for p in points], []
    if closed:
        path.append(path[0])
    for a, b in zip(path, path[1:]):
        n = max(1, round((b - a).length / gap))
        for k in range(n):
            p, q = a.lerp(b, (k + .16) / n), a.lerp(b, (k + .84) / n)
            mid = (p + q) / 2 + Vector((0, -size * .7, 0))
            out.append(tube([p, mid, q], size, mat or WHITE))
    return out


CROSS = [(-.13, -.4), (.13, -.4), (.13, -.13), (.4, -.13), (.4, .13), (.13, .13), (.13, .4), (-.13, .4), (-.13, .13), (-.4, .13), (-.4, -.13), (-.13, -.13)]
BARS = (.05, .02, .035, .02, .06, .02, .02, .045, .02, .055, .02, .035)


def ring(r, n=72, at=(0, 0), squash=1):
    return [(at[0] + r * math.cos(TAU * k / n), at[1] + r * squash * math.sin(TAU * k / n)) for k in range(n)]


def starry(outer, inner, at=(0, 0)):
    return [(at[0] + (inner if k % 2 else outer) * math.sin(math.pi * k / 5), at[1] + (inner if k % 2 else outer) * math.cos(math.pi * k / 5)) for k in range(10)]


def barcode(x, z, width, height, mat, pos=FLAT, lift=0.0, repeat=1):
    bars = BARS * repeat
    unit = width / (sum(bars) + .024 * (len(bars) - 1))
    out = []
    for w in bars:
        out.append(sheet(x, z, x + w * unit, z + height, mat, pos, lift, .006, bevel=0))
        x += (w + .024) * unit
    return out


# ---------------------------------------------------------------- the objects

def cup():
    wall = lambda z: .66 + .125 * z
    cone = lambda out: lambda x, z: Vector((math.sin(x / .83) * (wall(z) + out), -math.cos(x / .83) * (wall(z) + out), z))
    flutes = lambda a, r, z: .011 * math.cos(a * 84) if r > wall(z) + .03 and .62 < z < 1.4 else 0
    # A coffee bean: two halves either side of an S-shaped crease.
    half = lambda s: [(s * .17 * math.cos(a), .25 * math.sin(a)) for a in (R(-80 + 160 * k / 30) for k in range(31))] + [(s * .016 + .045 * math.sin(y * 13), y) for y in (.235 - .47 * k / 20 for k in range(21))]
    group([
        lathe([(0, .07), (wall(0) - .07, .07), (wall(0) - .06, 0), (wall(0), 0), (wall(2.1), 2.1), (0, 2.1)], paint(CREAM), .025),
        # The corrugated sleeve, its smooth hems and the badge.
        lathe([(wall(.5) - .05, .5), (wall(.5) + .045, .5), (wall(1.5) + .045, 1.5), (wall(1.5) - .05, 1.5)], paint(RED, .5, .1), .03, seg=1008, relief=flutes, fine=.04),
        *[wrap(plate(ring(.36), .05, paint(CREAM), .015, loc=(0, 0, 1.0)), cone(.06), .06)],
        *[wrap(plate(half(s), .045, paint(BROWN), .012, loc=(0, -.03, 1.0), rot=(0, 28, 0)), cone(.06), .06) for s in (-1, 1)],
        # The lid: a snap rim, a step and a raised rim round the drinking well.
        lathe([(.84, 1.98), (.985, 1.98), (1.0, 2.04), (.985, 2.1), (1.0, 2.15), (.97, 2.21), (.89, 2.23), (.85, 2.5), (.8, 2.56), (.73, 2.55),
               (.7, 2.44), (.3, 2.42), (.27, 2.45), (0, 2.45)], paint(BROWN), .028, seg=256),
        plate(ring(.15, squash=.42), .05, INK, .012, loc=(0, -.5, 2.425), rot=(-90, 0, 0)),
        plate(ring(.2, squash=.5), .035, paint(BROWN), .015, loc=(0, -.5, 2.435), rot=(-90, 0, 0), holes=[ring(.155, squash=.44)]),
        lathe([(0, 0), (.035, 0), (.03, .012), (0, .012)], INK, .004, loc=(0, .5, 2.43)),
    ], rot=(0, 16, 0))


def bell():
    dome = [(1.06, .4), (1.2, .4), (1.235, .45), (1.2, .5), (1.1, .52)] + [(math.cos(a) * 1.02, .56 + math.sin(a) * .98) for a in (R(5 + 85 * k / 200) for k in range(201))]
    groove = lambda a, r, z: -.012 * math.exp(-((z - .76) / .016) ** 2) - .012 * math.exp(-((z - .83) / .012) ** 2)
    group([
        lathe([(0, 0), (1.28, 0), (1.34, .05), (1.34, .16), (1.28, .2), (0, .2)], paint(BURGUNDY), .04, seg=256),
        lathe([(1.2, .19), (1.285, .19), (1.285, .245), (1.2, .245)], GOLD, .02, seg=256),
        lathe([(0, .24), (1.2, .24), (1.16, .34), (.9, .42), (0, .42)], paint(BURGUNDY), .04, seg=256),
        lathe(dome, GOLD, .02, seg=384, relief=groove),
        lathe([(0, 1.5), (.27, 1.5), (.27, 1.555), (.2, 1.58), (0, 1.58)], GOLD, .015),
        lathe([(0, 1.5), (.1, 1.5), (.1, 1.74), (0, 1.74)], GOLD, .01),
        lathe([(0, 1.71), (.17, 1.71), (.31, 1.78), (.31, 1.86), (.25, 1.91), (.1, 1.885), (0, 1.88)], paint(BURGUNDY), .035),
        *[lathe([(0, -.07), (.13, -.07), (.15, .02), (0, .02)], RUBBER, .02, loc=(math.cos(R(a)) * 1.08, math.sin(R(a)) * 1.08, 0)) for a in (-90, -15, 60, 130, 205)],
    ], rot=(0, -12, 0))


def dumbbell():
    grip = lambda a, r, z: .011 * (abs(math.sin(a * 13 + z * 34)) + abs(math.sin(a * 13 - z * 34)) - 1) if abs(z) < .47 and r > .1 else 0
    thread = lambda a, r, z: .018 * math.cos(a - z * 78) if r > .1 else 0
    side = lambda parts, s: group(parts, rot=(0, 0 if s > 0 else 180, 0))

    def disc(at, r, w, mat):
        """A cast plate: a fat rounded rim round a dished face."""
        f = at + w / 2
        return lathe([(0, at - w / 2), (r - .04, at - w / 2), (r, at - w / 2 + .05), (r, f - .05), (r - .05, f), (r * .86, f), (r * .8, f - .075), (r * .42, f - .075), (r * .36, f - .02), (0, f - .02)],
                     mat, .04, seg=256)

    parts = [lathe([(0, -.56), (.16, -.56), (.185, 0), (.16, .56), (0, .56)], STEEL, .02, seg=360, relief=grip, fine=.009)]
    for s in (-1, 1):
        ends = [
            lathe([(.1, .5), (.27, .5), (.3, .53), (.3, .59), (.27, .62), (.1, .62)], CHROME, .02),
            disc(.79, .97, .32, paint(YELLOW)), disc(1.1, .8, .28, paint('#2a2d3a')),
            lathe([(0, 1.2), (.135, 1.2), (.135, 1.57), (.1, 1.61), (0, 1.61)], STEEL, .01, seg=96, relief=thread, fine=.012),
            # The star nut that locks the plates.
            lathe([(0, 1.22), (.3, 1.22), (.31, 1.26), (.31, 1.38), (.27, 1.42), (.2, 1.42), (.2, 1.47), (0, 1.47)], CHROME, .02, seg=288,
                  relief=lambda a, r, z: -.045 * max(0, math.cos(a * 6)) ** 6 if r > .24 else 0),
            lathe([(.3, 1.2), (.345, 1.2), (.345, 1.24), (.3, 1.24)], RUBBER, .015),
        ]
        for words, at in (('10', 90), ('KG', -90)):
            t = text(words, .27, WHITE, (math.cos(R(at)) * .495, 0, math.sin(R(at)) * .495), (0, 0, 0), .05)
            ends.append(group([group([t], (0, 0, 1.18), (-90, 0, 0))], rot=(0, 0, 90)))
        parts.append(side(ends, s))
    group([group(parts, rot=(0, 90, 0))], rot=(0, 24, -42))


def book(w, d, h, mat, z, turn, trim):
    """Boards that overhang the pages, a rounded spine with raised bands, a title plate and a ribbon."""
    t, parts = .06, []
    for s in (-1, 1):
        parts.append(box((w, d, t), mat, .02, (0, 0, s * (h / 2 - t / 2))))
    n = 26
    arc = lambda r, k: (-w / 2 + .03 - math.sin(math.pi * k / n) * r * .22, -math.cos(math.pi * k / n) * r * .5)
    spine = [arc(h, k) for k in range(n + 1)] + [(-w / 2 + .06, h / 2 - t), (-w / 2 + .06, -h / 2 + t)]
    parts.append(plate(spine, d, mat, .015, rot=(0, 0, 0)))
    for y in (-.36, -.27, .27, .36):
        parts.append(plate([arc(h * 1.05, k) for k in range(n + 1)], .035, trim, .01, loc=(0, y * d, 0)))
    for k in range(3):
        band = [arc(h * 1.03, i) for i in range(round(n * (.3 + k * .15)), round(n * (.36 + k * .15)) + 1)]
        parts.append(plate(band + [(-w / 2, band[-1][1]), (-w / 2, band[0][1])], d * (.36 if k % 2 == 0 else .24), trim, .004))
    pages = max(8, round(h / .028))
    for k in range(pages):
        inset = .012 * math.sin(k * 2.4) + .006 * math.sin(k * 5.1)
        th = (h - t * 2) / pages
        parts.append(box((w - .15 + inset, d - .13 + inset, th * .8), paint('#f8ecd4', .7, 0), .004, (.015, 0, -h / 2 + t + th * (k + .5))))
    parts.append(sheet(-.035, -.36, .035, 0, trim, lambda x, v: Vector((.32 + x + .03 * math.sin(v * 9), -d / 2 + .05 - .07 * math.sin(min(1, -v * 4) * 1.5), v + .02)), 0, .008))
    return group(parts, (0, 0, z + h / 2), (0, 0, turn))


def books():
    book(2.3, 1.7, .5, paint(RED, .4, .2), 0, 58, paint(YELLOW))
    book(2.1, 1.55, .42, paint(TEAL, .4, .2), .5, 36, WHITE)
    top = 1.66
    knot = Vector((.86, -.5, top - .42))
    strands = [tube([knot + Vector((0, 0, .04)), knot + Vector((.055 * math.cos(a) * q, .055 * math.sin(a) * q, -.1)),
                     knot + Vector((.085 * math.cos(a) * q, .085 * math.sin(a) * q, -.44 - .02 * math.sin(a * 3)))], .013, paint(YELLOW, .5, 0))
               for q, n in ((1, 22), (.6, 13), (.2, 5)) for a in (TAU * k / n for k in range(n))]
    cap = group([
        lathe([(0, .92), (.64, .92), (.66, .95), (.69, 1.5), (0, 1.5)], paint(NAVY, .45, .15), .03),
        lathe([(.6, .9), (.67, .9), (.672, 1.0), (.6, 1.0)], paint(NAVY, .3), .02),
        box((1.8, 1.8, .07), paint(NAVY, .45, .15), .025, (0, 0, top - .07), (0, 0, 45)),
        box((1.62, 1.62, .02), paint(NAVY, .3), .008, (0, 0, top - .036), (0, 0, 45)),
        lathe([(0, top - .03), (.11, top - .03), (.1, top + .02), (.05, top + .05), (0, top + .055)], paint(YELLOW), .02),
        tube([(0, 0, top + .0), (.3, -.2, top + .0), (.6, -.36, top - .005), (.82, -.475, top - .03), (.86, -.5, top - .16), tuple(knot)], .026, paint(YELLOW, .45, .1), twist=3),
        lathe([(0, .02), (.05, .03), (.075, .0), (.05, -.04), (.066, -.06), (.066, -.1), (.05, -.12), (0, -.12)], GOLD, .012, loc=knot),
        *strands,
    ])
    cap.rotation_euler = (R(4), R(-5), R(8))


def capsule(loc, rot, flip=1, color=RED):
    """Two shells, the cap slipping over the body."""
    end = lambda r, s: [(math.sin(a) * r, s * (.36 + math.cos(a) * r)) for a in (R(90 * k / 14) for k in range(15))]
    return group([lathe(end(.275, flip) + [(.275, -flip * .06), (.262, -flip * .075), (0, -flip * .075)], paint(color), 0),
                  lathe(end(.258, -flip) + [(.258, 0), (0, 0)], WHITE, 0)], loc, rot)


def medicine():
    r = .82
    side = lambda x, z: Vector((math.sin(x / r) * r, -math.cos(x / r) * r, z))
    ribs = lambda a, q, z: -.03 * (.5 + .5 * math.cos(a * 46)) ** 3 if q > .76 and 2.02 < z < 2.46 else 0
    bottle = group([
        lathe([(0, .04), (.7, .04), (.74, 0), (r, .06), (r, 1.62), (.78, 1.78), (.62, 1.86), (.6, 1.98), (0, 1.98)], paint('#f7821b'), .07, seg=256),
        lathe([(.6, 1.86), (.74, 1.86), (.75, 1.94), (.6, 1.94)], WHITE, .018, seg=256),
        lathe([(0, 1.96), (.79, 1.96), (.8, 1.99), (.8, 2.48), (.75, 2.54), (.66, 2.54), (.63, 2.515), (0, 2.515)], WHITE, .03, seg=920, relief=ribs, fine=.03),
        lathe([(.42, 2.5), (.42, 2.53), (.48, 2.53), (.48, 2.5)], WHITE, .01),
        # The label, with its band, cross and printed lines. Keep the cross green: a red one on white is a protected emblem.
        sheet(-1.25, .24, 1.25, 1.5, PAPER, side, 0, .012),
        sheet(-1.25, 1.3, 1.25, 1.5, paint(NAVY, .5, 0), side, .012, .006), sheet(-1.25, .24, 1.25, .3, paint(NAVY, .5, 0), side, .012, .006),
        wrap(plate([(x * .78, z * .78) for x, z in CROSS], .1, paint(GREEN), .025, .03, (0, -.03, .88)), side),
        *[sheet(x, z, x + w, z + .035, SHADE, side, .012, .005, bevel=0) for x, z, w in
          ((-.95, 1.08, .42), (-.95, .98, .3), (-.95, .88, .38), (-.95, .78, .24), (.52, 1.08, .42), (.52, .98, .32), (.52, .88, .4), (-.22, .42, .44))],
    ], rot=(0, 10, 0))
    bottle.location = (.25, 0, 0)
    capsule((-1.2, -.45, .27), (90, 0, -70))
    capsule((-.62, -1.45, .27), (90, 0, 58), -1, BLUE)
    group([lathe([(0, 0), (.22, 0), (.25, .04), (.25, .1), (.2, .145), (0, .16)], paint('#ff9fb2'), .03), box((.4, .022, .03), SHADE, .008, (0, 0, .155), (0, 0, 24))], (.42, -1.5, 0))


def parcel():
    front = lambda x, z: Vector((x, -1.0, z))
    right = lambda x, z: Vector((1.0, x, z))
    top = lambda x, z: Vector((x, z, 1.72))
    arrow = lambda x, z: [(x - .15, z), (x + .15, z), (x, z + .19)]
    torn = lambda x, y: Vector((x, y, 0))
    glass = [(-.13, .42), (-.11, .24), (-.025, .16), (-.025, .04), (-.09, .0), (.09, .0), (.025, .04), (.025, .16), (.11, .24), (.13, .42)]
    group([
        box((2.0, 2.0, 1.62), paint('#d39a5c', .75, 0, 0, (45, .2, .015)), .035, (0, 0, .81)),
        # Two flaps with a seam below the tape and a thin shadow line above the sides.
        *[box((.99, 2.01, .07), paint('#d39a5c', .75, 0, 0, (45, .2, .015)), .022, (s * .503, 0, 1.685)) for s in (-1, 1)],
        # Tape: over the top and down the front, with a cut edge.
        sheet(-.2, -1.0, .2, 1.0, paint(BLUE, .35, .3), top, 0, .012), sheet(-.2, 1.2, .2, 1.725, paint(BLUE, .35, .3), lambda x, z: Vector((x, -1.006, z)), 0, .012, teeth=(9, .035)),
        # Shipping label.
        sheet(-.62, .42, .5, 1.36, PAPER, right, .002, .012),
        sheet(-.62, 1.18, .5, 1.36, INK, right, .014, .005, bevel=0),
        *[sheet(-.52, z, -.52 + w, z + .04, SHADE, right, .014, .005, bevel=0) for z, w in ((1.06, .5), (.98, .38), (.9, .44))],
        sheet(.2, .9, .4, 1.1, INK, right, .014, .005, bevel=0),
        *barcode(-.52, .5, .92, .3, INK, right, .014, 2),
        # This way up, and handle with care.
        *[plate(arrow(x, .5), .012, paint('#4f2f17', .6, 0), .002, loc=(0, -1.004, 0)) for x in (-.72, -.38)],
        *[box((.085, .012, .24), paint('#4f2f17', .6, 0), .002, (x, -1.004, .4)) for x in (-.72, -.38)], box((.66, .012, .04), paint('#4f2f17', .6, 0), .002, (-.55, -1.004, .22)),
        plate(glass, .012, paint('#4f2f17', .6, 0), .002, loc=(.62, -1.004, .24)),
    ], rot=(0, 0, -36))


def cutlery():
    # A fork and a knife in profile: the neck dips and the head lifts, like real ones.
    curve = lambda x, z: Vector((x, .16 * math.sin((z + .1) * 1.9) - .5 * x * x * max(0, min(1, (z - .2) * 3)), z))
    tine = lambda x: [(x - .052, .5), (x - .045, 1.22), (x - .02, 1.3), (x + .02, 1.3), (x + .045, 1.22), (x + .052, .5)]
    # Three slots cut the head into four tines.
    xs = (-.264, -.088, .088, .264)
    head = [(-.065, -.35), (-.052, .06), (-.075, .18), (-.15, .28), (-.25, .36), (-.305, .46), (-.316, .58)] + tine(xs[0])[1:-1]
    for x in xs[1:]:
        head += [(x - .124, .56), (x - .088, .52), (x - .052, .56)] + tine(x)[1:-1]
    head += [(.316, .58), (.305, .46), (.25, .36), (.15, .28), (.075, .18), (.052, .06), (.065, -.35)]

    def handle():
        grip = lathe([(0, -1.32), (.1, -1.32), (.15, -1.26), (.135, -.8), (.1, -.36), (0, -.36)], paint(RED), .05)
        collar = lathe([(0, -.38), (.108, -.38), (.108, -.3), (.07, -.24), (0, -.24)], CHROME, .015)
        pins = [lathe([(0, 0), (.035, 0), (.03, .02), (0, .024)], CHROME, .006, loc=(0, -.118 - i * .008, -.62 - i * .42), rot=(90, 0, 0)) for i in range(2)]
        for o in (grip, collar):
            o.scale = (1, .8, 1)
        return [grip, collar, *pins]

    group([wrap(plate(head, .075, CHROME, .03, .018), curve, .035), *handle()], (-.52, 0, 0), (-22, -9, -10))
    teeth = [(.205 + (.012 if k % 2 else 0), .15 + k * .035) for k in range(17)]
    blade = [(-.075, -.35), (.07, -.35), (.08, -.02), (.19, .06)] + teeth + [(.2, .85), (.13, 1.12), (-.02, 1.3), (-.09, 1.24), (-.1, .9), (-.085, 0)]
    thin = lambda x, z: Vector((x, .1 * math.sin((z + .1) * 1.5), z))
    group([wrap(plate(blade, .07, CHROME, .028), thin, .05), *handle()], (.5, 0, 0), (-22, 9, -16))


def calendar():
    curl = lambda x, z: Vector((x, -.25 - .55 * max(0, (x - z - 1.42)) ** 2, z + .12 * max(0, (x - z - 1.42))))
    days = [(i, j) for j in range(4) for i in range(5)]
    cell = lambda i, j: (-.7 + i * .35, .16 - j * .29)
    group([
        box((2.04, .34, 2.0), paint('#b02a24'), .1, (0, .0, 0)),
        *[box((1.92, .03, 1.5), PAPER, .012, (0, -.17 - k * .022, -.2 - k * .004), (0, (k - 1) * .35, 0)) for k in range(3)],
        sheet(-.96, -.96, .96, .55, WHITE, curl, 0, .014),
        box((2.06, .44, .46), paint(RED), .09, (0, -.06, .77)),
        # Every ring passes through its own punched hole.
        *[lathe([(0, 0), (.06, 0), (.06, .012), (0, .012)], SHADE, .004, loc=(-.72 + k * .288, -.278, .76), rot=(90, 0, 0)) for k in range(6)],
        *[tube([(-.72 + k * .288, -.27, .76), (-.72 + k * .288, -.34, .95), (-.72 + k * .288, -.17, 1.17), (-.72 + k * .288, .08, 1.12), (-.72 + k * .288, .16, .95)], .032, CHROME) for k in range(6)],
        *[plate([(x * .12, z * .1) for x, z in ((-1, -1), (1, -1), (1, 1), (-1, 1))], .02, paint('#b7c4e6', .5, 0) if (i + j) % 7 else paint(RED, .4), .006, .03, (cell(i, j)[0], -.275, cell(i, j)[1])) for i, j in days if (i, j) not in ((2, 1), (3, 1), (2, 2), (3, 2), (4, 3))],
        lathe([(0, 0), (.34, 0), (.36, .03), (.34, .06), (0, .06)], paint(GREEN), .02, loc=(.175, -.27, -.275), rot=(90, 0, 0)),
        tube([(-.0, -.35, -.27), (.12, -.35, -.4), (.36, -.35, -.13)], .042, WHITE),
    ], rot=(-8, 6, 24))


def star():
    """A soft, inflated star: the thickness grows with the distance from the edge."""
    edge = rounded(starry(1.25, .66), .3, 14, closed=True)
    flat = plate(edge, .02, paint(YELLOW), .001)

    def depth(p):
        d = min((p - (a + (b - a) * max(0, min(1, (p - a).dot(b - a) / (b - a).length_squared)))).length for a, b in zip(edge, edge[1:] + edge[:1]))
        return .4 * math.sqrt(max(0, 1 - (1 - min(1, d / .6)) ** 2))

    o = wrap(flat, FLAT, .022)
    me = o.data
    for v in me.vertices:
        v.co.y = (1 if v.co.y > 0 else -1) * depth(Vector((v.co.x, v.co.z)))
    o.modifiers.clear()
    smooth = o.modifiers.new('smooth', 'SMOOTH')
    smooth.factor, smooth.iterations = .5, 14
    group([o], rot=(-4, 10, 22))


def pin():
    # The sides leave the ball on a tangent, so the outline has no kink.
    r, up = .86, 1.85
    a0 = -math.asin(r / up)
    head = [(0, .0), (.035, .02)] + [(math.cos(a) * r, up + math.sin(a) * r) for a in (a0 + (math.pi / 2 - a0) * k / 40 for k in range(41))]
    face = -.7
    group([
        lathe(head, paint(RED), .02, seg=256),
        lathe([(.36, 0), (.52, 0), (.54, .2), (.5, .25), (.45, .24), (.42, .1), (.36, .1)], CHROME, .025, loc=(0, face, up), rot=(90, 0, 0)),
        lathe([(0, 0), (.45, 0), (.44, .2), (.3, .195), (0, .19)], WHITE, .02, loc=(0, face, up), rot=(90, 0, 0)),
    ], rot=(0, 12, 8))
    for a, b, h, m in ((.0, .3, .05, paint(RED)), (.42, .54, .035, CHROME), (.7, .77, .03, paint(RED))):
        lathe([(a, -.12), (b, -.12), (b, -.12 + h), (a, -.12 + h)], m, .012, loc=(-.0, 0, -.02))


def bag():
    w, d, h = .92, .42, 1.95
    verts, faces = [], []
    levels = 26
    for k in range(levels + 1):
        t = k / levels
        z, g, e = -h / 2 + h * t, d * (1 - .1 * t), w * (1 + .03 * t)
        fold = .15 * t ** 1.4  # the side gusset folds in towards the top
        verts += [(-e, -g, z), (0, -g - .012 * math.sin(math.pi * t), z), (e, -g, z), (e - fold, 0, z), (e, g, z), (0, g, z), (-e, g, z), (-e + fold, 0, z)]
    for k in range(levels):
        faces += [(k * 8 + i, k * 8 + (i + 1) % 8, (k + 1) * 8 + (i + 1) % 8, (k + 1) * 8 + i) for i in range(8)]
    faces.append(tuple(range(7, -1, -1)))
    body = mesh('bag', verts, faces, paint(TEAL))
    for p in body.data.polygons:
        p.use_smooth = False
    s = body.modifiers.new('solid', 'SOLIDIFY')
    s.thickness = .03
    b = body.modifiers.new('bevel', 'BEVEL')
    b.width, b.segments, b.limit_method, b.angle_limit = .02, 4, 'ANGLE', R(25)
    body.modifiers.new('normals', 'WEIGHTED_NORMAL').keep_sharp = False
    front = lambda x, z: Vector((x, -d * (1 - .1 * (z + h / 2) / h) - .012, z))
    cord = lambda y, lift: [(-.42, y, .72), (-.42, y * 1.06, 1.0), (-.28, y * .9, 1.42 + lift), (0, y * .8, 1.58 + lift), (.28, y * .9, 1.42 + lift), (.42, y * 1.06, 1.0), (.42, y, .72)]
    tag = group([
        plate([(-.15, -.26), (.15, -.26), (.15, .16), (.07, .27), (-.07, .27), (-.15, .16)], .035, paint(RED), .01, .02, holes=[ring(.035, 24, (0, .18))]),
        plate(starry(.085, .042, (0, -.04)), .012, WHITE, .003, loc=(0, -.02, 0)),
    ], (.47, -.53, .3), (0, -14, 0))
    group([
        body, tag,
        sheet(-.935, .74, .935, .97, paint(TEAL), front, .004, .016),
        sheet(-.93, -.62, .93, -.2, WHITE, front, .002, .01), sheet(-.93, -.15, .93, -.12, WHITE, front, .002, .01), sheet(-.93, -.7, .93, -.67, WHITE, front, .002, .01),
        wrap(plate(ring(.3), .05, paint(YELLOW), .015, loc=(0, -.03, -.41)), front), wrap(plate(starry(.19, .095), .05, WHITE, .015, .02, (0, -.07, -.41)), front),
        *[lathe([(.045, 0), (.09, 0), (.09, .02), (.07, .035), (.045, .02)], CHROME, .01, loc=(x, -d * .91 - .03, .84), rot=(90, 0, 0)) for x in (-.42, .42)],
        tube(cord(-d * .91 - .04, 0), .05, paint(CREAM, .5, .1), twist=3), tube(cord(d * .9, .05), .05, paint(CREAM, .5, .1), twist=3),
        tube([(.42, -.48, .95), (.5, -.52, .72), (.5, -.56, .5)], .012, SATIN),
    ], rot=(0, 5, 30))


def tick():
    reeds = lambda a, r, z: -.014 * (.5 + .5 * math.cos(a * 72)) if r > 1.14 and abs(z) < .12 else 0
    check = [(-.6, .06), (-.44, .24), (-.17, -.03), (.46, .58), (.63, .4), (-.17, -.4)]
    group([
        lathe([(0, -.2), (1.12, -.2), (1.17, -.15), (1.17, .15), (1.12, .2), (1.0, .2), (.95, .14), (0, .14)], paint(GREEN), .035, rot=(90, 0, 0), seg=1152, relief=reeds, fine=.03),
        lathe([(.9, .13), (.9, .165), (.945, .165), (.945, .13)], CHROME, .012, rot=(90, 0, 0), seg=256),
        *[lathe([(0, .13), (.026, .13), (.022, .155), (0, .16)], CHROME, .006, loc=(math.cos(TAU * k / 24) * .82, 0, math.sin(TAU * k / 24) * .82), rot=(90, 0, 0)) for k in range(24)],
        plate(check, .2, WHITE, .05, .06, (-.01, -.2, -.07)),
    ], rot=(-6, 0, 26))


def bill():
    # Paper fresh off the printer: the top leans back and the foot curls forward.
    roll = lambda x, z: Vector((x, .16 * math.sin(z * 1.5) - .5 * max(0, -z - .75) ** 1.7 + .02 * math.sin(x * 2), z + .12 * max(0, -z - .75)))
    row = lambda z, left, right: [sheet(-.62, z, -.62 + left, z + .055, paint('#3a4160', .55, 0), roll, 0, .008, bevel=0), sheet(.62 - right, z, .62, z + .055, paint('#3a4160', .55, 0), roll, 0, .008, bevel=0)]
    group([
        sheet(-.82, -1.35, .82, 1.3, WHITE, roll, -.026, .026, teeth=(11, .1)),
        wrap(plate(ring(.15), .03, paint(VIOLET), .008, loc=(0, 0, 1.04)), roll), wrap(plate(starry(.085, .042), .03, WHITE, .006, loc=(0, -.02, 1.04)), roll),
        sheet(-.3, .77, .3, .82, SHADE, roll, 0, .008, bevel=0),
        *row(.56, .5, .2), *row(.4, .62, .24), *row(.24, .42, .2), *row(.08, .56, .22),
        *[sheet(-.62 + k * .104, -.06, -.62 + k * .104 + .06, -.04, SHADE, roll, 0, .008, bevel=0) for k in range(12)],
        sheet(-.64, -.36, .64, -.14, paint(VIOLET), roll, 0, .02), sheet(-.54, -.275, -.16, -.22, WHITE, roll, .02, .008, bevel=0), sheet(.22, -.285, .54, -.21, WHITE, roll, .02, .008, bevel=0),
        *barcode(-.58, -.86, 1.16, .34, paint('#3a4160', .55, 0), roll, 0, 2),
    ], rot=(-6, 8, 24))


def ticket():
    def stub(mat, ink, star, loc, rot):
        side = lambda s: [(s * 1.4 - s * .2 * math.sin(math.pi * k / 14), -s * .2 * math.cos(math.pi * k / 14)) for k in range(15)]
        wave = lambda x, z: Vector((x, .05 * math.sin(x * 1.9), z))
        shape = [(-1.4, -.76), (1.4, -.76)] + side(1) + [(1.4, .76), (-1.4, .76)] + side(-1)
        rim = lambda k: [(-1.12 + .0 * k, -.6), (.46, -.6), (.46, .6), (-1.12, .6)]
        inner = [(-1.09, -.57), (.43, -.57), (.43, .57), (-1.09, .57)]
        on = lambda x, z: wave(x, z) + Vector((0, -.045, 0))
        return group([
            wrap(plate(shape, .09, mat, .02, holes=[ring(.028, 20, (.66, -.6 + k * .2)) for k in range(7)]), wave, .06),
            wrap(plate(rim(0), .02, ink, .005, .06, holes=[rounded(inner, .05, closed=True)], loc=(0, 0, 0)), on, .06),
            wrap(plate(starry(.4, .2), .08, star, .025, .04, (-.33, -.02, .0)), on, .06),
            *[sheet(x, z, x + .22, z + .045, ink, on, 0, .012, bevel=0) for x, z in ((-1.0, .42), (-1.0, -.46), (.13, .42), (.13, -.46))],
            *[sheet(.84 + z * .0, z, 1.12, z + w, ink, on, 0, .012, bevel=0) for z, w in ((-.5, .05), (-.4, .02), (-.34, .07), (-.22, .02), (-.16, .04), (-.08, .02), (-.02, .07), (.1, .03), (.17, .02), (.23, .06), (.33, .02), (.39, .05), (.48, .02))],
        ], loc, rot)

    group([stub(paint(YELLOW), paint('#8a4b00'), paint('#8a4b00'), (.12, .16, .2), (0, -13, 0)), stub(paint(VIOLET), WHITE, paint(YELLOW), (0, 0, 0), (0, 0, 0))], rot=(-8, -17, 24))


def wallet():
    frame = lambda w, h, y: [(-w, y, -h), (w, y, -h), (w, y, h), (-w, y, h)]
    card = lambda mat, ink, loc, tilt: group([
        box((1.62, .04, 1.0), mat, .018), sheet(-.81, .26, .81, .4, ink, lambda x, z: Vector((x, -.021, z)), 0, .004, bevel=0),
        box((.2, .012, .15), GOLD, .02, (-.56, -.022, .1)), *[sheet(.1 + k * .16, .08, .2 + k * .16, .13, ink, lambda x, z: Vector((x, -.021, z)), 0, .004, bevel=0) for k in range(4)],
    ], loc, (0, tilt, 0))
    group([
        card(paint(BLUE), WHITE, (.1, .13, .62), 5), card(paint(GREEN), WHITE, (-.1, .02, .56), -4), card(paint(YELLOW), paint('#8a4b00'), (.04, -.09, .42), 1),
        # Two padded covers round the cards, joined by the fold on the left.
        box((2.2, .2, 1.56), paint('#a9562a', .36, .2, 0, (34, .28, .02), 'leather'), .09, (0, .24, 0)), box((2.2, .2, 1.5), paint('#a9562a', .36, .2, 0, (34, .28, .02), 'leather'), .09, (0, -.23, -.02)),
        tube([(-1.02, 0, -.7), (-1.04, 0, 0), (-1.02, 0, .68)], .29, paint('#a9562a', .36, .2, 0, (34, .28, .02), 'leather')),
        *stitches(frame(.98, .65, -.325)[:3] + [(-.86, -.325, .63)], gap=.085),
        *stitches([(-.86, -.325, .63), (-.86, -.325, -.65)], gap=.085),
        # The strap comes over from the back and snaps shut.
        box((.78, .12, .5), paint('#a9562a', .36, .2, 0, (34, .28, .02), 'leather'), .055, (.82, -.36, 0)), tube([(1.12, -.3, 0), (1.21, -.05, 0), (1.12, .25, 0)], .05, paint('#a9562a', .36, .2, 0, (34, .28, .02), 'leather')),
        *stitches([(1.1, -.418, .18), (.53, -.418, .18), (.53, -.418, -.18), (1.1, -.418, -.18)], gap=.075, size=.012),
        lathe([(0, 0), (.14, 0), (.15, .02), (.13, .05), (.1, .045), (.085, .06), (0, .075)], GOLD, .012, loc=(.72, -.415, 0), rot=(90, 0, 0)),
        plate(starry(.15, .075), .03, GOLD, .01, .01, (-.52, -.34, .32)),
    ], rot=(-8, 8, 26))


# ---------------------------------------------------------------- the studio

OBJECTS = {f.__name__: f for f in (cup, bell, dumbbell, books, medicine, parcel, cutlery, calendar, star, pin, bag, tick, bill, ticket, wallet)}
BIG = {'cutlery', 'cup', 'bell', 'dumbbell', 'books', 'medicine', 'parcel'}
# How far the camera looks down.
TILT = {'bell': 16, 'books': 24, 'parcel': 28, 'medicine': 18, 'cup': 22, 'pin': 16, 'bag': 14}


def light(name, loc, size, power, target=(0, 0, .9)):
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
    stops[0].position, stops[0].color = 0, (.05, .05, .06, 1)
    stops[1].position, stops[1].color = .95, (1, 1, 1, 1)
    for at, v in ((.05, .6), (.12, .04), (.38, .09), (.6, .5)):
        stops.new(at).color = (v, v, v * 1.04, 1)
    nodes['Background'].inputs['Strength'].default_value = .6
    light('key', (-5, -5.5, 6), (4, 4), 480)
    light('strip', (5, -3.6, 1.6), (.8, 7), 190)
    light('low strip', (-5.5, -2.4, .4), (.5, 5), 90)
    light('rim left', (-4.5, 4, 3), (1.6, 5), 380)
    light('rim right', (5, 4, 4), (2, 5), 460)
    light('top', (0, 0, 7.5), (4, 4), 220)

    cam = bpy.data.cameras.new('camera')
    cam.lens = 90
    c = bpy.data.objects.new('camera', cam)
    s.collection.objects.link(c)
    s.camera = c
    a = R(TILT.get(name, 8))
    c.location = Vector((0, -11 * math.cos(a), .9 + 11 * math.sin(a)))
    c.rotation_euler = (Vector((0, 0, .9)) - c.location).to_track_quat('-Z', 'Y').to_euler()
    size = 720 if name in BIG else 400
    s.render.resolution_x = s.render.resolution_y = size
    # Fill the square with the object, whatever its size.
    bpy.context.view_layer.update()
    deps = bpy.context.evaluated_depsgraph_get()
    points = []
    for o in s.objects:
        if o.type in ('MESH', 'CURVE', 'FONT'):
            e = o.evaluated_get(deps)
            m = e.to_mesh()
            points += [e.matrix_world @ v.co for v in list(m.vertices)[::1 if len(m.vertices) < 5000 else 7]]
            e.to_mesh_clear()
    for _ in range(3):
        bpy.context.view_layer.update()
        seen = [world_to_camera_view(s, c, p) for p in points]
        xs, ys = [p.x for p in seen], [p.y for p in seen]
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
    s.cycles.samples, s.cycles.use_denoising = 48 if DRAFT else 768, True
    s.render.film_transparent = True
    s.view_settings.view_transform = 'Standard'
    s.render.image_settings.file_format, s.render.image_settings.color_mode, s.render.image_settings.quality = 'WEBP', 'RGBA', 90
    s.render.filepath = os.path.join(OUT, name + '.webp')
    bpy.ops.render.render(write_still=True)


bpy.ops.preferences.addon_enable(module='cycles')
for name, build in OBJECTS.items():
    if not ONLY or name in ONLY:
        reset()
        build()
        studio(name)
