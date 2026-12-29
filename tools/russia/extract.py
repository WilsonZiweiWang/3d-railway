"""Prepare only explicitly reviewed OSM route members and Natural Earth regions."""
import json
import sys
from pathlib import Path

import osmium
import shapefile
from shapely.geometry import shape, mapping
from shapely.ops import unary_union

root = Path(sys.argv[1])
ids = set(json.loads(sys.argv[2]))
platform_routes = set(json.loads(sys.argv[3])) if len(sys.argv) > 3 else set()
reviewed = json.loads(Path(__file__).with_name("routes.json").read_text("utf8"))
source = root / "russia-261201.osm.pbf"
cache = root / "rail-relations.osm.pbf"
if not cache.exists():
    modes = ("train", "subway", "tram", "light_rail", "monorail", "funicular", "railway")
    temp = root / "partial.osm.pbf"
    temp.unlink(missing_ok=True)
    with osmium.BackReferenceWriter(str(temp), str(source), remove_tags=False) as out:
        for r in osmium.FileProcessor(str(source), osmium.osm.RELATION).with_filter(
                osmium.filter.TagFilter(*[("route", m) for m in modes])):
            out.add_relation(r)
    temp.replace(cache)

routes, links, stops = {}, {}, set()
for r in osmium.FileProcessor(str(cache), osmium.osm.RELATION):
    if r.id not in ids:
        continue
    members = []
    for m in r.members:
        if m.type == "n" and m.role.startswith("stop"):
            stops.add(m.ref)
            members.append(m.ref)
        if m.type == "w" and not m.role.startswith("platform"):
            links.setdefault(m.ref, []).append(str(r.id))
    if not members and r.id in platform_routes:
        boarding_roles = ("platform", "platform_entry_only", "platform_exit_only")
        members = [m.ref for m in r.members if m.type == "n" and m.role in boarding_roles]
        stops.update(members)
    routes[r.id] = dict(tags=dict(r.tags), stops=members)

# Extra ways of a relation, and services assembled from the ways of donor relations.
extra = set()
for key, route in [*reviewed["connectors"].items(), *reviewed["composed"].items()]:
    for way in route["ways"]:
        extra.add(way)
        if key not in links.setdefault(way, []):
            links[way].append(key)
composed_names = {}
donors = {}
for key, route in reviewed["composed"].items():
    for donor in route["donors"]:
        donors.setdefault(donor, []).append(key)
    routes[key] = dict(tags=dict(route="train", ref=route["ref"], to=route["to"],
                                 operator=route["operator"], **{"from": route["from"]}),
                       stops=[node for node, _ in route["stops"]])
    composed_names.update(route["stops"])
    stops.update(composed_names)
for r in osmium.FileProcessor(str(cache), osmium.osm.RELATION) if donors else ():
    for key in donors.pop(r.id, ()):
        for m in r.members:
            if m.type == "w" and not m.role.startswith("platform") and key not in links.setdefault(m.ref, []):
                links[m.ref].append(key)
assert not donors, f"Donor relations not found: {sorted(donors)}"

nodes, ways = {}, []
for obj in osmium.FileProcessor(str(cache)).with_locations():
    if obj.is_node() and obj.id in stops:
        nodes[obj.id] = dict(name=obj.tags.get("name") or composed_names.get(obj.id), en=obj.tags.get("name:en"),
                             point=[obj.location.lon, obj.location.lat])
    if obj.is_way() and obj.id in links and obj.tags.get("railway") in (
            "rail", "tram", "subway", "light_rail", "construction", "funicular"):
        ways.append(dict(id=obj.id, serviceIds=links[obj.id], nodeIds=[n.ref for n in obj.nodes],
                         points=[[n.lon, n.lat] for n in obj.nodes],
                         tags={k: obj.tags[k] for k in ("railway", "service", "usage", "passenger")
                               if k in obj.tags}))

