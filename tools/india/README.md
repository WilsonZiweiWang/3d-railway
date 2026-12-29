# India passenger rail preview

Open [the preview](../../index.html?map=india) locally, or add `?map=india&lang=zh` or `?map=india&lang=ja`
to the served page. Read [coverage and known gaps](coverage.md) before using the figures.

## Rebuild

Use Node 24 and curl, from the repository root. The downloads take about 90 MB.

```sh
node tools/india/fetch.mjs
node tools/passenger/build.mjs india
node tools/india/coverage.mjs
node --test tests/india-passenger.test.mjs
node tests/check-data.mjs
```

[sources.json](sources.json) lists the reviewed OpenStreetMap relations, their ordered stops and the evidence for
each service. [inventory.json](inventory.json) gives every reviewed system or corridor a mapped, partial or omitted
status. The fetcher asks Overpass for the state of the database at the date in `sources.json` and checks the answer
against the recorded checksum.

After changing the selected relations, run `node tools/india/fetch.mjs --record` to store the new checksum. The build
stops if a relation no longer has the reviewed stops, if a service has no evidence, or if its track does not connect
every stop. `connect` boxes name places where a relation misses a short piece of track. The build then uses other
mapped passenger track inside that box and never draws a link of its own.

The build also stops if OpenStreetMap marks a relation or stop as not in public service, or if a train has schedule
stops the map lacks and its inventory entry does not name them (`scheduleStops`, `missingStops`). `allowTrack` records
why a train uses track tagged for freight. `largeStations` lists stations whose same-name stops join within 1 km.

## Attribution

The derived India map database is available under the
[Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/), separate from the software license.
Credit [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
[Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) boundaries are public domain. Evidence pages
were read for reference and are not redistributed.
