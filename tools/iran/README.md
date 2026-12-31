# Iran map

Generates `data/iran/` for the [Iran map](https://wilsonziweiwang.github.io/3d-railway/?map=iran).
What is on it and what is missing is in the [coverage report](coverage.md).

```sh
node tools/passenger/build.mjs iran
node --test tests/iran.test.mjs
```

The build needs no downloads. It reads:

- [services.mjs](services.mjs): lines, ordered stops with their OpenStreetMap IDs, and what is left out and why.
- [sources.json](sources.json): dated evidence for each line, and the pinned map data.
- [adapter.mjs](adapter.mjs): text in three languages, areas, colours and labels.
- [selected.json](selected.json): the track each line uses, its stops and the country outlines.

## Choosing track again

Only needed after changing stops or moving to a newer snapshot. Python needs `osmium` and `shapely`.
Put the two files named in `sources.json` in `downloads/iran/`, the OpenStreetMap file inside
`osm/`, then run:

```sh
python tools/iran/extract.py
node tools/iran/select.mjs
```

`extract.py` refuses files that differ from the checksums in `sources.json`. It treats two short bridges
on the Mianeh – Ardabil line as open, because OpenStreetMap still tags them as construction.
`select.mjs` routes every line through its stops in order over ordinary passenger track, lists the
length and any special track, and writes nothing if a line fails.

## Borders

The outline is mainland Iran, without the islands of the Persian Gulf. Neighbours share one colour with
no lines between them. The train to Van is drawn as far as Razi, the border station.

Track, stations: © OpenStreetMap contributors via Geofabrik, ODbL 1.0. Outlines: Natural Earth 1:10m,
public domain. Timetables were used only to confirm facts and are not republished here.
