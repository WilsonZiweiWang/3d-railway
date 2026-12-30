# Mexico map

Generates `data/mexico/` for the [Mexico map](https://wilsonziweiwang.github.io/3d-railway/?map=mexico).
What is on it and what is missing is in the [coverage report](coverage.md).

```sh
node tools/passenger/build.mjs mexico
node --test tests/mexico.test.mjs
```

The build needs no downloads. It reads:

- [services.mjs](services.mjs): lines, ordered stops with their OpenStreetMap IDs, and what is left out and why.
- [sources.json](sources.json): dated evidence for each system, and the pinned map data.
- `cityLabels` in [adapter.mjs](adapter.mjs) names the three metro cities on the national view.
- [selected.json](selected.json): the track each line uses, its stops and the country outlines.

## Choosing track again

Only needed after changing stops or moving to a newer snapshot. Python needs `osmium`, `pyshp`
and `shapely`. Put the two files named in `sources.json` in `downloads/mexico/`, then run:

```sh
python tools/mexico/extract.py
node tools/mexico/select.mjs
```

`extract.py` refuses files that differ from the checksums in `sources.json`. It takes another path to
the OpenStreetMap file as an argument. `select.mjs` routes every line through its stops in order over
ordinary passenger track, lists the length and any special track, and writes nothing if a line fails.
Yard track is used only where `services.mjs` names it.

Track, stations: © OpenStreetMap contributors via Geofabrik, ODbL 1.0. Outlines: Natural Earth 1:50m,
public domain. Operator pages were used only to confirm facts.
