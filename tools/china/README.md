# China route tools

This Node 24 pipeline traces routes along OpenStreetMap track for all layers of the China map.
Edit the lines, stations and hand-drawn guides in `data/china/map.js`, not the generated `data/china/routes.js`.
The browser loads the map first, then `routes.js` registers the accepted `path` and `stops` overrides by
line name with `RailMaps.addRoutes`. It never asks OpenStreetMap for data.

1. `node tools/china/fetch.mjs [folder]` downloads track from Overpass to `downloads/china/tracks/` (git-ignored)
   by default. It starts with 2-degree grid boxes crossed by the guide segments, including their endpoints.
   After repeated non-fatal failures it splits a box into quarters and retries, down to 0.25 degrees by default.
   Rerun the command to resume from cached tiles, including partially completed subdivisions.
2. `node tools/china/build.mjs [folder]` traces each line (`routes.mjs`), writes `data/china/routes.js`
   and a report, `downloads/china/report.txt`, that lists every line as `osm` or `fallback` with the reason.
   It also runs the map checks on the map with the overrides applied and refuses to write `routes.js` if they fail.

`fetchAll` counts cached tiles and any `others` files toward the 400 MB default limit. It reuses cached subdivisions
even when `minSize` is raised. If an uncovered gap is smaller than `minSize` (default 0.25 degrees), the run stops;
resume with a smaller `minSize` rather than downloading overlapping tiles.

A line with no reliable match, more than 10% of the guide length filled by gaps or end connections,
or a named stop over 50 m from the matched track is left out of `routes.js` and keeps the hand-drawn
`points` of `data/china/map.js`. The build simplifies accepted paths with a 10 m tolerance and preserves
the original stop keys. A partial track download can produce more fallbacks; rebuild after resuming the fetch.
The output is deterministic: the same guides and tracks give the same file.
Run `node tests/check-data.mjs` to check the registered routes and translations.

Map data (c) OpenStreetMap contributors, available under the [ODbL](https://opendatacommons.org/licenses/odbl/).
