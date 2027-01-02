"""Keep only railway track, stops, railway routes and borders of the pinned OpenStreetMap extract.

    python tools/timetable/extract.py <country>

Reads "extract" in tools/<country>/sources.json: the ISO 3166-2 codes of the regions and the country's own relation.
Needs osmium and shapely. Writes to downloads/<country>: rail.osm.pbf (made once from the large file), osm.json
(track cut at the national border), stops.json, routes.json, country.json and regions.json.
"""
import json
import sys
from collections import Counter
from pathlib import Path

import osmium
from osmium import filter as only
from osmium import osm
from shapely import STRtree, union_all
from shapely.geometry import LineString, Point, Polygon, mapping
from shapely.ops import linemerge, polygonize, unary_union
from shapely.prepared import prep

root = Path(__file__).resolve().parents[2]
manifest = json.loads((root / "tools" / sys.argv[1] / "sources.json").read_text("utf8"))
out = root / "downloads" / sys.argv[1]
source = out / next(d["file"] for d in manifest["downloads"] if d["use"] == "track")
OPEN = {i for row in manifest["extract"].get("open", []) for i in row["ways"]}   # [{ways, why}]: mapped as being built, but trains use them
JOINS = manifest["extract"].get("joins", [])   # [{nodes: [two node ids], why, railway: kind of track, if not rail}]: gaps in the mapped track that trains do cross
REGIONS, NATION = set(manifest["extract"]["regions"]), manifest["extract"]["relation"]
MEND = manifest["extract"].get("mend", 0)   # degrees: gaps up to this long in the outline of a region are closed
small = out / "rail.osm.pbf"
MODES = ("train", "subway", "tram", "light_rail", "monorail", "railway")
TRACK = ("rail", "narrow_gauge", "light_rail", "subway", "tram", "monorail", "funicular")
STOPS = ("station", "halt", "stop", "tram_stop")
KEEP = ("railway", "service", "usage", "highspeed", "maxspeed", "oneway", "tunnel", "bridge", "gauge", "name", "ref",
        "electrified", "operator", "railway:traffic_mode", "access")

if not small.exists():
    part = out / "partial.osm.pbf"
    part.unlink(missing_ok=True)
    with osmium.BackReferenceWriter(str(part), str(source), remove_tags=False) as w:
        for o in osmium.FileProcessor(str(source), osm.WAY).with_filter(only.TagFilter(*[("railway", v) for v in TRACK])):
            w.add(o)
        if OPEN:
            for o in osmium.FileProcessor(str(source), osm.WAY).with_filter(only.KeyFilter("construction", "disused:railway")):
                if o.id in OPEN:
                    w.add(o)
        for o in osmium.FileProcessor(str(source), osm.NODE).with_filter(only.TagFilter(*[("railway", v) for v in STOPS])):
            w.add(o)
        for o in osmium.FileProcessor(str(source), osm.RELATION).with_filter(
                only.TagFilter(*[("route", m) for m in MODES], ("boundary", "administrative"))):
            if o.tags.get("route") in MODES or o.tags.get("admin_level") in ("2", "4") or o.id == NATION:
                w.add(o)
    part.replace(small)

points, tagged, ways, lines, relations = {}, {}, [], {}, []
for o in osmium.FileProcessor(str(small)).with_locations():
    if o.is_node():
        points[o.id] = (round(o.location.lon, 7), round(o.location.lat, 7))
        if "railway" in o.tags or "public_transport" in o.tags or "name" in o.tags:
            tagged[o.id] = dict(o.tags)
    elif o.is_way():
        ids = [n.ref for n in o.nodes if n.ref in points]
        if (o.tags.get("railway") in TRACK or o.id in OPEN) and len(ids) > 1:
            tags = {k: o.tags[k] for k in KEEP if k in o.tags}
            kind = o.tags.get("construction")
            ways.append((o.id, ids, {**tags, "railway": kind if kind in TRACK else "rail"} if o.id in OPEN else tags))
        lines[o.id] = ids
    else:
        relations.append((o.id, dict(o.tags), [(m.type, m.ref, m.role) for m in o.members]))

for i, join in enumerate(JOINS):
    if any(n not in points for n in join["nodes"]):
        sys.exit(f"A join has no such node: {join}")
    ways.append((-1 - i, join["nodes"], dict(railway=join.get("railway", "rail"), maxspeed="60")))


def mended(rings):
    """Joins loose ends of an outline to the nearest other loose end, if that is near enough."""
    ends = Counter(p for line in rings for p in (line.coords[0], line.coords[-1]))
    loose = sorted(p for p, n in ends.items() if n % 2)
    pairs = sorted((Point(a).distance(Point(b)), a, b) for i, a in enumerate(loose) for b in loose[i + 1:])
    for gap, a, b in pairs:
        if gap <= MEND and a in loose and b in loose:
            rings.append(LineString([a, b]))
            loose.remove(a)
            loose.remove(b)


