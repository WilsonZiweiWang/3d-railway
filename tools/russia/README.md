# Russia passenger preview

Open [the preview](../../index.html?map=russia) locally or add
`?map=russia&lang=zh` or `?map=russia&lang=ja` to the served page.
See [coverage and exclusions](coverage.md) before interpreting the figures.

## Rebuild

Use Node 24, curl and Python with osmium 4.4.0, pyshp 3.2.0 and shapely 2.0.6.
Run from the repository root with several GB available in downloads and temporary storage.

```sh
node tools/russia/fetch.mjs
node --test tests/russia-passenger.test.mjs
node tools/passenger/build.mjs russia
node tests/check-data.mjs
```

The fetcher resumes partial files, verifies the two published inputs against
[sources.json](sources.json), then runs [extract.py](extract.py). Pyosmium
keeps the reviewed relation members, referenced stops and track nodes. A
second pass retrieves a missing mainline connector from the same dated file.
Delete the two generated PBF caches in downloads/russia before changing
extracts. The national source has one record per OSM type and ID. Track
membership is shared by ID before matching.

[tables.mjs](tables.mjs) lists the selected patterns, scoped track exceptions,
operator gaps and branch IDs. The manifest distinguishes route evidence from
unresolved leads. Edit these inputs and rerun fetch when changing selections.
The offline compiler reads downloads/russia/selected.json and writes
downloads/russia/report.json plus the three scripts under data/russia.
The fixture and published-asset tests also run without downloads.

## Attribution

The derived Russia map database is available under the
[Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/),
separate from the software license. Credit
[© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)
via [Geofabrik](https://download.geofabrik.de/russia.html).
[Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/)
boundaries are public domain. Timetables and operator diagrams were consulted
as service evidence. No timetable feed, diagram or commercial dataset is
redistributed. The manifest records the reference links and dates.
