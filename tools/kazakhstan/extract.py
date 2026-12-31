"""Read the pinned OSM snapshot once: every rail way, the named stops and the country outlines."""
import hashlib
import json
import subprocess
from pathlib import Path

import osmium
from shapely.geometry import Point, Polygon, box, mapping, shape
from shapely.ops import unary_union

here = Path(__file__).resolve().parent
downloads = here.parents[1] / "downloads"
folder = downloads / "kazakhstan"
source = folder / "osm" / "kazakhstan-261230.osm.pbf"
countries = next(p for p in (folder / "ne_10m_admin_0_countries.geojson",
                             downloads / "poland" / "ne" / "ne_10m_admin_0_countries.geojson") if p.exists())
pinned = json.loads((here / "sources.json").read_text("utf8"))["geometry"]
for path, name in ((source, "osm"), (countries, "naturalEarth")):
    digest = hashlib.sha256()
    with path.open("rb") as file:
        while block := file.read(1 << 24):
            digest.update(block)
    assert digest.hexdigest() == pinned[name]["sha256"], f"Not the pinned file: {path}"

script = "import('./services.mjs').then(m => console.log(JSON.stringify(m.patterns)))"
patterns = json.loads(subprocess.check_output(["node", "-e", script], cwd=here))
wanted = {stop for p in patterns for _, stop in p["stops"]}

# At these passing loops OpenStreetMap tags every track as a siding or spur, which would cut the main line.
# Trains must use one of the tracks, so these nine count as running line.
running = {1144179838, 1055415483, 275321954, 887878465, 231664527, 1322698951, 197666085, 264748419, 1055326018}
kinds = ("rail", "subway", "light_rail", "tram")
ways = []
for w in osmium.FileProcessor(str(source), osmium.osm.WAY).with_filter(osmium.filter.KeyFilter("railway")):
    if w.tags["railway"] in kinds:
        tags = {k: w.tags[k] for k in ("railway", "service", "usage", "passenger") if k in w.tags}
        if w.id in running:
            tags.pop("service", None)
        ways.append(dict(id=w.id, nodeIds=[n.ref for n in w.nodes], tags=tags))
refs = wanted | {n for w in ways for n in w["nodeIds"]}
points = {}
for n in osmium.FileProcessor(str(source), osmium.osm.NODE).with_filter(osmium.filter.IdFilter(refs)):
    points[n.id] = [round(n.location.lon, 7), round(n.location.lat, 7)]
assert wanted <= set(points), wanted - set(points)
for w in ways:
    w["nodeIds"] = [n for n in w["nodeIds"] if n in points]
    w["points"] = [points[n] for n in w["nodeIds"]]

# Kazakhstan is drawn to about 1 km, together with Baikonur, which Natural Earth lists on its own.
# Neighbours are cut to the area around it.
# The outline is coarse at Merke and Kayrak, where OpenStreetMap's border puts the track inside Kazakhstan,
# so a small circle is added at each.
land = {}
codes = ("RUS", "CHN", "KGZ", "UZB", "TKM", "TJK", "AZE", "MNG")
shapes = {row["properties"]["ADM0_A3"]: shape(row["geometry"]) for row in json.loads(countries.read_text("utf8"))["features"]}
home = unary_union([shapes["KAZ"].buffer(.002), shapes["KAB"].buffer(.002)]).buffer(-.002).simplify(.01)
home = unary_union([home, Point(73.5, 42.84).buffer(.03), Point(61.68, 54).buffer(.06)])
around = box(41, 20, 106, 70)
for code, geom in [("KAZ", home), *((code, shapes[code].intersection(around).simplify(.02)) for code in codes)]:
    largest = max(geom.geoms, key=lambda p: p.area) if geom.geom_type == "MultiPolygon" else geom
    land[code] = [[[[round(v, 5) for v in q] for q in ring] for ring in mapping(Polygon(largest.exterior))["coordinates"]]]

stops = {str(i): points[i] for i in sorted(wanted)}
(folder / "rail.json").write_text(json.dumps(dict(stops=stops, ways=ways, land=land)), encoding="utf8", newline="\n")
print(len(ways), "ways,", len(stops), "stops,", {k: (len(v), sum(len(r) for p in v for r in p)) for k, v in land.items()})
