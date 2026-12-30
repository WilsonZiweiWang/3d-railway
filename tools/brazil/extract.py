"""Cut the country extract to railway track and stations, and prepare the land outlines."""
import json
from pathlib import Path

import osmium
import shapefile
from shapely.geometry import mapping, shape
from shapely.ops import unary_union

downloads = Path(__file__).resolve().parents[2] / "downloads" / "brazil"
source = downloads / "brazil-261229.osm.pbf"
cache = downloads / "railway.osm.pbf"
TRACK = ("rail", "subway", "light_rail", "tram", "monorail", "narrow_gauge", "construction")
STATION = ("station", "halt", "stop", "tram_stop")
NEIGHBOURS = ("ARG", "BOL", "COL", "GUF", "GUY", "PER", "PRY", "SUR", "URY", "VEN")

if not cache.exists():
    temp = downloads / "partial.osm.pbf"
    temp.unlink(missing_ok=True)
    wanted = osmium.filter.KeyFilter("railway", "public_transport", "monorail", "aerialway")
    with osmium.BackReferenceWriter(str(temp), str(source), remove_tags=False) as out:
        for o in osmium.FileProcessor(str(source), osmium.osm.NODE | osmium.osm.WAY).with_filter(wanted):
            if o.tags.get("railway") or o.tags.get("monorail") or o.tags.get("public_transport") != "platform":
                out.add(o)
    temp.replace(cache)

ways, stations = [], []
for o in osmium.FileProcessor(str(cache)).with_locations():
    tags = dict(o.tags)
    station = tags.get("railway") in STATION or tags.get("public_transport") in ("station", "stop_position")
    if o.is_node() and station and tags.get("name"):
        stations.append(dict(id=o.id, point=[round(o.location.lon, 7), round(o.location.lat, 7)], tags=tags))
    if not o.is_way():
        continue
    points = [[round(n.lon, 7), round(n.lat, 7)] for n in o.nodes if n.location.valid()]
    if len(points) != len(o.nodes) or len(points) < 2:
        continue
    if tags.get("railway") in TRACK:
        ways.append(dict(id=o.id, nodeIds=[n.ref for n in o.nodes], points=points, tags=tags))
    elif station and tags.get("name"):
        middle = [round((min(v) + max(v)) / 2, 7) for v in zip(*points)]
        stations.append(dict(id="w%d" % o.id, point=middle, tags=tags))

states, neighbours = {}, {}
with shapefile.Reader(str(downloads / "ne_10m_admin_1_states_provinces.zip")) as reader:
    for row in reader.iterShapeRecords():
        country, code = row.record.adm0_a3, row.record.iso_3166_2
        if country == "BRA":
            states.setdefault(code, []).append(shape(row.shape.__geo_interface__).buffer(0))
        elif country in NEIGHBOURS or code == "FR-GF":
            neighbours.setdefault("GUF" if code == "FR-GF" else country, []).append(
                shape(row.shape.__geo_interface__).buffer(0))


def polygons(items, tolerance):
    geom = unary_union(items).simplify(tolerance)
    coords = mapping(geom)["coordinates"]
    parts = coords if geom.geom_type == "MultiPolygon" else [coords]
    return [[[[round(v, 5) for v in p] for p in ring] for ring in part] for part in parts]


brazil = unary_union([g for s in states.values() for g in s]).simplify(.005)
outlines, taken = {}, brazil
for code in sorted(neighbours):
    # Widen each simplified outline a little, then cut it back, so that it meets Brazil's outline exactly.
    grown = unary_union(neighbours[code]).simplify(.02).buffer(.03, join_style=2).difference(taken)
    main = max(getattr(grown, "geoms", [grown]), key=lambda part: part.area)
    outlines[code] = [[round(v, 4) for v in p] for p in main.exterior.coords]
    taken = taken.union(main)

print(sorted(states), sorted(neighbours), len(ways), len(stations))
data = dict(ways=ways, stations=stations,
            boundary=polygons([g for s in states.values() for g in s], .005),
            states={k: polygons(v, .005) for k, v in sorted(states.items())},
            neighbours=outlines)
with (downloads / "rail.json").open("w", encoding="utf8") as file:
    json.dump(data, file, separators=(",", ":"), ensure_ascii=False)
