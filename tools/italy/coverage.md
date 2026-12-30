# Italy passenger rail coverage

Service evidence was reviewed on 29 and 30 December 2026, for the timetable that began on 13 December
2026. Links are in the [source register](sources.json). The map has 361 lines, 3,934 stations and stops,
and 17,279.3 km of track. Lines that use parallel tracks count each track.

## By region

The last two columns compare the map with the official timetables. A stop pattern is one list of
stations that a train calls at, and the opposite direction counts as the same pattern. A pattern is
drawn if every station is on the map and the map's lines join them in that order without a long detour.

| Region | Track km | Stations | Stop patterns read | Drawn |
| --- | --- | --- | --- | --- |
| Piedmont | 1,620.0 | 448 | 1,895 | 98.8% |
| Aosta Valley | 0.5 | 1 | 3 | 100.0% |
| Lombardy | 2,239.8 | 913 | 3,528 | 98.8% |
| Trentino-South Tyrol | 494.6 | 128 | 456 | 98.9% |
| Veneto | 1,194.6 | 237 | 1,788 | 99.9% |
| Friuli Venezia Giulia | 397.4 | 60 | 538 | 99.4% |
| Liguria | 464.0 | 134 | 2,877 | 99.8% |
| Emilia-Romagna | 1,362.8 | 225 | 2,766 | 99.2% |
| Tuscany | 1,415.7 | 240 | 3,089 | 99.9% |
| Umbria | 430.8 | 63 | 478 | 99.8% |
| Marche | 352.1 | 61 | 880 | 100.0% |
| Lazio | 1,318.1 | 350 | 2,681 | 99.3% |
| Abruzzo | 452.8 | 82 | 758 | 98.4% |
| Molise | 137.5 | 11 | 193 | 99.5% |
| Campania | 1,068.2 | 290 | 1,971 | 99.6% |
| Apulia | 1,303.4 | 193 | 1,254 | 99.7% |
| Basilicata | 280.8 | 46 | 284 | 98.9% |
| Calabria | 849.9 | 117 | 687 | 99.6% |
| Sicily | 1,343.7 | 239 | 1,262 | 99.7% |
| Sardinia | 505.3 | 86 | 199 | 100.0% |

Together these are 20,078 different patterns. One that runs in several regions counts in each. They come
from Trenitalia's national and regional timetables and the feeds of Trenord, TFT, Trenitalia in Tuscany
and Sardinia, and Liguria. Many of the patterns that are not drawn are errors in reading the PDFs.
The rest are listed below. This comparison does not cover metros, trams or the
independent railways outside those timetables. Their stop lists were checked against each operator's page.

Aosta Valley has trains only on the last 0.5 km to Pont-Saint-Martin. Buses run beyond it.

## Release list

- **Intercity:** all 14 corridors of the approved design, as 33 routes in [coverage.mjs](coverage.mjs).
  The build checks that a named service calls at their stations in order.
- **Regional:** Trenitalia, Trenitalia Tper, Trenord, TILO and the independent railways: Arenaways,
  SSIF, Rhaetian Railway, Genova–Casella, SAD and Renon, Trentino Trasporti, TFT, FCU, TUA, Cotral, EAV,
  Ferrotramviaria, FAL, Ferrovie del Gargano, FSE, Ferrovie della Calabria, Circumetnea and ARST.
- **City lines:** 24 systems in 18 cities: Turin, Milan, Genoa, Brescia, Bergamo, Venice, Padua, Trieste,
  Bologna, Florence, Pisa, Perugia, Rome, Naples, Palermo, Catania, Cagliari and Sassari.

## Left out

`closed` in [coverage.mjs](coverage.mjs) holds this list, and the map's Sources panel shows it.

- **Buses replaced the trains, or nothing ran:** Pont-Saint-Martin–Aosta, Primolano–Bassano del Grappa,
  Como–Lecco, Bra–Cavallermaggiore, Bozzolo–Mantova, Ponte San Pietro–Bergamo, Triuggio–Villasanta (S7), Laveno-Mombello–Sesto Calende,
  Maniago–Gemona, Bologna–Budrio, Codigoro–Ferrara, Lugo–Lavezzola, Cecina–Saline di Volterra,
  Città di Castello–Sansepolcro, Perugia Ponte San Giovanni–Todi–Terni, Montebello–Catalano, Fossanova–Terracina,
  Termoli–Campobasso, Sulmona–Carpinone, Mercato San Severino–Avellino–Benevento, Cancello–Benevento
  (EAV), Napoli–Casoria Arpino-Volla and Pomigliano–Acerra (EAV), Benevento–Foggia (local trains),
  Foggia–Melfi, Barletta–Spinazzola, Sicignano–Lagonegro, Andria Sud–Barletta, Avigliano–Altamura (FAL),
  Gioia del Colle–Altamura–Spinazzola, the lines from Gioia Tauro, Catanzaro Città–Soveria
  Mannelli, Caltagirone–Gela, Linguaglossa–Riposto (Circumetnea),
  Decimomannu–Iglesias and Carbonia, and Monserrato–Senorbì.
- **City lines not running:** the Messina tram, Rome trams 5, 14 and 19 (Porta Maggiore–Gerani), Rome
  Termini–Centocelle, Turin tram 10 (Statuto–Massari) and tram 18.
- **Not yet open:** the Bologna tram, Bergamo T2, Padua SIR2 and SIR3, and Naples Tribunale (Line 1).
- **Out of scope:** freight, tourist, heritage and seasonal trains, urban funiculars and cable cars.

## Known gaps

- Each line shows its usual stops. Single trains can skip some, and short workings are not separate lines.
- The coast line from Ventimiglia to Cuneo runs through France between Olivetta San Michele and Limone.
  That part is not drawn, and neither is the ferry crossing between Villa San Giovanni and Messina.
- The feed of Trenord has patterns that call on both sides of a section without trains. They are drawn as
  separate pieces: S7 at Triuggio–Arcore, and some R5 trains at Brescia–San Zeno-Folzano and Brescia–Manerbio.
- Three stops are missing. Rovittello and Contrada Difesa (Circumetnea) are in the timetable but not in
  OpenStreetMap. Santa Lucia (Rome–Viterbo) is in OpenStreetMap, but no timetable was found that confirms it.
- The page of Arenaways refused automated access, so Cuneo–Saluzzo–Savigliano shows the stations on its track.
- Turin's transport site could not be reached. Its tram lines were checked on an independent site.
- Trento–Malè, FSE, FCU and other lines whose operators publish no reusable feed use the stations in
  OpenStreetMap, checked against the operator's timetable.
