# Sweden map data

The files in `data/sweden/` and [coverage.md](coverage.md) are generated. Change the
tables or code here, then build them again; do not edit them by hand. The data is
offered under the [ODbL](https://opendatacommons.org/licenses/odbl/1-0/); the code is MIT.

## Download and build

```sh
node tools/timetable/fetch.mjs sweden
python tools/timetable/extract.py sweden
python tools/sweden/land.py
python tools/timetable/neighbours.py sweden
node --max-old-space-size=6000 tools/sweden/build.mjs [output folder]
```

`fetch.mjs` gets the files in `sources.json` into `downloads/sweden/` and checks them
against their SHA-256. The Python scripts need `osmium` and `shapely`. The build writes the
map only if every check passes. The report is always written, to
`downloads/sweden/report.json`. Set `DRAFT=<folder>` to see a map that does not pass.

## The timetable

Samtrafiken's GTFS Sverige 2 covers all public transport in Sweden and is in the public
domain (CC0 1.0). The newest file needs a free key. Each older one is in the publisher's
[open archive](https://data.samtrafiken.se/trafiklab/gtfs-sverige-2/), which needs none and
is where `sources.json` points. To move to a newer one, change its address, date and
checksum, and the period under `snapshot`.

The period is ten weeks, not two: trains between Gothenburg and Stenungsund run again only
from mid-March 2027, and those between Storlien and Trondheim from February.

## Files

| File | What it holds |
| --- | --- |
| `sources.json` | Pinned downloads and their terms, the period, and gaps in the mapped track |
| `land.py` | Joins the 21 counties into eight national areas, cut to their coast and the largest lakes |
| `classify.mjs` | Sorts the trains by operator, tidies the names of stops and puts misplaced ones right |
| `tables.mjs`, `text.mjs` | Names, colours, views and words in three languages, and where diverted trains go |
| `inventory.mjs` | Every corridor and city line the map must have |
| `reviewed.mjs` | Long ways round that were checked |
| `build.mjs` | Puts them together, with the shared code in `tools/timetable/` |

The timetable files most trains by train number, so `tools/timetable/lines.mjs` names their
lines after the brand and the end stations. Gothenburg's commuter trains are told from
Västtrafik's other trains by where they call.
