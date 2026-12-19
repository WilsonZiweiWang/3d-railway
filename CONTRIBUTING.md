# Contributing

Thanks for helping to keep the map accurate.

## Reporting a problem

Open an issue with the line or station, what is wrong, and a link to a source
that shows the correct information.

## Where things live

| Folder or file | What it holds |
| --- | --- |
| `index.html` | The page and the drawing code. It does not name any one map or language. |
| `js/maps.js` | The list of maps and the list of languages, and small helpers. |
| `data/<map>/map.js` | One map: its places, lines, figures and English text. |
| `data/<map>/<language>.js` | The text of that map in one language, for example `data/china/zh.js`. |
| `lang/<language>.js` | Text shared by all maps (buttons, layer names) and number rules for one language. |
| `tests/` | Checks for the files above. |

You can change a map or a language by editing its own files. You do not need
to touch `index.html`.

## Changing a map

Open `data/<map>/map.js`. The file has one record. These are its fields:

| Field | What it holds |
| --- | --- |
| `id` | The map's id. It must match its entry in `js/maps.js`. |
| `title`, `subtitle`, `asOf` | The heading text, in English. |
| `view` | Where the map is centred, its scale, and the start and "whole map" cameras. |
| `regions` | The quick buttons under "Fly to". |
| `areas` | Provinces or regions: name, bounding box, and outlines. |
| `land`, `borders` | Outlines of the land and of the borders, as encoded strings. |
| `places` | Cities and stations: `key: [longitude, latitude, name, rank]`. |
| `systems` | Metro systems: `key: { city, name, color, at, distance }`. |
| `lines` | The lines (see below). |
| `figures` | Key figures shown when you fly to a place. |
| `about`, `sources` | The text of the "About this map" and "Sources" dialogs (HTML). |

The comments in `data/china/map.js` explain each field, so it is a good example
to copy.

### Lines

A line is one object in `lines`. This is a line that uses `points`:

```js
{ type: 'hsr', name: 'Example HSR', note: 'Opened 2026.', points: ['gz', [113.3, 23.0], 'sz'] }
```

- `type` is `hsr` (high-speed), `icr` (intercity and suburban), `cr` (fast and
  conventional), `uc` (under construction) or the key of a metro system from
  `systems`.
- `points` is a list of place keys from `places` and `[longitude, latitude]`
  pairs. The map joins them with a smooth curve.
- A line can have `path` and `stops` instead of `points`. `path` is the route
  written as a text of whole numbers, as steps of 0.00001 degree from the point
  before, so its corners stay exact. `stops` is the list of place keys that the
  line serves. A line has either `points` or `path`, never both. The current
  China lines all use `points`.
- Lines with `type: 'uc'` also have a `building` field (colour, kind, short
  name, and what the line becomes).
- A note that mentions 2025 or 2026 gives the line a "new" tag in the list.
  The English text is what is checked.

## Translations

Every text table is keyed by the English text. For example, in
`data/china/zh.js` the line `'Guangzhou': '广州'` means: wherever the map shows
"Guangzhou", show "广州". Text with no entry is shown in English.

**If you change English text in `map.js`, `index.html` or `lang/en.js`, change the
same text (the key) in every language file too.** If you do not, that text is
shown in English until someone fixes it. `node tests/check-data.mjs` prints a
warning for each text in a map file that has no translation.

The Japanese was written by Claude. No native speaker has checked it, so
corrections are very welcome. Please open an issue or a pull request for
`lang/ja.js` and `data/china/ja.js`.

## Adding a map

1. Make a folder `data/<map>/` and put a `map.js` in it. It calls
   `RailMaps.add({ id: '<map>', ... })` with the fields above. Copy
   `data/china/map.js` as a start.
2. Add an entry to `RailMaps.maps` in `js/maps.js`:
   `{ id: '<map>', name: '<English name>', folder: 'data/<map>', languages: [...] }`.
   `languages` lists the languages that have a text file in the folder. Use an
   empty list if there are none.
3. Add the map's English name as a key to `ui` in each `lang/<language>.js`, so
   the map list can show it in that language.
4. Run the checks below.

A new map should come with the main language of its country. For example, a map
of Japan needs `data/japan/ja.js`, and `ja` in its `languages` list.

## Adding a language

1. Make `lang/<id>.js`. It calls `RailMaps.addLanguage('<id>', { ... })` with the
   page language tag (`html`), the sorting locale (`locale`), the `value`,
   `lineCount` and `systemCount` functions, and the shared `ui` text. Copy
   `lang/zh.js` as a start.
2. For each map that you translate, make `data/<map>/<id>.js` with
   `RailMaps.addText('<map>', '<id>', { ... })`, and add the id to that map's
   `languages` list in `js/maps.js`.
3. Add `{ id: '<id>', name: '<name in that language>' }` to `RailMaps.languages`
   in `js/maps.js`. This is the text the "Language" drop-down shows.
4. Run the checks below.

If a map has no file for a language, the buttons and labels from `lang/<id>.js`
are still translated, but the map's own text is shown in English.

## Checks

The checks need [Node](https://nodejs.org/). You do not need Node just to look
at the map.

```sh
node --test tests/maps.test.mjs
node tests/check-data.mjs
```

The first tests the helpers in `js/maps.js`. The second reads every map and
language file and reports broken lines, unknown place keys, missing files and
missing translations.

## Pull requests

1. Keep each pull request to one topic.
2. Link a source for every new or changed line, date or figure.
3. Run both checks above. They must pass.
4. Open `index.html` in a browser and check your change in each language that
   has text for the map.
