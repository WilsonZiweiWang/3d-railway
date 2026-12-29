# Germany map data

The files in `data/germany/` are generated. Change the tables or code here, then
build them again; do not edit them by hand. The data is offered under the
[ODbL](https://opendatacommons.org/licenses/odbl/1-0/); the code is MIT.

## Download and build

```sh
node tools/germany/fetch.mjs
node tools/germany/build.mjs [output folder]
```

The first command gets the files in `sources.json` into `downloads/germany/`
(about 2 GB, 6 GB unpacked) and checks them against their SHA-256. The second
takes about a minute and a half. It writes `downloads/germany/report.json`
first, and the map (default `data/germany/`) only if every check passes. The
same sources always give the same bytes.

GTFS.DE serves only its newest feed at the timetable's address, so keep the
pinned file to repeat this build. To move to a newer feed, change the dates and
checksums in `sources.json`, and look at the report before publishing.

```sh
node --test tests/germany-*.test.mjs
node tests/check-data.mjs
```

## Sources

| Source | Used for | Terms |
| --- | --- | --- |
| DELFI e.V. via GTFS.DE, feed `latest-free-20261226` | Lines, trips, stops | CC BY 4.0 |
| OpenStreetMap via the shapes of that feed | Routes | ODbL 1.0 |
| OpenStreetMap relation 51477, 26 December 2026 | Cutting routes at the border | ODbL 1.0 |
| Natural Earth 5.1.1 | State outlines | Public domain |

## Coverage

A pattern is one line name in one category with one sequence of stations; both
directions count once. A pattern is eligible if it runs between 26 December 2026
and 25 January 2027 and has track in Germany. It counts as represented if its
whole part in Germany is drawn along the shape the feed gives for it. The build
publishes nothing unless each category reaches 95%, all 16 states have stations
and the map passes the validator of `js/maps.js`.

| Category | Eligible | Represented | Share | Lines |
| --- | ---: | ---: | ---: | ---: |
| Long-distance | 1,243 | 1,242 | 99.92% | 82 |
| Regional | 4,627 | 4,627 | 100% | 650 |
| S-Bahn | 1,770 | 1,770 | 100% | 157 |
| U-Bahn and Stadtbahn | 668 | 668 | 100% | 103 |
| Tram and light rail | 2,479 | 2,420 | 97.62% | 344 |

Coverage is against this timetable, not against all track. Germany was picked
from a ranking by total railway length, which counts freight lines.

The 60 patterns that are not represented are in `report.json`, each with its
reason:

- EC 97: a straight jump of 58 km in the shape, between Hoyerswerda and Horka.
- Gaps in the shape: trams in Cologne (1, 7, 9, 12, 13, 16, 18), Freiburg (1 to
  4 and SC), Frankfurt am Main (11), Leipzig (4), Dessau (3) and Heidelberg
  (RNV 28).
- Stops out of order along the shape: trams 51, 53 and 59 in Mainz.

Their other track is drawn; nothing is drawn across a gap.

## Left out

- Buses, ferries, the Wuppertal suspension railway, funiculars and airport
  people movers (route types 3, 4, 6 and 7).
- Buses filed as trams or trains: most "tram" lines of VAG Nuremberg, RNV 77 and
  685, Dresden 98B and a few others. `LEFT_OUT` in `gtfs.mjs` lists them.
- Excursion trains and car shuttle trains.
- Not in the timetable at all: the trams of Schöneiche (88) and Woltersdorf (87),
  and trains that do not run in these weeks.

## How it works

- The feed has only basic route types, so the category comes from the line's name
  and its operator (`classify` in `gtfs.mjs`). U-Bahn lines filed as trams, as in
  Nuremberg, move to U-Bahn. Other tunnel light rail stays where the feed puts it.
- Shapes are simplified OpenStreetMap track. A straight edge that leaves the track
  at a sharp angle, or is over 12 km long, marks missing track and is not drawn
  (`splitHops` in `align.mjs`).
- Routes are cut at the national border, which can leave several pieces. No
  station is invented there. A train that only passes through without a stop
  counts from 2 km of track.
- A stop must be within 300 m of its shape; the drawn stop sits on the line.
- Track within 30 m side by side is merged, once per layer (`tracks.mjs`).
- A station takes the name and position its trains use most, without platform
  notes. Entries with the same name within 400 m are one station.

## Spot checks

Pattern IDs are those in `report.json`. The stops were read against general
knowledge of each line, not against a second timetable.

| Check | Line | Pattern |
| --- | --- | --- |
| ICE | ICE 11, Berlin Gesundbrunnen – Munich, 15 stops | `b13895444577` |
| Regional branch | RB 85, Neustadt (Holstein) – Lübeck, 7 stops | `6b5747821091` |
| S-Bahn | Berlin S1, Wannsee – Schöneberg, 12 stops | `3727a9e0884f` |
| U-Bahn | Berlin U2, Ruhleben – Pankow, 28 stops | `2a0f1b6e67a7` |
| Tram | Berlin M10, Turmstraße – Warschauer Straße, 29 stops | `38f0be31175b` |
| Cross-border | Eurostar, cut at the border west of Aachen, to Cologne | `cb61b6aa072a` |
