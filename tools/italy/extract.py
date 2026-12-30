"""Turn the Geofabrik extract into the railway-only input of prepare.mjs.

extract.py PBF NATURAL_EARTH_ZIP OUTPUT_FOLDER

The first run filters the big file once to rail.osm.pbf. Delete that file to use a newer extract.
"""
import json
import sys
from pathlib import Path

import osmium
import shapefile
from shapely import get_parts, polygonize, prepare, wkb
from shapely.geometry import LineString, MultiPolygon, Polygon, box, shape
from shapely.geometry.polygon import orient
from shapely.ops import unary_union

source, natural_earth, root = map(Path, sys.argv[1:4])
root.mkdir(parents=True, exist_ok=True)
cache = root / "rail.osm.pbf"
TRACK = ("rail", "narrow_gauge", "light_rail", "subway", "tram", "monorail", "funicular")
STOP = ("station", "halt", "stop", "tram_stop")
KEEP = ("railway", "service", "usage", "passenger", "highspeed", "gauge", "operator", "name", "tourism",
        "railway:preserved", "maxspeed", "rack", "access")

if not cache.exists():
    temp = root / "partial.osm.pbf"
    temp.unlink(missing_ok=True)
    with osmium.BackReferenceWriter(str(temp), str(source), remove_tags=False, relation_depth=0) as out:
        for obj in osmium.FileProcessor(str(source)).with_filter(
                osmium.filter.KeyFilter("railway", "public_transport", "boundary", "natural")):
            tags = obj.tags
            if obj.is_node():
                if tags.get("railway") in STOP or tags.get("public_transport") == "stop_position":
                    out.add_node(obj)
            elif obj.is_way():
                if tags.get("railway") in TRACK + STOP or tags.get("natural") == "coastline":
                    out.add_way(obj)
            elif obj.is_relation() and tags.get("boundary") == "administrative" \
                    and tags.get("admin_level") in ("2", "4"):
                out.add_relation(obj)
    temp.replace(cache)

ways, stations, coast, areas = [], [], [], {}
factory = osmium.geom.WKBFactory()
processor = osmium.FileProcessor(str(cache)).with_locations().with_areas(
    osmium.filter.TagFilter(("boundary", "administrative")))


def spot(lon, lat):
    return [round(lon, 7), round(lat, 7)]


def station(key, tags, point):
    stations.append(dict(id=key, point=point, kind=tags.get("railway") or "stop_position", tags={
        k: tags[k] for k in ("name", "name:it", "alt_name", "old_name", "short_name", "official_name", "ref", "station",
                             "operator", "network", "train", "tram", "subway", "light_rail", "bus", "ferry",
                             "railway:ref", "uic_ref", "ref:RFI", "disused", "usage") if k in tags}))


for obj in processor:
    if obj.is_area():
        areas[obj.orig_id()] = (dict(obj.tags), wkb.loads(factory.create_multipolygon(obj), hex=True))
        continue
    railway = obj.tags.get("railway")
    if obj.is_node():
        if railway in STOP or obj.tags.get("public_transport") == "stop_position":
            station(f"n{obj.id}", obj.tags, spot(obj.location.lon, obj.location.lat))
    elif obj.is_way():
        line = [(n.ref, n.location) for n in obj.nodes if n.location.valid()]
        if len(line) < 2:
            continue
        points = [spot(at.lon, at.lat) for _, at in line]
        if obj.tags.get("natural") == "coastline":
            coast.append(LineString(points))
        if railway in TRACK:
            ways.append(dict(id=obj.id, nodeIds=[ref for ref, _ in line], points=points,
                             tags={k: obj.tags[k] for k in KEEP if k in obj.tags}))
        elif railway in STOP:
            middle = LineString(points).envelope.centroid
            station(f"w{obj.id}", obj.tags, spot(middle.x, middle.y))

# ISO 3166-2 codes of the 20 regions. Their union has holes for San Marino and Vatican City.
regions = {tags["ISO3166-2"][3:]: geom for tags, geom in areas.values()
           if tags.get("admin_level") == "4" and tags.get("ISO3166-2", "").startswith("IT-")}
assert len(regions) == 20, sorted(regions)
country = unary_union(list(regions.values()))
enclaves = {}
for tags, geom in areas.values():
    if tags.get("admin_level") == "2" and tags.get("ISO3166-1") in ("SM", "VA"):
        enclaves[tags["ISO3166-1"]] = geom
