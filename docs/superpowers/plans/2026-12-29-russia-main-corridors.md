# Russia Main Intercity Corridors Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trace all 22 approved intercity corridors on the Russia map, publish its remaining gaps in three languages, then remove its preview marking.

**Architecture:** A table of 22 required corridors names, for each pair, one emitted service and its ordered anchor stops. The shared compiler gains one optional check that credits a corridor only from the traced geometry. Pairs without a usable relation are composed from the member ways of named donor relations. One gap register feeds the audit omissions and the Sources dialog.

**Tech Stack:** Node 24 ES modules, node:test, the existing `tools/passenger` compiler, Python 3.10 with osmium 4.4.0, pyshp 3.2.0 and shapely 2.0.6.

**Spec:** [Approved design](../specs/2026-12-29-russia-main-corridors-design.md), commit `f730be9`. Background: `D:/Projects/reviews/3d-railway-russia-recon.md`, section 7.

## Global Constraints

- **No new dependencies** without the owner's approval. The Python packages already exist in `.superpowers/sdd/2026-12-26-ten-passenger-maps/osm-libs` (git-ignored). Set `PYTHONPATH` to that folder's absolute path and `PYTHONIOENCODING=utf-8`. If the folder is missing, stop and ask. Do not install.
- **One task at a time, one agent in this worktree.** Each task ends with its own tests and one local commit. Never push, merge or deploy.
- The pinned sources stay as they are: `russia-261201.osm.pbf` and the Natural Earth archive, with the checksums in `tools/russia/sources.json`.
- Track must be real OSM ways joined at shared nodes. No straight-line links, no official-shape fallback, no freight (`usage=freight`) or `passenger=no` way. The shared freight filter and the 1 m stop tolerance do not change.
- Other maps keep their audit rules, preview behaviour and generated data byte for byte.
- Both Russia preview signals (`js/maps.js` flag and generated subtitle) stay until Task 10.
- Every corridor needs dated evidence of a recurring public service. Timetables are consulted, never copied into the repository.
- Baseline for the full suite: 660 passes and two US cache failures, `tests/us-routes.test.mjs:534` and `tests/us.test.mjs:404`. Investigate any other failure.
- Run checks that do not depend on each other at the same time in one tool call. Work in this plan needs no scan of the 4 GB PBF unless a step says so.

## Stop Rule

Stop and report to the coordinator, who takes it to the owner, when either happens:

1. **Three failures in a row.** One failure is a deliberate fix after which the same check still fails at the same place or earlier. A trace that now fails at a later stop is progress and resets the count. The expected red run of a new test does not count. A new worker, model or chat does not reset the count.
2. **An untraceable corridor.** The route finder shows no continuous non-freight track between two sourced stops, or the dated evidence contradicts the only available track. Stop at once, without using up three attempts.

Before stopping, restore uncommitted experiments, set that row's `gap` text to the reason, commit that text only, and report: the pair, the failing stop and its OSM node ID, each attempt, the way IDs involved, and what evidence would settle it. Do not start another corridor. The preview stays.

## Review Focus

1. A service that matches in two pieces must not credit its corridor (Task 1).
2. A corridor whose anchors are all served, but in the wrong order, must not earn credit (Task 1).
3. A composed route that quietly takes a long detour between two sourced stops must be caught, not published (Task 2).
4. A gap label or link containing HTML must appear as text and must not break the Sources dialog (Task 9).
5. A reader switching language with Sources open must see the same gaps in the new language (Task 9).

## Files

| File | Responsibility |
| --- | --- |
| Create `tools/passenger/corridors.mjs` | Pure check: does a matched service contain this ordered subpath? |
| Create `tools/russia/corridors.mjs` | The 22 required rows, their evidence and trace anchors |
| Create `tools/russia/routes.json` | Extra ways for existing relations, and composed services |
| Create `tools/russia/route.py` | Finds non-freight track between ordered nodes, prints way IDs |
| Create `tools/russia/probe.mjs` | Runs one service through the real matcher and explains the failure |
| Create `tools/russia/gaps.mjs` | The gap register, its validation and its Sources HTML |
| Modify `tools/passenger/build.mjs` | Optional corridor crediting, `report.corridors` |
| Modify `tools/russia/{tables,adapter,fetch}.mjs`, `extract.py`, `sources.json` | Selection, evidence, composed services, text |
| Create `tests/passenger-corridors.test.mjs`, `tests/russia-corridors.test.mjs`, `tests/russia-gaps.test.mjs` | Tests for the above |

