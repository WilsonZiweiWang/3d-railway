"""Turns two of the pinned downloads into small GTFS folders that the build can read.

    python tools/united-kingdom/prepare.py

The Bus Open Data Service's file holds every bus in Great Britain, so only metros and trams are kept. Translink publishes
its trains as TransXChange. Writes to downloads/united-kingdom/gtfs/bods and gtfs/translink, unless they are there from the same download.
"""
import csv
import io
import json
import re
import sys
import zipfile
from pathlib import Path
from xml.etree import ElementTree

root = Path(__file__).resolve().parents[2] / "downloads" / "united-kingdom"
RAIL = {"0", "1", "2"}
NS = {"t": "http://www.transxchange.org.uk/"}
DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
GROUPS = {"MondayToFriday": DAYS[:5], "MondayToSaturday": DAYS[:6], "MondayToSunday": DAYS, "Weekend": DAYS[5:]}


def write(folder, table, header, rows):
    folder.mkdir(parents=True, exist_ok=True)
    with open(folder / f"{table}.txt", "w", encoding="utf8", newline="") as f:
        out = csv.writer(f, lineterminator="\n")
        out.writerow(header)
        out.writerows(rows)


def trams():
    """Each table keeps the rows whose first column is wanted. Ids in this file hold no commas or quotes, so lines can be split fast."""
    target = root / "gtfs" / "bods"
    target.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(root / "bods" / "all.zip") as z:
        def keep(table, column, wanted, collect=()):
            found = {name: set() for name in collect}
            with z.open(table + ".txt") as f, open(target / (table + ".txt"), "wb") as out:
                head = f.readline()
                names = head.decode("utf-8-sig").strip().split(",")
                out.write(head)
                i, picks = names.index(column), [(name, names.index(name)) for name in collect]
                for line in f:
                    # Every wanted column stands before any quoted one, or the line is read with care.
                    cells = line.split(b",", i + 1) if b'"' not in line else None
                    value = cells[i].strip().decode() if cells else next(csv.reader([line.decode("utf8")]))[i]
                    if value in wanted:
                        out.write(line)
                        if picks:
                            row = next(csv.reader([line.decode("utf8").rstrip("\r\n")]))
                            for name, k in picks:
                                found[name].add(row[k])
            return found

        kept = keep("routes", "route_type", RAIL, ["route_id", "agency_id"])
        keep("agency", "agency_id", kept["agency_id"])
        trips = keep("trips", "route_id", kept["route_id"], ["trip_id", "service_id"])
        keep("calendar", "service_id", trips["service_id"])
        keep("calendar_dates", "service_id", trips["service_id"])
        stops = keep("stop_times", "trip_id", trips["trip_id"], ["stop_id"])["stop_id"]
        parents = {row["parent_station"] for row in csv.DictReader(io.TextIOWrapper(z.open("stops.txt"), "utf-8-sig")) if row["stop_id"] in stops}
        keep("stops", "stop_id", stops | parents - {""})
    print("bods", {k: len(v) for k, v in {**kept, **trips, "stops": stops}.items()})


def duration(text):
    h, m, s = re.fullmatch(r"PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?", text or "PT0S").groups()
    return int(h or 0) * 3600 + int(m or 0) * 60 + int(s or 0)


def clock(seconds):
    return f"{seconds // 3600:02}:{seconds // 60 % 60:02}:{seconds % 60:02}"


