// The lines of the US map under the names passengers use, and the official services (official.tsv: agency, route) each is made of.
// One entry per service as its operator names it; take also lists the services folded into it: short turns, expresses over the same
// stops, rush-hour extensions, and the same service listed twice (by another agency or feed). See ../assign.mjs.
// type: 'hsr' Acela; 'cr' Amtrak and other intercity; 'icr' commuter and regional; or the key of a metro or tram system (systems.mjs).
// Optional:
//   end: the last US station of a service that runs on into Canada, as the city of the Amtrak station. The map draws it to there.
//   wikidata: the line's Wikidata item, for its Chinese and Japanese names.
// Borderline cases are noted beside the entry, with a source where a fact decides it.
const on = (agency, route) => ({ agency, route });

const AMTRAK = 'Amtrak';
const METRA = 'Northeast Illinois Regional Commuter Railroad Corporation';
const NJT = 'New Jersey Transit Corporation';
const LIRR = 'MTA Long Island Rail Road';
const MNR = 'Metro-North Commuter Railroad Company';
const MBTA = 'Massachusetts Bay Transportation Authority';
const SEPTA = 'Southeastern Pennsylvania Transportation Authority';
const MTA = 'MTA New York City Transit';
const MDOT = 'Maryland Transit Administration';
const BART = 'San Francisco Bay Area Rapid Transit District';
const SFMTA = 'City and County of San Francisco';
const VALLEY = 'City of Phoenix / City of Glendale / City of Scottsdale / Regional Public Transportation Authority / Valley Metro Rail, Inc.';
const amtrak = (en, route = en, more = {}) => ({ en, type: 'cr', take: [on(AMTRAK, route)], ...more });