## Order and early warning

Tasks 1 and 2 build only what is needed to test a corridor. Task 2 ends with a quick look at every risky pair, so a blocker is known before any corridor is finished. Tasks 3 to 5 then complete the riskiest pairs. Tasks 6 to 8 cover the pairs that already have a relation. Tasks 9 and 10 are the disclosure and the release.

Read-only checks made while planning already found a likely answer for each risky pair. They are leads and earn no credit until a task proves them:

| Pair | Lead in the pinned cache |
| --- | --- |
| Vladivostok–Sovetskaya Gavan | Freight siding 755406383 has the same two end nodes as untagged main-line way 1460146048. Freight way 997213836 (two nodes) can be avoided over a 3.3 km path using main-line way 1462152143. Neither replacement is a member of 2323848 or 4440007. |
| Khabarovsk–Neryungri | Donors: 17275074 (Khabarovsk–Skovorodino), 2326569 (Tynda–Blagoveshchensk), 2333761 (Tynda–Neryungri) |
| Samara–Novy Urengoy | Donors: 17714601 (Samara–Ufa), 13364029 (Ufa–Chelyabinsk–Tyumen–Surgut–Novy Urengoy) |
| Samara–Adler | 17633460 (117Й) calls at Penza, Rostov, Tuapse and Sochi, matching the required via points |
| Kazan–Adler | Donors: 18344509 (Kazan-2–Saransk–Penza), 17633460 (Penza–Rostov–Adler). 18344509 itself runs via Volgograd, so it cannot serve as the whole route. |

---

### Task 1: Credit corridors from traced geometry

**Files:** Create `tools/passenger/corridors.mjs`, `tools/russia/corridors.mjs`, `tests/passenger-corridors.test.mjs`, `tests/russia-corridors.test.mjs`. Modify `tools/passenger/build.mjs` (`compile`, `emptyReport`), `tools/russia/tables.mjs` (`omissions`, `expected`), `tools/russia/adapter.mjs` (`inventoryIds`), `tests/russia-passenger.test.mjs`.

**Interfaces:**
- Produces `traceCorridor(trace, { service, parts, stops, source }, toleranceMetres) → { points, km } | null`, where `trace` is `{ serviceId: string, stops: string[] }`, stops being OSM node IDs in the service's direction of travel.
- Produces an optional `trace` field (object or `null`) on `expected` rows of kind `corridor`. A row without the field behaves exactly as today.
- Produces `report.corridors: [{ id, serviceId, km, stops }]`, containing credited rows only.
- Produces `corridors: Row[]` in `tools/russia/corridors.mjs`. `Row` is `{ id, number, evidence: { date: 'YYYY-MM-DD', url }, trace, gap }`. `id` is a slug from the table below, `number` the representative train, `gap` a nonempty English reason while `trace` is `null`. The inventory ID is `'corridor-' + id`.

- [ ] **Step 1: Write the shared tests** in `tests/passenger-corridors.test.mjs`, using `fixture()` from `tests/fixtures/passenger.mjs`

```js
const parts = [[[0,0],[1,0],[2,0]]];
const stops = [['a',0],['b',1],['c',2]].map(([id,x]) => ({ id, stationId: id, point: [x,0] }));
const match = { service: { id: 's' }, parts, stops, source: 'osm' };
const run = (ids, change) => traceCorridor({ serviceId: 's', stops: ids }, { ...match, ...change }, 1);

test('a corridor can be a subpath', () => assert.deepEqual(run(['a','b']).points, [[0,0],[1,0]]));
test('wrong order, missing stop, split track and non-OSM track earn nothing', () => {
  assert.equal(run(['b','a']), null);
  assert.equal(run(['a','x']), null);
  assert.equal(run(['a','c'], { parts: [[[0,0],[.9,0]],[[1.1,0],[2,0]]] }), null);
  assert.equal(run(['a','c'], { source: 'official' }), null);
  assert.equal(traceCorridor({ serviceId: 'other', stops: ['a','b'] }, match, 1), null);
});
```

Add `compile` tests on the fixture. Its `slow` service calls at `a`, `c`, `b`, and stop `a` has the ID `slowa`:
  - Row `{ id: 'pair', kind: 'corridor', trace: { serviceId: 'slow', stops: ['slowa','b'] } }` with `pair` added to `slow.inventoryIds` gives `report.audit.missing` without `pair`, and `report.corridors[0].id === 'pair'`.
  - Reversing those two stops, or `trace: null` with a documented omission, gives `missing` containing `pair`, `eligible === false` and nonempty `files`.

