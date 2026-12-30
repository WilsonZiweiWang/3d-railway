# South Africa Passenger Railway Map Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans in this dispatched session. Use superpowers:test-driven-development for new adapter and registration behavior and superpowers:verification-before-completion for the final checks. Steps use checkbox syntax for tracking.

**Goal:** Add a South Africa map of verified, regularly scheduled public passenger rail, with a dated coverage audit and independently reproducible assets.

**Architecture:** A country-specific inventory and a compact geometry extract feed the existing `tools/passenger/build.mjs` compiler through an adapter. The browser loads static country assets through the existing selector and loader.

**Tech Stack:** Existing Node.js 24 compiler and test runner, approved OSM data, Natural Earth geographic boundaries, and the repository's browser renderer.

**Spec:** [South Africa passenger map design](../specs/2026-12-29-south-africa-passenger-map-design.md)

## Global Constraints

- Cover South Africa only. The country ranking counts total railway kilometres, including freight. Figures on this map cover mapped passenger track and stations.
- Include regular, public, year-round passenger service and its in-country geometry. Exclude freight-only track, inactive routes, tourist, heritage or seasonal routes, airport-internal shuttles, replacement buses and future projects.
- Use ODbL 1.0 for OSM-derived data, public-domain Natural Earth boundaries and dated operator or government evidence for service claims. Keep raw downloads and operator documents out of Git.
- Use the current worktree and the existing compiler. Keep shared-file edits small and additive, and commit locally by path. Ask before adding dependencies or spending money. Publication requires separate authorization.
- Use an unoccupied local port for browser evidence.

## Review Focus

- A historical route shown in OSM must remain out of the build when a current operator notice reports no service. Task 1.
- An active route may share track with freight. An unverified freight-only shortcut must never substitute for its alignment. Task 2.
- A reopened corridor may end short of its historic terminus. Geometry and stops must stop at the evidenced operating endpoint. Task 2.
- A domestic polygon can surround neighbouring territory. Geometry selection must preserve the Lesotho boundary hole. Task 2.
- A listed preview must be selectable and must explain its unresolved coverage in the regular map entry point. Task 3.

---

### Task 1: Establish the dated service inventory

**Files:** Create `tools/south-africa/sources.json`, `tools/south-africa/services.mjs`, `tools/south-africa/coverage.md` and `tests/south-africa.test.mjs`.

**Interfaces:** The source register records `asOf`, geometry source details, and `evidence` entries keyed by ID with URL, publication or effective date and scope. `services.mjs` exports `inventory`, an array of stable ID records with `kind`, `name`, `status`, `evidenceId` and, for exclusions or unresolved rows, `reason`. It also exports `patterns`, each with `id`, `lineId`, `name`, `operator`, `mode`, `layer`, `evidenceId`, `inventoryIds`, ordered OSM stop IDs and reviewed way IDs or relation ID.

- [ ] Write tests called `each target region and intercity has a recorded disposition` and `every selected pattern uses active dated evidence`. Assert that the inventory accounts for Gautrain, Gauteng, Western Cape, KwaZulu-Natal, Eastern Cape and intercity, that included patterns cite operating evidence, and that excluded or unresolved records have reasons. For any inactive intercity service documented during the audit, assert its inventory ID appears in zero patterns.
- [ ] Run `node --test tests/south-africa.test.mjs`. Expect the missing inventory module to fail.
- [ ] Review operator timetables, current notices and government reports. Enter the inventory and a row for each verified corridor and distinct operating branch. Where PRASA evidence establishes a route but leaves endpoints or stops uncertain, retain the unresolved row and its reason. Document evidence dates and the ranking distinction.
- [ ] Run the country test again. Expect both inventory checks to pass. Commit the inventory, register, initial audit and tests by path.

### Task 2: Compile and verify South Africa assets

**Files:** Create `tools/south-africa/adapter.mjs`, `tools/south-africa/selected.json`, `tools/south-africa/README.md`, `data/south-africa/map.js`, `data/south-africa/zh.js` and `data/south-africa/ja.js`. Modify the inventory, audit and country test with verified extraction results.

