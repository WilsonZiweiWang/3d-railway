# Argentina map

Generates `data/argentina/` for the [Argentina map](https://wilsonziweiwang.github.io/3d-railway/?map=argentina).
What is on it and what is missing is in the [coverage report](coverage.md).

```sh
node tools/passenger/build.mjs argentina
node --test tests/argentina.test.mjs
```

The build needs no downloads. It reads:

- [services.mjs](services.mjs): lines, ordered stops with their OpenStreetMap IDs, and what is left out and why.
- [sources.json](sources.json): dated evidence for each line, and the pinned map data.
- [adapter.mjs](adapter.mjs): text in three languages, areas, colours and labels.
- [selected.json](selected.json): the track each line uses, its stops and the country outlines.

## Choosing track again

Only needed after changing stops or moving to a newer snapshot. Python needs `osmium` and `shapely`.
Put the two files named in `sources.json` in `downloads/argentina/`, the OpenStreetMap file inside
`osm/`, then run:

```sh
python tools/argentina/extract.py
node tools/argentina/select.mjs
```

`extract.py` refuses files that differ from the checksums in `sources.json`. `select.mjs` routes every
line through its stops in order over ordinary passenger track, lists the length and any special track,
and writes nothing if a line fails.

## Borders

Outlines cover the mainland and Tierra del Fuego. Neighbours share one colour with no lines between them.
The train to Encarnación is drawn as far as the border. Two boxes in `adapter.mjs` stop the simplified
coast from cutting waterside track.

Track, stations: © OpenStreetMap contributors via Geofabrik, ODbL 1.0. Outlines: Natural Earth 1:10m,
public domain. Timetables were used only to confirm facts and are not republished here.