- [ ] **Step 2:** Run `node --test tests/passenger-corridors.test.mjs`. Expected: FAIL, module not found.

- [ ] **Step 3: Implement `traceCorridor`** and call it in `compile`, where `covered` already filters `stop` rows. Require at least two anchors, `source === 'osm'` and exactly one part. Each anchor must appear in `stops` in increasing order, and each must project onto the part at or after the previous anchor within the tolerance. Return the slice between the first and last anchor. Pass `rules.stopToleranceMetres ?? 150`.

- [ ] **Step 4:** Run `node --test tests/passenger-corridors.test.mjs tests/passenger-build.test.mjs tests/passenger-inventory.test.mjs`. Expected: PASS.

- [ ] **Step 5: Write the Russia contract test** in `tests/russia-corridors.test.mjs`. Keep this table in the test, independent of `corridors.mjs`. Names are OSM local names. Commas separate calls, and `|` separates accepted alternatives.

```js
const required = {
  'moscow-saint-petersburg': 'Москва-Октябрьская, Тверь, Бологое-Московское, Санкт-Петербург-Главный',
  'moscow-nizhny-novgorod': 'Москва-Ярославская|Восточный вокзал, Владимир, Нижний Новгород-Московский',
  'moscow-voronezh': 'Москва-Пассажирская-Павелецкая, Липецк, Воронеж 1',
  'moscow-bryansk': 'Москва-Пассажирская-Киевская, Сухиничи-Главные, Брянск-Орловский',
  'moscow-rostov': 'Москва-Пассажирская-Казанская, Рязань-2, Лиски, Лихая, Ростов-Главный',
  'moscow-yaroslavl': 'Москва-Ярославская, Александров-1, Ярославль-Главный',
  'moscow-kazan': 'Москва-Пассажирская-Казанская, Муром 1, Канаш, Казань-Пассажирская',
  'saint-petersburg-belgorod': 'Санкт-Петербург-Главный|Санкт-Петербург-Ладожский, Тверь, Орёл, Курск, Белгород',
  'vladivostok-sovetskaya-gavan': 'Владивосток, Хабаровск I, Комсомольск-на-Амуре, Ванино, Советская Гавань-Сортировочная',
  'moscow-chelyabinsk': 'Москва-Пассажирская-Казанская, Рузаевка, Самара, Уфа, Челябинск-Главный',
  'khabarovsk-neryungri': 'Хабаровск I, Белогорск, Сковородино, Тында, Нерюнгри-Пассажирская',
  'grozny-volgograd': 'Грозный, Кизляр, Астрахань 1, Волгоград I',
  'vorkuta-labytnangi': 'Воркута, Сейда, Елецкая, Лабытнанги',
  'moscow-adler': 'Москва-Пассажирская-Казанская, Ростов-Главный, Туапсе-Пассажирская, Сочи, Адлер',
  'moscow-makhachkala': 'Москва-Пассажирская-Павелецкая, Саратов I-Пассажирский, Кизляр, Махачкала',
  'samara-adler': 'Самара, Пенза I, Ростов-Главный, Туапсе-Пассажирская, Сочи, Адлер',
  'kazan-adler': 'Казань-Пассажирская|Казань-2, Саранск, Пенза I, Ростов-Главный, Краснодар-1, Сочи, Адлер',
  'samara-novy-urengoy': 'Самара, Уфа, Челябинск-Главный, Тюмень, Сургут, Ноябрьск 1|Ноябрьск 2, Новый Уренгой',
  'moscow-vladivostok': 'Москва-Ярославская, Екатеринбург-Пассажирский, Новосибирск-Главный, Чита II, Хабаровск I, Владивосток',
  'moscow-murmansk': 'Москва-Октябрьская, Санкт-Петербург-Ладожский, Петрозаводск, Мурманск',
  'moscow-labytnangi': 'Москва-Ярославская, Коноша-1, Котлас-Южный, Печора, Елецкая, Лабытнанги',
  'saint-petersburg-adler': 'Санкт-Петербург-Главный, Тверь, Ростов-Главный, Туапсе-Пассажирская, Сочи, Адлер',
};
```

