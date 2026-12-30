# 3D Railway Maps

Interactive 3D railway maps of nine places: Greater China (mainland China, Hong
Kong, Macau and Taiwan), Japan, the United States, Russia, Australia, Canada,
Germany, South Africa (preview) and India (preview). Choose a map from the
selector, or open one directly with the link in its section below.

**Live map: https://wilsonziweiwang.github.io/3d-railway/**

![The whole map with the layer controls](screenshots/overview.jpg)

More views of the China, Japan, United States and Russia maps are on the
[screenshots page](SCREENSHOTS.md).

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
approximate, hand-drawn routes. Open it directly with
[`?map=china`](https://wilsonziweiwang.github.io/3d-railway/?map=china).

## Japan

- Shinkansen, JR and private railways
- Metro, tram and light-rail systems
- Lines under construction

The map compares routes from Japan's Ministry of Land, Infrastructure,
Transport and Tourism with OpenStreetMap. Its Sources panel explains how each
route was chosen and lists the data credits. The map shows 559 operating or
suspended lines and 9,041 stations, as of 19 December 2026. Open it directly with
[`?map=japan`](https://wilsonziweiwang.github.io/3d-railway/?map=japan).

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

## Russia

The Russia map covers 22 main intercity corridors, seven metro networks and
selected suburban and tram routes. It shows 317 lines, including one section
under construction, and 4,144 operating stations, as of 29 December 2026. Other
passenger rail coverage varies, and Crimea and disputed areas are excluded. Known
gaps are listed in Sources on the map. Open it directly with
[`?map=russia`](https://wilsonziweiwang.github.io/3d-railway/?map=russia). See the
[coverage report](tools/russia/coverage.md) and [build instructions](tools/russia/README.md).

## Australia

- Intercity and regional trains, including the Ghan, Indian Pacific, Great
  Southern and Overland
- Suburban trains
- Sydney Metro, light rail and trams

The map shows scheduled public passenger services from state and territory
transport data and Geoscience Australia's rail data: 168 lines and 2,728 station
records, as of 29 December 2026. A station served by more than one operator can
have more than one record. Freight-only, closed, proposed, heritage and
sightseeing lines and replacement coaches are left out. This map has no key
figures. Open it directly with
[`?map=australia`](https://wilsonziweiwang.github.io/3d-railway/?map=australia). See the
[coverage and build notes](tools/australia/README.md).

## Canada

- VIA Rail and other intercity and remote trains, including the Canadian part of
  three Amtrak routes
- Commuter and airport rail
- Metros, light rail and streetcars of seven urban areas

The map is built from official timetable data and OpenStreetMap. It shows 65
passenger services and 1,198 stations and stops, as of 29 December 2026.
Freight-only track, replacement buses, excursion trains and lines that are
planned or suspended are left out. Open it directly with
[`?map=canada`](https://wilsonziweiwang.github.io/3d-railway/?map=canada). See the
[list of services and omissions](tools/canada/inventory.json) and
[build notes](tools/canada/README.md).

## Germany

- ICE and other long-distance trains
- Regional trains and S-Bahn
- U-Bahn, Stadtbahn and trams

The map draws the routes of the nationwide timetable of 26 December 2026
([GTFS.DE](https://www.gtfs.de/en/feeds/)), for services running until 25 January
2027. Tracks used only by freight are left out, and international trains stop at
the border. It shows 1,335 lines and 11,837 stations and stops. It draws between
97.6% and 100% of that timetable's service patterns in each type of train.
Coverage and the known gaps are in the Sources panel and in the
[build notes](tools/germany/README.md). Open it directly with
[`?map=germany`](https://wilsonziweiwang.github.io/3d-railway/?map=germany).

## South Africa preview

The Gautrain and PRASA's Metrorail commuter lines around Johannesburg, Pretoria,
Cape Town, Durban and East London: 32 lines and 272 stations, as of 29 December
2026. It shows passenger trains only, so its figures leave out most of the
national network. Lesotho is drawn and labelled as a separate country. It is a
preview because some running lines are not mapped yet. Open it directly with
[`?map=south-africa`](https://wilsonziweiwang.github.io/3d-railway/?map=south-africa). See the
[coverage report](tools/south-africa/coverage.md) and
[build instructions](tools/south-africa/README.md).

## India preview

Selected intercity, regional and suburban trains, metros and the Delhi–Meerut
rapid rail line: 102 lines and 1,349 stations, as of 29 December 2026. Coverage
is incomplete. Open it directly with
[`?map=india`](https://wilsonziweiwang.github.io/3d-railway/?map=india). See the
[coverage report](tools/india/coverage.md) and [build instructions](tools/india/README.md).

## Using the map

- Drag to orbit, scroll to zoom, right-drag to pan, double-click to centre.
- Switch layers and individual cities on or off, or pull the layers apart.
- Fly to a region, province, state or city to see its key figures, where the map
  has them.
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

To check the code and data, install [Node](https://nodejs.org/) (we use version
24) and run:

```sh
node --test
node tests/check-data.mjs
```

Some tests are skipped when their large source downloads are not present. The
data check warns about missing translations for Australia. To rebuild a map's
data, see the README in its folder under `tools/`. [CONTRIBUTING.md](CONTRIBUTING.md)
explains where everything is.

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

The maps of Russia, Australia, Canada, Germany, South Africa and India show
passenger services only. Their lengths and counts cannot be compared with
national railway totals, which include freight.

- **Russia:** Moscow–Makhachkala has two empty stretches where the train crosses
  Kazakhstan. Many networks are not fully mapped; see
  [the coverage report](tools/russia/coverage.md).
- **Australia:** about 2,400 names each have no Chinese or Japanese text and are
  shown in English.
- **Canada:** city and commuter station lists start from January 2025 timetables,
  corrected for later openings, so small changes may be missing. Where the two
  directions of a streetcar use different streets, one is drawn.
- **Germany:** coverage is measured against one timetable, not an independent
  list of lines. Some trams and one long-distance train, EC 97, have patterns
  that are not drawn in full, and services that do not run in those weeks are
  missing.
- **South Africa:** Gqeberha–Kariega, Durban–Crossmoor, Midway–Lenasia and
  Mitchellstraat station are missing. Most Metrorail stop lists come from
  unofficial mirrors of PRASA timetables, so later changes may be missing.
- **India:** 16 systems or corridors are partial and 20 are left out, including
  the Kolkata suburban railway. Train stops were compared with a public timetable
  site because the official timetable could not be opened. Boundaries show a
  de facto view and take no position on disputed borders.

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
map. All maps except Australia's use data from
[© OpenStreetMap contributors](https://www.openstreetmap.org/copyright),
available under the [Open Database Licence (ODbL)](https://opendatacommons.org/licenses/odbl/1-0/).
Other data and credits:

- **Japan:** Ministry of Land, Infrastructure, Transport and Tourism
  ([terms](tools/japan/README.md)).
- **United States:** Amtrak, the Bureau of Transportation Statistics, the Federal
  Railroad Administration and the U.S. Census Bureau, and Chinese and Japanese
  names from Wikidata; the terms of each are in
  [tools/us/README.md](tools/us/README.md#sources-and-terms).
- **Russia:** OpenStreetMap data via [Geofabrik](https://download.geofabrik.de/russia.html),
  and Natural Earth boundaries (public domain).
- **Australia:** Transport for NSW, Transport Victoria, Queensland Department of
  Transport and Main Roads and Translink, Adelaide Metro (Department for
  Infrastructure and Transport, South Australia), Transport Canberra, the WA
  Public Transport Authority and © Commonwealth of Australia (Geoscience
  Australia), under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/);
  coastline from Natural Earth. See [tools/australia/README.md](tools/australia/README.md#sources-and-terms).
- **Canada:** VIA Rail Canada and Statistics Canada, under the
  [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
- **Germany:** DELFI e.V. via GTFS.DE (CC BY 4.0), and Natural Earth state
  outlines.
- **South Africa:** OpenStreetMap data via
  [Geofabrik](https://download.geofabrik.de/africa/south-africa.html), and Natural
  Earth boundaries.
- **India:** Natural Earth boundaries.

## Contributing

Corrections and missing lines are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE) for the code. Third-party material, including three.js, the web
font and boundary data derived from Apache ECharts, keeps its own license.
OpenStreetMap data is licensed separately under the ODbL. The map data of the
United States, Russia, Canada, Germany, South Africa and India (`data/us/`,
`data/russia/`, `data/canada/`, `data/germany/`, `data/south-africa/` and
`data/india/`) is a database offered under the
[ODbL](https://opendatacommons.org/licenses/odbl/1-0/), not the MIT license, and
so is the Japan map database. Australia's source data is under CC BY 4.0.
