// Lines being built: those with a source that shows construction has started and with a route in OpenStreetMap. Read on 23 December 2026.
// en: unlike the name of any open line. short: the label on the map. becomes: 'hsr', 'cr', 'icr' or 'met', the layer it will join.
// kind: a key of buildingKinds in text.mjs. note: opening dates only as the source gives them. wikidata: only an item about the line itself.
// ways: which OpenStreetMap ways it is, each looked at, see ../building.mjs. between: gaps over 1 km in the route, each {from, to, why}.
export const buildings = [
  {
    en: 'California High-Speed Rail', wikidata: 'Q782093', short: 'California High-Speed Rail', color: '#34d399', kind: 'High-speed rail', becomes: 'hsr',
    ways: [{ name: 'Construction Package', within: [-120.6, 35, -118.8, 37.5] }],
    note: {
      en: 'The first section is to link Merced and Bakersfield; the June 2026 business plan expects passenger trains in 2033. Only the part that OpenStreetMap has as under construction is drawn.',
      zh: '首段将连接Merced与Bakersfield，2026年6月的商业计划预计2033年开始载客。本图只绘出OpenStreetMap标为在建的部分。',
      ja: '最初の区間はMercedとBakersfieldを結び、2026年6月の事業計画では2033年の旅客営業開始を見込んでいます。OpenStreetMapで建設中とされている部分だけを描いています。',
    },
    source: 'https://en.wikipedia.org/wiki/California_High-Speed_Rail',
  },
  {
    en: 'D Line Extension', wikidata: 'Q7989716', short: 'D Line Extension', color: '#a78bfa', kind: 'Subway', becomes: 'met',
    ways: [{ name: 'Metro D Line Extension', within: [-118.5, 34, -118.3, 34.1] }],
    note: {
      en: 'Extends the Los Angeles D Line west through Beverly Hills and Century City to Westwood; LA Metro forecasts the opening for fall 2027.',
      zh: '洛杉矶D线向西延伸，经Beverly Hills和Century City至Westwood，LA Metro预计2027年秋开通。',
      ja: 'ロサンゼルスのD線をBeverly Hills、Century Cityを経てWestwoodまで西へ延ばします。LA Metroは2027年秋の開業を見込んでいます。',
    },
    source: 'https://www.metro.net/purple',
  },
  {
    en: 'SkyLink', wikidata: 'Q104850202', short: 'SkyLink', color: '#67e8f9', kind: 'People mover', becomes: 'met',
    ways: [{ name: 'SkyLink', within: [-118.42, 33.93, -118.36, 33.96], mappedAsOpen: true }],
    note: {
      en: 'People mover of Los Angeles International Airport, linking the terminals with the LAX/Metro Transit Center and the rental car center; it is in testing, with no firm opening date.',
      zh: '洛杉矶国际机场的旅客捷运线，连接航站楼、LAX/Metro Transit Center站和租车中心，目前正在测试，尚无确定的开通日期。',
      ja: 'ロサンゼルス国際空港の旅客輸送システムで、ターミナルとLAX/Metro Transit Center駅、レンタカーセンターを結びます。試験中で、開業日は確定していません。',
    },
    source: 'https://en.wikipedia.org/wiki/SkyLink_(Los_Angeles_International_Airport)',
  },
  {
    en: 'OC Streetcar', wikidata: 'Q39052431', short: 'OC Streetcar', color: '#fb923c', kind: 'Streetcar', becomes: 'met',
    ways: [{ name: 'OC Streetcar', within: [-118, 33.7, -117.8, 33.8], mappedAsOpen: true }],
    note: {
      en: 'Streetcar line in Orange County, California, starting at the Santa Ana Regional Transportation Center; service is due to start in early 2027.',
      zh: '加利福尼亚州橙县的有轨电车线，起点为Santa Ana Regional Transportation Center，计划于2027年初开始运营。',
      ja: 'カリフォルニア州オレンジ郡の路面電車で、Santa Ana Regional Transportation Centerを起点とします。2027年初めに運行を始める予定です。',
    },
    source: 'https://octa.net/programs-projects/projects/rail-projects/oc-streetcar/construction',
  },
  {
    en: 'Eastridge light rail extension', short: 'Eastridge extension', color: '#38bdf8', kind: 'Light rail', becomes: 'met',
    ways: [{ name: 'Alum Rock–Eastridge Corridor', within: [-121.9, 37.3, -121.7, 37.4] }],
    note: {
      en: 'Extends VTA light rail in San Jose from Alum Rock to the Eastridge Transit Center, with a station at Story Road; construction is expected to be completed in 2028.',
      zh: '圣何塞VTA轻轨从Alum Rock延伸至Eastridge Transit Center，途中设Story Road站，预计2028年完工。',
      ja: 'サンノゼのVTAライトレールをAlum RockからEastridge Transit Centerまで延ばし、途中にStory Road駅を設けます。2028年に完成の見込みです。',
    },
    source: 'https://www.vta.org/projects/eastridge-bart-regional-connector',
  },
  {
    en: 'Skyline extension', short: 'Skyline extension', color: '#facc15', kind: 'Metro', becomes: 'met',
    ways: [{ name: 'Honolulu Skyline', within: [-157.92, 21.28, -157.84, 21.36] }],
    note: {
      en: "Third segment of Honolulu's Skyline: three miles of elevated track with six stations, to Civic Center; passenger service is projected for 2031.",
      zh: '檀香山Skyline的第三段，为约4.8公里长的高架线，设6站，通往Civic Center，预计2031年开始载客。',
      ja: 'ホノルルのSkylineの第3区間で、Civic Centerまで約4.8 kmの高架線に6駅を設けます。旅客営業の開始は2031年の見込みです。',
    },
    source: 'https://honolulutransit.org/construction/',
  },

  {
    en: 'Maryland Purple Line', wikidata: 'Q7261432', short: 'Purple Line', color: '#c084fc', kind: 'Light rail', becomes: 'met',
    ways: [{ name: 'Purple Line', within: [-77.11, 38.92, -76.86, 39.02], mappedAsOpen: true }],
    note: {
      en: 'Light rail line with 21 stations between Bethesda and New Carrollton; the contract still says 30 December 2027, but the latest progress report projects an opening on 28 July 2028.',
      zh: 'Bethesda与New Carrollton之间的轻轨线，设21站。合同规定的开通日期仍为2027年12月30日，但最新进度报告预计2028年7月28日开通。',
      ja: 'BethesdaとNew Carrolltonを結ぶライトレールで、21駅を設けます。契約上の開業日は2027年12月30日のままですが、最新の進捗報告は2028年7月28日の開業を見込んでいます。',
    },
    source: 'https://wjla.com/news/local/maryland-purple-line-opening-delay-summer-2028-construction-documents-transit-administration-2027-partners-july-28-light-rail-montgomery-prince-georges-counties-december-30-testing-safety-certification-tracks-wiring-cost-stations-new-carrollton-bethesda',
  },
  {
    en: 'Red Line Extension', wikidata: 'Q138659802', short: 'Red Line Extension', color: '#fb7185', kind: 'Metro', becomes: 'met',
    // The ways left out are a third track beside the two of the line, for its last 2 km, and the crossovers to it.
    ways: [{ name: 'Red Line Exten', within: [-87.66, 41.63, -87.57, 41.73], exceptIds: [1524103154, 1524103155, 1524103157, 1524103158] }],
    note: {
      en: "Extends Chicago's Red Line from 95th Street to 130th Street with four new stations; ground was broken in April 2026, and the hope is to finish by 2030.",
      zh: '芝加哥红线从95th Street延伸至130th Street，新设4站，2026年4月动工，力争2030年前完工。',
      ja: 'シカゴのレッドラインを95th Streetから130th Streetまで延ばし、4駅を新設します。2026年4月に着工し、2030年までの完成を目指しています。',
    },
    source: 'https://abc7chicago.com/post/crews-break-ground-cta-red-line-extension-project-south-side/18957484/',
  },
  {
    en: 'Second Avenue Subway Phase 2', short: 'Second Avenue Subway', color: '#fde047', kind: 'Subway', becomes: 'met',
    ways: [{ name: 'Second Avenue Subway Phase 2', within: [-73.95, 40.782, -73.925, 40.81] }],
    note: {
      en: "Extends New York's Q train north from 96 St, with new stations at 106 St, 116 St and 125 St; it is expected to be fully completed by fall 2032.",
      zh: '纽约地铁Q线从96 St向北延伸，新设106 St、116 St和125 St三站，预计2032年秋前全部完工。',
      ja: 'ニューヨーク市地下鉄Q系統を96 Stから北へ延ばし、106 St、116 St、125 Stの3駅を新設します。2032年秋までに全体が完成する見込みです。',
    },
    source: 'https://www.governor.ny.gov/news/governor-hochul-announces-mta-advances-final-construction-contract-second-avenue-subway-phase',
  },
  {
    en: 'METRO Green Line Extension', wikidata: 'Q7571254', short: 'Green Line Extension', color: '#4ade80', kind: 'Light rail', becomes: 'met',
    ways: [{ name: 'Green Line', within: [-93.47, 44.84, -93.27, 44.99], mappedAsOpen: true }],
    note: {
      en: 'Extends the METRO Green Line from Target Field in Minneapolis to Eden Prairie with 16 stations; trains are due to start on 12 June 2027.',
      zh: 'METRO绿线从明尼阿波利斯的Target Field延伸至Eden Prairie，设16站，计划于2027年6月12日通车。',
      ja: 'METROグリーンラインをミネアポリスのTarget FieldからEden Prairieまで延ばし、16駅を設けます。2027年6月12日に運行を始める予定です。',
    },
    source: 'https://mprnews.org/story/2026/09/26/green-line-extension-to-eden-prairie-southwest-twin-cities-begins-june-2027',
  },
  {
    en: 'Omaha Streetcar', wikidata: 'Q110913509', short: 'Omaha Streetcar', color: '#f472b6', kind: 'Streetcar', becomes: 'met',
    ways: [{ name: 'Omaha Streetcar', within: [-95.99, 41.25, -95.92, 41.27] }],
    note: {
      en: 'Streetcar line under construction in Omaha, Nebraska; passenger service is expected to begin in fall 2028.',
      zh: '内布拉斯加州奥马哈在建的有轨电车线，预计2028年秋开始载客。',
      ja: 'ネブラスカ州オマハで建設中の路面電車で、2028年秋に旅客営業を始める見込みです。',
    },
    source: 'https://www.wowt.com/2026/12/11/live-930-omaha-mayor-streetcar-team-provide-project-updates-friday/?outputType=amp',
  },
  {
    en: 'Hudson Tunnel Project', short: 'Hudson Tunnel', color: '#fbbf24', kind: 'Intercity rail', becomes: 'cr',
    ways: [{ within: [-74.06, 40.75, -73.995, 40.79] }],
    note: {
      en: 'New tunnel under the Hudson River between New Jersey and Manhattan for the Northeast Corridor; it is scheduled to open in 2035.',
      zh: '东北走廊在新泽西州与曼哈顿之间穿越哈德逊河的新隧道，计划于2035年开通。',
      ja: '北東回廊がニュージャージー州とマンハッタンの間でハドソン川をくぐる新しいトンネルで、2035年に開業する予定です。',
    },
    source: 'https://en.wikipedia.org/wiki/Gateway_Program_(Northeast_Corridor)',
  },
];