Tests to write:
  - `corridors.map(r => r.id)` has the same 22 members as `Object.keys(required)`, with no duplicates. `expected` holds exactly those 22 corridor rows, with the `corridor-` prefix.
  - Each row has an ISO evidence date from 2026, an `https:` URL and a `number`. A row has either a trace or a nonempty `gap`, never both.
  - With the cache present (`skip` as in `russia-passenger.test.mjs`), create one test per traced row named `corridor <id>`. Read the adapter once and share it. Run `match` for the trace's service, then assert that `traceCorridor` returns a path. Map the anchors to names with `places[stationId].name.split(' / ')[0]`, and assert they equal the required calls in the listed or reversed order.

If a dated timetable proves that a listed via point is wrong, change the table in the same commit and cite the timetable. Endpoints change only with the owner's approval.

- [ ] **Step 6: Fill `corridors.mjs`.** Take evidence links from the design table. Open each link and record the service date it shows. The eight pairs already shown get traces now. The other 14 get `trace: null` and a `gap`.

| Row | Service | Anchors, in service direction |
| --- | --- | --- |
| moscow-saint-petersburg | 17401662 (Аврора, because Red Arrow has no intermediate calls) | 1987671301, 359364500, 1987608516, 2367272083 |
| moscow-nizhny-novgorod | 17339609 | 2016683788, 11260326403, 11232496236 |
| moscow-voronezh | 2294487 | 10675026534, 10611308251, 2779844896 |
| moscow-bryansk | 1757300 | 1165052420, 11450063018, 2036749085 |
| moscow-rostov | 17765869 | 2012751848, 3820802355, 11335990714, 1940177031, 2023211061 |
| moscow-yaroslavl | 11758128 | 235792497, 2016526778, 2016683785 |
| moscow-chelyabinsk | 17714601 | 1198586923, 5484216079, 904558174, 2808965655, 2023211057 |
| moscow-vladivostok | 17275074 | 2016683785, 3267387496, 2005072357, 3747172932, 8985689250, 3204162814 |

- [ ] **Step 7: Connect the tables.** In `tables.mjs`, build the corridor rows and their omissions from `corridors`, and drop the 12 old corridor names from `omissions`. Keep their links in `sources.json` for Task 9. In the adapter, add each credited corridor ID to its service's `inventoryIds`. Update `tests/russia-passenger.test.mjs`: the inventory test expects `corridor-samara-adler`, and its synthetic patterns include the credited corridor IDs.

- [ ] **Step 8:** At the same time, run `node --test tests/russia-corridors.test.mjs tests/russia-passenger.test.mjs` and `node tools/passenger/build.mjs russia downloads/russia/check`. Expected: PASS, eight corridor tests run, and the build prints `preview`. In `downloads/russia/report.json`, `corridors.length` is 8, `validation` is `[]`, and 14 `corridor-` rows are missing. The files in `downloads/russia/check` match `data/russia` apart from line endings.

- [ ] **Step 9:** Commit "Credit Russia corridors from traced track".

---

### Task 2: Composed routes, and a first look at every risky pair

**Files:** Create `tools/russia/routes.json`, `tools/russia/route.py`, `tools/russia/probe.mjs`. Modify `tools/russia/{extract.py,fetch.mjs,adapter.mjs,README.md}`, `tests/russia-corridors.test.mjs`, `tests/russia-fetch.test.mjs`.

**Interfaces:**
- `routes.json` is `{ connectors: { [relationId]: { ways: number[], evidence } }, composed: { [serviceId]: { ref, from, to, operator, stops: [nodeId, name][], donors: number[], ways: number[], evidence } } }`. Composed IDs start with `composed-`. It starts with both objects empty.
- `python tools/russia/route.py <nodeId> <nodeId> ...` prints, for each leg, the km, the ratio to the straight-line distance, and the ordered way IDs with their `service` tag. It exits 1 on a leg with no path. `python tools/russia/route.py --find <text>` prints ID, name and coordinates of matching track nodes.
- `node tools/russia/probe.mjs <serviceId>` prints `OK <km>`, or the matcher's issue code with the failing stop's name and node ID, then the service's member ways within 500 m of it with their tags and whether they are eligible.
- `node tools/russia/fetch.mjs --extract` skips the downloads and checksums and only rebuilds `selected.json`.

- [ ] **Step 1: Write failing tests.**
  - `routes.json`: every entry has nonempty `evidence` and unique integer way IDs, and every composed ID starts with `composed-` and is selected in `tables.mjs`.
  - `tests/russia-fetch.test.mjs`: a new export `extractArguments(selection)` returns only numeric relation IDs, so `composed-x` is left out.
  - With the cache present, every connector way and composed way is in `selected.json` with that service ID and is neither `usage=freight` nor `passenger=no`.
