"""Find passenger track between ordered OSM nodes in the cached route members.

route.py NODE NODE ...   one line per leg, with the way IDs in travel order
route.py --find TEXT     named track nodes containing TEXT

A result is a lead. Only the matcher and the dated calls can credit a corridor.
"""
import heapq
import math
import sys
from pathlib import Path

import osmium

sys.stdout.reconfigure(encoding="utf-8")
cache = Path(__file__).resolve().parents[2] / "downloads/russia/rail-relations.osm.pbf"
SERVICE = ("siding", "spur", "yard")


def km(a, b):
    lat = math.radians((a[1] + b[1]) / 2)
    return math.hypot((a[0] - b[0]) * math.cos(lat), a[1] - b[1]) * 111.195


points, edges, service = {}, {}, {}
for way in osmium.FileProcessor(str(cache)).with_locations():
    if not way.is_way() or way.tags.get("railway") != "rail":
        continue
    if way.tags.get("usage") == "freight" or way.tags.get("passenger") == "no":
        continue
    service[way.id] = way.tags.get("service")
    weight = 5 if service[way.id] in SERVICE else 1
    line = [(n.ref, (n.lon, n.lat)) for n in way.nodes]
    points.update(line)
    for (a, p), (b, q) in zip(line, line[1:]):
        length = km(p, q)
        edges.setdefault(a, []).append((b, length * weight, length, way.id))
        edges.setdefault(b, []).append((a, length * weight, length, way.id))

if sys.argv[1] == "--find":
    for node in osmium.FileProcessor(str(cache), osmium.osm.NODE):
        if node.id in points and sys.argv[2] in node.tags.get("name", ""):
            print(node.id, node.tags["name"], points[node.id])
    sys.exit()


def leg(start, end):
    cost, back, queue = {start: 0}, {}, [(0, start)]
    while queue:
        so_far, node = heapq.heappop(queue)
        if node == end:
            break
        if so_far > cost[node]:
            continue
        for after, weighted, length, way in edges[node]:
            total = so_far + weighted
            if total < cost.get(after, math.inf):
                cost[after] = total
                back[after] = node, length, way
                heapq.heappush(queue, (total, after))
    if end not in back:
        return None
    ways, total = [], 0
    while end != start:
        end, length, way = back[end]
        total += length
        if not ways or ways[-1] != way:
            ways.append(way)
    return total, ways[::-1]


stops, failed = [int(value) for value in sys.argv[1:]], False
for start, end in zip(stops, stops[1:]):
    missing = [node for node in (start, end) if node not in edges]
    found = None if missing else leg(start, end)
    if not found:
        failed = True
        print(start, end, f"NO PATH, off eligible track: {missing}" if missing else "NO PATH")
        continue
    length, ways = found
    ratio = length / max(.001, km(points[start], points[end]))
    print(start, end, f"{length:.1f} km, {ratio:.2f} x straight", "REVIEW" if ratio > 2 else "ok",
          " ".join(f"{w}({service[w]})" if service[w] else str(w) for w in ways))
sys.exit(failed)
