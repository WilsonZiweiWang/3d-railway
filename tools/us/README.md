# United States map data

The files in `data/us/` are generated. Correct the source tables in
`tools/us/tables/`, then regenerate them; do not edit the generated files.
They are a database offered under the
[ODbL](https://opendatacommons.org/licenses/odbl/1-0/); the code is MIT.

## Download and build

```sh
node tools/us/fetch.mjs [downloads folder] [--no-osm] [--server URL]
node tools/us/build.mjs [downloads folder]
```

The first command gets all the files listed under
[Sources and terms](#sources-and-terms), so nothing has to be downloaded by
hand. For the whole download give it `--server`: the default server,
overpass-api.de, prohibits mass downloads. See
[Which Overpass server](#which-overpass-server) for the one that was used. On
Linux the `unzip` program must be installed, to unpack the state outlines. The
second command takes about five
minutes; it traces every line, checks the result, and writes `data/us/map.js`,
`zh.js` and `ja.js`, and `report.md` in the downloads folder. If it finds a
problem it lists all of them and writes no file.

`node tools/us/report.mjs [downloads folder]` traces the lines and writes only
the report. Afterwards run both checks of the repository:

```sh
node --test tests/*.test.mjs
node tests/check-data.mjs
```

`tests/us-map.test.mjs` checks the generated map against the tables and needs no
downloads. Two things only the build can tell: whether a correction still fits its
sources, and whether a break is bridged by a straight section. The build puts
points less than 2 km apart along long straight sections, so the generated map
shows no gap there; the build itself reports a section over 2 km that the other
source does not follow and `known.mjs` does not list.

### What the download does

`fetch.mjs` fetches whatever is missing into `downloads/us/` (git-ignored), keeps all
files there within 300 MB, and writes `tools/us/official.tsv`. A run that
stops can be started again and carries on. The OpenStreetMap part asks one box
at a time with pauses between, and takes hours: tracks first, then route
relations, of which only the stop and platform nodes are kept, and last the
member ways of the two Jacksonville Skyway relations, whose track is tagged
`disused:railway` and so is in no box. The boxes follow the official lines;
Las Vegas, whose monorail the federal data lacks, is added. `--no-osm` stops
before it; `--server` asks another Overpass interpreter than overpass-api.de.

The Wikidata labels, `wikidata.json`, come before the OpenStreetMap part. After
adding a `wikidata` id to a table, run `node tools/us/fetch.mjs --no-osm`: it asks
only for what is not there yet.

## How a route is chosen

A line is put on the mapped track nearest to its official route: Amtrak's shape
or the timetable shape of the National Transit Map. The few lines without one
follow their OpenStreetMap route relation. Each stretch between stations then
takes one source:

- Metro and tram lines generally follow OpenStreetMap.
- Other lines generally follow the federal rail network. They follow
  OpenStreetMap where that network lacks the track, stays more than 30 m away
  for over 500 m, is more than 100 m away somewhere, or leaves out a bend.
- Where the two are more than 100 m apart, `sources` in `tables/known.mjs` must
  say which is used and why.

The comparison shows where the sources disagree, not which one is right.

## Where to make corrections

| Correction | Table |
| --- | --- |
| Which official services make up a line, its name, layer and last US station | `tables/lines.mjs` |
| Services deliberately left out | `tables/left-out.mjs` |
| Wrong official shapes, spurs, breaks, the source of a stretch, and other places looked at by hand | `tables/known.mjs` |
| Station names and sizes, stop lists, stations to join or keep apart | `tables/stations.mjs` |
| Metro and tram systems, their cities, colours and cameras | `tables/systems.mjs` |
| Lines under construction and their mapped ways | `tables/building.mjs` |
| Extensions and suspensions that the sources lack | `tables/changes.mjs` |
| Sentences in the notes of lines | `tables/notes.mjs` |
| Operators, and Chinese and Japanese names | `tables/names.mjs` |
| State outlines left out, and where Alaska, Hawaii and Puerto Rico are drawn | `tables/outlines.mjs` |
| Headings, regions, key figures, the About and Sources texts, and credits | `tables/text.mjs` |

`official.tsv` lists the services of the federal data. The fetch writes it; every
service in it must be taken by a line or left out. Each entry of `known.mjs` and
`left-out.mjs` needs a reason and stays only while it is needed. Every date,
figure or hand-written sentence needs a link to its source.

## Sources and terms

Read on 22 December 2026. "Terms" quotes each source's own statement.

| Source | Where | Kept | Terms |
| --- | --- | --- | --- |
| BTS National Transit Map Routes (compiled 23 September 2026) | [data.gov record](https://catalog.data.gov/dataset/national-transit-map-routes), [FeatureServer](https://services.arcgis.com/xOi1kZaI0eWDREZv/arcgis/rest/services/NTAD_National_Transit_Map_Routes/FeatureServer/0) | Route types 0, 1, 2, 5, 7 and 12; one row per distinct shape | Licence: "Creative Commons Attribution 3.0 United States (CC-BY-3.0)"; credit: "Acknowledgment of the United States Department of Transportation (USDOT), Bureau of Transportation Statistics (BTS)" (and two agencies that run no rail). data.gov lists it as public domain. |
| BTS National Transit Map Stops (compiled 23 September 2026) | [data.gov record](https://catalog.data.gov/dataset/national-transit-map-stops), [FeatureServer](https://services.arcgis.com/xOi1kZaI0eWDREZv/arcgis/rest/services/NTAD_National_Transit_Map_Stops/FeatureServer/0) | Stops served by those route types, and their parent stations | As the routes. |
| BTS National Transit Map Agencies (compiled 23 September 2026) | [FeatureServer](https://services.arcgis.com/xOi1kZaI0eWDREZv/arcgis/rest/services/NTAD_National_Transit_Map_Agencies/FeatureServer/0) | The agencies of the routes and stops kept, for their names | As the routes; its `License` field gives 1,237 agencies as public domain and 2 (neither runs rail) as CC BY 3.0. |
| NTAD Amtrak Routes (updated 12 May 2026) | [data.gov record](https://catalog.data.gov/dataset/amtrak-routes), [FeatureServer](https://services.arcgis.com/xOi1kZaI0eWDREZv/arcgis/rest/services/NTAD_Amtrak_Routes/FeatureServer/0) | All | "a work of the United States government … not protected by any U.S. copyrights … available for unrestricted public use"; credit: "Acknowledgment of the Federal Railroad Administration (FRA), the National Railroad Passenger Corporation (Amtrak), and the Bureau of Transportation Statistics (BTS)". |
| NTAD Amtrak Stations (as of 8 October 2026) | [data.gov record](https://catalog.data.gov/dataset/amtrak-stations), [FeatureServer](https://services.arcgis.com/xOi1kZaI0eWDREZv/arcgis/rest/services/NTAD_Amtrak_Stations/FeatureServer/0) | Train stations (`StnType` TRAIN) | As the routes; credit: "Acknowledgment of the National Railroad Passenger Corporation (Amtrak), and the Bureau of Transportation Statistics (BTS)". |
| FRA North American Rail Network Lines (updated 19 October 2026) | [data.gov record](https://catalog.data.gov/dataset/north-american-rail-network-lines), [FeatureServer](https://services.arcgis.com/xOi1kZaI0eWDREZv/arcgis/rest/services/NTAD_North_American_Rail_Network_Lines/FeatureServer/0), [data dictionary](https://doi.org/10.21949/1528950) | `PASSNGR` A, B, C, D, E, I or R (not T tourist, nor the Canadian O and V), and `NET` not A, F, R, T or X (abandoned, ferry, removed, trail, out of service) | Public domain, as the Amtrak layers; credit: "Acknowledgment of the Federal Railroad Administration (FRA) and the Bureau of Transportation Statistics (BTS)". |
| Census Bureau cartographic boundary file, states, 1:500,000, 2024 | [cb_2024_us_state_500k.zip](https://www2.census.gov/geo/tiger/GENZ2024/shp/cb_2024_us_state_500k.zip) | `.shp`, `.dbf`, `.prj` | Use constraints in the file's metadata: "free to use in a product or publication, however acknowledgement must be given to the U.S. Census Bureau as the source"; also "should not be displayed at scales larger than 1:500,000". |
| OpenStreetMap tracks and route relations | Overpass API (server below) | Tracks as for Japan; route relations of trains, subways, light rail, trams, monorails and funiculars, with their stop and platform nodes | [ODbL](https://www.openstreetmap.org/copyright); credit: "© OpenStreetMap contributors". |
| Wikidata labels | [wbgetentities](https://www.wikidata.org/w/api.php) | English, Chinese and Japanese labels of listed ids | [CC0](https://www.wikidata.org/wiki/Wikidata:Licensing). |

## Which Overpass server

The US fetch is about 560 requests. On 22 December 2026 (US time) the public
servers on the
[OpenStreetMap wiki's list](https://wiki.openstreetmap.org/wiki/Overpass_API#Public_Overpass_API_instances)
that need no account were read for their usage policy:

- `overpass-api.de` (FOSSGIS, used for Japan): its
  [terms of use](https://www.fossgis.de/arbeitsgruppen/osm-server/nutzungsbedingungen/)
  say "Mass downloading of data is prohibited". It was also at capacity.
- `overpass.private.coffee`: its [terms](https://overpass.private.coffee/)
  allow use "in any project", ask users to "limit simultaneous requests", and
  ask for notice only of large operations ("sending over ten requests per
  second, or running more than ten requests at a time"). It answered every
  query with a server error, and its
  [status page](https://status.private.coffee/) showed an open incident
  ("Due to excessive load, our Overpass service can be slow to respond").
- VK Maps, `https://maps.vk.com/osm/tools/overpass/api/interpreter`: the
  policy it states on the wiki's list reads "Feel free to use our services in
  any project. There are currently no requests limitations"; its own page has
  no other terms. This one was used, one request at a time with pauses:

```sh
node tools/us/fetch.mjs --server https://maps.vk.com/osm/tools/overpass/api/interpreter
```

## Credits

The sources ask for credit, so the US map credits all of these:

- © OpenStreetMap contributors (linked to the copyright page);
- Amtrak (the National Railroad Passenger Corporation);
- the Bureau of Transportation Statistics (BTS), U.S. Department of
  Transportation;
- the Federal Railroad Administration (FRA), for the Amtrak Routes and the
  North American Rail Network;
- the U.S. Census Bureau, for the state outlines.

The Census Bureau's note on the outlines: they are meant for display at
1:500,000 and should not be shown at larger scales, nor used to measure areas
or perimeters ("Cartographic boundary files should not be used for geographic
analysis including area or perimeter calculation").
