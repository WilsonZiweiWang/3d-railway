# Russia coverage on 29 December 2026

The map contains **60,674.7 km** of mapped operating track
and **4,144 operating stations**. These figures cover 324 matched patterns
grouped into 317 lines including one construction section. Opposite tracks
with distinct alignments count separately. Shared geometric edges count once.

| Layer | Lines | Comparison with service evidence |
| --- | ---: | --- |
| High speed | 1 | Five southbound Sapsan patterns cover nine distinct calls between Санкт-Петербург-Главный and Москва-Октябрьская. Holiday extras 763/764 are excluded. |
| Intercity | 54 | Covers all 22 approved main corridors. Includes Rossiya, Burevestnik and additional services to Arkhangelsk, Petrozavodsk, the Urals and Zabaykalsk. RZD announced 627 long-distance pairs in the 2024–27 timetable. The mapped patterns cover part of that inventory. |
| Regional and suburban | 150 | Includes all four Moscow diameters, the 31-stop central circle, city-to-airport trains, and expanded coverage around Saint Petersburg, Sakhalin, Bashkortostan, Altai, Perm, Kuban, Astrakhan, Saratov and the Central Black Earth region. |
| Metro | 30 | Moscow 17 including branches 4/4А and the five open Line 17 stations, Saint Petersburg 6, Samara 1, Nizhny Novgorod 2, Kazan 1, Yekaterinburg 1, Novosibirsk 2. |
| Other urban | 81 | Two Volgograd Metrotram branches, tram lines including Krasnodar, Achinsk, Krasnoyarsk, Pyatigorsk and Ufa, and the Vladivostok public funicular. Tomsk, Taganrog, Angarsk, Irkutsk and Ulan-Ude have partial tram coverage. |
| Construction | 1 | Ministry-confirmed works near Саблино toward Тосно. Only the initial contiguous part of construction way 1323883192 through node index 12 is shown. It contributes no stops or distance. |

## Known gaps

Operator maps, notices and published schedules establish corridors. The
1 December 2026 OSM snapshot supplies representative directional stop lists
and geometry. Individual calls, days of operation and all variants have not
been independently verified. See [the source register](sources.json) for
operator and corridor links. [The gap register](gaps.mjs) lists every known gap
and is published in Sources in English, Chinese and Japanese. It has 98
entries, including 73 networks that are not fully mapped and two construction
projects. The release requires the 22 main intercity corridors, and all of them
are traced. The other gaps do not block it. Russia is listed in the map selector.
Selected services to Minsk, Vitebsk, Ulaanbaatar and Dushanbe are mapped
between their first and last matched stops in Russia. Track beyond those
stops and other international services still need coverage review.
The manually maintained branch inventory detects lost selections during a
rebuild. It cannot establish national completeness or detect services that
were never recorded there.

Samara–Adler is shown by the mapped route of train 117Й. Kazan–Adler 385/386,
Samara–Novy Urengoy 143/144 and Khabarovsk–Neryungri 325/326 have no OSM
relation. Their timetable stops are joined along the member ways of other
passenger trains, as recorded in [routes.json](routes.json).
Vladivostok–Sovetskaya Gavan avoids freight-tagged ways 755406383 and
997213836. Its calls at Селихин and Дюанка are left out because their recorded
stops are on sidings reached through freight-tagged track. The halts 165 км and
177 км on Vorkuta–Labytnangi come from the OSM relation and are absent from the
current 353Я timetable.

Moscow–Makhachkala uses the Moscow–Derbent train 085В, which crosses about
95 km of Kazakhstan. The owner approved two empty stretches for this corridor
only: Кайсацкая–Эльтон and Эльтон–Верхний Баскунчак. The compiler requires the
whole track, including the part abroad, to be unbroken and rejects any other or
extra break. Way 224634132, a 19 m bridge in Kazakhstan that the Russia extract
omits, is restored from its OSM record for that check. It is not drawn.

Ten of the 83 included federal subjects have no mapped station: Altai Republic,
Chukotka, Ingushetia, Ivanovo, Kamchatka, Karachay-Cherkessia, Kurgan, Magadan,
Nenets and Tuva. This compares station points with the unsimplified Natural
Earth polygons. Eighteen coastal and border stations fall outside them.

