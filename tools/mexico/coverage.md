# Mexico passenger rail coverage

Services were reviewed on 29 December 2026. Every system and corridor in the launch list is drawn, so the
map has no preview label. Dates and links are in the [source register](sources.json), and ordered stops in
the [service inventory](services.mjs).

## Drawn

| System | Line | Stops | Track km | Status |
| --- | --- | --- | --- | --- |
| Tren Maya | Palenque – Cancún Aeropuerto | 22 | 857.2 | Drawn |
| Tren Maya | Cancún Aeropuerto – Chetumal Aeropuerto | 9 | 366.3 | Drawn |
| Tren Maya | Chetumal Aeropuerto – Escárcega | 6 | 273.3 | Drawn |
| Chepe Regional | Chihuahua – Los Mochis | 16 | 654.4 | Drawn |
| El Insurgente | Zinacantepec – Observatorio | 7 | 57.5 | Drawn |
| Tren Felipe Ángeles | Buenavista – AIFA | 12 | 41.6 | Drawn |
| Mexico City Metro | Line 1 · Pantitlán – Observatorio | 20 | 16.7 | Drawn |
| Mexico City Metro | Line 2 · Cuatro Caminos – Tasqueña | 24 | 20.7 | Drawn |
| Mexico City Metro | Line 3 · Indios Verdes – Universidad | 21 | 21.4 | Drawn |
| Mexico City Metro | Line 4 · Martín Carrera – Santa Anita | 10 | 9.4 | Drawn |
| Mexico City Metro | Line 5 · Politécnico – Pantitlán | 13 | 14.5 | Drawn |
| Mexico City Metro | Line 6 · Martín Carrera – El Rosario | 11 | 11.8 | Drawn |
| Mexico City Metro | Line 7 · El Rosario – Barranca del Muerto | 14 | 17.0 | Drawn |
| Mexico City Metro | Line 8 · Garibaldi/Lagunilla – Constitución de 1917 | 19 | 17.8 | Drawn |
| Mexico City Metro | Line 9 · Tacubaya – Pantitlán | 12 | 13.0 | Drawn |
| Mexico City Metro | Line A · La Paz – Pantitlán | 10 | 14.9 | Drawn |
| Mexico City Metro | Line B · Buenavista – Ciudad Azteca | 21 | 20.3 | Drawn |
| Mexico City Metro | Line 12 · Mixcoac – Tláhuac | 20 | 24.0 | Drawn |
| Tren Ligero El Ajolote | Tasqueña – Xochimilco | 18 | 12.6 | Drawn |
| Mi Tren | Line 1 · Auditorio – Periférico Sur | 20 | 16.0 | Drawn |
| Mi Tren | Line 2 · Juárez – Tetlán | 10 | 8.5 | Drawn |
| Mi Tren | Line 3 · Arcos de Zapopan – Central de Autobuses | 18 | 19.7 | Drawn |
| Mi Tren | Line 4 · Las Juntas – Tlajomulco Centro | 8 | 20.3 | Drawn |
| Metrorrey | Line 1 · Talleres – Exposición | 19 | 18.7 | Drawn |
| Metrorrey | Line 2 · General I. Zaragoza – Sendero | 13 | 12.3 | Drawn |
| Metrorrey | Line 3 · General I. Zaragoza – Hospital Metropolitano | 9 | 7.3 | Drawn |
| Tren Suburbano | Buenavista – Cuautitlán | 7 | 25.7 | Drawn |

Together: 27 lines, 345 stations and 2,555.6 km, with shared track counted once. A station served by more
than one line of a system counts once. The Tren Felipe Ángeles shares the Suburbano track between
Buenavista and Lechería.

## Left out

| Service | Reason |
| --- | --- |
| Interoceanic Line Z (Coatzacoalcos – Salina Cruz) | Passenger trains were suspended and no restart was confirmed on 28 December 2026. |
| Interoceanic Line FA (Coatzacoalcos – Palenque) | Passenger trains were suspended and no restart was confirmed on 28 December 2026. |
| Interoceanic Line K (Ixtepec – Tonalá) | Passenger trains were suspended and no restart was confirmed on 28 December 2026. |
| Tehuanito | Passenger trains were suspended and no restart was confirmed on 28 December 2026. |
| Chepe Express | Tourist train. |
| Guadalajara – Tequila | Tourist trains. |
| Tijuana – Tecate | Tourist train. |
| Puebla – Cholula | Closed in 2021. |
| Metrorrey Lines 4 and 6 | Test trips only when checked. |
| Metro Line 12, Mixcoac – Observatorio | Under construction. |
| AIFA – Pachuca | Under construction. |

## Known gaps

- **Tren Maya calls:** the operator timetable names only the main stops, so each line shows all of the
  operator's stations on it. An unofficial timetable says trains 701 and 702 also call at Bacalar. The
  operator's page does not, so that call is not shown on the Chetumal – Escárcega line.
  The operator sells tickets from all 34 stations, but which trains call at each one was not confirmed: its
  journey search does not allow automated access.
- **Chepe Regional:** OpenStreetMap has no station object for Sufragio. It is placed on the main line at the
  yard named "Patio de ferrocarril de Sufragio". La Junta is the platform beside its yard, and Loreto is an
  unnamed station next to Estación Loreto. West of Creel the operator restricts some reservations between
  stations that the tourist train also serves.
- **Operator pages not reopened at build time:** the Mexico City Metro, STE, SITEUR and AIFA sites were read
  during research on 29 December 2026 but could not be reached again from the build computer.
- Short turns, reduced evening hours and event shuttles on drawn track are not shown separately.

## Checks

- Each line follows connected OpenStreetMap track through its stops in order, with no gap or fallback.
- City lines were compared with OpenStreetMap route relations. The only differences are crossovers and
  short platform tracks.
- Every drawn point lies inside Mexico's OpenStreetMap border.