- [ ] **Step 2:** Run both test files. Expected: FAIL on the missing file and export.
- [ ] **Step 3: Implement the extraction.** `extract.py` reads `routes.json` from its own folder. A connector adds the service ID to those ways. A composed service takes the member ways of all its donors plus `ways`, and is written to `routes` with `tags` `{ route: 'train', ref, from, to, operator }` and its stops. The listed name is used where the OSM node has none. Assert that every listed way exists, is `railway=rail` and is neither freight nor `passenger=no`. Ways come from `rail-relations.osm.pbf`, which holds all route members in the country. If a needed way is not in it, fetch that exact ID from the national file the way `tikhvin.osm.pbf` is made, in the background.
- [ ] **Step 4: Implement `route.py`** as Dijkstra over `rail-relations.osm.pbf`. Skip freight and `passenger=no` ways, and multiply the cost of `siding`, `spur` and `yard` ways by 5 so that main track wins. Print `REVIEW` on a leg whose km exceed twice the straight line. Loading and one long route took well under 90 seconds while planning.
- [ ] **Step 5: Implement `probe.mjs`** with the adapter's `read` and the shared `match`, choosing candidate ways as `trace` does in `build.mjs`.
- [ ] **Step 6:** Run `node tools/russia/fetch.mjs --extract`, then both test files. Expected: PASS, and `selected.json` is unchanged, by SHA-256 before and after.
- [ ] **Step 7: Look at the five riskiest pairs.** Run these at the same time, with node IDs from `--find` and the donor relations:
  - Vladivostok, Khabarovsk I, Komsomolsk, Vanino, Sovetskaya Gavan-Sortirovochnaya
  - Khabarovsk I, Belogorsk, Skovorodino, Tynda, Neryungri
  - Samara, Ufa, Chelyabinsk, Tyumen, Surgut, Noyabrsk, Novy Urengoy
  - Samara, Penza I, Rostov, Tuapse, Sochi, Adler
  - Kazan, Saransk, Penza I, Rostov, Krasnodar-1, Sochi, Adler

  Expected: each prints a path for every leg. Investigate each `REVIEW`. Mountain and coastal legs can be genuinely long. A leg with no path is an untraceable corridor, so apply the stop rule now.
- [ ] **Step 8:** Describe the three tools and `routes.json` in `tools/russia/README.md`. Commit "Add composed routes and trace tools for Russia". Report the five results to the coordinator.

---

### Corridor procedure (Tasks 3 to 8)

Each corridor in Tasks 3 to 8 follows these steps. The task supplies the pair, the starting point and the known problem.

- [ ] **A. Evidence.** Open the design's dated link. Confirm that the service recurs, and its terminals, direction and via points. Add the links to `sources.json` under `evidence`, with a key equal to the corridor ID. If the page has expired, find the same service on a current dated operator or timetable page.
- [ ] **B. Red test.** Add the row's `trace` and remove its `gap`. Run `node --test --test-name-pattern="corridor <id>" tests/russia-corridors.test.mjs`. Expected: FAIL.
- [ ] **C. Select.** Add the service to `tables.mjs` with `add('icr', '<corridor id>', [['<from> – <to>', <service id>]])`, and `<from> – <to>` to the `icr` branch list. Run `node tools/russia/fetch.mjs --extract`.
- [ ] **D. Trace.** Run `node tools/russia/probe.mjs <service id>` and fix the first failure only, with the narrowest fix that has evidence:
  - Stop on a member way tagged `siding`, `spur` or `yard`: add that way to `stationTracks` for this service.
  - Relation misses a main-line way or uses a freight way: add the replacement from `route.py` to `connectors`, with the end nodes as evidence.
  - Reversal: add a `reverseAtStopIds` entry only if the timetable shows the train reversing there, or the relation lists the approach ways twice.
  - Stop out of order in the relation: reorder it in the adapter with a guard that throws if the source changes, as for relation 4520665.
  - A stop off the track, with no eligible way within 1 m: drop that intermediate call for this service if it is not a required via point. Otherwise apply the stop rule.

  Repeat until `OK`. The stop rule counts these attempts.
- [ ] **E. Green test.** Repeat B. Expected: PASS.

Each task then ends with:

