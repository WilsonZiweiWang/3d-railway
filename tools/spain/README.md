# Spain map data

The files in `data/spain/` and [coverage.md](coverage.md) are generated. Change the
tables or code here, then build them again; do not edit them by hand. The data is
offered under the [ODbL](https://opendatacommons.org/licenses/odbl/1-0/); the code is MIT.

## Download and build

```sh
node tools/timetable/fetch.mjs spain
python tools/timetable/extract.py spain
python tools/timetable/neighbours.py spain
node tools/spain/build.mjs [output folder]
```

`fetch.mjs` gets the files in `sources.json` into `downloads/spain/` and checks them
against their SHA-256. The Python scripts need `osmium` and `shapely`. The build takes
less than a minute and writes the map only if every check passes. The report is always
written, to `downloads/spain/report.json`. Set `DRAFT=<folder>` to see a map that does
not pass.

Most publishers replace their timetable file at the same address, so keep the pinned files
to repeat this build. To move to newer ones, change the dates and checksums in
`sources.json`, and read `coverage.md` before publishing.

## Files

| File | What it holds |
| --- | --- |
| `sources.json` | Pinned downloads and their terms, the timetable dates, a metro tunnel that reopens in January 2027, and how wide a gap in a region's outline may be closed |
| `classify.mjs` | Sorts trains into categories and lines, and corrects stations that Renfe's file has in the wrong place |
| `tables.mjs`, `text.mjs` | Names, colours, views and words in three languages; the lines taken from OpenStreetMap; the stations that only buses reach (`closed`); places where trains turn back without a call (`turns`) |
| `inventory.mjs` | Every corridor and city line the map must have |
| `reviewed.mjs` | Long ways round that were checked by hand |
| `build.mjs` | Puts them together, with the shared code in `tools/timetable/` |

## How it works

- Timetables give the order of stops. A route is the quickest path over mapped track
  between them, checked for detours and against the scheduled time.
- Spain has track of 1,435, 1,668 and 1,000 mm, often side by side. Regional and suburban
  trains are kept to the gauge of their line. High-speed trains and fast Intercity trains
  may use 1,435 and 1,668 mm, because many of them change gauge on the way.
- Renfe's suburban file has the shape of each line. Where a route leaves it for 1 km or
  more, the route is traced again through points on the shape.
- Renfe's files list some replacement buses as trains. Go through `closed` in `tables.mjs`
  with every new timetable: lines that have reopened must come off the list.
- Trains without line numbers are named after their ends by `tools/timetable/lines.mjs`.

## Terms of the timetables

Renfe asks for the credit "Origen de los datos: Renfe Operadora". The National Access
Point asks that MITRAMS is cited with "Powered by MITRAMS" and a link, and that readers
are told the data was processed. The map's footer and Sources panel do so. Update the
dates in `sources.json` with every new download.
