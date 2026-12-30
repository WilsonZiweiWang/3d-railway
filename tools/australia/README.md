# Australia passenger railway data

The 29 December 2026 snapshot has 168 mapped lines and 2,728 source-scoped station records. A station served by independently sourced operators can have more than one record. The ranking used to select Australia counted all railway kilometres, including freight. The map shows corridors carrying scheduled public passenger services, including the Ghan, Indian Pacific, Great Southern and Overland. It excludes freight-only track, replacement coaches, closed or proposed lines, and heritage and sightseeing excursions.

## Coverage inventory

| Jurisdiction | Coverage checked | Mapped lines | Station records |
| --- | --- | ---: | ---: |
| Australian Capital Territory | Canberra Light Rail. NSW TrainLink's Canberra Xplorer is included in the NSW row. | 1 | 14 |
| New South Wales | Sydney Trains, Sydney Metro, NSW TrainLink intercity and regional, Sydney and Parramatta Light Rail, and Newcastle Light Rail. The Melbourne and Brisbane XPTs include cross-border stops. | 31 | 441 |
| Northern Territory | The Ghan from Darwin through Katherine and Alice Springs. Counted with Journey Beyond below. | | |
| Queensland | South East Queensland suburban services and G:link. Reverse directions of the same service are grouped. The five Queensland Rail long-distance trains are counted below. | 47 | 183 |
| South Australia | Adelaide Metro trains and trams. Interstate trains are counted with their originating source. | 14 | 121 |
| Tasmania | No eligible through or commuter passenger rail. [Discover Tasmania describes the operating heritage excursions](https://www.discovertasmania.com.au/experiences/stories/heritage-railways/). | 0 | 0 |
| Victoria | V/Line (13), Melbourne suburban trains (18), Melbourne trams (23), and The Overland (1). City Circle tram 35 is classified as a sightseeing service by the publisher. | 55 | 1,776 |
| Western Australia | Transperth's regular suburban lines and three Transwa services in the WA spatial data. The restored Australind is counted below. | 11 | 105 |
| Cross-border and left out of the urban feeds | Queensland Rail's Spirit of Queensland, Tilt Train, Spirit of the Outback, Westlander and Inlander, Journey Beyond's Ghan, Great Southern and Indian Pacific, and Transwa's Australind. | 9 | 88 |
| **Total** | | **168** | **2,728** |

Victoria's source shows two Frankston Line short working patterns with shapes ending 1.68 km before their last advertised stop, Caulfield. Both stop sequences also occur in order on valid Frankston shapes, which supply the mapped coverage. WA's spatial data supplied the regular Transperth rail alignments and the Prospector, AvonLink and MerredinLink. The [Australind is back in passenger service](https://www.transwa.wa.gov.au/plan-your-journey/train-lines/australind) and was matched separately to the national rail data. The long-distance trace discards a missing link instead of drawing a straight line between stations. The QA files produced for the checked snapshot recorded no unresolved links or GTFS patterns. Representative stops and service totals are tested by `tests/australia-map.test.mjs`.

## Sources and terms

- [Transport for NSW Complete GTFS](https://www.data.nsw.gov.au/data/en/dataset/2-timetables-complete-gtfs) is CC BY, with CC BY 4.0 specified in the [Open Data Hub terms](https://opendata.transport.nsw.gov.au/sites/default/files/TfNSW-Open-Data-Portal-Terms.pdf).
- [Transport Victoria GTFS](https://opendata.transport.vic.gov.au/dataset/gtfs-schedule) is CC BY 4.0. Use branches 1, 2, 3 and 10 of the ZIP.
- [Queensland Department of Transport and Main Roads, Translink GTFS](https://www.data.qld.gov.au/dataset/general-transit-feed-specification-gtfs-translink) is CC BY 4.0. Use the South East Queensland bundle.
- [Adelaide Metro GTFS](https://www.adelaidemetro.com.au/developer-info) is CC BY 4.0. Credit Adelaide Metro – Department for Infrastructure and Transport, South Australia.
- [Transport Canberra route and stop data](https://www.transport.act.gov.au/contact-us/information-for-developers) is derived from its CC BY GTFS by the ACT government. Use the Light Rail subset of its ArcGIS route and stop services.
- WA Public Transport Authority [service routes](https://catalogue.data.wa.gov.au/dataset/public-transport-authority-services-bus-routes) and [stops](https://catalogue.data.wa.gov.au/en/dataset/public-transport-authority-stops-bus-stops) are CC BY 4.0. Use these two spatial services for WA.
- [Geoscience Australia Foundation Rail Infrastructure](https://services.ga.gov.au/gis/rest/services/Foundation_Rail_Infrastructure/MapServer), © Commonwealth of Australia (Geoscience Australia), is CC BY 4.0. The figure uses simplified, matched rail alignments and station coordinates derived from that dataset. Natural Earth supplies the public-domain coastline.
- [Queensland Rail Travel](https://www.queenslandrailtravel.com.au/Pages/Network-Map-text-alternative.aspx), [Journey Beyond](https://www.journeybeyondrail.com.au/guest-information/timetables/) and [Transwa](https://www.transwa.wa.gov.au/tickets-times/train-timetables) are verification references for the long-distance itinerary, service names and station lists. Their timetable files and timings are not bundled.

All redistributed transport data is licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The scripts follow the repository's MIT license.

## Rebuild and verify

Run from the repository root with Node.js 22 or later and a system `tar` that can read ZIP files, such as Windows `tar.exe` or `bsdtar`. Cached files live in the ignored `downloads/australia/` directory. The download URLs roll forward with their providers' publication schedules. Keep the input files if reproducing this exact snapshot.

```sh
node tools/australia/fetch.mjs
node tools/australia/sources.mjs
node tools/australia/spatial.mjs
node tools/australia/long-distance.mjs
node tools/australia/build.mjs
node tests/check-data.mjs
node --test tests/*.test.mjs
```

The build writes `downloads/australia/report.json` and `long-distance-issues.json` for coverage checks. Review both when updating upstream inputs. Most station and line names use the original publisher's English names in all three UI languages, which the validator reports as translation warnings.

| Snapshot archive | SHA-256 |
| --- | --- |
| `nsw.zip` | `c53fb3bafc1cf2631ae00db6efdb86647641737259749554ebc4870dcaf3bdce` |
| `vic.zip` | `787c4efb6f92b6ee8cf7f121ff0ef870fef8cadba58ce5119fcb93da4fac1ff3` |
| `qld.zip` | `c5ae3745e734e7dacbcfb957922ea8035be47ab5d9182eef4fbdc1401a66217` |
| `sa.zip` | `cb003312535be132440f0c102d51eefed05a307d9d9bc5ee11d454dad70a42f7` |
