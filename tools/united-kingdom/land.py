"""Cuts the four nations to their coast: OpenStreetMap's outlines of them go out to sea.

    python tools/united-kingdom/land.py

Run after tools/timetable/extract.py. Replaces downloads/united-kingdom/regions.json; the rest keeps the territorial sea, for tunnels and bridges.
"""
import json
import sys
from pathlib import Path

import osmium
from osmium import filter as only
from osmium import osm
from shapely import union_all
from shapely.geometry import LineString, Polygon
from shapely.geometry.polygon import orient
from shapely.ops import linemerge, polygonize, unary_union
from shapely.prepared import prep

root = Path(__file__).resolve().parents[2]
manifest = json.loads((root / "tools/united-kingdom/sources.json").read_text("utf8"))
out = root / "downloads" / "united-kingdom"
source = out / next(d["file"] for d in manifest["downloads"] if d["use"] == "track")
SPECK = 1e-4                            # square degrees, under 1 square km: too small to draw
small, wanted = out / "coast.osm.pbf", manifest["extract"]["regions"]

if not small.exists():
    part = out / "coast.partial.osm.pbf"
    part.unlink(missing_ok=True)
    with osmium.BackReferenceWriter(str(part), str(source), remove_tags=False) as w:
        for o in osmium.FileProcessor(str(source), osm.WAY).with_filter(only.TagFilter(("natural", "coastline"))):
            w.add(o)
        for o in osmium.FileProcessor(str(source), osm.RELATION).with_filter(only.TagFilter(("boundary", "administrative"))):
            if o.tags.get("ISO3166-2") in wanted and o.tags.get("admin_level") == "4":
                w.add(o)
    part.replace(small)

points, lines, coast, regions = {}, {}, [], {}
for o in osmium.FileProcessor(str(small)):
    if o.is_node():
        points[o.id] = (round(o.location.lon, 7), round(o.location.lat, 7))
    elif o.is_way():
        lines[o.id] = [points[n.ref] for n in o.nodes if n.ref in points]
        if o.tags.get("natural") == "coastline" and len(lines[o.id]) > 1:
            coast.append(lines[o.id])
    elif o.tags.get("ISO3166-2") in wanted and o.tags.get("admin_level") == "4":
        outer = [LineString(lines[m.ref]) for m in o.members if m.type == "w" and m.role != "inner" and len(lines.get(m.ref, ())) > 1]
        regions[o.tags["ISO3166-2"]] = unary_union(list(polygonize(outer))).buffer(0)
if set(regions) != set(wanted):
    sys.exit(f"Missing outlines: {sorted(set(wanted) - set(regions))}")

# Coastline has land on its left, so a face with coast along its outside, walked the way the coast runs, is land.
steps = {(a, b) for line in coast for a, b in zip(line, line[1:])}
faces = [orient(f) for f in polygonize(unary_union([LineString(line) for line in coast] + [g.boundary for g in regions.values()]))]
held = {k: prep(g) for k, g in regions.items()}
land, unsure = {k: [] for k in regions}, []
for face in faces:
    key = next((k for k, g in held.items() if g.contains(face.representative_point())), None)
    if not key:
        continue
    ring = list(face.exterior.coords)
    along = sum((a, b) in steps for a, b in zip(ring, ring[1:]))
    against = sum((b, a) in steps for a, b in zip(ring, ring[1:]))
    if along > against:
        land[key].append(face)
    elif not along and not against and face.area > 1e-4:
        unsure.append((key, round(face.area, 4), face.representative_point().coords[0]))
land = {k: unary_union(v) for k, v in land.items()}
print("square degrees of land", {k: round(g.area, 3) for k, g in land.items()}, "no coast", unsure)

# As in extract.py: regions that touch keep the same points on their common border.
arcs = linemerge(unary_union([g.boundary for g in land.values()]))
shapes = [f for f in polygonize(union_all([arc.simplify(0.0025) for arc in arcs.geoms], grid_size=0.001)) if f.area > SPECK]
held = {k: prep(g) for k, g in land.items()}
ready = {k: [[[[round(v, 5) for v in p] for p in ring.coords] for ring in (f.exterior, *f.interiors)] for f in shapes if held[k].contains(f.representative_point())] for k in sorted(land)}
names = {k: v["name"] for k, v in json.loads((out / "regions.json").read_text("utf8")).items()}
(out / "regions.json").write_text(json.dumps({k: dict(name=names[k], polygons=v) for k, v in ready.items()}, separators=(",", ":"), ensure_ascii=False), encoding="utf8", newline="\n")
print("parts", {k: len(v) for k, v in ready.items()})
for k, v in ready.items():
    print(k, [[round(x, 2) for x in Polygon(p[0]).bounds] for p in sorted(v, key=lambda p: -Polygon(p[0]).area)[:3]])
