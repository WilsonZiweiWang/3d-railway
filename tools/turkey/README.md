# Turkey map data

The files in `data/turkey/` and [coverage.md](coverage.md) are generated. Change the
tables or code here, then build them again; do not edit them by hand. The data is
offered under the [ODbL](https://opendatacommons.org/licenses/odbl/1-0/); the code is MIT.

## Download and build

```sh
node tools/timetable/fetch.mjs turkey
python tools/timetable/extract.py turkey
python tools/turkey/land.py
python tools/timetable/neighbours.py turkey
node tools/turkey/build.mjs [output folder]
```

`fetch.mjs` gets the files in `sources.json` into `downloads/turkey/` and checks them
against their SHA-256. The Python scripts need `osmium` and `shapely`. The build writes the
map only if every check passes. The report is always written, to
`downloads/turkey/report.json`. Set `DRAFT=<folder>` to see a map that does not pass.

The publishers replace their timetable files, so keep the pinned files to repeat this build.
To move to newer ones, change the dates and checksums in `sources.json`.

## Files

| File | What it holds |
| --- | --- |
| `sources.json` | Pinned downloads and their terms, and the timetable dates |
| `land.py` | Joins the 81 provinces into seven regions and cuts them to their coast |
| `trains.mjs` | Every stop of each of TCDD's trains, in order |
| `city-lines.mjs` | City lines: route relations of OpenStreetMap, or lists of stops where a relation is not usable |
| `stations.mjs` | Finds the places of those stops in OpenStreetMap |
| `classify.mjs` | Sorts the lines of İzmir's timetables |
| `tables.mjs`, `text.mjs` | Names, colours, views and words in three languages |
| `inventory.mjs` | Every corridor and city line the map must have |
| `reviewed.mjs` | Long ways round that were checked |
| `build.mjs` | Puts them together, with the shared code in `tools/timetable/` |

## Where the trains come from

- **TCDD's trains**: TCDD publishes no open timetable. The stops in `trains.mjs` are facts
  from the lists at [e-yasamrehberi.com](https://www.e-yasamrehberi.com/tren-saatleri/), read
  on 1 January 2027 and mostly updated on 28 December 2026. That site is not TCDD's, so this
  is the weakest part of the map. The Sofia train is on TCDD's own list of international trains.
- **İzmir's metro and trams**: the city's open timetables.
- **Other city lines**: OpenStreetMap, compared with published lists of stops where there are any.

## When updating

Go through `trains.mjs` first. Several lines were suspended in December 2026 for
high-speed line works, above all around Adana and Mersin, and will come back; the list is
under "Known gaps" in `text.mjs`. Adapazarı station is shut, so `trains.mjs` and Adaray in
`city-lines.mjs` end at Mithatpaşa. The build stops if a stop in a list is not in
OpenStreetMap, or if a place has two candidates and the wrong one makes a long detour.