**Interfaces:** The compiler calls `read(folder): Promise<PassengerInput>` from `adapter.mjs`. The compact snapshot stores dated and attributed Natural Earth polygons and selected OSM nodes and ways, preserving OSM node IDs, ordered coordinates and track tags. Each compiler service carries `status: 'open'`, `publicYearRound: true`, `officialRef`, `inventoryIds` and an ordered `stops` array. Each way carries `id`, `nodeIds`, `points`, `tags` and the IDs of services that may use it.

- [ ] Extend the country test. Assert that the adapter compiles with zero validation errors; active freight-shared paths remain eligible and a freight-only candidate cannot match. For a short-running commuter branch and Gautrain airport service, compare ordered stops against independently transcribed operator evidence, assert a continuous path starts and ends within 50 m of the selected terminal stops, and assert no historic stops beyond the evidenced terminal. Assert that a point inside Lesotho is outside the domestic boundary. Assert that built operating station and track figures agree with the report, and that sources identify OSM and ODbL.
- [ ] Run `node --test tests/south-africa.test.mjs`. Expect the new checks to fail until the adapter exists.
- [ ] Obtain the named Geofabrik snapshot using a locally available extraction tool and the existing country extraction patterns. Keep the downloaded source under `downloads/south-africa/`, and record its release, URL and checksum. Use route relations and named operator stops to constrain track selection. Review missing station approaches individually and document selection evidence. Preserve topology, and prune the committed compact snapshot to the inputs the reviewed services require. Extract Natural Earth's South Africa polygon, preserving its holes, and use stable evidence-backed geographic grouping for map figures. If an extra extractor or dependency becomes necessary, ask before adding it.
- [ ] Implement `read(folder)`. Use the reviewed selection, station keys, expected inventory and explicit omissions. Supply the three language records required by the compiler and explain coverage gaps in the Sources panel. Use the existing matcher and report, documenting trace gaps that remain. Generate the assets with `node tools/passenger/build.mjs south-africa`.
- [ ] Run `node --test tests/south-africa.test.mjs tests/passenger-build.test.mjs tests/passenger-inventory.test.mjs tests/passenger-routes.test.mjs`. Expect all checks to pass. Build a second time to an empty directory with `node tools/passenger/build.mjs south-africa <directory>` and compare all three generated files byte for byte. Record actual counts and uncovered corridors in the audit and commit the result by path.

### Task 3: Register the map and verify it in the browser

**Files:** Modify `js/maps.js`, `lang/en.js`, `lang/zh.js`, `lang/ja.js`, `index.html`, `README.md` and `tests/south-africa.test.mjs`. Store browser evidence outside tracked product files.

**Interfaces:** The registry entry is `id: 'south-africa'`, `name: 'South Africa'`, `short: 'South Africa'`, `folder: 'data/south-africa'`, and `languages: ['zh', 'ja']`. For a map with a known system or corridor gap, set `preview: true` and `listed: true`.

- [ ] Add a failing test that loads the registry and language scripts, checks `?map=south-africa` resolves to the new country, checks selector visibility, checks all three labels, and checks the preview setting agrees with system and corridor gaps in the audit. Run `node --test tests/south-africa.test.mjs` and expect a missing registration failure.
- [ ] Add the registry entry, translated map names and the minimal map-list text edits. Keep the existing preview UI and explain South Africa's actual gaps in the Sources panel. Add a README entry linking the map and audit.
- [ ] Run `node --test tests/*.test.mjs` and `node tests/check-data.mjs`. Expect zero failures and zero structural data errors. Record any existing warnings.
- [ ] Start a static server bound to loopback on a port allocated by the OS or checked free. Use browser evidence to verify selection and direct URL, ready 3D canvas, visible passenger routes and stations, and the Sources panel. Check Greater China, Japan, United States and Russia render without loading errors. Record the five URLs and observations, and capture South Africa with its Sources panel.
- [ ] Review the three approved acceptance criteria against the evidence. Commit only the intended paths and report coverage, verification, shared files and anything still unverified.
