# Romania map data

The files in `data/romania/` and [coverage.md](coverage.md) are generated. Change the
tables or code here, then build them again; do not edit them by hand. The data is
offered under the [ODbL](https://opendatacommons.org/licenses/odbl/1-0/); the code is MIT.

## Download and build

```sh
node tools/timetable/fetch.mjs romania
python tools/timetable/extract.py romania
python tools/romania/land.py
python tools/timetable/neighbours.py romania
node --max-old-space-size=6000 tools/romania/build.mjs [output folder]
```

`fetch.mjs` gets the files in `sources.json` into `downloads/romania/` and checks them
against their SHA-256. The Python scripts need `osmium` and `shapely`. The build writes the
map only if every check passes. The report is always written, to
`downloads/romania/report.json`. Set `DRAFT=<folder>` to see a map that does not pass.

## The trains

Informatică Feroviară publishes the timetable of every operator on data.gov.ro under
Romania's open government licence (OGL-ROU-1.0). `sources.json` points to a
[conversion to GTFS](https://gitlab.spline.de/spline/transitous/gov-ro-gtfs/) of it. That
address always has the newest version, so a later download fails the checksum: look the
new file over, then change its date and checksum and the period under `snapshot`.

The period runs to the end of the timetable year, so that the summer trains to the coast
are on the map.

The line from Jimbolia into Timișoara is being renewed. OpenStreetMap marks that track as
under construction, but the timetable has trains on it, so the extract takes it in.

## The metro and trams

The terms of Bucharest's timetables do not allow reuse of the kind this map needs, and
other cities state none. The stops therefore come from OpenStreetMap. Which lines run, and
in what order they call, was checked around the turn of 2027 against what the operators
publish. In `city-lines.mjs`, `osmLines` names the route relations that agree with the
operator, and `handLines` lists the stops of the lines whose relations are missing,
incomplete or out of date. Look at these again with every update:

- Iași: lines 1, 8, 9 and 13 are cut short while tracks in Copou are rebuilt.
- Arad: lines 7 and 18b lack the stops west of the centre, which are not in OpenStreetMap.
- Galați: line 39B is missing, because most of its stops are not in OpenStreetMap.
- Brăila and Ploiești: the operators' information has no date.

## Files

| File | What it holds |
| --- | --- |
| `sources.json` | Pinned downloads and their terms, the period, and gaps in the mapped track |
| `land.py` | Joins the counties into eight development regions, cut to the coast |
| `classify.mjs` | Sorts the trains by kind and operator, tidies the names of stops and leaves out signal posts |
| `city-lines.mjs` | The metro and tram lines |
| `tables.mjs`, `text.mjs` | Names, colours, views and words in three languages |
| `inventory.mjs` | Every corridor and city line the map must have |
| `reviewed.mjs` | Long ways round, and legs quicker than the mapped speed limits, that were checked |
| `build.mjs` | Puts them together, with the shared code in `tools/timetable/` |

The timetable files trains by train number, so `tools/timetable/lines.mjs` names their
lines after the kind of train, or the operator, and the end stations.
