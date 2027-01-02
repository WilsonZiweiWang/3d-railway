"""Unpacks the two Czech timetables into downloads/czechia/gtfs: the trains, and the metro and trams out of the buses.

    python tools/czechia/prepare.py

The national timetable cuts a train into pieces where its operator or line changes, such as at the border, and gives the pieces one block.
Pieces that run on the same days and meet at a station are joined here. The joined train goes under the line of its longest piece.
"""
import csv
import io
import json
import zipfile
from collections import defaultdict
from pathlib import Path

root = Path(__file__).resolve().parents[2]
manifest = json.loads((root / "tools/czechia/sources.json").read_text("utf8"))
folder = root / "downloads" / "czechia"
TABLES = ["agency", "routes", "trips", "stops", "stop_times", "calendar", "calendar_dates"]
RAIL = {"0", "1", "400", "401", "402", "900"}


def rows(archive, table):
    with archive.open(table + ".txt") as file:
        reader = csv.reader(io.TextIOWrapper(file, "utf-8-sig", newline=""))
        names = next(reader)
        yield names
        yield from reader


def write(target, table, lines):
    with open(target / (table + ".txt"), "w", encoding="utf8", newline="") as file:
        csv.writer(file, lineterminator="\n").writerows(lines)


def table_of(archive, table):
    names, *own = rows(archive, table)
    return names, own, {name: i for i, name in enumerate(names)}


def city(archive, target):
    names, routes, at = table_of(archive, "routes")
    routes = [r for r in routes if r[at["route_type"]] in RAIL]
    held = {r[at["route_id"]] for r in routes}
    write(target, "routes", [names, *routes])
    names, trips, at = table_of(archive, "trips")
    trips = [t for t in trips if t[at["route_id"]] in held]
    held = {t[at["trip_id"]] for t in trips}
    write(target, "trips", [names, *trips])
    times = rows(archive, "stop_times")
    names = next(times)
    trip = names.index("trip_id")
    write(target, "stop_times", [names, *(r for r in times if r[trip] in held)])
    for table in ("agency", "stops", "calendar", "calendar_dates"):
        write(target, table, rows(archive, table))


def trains(archive, target):
    for table in ("agency", "routes", "stops", "calendar", "calendar_dates"):
        write(target, table, rows(archive, table))
    stops, own, at = table_of(archive, "stops")
    station = {s[at["stop_id"]]: s[at["parent_station"]] or s[at["stop_id"]] for s in own}
    names, times, at = table_of(archive, "stop_times")
    trip, stop, order = at["trip_id"], at["stop_id"], at["stop_sequence"]
    calls = defaultdict(list)
    for row in times:
        calls[row[trip]].append(row)
    for own in calls.values():
        own.sort(key=lambda row: int(row[order]))
    heads, trips, held = table_of(archive, "trips")
    blocks = defaultdict(list)
    for t in trips:
        if t[held["trip_id"]] in calls:
            blocks[t[held["block_id"]] or t[held["trip_id"]], t[held["service_id"]]].append(t)
    kept, done, joined = [], [], 0
    for own in blocks.values():
        chains = [[t] for t in sorted(own, key=lambda t: calls[t[held["trip_id"]]][0][at["departure_time"]].zfill(8))]
        i = 0
        while i < len(chains):
            last = calls[chains[i][-1][held["trip_id"]]][-1]
            following = next((c for c in chains if c is not chains[i] and station[calls[c[0][held["trip_id"]]][0][stop]] == station[last[stop]]
                              and calls[c[0][held["trip_id"]]][0][at["departure_time"]].zfill(8) >= last[at["arrival_time"]].zfill(8)), None)
            if following:
                chains[i] += following
                chains = [c for c in chains if c is not following]
                joined += 1
                i = 0
            else:
                i += 1
        for chain in chains:
            main = max(chain, key=lambda t: len(calls[t[held["trip_id"]]]))
            name, rows_, n = main[held["trip_id"]], [], 0
            for t in chain:
                for row in calls[t[held["trip_id"]]]:
                    row = list(row)
                    if rows_ and station[rows_[-1][stop]] == station[row[stop]]:
                        rows_[-1][at["departure_time"]] = row[at["departure_time"]]
                        for field in ("pickup_type", "drop_off_type"):
                            if "0" in (rows_[-1][at[field]], row[at[field]]):
                                rows_[-1][at[field]] = "0"
                        continue
                    n += 1
                    row[trip], row[order] = name, str(n)
                    rows_.append(row)
            kept.append(main)
            done += rows_
    write(target, "trips", [heads, *kept])
    write(target, "stop_times", [names, *done])
    print(f"{joined} joints, {len(kept)} trains")


for source in manifest["downloads"]:
    if source["use"] == "timetable":
        target = folder / "gtfs" / source["id"]
        target.mkdir(parents=True, exist_ok=True)
        with zipfile.ZipFile(folder / source["file"]) as archive:
            {"trains": trains, "cities": city}[source["id"]](archive, target)
