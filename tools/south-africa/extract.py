"""Keep only the reviewed OSM track and stops, and Natural Earth's South Africa boundary."""
import json
import re
import subprocess
import sys
from pathlib import Path

import osmium
import shapefile
from shapely.geometry import mapping, shape
from shapely.ops import unary_union

here = Path(__file__).resolve().parent
downloads = here.parents[1] / "downloads" / "south-africa"
source = downloads / "south-africa-261201.osm.pbf"
script = "import('./services.mjs').then(m => console.log(JSON.stringify(m.patterns)))"
patterns = json.loads(subprocess.check_output(["node", "-e", script], cwd=here))

relations = {p["relationId"] for p in patterns if "relationId" in p}
members = {}
for r in osmium.FileProcessor(str(source), osmium.osm.RELATION).with_filter(osmium.filter.IdFilter(relations)):
    members[r.id] = [m.ref for m in r.members if m.type == "w" and not m.role.startswith("platform")]
assert set(members) == relations

links = {}
for p in patterns:
    track = p.get("wayIds") or members[p["relationId"]]
    for way in dict.fromkeys([*track, *p.get("connectorIds", [])]):
        links.setdefault(way, []).append(p["id"])
stops = {n for p in patterns for n in p["stops"]}

ways, refs = [], set(stops)
for w in osmium.FileProcessor(str(source), osmium.osm.WAY).with_filter(osmium.filter.IdFilter(links)):
    if w.tags.get("railway") != "rail":
        continue
    node_ids = [n.ref for n in w.nodes]
    refs.update(node_ids)
    ways.append(dict(id=w.id, serviceIds=links[w.id], nodeIds=node_ids, tags={
        k: w.tags[k] for k in ("railway", "service", "usage", "passenger") if k in w.tags}))

points, names = {}, {}
for n in osmium.FileProcessor(str(source), osmium.osm.NODE).with_filter(osmium.filter.IdFilter(refs)):
    points[n.id] = [round(n.location.lon, 7), round(n.location.lat, 7)]
    if n.id in stops:
        names[n.id] = n.tags.get("name")
for w in ways:
    w["points"] = [points[n] for n in w["nodeIds"]]

land = {}
with shapefile.Reader(str(downloads / "ne_10m_admin_1_states_provinces.zip")) as reader:
    for row in reader.iterShapeRecords():
        if row.record.adm0_a3 == "ZAF":
            land[row.record.iso_3166_2] = shape(row.shape.__geo_interface__).buffer(0)

def polygons(items):
    # The Prince Edward Islands lie 1,700 km offshore and have no railway.
    geom = unary_union(items).simplify(.002)
    coords = mapping(geom)["coordinates"]
    parts = coords if geom.geom_type == "MultiPolygon" else [coords]
    return [[[[round(v, 5) for v in p] for p in ring] for ring in part]
            for part in parts if max(p[1] for p in part[0]) > -40]

areas = {"gauteng": ["ZA-GT", "ZA-NW"], "western-cape": ["ZA-WC"], "kwazulu-natal": ["ZA-NL"], "eastern-cape": ["ZA-EC"]}
assert len(land) == 9, sorted(land)
data = dict(
    date="2026-12-01",
    credits="© OpenStreetMap contributors via Geofabrik, ODbL 1.0. Boundaries: Natural Earth, public domain.",
    stops={n: dict(name=names[n], point=points[n]) for n in sorted(stops)},
    ways=sorted(ways, key=lambda w: w["id"]),
    boundary=polygons(list(land.values())),
    regions={k: polygons([land[c] for c in codes]) for k, codes in areas.items()},
)
text = json.dumps(data, separators=(",", ":"), ensure_ascii=False)
# One feature per line keeps future diffs readable.
text = re.sub(r'(\{"id":|"(?:stops|ways|boundary|regions)":)', r"\n\1", text)
(here / "selected.json").write_text(text + "\n", encoding="utf8", newline="\n")
