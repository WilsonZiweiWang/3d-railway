"""Outlines of the countries beside a mapped country, for the background: Natural Earth land in a box round it.

    python tools/timetable/neighbours.py <country>

Reads "neighbours" in tools/<country>/sources.json: {"codes": [ISO 3166-1 alpha-3], "frame": [west, south, east, north]}.
"""
import json
import sys
from pathlib import Path

from shapely.geometry import Polygon, box, shape
from shapely.ops import unary_union

root = Path(__file__).resolve().parents[2]
manifest = json.loads((root / "tools" / sys.argv[1] / "sources.json").read_text("utf8"))
folder, wanted = root / "downloads" / sys.argv[1], manifest["neighbours"]
outline = next(d["file"] for d in manifest["downloads"] if d["use"] == "outline")
regions = json.loads((folder / "regions.json").read_text("utf8")).values()
home = unary_union([Polygon(p[0], p[1:]).buffer(0) for region in regions for p in region["polygons"]]).simplify(0.0005)
frame, land = box(*wanted["frame"]), {}
for feature in json.loads((folder / outline).read_text("utf8"))["features"]:
    code = feature["properties"]["ADM0_A3"]
    if code in wanted["codes"]:
        land[code] = shape(feature["geometry"]).buffer(0).intersection(frame)
if set(land) != set(wanted["codes"]):
    sys.exit(f"No outline for {sorted(set(wanted['codes']) - set(land))}")
# Natural Earth's borders are a little off OpenStreetMap's. Each neighbour is stretched to the mapped country's own border,
# and a little under it, so no gap shows.
inner, reach, found = home.buffer(-0.003), home.buffer(0.03), {}
for code, own in land.items():
    others = unary_union([other for key, other in land.items() if key != code])
    own = own.simplify(0.01).union(own.buffer(0.04).intersection(reach).difference(others)).difference(inner).simplify(0.001)
    parts = [p for p in getattr(own, "geoms", [own]) if p.geom_type == "Polygon" and p.area > 0.02]
    found[code] = [[[round(x, 4), round(y, 4)] for x, y in p.exterior.coords] for p in parts]
(folder / "neighbours.json").write_text(json.dumps(found, separators=(",", ":"), sort_keys=True), encoding="utf8", newline="\n")
print({k: [len(r) for r in v] for k, v in found.items()})
