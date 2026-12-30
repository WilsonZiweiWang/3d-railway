"""Outlines of the countries beside France, for the background: Natural Earth land in a box round France, without France itself.
Monaco is from OpenStreetMap, because Natural Earth has it three kilometres too far west.

    python tools/france/neighbours.py <ne_10m_admin_0_countries.geojson> <folder with regions.json and monaco.json>
"""
import json
import sys
from pathlib import Path

from shapely.geometry import MultiPolygon, Polygon, box, shape
from shapely.ops import unary_union

CODES = ("GBR", "BEL", "LUX", "DEU", "CHE", "ITA", "MCO", "ESP", "AND")
folder = Path(sys.argv[2])
france = unary_union([Polygon(p[0], p[1:]).buffer(0) for region in json.loads((folder / "regions.json").read_text("utf8")).values() for p in region["polygons"]]).simplify(0.0005)
frame = box(-5.5, 41.0, 9.5, 51.6)  # Austria starts just east of this, and would be a hole
land = {f["properties"]["ADM0_A3"]: shape(f["geometry"]).buffer(0).intersection(frame) for f in json.loads(Path(sys.argv[1]).read_text("utf8"))["features"] if f["properties"]["ADM0_A3"] in CODES}
# Natural Earth's borders are a little off OpenStreetMap's. Each neighbour is stretched to France's own border, and a little under it, so no gap shows.
inner, reach, found = france.buffer(-0.003), france.buffer(0.03), {}
for code, own in land.items():
    if code != "MCO":
        others = unary_union([other for key, other in land.items() if key != code])
        own = own.simplify(0.01).union(own.buffer(0.04).intersection(reach).difference(others)).difference(inner).simplify(0.001)
    else:
        own = unary_union([Polygon(p[0], p[1:]) for p in json.loads((folder / "monaco.json").read_text("utf8"))]).simplify(0.0005)
    parts = [p for p in (own.geoms if isinstance(own, MultiPolygon) else [own]) if p.geom_type == "Polygon" and (p.area > 0.02 or code == "MCO")]
    found[code] = [[[round(x, 4), round(y, 4)] for x, y in p.exterior.coords] for p in parts]
(folder / "neighbours.json").write_text(json.dumps(found, separators=(",", ":"), sort_keys=True), encoding="utf8", newline="\n")
print({k: [len(r) for r in v] for k, v in found.items()})
