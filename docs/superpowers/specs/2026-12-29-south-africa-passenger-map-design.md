# South Africa passenger railway map

South Africa was selected using a ranking of total railway kilometres, which includes freight. The map will show public passenger services and will label its figures as mapped passenger track and stations. Freight-only corridors are outside this coverage.

## Coverage

Use a dated snapshot of public, regularly scheduled, year-round passenger rail in South Africa. Review Gautrain commuter and airport trains, PRASA Metrorail in Gauteng, Western Cape, KwaZulu-Natal and Eastern Cape, and any regularly scheduled public intercity service. Include only in-country portions and passenger-used track, including track shared with freight. Keep heritage, tourist and seasonal trains, internal airport shuttles, replacement buses, inactive services and future projects out of the rendered map. Record significant exclusions and unresolved evidence gaps in the coverage report. Check current evidence before including any Shosholoza Meyl route.

The service inventory records system, corridor, branches and stations where the available service evidence supports them. Dated operator and government sources determine which services run and which stops they serve. A timetable mirror can help locate an operator-issued timetable. OpenStreetMap provides geometry and station locations. Conflicting or incomplete evidence stays recorded as a gap until resolved.

## Approaches

The owner selected the existing offline passenger builder and approved OpenStreetMap data under ODbL 1.0. This provides reproducible assets, route validation and a coverage audit. A hand-maintained map and source table would be quicker to start and would require manual geometry and coverage checks for each update.

## Integration

Put the South Africa adapter, source register, coverage report and rebuild instructions under `tools/south-africa/`. The adapter supplies the existing passenger builder with verified services, stops and track, plus public-domain Natural Earth boundaries. Document the input snapshot and extraction steps. Keep raw downloads out of Git. Credit OpenStreetMap contributors and Geofabrik and identify the data license in the map and documentation. Use operator documents as service evidence without redistributing them.

Generate static map files in `data/south-africa/`. Register South Africa at `?map=south-africa` using the current selector and map layers. The map will show rail lines, stations, map figures, and source and coverage notes. Use English as the base language and the existing Chinese and Japanese translation support. Mark the map as a preview if a confirmed system or corridor remains unmapped, and list those gaps in the coverage report and Sources panel. Keep shared-file edits additive and limited to country registration, selector labels and integration text. Dependencies, spending and publication require separate authorization.

## Acceptance criteria

1. The dated coverage audit accounts for Gautrain, the four PRASA commuter regions and intercity service status. Every drawn service has a source reference, each verified corridor is mapped or named in the gap report with its reason, and a map with an unresolved system or corridor displays the preview label. The audit confirms there are no freight-only or other excluded services in the output.
2. The offline passenger builder reproduces the committed assets and reports zero validation errors. The repository data checker passes. A South Africa data check verifies route and station counts against the build report, ordered stops and continuous tracks for representative commuter and airport paths, and documented source and license attribution.
3. On an unused local port, browser evidence shows that South Africa opens from the selector and by direct URL, displays the rail and station layers, and exposes its Sources panel. Browser checks confirm Greater China, Japan, the United States and Russia still render without map-loading errors.

## Initial source leads

- [Gautrain operating information](https://www.gautrain.co.za/commuter/generalinformation)
- [Western Cape Government timetable update](https://www.westerncape.gov.za/article/minister-sileku-welcomes-updated-prasa-western-cape-train-timetables)
- [Department of Transport Gauteng service recovery update](https://www.gov.za/news/speeches/minister-barbara-creecy-mabopane-rail-service-recovery-visit-15-oct-2026)
- [Government reporting on Durban service](https://www.sanews.gov.za/south-africa/prasa-commended-revitalising-durbans-passenger-rail-service)
- [Geofabrik South Africa extract](https://download.geofabrik.de/africa/south-africa.html) and [OpenStreetMap license](https://www.openstreetmap.org/copyright)
- [Natural Earth public-domain terms](https://www.naturalearthdata.com/about/terms-of-use/)
