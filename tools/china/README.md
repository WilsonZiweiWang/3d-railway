# China route tools

Offline pipeline that gives the China map's lines routes traced along OpenStreetMap track.
The browser never asks OpenStreetMap; it only loads the generated `data/china/routes.js`.

1. `node tools/china/fetch.mjs [folder]` downloads the track around every line's guide points from the Overpass server,
   in 2-degree boxes, to `downloads/china/tracks/` (git-ignored). Boxes already there are kept, so a stopped run can be started again.
2. `node tools/china/build.mjs [folder]` traces each line (`routes.mjs`), writes `data/china/routes.js`
   and a report, `downloads/china/report.txt`, that lists every line as `osm` or `fallback` with the reason.
   It also runs the map checks on the map with the overrides applied and refuses to write `routes.js` if they fail.

`fetchAll` counts cached tiles and any `others` files toward the 400 MB default limit. It reuses cached subdivisions
even when `minSize` is raised. If an uncovered gap is smaller than `minSize` (default 0.25 degrees), the run stops;
resume with a smaller `minSize` rather than downloading overlapping tiles.

A line whose OSM route has no track, has too much missing track, or misses a stop by over 50 m is left out of `routes.js`
and keeps the hand-drawn `points` of `data/china/map.js`. The output is deterministic: the same tracks give the same file.

Map data (c) OpenStreetMap contributors, available under the [ODbL](https://opendatacommons.org/licenses/odbl/).
