// The lines of the US map under the names passengers use, and the official services (official.tsv: agency, route) each is made of.
// One entry per service as its operator names it; take also lists the services folded into it: short turns, expresses over the same
// stops, rush-hour extensions, and the same service listed twice (by another agency or feed). See ../assign.mjs.
// take also accepts osm(name, {operator, network, ref}) for a service missing from the federal data (ruling R18).
// type: 'hsr' Acela; 'cr' Amtrak and other intercity; 'icr' commuter and regional; or the key of a metro or tram system (systems.mjs).
// Optional:
//   end: the last US station of a service that runs on into Canada, as the city of the Amtrak station. The map draws it to there.
//   wikidata: the line's Wikidata item, for its Chinese and Japanese names.
// Borderline cases are noted beside the entry, with a source where a fact decides it.
const on = (agency, route) => ({ agency, route });
// A service the federal data lacks, by the name (and operator, network or ref) of its OpenStreetMap route relation, or by ref and network where
// that has no name; ../routes.mjs finds it.
const osm = (name, more = {}) => ({ osm: { name, ...more } });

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

const entries = [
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

  // Other intercity rail, missing from the federal data
  { en: 'Brightline', type: 'cr', take: [osm('Brightline', { operator: 'Brightline' })] },
  // The Alaska Railroad, one entry (ruling R22): only together do its trains run all year. Between Anchorage and Fairbanks the Denali
  // Star runs in summer and the Aurora Winter Train from mid-September to mid-May; the Hurricane Turn flag-stop train runs Thursday to
  // Monday in summer and on the first Thursday of each month from October to May. https://www.alaskarailroad.com/ride-a-train/schedules
  { en: 'Alaska Railroad', type: 'cr', take: ['Denali Star', 'Aurora Winter', 'Hurricane Turn'].map(n => osm(n, { network: 'ARR' })) },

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
  { en: 'CTrail Hartford Line', type: 'icr', take: [osm('Hartford Line', { network: 'CTrail' })] },
  { en: 'CTrail Shore Line East', type: 'icr', take: [osm('Shore Line East', { network: 'CTrail' })] },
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
  // https://mysouthshoreline.com/cmonon-corridor-service-commencement-march-31-2026/
  { en: 'South Shore Line', type: 'icr', take: [on('Northern Indiana Commuter Transportation District', 'Lakeshore'), on('Northern Indiana Commuter Transportation District', 'Monon')] },
  // Texas: the transit map lists TEXRail and CapMetro Rail as route type 0 (light rail). Trinity Metro calls TEXRail its "commuter rail
  // line" (https://ridetrinitymetro.org/about-texrail/); CapMetro calls its rail "a train for commuters traveling between Leander and
  // downtown" (https://www.capmetro.org/metrorail).
  { en: 'A-train', type: 'icr', take: [on('Denton County Transportation Authority', 'A-train')] },
  { en: 'CapMetro Rail Red Line', type: 'icr', take: [on('Capital Metropolitan Transportation Authority', '550')] },
  { en: 'DART Silver Line', type: 'icr', take: [on('Dallas Area Rapid Transit', 'SILVER')] },
  { en: 'TEXRail', type: 'icr', take: [on('Fort Worth Transportation Authority', 'TEXRail')] },
  { en: 'Trinity Railway Express', type: 'icr', take: [on('Dallas Area Rapid Transit', 'TRE')] },

  // Commuter and regional rail: West
  ...['Antelope Valley Line', 'Orange County Line', 'Inland Empire-Orange County Line', 'Riverside Line', 'San Bernardino Line', 'Ventura County Line', '91/Perris Valley Line']
    .map(l => ({ en: `Metrolink ${l}`, type: 'icr', take: [osm(l, { network: 'Metrolink', ref: l.replace(/ Line$/, '') })] })),
  { en: 'Arrow', type: 'icr', take: [osm('Arrow', { network: 'Metrolink' })] },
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
  // NCTD runs the SPRINTER as a "hybrid rail" service with diesel railcars on its own 22-mile line between Oceanside and Escondido; the
  // transit map gives it route type 0. https://en.wikipedia.org/wiki/Sprinter_(rail_service)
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

  // Philadelphia: SEPTA Metro, by the letters SEPTA uses with riders (ruling R19). The B takes the B1 local, the B2 express over its
  // stops and the B3 Broad-Ridge Spur as a branch; the trolley routes T1-T5, D1 and D2 stay separate services.
  { en: 'L', type: 'septa', take: [on(SEPTA, 'L1')] },
  { en: 'B', type: 'septa', take: [on(SEPTA, 'B1'), on(SEPTA, 'B2'), on(SEPTA, 'B3')] },
  { en: 'M', type: 'septa', take: [on(SEPTA, 'M1')] },
  { en: 'G', type: 'septa', take: [on(SEPTA, 'G1')] },
  ...['T1', 'T2', 'T3', 'T4', 'T5', 'D1', 'D2'].map(s => ({ en: s, type: 'septa', take: [on(SEPTA, s)] })),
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
  // People movers that link an airport with a public rail station outside it are in (ruling R20): the MIA Mover with the Miami
  // Intermodal Center (https://en.wikipedia.org/wiki/MIA_Mover), the PHX Sky Train with Valley Metro's 44th Street/Washington station
  // (https://en.wikipedia.org/wiki/PHX_Sky_Train), AirTrain JFK with Jamaica and Howard Beach (https://en.wikipedia.org/wiki/AirTrain_JFK),
// and AirTrain Newark with Newark Liberty International Airport station (https://en.wikipedia.org/wiki/AirTrain_Newark).
  { en: 'MIA Mover', type: 'miamover', take: [on('County of Miami-Dade', 'MIA')] },
  { en: 'Inner Loop', type: 'metromover', take: [on('County of Miami-Dade', 'MMI')] },
  { en: 'Omni/Brickell Outer Loop', type: 'metromover', take: [on('County of Miami-Dade', 'MMO')] },
  { en: 'Tren Urbano', type: 'sanjuan', take: [on('Metropolitan Bus Authority / Alternativa de Transporte Integrado', 'TU')] },

  // Midwest
  { en: 'Red Line', type: 'cleveland', take: [on('The Greater Cleveland Regional Transit Authority', 'RL')] },
  { en: 'Blue Line', type: 'cleveland', take: [on('The Greater Cleveland Regional Transit Authority', 'BL')] },
  { en: 'Green Line', type: 'cleveland', take: [on('The Greater Cleveland Regional Transit Authority', 'GL')] },
  { en: 'Waterfront Line', type: 'cleveland', take: [on('The Greater Cleveland Regional Transit Authority', 'WL')] },     // events only for now; see changes.mjs
  { en: 'Monongahela Incline', type: 'monincline', take: [osm('Monongahela Incline')] },
  // Open 365 days a year, 6:30 am to 12:30 am, taking cash and Port Authority ConnectCards. https://www.duquesneincline.org/
  { en: 'Duquesne Incline', type: 'duquesneincline', take: [osm('Duquesne Incline')] },
  { en: 'Morgantown PRT', type: 'morgantown', take: [osm('WVU PRT')] },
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
  { en: 'L Line', type: 'denver', take: [osm('', { ref: 'L', network: 'RTD' })] },     // suspended; see changes.mjs
  { en: 'Blue Line', type: 'trax', take: [on('Utah Transit Authority', '701')] },
  { en: 'Red Line', type: 'trax', take: [on('Utah Transit Authority', '703')] },
  { en: 'Green Line', type: 'trax', take: [on('Utah Transit Authority', '704')] },
  { en: 'S-Line', type: 'sline', take: [on('Utah Transit Authority', '720')] },
  { en: 'A Line', type: 'phoenix', take: [on(VALLEY, 'A')] },
  { en: 'B Line', type: 'phoenix', take: [on(VALLEY, 'B')] },
  { en: 'PHX Sky Train', type: 'phxskytrain', take: [on(VALLEY, 'SKYT')] },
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
  // The transit map lacks SacRT's weekday Green Line. https://en.wikipedia.org/wiki/SacRT_light_rail
  { en: 'Green Line', type: 'sacramento', take: [osm('Green Line', { network: 'SacRT' })] },
  // Angels Flight: open seven days a week, with Metro TAP cards accepted. https://www.angelsflight.org/
  { en: 'Angels Flight', type: 'angelsflight', take: [osm("Angel's Flight")] },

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

  // Other systems missing from the federal data
  { en: 'AirTrain JFK', type: 'airtrainjfk', take: [osm('', { ref: 'JFK', network: 'AirTrain JFK' })] },
  { en: 'AirTrain Newark', type: 'airtrainnewark', take: [osm('AirTrain Newark')] },
  { en: 'Las Vegas Monorail', type: 'lasvegas', take: [osm('Las Vegas Monorail')] },
  // The Hop: M-Line and L-Line (since 1 September 2026 again two lines after the summer's single festival line).
  // https://urbanmilwaukee.com/pressrelease/standard-m-line-and-l-line-service-returns-september-1/
  { en: 'M-Line', type: 'milwaukee', take: [osm('M-Line', { network: 'The Hop' })] },
  { en: 'L-Line', type: 'milwaukee', take: [osm('L-Line', { network: 'The Hop' })] },
  // Sun Metro runs it seven days a week. https://en.wikipedia.org/wiki/El_Paso_Streetcar
  { en: 'El Paso Streetcar', type: 'elpaso', take: [osm('El Paso Streetcar')] },
  // MATA's trolleys are suspended, not closed; see changes.mjs.
  { en: 'Main Street Line', type: 'memphis', take: [osm('Main Street Line', { network: 'MATA' })] },
  { en: 'Riverfront Loop', type: 'memphis', take: [osm('Riverfront Loop', { network: 'MATA' })] },
  { en: 'Madison Avenue Line', type: 'memphis', take: [osm('Madison Avenue Line', { network: 'MATA' })] },
];

