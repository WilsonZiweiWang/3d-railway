"""Joins the 21 counties into the eight national areas (riksområden) and cuts them to their coast and the largest lakes: OpenStreetMap's outlines go out to sea.

    python tools/sweden/land.py

Run after tools/timetable/extract.py. The areas are those of Statistics Sweden, NUTS 2. Replaces downloads/sweden/regions.json; the rest keeps the territorial sea, for tunnels and bridges.
"""
import json
import sys
from collections import Counter
from pathlib import Path

import osmium
from osmium import filter as only
from osmium import osm
from shapely import union_all
from shapely.geometry import LineString, Point, Polygon
from shapely.geometry.polygon import orient
from shapely.ops import linemerge, polygonize, unary_union
from shapely.prepared import prep

root = Path(__file__).resolve().parents[2]
manifest = json.loads((root / "tools/sweden/sources.json").read_text("utf8"))
out = root / "downloads" / "sweden"
source = out / next(d["file"] for d in manifest["downloads"] if d["use"] == "track")
SPECK = 1e-4                            # square degrees, under 1 square km: too small to draw
small, wanted, mend = out / "coast.osm.pbf", manifest["extract"]["regions"], manifest["extract"]["mend"]
GROUPS = {
    "stockholm": "AB",
    "east-middle": "C D E T U",
    "smaland": "F G H I",
    "south": "K M",
    "west": "N O",
    "north-middle": "S W X",
    "middle-norrland": "Y Z",
    "upper-norrland": "AC BD",
}
LAKES = ("Vänern", "Vättern", "Mälaren", "Hjälmaren", "Storsjön", "Siljan")   # the largest, cut out of the land
if sorted("SE-" + n for own in GROUPS.values() for n in own.split()) != sorted(wanted):
    sys.exit("The groups do not hold every county once")


def outline(parts):
    """The area inside the ways of an outline. Loose ends are joined to the nearest other loose end, as in extract.py."""
    loose = sorted(p for p, n in Counter(p for line in parts for p in (line.coords[0], line.coords[-1])).items() if n % 2)
    for gap, a, b in sorted((Point(a).distance(Point(b)), a, b) for i, a in enumerate(loose) for b in loose[i + 1:]):
        if gap <= mend and a in loose and b in loose:
            parts.append(LineString([a, b]))
            loose.remove(a)
            loose.remove(b)
    return unary_union(list(polygonize(parts))).buffer(0)


if not small.exists():
    part = out / "coast.partial.osm.pbf"
    part.unlink(missing_ok=True)
    with osmium.BackReferenceWriter(str(part), str(source), remove_tags=False) as w:
        for o in osmium.FileProcessor(str(source), osm.WAY).with_filter(only.TagFilter(("natural", "coastline"))):
            w.add(o)
        for o in osmium.FileProcessor(str(source), osm.RELATION).with_filter(only.TagFilter(("boundary", "administrative"))):
            if o.tags.get("ISO3166-2") in wanted and o.tags.get("admin_level") == "4":
                w.add(o)
        for o in osmium.FileProcessor(str(source), osm.RELATION).with_filter(only.TagFilter(("natural", "water"))):
            if o.tags.get("name") in LAKES:
                w.add(o)
    part.replace(small)

points, lines, coast, regions, lakes = {}, {}, [], {}, []
for o in osmium.FileProcessor(str(small)):
    if o.is_node():
        points[o.id] = (round(o.location.lon, 7), round(o.location.lat, 7))
    elif o.is_way():
        lines[o.id] = [points[n.ref] for n in o.nodes if n.ref in points]
        line = lines[o.id]
        if o.tags.get("natural") == "coastline" and len(line) > 1 and not (line[0] == line[-1] and len(line) > 3 and Polygon(line).area < SPECK):   # most of the islands are too small to draw
            coast.append(line)
    elif o.tags.get("ISO3166-2") in wanted and o.tags.get("admin_level") == "4":
        outer = [LineString(lines[m.ref]) for m in o.members if m.type == "w" and m.role != "inner" and len(lines.get(m.ref, ())) > 1]
        regions[o.tags["ISO3166-2"]] = outline(outer)
    elif o.tags.get("natural") == "water" and o.tags.get("name") in LAKES:
        rings = {}
        for inner in (False, True):
            own = [lines[m.ref] for m in o.members if m.type == "w" and (m.role == "inner") == inner and len(lines.get(m.ref, ())) > 1]
            own = [LineString(line) for line in own if not (line[0] == line[-1] and len(line) > 3 and Polygon(line).area < SPECK)]
            rings[inner] = unary_union(list(polygonize(own)))
        water = rings[False].difference(rings[True])
        if water.area > 0.03:           # several ponds share these names
            lakes.append((o.tags["name"], water.buffer(0)))
if set(regions) != set(wanted):
    sys.exit(f"Missing outlines: {sorted(set(wanted) - set(regions))}")

regions = {k: unary_union([regions["SE-" + n].buffer(1e-6) for n in own.split()]) for k, own in GROUPS.items()}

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
    elif not along and not against and not any((a, b) in steps or (b, a) in steps for hole in face.interiors for a, b in zip(hole.coords, hole.coords[1:])):
        # Inland. The open sea round Gotland has no coast on its outside, but has one on its inside.
        land[key].append(face)
        if face.area > 1e-4:
            unsure.append((key, round(face.area, 4), face.representative_point().coords[0]))
print("lakes", [(name, round(g.area, 3)) for name, g in lakes])
if {name for name, _ in lakes} != set(LAKES):
    sys.exit("A lake is missing")
water = unary_union([g for _, g in lakes])
land = {k: unary_union(v).difference(water) for k, v in land.items()}
print("square degrees of land", {k: round(g.area, 3) for k, g in land.items()}, "no coast of their own", unsure)

# As in extract.py: regions that touch keep the same points on their common border.
arcs = linemerge(unary_union([g.boundary for g in land.values()]))
shapes = [f for f in polygonize(union_all([arc.simplify(0.0025) for arc in arcs.geoms], grid_size=0.001)) if f.area > SPECK]
held = {k: prep(g) for k, g in land.items()}
ready = {k: [[[[round(v, 5) for v in p] for p in ring.coords] for ring in (f.exterior, *f.interiors)] for f in shapes if held[k].contains(f.representative_point())] for k in sorted(land)}
(out / "regions.json").write_text(json.dumps({k: dict(name=k, polygons=v) for k, v in ready.items()}, separators=(",", ":"), ensure_ascii=False), encoding="utf8", newline="\n")
print("parts", {k: len(v) for k, v in ready.items()})
for k, v in ready.items():
    print(k, [[round(x, 2) for x in Polygon(p[0]).bounds] for p in sorted(v, key=lambda p: -Polygon(p[0]).area)[:3]])
