# Canada passenger map

Builds `data/canada/` from official timetables and OpenStreetMap. Node.js 24 is enough; there is nothing to install.

```
node tools/canada/fetch.mjs     # downloads into downloads/canada (460 MB, once)
node tools/canada/build.mjs     # writes data/canada and coverage.json; half a minute
node --test tests/canada-gtfs.test.mjs tests/canada-map.test.mjs
node tests/check-data.mjs
```

## What is on the map

Trains that anyone can ride on a published, recurring timetable: VIA Rail, the Canadian part of the three Amtrak routes, Ontario Northland, Tshiuetin, Keewatin, commuter trains, and the metros, light rail and streetcars of seven urban areas. Freight-only track, replacement buses, excursion trains, and lines that are planned or suspended are left out. `inventory.json` has one row for each service, with the page that shows it runs, and one for each omission, with the reason and source.

This is not the network used to rank countries by railway length, which includes freight track.

## Files

| File | Purpose |
| --- | --- |
| `inventory.json` | The services, their names and notes in three languages, the omissions, and what to know about the track |
| `sources.json` | Address, edition, date, licence and checksum of each download |
| `feeds.mjs`, `gtfs.mjs` | Which feeds are read, how their station names are tidied, and the reader |
| `osm.mjs` | Services and stations taken from OpenStreetMap, and why |
| `map-text.mjs` | Layers, cities, regions, About and Sources |
| `build.mjs` | Joins these, cuts trains at the border and writes the map |
| `coverage.json` | Written by the build: each service with its source of track, stations, ends and length, the omissions, the input editions and the known gaps |

## Sources and licences

VIA Rail Canada GTFS and Statistics Canada data (Canadian Public Transit Network Database, 2021 boundary files) are under the Open Government Licence – Canada. OpenStreetMap data is © OpenStreetMap contributors under the ODbL 1.0, and so is the published map database.

## Updating

1. Delete the file to renew from `downloads/canada`, or the files in `downloads/canada/osm`, and run `fetch.mjs`. It warns when a feed is no longer the edition in `sources.json`; review the inventory, then change the edition, date and checksum there.
2. Check openings, closures and suspensions with the operators, then correct `inventory.json` and its `asOf` date. The service week of each feed is in `feeds.mjs`.
3. The Sources text in `map-text.mjs` names the feed dates.
4. Build, read the differences in `coverage.json` and run the checks.

When Statistics Canada publishes a newer edition, the entries in `osm.mjs` for lines and stations opened since January 2025 may no longer be needed.

## Known limits

They are listed under `geometryNotes` in `coverage.json`. The main one: city and commuter station lists date from January 2025, corrected for later openings.
