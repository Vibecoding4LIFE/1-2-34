"""Kleiner 2D-Papierschnitt-Baukasten für Blender (bpy).

Flächen werden mit shapely geformt und als flache Kurven mit Emissions-Material
unter einer orthografischen Kamera gerendert. Einheit ist ein Bildpunkt,
Ursprung unten links. Nur für die Vorschaubilder, kein Spielcode.
"""
import math
import os

import bpy
from shapely import affinity
from shapely.geometry import LineString, MultiPolygon, Point, Polygon
from shapely.ops import unary_union

W, H = 1920, 1080
CREME = "#fff6e3"
TINTE = "#2b2a3d"
FONT_DIR = os.environ.get("VORSCHAU_FONTS", "/tmp/f")

_mats, _fonts = {}, {}
_z = 0.0


def neu(hintergrund):
    """Leert die Szene und richtet Kamera und Rendern ein."""
    global _z
    _z = 0.0
    _mats.clear()
    _fonts.clear()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.device = "CPU"
    s.cycles.samples = 24
    s.cycles.use_denoising = False
    s.cycles.max_bounces = 0
    s.cycles.transparent_max_bounces = 32
    s.render.resolution_x, s.render.resolution_y = W, H
    s.view_settings.view_transform = "Standard"
    s.render.image_settings.file_format = "PNG"
    s.render.image_settings.color_mode = "RGB"
    cam = bpy.data.cameras.new("Kamera")
    cam.type = "ORTHO"
    cam.ortho_scale = W
    cam.clip_end = 5000
    ob = bpy.data.objects.new("Kamera", cam)
    ob.location = (W / 2, H / 2, 2000)
    s.collection.objects.link(ob)
    s.camera = ob
    flaeche(rechteck(-50, -50, W + 100, H + 100), hintergrund)


def rendere(pfad):
    s = bpy.context.scene
    s.render.filepath = pfad
    bpy.ops.render.render(write_still=True)


