# Germany passenger rail map design

## Purpose and coverage

Add Germany to the existing 3D railway map selector and support direct links with `?map=germany`. The country ranking used total railway kilometres, including freight. Germany's map shows the routes of scheduled public passenger services. Freight-only tracks, closed and future lines, rail replacement buses, and excursion-only services are outside this scope. Tracks shared with freight appear where a scheduled passenger service uses them.

Coverage is measured against a dated nationwide timetable snapshot. It includes long-distance trains, regional trains, S-Bahn, U-Bahn, and tram and light rail. International services are included for the portion inside Germany, using the same boundary rule as domestic services. Keep legitimate branches and operating variants that differ in route or stop sequence. Combine duplicate directions and cosmetic timetable variants where geometry and ordered stops represent the same service pattern. Report known gaps in the timetable snapshot and any eligible patterns that cannot be mapped with supported geometry.

## Approaches

Use the free [GTFS.DE feeds with shapes](https://www.gtfs.de/en/feeds/) as the route evidence and the corresponding timetable rows as the inventory. GTFS.DE identifies DELFI as its source, publishes the timetable under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), and publishes the OpenStreetMap-derived shapes under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). This approach ties each plotted route to scheduled passenger service and provides a denominator for reporting coverage. The inputs are larger than a curated file, so filter out other modes during the offline build. Use public-domain Natural Earth boundaries for the country outline and the 16 German states. [Natural Earth boundaries](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-1-states-provinces/)

An OpenStreetMap relation inventory would supply mapped track where passenger routes are tagged, with completeness tied to mapping activity. A manually curated map of principal routes would be smaller and easier to review, with broad regional and urban omissions. The timetable-led approach is proposed because the owner selected passenger service nationwide and the project can already render sourced route geometry.

## Integration

Use Germany-specific source processing and the existing map format, geometry utilities and validation where they fit. Keep generated map and translation files under `data/germany/` and source processing and coverage documentation under `tools/germany/`. Reuse the existing map selector, camera, layer controls, line list, and Sources panel. Add Germany to `js/maps.js` and its names to the existing Chinese and Japanese language records, with Germany-specific copy following the existing map convention. Keep shared changes additive. The site loads checked-in static assets. Rebuilds use the current toolchain and record input URLs, dates, licences and checksums. Raw feeds remain local.

The map opens to Germany with the existing layer controls. A visitor can choose a state, highlight a service, and read its coverage, source date and attributions in Sources. Include German station names as published. Use qualified coverage language, and take any failure to meet the proposed threshold back to the owner before changing that threshold or registering a preview.

## Acceptance criteria

1. **Coverage.** The rebuild emits a coverage table by service category, with at least 95% of eligible distinct patterns represented in each category and an entry with a reason for every unmatched pattern. The audit checks that all 16 states have passenger coverage, and spot checks verify an ICE, a regional branch, an S-Bahn, a U-Bahn, a tram, and a cross-border service clipped to Germany. The Sources panel names the snapshot, describes known gaps, and explains the distinction between passenger coverage and the freight-inclusive ranking.
2. **Data integrity.** With the same source snapshots, two clean builds produce identical Germany assets. `node tests/check-data.mjs` and `node --test tests/*.test.mjs` pass. The Germany audit shows that drawn lines have eligible trip evidence and usable sourced geometry, that displayed station positions meet the existing validator's track-proximity rule, and that gaps and border crossings are handled without invented connecting segments.
3. **Browser behaviour.** A local browser run on an unused port confirms that the selector and `?map=germany` open a rendered 3D map, the whole-map and state views frame Germany correctly, a layer toggle and line selection change the displayed map, and Sources shows the coverage and credits. The same run confirms that China, Japan, the United States, and the Russia preview load and render. Capture Germany's whole-map and selected-line views and record the result for each existing map.