Irkutsk tram 4 is mapped
from the relation's boarding platforms. Other Irkutsk tram patterns still
need stop or alignment checks. Kazan tram 1 has an endpoint discrepancy.
Saint Petersburg tram 22 opened after the extract.
Novocherkassk routes 1 and 3 stopped operating in 2025. [Local report](https://donday.ru/obshhestvo/139048-v-tretij-raz-vozbudili-ugolovnoe-delo-iz-za-ostanovki-tramvaev-v-novocherkasske.html)
Pyatigorsk 6 is inactive. [Current operator routes](https://www.trampark.ru/passengers/routes/) · [Route record](https://ru.wikiroutes.info/pyatigorsk?routes=22209)
Volchansk service is suspended during track reconstruction. [Mayor’s update](https://provolchansk.ru/amp/novosti/mer-volchanska-prinyala-uchastie-v-programme-na-oblastnom-televidenii/)
Moscow Lines 16 and 17 and Saint Petersburg Line 6 extensions need separate
alignment review. Saint Petersburg Line 2 passes through closed Парк Победы
without a recorded boarding stop. Exclusions include the closed Moscow
monorail, seasonal Yeisk and Zheleznodorozhny services, excursions, freight,
airport-internal shuttles and proposed lines.

## Matching and boundaries

- The matcher uses a 1 m stop tolerance and 10 m drawing simplification.
  Novosibirsk tram 13 restores the eastern stops to the start of the trip.
  Five offset platforms use the nearest point within 15 m on that route's
  own tram track for matching, retaining the original station markers.
  Same-name stops within a mode share a key below 350 m for trains or 120 m
  for urban modes. These thresholds can still split or merge interchanges.
  Local station names and available Latin labels stay fixed across languages.
  For the explicitly listed Ulan-Ude lines and Irkutsk tram 4, platform
  members provide boarding points when the relation lists no stop nodes.
  Entry-only and exit-only platform members are retained. Their matching
  points are projected onto the same relation's tram track within 15 m.
  The Аквабур platform on Ulan-Ude tram 1 was moved from the end of the
  relation's member list to its position on the loop. The duplicate
  inbound Баня member is kept only on the return leg.
  [Boarding direction](https://ru.wikiroutes.info/stops/263978)
  Of 4,144 station labels, 466 have a separate Latin-script name.
  Latin spellings from OSM have incomplete operator verification.
- Each track exception in the stationTracks table is limited to its listed
  passenger relation. The through or terminal tracks tagged yard at Tver,
  Podolsk, Yekaterinburg, Omsk, Yaroslavl, Belogorsk and around Ulan-Ude
  connect passenger approaches. Freight
  and passenger=no remain barred. Reversals require repeated approach ways
  in the same relation. The two Moscow–Abakan routes via Achinsk and
  Barnaul have separate alignments and remain individually selectable. Kaliningrad tram 5 follows the track order through
  Дзержинского and ends at the Дюнная drop-off.
- The Demidovsky Express relation 3481498 misses the mainline link between
  ways 1583061545 and 1583039829. Raw rail way 976740895 joins their exact
  nodes 9038632019 and 14404853025. No link is interpolated.
- Natural Earth 1:10m admin-1 RU codes, excluding RU-X01~, form seven
  macroregions. Ukraine including Crimea and Sevastopol is outside the
  selection. No disputed track is included. Domestic tunnel and coastal
  crossings near Saint Petersburg, Kandalaksha, Belomorsk and Makhachkala
  receive local clipping allowances. The generalized Lithuania boundary
  cuts across the approach to [Чернышевское](https://rosgranstroy.ru/checkpoints/207).
  Only a narrow strip along the four terminal approach ways up to the
  operator's domestic stop is admitted. Display land remains unchanged.
  Kaliningrad retains its geographic location. The compiler places the
  longitude seam away from Chukotka after calculating geographic totals.
  Coastal allowances restore stops and tracks around Kholmsk, Taganrog,
  Lakhta and Olgino, including the line toward Sestroretsk.

  The Kholmsk–Tomari relation carries a winter tag in OpenStreetMap. The
  operator's March and August notices and current timetable establish
  regular service outside winter. The source register documents that
  specific exception.