assert len(enclaves) == 2 and all(country.intersection(g).area < 1e-9 for g in enclaves.values()), sorted(enclaves)

# OSM coastlines keep the land on their left. Cut the regions with them and keep the land side.
rims = [LineString(ring.coords) for part in country.geoms for ring in (part.exterior, *part.interiors)]
shore = {pair for line in coast for pair in zip(line.coords, line.coords[1:])}
prepare(country)
land = []
for piece in polygonize(get_parts(unary_union([*coast, *rims]))).geoms:
    if not country.contains(piece.representative_point()):
        continue
    ring = list(orient(piece).exterior.coords)  # anticlockwise, so the piece is on the left
    on_left = sum(pair in shore for pair in zip(ring, ring[1:]))
    on_right = sum(pair[::-1] in shore for pair in zip(ring, ring[1:]))
    if on_right <= on_left:
        land.append(piece)
land = unary_union(land)


# The builder cuts lines at the border. It is exact where rail crosses it and rough, with room to spare, elsewhere.
edge = country.boundary
prepare(edge)
crossings = [cut.centroid for way in ways if way["tags"].get("service") is None
             for line in [LineString(way["points"])] if edge.intersects(line)
             for cut in getattr(edge.intersection(line), "geoms", [edge.intersection(line)])]
# The outline of Liguria also crosses the harbour tracks of Genova Voltri. That is not a border.
crossings = [p for p in crossings if not box(8.7, 44.3, 8.9, 44.6).contains(p)]
exact = unary_union([p.buffer(.02) for p in crossings])
rough = country.simplify(.01).buffer(.02).simplify(.005)
clip = unary_union([rough.difference(exact), country.intersection(exact)])


def polygons(geom, tolerance, smallest=0, digits=5):
    geom = geom.simplify(tolerance).buffer(0)
    parts = geom.geoms if isinstance(geom, MultiPolygon) else [geom]
    return [[[[round(x, digits), round(y, digits)] for x, y in ring.coords]
             for ring in (p.exterior, *p.interiors)] for p in parts if isinstance(p, Polygon) and p.area > smallest]


neighbours = {}
near = country.simplify(.02).buffer(.9)
with shapefile.Reader(str(natural_earth)) as reader:
    shapes = {}
    for row in reader.iterShapeRecords():
        if row.record.adm0_a3 in ("FRA", "CHE", "AUT", "SVN", "MCO", "HRV"):
            shapes.setdefault(row.record.adm0_a3, []).append(shape(row.shape.__geo_interface__).buffer(0))
taken = country.simplify(.0005).buffer(.0015)
for key in ("CHE", "AUT", "SVN", "FRA", "MCO"):
    geom = unary_union(shapes[key]).buffer(.012).intersection(near).difference(taken)
    geom = geom.intersection(box(5, 42.8, 17, 48))
    if key == "FRA":
        # Slivers around Geneva go, all of Corsica stays, so that the island beside Sardinia is not cut in half.
        corsica = unary_union(shapes[key]).buffer(.012).intersection(box(8.4, 41.2, 9.7, 43.2))
        geom = unary_union([g for g in get_parts(geom) if g.area > .5 and g.centroid.x < 8]).union(corsica).difference(taken)
        geom = geom.difference(unary_union(shapes["MCO"]))
    taken = taken.union(geom)
    neighbours[key] = polygons(geom, .003, .002, 4)

data = dict(
    ways=sorted(ways, key=lambda w: w["id"]), stations=sorted(stations, key=lambda s: s["id"]),
    boundary=polygons(country, .0001, digits=6), clip=polygons(clip, .00002, 1e-7, 6),
    crossings=sorted([round(p.x, 5), round(p.y, 5)] for p in crossings), land=polygons(land, .0016, .0012, 4),
    regions={k: polygons(regions[k], .003, 1e-5) for k in sorted(regions)},
    enclaves={k: polygons(enclaves[k], .0002) for k in sorted(enclaves)}, neighbours=neighbours)
(root / "rail.json").write_text(json.dumps(data, separators=(",", ":"), ensure_ascii=False), encoding="utf8", newline="\n")
print(len(ways), "ways", len(stations), "stations", {k: len(v) for k, v in data["regions"].items()},
      "clip vertices", sum(len(r) for p in data["clip"] for r in p), "crossings", data["crossings"],
      "land vertices", sum(len(r) for p in data["land"] for r in p), "neighbours", {k: len(v) for k, v in neighbours.items()})
