# Russia passenger map

The map covers 22 main intercity corridors and selected other passenger routes.
Open [the map](../../index.html?map=russia) locally or add
`?map=russia&lang=zh` or `?map=russia&lang=ja` to the served page.
See [coverage and exclusions](coverage.md) before interpreting the figures.

## Rebuild

Use Node 24, curl and Python with osmium 4.4.0, pyshp 3.2.0 and shapely 2.0.6.
Run from the repository root with several GB available in downloads and temporary storage.

```sh
node tools/russia/fetch.mjs
node tools/passenger/build.mjs russia
node --test tests/russia-gaps.test.mjs tests/russia-corridors.test.mjs tests/russia-passenger.test.mjs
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
[corridors.mjs](corridors.mjs) lists the 22 main intercity corridors required
for release. The compiler credits a corridor only when the named service's
matched track passes its anchor stops in order. [gaps.mjs](gaps.mjs) lists the
known gaps published in Sources.
[routes.json](routes.json) adds reviewed ways to a relation (`connectors`) and
assembles services that have no relation from the ways of donor relations
(`composed`). Freight and `passenger=no` ways are rejected.

After changing a selection, `node tools/russia/fetch.mjs --extract` rebuilds
selected.json without downloading or verifying the inputs again. Two tools help
to review a route. Neither can credit a corridor.

```sh
python tools/russia/route.py --find Тында    # named track nodes
python tools/russia/route.py 2128031553 3257067926    # track between nodes
node tools/russia/probe.mjs 17765869    # why a selected service does not match
```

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
