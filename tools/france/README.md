# France map data

The files in `data/france/` and [coverage.md](coverage.md) are generated. Change the
tables or code here, then build them again; do not edit them by hand. The data is
offered under the [ODbL](https://opendatacommons.org/licenses/odbl/1-0/); the code is MIT.

## Download and build

```sh
node tools/france/fetch.mjs
python tools/france/extract.py downloads/france/osm/france-latest.osm.pbf downloads/france
python tools/france/neighbours.py downloads/france/ne/ne_10m_admin_0_countries.geojson downloads/france
node --max-old-space-size=8000 tools/france/build.mjs [output folder [report file]]
```

`fetch.mjs` gets the files in `sources.json` into `downloads/france/` (about 5.5 GB)
and checks them against their SHA-256. The Python scripts need `osmium` and `shapely`;
the first one takes a few minutes the first time and about a minute after that. The
build takes about a minute. It writes `downloads/france/report.json` first, and the map
only if every check passes. The same sources always give the same bytes. Set
`FRANCE_DRAFT=<folder>` to see a map that does not pass.

Geofabrik replaces `france-latest.osm.pbf` every day, so keep the pinned file to repeat
this build. The timetables are pinned copies from the archive of
[transport.data.gouv.fr](https://transport.data.gouv.fr/). To move to newer ones, change
the dates, links and checksums in `sources.json`, and read `coverage.md` before publishing.

```sh
node --test tests/france-*.test.mjs
node tests/check-data.mjs
```

## Files

| File | What it holds |
| --- | --- |
| `sources.json`, `fetch.mjs` | Pinned downloads, their licences and what each is used for |
| `extract.py`, `neighbours.py` | Track, stops, routes and borders from OpenStreetMap; outlines of the neighbours |
| `gtfs.mjs`, `classify.mjs` | Reads the timetables and sorts trips into categories and lines |
| `osm-lines.mjs`, `corsica.mjs` | Lines without an open timetable; Corsica's winter services |
| `graph.mjs`, `trace.mjs` | Finds the track between the stops of each pattern |
| `reviewed.mjs` | Long ways round that were checked by hand |
| `inventory.mjs` | Every corridor, line and branch the map must have |
| `tables.mjs`, `text.mjs` | Names, colours, views and words in three languages |
| `build.mjs`, `coverage.mjs` | Checks and writes the map and its coverage report |
| `evidence.mjs` | Compares the stops of Paris and Lyon with their operators' or city's data |

## How it works

- Timetables give the order of stops. A route is the quickest path over mapped track
  between them. It never turns back between stops, only at them, at a cost. High-speed
  lines are open only to trains that use them.
- A route fails if a leg is more than 1.6 times the straight distance plus 3 km, or needs
  longer than the timetable allows. Real detours are listed in `reviewed.mjs`.
- Routes are cut at the national border. A stop abroad is never listed, and a train
  through Monaco has two pieces.
- Track is merged by Germany's `tracks.mjs`. Before that, each stretch between two
  junctions is simplified once, to 3 m, because OpenStreetMap has far more points.

## Sources used only to check

The build does not read these. Their licences do not allow the data here to come from them.

- Paris: Île-de-France Mobilités' timetable (Licence Mobilité).
- Lyon: the city's line and stop data. `evidence.mjs` expects it in
  `downloads/france/evidence/`, where it was put by hand.

Corsica's services are those of the [winter timetable](https://cf-corse.corsica/horaires/),
4 January to 21 March 2027, typed in from its PDFs. The positions come from its open data.