export const lines = [
  // High-speed rail
  { en: 'Acela', type: 'hsr', take: [on(AMTRAK, 'Acela')] },

  // Amtrak
  amtrak('Adirondack', 'Adirondack', { end: 'Rouses Point' }),
  amtrak('Amtrak Cascades', 'Amtrak Cascades', { end: 'Bellingham' }),
  amtrak('Amtrak Hartford Line'),
  amtrak('Mardi Gras Service', 'Amtrak Mardi Gras Service'),
  amtrak('Auto Train'),
  amtrak('Blue Water'),
  amtrak('Borealis'),
  amtrak('California Zephyr'),
  amtrak('Capitol Corridor'),
  amtrak('Capitol Limited'),        // combined with the Silver Star as the Floridian since November 2024; see changes.mjs
  amtrak('Cardinal'),
  amtrak('Carl Sandburg'),
  amtrak('Carolinian'),
  amtrak('City of New Orleans', 'City Of New Orleans'),
  amtrak('Coast Starlight'),
  amtrak('Crescent'),
  // The Downeaster and the Keystone Service are also in the National Transit Map, under the agencies that fund them.
  { en: 'Downeaster', type: 'cr', take: [on(AMTRAK, 'Downeaster'), on('Northern New England Passenger Rail Authority', 'Downeaster')] },
  amtrak('Empire Builder'),
  amtrak('Empire Service'),
  amtrak('Ethan Allen Express'),
  amtrak('Floridian'),
  amtrak('Gold Runner'),
  amtrak('Heartland Flyer'),
  amtrak('Hiawatha', 'Hiawatha Service'),
  amtrak('Illini'),
  amtrak('Illinois Zephyr'),
  { en: 'Keystone Service', type: 'cr', take: [on(AMTRAK, 'Keystone Service'), on('Pennsylvania Department of Transportation', 'Keystone Service')] },
  amtrak('Lake Shore Limited'),
  amtrak('Lincoln Service'),
  amtrak('Maple Leaf', 'Maple Leaf', { end: 'Niagara Falls' }),
  amtrak('Missouri River Runner'),
  amtrak('Northeast Regional'),
  amtrak('Pacific Surfliner'),
  amtrak('Palmetto'),
  amtrak('Pennsylvanian'),
  amtrak('Pere Marquette'),
  amtrak('Piedmont'),
  amtrak('Saluki'),
  amtrak('Silver Meteor'),
  amtrak('Silver Star'),            // combined with the Capitol Limited as the Floridian since November 2024; see changes.mjs
  amtrak('Southwest Chief'),
  amtrak('Sunset Limited'),
  amtrak('Texas Eagle'),
  amtrak('Valley Flyer'),
  amtrak('Vermonter'),
  amtrak('Wolverine'),

  // Commuter and regional rail: Northeast
  { en: 'MBTA Fairmount Line', type: 'icr', take: [on(MBTA, 'Fairmount Line')] },
  { en: 'MBTA Fall River/New Bedford Line', type: 'icr', take: [on(MBTA, 'Fall River/New Bedford Line')] },
  { en: 'MBTA Fitchburg Line', type: 'icr', take: [on(MBTA, 'Fitchburg Line')] },
  { en: 'MBTA Framingham/Worcester Line', type: 'icr', take: [on(MBTA, 'Framingham/Worcester Line')] },
  { en: 'MBTA Franklin/Foxboro Line', type: 'icr', take: [on(MBTA, 'Franklin/Foxboro Line')] },
  { en: 'MBTA Greenbush Line', type: 'icr', take: [on(MBTA, 'Greenbush Line')] },
  { en: 'MBTA Haverhill Line', type: 'icr', take: [on(MBTA, 'Haverhill Line')] },
  { en: 'MBTA Kingston Line', type: 'icr', take: [on(MBTA, 'Kingston Line')] },
  { en: 'MBTA Lowell Line', type: 'icr', take: [on(MBTA, 'Lowell Line')] },
  { en: 'MBTA Needham Line', type: 'icr', take: [on(MBTA, 'Needham Line')] },
  { en: 'MBTA Newburyport/Rockport Line', type: 'icr', take: [on(MBTA, 'Newburyport/Rockport Line')] },
  { en: 'MBTA Providence/Stoughton Line', type: 'icr', take: [on(MBTA, 'Providence/Stoughton Line')] },
  { en: 'Metro-North Hudson Line', type: 'icr', take: [on(MNR, 'Hudson')] },
  { en: 'Metro-North Harlem Line', type: 'icr', take: [on(MNR, 'Harlem')] },
  { en: 'Metro-North New Haven Line', type: 'icr', take: [on(MNR, 'New Haven')] },
  { en: 'Metro-North New Canaan Branch', type: 'icr', take: [on(MNR, 'New Canaan')] },
  { en: 'Metro-North Danbury Branch', type: 'icr', take: [on(MNR, 'Danbury')] },
  { en: 'Metro-North Waterbury Branch', type: 'icr', take: [on(MNR, 'Waterbury')] },
  { en: 'LIRR Babylon Branch', type: 'icr', take: [on(LIRR, 'Babylon Branch')] },
  { en: 'LIRR City Terminal Zone', type: 'icr', take: [on(LIRR, 'City Terminal Zone')] },
  { en: 'LIRR Far Rockaway Branch', type: 'icr', take: [on(LIRR, 'Far Rockaway Branch')] },
  { en: 'LIRR Hempstead Branch', type: 'icr', take: [on(LIRR, 'Hempstead Branch')] },
  { en: 'LIRR Long Beach Branch', type: 'icr', take: [on(LIRR, 'Long Beach Branch')] },
  { en: 'LIRR Montauk Branch', type: 'icr', take: [on(LIRR, 'Montauk Branch')] },
  { en: 'LIRR Oyster Bay Branch', type: 'icr', take: [on(LIRR, 'Oyster Bay Branch')] },
  { en: 'LIRR Port Jefferson Branch', type: 'icr', take: [on(LIRR, 'Port Jefferson Branch')] },
  { en: 'LIRR Port Washington Branch', type: 'icr', take: [on(LIRR, 'Port Washington Branch')] },
  // The Greenport scoot runs on from Ronkonkoma, the end of the branch's electric trains.
  { en: 'LIRR Ronkonkoma Branch', type: 'icr', take: [on(LIRR, 'Ronkonkoma Branch'), on(LIRR, 'Greenport Service')] },
  { en: 'LIRR West Hempstead Branch', type: 'icr', take: [on(LIRR, 'West Hempstead Branch')] },
  { en: 'NJ Transit Atlantic City Rail Line', type: 'icr', take: [on(NJT, 'ATLC')] },
  { en: 'NJ Transit Gladstone Branch', type: 'icr', take: [on(NJT, 'MNEG')] },
  { en: 'NJ Transit Main/Bergen County Line', type: 'icr', take: [on(NJT, 'MNBN')] },
  { en: 'NJ Transit Montclair-Boonton Line', type: 'icr', take: [on(NJT, 'BNTN'), on(NJT, 'BNTNM')] },
  { en: 'NJ Transit Morris & Essex Line', type: 'icr', take: [on(NJT, 'MNE')] },
  { en: 'NJ Transit North Jersey Coast Line', type: 'icr', take: [on(NJT, 'NJCL'), on(NJT, 'NJCLL')] },
  { en: 'NJ Transit Northeast Corridor Line', type: 'icr', take: [on(NJT, 'NEC')] },
  { en: 'NJ Transit Pascack Valley Line', type: 'icr', take: [on(NJT, 'PASC')] },
  { en: 'NJ Transit Port Jervis Line', type: 'icr', take: [on(NJT, 'MNBNP')] },
  { en: 'NJ Transit Princeton Shuttle', type: 'icr', take: [on(NJT, 'PRIN')] },
  { en: 'NJ Transit Raritan Valley Line', type: 'icr', take: [on(NJT, 'RARV')] },
  { en: 'SEPTA Airport Line', type: 'icr', take: [on(SEPTA, 'AIR')] },
  { en: 'SEPTA Chestnut Hill East Line', type: 'icr', take: [on(SEPTA, 'CHE')] },
  { en: 'SEPTA Chestnut Hill West Line', type: 'icr', take: [on(SEPTA, 'CHW')] },
  { en: 'SEPTA Cynwyd Line', type: 'icr', take: [on(SEPTA, 'CYN')] },
  { en: 'SEPTA Fox Chase Line', type: 'icr', take: [on(SEPTA, 'FOX')] },
  { en: 'SEPTA Lansdale/Doylestown Line', type: 'icr', take: [on(SEPTA, 'LAN')] },
  { en: 'SEPTA Manayunk/Norristown Line', type: 'icr', take: [on(SEPTA, 'NOR')] },
  { en: 'SEPTA Media/Wawa Line', type: 'icr', take: [on(SEPTA, 'MED')] },
  { en: 'SEPTA Paoli/Thorndale Line', type: 'icr', take: [on(SEPTA, 'PAO')] },
  { en: 'SEPTA Trenton Line', type: 'icr', take: [on(SEPTA, 'TRE')] },
  { en: 'SEPTA Warminster Line', type: 'icr', take: [on(SEPTA, 'WAR')] },
  { en: 'SEPTA West Trenton Line', type: 'icr', take: [on(SEPTA, 'WTR')] },
  { en: 'SEPTA Wilmington/Newark Line', type: 'icr', take: [on(SEPTA, 'WIL')] },
  { en: 'MARC Brunswick Line', type: 'icr', take: [on(MDOT, 'MARC (11704)')] },
  { en: 'MARC Camden Line', type: 'icr', take: [on(MDOT, 'MARC (11706)')] },
  { en: 'MARC Penn Line', type: 'icr', take: [on(MDOT, 'MARC (11705)')] },
  { en: 'VRE Fredericksburg Line', type: 'icr', take: [on('Virginia Railway Express', 'Fredericksburg Line')] },
  { en: 'VRE Manassas Line', type: 'icr', take: [on('Virginia Railway Express', 'Manassas Line')] },

  // Commuter and regional rail: South and Midwest
  { en: 'SunRail', type: 'icr', take: [on('Central Florida Commuter Rail', 'SunRail')] },
  { en: 'Tri-Rail', type: 'icr', take: [on('South Florida Regional Transportation Authority', 'TRIRAIL'), on('South Florida Regional Transportation Authority', 'TRDML')] },
  { en: 'WeGo Star', type: 'icr', take: [on('Regional Transportation Authority', '90')] },
  { en: 'Metra BNSF Line', type: 'icr', take: [on(METRA, 'BNSF')] },
  { en: 'Metra Electric Line', type: 'icr', take: [on(METRA, 'ME')] },
  { en: 'Metra Heritage Corridor', type: 'icr', take: [on(METRA, 'HC')] },
  { en: 'Metra Milwaukee District North Line', type: 'icr', take: [on(METRA, 'MD-N')] },
  { en: 'Metra Milwaukee District West Line', type: 'icr', take: [on(METRA, 'MD-W')] },
  { en: 'Metra North Central Service', type: 'icr', take: [on(METRA, 'NCS')] },
  { en: 'Metra Rock Island Line', type: 'icr', take: [on(METRA, 'RI')] },
  { en: 'Metra SouthWest Service', type: 'icr', take: [on(METRA, 'SWS')] },
  { en: 'Metra Union Pacific North Line', type: 'icr', take: [on(METRA, 'UP-N')] },
  { en: 'Metra Union Pacific Northwest Line', type: 'icr', take: [on(METRA, 'UP-NW')] },
  { en: 'Metra Union Pacific West Line', type: 'icr', take: [on(METRA, 'UP-W')] },
  // The Monon Corridor (opened 31 March 2026) is a branch of the South Shore Line.
  { en: 'South Shore Line', type: 'icr', take: [on('Northern Indiana Commuter Transportation District', 'Lakeshore'), on('Northern Indiana Commuter Transportation District', 'Monon')] },
  // Texas: the transit map lists TEXRail and CapMetro Rail as route type 0 (light rail); both operators run them as commuter rail.
  { en: 'A-train', type: 'icr', take: [on('Denton County Transportation Authority', 'A-train')] },
  { en: 'CapMetro Rail Red Line', type: 'icr', take: [on('Capital Metropolitan Transportation Authority', '550')] },
  { en: 'DART Silver Line', type: 'icr', take: [on('Dallas Area Rapid Transit', 'SILVER')] },
  { en: 'TEXRail', type: 'icr', take: [on('Fort Worth Transportation Authority', 'TEXRail')] },
  { en: 'Trinity Railway Express', type: 'icr', take: [on('Dallas Area Rapid Transit', 'TRE')] },

  // Commuter and regional rail: West
  { en: 'Rail Runner Express', type: 'icr', take: [on('Rio Metro Regional Transit District', 'Rail Runner')] },
  { en: 'RTD A Line', type: 'icr', take: [on('Denver Regional Transportation District', 'A')] },
  { en: 'RTD B Line', type: 'icr', take: [on('Denver Regional Transportation District', 'B')] },
  { en: 'RTD G Line', type: 'icr', take: [on('Denver Regional Transportation District', 'G')] },
  { en: 'RTD N Line', type: 'icr', take: [on('Denver Regional Transportation District', 'N')] },
  { en: 'FrontRunner', type: 'icr', take: [on('Utah Transit Authority', '750')] },
  { en: 'Sounder N Line', type: 'icr', take: [on('Central Puget Sound Regional Transit Authority', 'N Line')] },
  { en: 'Sounder S Line', type: 'icr', take: [on('Central Puget Sound Regional Transit Authority', 'S Line')] },
  { en: 'WES Commuter Rail', type: 'icr', take: [on('Tri-County Metropolitan Transportation District of Oregon', 'WES Commuter Rail')] },
  { en: 'Altamont Corridor Express', type: 'icr', take: [on('Altamont Corridor Express', 'ACE')] },
  // Caltrain's local, limited and express patterns over one line, and its South County Connector on to Gilroy.
  { en: 'Caltrain', type: 'icr', take: ['Local Weekday', 'Local Weekend', 'Limited', 'Express', 'South County'].map(r => on('Peninsula Corridor Joint Powers Board', r)) },
  { en: 'SMART', type: 'icr', take: [on('Sonoma-Marin Area Rail Transit District', 'SMART')] },
  { en: 'COASTER', type: 'icr', take: [on('North County Transit District', 'COASTER')] },
  // NCTD runs the SPRINTER with diesel railcars on its own regional line; the transit map gives it route type 0.
  { en: 'SPRINTER', type: 'icr', take: [on('North County Transit District', 'SPRINTER')] },

  // New York City Subway, by its services. The diamond expresses (6X, 7X, FX) are folded into their lines.
  ...['1', '2', '3', '4', '5', 'A', 'B', 'C', 'D', 'E', 'G', 'J', 'L', 'M', 'N', 'Q', 'R', 'W', 'Z'].map(s => ({ en: `${s} train`, type: 'nycsubway', take: [on(MTA, s)] })),
  { en: '6 train', type: 'nycsubway', take: [on(MTA, '6'), on(MTA, '6X')] },
  { en: '7 train', type: 'nycsubway', take: [on(MTA, '7'), on(MTA, '7X')] },
  { en: 'F train', type: 'nycsubway', take: [on(MTA, 'F'), on(MTA, 'FX')] },
  { en: '42 St Shuttle', type: 'nycsubway', take: [on(MTA, 'S (GS)')] },
  { en: 'Franklin Avenue Shuttle', type: 'nycsubway', take: [on(MTA, 'S (FS)')] },
  { en: 'Rockaway Park Shuttle', type: 'nycsubway', take: [on(MTA, 'S (H)')] },
  { en: 'Staten Island Railway', type: 'sir', take: [on('Staten Island Rapid Transit Operating Authority', 'SIR')] },
  // PATH: the late-night and weekend Journal Square-33rd Street trains via Hoboken are folded into Journal Square-33rd Street.
  { en: 'Newark-World Trade Center', type: 'path', take: [on('Port Authority Trans-Hudson Corporation', 'RED')] },
  { en: 'Hoboken-World Trade Center', type: 'path', take: [on('Port Authority Trans-Hudson Corporation', 'GRE')] },
  { en: 'Journal Square-33rd Street', type: 'path', take: [on('Port Authority Trans-Hudson Corporation', 'YEL'), on('Port Authority Trans-Hudson Corporation', 'ATW')] },
  { en: 'Hoboken-33rd Street', type: 'path', take: [on('Port Authority Trans-Hudson Corporation', 'BLU')] },
  { en: 'Hudson-Bergen Light Rail', type: 'hblr', take: [on(NJT, 'HBLR')] },
  { en: 'Newark Light Rail', type: 'newark', take: [on(NJT, 'NLR')] },
  { en: 'River LINE', type: 'riverline', take: [on(NJT, 'RVLN')] },

  // Boston
  { en: 'Red Line', type: 'mbta', take: [on(MBTA, 'Red Line')] },
  { en: 'Orange Line', type: 'mbta', take: [on(MBTA, 'Orange Line')] },
  { en: 'Blue Line', type: 'mbta', take: [on(MBTA, 'Blue Line')] },
  { en: 'Green Line B Branch', type: 'mbta', take: [on(MBTA, 'B')] },
  { en: 'Green Line C Branch', type: 'mbta', take: [on(MBTA, 'C')] },
  { en: 'Green Line D Branch', type: 'mbta', take: [on(MBTA, 'D')] },
  { en: 'Green Line E Branch', type: 'mbta', take: [on(MBTA, 'E')] },
  { en: 'Mattapan Line', type: 'mbta', take: [on(MBTA, 'Mattapan Line')] },

  // Philadelphia: SEPTA Metro, by its route names; the B2 express runs over the B1's stops.
  { en: 'L1', type: 'septa', take: [on(SEPTA, 'L1')] },
  { en: 'B1', type: 'septa', take: [on(SEPTA, 'B1'), on(SEPTA, 'B2')] },
  { en: 'B3', type: 'septa', take: [on(SEPTA, 'B3')] },
  { en: 'M1', type: 'septa', take: [on(SEPTA, 'M1')] },
  ...['T1', 'T2', 'T3', 'T4', 'T5', 'D1', 'D2', 'G1'].map(s => ({ en: s, type: 'septa', take: [on(SEPTA, s)] })),
  { en: 'PATCO Speedline', type: 'patco', take: [on('Port Authority Transit Corporation', 'PATCO')] },

  // Washington and Baltimore
  { en: 'Blue Line', type: 'wmata', take: [on('Washington Metropolitan Area Transit Authority', 'B')] },
  { en: 'Green Line', type: 'wmata', take: [on('Washington Metropolitan Area Transit Authority', 'G')] },
  { en: 'Orange Line', type: 'wmata', take: [on('Washington Metropolitan Area Transit Authority', 'O')] },
  { en: 'Red Line', type: 'wmata', take: [on('Washington Metropolitan Area Transit Authority', 'R')] },
  { en: 'Silver Line', type: 'wmata', take: [on('Washington Metropolitan Area Transit Authority', 'S')] },
  { en: 'Yellow Line', type: 'wmata', take: [on('Washington Metropolitan Area Transit Authority', 'Y')] },
  { en: 'Metro SubwayLink', type: 'baltimoremetro', take: [on(MDOT, 'METRO SUBWAYLINK')] },
  { en: 'Light RailLink', type: 'baltimorelr', take: [on(MDOT, 'LIGHT RAILLINK')] },

  // Southeast
  { en: 'The Tide', type: 'norfolk', take: [on('Transportation District Commission of Hampton Roads', '800')] },
  { en: 'LYNX Blue Line', type: 'charlotte', take: [on('City of Charlotte North Carolina', '501')] },
  { en: 'CityLYNX Gold Line', type: 'charlottestreetcar', take: [on('City of Charlotte North Carolina', '510')] },
  { en: 'Red Line', type: 'marta', take: [on('Metropolitan Atlanta Rapid Transit Authority', 'RED')] },
  { en: 'Gold Line', type: 'marta', take: [on('Metropolitan Atlanta Rapid Transit Authority', 'GOLD')] },
  { en: 'Blue Line', type: 'marta', take: [on('Metropolitan Atlanta Rapid Transit Authority', 'BLUE')] },
  { en: 'Green Line', type: 'marta', take: [on('Metropolitan Atlanta Rapid Transit Authority', 'GREEN')] },
  { en: 'Atlanta Streetcar', type: 'atlantastreetcar', take: [on('Metropolitan Atlanta Rapid Transit Authority', 'ATLSC')] },
  { en: 'Skyway', type: 'jacksonville', take: [on('Jacksonville Transportation Authority', 'Sky')] },     // suspended since 30 October 2026; see changes.mjs
  { en: 'TECO Line Streetcar', type: 'tampa', take: [on('Hillsborough Area Regional Transit Authority', '800')] },
  // Miami-Dade's timetable lists Metrorail's Green and Orange lines as one route.
  { en: 'Metrorail', type: 'miami', take: [on('County of Miami-Dade', '2600')] },
  { en: 'Inner Loop', type: 'metromover', take: [on('County of Miami-Dade', 'MMI')] },
  { en: 'Omni/Brickell Outer Loop', type: 'metromover', take: [on('County of Miami-Dade', 'MMO')] },
  { en: 'Tren Urbano', type: 'sanjuan', take: [on('Metropolitan Bus Authority / Alternativa de Transporte Integrado', 'TU')] },

  // Midwest
  { en: 'Red Line', type: 'cleveland', take: [on('The Greater Cleveland Regional Transit Authority', 'RL')] },
  { en: 'Blue Line', type: 'cleveland', take: [on('The Greater Cleveland Regional Transit Authority', 'BL')] },
  { en: 'Green Line', type: 'cleveland', take: [on('The Greater Cleveland Regional Transit Authority', 'GL')] },
  { en: 'Red Line', type: 'pittsburgh', take: [on('Pittsburgh Regional Transit', 'RED')] },
  { en: 'Blue Line', type: 'pittsburgh', take: [on('Pittsburgh Regional Transit', 'BLUE')] },
  { en: 'Silver Line', type: 'pittsburgh', take: [on('Pittsburgh Regional Transit', 'SLVR')] },
  { en: 'Metro Rail', type: 'buffalo', take: [on('Niagara Frontier Transportation Authority', 'Metro Rail')] },
  { en: 'Detroit People Mover', type: 'detroit', take: [on('Detroit Transportation Corporation', 'DPM')] },
  // The QLine is also in the Regional Transit Authority of Southeast Michigan's timetable, as route ML.
  { en: 'QLine', type: 'qline', take: [on('M-1 Rail', 'QLINE'), on('Regional Transit Authority of Southeast Michigan', 'ML')] },
  { en: 'Connector', type: 'cincinnati', take: [on('City of Cincinnati', '100')] },
  ...['Blue', 'Brown', 'Green', 'Orange', 'Pink', 'Purple', 'Red', 'Yellow'].map(c => ({ en: `${c} Line`, type: 'cta', take: [on('Chicago Transit Authority', `${c} Line`)] })),
  // Kenosha Area Transit runs the streetcar all year, with bus transfers; in January and February on weekends only.
  // https://www.kenoshastreetcarsociety.org/hours-and-fares, https://subwaynut.com/chicago/kenosha_streetcar/index.php
  { en: 'Kenosha Streetcar', type: 'kenosha', take: [on('City of Kenosha', 'SC')] },
  { en: 'METRO Blue Line', type: 'minneapolis', take: [on('Metro Transit', 'METRO Blue Line')] },
  { en: 'METRO Green Line', type: 'minneapolis', take: [on('Metro Transit', 'METRO Green Line')] },
  // MetroLink's timetable lists each line three times, once for each service period.
  { en: 'Red Line', type: 'stlouis', take: ['19731R', '19734R', '19807R'].map(id => on('Bi State Development Agency of the Missouri Illinois Metropolitan District', `MLR (${id})`)) },
  { en: 'Blue Line', type: 'stlouis', take: ['19731B', '19734B', '19807B'].map(id => on('Bi State Development Agency of the Missouri Illinois Metropolitan District', `MLB (${id})`)) },
  { en: 'KC Streetcar', type: 'kansascity', take: [on('Kansas City, City of Missouri', 'STCR')] },

  // Texas, Oklahoma, Arkansas, Louisiana
  { en: 'Red Line', type: 'houston', take: [on('Metropolitan Transit Authority of Harris County, Texas', '700')] },
  { en: 'Green Line', type: 'houston', take: [on('Metropolitan Transit Authority of Harris County, Texas', '800')] },
  { en: 'Purple Line', type: 'houston', take: [on('Metropolitan Transit Authority of Harris County, Texas', '900')] },
  { en: 'Blue Line', type: 'dart', take: [on('Dallas Area Rapid Transit', 'BLUE')] },
  { en: 'Green Line', type: 'dart', take: [on('Dallas Area Rapid Transit', 'GREEN')] },
  { en: 'Orange Line', type: 'dart', take: [on('Dallas Area Rapid Transit', 'ORANGE')] },
  { en: 'Red Line', type: 'dart', take: [on('Dallas Area Rapid Transit', 'RED')] },
  { en: 'Dallas Streetcar', type: 'dallasstreetcar', take: [on('Dallas Area Rapid Transit', '620')] },
  // Vintage trolleys, but free public transport 365 days a year with DART's support. https://www.mata.org/ride/route-map/
  { en: 'M-Line', type: 'mline', take: [on('McKinney Avenue Transit Authority', 'M-Line (IB)'), on('McKinney Avenue Transit Authority', 'M-Line (OB)')] },
  // Island Transit runs it all year (Friday to Sunday from September to February, more days the rest of the year), with
  // historic rail cars until sunset. https://www.galvestontx.gov/1194/System-Maps
  { en: 'Galveston Island Trolley', type: 'galveston', take: [on('City of Galveston', 'Rail')] },
  // TSL, a 3 km loop over the Downtown and Bricktown loops' track, is folded into the Downtown Loop.
  { en: 'Downtown Loop', type: 'okc', take: [on('Central Oklahoma Transportation and Parking Authority', 'DL'), on('Central Oklahoma Transportation and Parking Authority', 'TSL')] },
  { en: 'Bricktown Loop', type: 'okc', take: [on('Central Oklahoma Transportation and Parking Authority', 'BL')] },
  { en: 'Blue Line', type: 'littlerock', take: [on('Rock Region Metropolitan Transit Authority', 'BL-Blue Line')] },
  { en: 'St. Charles Streetcar', type: 'neworleans', take: [on('New Orleans Regional Transit Authority', '12')] },
  { en: 'Rampart-Loyola Streetcar', type: 'neworleans', take: [on('New Orleans Regional Transit Authority', '46')] },
  { en: 'Canal Streetcar - Cemeteries', type: 'neworleans', take: [on('New Orleans Regional Transit Authority', '47')] },
  { en: 'Canal Streetcar - City Park', type: 'neworleans', take: [on('New Orleans Regional Transit Authority', '48')] },
  { en: 'Riverfront Streetcar', type: 'neworleans', take: [on('New Orleans Regional Transit Authority', '49')] },

  // Mountain and Southwest
  ...['C', 'E', 'R', 'T', 'W'].map(l => ({ en: `${l} Line`, type: 'denver', take: [on('Denver Regional Transportation District', l)] })),
  { en: 'Blue Line', type: 'trax', take: [on('Utah Transit Authority', '701')] },
  { en: 'Red Line', type: 'trax', take: [on('Utah Transit Authority', '703')] },
  { en: 'Green Line', type: 'trax', take: [on('Utah Transit Authority', '704')] },
  { en: 'S-Line', type: 'sline', take: [on('Utah Transit Authority', '720')] },
  { en: 'A Line', type: 'phoenix', take: [on(VALLEY, 'A')] },
  { en: 'B Line', type: 'phoenix', take: [on(VALLEY, 'B')] },
  { en: 'Valley Metro Streetcar', type: 'tempe', take: [on(VALLEY, 'S')] },
  { en: 'Sun Link', type: 'tucson', take: [on('City of Tucson', '700')] },

  // California
  ...['A', 'B', 'C', 'D', 'E', 'K'].map(l => ({ en: `${l} Line`, type: 'lametro', take: [on('Los Angeles County Metropolitan Transportation Authority', `Metro ${l} Line`)] })),
  { en: 'Blue Line', type: 'sdtrolley', take: [on('San Diego Metropolitan Transit System', 'Blue')] },
  { en: 'Orange Line', type: 'sdtrolley', take: [on('San Diego Metropolitan Transit System', 'Orange')] },
  { en: 'Green Line', type: 'sdtrolley', take: [on('San Diego Metropolitan Transit System', 'Green')] },
  { en: 'Copper Line', type: 'sdtrolley', take: [on('San Diego Metropolitan Transit System', 'Copper')] },
  // BART's timetable lists each line once per direction.
  ...['Yellow', 'Blue', 'Green', 'Orange', 'Red'].map(c => ({ en: `${c} Line`, type: 'bart', take: [on(BART, `${c}-N`), on(BART, `${c}-S`)] })),
  // The Oakland Airport Connector: BART runs it and shows it on its map; it links the airport with a BART station outside it.
  { en: 'Coliseum-Oakland International Airport', type: 'bart', take: [on(BART, 'Grey-N'), on(BART, 'Grey-S')] },
  { en: 'J Church', type: 'munimetro', take: [on(SFMTA, 'J')] },
  { en: 'K Ingleside', type: 'munimetro', take: [on(SFMTA, 'K')] },
  { en: 'L Taraval', type: 'munimetro', take: [on(SFMTA, 'L')] },
  { en: 'M Ocean View', type: 'munimetro', take: [on(SFMTA, 'M')] },
  { en: 'N Judah', type: 'munimetro', take: [on(SFMTA, 'N')] },
  { en: 'T Third', type: 'munimetro', take: [on(SFMTA, 'T')] },
  { en: 'F Market & Wharves', type: 'munistreetcar', take: [on(SFMTA, 'F')] },
  { en: 'Powell-Hyde', type: 'cablecar', take: [on(SFMTA, 'PH')] },
  { en: 'Powell-Mason', type: 'cablecar', take: [on(SFMTA, 'PM')] },
  { en: 'California', type: 'cablecar', take: [on(SFMTA, 'CA')] },
  { en: 'Blue Line', type: 'vta', take: [on('Santa Clara Valley Transportation Authority', 'Blue Line')] },
  { en: 'Green Line', type: 'vta', take: [on('Santa Clara Valley Transportation Authority', 'Green Line')] },
  { en: 'Orange Line', type: 'vta', take: [on('Santa Clara Valley Transportation Authority', 'Orange Line')] },
  { en: 'Blue Line', type: 'sacramento', take: [on('Sacramento Regional Transit District', 'Blue')] },
  { en: 'Gold Line', type: 'sacramento', take: [on('Sacramento Regional Transit District', 'Gold')] },

  // Northwest, Hawaii
  { en: '1 Line', type: 'seattle', take: [on('Central Puget Sound Regional Transit Authority', '1 Line')] },
  { en: '2 Line', type: 'seattle', take: [on('Central Puget Sound Regional Transit Authority', '2 Line')] },
  { en: 'T Line', type: 'tacoma', take: [on('Central Puget Sound Regional Transit Authority', 'T Line')] },
  { en: 'South Lake Union Streetcar', type: 'seattlestreetcar', take: [on('King County', 'South Lake Union Streetcar')] },
  { en: 'First Hill Streetcar', type: 'seattlestreetcar', take: [on('King County', 'First Hill Streetcar')] },
  { en: 'Seattle Center Monorail', type: 'monorail', take: [on('City of Seattle', 'Monorail')] },
  ...['Blue', 'Green', 'Orange', 'Red', 'Yellow'].map(c => ({ en: `MAX ${c} Line`, type: 'max', take: [on('Tri-County Metropolitan Transportation District of Oregon', `MAX ${c} Line`)] })),
  { en: 'NS Line', type: 'portlandstreetcar', take: [on('City of Portland', 'NS')] },
  { en: 'A Loop', type: 'portlandstreetcar', take: [on('City of Portland', 'A')] },
  { en: 'B Loop', type: 'portlandstreetcar', take: [on('City of Portland', 'B')] },
  { en: 'Skyline', type: 'honolulu', take: [on('City and County of Honolulu', 'SKYLINE')] },
];
