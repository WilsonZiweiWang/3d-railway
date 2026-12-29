# 3D Railway Maps

Interactive 3D railway maps of Greater China (mainland China, Hong Kong, Macau
and Taiwan), Japan, the United States, Russia, India (preview), Canada, Germany,
South Africa (preview) and Australia. Choose a map from the selector.

**Live map: https://wilsonziweiwang.github.io/3d-railway/**

![The whole map with the layer controls](screenshots/overview.jpg)

More views of each map are on the [screenshots page](SCREENSHOTS.md).

## China

- High-speed rail corridors
- Intercity and suburban lines
- Fast and conventional lines shared with freight
- Lines under construction
- Metro and tram lines in 50 cities

Network as of December 2026. Stations are positioned by hand. Across all
layers, lines that reliably match OpenStreetMap track use simplified routes
generated [offline](tools/china/README.md). The browser loads these from
`data/china/routes.js` after `data/china/map.js`. Other lines keep their
approximate, hand-drawn routes.

## Japan

- Shinkansen, JR and private railways
- Metro, tram and light-rail systems
- Lines under construction

The map compares routes from Japan's Ministry of Land, Infrastructure,
Transport and Tourism with OpenStreetMap. Its Sources panel explains how each
route was chosen and lists the data credits. The map shows 559 operating or
suspended lines and 9,041 stations, as of 19 December 2026.

## United States

- The Acela, Amtrak and other intercity trains
- Commuter and regional rail
- Metros, light rail, streetcars, monorails, cable cars, inclines and city people movers
- Lines under construction

The map compares federal data (the National Transit Map, Amtrak Routes and the
North American Rail Network) with OpenStreetMap, and shows public passenger
services that run all year. Freight, heritage, tourist and seasonal lines, and
people movers inside airports, are left out. It shows 345 open or suspended
lines and 4,986 stations, as of 22 December 2026. Alaska, Hawaii and Puerto
Rico are drawn in frames beside the mainland. The map is made
[offline](tools/us/README.md) from the downloads and hand-kept tables. Open it
directly with [`?map=us`](https://wilsonziweiwang.github.io/3d-railway/?map=us).

## Germany

- ICE and other long-distance trains
- Regional trains and S-Bahn
- U-Bahn, Stadtbahn and trams

The map draws the routes of the nationwide timetable of 26 December 2026
([GTFS.DE](https://www.gtfs.de/en/feeds/)), for services running until 25 January
2027. Tracks used only by freight are left out, and international trains stop at
the border. It shows 1,335 lines and 11,837 stations and stops. Coverage of each
type of train and the known gaps are in the Sources panel and in the
[build notes](tools/germany/README.md).

## Russia

The Russia map covers 22 main intercity corridors, seven metro networks and
selected suburban and tram routes. Other passenger rail coverage varies. Known
gaps are listed in Sources on the map. Open it directly with
[`?map=russia`](https://wilsonziweiwang.github.io/3d-railway/?map=russia). See the
[coverage report](tools/russia/coverage.md) and [build instructions](tools/russia/README.md).

## South Africa preview

Open [South Africa](index.html?map=south-africa) for the Gautrain and PRASA's
Metrorail commuter lines around Johannesburg, Pretoria, Cape Town, Durban and
East London. It shows passenger trains only, so its figures leave out most of the
national network. Three running lines are not mapped yet. See the
[coverage report](tools/south-africa/coverage.md) and
[build instructions](tools/south-africa/README.md).

## India preview

Open [India](index.html?map=india) for selected intercity and suburban trains,
metros and the Delhi–Meerut rapid rail line. Coverage is incomplete. See the
[coverage report](tools/india/coverage.md) and [build instructions](tools/india/README.md).

## Using the map

- Drag to orbit, scroll to zoom, right-drag to pan, double-click to centre.
- Switch layers and individual cities on or off, or pull the layers apart.
- Fly to a region, province, state or city to see its key figures.
- Pick a line from the list to find it on the map.
- Change the language at the top right: English, 中文 (Chinese) or 日本語 (Japanese).

## Running it locally

There is no build step. Keep the whole folder together, because `index.html`
loads the files in `js/`, `lang/` and `data/`. Then open `index.html` in a
browser, or serve the folder:

```sh
python -m http.server 8000
```

Then visit http://localhost:8000. An internet connection is needed because the
page loads [three.js](https://threejs.org/) and a web font from public CDNs.

## Accuracy

These are schematic maps, not survey maps. Station positions and routes are
approximate. China's province and region boundaries are simplified from
[Apache ECharts](https://echarts.apache.org/) map data and are not authoritative,
especially along disputed borders. Japan's routes are compared with track data
from the Ministry of Land, Infrastructure, Transport and Tourism and
OpenStreetMap; when the sources disagree, the route-selection method cannot
establish which one is right. Japan's administrative outlines are simplified,
and disputed islands are not shown. Japan's displayed route lengths are
measured from the drawn geometry, not official operating distances; shared
track is generally drawn once. Japanese and Chinese text has not been
reviewed by native speakers.

For the United States:

- Routes come from federal data or OpenStreetMap, whichever the
  [rules](tools/us/README.md#how-a-route-is-chosen) pick for each stretch. The
  comparison shows where the two disagree, not which one is right, least of all
  in tunnels.
- Not settled, because the sources do not say: which side of a triangle of track
  the Metrolink Ventura County Line takes at East Ventura; the exact route of the
  Los Angeles B Line in its tunnel near Hollywood/Highland; and the track of the
  Sunset Limited and Texas Eagle at Pomona, where the two sources are up to
  0.6 km apart.
- Known small faults, mostly under 100 m: short kinks at some junctions, such as
  North Philadelphia, Jamaica and Springfield; a corner at Selma on the
  Floridian; a gap of 18 m on the Oklahoma City Downtown Loop; and about 0.1 km
  of the Crescent missing near North Philadelphia.
- The station lists of some lines are not exact. Where no list ties stations to
  a line, every station of the operator beside its track counts, though not
  every train may stop there. Some lists include stations of rare trips, and the
  Long Island Rail Road branches do not all list the trunk stations they share.
  The two sources have Windsor Locks 2.2 km apart; the map uses Amtrak's spot.
- A note that lines share track can also mean separate tracks side by side,
  since those are drawn as one.
- Lines under construction are drawn as far as OpenStreetMap has them, so some
  start a little way from the open line. Projects without a route there, such as
  Brightline West, are missing.
- Lengths are measured from the drawn routes, not official distances. In some
  30 short places one layer draws shared track twice, and where the two tracks of
  a line run apart, both can be drawn; both then count twice. State outlines are
  simplified.
- The whole map, its regions and 24 cities have been looked at on the
  finished map, but not every line.

The sources for each map are listed under **Sources** at the bottom of that
map. All maps use data from [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright),
available under the [Open Database Licence (ODbL)](https://opendatacommons.org/licenses/odbl/1-0/).
The United States map also uses data from Amtrak, the Bureau of Transportation
Statistics, the Federal Railroad Administration and the U.S. Census Bureau, and
Chinese and Japanese names from Wikidata; the terms of each are in
[tools/us/README.md](tools/us/README.md#sources-and-terms).

## Contributing

Corrections and missing lines are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE) for the code. Third-party material, including three.js, the web
font and boundary data derived from Apache ECharts, keeps its own license.
OpenStreetMap data for all three maps is licensed separately under the ODbL. The
generated files of the United States map, `data/us/*.js`, are a database offered
under the [ODbL](https://opendatacommons.org/licenses/odbl/1-0/), not the MIT
license.
