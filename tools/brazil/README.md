# Brazil passenger map

Open [the map](../../index.html?map=brazil), or add `&lang=zh` or `&lang=ja`. Read
[coverage and exclusions](coverage.md) before using the figures.

## Rebuild the map

This needs Node 24 and no downloads. The reviewed track, stops and boundaries are in
[selected.json](selected.json).

```sh
node tools/passenger/build.mjs brazil
node --test tests/brazil.test.mjs
node tests/check-data.mjs
```

The build writes `downloads/brazil/report.json` and the three files in `data/brazil`.

## Refresh the geometry

Only needed after changing stops or track in [services.mjs](services.mjs), or for a newer extract.
It uses Python with osmium 4.4.0, pyshp 3.2.0 and shapely 2.0.6.

1. Download the two files listed in [sources.json](sources.json) into `downloads/brazil`. The extract
   is 2.1 GB.
2. Check their SHA-256 values against that list.
3. Run `python tools/brazil/extract.py`. It keeps railway track and stations, and prepares the land
   outlines of Brazil's states and its ten neighbours.
4. Run `node tools/brazil/select.mjs`. It traces every service and keeps only the track in use.
5. Run the commands above.

Track rules:

- `select.mjs` drops a crossover, or the other direction's track on Rio's light rail streets, when a
  trace would double back over it. It prints any place it cannot fix.
- `stationTracks` in `services.mjs` are the only sidings or yard tracks a passenger line may use.
- `approximate` in `services.mjs` holds the stops with no surveyed position, and how each was placed.
- `coast` in `adapter.mjs` lists seven small areas where Natural Earth's simplified coast cuts off
  real track. They count as Brazil when matching. The land drawn does not change.

## Attribution

The derived map data is available under the
[Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/), separate from the
software license. Credit [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) via
[Geofabrik](https://download.geofabrik.de/south-america/brazil.html).
[Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) boundaries are public domain.
Timetables, notices and news were read to confirm facts and are not redistributed.
