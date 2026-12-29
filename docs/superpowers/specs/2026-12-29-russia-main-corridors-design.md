# Russia main intercity corridors

Design for owner approval · 29 December 2026 · `list-russia`

## Intent and decisions

Complete the main intercity corridors on the Russia map, then remove its preview marking. The owner chose all 22 pairs in definition B of [the reconnaissance report](<D:/Projects/reviews/3d-railway-russia-recon.md:107>) and requires a list of remaining gaps in Sources. The owner has not provided a timing rationale.

The coordinator’s calls are to make the 22 pairs the Russia-specific eligibility requirement, disclose other gaps including the 73 system audit rows in English, Simplified Chinese and Japanese, preserve other maps’ audit rules, and keep both Russia preview indicators until all required corridors trace. Use verified track geometry throughout.

The release covers recurring public intercity service on the domestic part of each approved alignment, with a dated reference and at least one representative direction. Every train timetable, direction, platform, service variant, suburban system, urban system, freight route or proposed line lies outside the release requirement. Existing routes and the project’s territory policy still apply. A successful build that skips a required corridor, quietly draws a guessed connection, or suppresses a warning while the audit fails would fail this design.

## Approaches

| Corridor scope | What it covers and trades off |
| --- | --- |
| 8 demand pairs | Moscow–Saint Petersburg, Moscow–Nizhny Novgorod, Moscow–Voronezh, Moscow–Bryansk, Moscow–Rostov-on-Don, Moscow–Yaroslavl, Moscow–Kazan and Saint Petersburg–Belgorod. The union of two dated demand publications is quick to verify but places most of the work around Moscow. The list uses all distinct domestic pairs explicitly named in the two lead rankings. [Summer 2026 rail demand release](https://www.vedomosti.ru/press_releases/2026/09/21/rzhd--tsifrovie-passazhirskie-resheniya-i-servis-puteshestvii-tutu-podveli-itogi-letnego-sezona) · [RZD half-year double-decker rankings](https://t.me/s/telerzd/8339) |
| 12 demand and geographic pairs | The eight above plus Moscow–Vladivostok, Moscow–Murmansk, Moscow–Labytnangi and Saint Petersburg–Adler. This intermediate scope adds national reach but leaves gaps such as Neryungri and Sovetskaya Gavan outside the gate. |
| **22 pairs, owner choice** | The 12 above plus the ten additional distinct city pairs represented by the historical corridor audit rows, as listed below. The audit had 12 rows, two of which both describe Moscow–Saint Petersburg variants already counted in the eight. This scope preserves the demand leaders, geographic anchors and independently recorded gaps. It requires more tracing and source work. |

**Audit mechanism, coordinator’s call.** Use a Russia-specific list of required corridor IDs, with a separate Russia register for broader findings and disclosed omissions. This produces a clear release denominator while preserving the existing generic audit. Section 7 also considers an adapter opt-in that stores required and disclosure rows in one registry and derives explicit subsets at the adapter boundary. That could keep related evidence together, but needs extra partition validation and gives a misleading impression if the combined count is displayed as a release denominator. Either structure must keep required rows subject to the shared corridor rules. Keep the current classifications of missing systems and corridors.

## What counts as shown

A stable, direction-independent pair ID is earned by **one continuous, published intercity alignment** from the named station area at one end to the named station area at the other, in the order established by a dated recurring service. The evidence record gives the service and date, the actual endpoint stations, distinguishing via points, OSM relation/way IDs, and any scoped exceptions with their sources. A test must find the required pair on an actual emitted line or a verified continuous subpath of it, check ordered endpoint and via-point anchors, and confirm the traced result rather than a hand-set status. Loose collections of tracks, endpoint coincidence alone and geometry outside the published path give no credit.

A longer service can represent a pair between two stops on that service. Its continuous subpath must match the sourced corridor. Existing Bryansk, Rostov-on-Don and Yaroslavl geometry can count this way without needing a dedicated selector entry. The diagnostic 250 m comparisons in recon established plausible reuse. Release checks must verify the selected rendered route and sourced station/route identities. Any boarding-position correction needed for the underlying trace must be documented and scoped, with the production matcher’s tolerance preserved. The builder may choose another supported regular service or direction if it meets the same endpoints and via evidence.

Moscow–Saint Petersburg needs one representative, such as the existing Red Arrow or Aurora alignment, so 61/62 and separate Aurora departures 745/746 and 749/750 need no individual entries. Moscow–Chelyabinsk can use 013У without 391/392. Vorkuta–Labytnangi must be present as a corridor, and its historic 643 label need not appear. Use a current operating pattern such as the dated 353Я listing and verify any reuse of the legacy relation. Moscow–Makhachkala can be the verified subpath of a Moscow–Derbent service through Makhachkala.

### Owner decision: border gaps on Moscow–Makhachkala

Decided 29 December 2026. The year-round Moscow–Derbent service 085В crosses about 95 km of Kazakhstan, so its track inside Russia is in three pieces. The owner approved crediting this pair with exactly two declared border gaps:

1. between Кайсацкая and Эльтон
2. between Эльтон and Верхний Баскунчак

Draw only the Russian pieces, leave both gaps empty, and explain them in Sources in English, Simplified Chinese and Japanese. The full track, including the part abroad, must still trace without a break. The pieces inside Russia must break at those two places and nowhere else, so an undeclared, extra, missing or moved break gives no credit. This is an exception to “one continuous, published intercity alignment” for this pair only. The rules for the other 21 pairs and for other maps are unchanged.

## Required pairs and current evidence

Baseline is `c256244` and the pinned 1 December 2026 OSM snapshot. Eight pairs currently have a representative or a plausible trace on existing published through-service track. Fourteen are missing or partial. In the evidence column, candidate IDs indicate where to investigate. A candidate still needs matching and validation, including the existing eight. The rows and evidence below derive from [recon section 7](<D:/Projects/reviews/3d-railway-russia-recon.md:107>), `tools/russia/tables.mjs`, `tools/russia/sources.json` and `downloads/russia/report.json`.

| Required pair | Today | Representative or trace required for credit |
| --- | --- | --- |
| Moscow–Saint Petersburg | Shown | Moscow Oktyabrskaya to Saint Petersburg Glavny on the main line via Tver and Bologoye. Published Red Arrow 8371535 or equivalent. [RZD](https://t.me/s/telerzd/8339) |
| Moscow–Nizhny Novgorod | Shown | Burevestnik from a served Moscow terminal to Nizhny Novgorod Moskovsky via Vladimir, using 17339609, 17339602 or 17339604. [RZD magazine](https://rzdtour.com/assets/pdf/rzd-mag/RZD_Mag_01_2026.pdf#page=38) |
| Moscow–Voronezh | Shown | Moscow Paveletsky to Voronezh I on 025Я, published relation 2294487. Anchor the route to its sourced calls. [RZD](https://t.me/s/telerzd/8339) |
| Moscow–Bryansk | Shown through | Moscow Kievsky to Bryansk Orlovsky on the published Moscow–Klimov subpath, 1757300, checked against 108М candidate 17085727. [RZD](https://t.me/s/telerzd/8339) |
| Moscow–Rostov-on-Don | Shown through | Moscow Kazansky to Rostov Glavny on 265Э Moscow–Novorossiysk, 17765869, checked against 019С candidate 17284763 including its ordered stops. [Summer demand release](https://www.vedomosti.ru/press_releases/2026/09/21/rzhd--tsifrovie-passazhirskie-resheniya-i-servis-puteshestvii-tutu-podveli-itogi-letnego-sezona) |
| Moscow–Yaroslavl | Shown through | Moscow Yaroslavsky to Yaroslavl Glavny on Arkhangelsk–Moscow 11758128, checked against 105Я candidate 17271945. [RZD launch](https://www.youtube.com/watch?v=4lFkIbhbKyc) |
| Moscow–Kazan | Missing | Moscow Kazansky to Kazan Passazhirskaya on a sourced regular service. Candidates 15814678 and 19212673 hit a reversal at Kanash or an unmatched Kazan stop. [Summer demand release](https://www.vedomosti.ru/press_releases/2026/09/21/rzhd--tsifrovie-passazhirskie-resheniya-i-servis-puteshestvii-tutu-podveli-itogi-letnego-sezona) |
| Saint Petersburg–Belgorod | Missing | Saint Petersburg to Belgorod via Oryol on a supported regular service. Pin the Saint Petersburg terminal for that service. Candidates 17138628 and 17338632 fail at Oryol. [RZD](https://t.me/s/telerzd/8339) |
| Vladivostok–Sovetskaya Gavan | Missing | Владивосток to Советская Гавань-Сортировочная via Komsomolsk-on-Amur and Vanino on 351/352. Candidates 2323848 and 4440007 require stop fixes and review of freight-tagged ways. [December timetable](https://rasp.yandex.ru/thread/R_351YE_112?departure_from=2026-12-18) |
| Moscow–Chelyabinsk | Shown | Moscow Kazansky to Chelyabinsk Glavny on published 013У, 17714601, preserving its verified route-specific handling. [FPC corridor evidence](https://ar2024.fpc.ru/ru/performance-review/key-projects-2024) |
| Khabarovsk–Neryungri | Partial | Khabarovsk I to Neryungri Passazhirskaya via Belogorsk, Skovorodino and Tynda in the evidenced direction. Check the asymmetric 325/326 endpoints. No matching relation was found. [December timetable](https://rasp.yandex.ru/thread/R_325YE_112?departure_from=2026-12-22) |
| Grozny–Volgograd | Partial | Grozny to Volgograd I via Kizlyar and Astrakhan on 301/302. Candidates 17560631 and 17560630 fail on terminal joins. [December timetable](https://rasp.yandex.ru/thread/R_301S_112?departure_from=2026-12-23) |
| Vorkuta–Labytnangi | Missing | Vorkuta to Labytnangi on the direct service, including the connection to the Polar Urals branch. Compare 353Я calls with legacy candidates 1639087 and 18539076, both of which fail on origin stops. [December bookings](https://travel.yandex.ru/trains/vorkuta--labytnangi/) |
| Moscow–Adler | Partial | Moscow to Adler on a regular service with its actual Black Sea alignment via Tuapse and Sochi. No exact 83/84 relation. Alternative 1181383 or 17601612 needs review at Liski. [RZD service notice](https://t.me/s/skzd_official?before=4373) |
| Moscow–Makhachkala | Partial | Moscow Paveletsky to Makhachkala via Saratov and Kizlyar on the Moscow–Derbent service. Candidate 17557654 fails at Umyot. [December timetable](https://rasp.yandex.ru/thread/R_085V_112?departure_from=2026-12-26) |
| Samara–Adler | Missing | Samara to Adler via Penza, Rostov-on-Don and the Black Sea coast on 337/338, or a regular equivalent with sourced via points. No exact 337/338 relation. Compare 117/118 candidate 17633460 before reuse. [RZD launch](https://t.me/s/telerzd?before=8500) |
| Kazan–Adler | Missing | Kazan to Adler via Saransk, Penza, Rostov-on-Don and Sochi on 385/386 or a verified equivalent. No matching relation found. [Gorky Railway](https://t.me/s/pro_gzd/5249) |
| Samara–Novy Urengoy | Missing | Samara to Novy Urengoy on 143/144 via Ufa, Chelyabinsk, Tyumen, Surgut and Noyabrsk. No matching relation found. [December timetable](https://rasp.yandex.ru/thread/R_144J_112?departure_from=2026-12-23) |
| Moscow–Vladivostok | Shown | Moscow Yaroslavsky to Vladivostok on published Rossiya 17275074, or independently verified 010Н 8382148. Check the selected Trans-Siberian service’s actual via points. [December timetable](https://rasp.yandex.ru/thread/R_002YE_112?departure_from=2026-12-29) |
| Moscow–Murmansk | Partial | Moscow Oktyabrskaya to Murmansk via Saint Petersburg Ladozhsky and Petrozavodsk on Arktika. Candidate 1186671 fails at Olenegorsk. [December timetable](https://rasp.yandex.ru/thread/R_015A_112?departure_from=2026-12-19) |
| Moscow–Labytnangi | Missing | Moscow Yaroslavsky to Labytnangi via Konosha, Kotlas and the Komi/Polar Urals route. Candidates 18533603 and 1639086 fail on stop joins. [December timetable](https://rasp.yandex.ru/thread/R_022YA_112?departure=2026-12-21) |
| Saint Petersburg–Adler | Missing | Saint Petersburg Glavny to Adler on 35/36 over its dated via sequence, including Tuapse and Sochi. Candidate 17338862 fails at Vyshny Volochyok. [RZD service notice](https://t.me/s/telerzd?before=8787) |

## Data, Sources and release behavior

Use Russia’s dated source register and the compiler’s existing matching, clipping and validation. The Russia adapter maps each required corridor ID to its qualifying representative or subpath. On a compile, each still-missing required ID blocks eligibility. Keep inventory IDs attached to emitted services valid. Check the required inventory against the 22 named rows and record trace evidence for the pair separately from its train number. Existing app and compiler behavior can keep displaying the working preview while an eligible release is being prepared.

The Sources button opens the existing dialog. Generate its English, Simplified Chinese and Japanese text through the Russia adapter and map assets. Use one gap register containing stable IDs, category, disposition, reason, evidence link and translated visible text. Account for each remaining gap in the current inventory, including the 73 system blockers where applicable, and any new gaps found during the build. When several entries are grouped, every individual entry must be identifiable in the localized Sources list. Distinguish out-of-scope services from required gaps still blocking release and from timetable variants whose geometry is already represented. Preserve attribution and show the coverage and OSM snapshot dates. Example opening after the gate passes: “This map covers 22 main intercity corridors. Other passenger rail coverage varies. Known gaps are listed below.”

For disclosure, “remaining gaps” includes named findings in the reconnaissance and coverage notes that sit outside the audit inventory. For example, include Saint Petersburg tram 22’s post-snapshot opening and label Kazan tram 1’s endpoint discrepancy as unresolved. The disclosure check verifies that these entries are published accurately with their evidence and current disposition. Resolving an out-of-scope discrepancy is outside the 22-corridor release gate.

The registry flag controls the browser banner. The compiler’s audit controls the three generated subtitle values. Keep both preview signals until the approved coverage and disclosure checks pass, then regenerate assets and update the registry, public preview wording and relevant test expectations together. Keep the generic preview behavior available for other maps.

## Risks and what the builder can decide

Four service pairs lack a matching relation for the specific service in the pinned discovery index: Khabarovsk–Neryungri 325/326, Samara–Adler 337/338, Kazan–Adler 385/386 and Samara–Novy Urengoy 143/144. Moscow–Adler 83/84 also lacks that numbered relation, though alternative regular services give separate candidates for the city pair. Vladivostok–Sovetskaya Gavan has both terminal stop and freight-tag problems, including ways 755406383 and 997213836. Verify passenger geometry or find a verified alternative alignment. Keep the shared freight exclusion.

The builder can select the representative direction, align sourced station aliases, choose placement of the Russia-specific data and tests in the existing structure, and propose relation-local evidence-based stop or connector repairs. The pinned source is the baseline. Any source update must be reproducible and documented, with redistribution terms checked before use. If an approved corridor cannot be traced with verifiable continuous track, stop and ask the owner whether to wait for better evidence or reconsider the scope. Record the failed pair, attempts and evidence needed. **Preview stays while that decision is pending.**

## Acceptance criteria

1. Verify all 22 required pairs in a reproducible Russia build with dated service evidence and continuous representative traces, zero uncovered required pairs and zero Russia validation errors, and run the Russia and shared data checks.
2. Open Sources in English, Simplified Chinese and Japanese and verify that each version states the 22-corridor scope and publishes the same documented remaining gaps, with reasons and source links.
3. Only after criteria 1 and 2 pass, record browser evidence in English, Simplified Chinese and Japanese that Russia opens from the selector and its direct link, and that the preview banner and generated Preview subtitle are absent.

Verification uses the full `node --test 'tests/*.test.mjs'` suite and `node tests/check-data.mjs`, plus a reproducible compiled audit and localized browser evidence. Compare the full suite against the local recon baseline of 660 passes and two US cache failures. Those known failures are `tests/us-routes.test.mjs:534` (missing real OSM route relations, including Brightline and Alaska Railroad) and `tests/us.test.mjs:404` (no matched Maryland Purple Line construction ways). A repeat of those exact cache failures is reported as baseline. Investigate any other failure. The design itself is the approval gate before planning or implementation.