- [ ] **F. Checks,** at the same time: `node --test tests/russia-corridors.test.mjs tests/russia-passenger.test.mjs tests/russia-fetch.test.mjs`, and `node tools/passenger/build.mjs russia downloads/russia/check`. Expected: PASS, `validation: []`, the task's rows in `report.corridors`, and every earlier row still there. Check that each new row's `km` is plausible against the published distance.
- [ ] **G. Commit** source, tables and tests with the task's message. Leave `data/russia` alone until Task 9, which avoids six commits of generated files.

### Task 3: Vladivostok–Sovetskaya Gavan

Row `vladivostok-sovetskaya-gavan`, service 2323848 (351Э), with 4440007 as the opposite direction if it traces more cleanly.

Follow the corridor procedure with these additions:
- Before step B, add a test that no way with ID 755406383 or 997213836 is eligible for the service: both stay out of `stationTracks` and `connectors`, and both keep `usage=freight` in `selected.json`.
- Add way 1460146048 as a connector. It joins nodes 3399047853 and 13391605911, exactly the ends of siding 755406383.
- For 997213836, run `route.py` between the last member-way nodes on the main line either side of it. The lead is main-line way 1462152143. Prefer a path that stays on the main line, since the relation's own path leaves it for sidings.
- The first unmatched stop is the origin, so review the Vladivostok station track first.

Commit "Trace Vladivostok–Sovetskaya Gavan on passenger track".

### Task 4: Khabarovsk–Neryungri and Samara–Novy Urengoy

Use services `composed-khabarovsk-neryungri` (325Э) and `composed-samara-novy-urengoy` (144Й), with the donors in the table above. In step C, write the composed entry in `routes.json`, listing the dated timetable's calls in order as stops.

- Neryungri terminal node: 1626816467. Novy Urengoy: 12327440780.
- Check the train's direction through Skovorodino and the Bamovskaya junction against the timetable's times. Allow a reversal only if the call order requires it.
- The December timetable describes 325Э and 144Й. If its terminal differs from the required one in that direction (the design notes that 325/326 have different endpoints), use the direction that serves both required terminals.
- Use all of the timetable's calls, not only the required via points, so that a detour cannot pass.

Commit "Compose Khabarovsk–Neryungri and Samara–Novy Urengoy from passenger track".

### Task 5: Samara–Adler and Kazan–Adler

- `samara-adler`: 17633460 (117Й) is the regular equivalent the design allows. Confirm its dated service, since evidence for 337/338 alone does not cover it. Known failure: the Samara stop 904558174 is unmatched. Service 17714601 already uses that stop, so compare its `stationTracks`.
- `kazan-adler`: `composed-kazan-adler` (385/386), donors 18344509 and 17633460. Pin the Kazan terminal from the timetable. Check at Penza I that the join between the two donors follows the timetable's direction.

Commit "Trace Samara–Adler and Kazan–Adler".

**Checkpoint:** all five riskiest pairs are done. Report this to the coordinator before Task 6.

### Task 6: Moscow–Adler and Saint Petersburg–Adler

- `moscow-adler`: 17601612 (102М), or 1181383 (104В). Known failure: a reversal at Liski. Compare the member ways with the published Moscow–Novorossiysk service 17765869, which passes Liski. A missing bypass way is a connector, not a reversal.
- `saint-petersburg-adler`: 17338862 (036С), which runs Adler to Saint Petersburg. Known failure: Vyshny Volochyok is unmatched.

Commit "Trace Moscow–Adler and Saint Petersburg–Adler".

### Task 7: Vorkuta–Labytnangi and Moscow–Labytnangi

- `vorkuta-labytnangi`: 18539076, shown with the current number 353Я once its calls are compared with the dated listing. The relation calls at Chum, Seida, then Chum again, so a reversal at Seida is expected and needs timetable evidence.
- `moscow-labytnangi`: 18533603 (022Я). Known failure: Vologda I is unmatched. Service 11758128 already uses that station.
- Both share the branch from Chum to Labytnangi, terminal node 12490656284. Fix it once and reuse the way list.

Commit "Trace Vorkuta–Labytnangi and Moscow–Labytnangi".

### Task 8: The remaining five pairs

