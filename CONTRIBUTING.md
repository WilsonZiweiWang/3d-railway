# Contributing

Thanks for helping to keep the map accurate.

## Reporting a problem

Open an issue with the line or station, what is wrong, and a link to a source
that shows the correct information.

## Where things live

| Folder or file | What it holds |
| --- | --- |
| `index.html` | The page and the drawing code. Only the description for search engines and link previews names the maps. |
| `js/maps.js` | The list of maps and the list of languages, and small helpers. |
| `data/<map>/map.js` | One map: its places, lines, figures and English text. |
| `data/<map>/<language>.js` | The text of that map in one language, for example `data/china/zh.js`. |
| `lang/<language>.js` | Text shared by all maps (buttons, layer names, map names) and number rules for one language. |
| `tools/china/` | [Offline tools](tools/china/README.md) that generate `data/china/routes.js` from the China map and OpenStreetMap track data. |
| `tools/japan/` | Japan's source tables and generator. Japan's files in `data/japan/` are generated; edit the source tables instead. |
| `tools/us/` | The United States' [tables and generator](tools/us/README.md). The files in `data/us/` are generated; edit the tables instead. |
| `tools/russia/`, `tools/australia/`, `tools/canada/`, `tools/germany/`, `tools/france/`, `tools/italy/`, `tools/south-africa/`, `tools/mexico/`, `tools/poland/`, `tools/argentina/`, `tools/kazakhstan/`, `tools/spain/`, `tools/sweden/`, `tools/romania/`, `tools/czechia/`, `tools/brazil/`, `tools/india/`, `tools/iran/`, `tools/united-kingdom/`, `tools/turkey/` | Tables and generators for these maps. Their files in `data/` are generated; edit the sources in `tools/` instead. |
| `tools/passenger/`, `tools/routes/`, `tools/timetable/` | Code shared by the generators. `tools/timetable/` holds the steps for maps made from GTFS timetables, such as Poland's. |
| `tests/` | Checks for the files above. |

For China, edit `data/china/map.js` and its translations, not `routes.js`.
After changing a line name, guide points or station positions, rebuild the
routes with `node tools/china/build.mjs` using the downloaded tracks. Review
`downloads/china/report.txt` for matches and fallback reasons. Keep the
OpenStreetMap contributor credit and ODbL link in the Sources panel of every map
and language.

For Japan, edit the relevant source table in `tools/japan/tables/` and
regenerate the map; do not edit its generated files. You do not need to touch
`index.html` for a data correction.

For the United States, do the same with `tools/us/tables/`:
[tools/us/README.md](tools/us/README.md) says which table to edit for which
correction. A rebuild needs the downloads. Without them, correct the table and
say in the pull request that the map still has to be rebuilt.

For these maps, change the tables or code in `tools/<map>/` and rebuild using
the relevant instructions: [Russia](tools/russia/README.md),
[Australia](tools/australia/README.md), [Canada](tools/canada/README.md),
[Germany](tools/germany/README.md), [France](tools/france/README.md),
[Italy](tools/italy/README.md), [South Africa](tools/south-africa/README.md),
[Mexico](tools/mexico/README.md), [Poland](tools/poland/README.md), [Argentina](tools/argentina/README.md), [Kazakhstan](tools/kazakhstan/README.md), [Spain](tools/spain/README.md), [Sweden](tools/sweden/README.md), [Romania](tools/romania/README.md), [Czechia](tools/czechia/README.md), [Brazil](tools/brazil/README.md), [India](tools/india/README.md), [Iran](tools/iran/README.md), the [United Kingdom](tools/united-kingdom/README.md) and [Turkey](tools/turkey/README.md).

## Changing a map

Open `data/<map>/map.js`. The file has one record. These are its fields:

