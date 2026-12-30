"""Read the pinned OSM snapshot once: every rail way, the named stops and the country outlines."""
import hashlib
import json
import subprocess
import sys
from pathlib import Path

import osmium
import shapefile
from shapely.geometry import mapping, shape

here = Path(__file__).resolve().parent
downloads = here.parents[1] / "downloads" / "mexico"
source = Path(sys.argv[1]) if len(sys.argv) > 1 else downloads / "mexico-latest.osm.pbf"
pinned = json.loads((here / "sources.json").read_text("utf8"))["geometry"]
countries = downloads / "ne_50m_admin_0_countries.zip"
for path, name in ((source, "osm"), (countries, "naturalEarth")):
    digest = hashlib.sha256()
    with path.open("rb") as file:
        while block := file.read(1 << 24):
            digest.update(block)
    assert digest.hexdigest() == pinned[name]["sha256"], f"Not the pinned file: {path}"

script = "import('./services.mjs').then(m => console.log(JSON.stringify(m.patterns)))"
patterns = json.loads(subprocess.check_output(["node", "-e", script], cwd=here))
wanted = {str(stop) for p in patterns for _, stop in p["stops"]}
stop_ways = {int(i[1:]) for i in wanted if i.startswith("w")}
stop_nodes = {int(i) for i in wanted if not i.startswith("w")}

ways, outlines = [], {}
for w in osmium.FileProcessor(str(source), osmium.osm.WAY).with_filter(osmium.filter.KeyFilter("railway")):
    if w.id in stop_ways:
        outlines[w.id] = [n.ref for n in w.nodes]
    elif w.tags["railway"] in ("rail", "subway", "light_rail"):
        ways.append(dict(id=w.id, nodeIds=[n.ref for n in w.nodes], tags={
            k: w.tags[k] for k in ("railway", "service", "usage", "passenger") if k in w.tags}))
assert set(outlines) == stop_ways, stop_ways - set(outlines)

refs = stop_nodes | {n for w in ways for n in w["nodeIds"]} | {n for ring in outlines.values() for n in ring}
points = {}
for n in osmium.FileProcessor(str(source), osmium.osm.NODE).with_filter(osmium.filter.IdFilter(refs)):
    points[n.id] = [round(n.location.lon, 7), round(n.location.lat, 7)]
assert stop_nodes <= set(points), stop_nodes - set(points)
for w in ways:
    w["nodeIds"] = [n for n in w["nodeIds"] if n in points]
    w["points"] = [points[n] for n in w["nodeIds"]]
def centre(ring):
    # A closed way repeats its first node.
    ring = [points[n] for n in (ring[:-1] if ring[0] == ring[-1] else ring)]
    return [round(sum(axis) / len(ring), 7) for axis in zip(*ring)]
stops = {i: points[int(i)] if not i.startswith("w") else centre(outlines[int(i[1:])]) for i in sorted(wanted)}

land = {}
with shapefile.Reader(str(countries)) as reader:
    for row in reader.iterShapeRecords():
        if row.record.ADM0_A3 in ("MEX", "USA", "GTM", "BLZ"):
            geom = shape(row.shape.__geo_interface__)
            parts = list(geom.geoms) if geom.geom_type == "MultiPolygon" else [geom]
            if row.record.ADM0_A3 != "MEX":
                parts = [max(parts, key=lambda p: p.area)]
            if row.record.ADM0_A3 == "USA":  # The 48 states, not Alaska.
                parts = [p for p in geom.geoms if p.contains(shape({"type": "Point", "coordinates": (-100, 40)}))]
            land[row.record.ADM0_A3] = [[[[round(v, 5) for v in q] for q in ring] for ring in mapping(p)["coordinates"]] for p in parts]
assert len(land) == 4 and len(land["USA"]) == 1

(downloads / "rail.json").write_text(json.dumps(dict(stops=stops, ways=ways, land=land)), encoding="utf8", newline="\n")
print(len(ways), "ways,", len(stops), "stops")