- `grozny-volgograd`: 17560631 (301С), Volgograd I to Grozny. The first failure is Volgograd I, which service 17410851 already uses.
- `moscow-makhachkala`: 17557654 (085В), credited up to Makhachkala on the way to Derbent. Known failure: Umyot.
- `moscow-kazan`: 15814678 (002Й), with 19212673 as the alternative. Known failures: a reversal at Kanash on the first, Kazan-Passazhirskaya on the second.
- `saint-petersburg-belgorod`: 17338632 (030У) or 17138628 (120В). Known failure: Oryol. Keep the Saint Petersburg terminal the timetable gives.
- `moscow-murmansk`: 1186671 (015А), which runs Murmansk to Moscow. Known failure: Olenegorsk.

Do them in this order. After step F, assert in `tests/russia-corridors.test.mjs` that all 22 rows have a trace.

Commit "Trace the last five Russia corridors".

---

### Task 9: Gap register and Sources in three languages

**Files:** Create `tools/russia/gaps.mjs`, `tests/russia-gaps.test.mjs`. Modify `tools/russia/{tables,adapter}.mjs`, `tools/russia/coverage.md`, `tests/russia-corridors.test.mjs`, `data/russia/{map,zh,ja}.js`.

**Interfaces:**
- `gaps: Gap[]`, where `Gap` is `{ id, category, disposition, label: {en,zh,ja}, reason: {en,zh,ja}, url }`. `category` is `system`, `service`, `station` or `construction`. `disposition` is `outside-scope`, `represented` or `unresolved`.
- `validateGaps(gaps) → string[]` returns errors. `renderGaps(gaps, lang) → string` returns HTML, one `<li data-gap="<id>">` per gap, grouped by category under a heading, with label, disposition, reason and link.

- [ ] **Step 1: Write failing tests** in `tests/russia-gaps.test.mjs`:
  - `validateGaps(gaps)` is `[]`. It reports a duplicate ID, an empty translation, an unknown category or disposition, and a URL that is not `https:`.
  - Every non-corridor key of `omissions` is a gap ID. That covers all 73 systems and the two missing construction rows.
  - The register includes the named findings listed in Step 3.
  - `renderGaps([{ ...gaps[0], label: { en: '<b>&"', zh: 'x', ja: 'x' } }], 'en')` contains `&lt;b&gt;&amp;&quot;` and no `<b>`.
  - In the published `data/russia` files, the ordered `data-gap` IDs in Sources are equal in English, Chinese and Japanese and equal `gaps.map(g => g.id)`. Each version contains `22`, both dates (coverage and 1 December 2026 snapshot), and the OpenStreetMap credit.
- [ ] **Step 2:** Run the file. Expected: FAIL, module not found.
- [ ] **Step 3: Write the register.** Move the 73 systems and two construction rows out of `omissions` and derive `omissions` from the register, so there is one source. Take links from `sources.json`. Keep operator names in Russian, and translate cities and reasons. Add these findings from the coverage notes and the reconnaissance:
  - Represented by another train on the same corridor: 61/62, Aurora 745/746 and 749/750, 391/392, 643, 83/84, 85/86. Include 337/338 if 117/118 represents Samara–Adler.
  - Unresolved: the Kazan tram 1 endpoint discrepancy. Other Irkutsk tram patterns.
  - Outside scope: Saint Petersburg tram 22 (opened after the snapshot, already one of the 73), Sapsan 763/764, track beyond the last domestic stop of the Minsk, Vitebsk, Ulaanbaatar and Dushanbe trains, individual timetable variants among RZD's 627 announced pairs, Novocherkassk trams 1 and 3, Pyatigorsk tram 6, Volchansk trams, and the closed Park Pobedy boarding stop.
  - One `station` entry naming each federal subject that still has no mapped station. Recompute this with the point-in-polygon method in recon section 4. It was 16 of 83 before the new corridors.
  - Anything found in Tasks 2 to 8.
