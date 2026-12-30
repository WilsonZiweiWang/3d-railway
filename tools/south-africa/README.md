# South Africa passenger map

Open [the map](../../index.html?map=south-africa), or add `&lang=zh` or `&lang=ja`. Read
[coverage and exclusions](coverage.md) before using the figures.

## Rebuild the map

This needs Node 24 and no downloads. The reviewed track, stops and boundaries are in
[selected.json](selected.json).

```sh
node tools/passenger/build.mjs south-africa
node --test tests/south-africa.test.mjs
node tests/check-data.mjs
```

The build writes `downloads/south-africa/report.json` and the three files in `data/south-africa`.

## Refresh the geometry

Only needed after changing stops or track in [services.mjs](services.mjs), or for a newer extract.
It uses Python with osmium 4.4.0, pyshp 3.2.0 and shapely 2.0.6.

1. Download the two files listed in [sources.json](sources.json) into `downloads/south-africa`.
2. Check their SHA-256 values against that list.
3. Run `python tools/south-africa/extract.py`, then the commands above.

The script keeps the ways of the chosen route relations, the reviewed connectors and way lists, and
the named stops. Natural Earth supplies the provinces. The union keeps the hole around Lesotho and
drops the Prince Edward Islands.

Track rules live in `services.mjs`:

- `connectors` fill gaps in OpenStreetMap's route relations.
- `stationTracks` are the only sidings or yard tracks a passenger line may use.
- A line whose stops no source lists carries "(stops unconfirmed)" in its name.
- `reversals` are dead-end stations where trains turn back.

## Attribution

The derived map data is available under the
[Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/), separate from the
software license. Credit [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) via
[Geofabrik](https://download.geofabrik.de/africa/south-africa.html).
[Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) boundaries are public domain.
Timetables, notices and reports were consulted as evidence and are not redistributed.