| Field | What it holds |
| --- | --- |
| `id` | The map's id. It must match its entry in `js/maps.js`. |
| `title`, `subtitle`, `asOf` | The heading text, in English. |
| `view` | Where the map is centred, its scale, and the start and "whole map" cameras. |
| `regions` | The quick buttons under "Fly to". |
| `areas` | `label` and `aria` (the first entry of the area list, and its name for screen readers), and `list`: each area's name, box and outlines. |
| `land`, `borders` | Outlines of the land and of the borders. |
| `places` | Cities and stations: `key: [longitude, latitude, name, rank]`. Rank 0 is a main city, 1 another city, 2 a main station, 3 a small station. Ranks 2 and 3 are labelled only when zoomed in. |
| `systems` | Metro systems: `key: { city, name, color, at, distance }`. |
| `lines` | The lines (see below). |
| `figures` | Key figures shown when you fly to a place (see below). |
| `outlineUnit` | Optional. The steps of the outlines, see below. |
| `tracks` | Optional. Track that several lines of one layer share, each encoded like a `path` and drawn once. |
| `insets` | Optional. Frames for areas drawn away from their true place: `{ name, box: [west, south, east, north] }`, the box as drawn. |
| `stationNames` | Optional. `'en'` if station names stay in English in every language. |
| `layers` | Optional. This map's own names for the `icr` and `cr` layers: `{ name, kind }`, `kind` being what one line of it is called. |
| `footer` | Optional. Credits always shown under the map (HTML). |
| `about`, `sources` | The text of the "About this map" and "Sources" dialogs (HTML). |

The comments in `data/china/map.js` explain each field, so it is a good example
to copy.

`land`, `borders` and the `outlines` of an area are strings of whole numbers,
in steps of `1 / outlineUnit` degree: longitude, latitude, each from the point
before. China uses the default `outlineUnit` of 100; Japan uses 10000 and the
United States 1000. (`path`,
below, uses 0.00001-degree steps.)

### Lines

A line is one object in `lines`. This is a line that uses `points`:

```js
{ type: 'hsr', name: 'Example HSR', note: 'Opened 2026.', points: ['gz', [113.3, 23.0], 'sz'] }
```

- `name` must be different for every line, except that lines of two different
  systems may both be called, say, Red Line.
- `type` is `hsr` (high-speed), `icr` (intercity and suburban), `cr` (fast and
  conventional), `uc` (under construction) or the key of a metro system from
  `systems`.
- `sub` is required for two types, unless the map names that layer in `layers`. For `icr`: `'i'` (intercity) or `'s'`
  (suburban). For `cr`: `'f'` (fast) or `'c'` (conventional).
- `points` is a list of place keys from `places` and `[longitude, latitude]`
  pairs. The map joins them with a smooth curve.
- A line can have `path` and `stops` instead of `points`, never both. `path` is
  for exact routes: the corners stay sharp. It is a string of whole numbers
  separated by commas, in pairs: longitude, then latitude, in steps of 0.00001
  degree. The first pair is the starting point. Each later pair is the change
  from the point before. For example, a path that starts at 139.7671, 35.6812
  starts with `13976710,3568120`. `stops` is the list of place keys of the
  stations where the line stops. China's hand-drawn `points` guide the offline
  match and remain the fallback. The map's `routeFile` runs after `map.js`
  and calls `RailMaps.addRoutes('china', overrides)` to replace `points` with
  `path` and `stops` by line name, keeping the same place keys in order.
- A `path` can also be a list of pieces. A whole number in that list is the
  number of a track in `tracks`, counted from 0, so that lines of one layer
  share one drawing. Lines of different layers each have their own copy.
- A stop is a place key, or `[key, longitude, latitude]` where the line stops
  away from the spot of the place.
- `loop: true` joins the last point to the first for a single-piece line; it
  is ignored for a line with multiple path pieces. `thin: true` draws a thinner
  line. Leave them out if you do not need them.
- A line with `type: 'uc'` needs `building: { color, kind, short, becomes }`:
  a colour such as `'#22d3ee'`, what is being built, the short name on the map,
  and the type it will have when it opens (`hsr`, `icr`, `cr` or `met`).
- A note that mentions 2025 or 2026 gives the line a "new" tag in the list.
  The English text is what is checked. `recent: true` or `false` decides it
  instead, where a line has it.

### Key figures

`figures` has a list of rows for each place. The key is `all` (the whole map), a
region's `id`, `p-<area name>` or `c-<system key>`. A row is
`[value, colour, text]`. The colour is `pink`, `sky` or the key of a metro system:

```js
'c-gz': [['~780 km', 'gz', 'Guangzhou Metro, 19 lines']]
```

## Translations

A map's text file has these tables: `places`, `placeKeys`, `lines`, `notes`,
`areas`, `systems`, `figures`, `short` (the short names of unfinished lines) and
`ui` (headings, region names and other labels). It also has the HTML of the two
dialogs, `about` and `sources`.

