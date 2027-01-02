# Kazakhstan map

Generates `data/kazakhstan/` for the [Kazakhstan map](https://wilsonziweiwang.github.io/3d-railway/?map=kazakhstan).
What is on it and what is missing is in the [coverage report](coverage.md).

```sh
node tools/passenger/build.mjs kazakhstan
node --test tests/kazakhstan.test.mjs
```

The build needs no downloads. It reads:

- [lines.json](lines.json): every line, with its stops in order as OpenStreetMap IDs, train numbers and station names.
- [services.mjs](services.mjs): line names, city names, and what is left out and why.
- [sources.json](sources.json): dated evidence for each line, and the pinned map data.
- [adapter.mjs](adapter.mjs): text in three languages, areas, colours and labels.
- [selected.json](selected.json): the track each line uses, its stops and the country outlines.

## Choosing track again

Only needed after changing stops or moving to a newer snapshot. Python needs `osmium` and `shapely`.
Put the two files named in `sources.json` in `downloads/kazakhstan/`, the OpenStreetMap file inside
`osm/`, then run:

```sh
python tools/kazakhstan/extract.py
node tools/kazakhstan/select.mjs
```

`extract.py` refuses files that differ from the checksums in `sources.json`. It treats nine short ways at
passing loops as running line, because OpenStreetMap tags every track there as a siding or spur.
`select.mjs` routes every line through its stops in order over ordinary passenger track, lists the
length and any special track, and writes nothing if a line fails. Trains may turn back only at the
stations listed under `reverse` in `lines.json`, where the timetable gives a stop of 20 minutes or more.

## Station names

Names are the OpenStreetMap ones in Latin letters, transliterated from Kazakh or Russian. A halt known
only by its number is shown as "Siding 5" or "km 402".

## Borders

The outline includes Baikonur and leaves out islands. Neighbours share one colour with no lines between
them. Track outside the outline is left blank.

Track, stations: © OpenStreetMap contributors via Geofabrik, ODbL 1.0. Outlines: Natural Earth 1:10m,
public domain. Timetables were used only to confirm facts and are not republished here.
