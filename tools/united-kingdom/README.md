# United Kingdom map data

The files in `data/united-kingdom/` and [coverage.md](coverage.md) are generated. Change the
tables or code here, then build them again; do not edit them by hand. The data is
offered under the [ODbL](https://opendatacommons.org/licenses/odbl/1-0/); the code is MIT.

## Download and build

```sh
node tools/timetable/fetch.mjs united-kingdom
python tools/timetable/extract.py united-kingdom
python tools/united-kingdom/land.py
python tools/timetable/neighbours.py united-kingdom
python tools/united-kingdom/prepare.py
node tools/united-kingdom/build.mjs [output folder]
```

`fetch.mjs` gets the files in `sources.json` into `downloads/united-kingdom/` and checks
them against their SHA-256. The Python scripts need `osmium` and `shapely`; together they
take about ten minutes. The build takes less than a minute and writes the map only if every
check passes. The report is always written, to `downloads/united-kingdom/report.json`. Set
`DRAFT=<folder>` to see a map that does not pass.

The publishers replace their timetable files, so keep the pinned files to repeat this build.
To move to newer ones, change the dates and checksums in `sources.json`.

## Files

| File | What it holds |
| --- | --- |
| `sources.json` | Pinned downloads and their terms, and the timetable dates |
| `land.py` | Cuts the four nations to their coast; OpenStreetMap's outlines go out to sea |
| `prepare.py` | Takes the trams and metros out of the Bus Open Data Service's file, and turns Translink's TransXChange into GTFS |
| `classify.mjs` | Sorts the trains of those timetables into categories and lines |
| `national.mjs`, `national-tables.mjs` | National Rail trains from OpenStreetMap: a rule for each operator, and the corrections made by hand |
| `tables.mjs`, `text.mjs` | Names, colours, views and words in three languages |
| `inventory.mjs` | Every corridor and city line the map must have |
| `reviewed.mjs` | Long ways round that were checked by hand; none at present |
| `build.mjs` | Puts them together, with the shared code in `tools/timetable/` |

## Where the trains come from

- **National Rail in Great Britain**: OpenStreetMap's route relations. The industry's own
  timetable files are not openly licensed, so nothing is taken from one or checked against
  one. This is the weakest part of the map.
- **Trams and metros**: the Bus Open Data Service, except Nottingham's trams, which are not
  in it and come from OpenStreetMap.
- **Northern Ireland**: Translink's open timetable, which ended on 13 December 2026.

`national-tables.mjs` lists every correction to OpenStreetMap: relations left out because
their stops are incomplete or out of order, stations added to a train that passes them, and
trains with no usable relation. The build stops if a National Rail station has no train, or a
stop has no station. Go through the table with every new OpenStreetMap file, above all
`broken`, which splits trains at Whitehaven Tunnel while it is shut.
