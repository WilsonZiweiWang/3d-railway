# Contributing

Thanks for helping to keep the map accurate.

## Reporting a problem

Open an issue with the line or station, what is wrong, and a link to a source
that shows the correct information.

## Changing the map

Everything is in `index.html`.

| Name | What it holds |
| --- | --- |
| `C` | Cities and stations: `[longitude, latitude, name, rank]` |
| `SYS` | Metro systems: `[city, system name, [longitude, latitude], view distance]` |
| `L` | Lines: `[type, name, note, points, closed loop, thin]` |
| `FIGS` | Key figures shown when you fly to a place |
| `I18N` | Chinese text for names, notes and figures |

- A line's `type` is `hsr`, `icr`, `cr`, `uc` (under construction) or a metro
  system key from `SYS`.
- `points` can mix keys from `C` and `[longitude, latitude]` pairs.
- A note that mentions 2025 or 2026 gives the line a "new" tag in the list.
- Add the Chinese text in `I18N` whenever you add or change English text.

## Pull requests

1. Keep each pull request to one topic.
2. Link a source for every new or changed line, date or figure.
3. Open `index.html` in a browser and check your change in both languages.
