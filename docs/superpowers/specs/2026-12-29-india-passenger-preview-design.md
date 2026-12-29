# India passenger rail preview

## Purpose and coverage

Add India to the existing 3D railway map as a clearly labelled national preview. The country ranking used total railway kilometres and included freight. The preview shows selected, regularly scheduled public passenger services as of a stated date. It includes track shared with freight where a mapped passenger service uses it, and excludes freight-only, closed, planned, construction-only, tourist-only and seasonal-only services.

The dated inventory will use Indian Railways timetable corridors and the ministry and operator lists for operating urban systems as its starting points. It will cover intercity, regional and suburban rail, metro and rapid rail, and record other regularly scheduled public rail systems found during review. Each entry will say what is mapped, what is partial or missing, and why. The map will link to the inventory and coverage report. The figures will describe only the mapped operating network and stations.

## Approaches

The owner chose to publish a national preview backed by service references and an explicit list of gaps. The comprehensive-release option would defer India until every operating operator and system in the reviewed inventory could be reconciled against service and geometry sources. That would increase coverage at launch and take more time to reconcile local services and route variants.

## Map and data

The proposed presentation is a listed **India** option in the existing map selector. The map opens at a national view and identifies itself as **India · Passenger rail preview**. The existing layers, station selection, train animation and Sources dialog handle the India data. English, Chinese and Japanese use the existing language mechanism.

Use an India-specific source register, inventory and adapter with the existing passenger-map builder. Keep generated map assets in `data/india/`. Add one entry to `js/maps.js` and keep changes to other shared files limited to an additive hook if the compiler requires one. Use a local server on a verified free port for browser evidence. Work stays in this worktree and is committed locally.

Use public operator and ministry material as evidence for service and stops. Use OpenStreetMap for matching track and stops, with dated and reproducible inputs. The proposed release uses the Open Database License 1.0 for the derived OSM data and uses public-domain Natural Earth for the basemap. Provide the OSM credit and license in the app and with the rebuild materials. Reuse existing tooling and request approval if a new dependency or paid source becomes necessary.

- [Indian Railways Trains at a Glance](https://rb.indianrailways.gov.in/show-directorate/preview/228) and [National Train Enquiry System](https://cris.org.in/loadpage?page=proNTES)
- [Ministry of Housing and Urban Affairs operating metro inventory](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2355883&lang=2&reg=48)
- [Geofabrik India extracts](https://download.geofabrik.de/asia/india.html) and [OpenStreetMap license and attribution](https://www.openstreetmap.org/copyright)
- [Natural Earth terms](https://www.naturalearthdata.com/about/terms-of-use/)

## Acceptance criteria

1. **Verified passenger routes.** The generated map contains source-backed intercity corridors that reach Delhi, Mumbai, Kolkata, Chennai and the Northeast via Guwahati. It includes one regional or suburban service, operating metro routes in at least three cities, and an operating rapid rail route. Every rendered route links through the inventory to public service evidence and has matched OSM geometry and at least two ordered, matching passenger stops. The data checker and India-specific verification pass, including rejection of freight-only and non-operating records.
2. **Published coverage.** A dated inventory assigns each reviewed entry a mapped, partial or omitted status. Each known gap identifies its corridor or system and reason. The map's Sources or About dialog links to that inventory and explains the passenger scope and OSM attribution. Displayed distance and station counts reconcile with the generated mapped operating network by counting shared geometry once and deduplicating stations.
3. **Browser evidence.** From the existing selector and the direct India URL, the map loads with the preview label, working layers, a selectable station and moving train markers. The national view renders at desktop and mobile widths. China, Japan, the United States and Russia still load and render their tracks in the same build. Capture the India views and report the browser checks and any errors.
