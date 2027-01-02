# Poland map data

The files in `data/poland/` and [coverage.md](coverage.md) are generated. Change the
tables or code here, then build them again; do not edit them by hand. The data is
offered under the [ODbL](https://opendatacommons.org/licenses/odbl/1-0/); the code is MIT.

## Download and build

```sh
node tools/timetable/fetch.mjs poland
python tools/timetable/extract.py poland
python tools/timetable/neighbours.py poland
node tools/poland/build.mjs [output folder]
```

`fetch.mjs` gets the files in `sources.json` into `downloads/poland/` (about 2.3 GB) and
checks them against their SHA-256. The Python scripts need `osmium` and `shapely`. The
build takes about a minute and writes the map only if every check passes. The report is
always written, to `downloads/poland/report.json`. Set `DRAFT=<folder>` to see a map that
does not pass.

Most publishers replace their timetable file at the same address, so keep the pinned files
to repeat this build. To move to newer ones, change the dates and checksums in
`sources.json`, and read `coverage.md` before publishing.

## Files

| File | What it holds |
| --- | --- |
| `sources.json` | Pinned downloads and their terms, the timetable dates, and two places where trains use track that is mapped as being built |
| `classify.mjs` | Sorts trains into categories and lines |
| `tables.mjs`, `text.mjs` | Names, colours, views and words in three languages; the tram lines taken from OpenStreetMap |
| `inventory.mjs` | Every corridor and city line the map must have |
| `reviewed.mjs` | Long ways round that were checked by hand |
| `build.mjs` | Puts them together, with the shared code in `tools/timetable/` |

## How it works

- Timetables give the order of stops. A route is the quickest path over mapped track
  between them, checked for detours and against the scheduled time.
- The national file also has the shape of each train's way. Where a route leaves it for
  1 km or more, the route is traced again through points on the shape.
- InterCity, PolRegio and similar brands have no line numbers. `tools/timetable/lines.mjs`
  names a line after its ends, and a train whose stops all lie on a longer line joins it.
- City timetables list each pole by itself. Poles with the same name are one stop.

## Terms of the timetables

PKP Polskie Linie Kolejowe, Koleje Mazowieckie and ZTM Poznań ask that the source and its
date are named and that readers are told the data was processed. The map's Sources panel
does so. Update the dates in `sources.json` with every new download.
