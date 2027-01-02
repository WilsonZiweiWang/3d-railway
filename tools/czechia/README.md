# Czechia map data

The files in `data/czechia/` and [coverage.md](coverage.md) are generated. Change the
tables or code here, then build them again; do not edit them by hand. The data is
offered under the [ODbL](https://opendatacommons.org/licenses/odbl/1-0/); the code is MIT.

## Download and build

```sh
node tools/timetable/fetch.mjs czechia
python -I tools/czechia/prepare.py
python tools/timetable/extract.py czechia
python tools/timetable/neighbours.py czechia
node --max-old-space-size=6000 tools/czechia/build.mjs [output folder]
```

`fetch.mjs` gets the files in `sources.json` into `downloads/czechia/` and checks them
against their SHA-256. The Python scripts need `osmium` and `shapely`. The build writes the
map only if every check passes. The report is always written, to
`downloads/czechia/report.json`. Set `DRAFT=<folder>` to see a map that does not pass.

## The timetables

Both come from CIS JŘ, the national timetable system, through
[Oběhy's conversion to GTFS](https://motis.obehy.cz/get-feeds/). The Ministry of Transport
[allows](https://md.gov.cz/Dokumenty/Verejna-doprava/Jizdni-rady,-kalendare-pro-jizdni-rady,-metodi-(1)/Jizdni-rady-verejne-dopravy)
commercial and non-commercial use of the CIS JŘ data. Oběhy offers the train file under
CC0, which covers only its own work, and the city file under CC BY 4.0, naming PID (ROPID),
IDS JMK (KORDIS JMK) and DELFI e.V. as further sources. As far as is known, the DELFI data
is about buses, which this map leaves out.

Those addresses always have the newest version, so a later download fails the checksum:
look the new file over, then change its date, checksum and period.

- **Trains** run from 11 January to the end of the timetable year. The file cuts a train
  into pieces where its number or line changes; `prepare.py` joins them again.
- **Metro and trams** run to 31 March 2027. Where a line has a temporary timetable, the
  file has that one in place of the usual one. This affects trams in Prague and Most; look
  again with every update.

`tables.mjs` also holds what the timetables leave out: places where a train turns back
without a call (`turns`), the trains that cross a corner of Germany (`corner`), and three
city stops where the file has some trams at the wrong platform (`spots`).

## Files

| File | What it holds |
| --- | --- |
| `sources.json` | Pinned downloads and their terms, the periods, and track that is mapped as disused but has trains |
| `prepare.py` | Unpacks the timetables, joins the pieces of trains and keeps only rail from the city file |
| `classify.mjs` | Sorts the trains by line number or kind, and the city lines by city |
| `tables.mjs`, `text.mjs` | Names, colours, views, corrections and words in three languages |
| `inventory.mjs` | Every corridor and city line the map must have |
| `reviewed.mjs` | Long ways round that were checked |
| `build.mjs` | Puts them together, with the shared code in `tools/timetable/` |