def area(members):
    rings = {"outer": [], "inner": []}
    for kind, ref, role in members:
        if kind == "w" and len(lines.get(ref, ())) > 1:
            rings["inner" if role == "inner" else "outer"].append(LineString([points[n] for n in lines[ref]]))
    if MEND:
        mended(rings["outer"])
    outer = unary_union(list(polygonize(rings["outer"])))
    return outer.difference(unary_union(list(polygonize(rings["inner"])))) if rings["inner"] else outer


regions = {}
for ident, tags, members in relations:
    if tags.get("boundary") == "administrative" and tags.get("ISO3166-2") in REGIONS and tags.get("admin_level") == "4":
        regions[tags["ISO3166-2"]] = (tags["name"], area(members).buffer(0))
print("regions", {k: round(g.area, 3) for k, (_, g) in sorted(regions.items())}, "missing", sorted(REGIONS - set(regions)))
country = unary_union([g for _, g in regions.values()])
sea = [area(m).buffer(0) for i, t, m in relations if i == NATION]
print("national relation area", [round(g.area, 3) for g in sea], "union of regions", round(country.area, 3))
missing = REGIONS - set(regions)
if missing or not sea:
    sys.exit(f"Missing outlines: {sorted(missing)}, nation {bool(sea)}")
country = country.union(sea[0])              # adds the territorial sea, for bridges and tunnels

# Cut track at the border. Points added at the cut get negative ids; they are where trains leave or enter the country.
pieces = []
for ring in getattr(country.boundary, "geoms", [country.boundary]):
    coords = list(ring.coords)
    pieces += [LineString(coords[i:i + 51]) for i in range(0, len(coords) - 1, 50)]
edge = STRtree(pieces)
inside, borders, kept = prep(country), {}, []
fresh = 0
for ident, ids, tags in ways:
    line = LineString([points[n] for n in ids])
    near = [pieces[i] for i in edge.query(line, predicate="intersects")]
    if not near:
        if inside.contains(Point(points[ids[0]])):
            kept.append((ident, ids, tags))
        continue
    run, flags = [], [inside.contains(Point(points[n])) for n in ids]
    for i, n in enumerate(ids):
        if i and flags[i] != flags[i - 1]:
            cut = LineString([points[ids[i - 1]], points[n]]).intersection(unary_union(near))
            spot = cut if cut.geom_type == "Point" else cut.geoms[0] if getattr(cut, "geoms", None) else Point(points[n])
            fresh -= 1
            points[fresh] = (round(spot.x, 7), round(spot.y, 7))
            borders[fresh] = ident
            run.append(fresh)
            if flags[i - 1]:
                kept.append((ident, run, tags))
                run = []
        if flags[i]:
            run.append(n)
        elif not (i + 1 < len(ids) and flags[i + 1]):
            run = []
    if len(run) > 1:
        kept.append((ident, run, tags))

used = {n for _, ids, _ in kept for n in ids}
stops = {n: t for n, t in tagged.items()
         if t.get("railway") in STOPS or t.get("public_transport") in ("stop_position", "station", "platform")}
routes = [dict(id=i, tags={k: t[k] for k in ("route", "ref", "name", "from", "to", "via", "operator", "network", "colour") if k in t},
               members=[[k, r, role] for k, r, role in m]) for i, t, m in relations if t.get("route") in MODES]


def polygons(geom, tolerance=0):
    geom = geom.simplify(tolerance) if tolerance else geom
    coords = mapping(geom)["coordinates"]
    return [[[[round(v, 5) for v in p] for p in ring] for ring in part]
            for part in (coords if geom.geom_type == "MultiPolygon" else [coords])]


def dump(name, data):
    (out / name).write_text(json.dumps(data, separators=(",", ":"), ensure_ascii=False), encoding="utf8", newline="\n")


dump("osm.json", dict(
    nodes={n: points[n] for n in sorted(used)},
    ways=[dict(id=i, nodes=ids, tags=tags) for i, ids, tags in sorted(kept, key=lambda w: (w[0], w[1][0]))],
    borders=sorted(borders),
    crossings=sorted(n for n in used if tagged.get(n, {}).get("railway") in ("railway_crossing", "tram_crossing"))))
dump("stops.json", {n: dict(point=points[n], tags={k: v for k, v in t.items() if k in (
    "name", "railway", "public_transport", "station", "network", "operator", "uic_ref", "ref", "train", "tram", "subway", "light_rail")})
    for n, t in sorted(stops.items())})
dump("routes.json", sorted(routes, key=lambda r: r["id"]))
dump("country.json", polygons(country, 0.0001))
# Regions that touch must keep the same points on their common border, so each stretch of border is simplified once.
# The map's outlines are in steps of 0.001 degree; snapping to them here keeps narrow inlets from crossing themselves.
arcs = linemerge(unary_union([g.boundary for _, g in regions.values()]))
faces = [f for f in polygonize(union_all([arc.simplify(0.0025) for arc in arcs.geoms], grid_size=0.001)) if f.area > 1e-5]
held = {k: prep(g) for k, (_, g) in regions.items()}
dump("regions.json", {k: dict(name=regions[k][0], polygons=[p for f in faces if held[k].contains(f.representative_point()) for p in polygons(f)])
                      for k in sorted(regions)})
print(len(kept), "ways", len(used), "track points", len(borders), "border cuts", len(routes), "routes")