- [ ] **Step 4: Write the text.** `adapter.mjs` throws if `validateGaps` returns errors. Sources is the scope, the evidence paragraph, `renderGaps`, then the existing links. The English scope opens exactly: "This map covers 22 main intercity corridors. Other passenger rail coverage varies. Known gaps are listed below." The Chinese opens "本图收录 22 条主要城际铁路走廊，其他客运铁路的覆盖程度不一。已知缺漏列于下方。" The Japanese opens "この地図は主要な都市間路線22区間を収録しています。その他の旅客鉄道の掲載範囲は一様ではありません。既知の未掲載項目は以下のとおりです。" Keep the existing sentences on metro networks, clipped international services, how figures are counted, and excluded territory. Change the map date and evidence wording to the build date.
- [ ] **Step 5: Build** with `node tools/passenger/build.mjs russia`. Expected: `preview`, with 22 rows in `report.corridors`, no missing `corridor-` row, 73 missing systems and `validation: []`.
- [ ] **Step 6: Add the published-track test** to `tests/russia-corridors.test.mjs`. For each corridor, find the emitted line in `data/russia/map.js` by name and assert that it serves the required calls. Decode its pieces with `RailMaps.piecesOf`, join piece vertices less than 5 m apart, and assert that the first and last calls are connected. This test needs no download.
- [ ] **Step 7:** At the same time, run `node --test tests/russia-gaps.test.mjs tests/russia-corridors.test.mjs tests/russia-passenger.test.mjs` and `node tests/check-data.mjs`. Expected: PASS, and no errors or missing translations.
- [ ] **Step 8: Check in a browser.** Serve with `python -m http.server 8000`. For `?map=russia&lang=en`, `zh` and `ja`, open Sources and confirm the scope sentence, that the list scrolls and its links work, and that the number of `[data-gap]` items equals `gaps.length`. With Sources open, switch language and confirm that the same IDs appear in the new language. Save three screenshots under `.superpowers/russia-release/`. The preview banner is still expected.
- [ ] **Step 9:** Update the counts and gaps in `tools/russia/coverage.md` from the report. Commit "List Russia's known gaps in Sources and publish the 22 corridors".

---

### Task 10: Remove the preview marking

**Files:** Modify `tools/russia/tables.mjs`, `js/maps.js:8`, `index.html:8,15,70`, `README.md:4-6,54-59`, `SCREENSHOTS.md:27`, `tools/russia/{README,coverage}.md`, `tools/russia/adapter.mjs` (About text), `tests/{russia-passenger,russia-corridors}.test.mjs`, `data/russia/{map,zh,ja}.js`, `screenshots/russia.png`.

Start only when Tasks 1 to 9 are committed and their checks pass.

- [ ] **Step 1: Change the tests first.**
  - The Russia entry in `js/maps.js` has neither `preview` nor `listed`, and `visibleMaps(maps, 'china')` still includes it.
  - `expected` contains no `system` rows. Its required rows are the 22 corridors, plus the branch and construction rows as today.
  - Removing any one corridor's credit makes `audit` ineligible. Loop over all 22.
  - The subtitles in `data/russia/{map,zh,ja}.js` do not start with `Preview`, `预览` or `プレビュー`.
  - Leave `previewSwitch` in `tests/maps.test.mjs` and the preview tests in `tests/passenger-build.test.mjs` unchanged. They protect other maps.
- [ ] **Step 2:** Run `node --test tests/russia-passenger.test.mjs tests/russia-corridors.test.mjs`. Expected: FAIL on the flag, system rows and subtitles.
- [ ] **Step 3: Switch over.** Leave gaps with category `system` out of `expected` and `omissions`. They remain in the register and Sources. Remove both registry fields. Remove "(preview)" and the preview wording from the listed public files, and state the 22-corridor scope there. Correct the outdated claim in `coverage.md` that Russia is hidden from the selector. Keep the banner code in `index.html`.
- [ ] **Step 4: Prove the build is reproducible.** Run `node tools/russia/fetch.mjs` in full, which verifies both checksums. Then run `node tools/passenger/build.mjs russia` and `node tools/passenger/build.mjs russia downloads/russia/check` one after the other, because both write `downloads/russia/report.json`. Expected: both print `eligible`, and the three files have the same SHA-256 in both folders. The report shows `eligible: true`, 22 corridors, no missing corridor and `validation: []`.
- [ ] **Step 5: Run the full checks** at the same time: `node --test 'tests/*.test.mjs'` and `node tests/check-data.mjs`. Expected: only the two known US cache failures, and no data errors. `git status` shows no change under `data/china`, `data/japan` or `data/us`.
- [ ] **Step 6: Record browser evidence** in English, Chinese and Japanese: Russia opens from the selector and from `?map=russia&lang=<lang>`, `#previewNotice` is hidden, and the subtitle has no preview prefix. Open Sources once more in each language. Select one new line, such as Vladivostok–Sovetskaya Gavan, and confirm that it draws without a gap. Save the screenshots with those of Task 9, and replace `screenshots/russia.png`.
- [ ] **Step 7:** Commit "Release the Russia map with 22 main intercity corridors". Report the evidence for each of the design's three acceptance criteria. Pushing, merging and deploying wait for the owner.
