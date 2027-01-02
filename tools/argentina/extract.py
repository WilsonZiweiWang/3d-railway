"""Read the pinned OSM snapshot once: every rail way, the named stops and the country outlines."""
import hashlib
import json
import subprocess
from pathlib import Path

import osmium
from shapely.geometry import mapping, shape

here = Path(__file__).resolve().parent
downloads = here.parents[1] / "downloads"
folder = downloads / "argentina"
source = folder / "osm" / "argentina-261230.osm.pbf"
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

ways = []
for w in osmium.FileProcessor(str(source), osmium.osm.WAY).with_filter(osmium.filter.KeyFilter("railway")):
    if w.tags["railway"] in ("rail", "narrow_gauge", "subway", "light_rail", "tram"):
        ways.append(dict(id=w.id, nodeIds=[n.ref for n in w.nodes], tags={
            k: w.tags[k] for k in ("railway", "service", "usage", "passenger") if k in w.tags}))
refs = wanted | {n for w in ways for n in w["nodeIds"]}
points = {}
for n in osmium.FileProcessor(str(source), osmium.osm.NODE).with_filter(osmium.filter.IdFilter(refs)):
    points[n.id] = [round(n.location.lon, 7), round(n.location.lat, 7)]
assert wanted <= set(points), wanted - set(points)
for w in ways:
    w["nodeIds"] = [n for n in w["nodeIds"] if n in points]
    w["points"] = [points[n] for n in w["nodeIds"]]

# The outline is drawn to about 500 m. Islands under 0.01 square degrees and all disputed
# territory outside the mainland and Tierra del Fuego are left off.
land = {}
for row in json.loads(countries.read_text("utf8"))["features"]:
    code = row["properties"]["ADM0_A3"]
    if code in ("ARG", "BOL", "BRA", "CHL", "PRY", "URY"):
        geom = shape(row["geometry"]).simplify(.005 if code == "ARG" else .02)
        parts = sorted(geom.geoms if geom.geom_type == "MultiPolygon" else [geom], key=lambda p: -p.area)
        parts = [p for p in parts if p.area > .01] if code == "ARG" else parts[:1]
        land[code] = [[[[round(v, 5) for v in q] for q in ring] for ring in mapping(p)["coordinates"]] for p in parts]
assert len(land) == 6

stops = {str(i): points[i] for i in sorted(wanted)}
(folder / "rail.json").write_text(json.dumps(dict(stops=stops, ways=ways, land=land)), encoding="utf8", newline="\n")
print(len(ways), "ways,", len(stops), "stops,", {k: (len(v), sum(len(r) for p in v for r in p)) for k, v in land.items()})