def translink():
    with zipfile.ZipFile(root / "ni" / "txc.zip") as z:
        tree = ElementTree.fromstring(z.read(next(n for n in z.namelist() if n.endswith(".xml"))))
    stops = {}
    for stop in tree.iterfind("t:StopPoints/t:StopPoint", NS):
        text = lambda path: stop.findtext(path, None, NS)
        stops[text("t:AtcoCode")] = [text("t:Descriptor/t:CommonName"), text(".//t:Longitude"), text(".//t:Latitude")]
    sections = {s.get("id"): s.findall("t:JourneyPatternTimingLink", NS) for s in tree.iterfind("t:JourneyPatternSections/t:JourneyPatternSection", NS)}
    routes, periods, patterns = [], {}, {}
    for service in tree.iterfind("t:Services/t:Service", NS):
        code = service.findtext("t:ServiceCode", None, NS)
        periods[code] = [service.findtext(f"t:OperatingPeriod/t:{k}Date", None, NS).replace("-", "") for k in ("Start", "End")]
        routes.append([code, "NIR", service.findtext(".//t:LineName", None, NS), "", 2])
        for pattern in service.iterfind(".//t:JourneyPattern", NS):
            patterns[pattern.get("id")] = [link for ref in pattern.iterfind("t:JourneyPatternSectionRefs", NS) for link in sections[ref.text]]
    services, trips, times = {}, [], []
    for journey in tree.iterfind("t:VehicleJourneys/t:VehicleJourney", NS):
        text = lambda path: journey.findtext(path, None, NS)
        ident, code, links = text("t:VehicleJourneyCode"), text("t:ServiceRef"), patterns[text("t:JourneyPatternRef")]
        week = journey.find("t:OperatingProfile/t:RegularDayType/t:DaysOfWeek", NS)
        names = [d.tag.split("}")[1] for d in week] if week is not None else []
        on = {day for name in names for day in GROUPS.get(name, [name])}
        if not on <= set(DAYS):
            sys.exit(f"Unknown days: {names}")
        key = (tuple(day in on for day in DAYS), *periods[code])
        trips.append([code, services.setdefault(key, len(services) + 1), ident])
        h, m, s = map(int, text("t:DepartureTime").split(":"))
        now = h * 3600 + m * 60 + s
        # A wait may be written at the end of one link or at the start of the next, or at both.
        waits = [duration(links[0].findtext("t:From/t:WaitTime", None, NS))]
        for i, link in enumerate(links):
            after = links[i + 1].findtext("t:From/t:WaitTime", None, NS) if i + 1 < len(links) else None
            waits.append(max(duration(link.findtext("t:To/t:WaitTime", None, NS)), duration(after)))
        for i in range(len(links) + 1):
            end = links[i].find("t:From", NS) if i < len(links) else links[-1].find("t:To", NS)
            if i:
                now += duration(links[i - 1].findtext("t:RunTime", None, NS))
            passing = int(end.findtext("t:Activity", "", NS) == "pass")
            times.append([ident, clock(now), clock(now + waits[i]), end.findtext("t:StopPointRef", None, NS), i + 1, passing, passing])
            now += waits[i]
    target = root / "gtfs" / "translink"
    write(target, "agency", ["agency_id", "agency_name"], [["NIR", "NI Railways"]])
    write(target, "routes", ["route_id", "agency_id", "route_short_name", "route_long_name", "route_type"], routes)
    write(target, "calendar", ["service_id", *map(str.lower, DAYS), "start_date", "end_date"], [[i, *map(int, days), a, b] for (days, a, b), i in services.items()])
    write(target, "trips", ["route_id", "service_id", "trip_id"], trips)
    write(target, "stops", ["stop_id", "stop_name", "stop_lon", "stop_lat"], [[k, *v] for k, v in stops.items()])
    write(target, "stop_times", ["trip_id", "arrival_time", "departure_time", "stop_id", "stop_sequence", "pickup_type", "drop_off_type"], times)
    print("translink", len(trips), "trips", len(times), "calls")


def once(ident, make):
    wanted = next(d["sha256"] for d in json.loads(Path(__file__).with_name("sources.json").read_text("utf8"))["downloads"] if d["id"] == ident)
    mark = root / "gtfs" / ident / "from.sha256"
    if mark.exists() and mark.read_text() == wanted:
        return print(ident, "is ready")
    mark.unlink(missing_ok=True)
    make()
    mark.write_text(wanted)


if __name__ == "__main__":
    once("translink", translink)
    once("bods", trams)