// Looked at and not on the map: {en, why, source}. "No route" means no way in the OpenStreetMap tracks downloaded by 23 December 2026,
// Las Vegas included. That download has track in use and track that OpenStreetMap tags as under construction, not track tagged as proposed.
export const withoutRoute = [
  { en: 'Brightline West', why: 'Construction began on 22 April 2024, but as of October 2026 the full-scale work waits for funding; no route is in the OpenStreetMap download.', source: 'https://en.wikipedia.org/wiki/Brightline_West' },
  { en: 'East San Fernando Valley Light Rail', why: 'Construction has begun, but no route is in the OpenStreetMap download.', source: 'https://www.metro.net/projects/east-sfv/' },
  { en: 'BART Silicon Valley Phase II', why: 'Construction has begun, but no route is in the OpenStreetMap download.', source: 'https://www.vta.org/blog/vta-enters-2026-momentum-bart-silicon-valley-phase-ii' },
  { en: 'Frederick Douglass Tunnel', why: 'Construction has begun, but OpenStreetMap has only 0.4 km of track under construction in Baltimore (way 1160960734 and three beside it), not the tunnel.', source: 'https://media.amtrak.com/2026/07/bp-tunnel-replacement-program-update/' },
  { en: 'TEXRail extension', why: 'Ground has been broken, but OpenStreetMap has only 0.5 km of track under construction (named TexRail), not the route.', source: 'https://www.masstransitmag.com/bus/infrastructure/news/55415554/trinity-metro-fort-worth-transportation-authority-trinity-metro-breaks-ground-on-texrail-extension-project-into-fort-worth-medical-district' },
  { en: 'S-Line extension', why: 'Construction has begun, but no track east of Fairmont is in the OpenStreetMap download.', source: 'https://www.rideuta.com/S-Line-extension' },
  { en: 'SMART extension to Healdsburg', why: 'The sources disagree on whether construction has started.', source: 'https://en.wikipedia.org/wiki/Sonoma%E2%80%93Marin_Area_Rail_Transit' },
  { en: 'Lackawanna Cut-Off restoration', why: 'No source read shows how far construction is now.', source: 'https://en.wikipedia.org/wiki/Lackawanna_Cut-Off_Restoration_Project' },
];