Every table is keyed by the English text, except `placeKeys`. That one is keyed by
the place's key in `places`, for two places that have the same English name but
different names in your language.

For example, in `data/china/zh.js` the line `'Guangzhou': '广州'` means: wherever
the map shows "Guangzhou", show "广州". Text with no entry is shown in English.

The English text is in `index.html` (buttons and labels) and in each `map.js`.
**If you change it, change the same text (the key) in every language file too.**
If you do not, that text is shown in English until someone fixes it.

`node tests/check-data.mjs` prints a warning for each text in a `map.js` that has
no translation, and for shared text that one `lang/<language>.js` has and another
does not. It does not read the text in `index.html`.

The Japanese map text was machine-generated and has not been checked by a
native speaker. Corrections are very welcome; please open an issue or a pull
request. For Japan and the United States, correct the source tables rather than
the files in `data/japan/` and `data/us/`.

## Adding a map

1. Make a folder `data/<map>/` and put a `map.js` in it. It calls
   `RailMaps.add({ id: '<map>', ... })` with the fields above. Copy
   `data/china/map.js` as a start.
2. Add an entry to `RailMaps.maps` in `js/maps.js`:
   `{ id: '<map>', name: '<English name>', folder: 'data/<map>', languages: [...] }`.
   `languages` lists the languages that have a text file in the folder. Use an
   empty list if there are none. Do not list English: it is in `map.js`.
   The first map in `RailMaps.maps` is the one the page opens with.
3. Add the map's English name as a key to `ui` in each `lang/<language>.js`, so
   the map list can show it in that language.
4. Add the map's name to the description texts in `index.html`: the `<title>` and
   `<meta>` tags at the top, and the `<noscript>` text.
5. Open `index.html?map=<id>` in a browser to see the new map.
6. Run the checks below.

A new map should come with the main language of its country. For example, a map
of Japan needs `data/japan/ja.js`, and `ja` in its `languages` list. If that
language is English, you do not need anything more. If it is not in
`RailMaps.languages` yet, follow "Adding a language" too.

## Adding a language

1. Make `lang/<id>.js`. It calls `RailMaps.addLanguage('<id>', { ... })` with the
   page language tag (`html`), the sorting locale (`locale`), the `value`,
   `lineCount` and `systemCount` functions, and the shared `ui` text. `systemCount`
   gets the number of systems and the number of cities they are in, for a
   language that counts cities. Copy `lang/zh.js` as a start.
2. For each map that you translate, make `data/<map>/<id>.js` with
   `RailMaps.addText('<map>', '<id>', { ... })`. Copy the map's file in
   another language as a start, for example `data/china/zh.js`. Then add the id to
   that map's `languages` list in `js/maps.js`.
3. Add `{ id: '<id>', name: '<name in that language>' }` to `RailMaps.languages`
   in `js/maps.js`. This is the text the "Language" drop-down shows. Keep English
   first: it is used when the visitor's own language is not in the list.
4. Run the checks below.

If a map has no file for a language, the buttons and labels from `lang/<id>.js`
are still translated, but the map's own text is shown in English.

## Checks

The checks need [Node](https://nodejs.org/). We use version 24; older versions are
not tested. You do not need Node just to look at the map.

```sh
node --test tests/*.test.mjs
node tests/check-data.mjs
```

The first runs all tests and must show `fail 0`. The second reads every map and
language file and reports missing or wrong values, broken lines, missing files
and missing translations. It must end with `no errors`; warnings are allowed.
To regenerate Japan after changing its source tables, run
`node tools/japan/build.mjs [downloads folder]` and then rerun both checks.
After changing `tools/japan/tables/lines.mjs` or `left-out.mjs`, first run
`node tools/japan/counts.mjs [downloads folder]` to update station counts.
See [tools/japan/README.md](tools/japan/README.md) for the required downloads.
To regenerate the United States, run `node tools/us/build.mjs [downloads folder]`
and then both checks; see [tools/us/README.md](tools/us/README.md).

## Pull requests

1. Keep each pull request to one topic.
2. Link a source for every new or changed line, date or figure.
3. Run `node --test tests/*.test.mjs` and `node tests/check-data.mjs`. Both must
   pass, as described above. If there are warnings, list the missing
   translations in the pull request.
4. Open `index.html` in a browser and check your change in each language that
   has text for the map.
