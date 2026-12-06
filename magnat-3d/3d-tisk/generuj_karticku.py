"""Vyrobí 3D model kartičky hry Magnát 3D pro 3D tiskárnu (soubory STL).

Spuštění:  python3 generuj_karticku.py
Potřebuje: pip install trimesh shapely segno mapbox_earcut matplotlib

Výstup:
  magnat3d_karticka.stl         celá kartička v jednom kuse (jedna barva)
  magnat3d_karticka_zaklad.stl  jen destička (pro tisk ve dvou barvách)
  magnat3d_karticka_napisy.stl  jen vystouplé nápisy, QR kód a rámeček
  nahled.png                    obrázek, jak kartička vypadá shora
"""
import os

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import segno
import trimesh
from matplotlib.font_manager import FontProperties
from matplotlib.textpath import TextPath
from shapely import affinity
from shapely.geometry import Point, Polygon, box
from shapely.ops import unary_union

URL = "https://kamen006.github.io/techtycoon/magnat-3d/"

# rozměry v milimetrech
W, H = 86.0, 54.0          # velikost kreditky
BASE = 1.4                 # tloušťka destičky (bez nápisů)
RAISE = 0.8                # o kolik vystupují nápisy (4 vrstvy po 0,2 mm), celkem 2,2 mm
CORNER = 4.0               # zaoblení rohů
MARGIN = 3.5               # okraj
QR_SIZE = 27.0             # QR kód (asi 0,9 mm na čtvereček, tiskne se tryskou 0,4 mm)
HOLE = (W - 7.0, H - 7.0)  # dírka na klíčenku
HOLE_R = 2.6

FONT = FontProperties(family="DejaVu Sans", weight="bold")
OUT = os.path.dirname(os.path.abspath(__file__))


def rounded_rect(w, h, r):
    return box(r, r, w - r, h - r).buffer(r, resolution=16)


def text_shape(txt, height, x, y, max_width=None):
    """Nápis jako 2D tvar: písmena s dírami (A, Á, 0, 6…) přes sudý/lichý počet obrysů."""
    path = TextPath((0, 0), txt, size=10, prop=FONT)
    shape = Polygon()
    for ring in path.to_polygons():
        if len(ring) >= 3:
            shape = shape.symmetric_difference(Polygon(ring).buffer(0))
    minx, miny, maxx, maxy = shape.bounds
    caps = TextPath((0, 0), "M", size=10, prop=FONT).get_extents()
    s = height / caps.height                         # výška velkého písmene = height mm
    if max_width and (maxx - minx) * s > max_width:  # když by se nevešel, zmenší se
        s = max_width / (maxx - minx)
    shape = affinity.scale(shape, s, s, origin=(0, 0))
    return affinity.translate(shape, x - minx * s, y)


def qr_shape(data, size, x, y):
    qr = segno.make(data, error="m", boost_error=False)
    m = qr.matrix
    n = len(m)
    cell = size / n
    cells = []
    for r, row in enumerate(m):
        c = 0
        while c < n:                       # sousední čtverečky v řádku se spojí do jednoho pruhu
            if row[c]:
                start = c
                while c < n and row[c]:
                    c += 1
                cells.append(box(x + start * cell, y + (n - r - 1) * cell, x + c * cell, y + (n - r) * cell))
            else:
                c += 1
    # nepatrné rozšíření spojí čtverečky, které se dotýkají jen rohem (jinak by model nebyl vodotěsný)
    return unary_union(cells).buffer(0.03, join_style=2), n, cell


def extrude(geom, height, z0):
    polys = [geom] if geom.geom_type == "Polygon" else list(geom.geoms)
    meshes = []
    for p in polys:
        if p.area < 1e-4:
            continue
        mesh = trimesh.creation.extrude_polygon(p, height, engine="earcut")
        mesh.apply_translation((0, 0, z0))
        meshes.append(mesh)
    return trimesh.util.concatenate(meshes)


# --- destička s dírkou na klíčenku ---
plate = rounded_rect(W, H, CORNER).difference(Point(HOLE).buffer(HOLE_R, resolution=24))

# --- vystouplé věci ---
inner = affinity.translate(rounded_rect(W - 2.4, H - 2.4, CORNER - 1.2), 1.2, 1.2)
border = rounded_rect(W, H, CORNER).difference(inner)
ring = Point(HOLE).buffer(HOLE_R + 1.4, resolution=24).difference(Point(HOLE).buffer(HOLE_R, resolution=24))
title = text_shape("MAGNÁT 3D", 7.5, MARGIN + 2.0, H - MARGIN - 10.5, max_width=W - 2 * MARGIN - 14)
qr, n, cell = qr_shape(URL, QR_SIZE, MARGIN + 1.5, MARGIN + 1.5)
tx = MARGIN + 1.5 + QR_SIZE + 3.0
tw = W - tx - MARGIN - 1.5
lines = [("Hraj zdarma", 3.6), ("v prohlížeči:", 3.6), ("kamen006.github.io", 3.0), ("/techtycoon", 3.0), ("/magnat-3d", 3.0)]
ty = MARGIN + 1.5 + QR_SIZE - 3.6
texts = []
for txt, hgt in lines:
    texts.append(text_shape(txt, hgt, tx, ty, max_width=tw))
    ty -= hgt + 2.0
raised = unary_union([border, ring, title, qr] + texts).intersection(plate.buffer(0)).buffer(0.01, join_style=2).buffer(-0.01, join_style=2)

# --- 3D ---
base_mesh = extrude(plate, BASE, 0.0)
top_mesh = extrude(raised, RAISE, BASE)
full = trimesh.util.concatenate([base_mesh, top_mesh])
base_mesh.export(os.path.join(OUT, "magnat3d_karticka_zaklad.stl"))
top_mesh.export(os.path.join(OUT, "magnat3d_karticka_napisy.stl"))
full.export(os.path.join(OUT, "magnat3d_karticka.stl"))

# --- náhled shora ---
fig, ax = plt.subplots(figsize=(8.6, 5.4), dpi=150)
def draw(g, color):
    for p in ([g] if g.geom_type == "Polygon" else g.geoms):
        xs, ys = p.exterior.xy
        ax.fill(xs, ys, color=color, linewidth=0)
        for hole in p.interiors:
            hx, hy = hole.xy
            ax.fill(hx, hy, color="#f2f2f2", linewidth=0)
draw(plate, "#f2f2f2")   # destička: světlý filament
draw(raised, "#111111")  # nápisy a QR kód: tmavý filament (jinak mobil QR kód nepřečte)
ax.set_xlim(-2, W + 2); ax.set_ylim(-2, H + 2); ax.set_aspect("equal"); ax.axis("off")
fig.patch.set_facecolor("#ffffff")
plt.savefig(os.path.join(OUT, "nahled.png"), bbox_inches="tight", pad_inches=0.15)

print(f"Hotovo: {W} x {H} x {BASE + RAISE} mm, QR {n}x{n} čtverečků po {cell:.2f} mm")
print("Trojúhelníků:", len(full.faces), "| vodotěsná destička:", base_mesh.is_watertight, "| nápisy:", top_mesh.is_watertight)
