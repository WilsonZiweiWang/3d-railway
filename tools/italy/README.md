# Italy passenger map

Open [the map](../../index.html?map=italy), or add `&lang=zh` or `&lang=ja`. Read
[coverage and exclusions](coverage.md) before using the figures.

## Rebuild the map

This needs Node 24, Python with osmium 4.4.0, pyshp 3.2.0 and shapely 2.0.6, and about 3 GB of disk
space. No accounts or keys are needed.

1. Download the files listed in [sources.json](sources.json) into the `downloads` folder, at the paths
   given there. Unzip each `feed.zip` in its own folder. Check each file's SHA-256 against that list.
   The addresses always serve the newest edition, so a later download has another value.
2. Run:

```sh
python tools/italy/extract.py downloads/italy/italy-latest.osm.pbf downloads/italy/ne_10m_admin_1_states_provinces.zip downloads/italy
node tools/italy/prepare.mjs
node tools/passenger/build.mjs italy
node --test tests/italy.test.mjs
node tests/check-data.mjs
```

The first command takes several minutes the first time, then about a minute. It keeps the filtered
extract as `downloads/italy/rail.osm.pbf`. Delete that file to use a newer extract. The build writes
`downloads/italy/report.json` and the three files in `data/italy`. The map becomes a preview if a
corridor, line or city system of the release list is missing.

## Change the map

| File | What it holds |
| --- | --- |
| [services.mjs](services.mjs) | Train lines, their stops, closed stations, other spellings of names, and how the feeds become lines |
| [urban.mjs](urban.mjs) | Metro and tram lines without a reusable feed |
| [coverage.mjs](coverage.mjs) | The release list, and the sections left out |
| [stations.mjs](stations.mjs) | How a stop name finds its station in OpenStreetMap |
| [text.mjs](text.mjs) | Names of regions, cities and systems in three languages, and the text of the panels |
| [graph.mjs](graph.mjs) | Finding the way over OpenStreetMap track |

A route is a list of stops. The notation is explained at the top of `services.mjs`. `...` stands for
every open station beside the track, so a station that opens or closes in OpenStreetMap changes the
line. `prepare.mjs` reports a stop without track or a gap. It never joins track that OpenStreetMap
does not join.

## Compare with the timetables

This step is optional. It needs `pdftotext` and the timetable PDFs of the
[regional editions](https://www.trenitalia.com/it/informazioni/orari-regionali-digitali.html) and the
[national timetable](https://www.trenitalia.com/it/informazioni/orario-ferroviario.html).

1. Save the PDFs in one folder, under their own names and `frecce.pdf` for Le Frecce.
2. Run `pdftotext -layout -enc UTF-8 NAME.pdf NAME.pdf.txt` for each.
3. Run `python tools/italy/audit.py FOLDER downloads/italy/timetables.json`, then
   `node tools/italy/check.mjs`.

It prints how many of each region's stop patterns the map draws, and writes the rest to
`downloads/italy/coverage.json`. The timetables have no open licence. They are read only to check the
map. Do not commit them or anything extracted from them.

## Sources and terms

The derived map data is available under the
[Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/), separate from the
software license. Credit:

- [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) via
  [Geofabrik](https://download.geofabrik.de/europe/italy.html).
- Timetable data under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), adapted: matched to
  OpenStreetMap track and reduced to typical stop patterns.
  - [Trenord](https://www.dati.lombardia.it/Mobilit-e-trasporti/Orario-Ferroviario-Regionale-Gtfs/3z4k-mxz9)
  - [Comune di Milano / AMAT](https://dati.comune.milano.it/dataset/ds929-orari-del-trasporto-pubblico-locale-nel-comune-di-milano-in-formato-gtfs)
  - [AMT Genova](https://dati.comune.genova.it/dataset/amt-trasporto-pubblico-nel-comune-di-genova)
- [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) shapes, public domain.

Not used in the map, because the publisher's page gives another licence or none that could be
confirmed: Trenitalia's NeTEx file and the feeds of Rome, Palermo, Tuscany, Trentino, ARST, Liguria and
Trenitalia in Sardinia. Some of them were read to check the hand-written lines.
