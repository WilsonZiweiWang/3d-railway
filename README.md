# 3D Railway Maps

Interactive 3D railway maps of twenty-three places: Greater China, Japan, the United States, Russia, Australia, Canada, Germany, France, Italy, South Africa, Mexico, Poland, Argentina, Kazakhstan, Spain, Sweden, Romania, Czechia, Brazil (preview), India (preview), Iran (preview), the United Kingdom (preview) and Turkey (preview).
Choose a map from the selector, or open one directly with the link in its section below.

**Live map: https://wilsonziweiwang.github.io/3d-railway/**

![The whole map with the layer controls](screenshots/overview.jpg)

More views of Greater China, Japan, the United States, Russia and France are on the
[screenshots page](SCREENSHOTS.md).

## Greater China

Mainland China, Hong Kong, Macau and Taiwan.

- High-speed rail corridors
- Intercity and suburban lines
- Fast and conventional lines shared with freight
- Lines under construction
- Metro and tram lines in 50 cities

The December 2026 map draws 633 lines, including 11 under construction.
Stations are positioned by hand. Across all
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

## France

- TGV, OUIGO and international high-speed trains
- Intercités and night trains
- Regional trains, RER, Transilien and Léman Express
- Metros and trams in 33 cities and areas

The map covers mainland France and Corsica only; overseas territories are not
covered. It draws the timetables of 29 December 2026 for services until 24
January 2027, on OpenStreetMap track: 706 lines and 4,935 stations and stops. Trains stop at
the border, and on both sides of Monaco. Paris and Lyon city lines have no open
timetable, so their stops come from OpenStreetMap and were compared with the
operators' or the city's data. Open it directly with
[`?map=france`](https://wilsonziweiwang.github.io/3d-railway/?map=france). See the
[coverage report](tools/france/coverage.md) and
[build notes](tools/france/README.md).

## Italy

- Frecciarossa, Italo and other high-speed trains
- Intercity trains
- Regional and suburban trains, including Sicily, Sardinia and the independent
  railways
- Metros, trams and people movers in 18 cities

The map follows the timetable that began on 13 December 2026: 361 lines and 3,934
stations and stops. It shows passenger trains only. In every region it draws at
least 98% of the stop patterns read from the official timetables. San Marino and
Vatican City are drawn and labelled as separate countries. Open it directly with
[`?map=italy`](https://wilsonziweiwang.github.io/3d-railway/?map=italy). See the
[coverage report](tools/italy/coverage.md) and
[build instructions](tools/italy/README.md).

## South Africa

The Gautrain and PRASA's Metrorail commuter lines around Johannesburg, Pretoria,
Cape Town, Durban, East London and Gqeberha: 34 lines and 289 stations, as of 29
December 2026. It shows passenger trains only, so its figures leave out most of the
national network. Lesotho is drawn and labelled as a separate country. The
stops on Gqeberha–Kariega are unconfirmed. Open it directly with
[`?map=south-africa`](https://wilsonziweiwang.github.io/3d-railway/?map=south-africa). See the
[coverage report](tools/south-africa/coverage.md) and
[build instructions](tools/south-africa/README.md).

## Mexico

- The Tren Maya and Chepe Regional
- El Insurgente, the Tren Suburbano and the Tren Felipe Ángeles airport line
- Every metro and light rail line of Mexico City, Guadalajara and Monterrey

The map shows 27 lines, 345 stations and 2,555.6 km of track, as of 29 December 2026. Tourist trains and
freight-only track are left out, and so is the Interoceanic railway, which had no
confirmed passenger service when checked. Open it directly with
[`?map=mexico`](https://wilsonziweiwang.github.io/3d-railway/?map=mexico). See the
[coverage report](tools/mexico/coverage.md) and
[build instructions](tools/mexico/README.md).

## Poland

- InterCity, TLK and night trains, and international trains as far as the border
- Regional trains of PolRegio and the voivodeships' own railways
- Suburban rail around Warsaw, Gdańsk, Kraków and Poznań, and the Warsaw metro
- Trams in 15 cities

The map shows 670 lines and 4,817 stations and stops, from timetables of 31 December
2026. Open it directly with
[`?map=poland`](https://wilsonziweiwang.github.io/3d-railway/?map=poland). See the
[coverage report](tools/poland/coverage.md) and
[build instructions](tools/poland/README.md).

## Argentina

- Long-distance trains to Mar del Plata, Rosario, Junín, Bragado and Bariloche
- The commuter lines of Buenos Aires, including the Tren de la Costa
- Regional trains in Chaco, Salta, Córdoba, Santiago del Estero and Posadas
- The Buenos Aires Subte and Premetro, and the Mendoza light rail

The map shows 49 services and 548 stations, as they ran on 31 December 2026. Open it
directly with
[`?map=argentina`](https://wilsonziweiwang.github.io/3d-railway/?map=argentina). See the
[coverage report](tools/argentina/coverage.md) and
[build instructions](tools/argentina/README.md).

## Kazakhstan

- Long-distance, regional and commuter trains across the country
- Trains to and from Russia, Kyrgyzstan, Uzbekistan and Tajikistan, as far as the
  last mapped station in Kazakhstan
- The Almaty Metro and the Astana light metro
- The trams of Pavlodar, Oskemen and Temirtau

The map shows 141 services and 798 stations, as they ran in late December 2026. Open it
directly with
[`?map=kazakhstan`](https://wilsonziweiwang.github.io/3d-railway/?map=kazakhstan). See the
[coverage report](tools/kazakhstan/coverage.md) and
[build instructions](tools/kazakhstan/README.md).

## Spain

- AVE, Avlo, Avant, OUIGO, iryo and TGV high-speed trains, and Intercity trains
- Regional trains on standard, Iberian and metre-gauge track
- Suburban rail in 16 areas, among them Madrid, Barcelona and Mallorca
- Metros in 8 cities and trams in 11 cities

The map shows 327 lines and 2,533 stations and stops, from timetables of 31 December
2026. Open it directly with
[`?map=spain`](https://wilsonziweiwang.github.io/3d-railway/?map=spain). See the
[coverage report](tools/spain/coverage.md) and
[build instructions](tools/spain/README.md).

## Sweden

- Long-distance trains of SJ, VR, Snälltåget, Tågab and Vy, and every regional network
- Commuter rail in Stockholm and Gothenburg
- The Stockholm metro, and trams in Stockholm, Gothenburg, Norrköping and Lund

The map shows 158 lines and 912 stations and stops, from the national timetable
published on 31 December 2026, for 11 January to 21 March 2027. Open it directly with
[`?map=sweden`](https://wilsonziweiwang.github.io/3d-railway/?map=sweden). See the
[coverage report](tools/sweden/coverage.md) and
[build instructions](tools/sweden/README.md).

## Romania

- Long-distance and regional trains of CFR Călători and the six private operators
- The Bucharest metro and the airport trains
- Trams in Bucharest, Arad, Brăila, Cluj-Napoca, Craiova, Galați, Iași, Oradea,
  Ploiești, Reșița and Timișoara

The map shows 319 lines and 2,216 stations and stops. The trains come from the national
timetable published on 20 December 2026, for 11 January to 11 December 2027; the metro and
trams come from OpenStreetMap. Open it directly with
[`?map=romania`](https://wilsonziweiwang.github.io/3d-railway/?map=romania). See the
[coverage report](tools/romania/coverage.md) and
[build instructions](tools/romania/README.md).

## Czechia

- Long-distance, regional and suburban trains of every operator, including the lines of
  Prague, Brno and Ostrava
- The Prague metro
- Trams in Prague, Brno, Ostrava, Plzeň, Olomouc, Liberec and Most

The map shows 502 lines and 3,314 stations and stops. The timetables were published on
2 January 2027: trains for 11 January to 11 December 2027, the metro and trams for
11 January to 31 March 2027. Open it directly with
[`?map=czechia`](https://wilsonziweiwang.github.io/3d-railway/?map=czechia). See the
[coverage report](tools/czechia/coverage.md) and
[build instructions](tools/czechia/README.md).

## Brazil preview

Metros, commuter trains, light rail and trams in Brazil's cities, and Vale's two
long-distance trains: 66 lines, 704 stations and 2,798.4 km of track, as of 29
December 2026. Most of Brazil's railway carries only freight and is left out, as are
tourist trains. Neighbouring countries are drawn and labelled separately. The
preview keeps seven stops at approximate positions and marks them with ≈.
Open it directly with
[`?map=brazil`](https://wilsonziweiwang.github.io/3d-railway/?map=brazil). See the
[coverage report](tools/brazil/coverage.md) and
[build instructions](tools/brazil/README.md).

## India preview

Selected intercity, regional and suburban trains, metros and the Delhi–Meerut
rapid rail line: 102 lines and 1,349 stations, as of 29 December 2026. Coverage
is incomplete. Open it directly with
[`?map=india`](https://wilsonziweiwang.github.io/3d-railway/?map=india). See the
[coverage report](tools/india/coverage.md) and [build instructions](tools/india/README.md).

## Iran preview

Intercity trains, the commuter trains of Tehran, local trains, and the metros of Tehran,
Mashhad, Karaj, Isfahan, Tabriz and Shiraz: 57 services, 407 stations and 9,902.1 km of
track, as of 31 December 2026. The intercity timetable names only the end stations, so
many stops come from ticket sites. Open it directly with
[`?map=iran`](https://wilsonziweiwang.github.io/3d-railway/?map=iran). See the
[coverage report](tools/iran/coverage.md) and
[build instructions](tools/iran/README.md).

## United Kingdom preview

- High Speed 1, intercity, sleeper and regional trains of all National Rail operators
- The Elizabeth line, London Overground and Merseyrail
- Metros in London, Glasgow and Newcastle, and trams in seven places
- NI Railways and the Enterprise in Northern Ireland

The map shows 422 lines and 3,281 stations and stops. It is a preview because its
National Rail trains come from OpenStreetMap, as of 31 December 2026, and have not been
checked against a timetable. Open it directly with
[`?map=united-kingdom`](https://wilsonziweiwang.github.io/3d-railway/?map=united-kingdom).
See the [coverage report](tools/united-kingdom/coverage.md) and
[build instructions](tools/united-kingdom/README.md).

## Turkey preview

- High-speed (YHT), long-distance and regional trains of TCDD Taşımacılık, with the line to Edirne opened in October 2026
- Marmaray, Başkentray, İZBAN, Gaziray, Adaray and AYBAN
- Metros in Istanbul, Ankara, İzmir, Bursa and Adana, and trams in eleven places

The map shows 106 lines and 1,364 stations and stops, as known on 1 January 2027. It is a
preview because the stops of its trains come from published lists, not from TCDD itself, and
most city lines come from OpenStreetMap; only İzmir's metro and trams come from timetables.
Open it directly with [`?map=turkey`](https://wilsonziweiwang.github.io/3d-railway/?map=turkey).
See the [coverage report](tools/turkey/coverage.md) and
[build instructions](tools/turkey/README.md).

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

The maps of Russia, Australia, Canada, Germany, France, Italy, South Africa,
Mexico, Poland, Argentina, Kazakhstan, Spain, Sweden, Romania, Czechia, Brazil, India, Iran, the United Kingdom and Turkey show passenger services only. Their
lengths and counts cannot be compared with national railway totals, which include
freight.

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
- **France:** services that do not run between 29 December 2026 and 24 January
  2027 are missing, except in Corsica, which follows its winter 2027 timetable.
  Where trains can take more than one track, the drawn one is likely but not
  confirmed. The stops of the Nice–Saint-André-les-Alpes railway are not confirmed
  by its operator.
- **Italy:** each line shows its usual stops, so single trains can skip some.
  Sections where buses replaced trains in December 2026 are left out, such as
  Ivrea–Aosta beyond Pont-Saint-Martin, and are listed in the Sources panel. The
  stops of Turin's trams and of Cuneo–Savigliano could not be checked on the
  operators' own pages.
- **South Africa:** the stops on Gqeberha–Kariega are unconfirmed, so the map
  shows every station on its track. Most Metrorail stop lists come from unofficial
  mirrors of PRASA timetables, so later changes may be missing.
- **Mexico:** the Tren Maya timetable names only the main stops, so the map shows
  every station on each line. Sufragio is placed at the rail yard of that name.
- **Poland:** long-distance trains and some regional trains have no line numbers, so
  their line names are this map's own. The trams of Wrocław, Częstochowa, Olsztyn and
  Grudziądz come from OpenStreetMap and were not checked against a timetable. Trains
  that do not run between 31 December 2026 and 27 January 2027 are missing.
- **Argentina:** lines that were suspended on 31 December 2026 and stations closed for
  works are left out. Fray Rossi in Chaco is missing because its position is not mapped.
  The Urquiza Line stations come from an unofficial timetable site.
- **Kazakhstan:** train stops come from one unofficial timetable site, because the
  railway's own sites could not be reached. About 185 small stops, mostly numbered halts,
  could not be placed and are missing. The map is
  empty where trains cross Russia near Sol-Iletsk and Kyrgyzstan near Maimak. See [the coverage report](tools/kazakhstan/coverage.md).
- **Spain:** the Canary Islands, Ceuta and Melilla are left out. High-speed, Intercity
  and regional trains have no line numbers, so their line names are this map's own.
  Lines where buses replace trains, such as Ronda–Algeciras and Xàtiva–Alcoi, are not
  drawn. The Madrid, Málaga and TMB metros and the Barcelona and Jaén trams come from
  OpenStreetMap. The iryo timetable is an unofficial compilation.
- **Sweden:** trains that do not run in those weeks are missing, and so are Inlandsbanan's,
  which the timetable lists without dates. Trains between Gothenburg and Stenungsund run again from mid-March
  2027. See [the coverage report](tools/sweden/coverage.md).
- **Romania:** trains added after 20 December 2026 are missing, as are Galați's tram line
  39B and some tram stops in Arad, Brăila and Oradea that OpenStreetMap does not have.
  See [the coverage report](tools/romania/coverage.md).
- **Czechia:** trains added after 2 January 2027, the cog tram in Ústí nad Labem and three
  late-night diversions in Prague are missing. Some trams in Prague and Most are shown on
  temporary routes. See [the coverage report](tools/czechia/coverage.md).
- **Brazil:** six stops on the Carajás railway may be several kilometres out, and
  Ara Ketu in Salvador is placed by track length, because no surveyed position was
  found. All seven are marked with ≈. Some sources are second-hand. See
  [the coverage report](tools/brazil/coverage.md).
- **India:** 16 systems or corridors are partial and 20 are left out, including
  the Kolkata suburban railway. Train stops were compared with a public timetable
  site because the official timetable could not be opened. Boundaries show a
  de facto view and take no position on disputed borders.
- **Iran:** the stops and tracks of intercity trains are likely, not confirmed, because the
  timetable names only the end stations. Tehran–Isfahan and Tehran–Rasht trains could not
  be confirmed and are left out, and seven small stops are missing. Sources disagree on
  which metro stations are open. See [the coverage report](tools/iran/coverage.md).
- **United Kingdom:** the timetable files of National Rail trains may not be republished,
  so those trains come from OpenStreetMap and may be out of date or incomplete, above all
  for changes of 13 December 2026. About sixty small stations were added by hand to a
  local train that passes them. Northern Ireland's timetable ended on 13 December 2026.
  No train is drawn through Whitehaven Tunnel, which has been shut since July 2025. See
  [the coverage report](tools/united-kingdom/coverage.md).
- **Turkey:** TCDD publishes no open timetable, so the stops of its trains were typed from
  published lists and no times were checked. Trains around Adana and Mersin and between
  İzmir and Söke are suspended and left out, as is the Van–Tehran train, which could not be
  confirmed. A few small halts could not be placed. See
  [the coverage report](tools/turkey/coverage.md).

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

- **Greater China:** manually positioned stations, OpenStreetMap route data and
  administrative outlines adapted from [Apache ECharts](https://echarts.apache.org/)
  (Apache License 2.0).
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
- **France:** SNCF Voyageurs and city operators' timetables under the ODbL and
  Licence Ouverte 1.0 and 2.0, each listed in the map's Sources panel; track from
  OpenStreetMap via [Geofabrik](https://download.geofabrik.de/europe/france.html);
  Natural Earth outlines of the neighbouring countries.
- **Italy:** OpenStreetMap data via
  [Geofabrik](https://download.geofabrik.de/europe/italy.html); timetable data of
  Trenord, Comune di Milano / AMAT and AMT Genova, adapted, under
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); and Natural Earth
  boundaries. See [tools/italy/README.md](tools/italy/README.md#sources-and-terms).
- **South Africa:** OpenStreetMap data via
  [Geofabrik](https://download.geofabrik.de/africa/south-africa.html), and Natural
  Earth boundaries.
- **Mexico:** OpenStreetMap data via
  [Geofabrik](https://download.geofabrik.de/north-america/mexico.html), and Natural
  Earth country outlines.
- **Poland:** timetables of PKP Polskie Linie Kolejowe, Koleje Mazowieckie and city
  operators, filtered and matched to track, partly from the GTFS files of
  [Mikołaj Kuranowski](https://mkuran.pl/gtfs/); each is listed with its terms in the
  map's Sources panel. Track from OpenStreetMap via
  [Geofabrik](https://download.geofabrik.de/europe/poland.html); Natural Earth
  outlines of the neighbouring countries.
- **Argentina:** OpenStreetMap data via
  [Geofabrik](https://download.geofabrik.de/south-america/argentina.html), and Natural
  Earth country outlines.
- **Kazakhstan:** OpenStreetMap data via
  [Geofabrik](https://download.geofabrik.de/asia/kazakhstan.html), and Natural Earth
  country outlines.
- **Spain:** timetables of Renfe Operadora ("Origen de los datos: Renfe Operadora"),
  Spain's National Access Point (powered by [MITRAMS](https://www.transportes.gob.es/))
  and local operators, filtered and matched to track; each is listed with its terms in
  the map's Sources panel. Track from OpenStreetMap via
  [Geofabrik](https://download.geofabrik.de/europe/spain.html); Natural Earth outlines
  of the neighbouring countries.
- **Sweden:** the national timetable
  [GTFS Sverige 2](https://www.trafiklab.se/api/gtfs-datasets/gtfs-sverige-2/) of
  Samtrafiken (CC0 1.0), filtered and matched to track; track from OpenStreetMap via
  [Geofabrik](https://download.geofabrik.de/europe/sweden.html); Natural Earth outlines
  of the neighbouring countries.
- **Romania:** the national train timetable of Informatică Feroviară
  ([OGL-ROU-1.0](https://data.gov.ro/base/images/logoinst/OGL-ROU-1.0.pdf)), as
  [converted to GTFS](https://gitlab.spline.de/spline/transitous/gov-ro-gtfs/) by Jonah
  Brüchert, filtered and matched to track; track, metro and trams from OpenStreetMap via
  [Geofabrik](https://download.geofabrik.de/europe/romania.html); Natural Earth outlines
  of the neighbouring countries.
- **Czechia:** timetables of CIS JŘ, the national timetable system, as
  [converted to GTFS](https://motis.obehy.cz/get-feeds/) by Oběhy (trains CC0 1.0; metro
  and trams [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), with data of
  [PID (ROPID)](https://pid.cz/o-systemu/opendata/) and IDS JMK (KORDIS JMK)), filtered
  and matched to track; track from OpenStreetMap via
  [Geofabrik](https://download.geofabrik.de/europe/czech-republic.html); Natural Earth
  outlines of the neighbouring countries.
- **Brazil:** OpenStreetMap data via
  [Geofabrik](https://download.geofabrik.de/south-america/brazil.html), and Natural
  Earth boundaries.
- **India:** Natural Earth boundaries.
- **Iran:** OpenStreetMap data via
  [Geofabrik](https://download.geofabrik.de/asia/iran.html), and Natural Earth country
  outlines.
- **United Kingdom:** timetables from the Department for Transport's
  [Bus Open Data Service](https://www.bus-data.dft.gov.uk/) (trams and metros) and
  Translink, filtered and matched to track. Contains public sector information licensed
  under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/).
  National Rail trains, Nottingham's trams and track from OpenStreetMap via
  [Geofabrik](https://download.geofabrik.de/europe/united-kingdom.html); Natural Earth
  outlines of the neighbouring countries.
- **Turkey:** timetables of İzmir Metro and İzmir Tramvay from the
  [İzmir open data portal](https://acikveri.bizizmir.com/) (CC BY 4.0), filtered and matched
  to track; track and other city lines from OpenStreetMap via
  [Geofabrik](https://download.geofabrik.de/europe/turkey.html); Natural Earth outlines of
  the neighbouring countries. Stops of trains were checked in the lists of
  [e-yasamrehberi.com](https://www.e-yasamrehberi.com/tren-saatleri/).

## Contributing

Corrections and missing lines are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE) for the code. Third-party material, including three.js, the web
font and boundary data derived from Apache ECharts, keeps its own license.
OpenStreetMap data is licensed separately under the ODbL. The map data of the
United States, Russia, Canada, Germany, France, Italy, South Africa, Mexico,
Poland, Argentina, Kazakhstan, Spain, Sweden, Romania, Czechia, Brazil, India, Iran, the United Kingdom and Turkey (`data/us/`, `data/russia/`, `data/canada/`,
`data/germany/`, `data/france/`, `data/italy/`, `data/south-africa/`, `data/mexico/`,
`data/poland/`, `data/argentina/`, `data/kazakhstan/`, `data/spain/`, `data/sweden/`, `data/romania/`, `data/czechia/`, `data/brazil/`, `data/india/`, `data/iran/`, `data/united-kingdom/` and `data/turkey/`) is a database offered under the
[ODbL](https://opendatacommons.org/licenses/odbl/1-0/), not the MIT license, and
so is the Japan map database. Australia's source data is under CC BY 4.0.