def _linear(hexfarbe):
    c = [int(hexfarbe[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c]


def material(farbe, alpha=1.0):
    key = (farbe, round(alpha, 3))
    if key in _mats:
        return _mats[key]
    m = bpy.data.materials.new(f"{farbe}-{alpha}")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs[0].default_value = (*_linear(farbe), 1)
    if alpha >= 1:
        nt.links.new(em.outputs[0], out.inputs[0])
    else:
        tr = nt.nodes.new("ShaderNodeBsdfTransparent")
        mix = nt.nodes.new("ShaderNodeMixShader")
        mix.inputs[0].default_value = alpha
        nt.links.new(tr.outputs[0], mix.inputs[1])
        nt.links.new(em.outputs[0], mix.inputs[2])
        nt.links.new(mix.outputs[0], out.inputs[0])
    _mats[key] = m
    return m


def _hoeher():
    global _z
    _z += 0.05
    return _z


def _teile(g):
    if g.is_empty:
        return []
    if isinstance(g, Polygon):
        return [g]
    return [p for p in getattr(g, "geoms", []) if isinstance(p, Polygon) and p.area > .05]


def flaeche(geom, farbe, alpha=1.0):
    """Zeichnet eine shapely-Fläche über alles bisherige."""
    teile = _teile(geom)
    if not teile:
        return
    cu = bpy.data.curves.new("f", "CURVE")
    cu.dimensions = "2D"
    cu.fill_mode = "BOTH"
    for p in teile:
        for ring in [p.exterior, *p.interiors]:
            pts = list(ring.coords)[:-1]
            sp = cu.splines.new("POLY")
            sp.points.add(len(pts) - 1)
            for q, (x, y) in zip(sp.points, pts):
                q.co = (x, y, 0, 1)
            sp.use_cyclic_u = True
    cu.materials.append(material(farbe, alpha))
    ob = bpy.data.objects.new("f", cu)
    ob.location.z = _hoeher()
    bpy.context.scene.collection.objects.link(ob)


def text(s, x, y, groesse, farbe=TINTE, ausrichtung="LEFT", gewicht=600, alpha=1.0, zeilen=1.05):
    """Text mit der Grundlinie bei y."""
    if gewicht not in _fonts:
        _fonts[gewicht] = bpy.data.fonts.load(os.path.join(FONT_DIR, f"Fredoka-{gewicht}.ttf"))
    cu = bpy.data.curves.new("t", "FONT")
    cu.body = s
    cu.font = _fonts[gewicht]
    cu.size = groesse
    cu.align_x = ausrichtung
    cu.space_line = zeilen
    cu.materials.append(material(farbe, alpha))
    ob = bpy.data.objects.new("t", cu)
    ob.location = (x, y, _hoeher())
    bpy.context.scene.collection.objects.link(ob)


# ---- Formen -----------------------------------------------------------------

def ell(cx, cy, rx, ry=None, rot=0):
    e = affinity.scale(Point(0, 0).buffer(1, 40), rx, ry or rx)
    return affinity.translate(affinity.rotate(e, rot, origin=(0, 0)), cx, cy)


def poly(*pts):
    return Polygon(pts).buffer(0)


def rund(g, r):
    return g.buffer(-r).buffer(2 * r).buffer(-r)


def linie(w, *pts):
    return LineString(pts).buffer(w / 2, 12)


def bogen(w, *pts):
    """Weiche Linie durch die Punkte."""
    return LineString(_weg(pts)).buffer(w / 2, 12)


def keil(w0, w1, *pts):
    """Linie, die von Breite w0 auf w1 zuläuft."""
    b = _weg(pts)
    n = len(b) - 1
    return unary_union([
        unary_union([Point(b[i]).buffer((w0 + (w1 - w0) * i / n) / 2),
                     Point(b[i + 1]).buffer((w0 + (w1 - w0) * (i + 1) / n) / 2)]).convex_hull
        for i in range(n)])


def _weg(pts):
    """Catmull-Rom-Kurve durch die Punkte."""
    p = [pts[0], *pts, pts[-1]]
    out = []
    for i in range(1, len(p) - 2):
        for k in range(8):
            t = k / 8
            out.append(tuple(.5 * ((2 * p[i][a]) + (-p[i - 1][a] + p[i + 1][a]) * t
                       + (2 * p[i - 1][a] - 5 * p[i][a] + 4 * p[i + 1][a] - p[i + 2][a]) * t * t
                       + (-p[i - 1][a] + 3 * p[i][a] - 3 * p[i + 1][a] + p[i + 2][a]) * t ** 3)
                       for a in (0, 1)))
    out.append(pts[-1])
    return out


def rechteck(x, y, w, h, r=0):
    r = min(r, w / 2 - .1, h / 2 - .1)
    if r <= 0:
        return poly((x, y), (x + w, y), (x + w, y + h), (x, y + h))
    return poly((x + r, y + r), (x + w - r, y + r), (x + w - r, y + h - r), (x + r, y + h - r)).buffer(r, 16)


def spiegel(g):
    """Fläche plus ihr Spiegelbild an der Längsachse."""
    return unary_union([g, affinity.scale(g, 1, -1, origin=(0, 0))])


def setze(g, x, y, s=1, rot=0):
    return affinity.translate(affinity.rotate(affinity.scale(g, s, s, origin=(0, 0)), rot, origin=(0, 0)), x, y)


def dunkler(f, k=.82):
    c = [int(f[i:i + 2], 16) for i in (1, 3, 5)]
    return "#%02x%02x%02x" % tuple(max(0, min(255, int(v * k))) for v in c)


def heller(f, k=.25):
    c = [int(f[i:i + 2], 16) for i in (1, 3, 5)]
    return "#%02x%02x%02x" % tuple(int(v + (255 - v) * k) for v in c)


def papier(g, farbe, dicke, schatten=.2):
    """Ausgeschnittenes Papier: harter Schatten, Fläche, dunkle Unterkante."""
    flaeche(affinity.translate(g, dicke * .8, -dicke), TINTE, schatten)
    flaeche(g, farbe)
    flaeche(g.difference(affinity.translate(g, -dicke * .35, dicke * .45)), dunkler(farbe))


def aufkleber(lagen, x, y, s, rot=0, rand=.11, schatten=True, alpha=1.0):
    """Setzt eine Figur aus Lagen (Fläche, Farbe, Schattierung) mit Cremerand."""
    lagen = [(setze(g, x, y, s, rot), f, t) for g, f, t in lagen]
    umriss = unary_union([g for g, _, _ in lagen]).buffer(rand * s, 16)
    umriss = MultiPolygon([Polygon(p.exterior) for p in _teile(umriss)])
    if schatten:
        flaeche(affinity.translate(umriss, s * .09, -s * .12), TINTE, .22 * alpha)
    flaeche(umriss, CREME, alpha)
    for g, f, t in lagen:
        flaeche(g, f, alpha)
        if t:
            v = s * .09
            flaeche(g.difference(affinity.translate(g, -v * .7, v)), dunkler(f), alpha)
