# Japan map data

The files in `data/japan/` are generated. Correct the source tables in
`tools/japan/tables/`, then regenerate them; do not edit the generated files.

## Download and build

1. Download `N02-25_GML.zip` (the 2025 railway data) from the
   [MLIT N02 page](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2025.html)
   into `downloads/japan/`.
2. Run:

   ```sh
   node tools/japan/fetch.mjs
   node tools/japan/build.mjs
   ```

   Both commands accept an optional downloads folder as their first argument.
   The fetch command unpacks the ministry data and obtains prefecture outlines,
   OpenStreetMap track geometry and station names. The build command validates
   the data and writes the generated map, Japanese and Chinese text, and report.
   It does not write the generated files when validation fails.

After changing `tables/lines.mjs` or `tables/left-out.mjs`, run
`node tools/japan/counts.mjs [downloads folder]` before building to update
`line-stations.tsv`.

## Where to make corrections

| Correction | Source table |
| --- | --- |
| Which official railway lines are shown, line names, classes, and shared track | `tables/lines.mjs` |
| Lines and stations deliberately left out | `tables/left-out.mjs` |
| Known route breaks, spurs, endpoints, and stations away from the mapped land | `tables/known.mjs` |
| New or renamed stations and opening dates | `tables/openings.mjs` |
| Station ranks and hand-corrected English names | `tables/stations.mjs` |
| Japanese-to-Chinese characters and station-name exceptions | `tables/zh.mjs` |
| Metro and tram systems, names, colours, and camera positions | `tables/systems.mjs` |
| Prefecture names and disputed islands left out | `tables/outlines.mjs` |
| Lines under construction and their mapped ways | `tables/building.mjs` |
| Service changes and their sources | `tables/changes.mjs` |
| Per-line notes | `tables/notes.mjs` |
| Map headings, key figures, explanatory text, and credits | `tables/text.mjs` |

`tables/known.mjs` and `tables/left-out.mjs` are exceptions, not general
correction lists: each entry needs a reason and should remain only while it is
needed. Sources for dates, service changes, and non-computed figures belong
with the relevant table entry.

## Data sources and licences

- MLIT's N02 railway sections and station platforms: CC BY 4.0, with credit to
  the Ministry of Land, Infrastructure, Transport and Tourism (MLIT, Kokudo
  Suuchi Joho).
- OpenStreetMap track geometry and station names: ODbL, credited to
  OpenStreetMap contributors.
- Prefecture outlines: `smartnews-smri/japan-topography`, with the ministry
  credit required by its source.

The generated map's Sources panel includes the applicable credits and links.
