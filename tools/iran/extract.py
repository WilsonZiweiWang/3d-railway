"""Read the pinned OSM snapshot once: every rail way, the named stops and the country outlines."""
import hashlib
import json
import subprocess
from pathlib import Path

import osmium
from shapely.geometry import mapping, shape

here = Path(__file__).resolve().parent
downloads = here.parents[1] / "downloads"
folder = downloads / "iran"
source = folder / "osm" / "iran-261230.osm.pbf"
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

# Two short bridges on the Mianeh - Ardabil line are still tagged as construction, though trains have
# run over them since August 2026.
opened = {939406434, 1103881295}
ways = []
for w in osmium.FileProcessor(str(source), osmium.osm.WAY).with_filter(osmium.filter.KeyFilter("railway")):
    if w.id in opened or w.tags["railway"] in ("rail", "subway", "light_rail"):
        tags = {k: w.tags[k] for k in ("railway", "service", "usage", "passenger") if k in w.tags}
        if w.id in opened:
            tags["railway"] = "rail"
        ways.append(dict(id=w.id, nodeIds=[n.ref for n in w.nodes], tags=tags))
refs = wanted | {n for w in ways for n in w["nodeIds"]}
points = {}
for n in osmium.FileProcessor(str(source), osmium.osm.NODE).with_filter(osmium.filter.IdFilter(refs)):
    points[n.id] = [round(n.location.lon, 7), round(n.location.lat, 7)]
assert wanted <= set(points), wanted - set(points)
for w in ways:
    w["nodeIds"] = [n for n in w["nodeIds"] if n in points]
    w["points"] = [points[n] for n in w["nodeIds"]]

# Iran is drawn as its mainland, to about 500 m, with no islands in the Persian Gulf. Each neighbour is
# its largest part. Nakhchivan is separate from the rest of Azerbaijan, so it is kept as a second part.
land = {}
codes = ("IRN", "IRQ", "TUR", "ARM", "AZE", "TKM", "AFG", "PAK", "KWT", "SAU", "QAT", "ARE", "OMN")
for row in json.loads(countries.read_text("utf8"))["features"]:
    code = row["properties"]["ADM0_A3"]
    if code in codes:
        geom = shape(row["geometry"]).simplify(.005 if code == "IRN" else .02)
        parts = sorted(geom.geoms if geom.geom_type == "MultiPolygon" else [geom], key=lambda p: -p.area)
        parts = parts[:2 if code == "AZE" else 1]
        land[code] = [[[[round(v, 5) for v in q] for q in ring] for ring in mapping(p)["coordinates"]] for p in parts]
assert len(land) == len(codes)

stops = {str(i): points[i] for i in sorted(wanted)}
(folder / "rail.json").write_text(json.dumps(dict(stops=stops, ways=ways, land=land)), encoding="utf8", newline="\n")
print(len(ways), "ways,", len(stops), "stops,", {k: (len(v), sum(len(r) for p in v for r in p)) for k, v in land.items()})