# Relation members that the regional extract leaves out. Each keeps its recorded
# nodes, and those nodes must already be located by the ways it joins.
found = {w["id"] for w in ways}
located = {n: p for w in ways for n, p in zip(w["nodeIds"], w["points"])}
for key, member in reviewed["missingMembers"].items():
    way = int(key)
    assert way not in found, f"Member is in the extract: {way}"
    if way not in links:
        continue
    assert links[way] == [str(s) for s in member["services"]], f"Review member {way}: {links[way]}"
    ways.append(dict(id=way, serviceIds=links[way], nodeIds=member["nodes"],
                     points=[located[n] for n in member["nodes"]], tags=member["tags"]))

for w in ways:
    if w["id"] in extra:
        assert w["tags"]["railway"] == "rail" and w["tags"].get("usage") != "freight" \
            and w["tags"].get("passenger") != "no", f"Not passenger track: {w['id']}"
        extra.discard(w["id"])
assert not extra, f"Extra ways not found: {sorted(extra)}"
assert composed_names.keys() <= nodes.keys(), "Composed stop not found"

# The December route 3481498 misses one mainline way after a track edit.
# Its endpoints must coincide exactly with the two adjacent relation ways.
connector = root / "tikhvin.osm.pbf"
if not connector.exists():
    temp = root / "partial-way.osm.pbf"
    temp.unlink(missing_ok=True)
    with osmium.BackReferenceWriter(str(temp), str(source), remove_tags=False) as out:
        for w in osmium.FileProcessor(str(source), osmium.osm.WAY).with_filter(
                osmium.filter.IdFilter([976740895])):
            out.add_way(w)
    temp.replace(connector)
for w in osmium.FileProcessor(str(connector)).with_locations():
    if w.is_way() and w.id == 976740895:
        node_ids = [n.ref for n in w.nodes]
        assert {node_ids[0], node_ids[-1]} == {9038632019, 14404853025}
        assert w.tags.get("railway") == "rail" and not w.tags.get("service")
        assert w.tags.get("usage") != "freight" and w.tags.get("passenger") != "no"
        ways.append(dict(id=w.id, nodeIds=node_ids, serviceIds=["3481498"],
                         points=[[n.lon, n.lat] for n in w.nodes], tags=dict(w.tags)))

areas = {
    "NW": "KGD PSK MUR KR LEN SPE NEN ARK KO VLG NGR",
    "C": "SMO BRY KRS BEL VOR LIP TAM ORL KLU KOS YAR VLA RYA IVA TUL TVE MOW MOS",
    "S": "KDA KC KB SE IN CE DA ROS AST VGG KL STA AD",
    "V": "ORE SAR BA TA ULY PNZ MO NIZ CU ME KIR UD PER SAM",
    "U": "TYU KGN CHE YAN SVE KHM",
    "SI": "AL TY OMS NVS ALT KYA TOM KEM IRK KK",
    "E": "BU ZAB AMU YEV KHA PRI MAG SAK CHU SA KAM",
}
land = {}
with shapefile.Reader(str(root.parent / "passenger/ne_10m_admin_1_states_provinces.zip")) as reader:
    for row in reader.iterShapeRecords():
        code = row.record.iso_3166_2
        if code.startswith("RU-") and code != "RU-X01~":
            land[code[3:]] = shape(row.shape.__geo_interface__).buffer(0)
assert sorted(land) == sorted(" ".join(areas.values()).split())

def polygons(items, tolerance):
    geom = unary_union(list(items)).simplify(tolerance)
    coords = mapping(geom)["coordinates"]
    return coords if geom.geom_type == "MultiPolygon" else [coords]

regions = {key: polygons([land[k] for k in codes.split()], .002) for key, codes in areas.items()}
with (root / "selected.json").open("w", encoding="utf8") as file:
    json.dump(dict(routes=routes, nodes=nodes, ways=ways, regions=regions,
                   boundary=polygons(land.values(), .002)), file, separators=(",", ":"), ensure_ascii=False)