// Wikidata items by type and name, looked up through each line's English Wikipedia article and checked against its label and description.
// Left out where the article covers two services (Illini and Saluki, J/Z) or no article was found.
export const WIKIDATA = {
  'hsr|Acela': 'Q481759', 'cr|Adirondack': 'Q504115', 'cr|Amtrak Cascades': 'Q697217', 'cr|Amtrak Hartford Line': 'Q1217449',
  'cr|Mardi Gras Service': 'Q134087163', 'cr|Auto Train': 'Q430472', 'cr|Blue Water': 'Q570482', 'cr|Borealis': 'Q110147173',
  'cr|California Zephyr': 'Q373845', 'cr|Capitol Corridor': 'Q510836', 'cr|Capitol Limited': 'Q756629', 'cr|Cardinal': 'Q858400',
  'cr|Carolinian': 'Q283663', 'cr|City of New Orleans': 'Q633026', 'cr|Coast Starlight': 'Q225313', 'cr|Crescent': 'Q756508',
  'cr|Downeaster': 'Q657613', 'cr|Empire Builder': 'Q197764', 'cr|Empire Service': 'Q989490', 'cr|Ethan Allen Express': 'Q254597',
  'cr|Floridian': 'Q130354885', 'cr|Gold Runner': 'Q287167', 'cr|Heartland Flyer': 'Q734900', 'cr|Hiawatha': 'Q1036098',
  'cr|Keystone Service': 'Q606691', 'cr|Lake Shore Limited': 'Q608268', 'cr|Lincoln Service': 'Q1130182', 'cr|Maple Leaf': 'Q592407',
  'cr|Missouri River Runner': 'Q1177880', 'cr|Northeast Regional': 'Q1218597', 'cr|Pacific Surfliner': 'Q847589', 'cr|Palmetto': 'Q944742',
  'cr|Pennsylvanian': 'Q654593', 'cr|Piedmont': 'Q779083', 'cr|Silver Meteor': 'Q389948', 'cr|Silver Star': 'Q665435',
  'cr|Southwest Chief': 'Q770386', 'cr|Sunset Limited': 'Q906130', 'cr|Texas Eagle': 'Q756538', 'cr|Valley Flyer': 'Q85812695',
  'cr|Vermonter': 'Q1412872', 'cr|Wolverine': 'Q260450', 'icr|MBTA Fairmount Line': 'Q5430648', 'icr|MBTA Fall River/New Bedford Line': 'Q104818537',
  'icr|MBTA Fitchburg Line': 'Q172548', 'icr|MBTA Framingham/Worcester Line': 'Q801994', 'icr|MBTA Franklin/Foxboro Line': 'Q5491659',
  'icr|MBTA Greenbush Line': 'Q5603780', 'icr|MBTA Haverhill Line': 'Q172528', 'icr|MBTA Kingston Line': 'Q104818472',
  'icr|MBTA Lowell Line': 'Q172536', 'icr|MBTA Needham Line': 'Q6986548', 'icr|MBTA Newburyport/Rockport Line': 'Q172516',
  'icr|MBTA Providence/Stoughton Line': 'Q7252371', 'icr|Metro-North Hudson Line': 'Q5102121', 'icr|Metro-North Harlem Line': 'Q5658559',
  'icr|Metro-North New Haven Line': 'Q11343902', 'icr|Metro-North New Canaan Branch': 'Q7006342', 'icr|Metro-North Danbury Branch': 'Q5214952',
  'icr|Metro-North Waterbury Branch': 'Q7973908', 'icr|LIRR Babylon Branch': 'Q4838506', 'icr|LIRR City Terminal Zone': 'Q5123460',
  'icr|LIRR Far Rockaway Branch': 'Q5434607', 'icr|LIRR Hempstead Branch': 'Q5712708', 'icr|LIRR Long Beach Branch': 'Q6672281',
  'icr|LIRR Montauk Branch': 'Q4044495', 'icr|LIRR Oyster Bay Branch': 'Q7116314', 'icr|LIRR Port Jefferson Branch': 'Q7230720',
  'icr|LIRR Port Washington Branch': 'Q7231025', 'icr|LIRR Ronkonkoma Branch': 'Q7365732', 'icr|LIRR West Hempstead Branch': 'Q7985342',
  'icr|NJ Transit Atlantic City Rail Line': 'Q756350', 'icr|NJ Transit Gladstone Branch': 'Q5566325', 'icr|NJ Transit Montclair-Boonton Line': 'Q6904583',
  'icr|NJ Transit Morris & Essex Line': 'Q6913575', 'icr|NJ Transit North Jersey Coast Line': 'Q7055732', 'icr|NJ Transit Northeast Corridor Line': 'Q7057868',
  'icr|NJ Transit Pascack Valley Line': 'Q11328810', 'icr|NJ Transit Port Jervis Line': 'Q7230730', 'icr|NJ Transit Princeton Shuttle': 'Q7244937',
  'icr|NJ Transit Raritan Valley Line': 'Q7294577', 'icr|SEPTA Airport Line': 'Q4698916', 'icr|SEPTA Chestnut Hill East Line': 'Q5093950',
  'icr|SEPTA Chestnut Hill West Line': 'Q5093959', 'icr|SEPTA Cynwyd Line': 'Q5200188', 'icr|SEPTA Fox Chase Line': 'Q8565193',
  'icr|SEPTA Lansdale/Doylestown Line': 'Q6487336', 'icr|SEPTA Manayunk/Norristown Line': 'Q6747157', 'icr|SEPTA Media/Wawa Line': 'Q6805374',
  'icr|SEPTA Paoli/Thorndale Line': 'Q7132125', 'icr|SEPTA Trenton Line': 'Q7838588', 'icr|SEPTA Warminster Line': 'Q7969637',
  'icr|SEPTA West Trenton Line': 'Q7986701', 'icr|SEPTA Wilmington/Newark Line': 'Q8022734', 'icr|MARC Brunswick Line': 'Q4979520',
  'icr|MARC Camden Line': 'Q5025789', 'icr|MARC Penn Line': 'Q7163197', 'icr|VRE Fredericksburg Line': 'Q5499211',
  'icr|VRE Manassas Line': 'Q6747017', 'icr|SunRail': 'Q3503715', 'icr|Tri-Rail': 'Q2452212', 'icr|WeGo Star': 'Q6941488',
  'icr|Metra BNSF Line': 'Q4836140', 'icr|Metra Electric Line': 'Q4501968', 'icr|Metra Heritage Corridor': 'Q5738778',
  'icr|Metra Milwaukee District North Line': 'Q16982046', 'icr|Metra Milwaukee District West Line': 'Q5250950', 'icr|Metra North Central Service': 'Q7054760',
  'icr|Metra Rock Island Line': 'Q7354508', 'icr|Metra SouthWest Service': 'Q7565331', 'icr|Metra Union Pacific North Line': 'Q7885883',
  'icr|Metra Union Pacific Northwest Line': 'Q16985937', 'icr|Metra Union Pacific West Line': 'Q7885886', 'icr|South Shore Line': 'Q31313',
  'icr|A-train': 'Q4647009', 'icr|CapMetro Rail Red Line': 'Q4338668', 'icr|DART Silver Line': 'Q5175661', 'icr|TEXRail': 'Q28228164',
  'icr|Trinity Railway Express': 'Q2453601', 'icr|Rail Runner Express': 'Q11324955', 'icr|RTD A Line': 'Q5328174',
  'icr|RTD B Line': 'Q19865232', 'icr|RTD G Line': 'Q1484044', 'icr|RTD N Line': 'Q19877104', 'icr|FrontRunner': 'Q5505779',
  'icr|WES Commuter Rail': 'Q12072781', 'icr|Altamont Corridor Express': 'Q434302', 'icr|Caltrain': 'Q166817', 'icr|SMART': 'Q7562166',
  'icr|COASTER': 'Q5138375', 'icr|SPRINTER': 'Q1959969', 'nycsubway|1 train': 'Q126093', 'nycsubway|2 train': 'Q126142',
  'nycsubway|3 train': 'Q126151', 'nycsubway|4 train': 'Q126163', 'nycsubway|5 train': 'Q126177', 'nycsubway|A train': 'Q126344',
  'nycsubway|B train': 'Q126381', 'nycsubway|C train': 'Q126358', 'nycsubway|D train': 'Q126396', 'nycsubway|E train': 'Q126368',
  'nycsubway|G train': 'Q126527', 'nycsubway|L train': 'Q126534', 'nycsubway|M train': 'Q126418', 'nycsubway|N train': 'Q126434',
  'nycsubway|Q train': 'Q126448', 'nycsubway|R train': 'Q126459', 'nycsubway|W train': 'Q126567', 'nycsubway|6 train': 'Q126192',
  'nycsubway|7 train': 'Q126203', 'nycsubway|F train': 'Q126404', 'nycsubway|42 St Shuttle': 'Q126698', 'nycsubway|Franklin Avenue Shuttle': 'Q126725',
  'nycsubway|Rockaway Park Shuttle': 'Q126772', 'sir|Staten Island Railway': 'Q1273068', 'path|Newark-World Trade Center': 'Q2673356',
  'path|Hoboken-World Trade Center': 'Q2789573', 'path|Journal Square-33rd Street': 'Q4993433', 'path|Hoboken-33rd Street': 'Q2319374',
  'hblr|Hudson-Bergen Light Rail': 'Q1357874', 'newark|Newark Light Rail': 'Q3078283', 'riverline|River LINE': 'Q2155505',
  'mbta|Red Line': 'Q152039', 'mbta|Orange Line': 'Q152029', 'mbta|Blue Line': 'Q152015', 'mbta|Green Line B Branch': 'Q172011',
  'mbta|Green Line C Branch': 'Q172022', 'mbta|Green Line D Branch': 'Q172031', 'mbta|Green Line E Branch': 'Q172040',
  'mbta|Mattapan Line': 'Q172144', 'septa|L': 'Q823251', 'septa|B': 'Q837022', 'septa|M': 'Q2205806', 'septa|T1': 'Q7389780',
  'septa|T2': 'Q7389786', 'septa|T3': 'Q7389784', 'septa|T4': 'Q7389783', 'septa|T5': 'Q7389789', 'septa|G': 'Q3444107',
  'patco|PATCO Speedline': 'Q2043730', 'wmata|Blue Line': 'Q2602185', 'wmata|Green Line': 'Q4715207', 'wmata|Orange Line': 'Q4715683',
  'wmata|Red Line': 'Q2193330', 'wmata|Silver Line': 'Q4711838', 'wmata|Yellow Line': 'Q4710841', 'baltimoremetro|Metro SubwayLink': 'Q805751',
  'baltimorelr|Light RailLink': 'Q3333820', 'norfolk|The Tide': 'Q646388', 'charlotte|LYNX Blue Line': 'Q4929376',
  'charlottestreetcar|CityLYNX Gold Line': 'Q5059275', 'marta|Red Line': 'Q7304502', 'marta|Gold Line': 'Q5578774',
  'marta|Blue Line': 'Q4929368', 'marta|Green Line': 'Q5602819', 'atlantastreetcar|Atlanta Streetcar': 'Q16845737',
  'jacksonville|Skyway': 'Q2627597', 'tampa|TECO Line Streetcar': 'Q3537205', 'miami|Metrorail': 'Q1926608', 'sanjuan|Tren Urbano': 'Q1577126',
  'cleveland|Red Line': 'Q2136023', 'cleveland|Blue Line': 'Q67342877', 'cleveland|Green Line': 'Q28531171', 'pittsburgh|Red Line': 'Q7304506',
  'pittsburgh|Blue Line': 'Q18229920', 'pittsburgh|Silver Line': 'Q86752660', 'buffalo|Metro Rail': 'Q112604647', 'detroit|Detroit People Mover': 'Q1201543',
  'qline|QLine': 'Q5265966', 'cincinnati|Connector': 'Q3537097', 'cta|Blue Line': 'Q2534873', 'cta|Brown Line': 'Q3112936',
  'cta|Green Line': 'Q3176204', 'cta|Orange Line': 'Q3180068', 'cta|Pink Line': 'Q3112661', 'cta|Purple Line': 'Q3112074',
  'cta|Red Line': 'Q642623', 'cta|Yellow Line': 'Q595450', 'kenosha|Kenosha Streetcar': 'Q1322655', 'minneapolis|METRO Blue Line': 'Q1617191',
  'minneapolis|METRO Green Line': 'Q5060656', 'stlouis|Red Line': 'Q7304508', 'stlouis|Blue Line': 'Q4929372', 'kansascity|KC Streetcar': 'Q6364889',
  'houston|Red Line': 'Q16934038', 'houston|Green Line': 'Q4262189', 'houston|Purple Line': 'Q4533683', 'dart|Blue Line': 'Q4929367',
  'dart|Green Line': 'Q5602816', 'dart|Orange Line': 'Q7099665', 'dart|Red Line': 'Q16984038', 'dallasstreetcar|Dallas Streetcar': 'Q19878111',
  'mline|M-Line': 'Q124774997', 'galveston|Galveston Island Trolley': 'Q4132295', 'neworleans|St. Charles Streetcar': 'Q18155455',
  'neworleans|Rampart-Loyola Streetcar': 'Q18153875', 'neworleans|Riverfront Streetcar': 'Q18155116', 'denver|C Line': 'Q5015067',
  'denver|E Line': 'Q5324803', 'denver|R Line': 'Q5515134', 'denver|T Line': 'Q141561877', 'denver|W Line': 'Q7958496',
  'trax|Blue Line': 'Q4929373', 'trax|Red Line': 'Q7304509', 'trax|Green Line': 'Q5602824', 'sline|S-Line': 'Q7634842',
  'phoenix|A Line': 'Q171699', 'phoenix|B Line': 'Q120629715', 'tempe|Valley Metro Streetcar': 'Q23308659', 'tucson|Sun Link': 'Q7638399',
  'lametro|A Line': 'Q3267759', 'lametro|B Line': 'Q2778331', 'lametro|C Line': 'Q2482571', 'lametro|D Line': 'Q3916689',
  'lametro|E Line': 'Q4993859', 'lametro|K Line': 'Q5184164', 'sdtrolley|Blue Line': 'Q4929374', 'sdtrolley|Orange Line': 'Q597476',
  'sdtrolley|Green Line': 'Q11681429', 'sdtrolley|Copper Line': 'Q126454170', 'bart|Yellow Line': 'Q54874971', 'bart|Blue Line': 'Q3720569',
  'bart|Green Line': 'Q3720557', 'bart|Orange Line': 'Q3866809', 'bart|Red Line': 'Q3809179', 'bart|Coliseum-Oakland International Airport': 'Q17985751',
  'munimetro|J Church': 'Q6109356', 'munimetro|K Ingleside': 'Q6342899', 'munimetro|L Taraval': 'Q16981005', 'munimetro|M Ocean View': 'Q6720518',
  'munimetro|N Judah': 'Q6956302', 'munimetro|T Third': 'Q1755582', 'munistreetcar|F Market & Wharves': 'Q1137818',
  'vta|Blue Line': 'Q4737344', 'vta|Green Line': 'Q6925400', 'vta|Orange Line': 'Q81533754', 'sacramento|Blue Line': 'Q4929369',
  'sacramento|Gold Line': 'Q5578775', 'seattle|1 Line': 'Q1067251', 'seattle|2 Line': 'Q5328844', 'tacoma|T Line': 'Q1999971',
  'seattlestreetcar|South Lake Union Streetcar': 'Q12069683', 'seattlestreetcar|First Hill Streetcar': 'Q5453077',
  'monorail|Seattle Center Monorail': 'Q2618100', 'max|MAX Blue Line': 'Q6714611', 'max|MAX Green Line': 'Q6714613',
  'max|MAX Orange Line': 'Q134952838', 'max|MAX Red Line': 'Q6714623', 'max|MAX Yellow Line': 'Q134953578', 'portlandstreetcar|NS Line': 'Q16959474',
  'honolulu|Skyline': 'Q23016791',
  'cr|Brightline': 'Q27012668', 'cr|Alaska Railroad': 'Q1235460', 'duquesneincline|Duquesne Incline': 'Q1266663',
  'icr|Metrolink Antelope Valley Line': 'Q4162507', 'icr|Metrolink Orange County Line': 'Q5220500', 'icr|Metrolink Inland Empire-Orange County Line': 'Q6380515',
  'icr|Metrolink Riverside Line': 'Q4801982', 'icr|Metrolink San Bernardino Line': 'Q4798016', 'icr|Metrolink Ventura County Line': 'Q4132754',
  'icr|Metrolink 91/Perris Valley Line': 'Q4645737', 'icr|Arrow': 'Q7413424', 'icr|CTrail Hartford Line': 'Q7008596', 'icr|CTrail Shore Line East': 'Q7501304',
  'cleveland|Waterfront Line': 'Q66788923', 'denver|L Line': 'Q48770897', 'sacramento|Green Line': 'Q16000108', 'miamover|MIA Mover': 'Q6715935',
  'phxskytrain|PHX Sky Train': 'Q7119275', 'monincline|Monongahela Incline': 'Q6901799', 'morgantown|Morgantown PRT': 'Q3375714',
  'angelsflight|Angels Flight': 'Q1069719', 'airtrainjfk|AirTrain JFK': 'Q406683', 'airtrainnewark|AirTrain Newark': 'Q542145',
  'lasvegas|Las Vegas Monorail': 'Q935072', 'elpaso|El Paso Streetcar': 'Q28404432',
};

export const lines = entries.map(l => WIKIDATA[`${l.type}|${l.en}`] ? { ...l, wikidata: WIKIDATA[`${l.type}|${l.en}`] } : l);
