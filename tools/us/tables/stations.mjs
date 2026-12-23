// What is settled by hand about the stations of the US map. key: a place of ../stations.mjs, 's' and an Amtrak code, or 's' and the
// feed/stop_id of the station in the National Transit Map (any of its platforms does). An entry that fits nothing is a problem that
// ../stations.mjs reports.

// The largest labels: the main stations of the largest cities. These are the cities named first in the 15 most populous metropolitan
// areas, by the Census estimates for 1 July 2025 in https://en.wikipedia.org/wiki/Metropolitan_statistical_area, without Phoenix, which
// has no Amtrak station, and Riverside, which borders on Los Angeles. Amtrak trains don't reach San Francisco; Caltrain's terminal is in.
// city: the city the label stands for. listed: the city that the Amtrak Stations layer gives, where it is another one.
export const rank0 = [
  { key: 'sNYP', city: 'New York' }, { key: 'sLAX', city: 'Los Angeles' }, { key: 'sCHI', city: 'Chicago' }, { key: 'sDAL', city: 'Dallas' },
  { key: 'sHOS', city: 'Houston' }, { key: 'sATL', city: 'Atlanta' }, { key: 'sWAS', city: 'Washington' }, { key: 'sMIA', city: 'Miami' },
  { key: 'sPHL', city: 'Philadelphia' }, { key: 'sBOS', city: 'Boston' }, { key: 's90134_1/san_francisco', city: 'San Francisco' },
  { key: 'sDET', city: 'Detroit' }, { key: 'sSEA', city: 'Seattle' },
];

// The second size: the main station of the other large cities and of the state capitals that have one. Large: among the 55 most populous
// cities (Census estimates for 2025, https://en.wikipedia.org/wiki/List_of_United_States_cities_by_population) or named first in one of
// the 55 most populous metropolitan areas (as above). Capitals: https://en.wikipedia.org/wiki/List_of_capitals_in_the_United_States.
// Where a city has several Amtrak stations, the choice is ours: Richmond Staples Mill Road, Buffalo Exchange Street, Oakland Jack London
// Square, San Diego Santa Fe Depot, Milwaukee Intermodal.
export const rank1 = [
  // Large cities, some of them capitals too
  { key: 'sSAS', city: 'San Antonio' }, { key: 'sSAN', city: 'San Diego' }, { key: 'sFTW', city: 'Fort Worth' }, { key: 'sJAX', city: 'Jacksonville' },
  { key: 'sAUS', city: 'Austin' }, { key: 'sSJC', city: 'San Jose' }, { key: 'sCLT', city: 'Charlotte' }, { key: 'sIND', city: 'Indianapolis' },
  { key: 'sDEN', city: 'Denver' }, { key: 's40159_1/MCSRVRF', city: 'Nashville' }, { key: 'sOKC', city: 'Oklahoma City' }, { key: 'sELP', city: 'El Paso' },
  { key: 'sPDX', city: 'Portland' }, { key: 'sMEM', city: 'Memphis' }, { key: 'sBAL', city: 'Baltimore' }, { key: 'sMKE', city: 'Milwaukee' },
  { key: 'sABQ', city: 'Albuquerque' }, { key: 'sFNO', city: 'Fresno' }, { key: 'sTUS', city: 'Tucson' }, { key: 'sSAC', city: 'Sacramento' },
  { key: 'sKCY', city: 'Kansas City' }, { key: 'sRGH', city: 'Raleigh' }, { key: 'sOMA', city: 'Omaha' }, { key: 'sOKJ', city: 'Oakland' },
  { key: 'sBFD', city: 'Bakersfield' }, { key: 'sTPA', city: 'Tampa' }, { key: 'sCLE', city: 'Cleveland' }, { key: 'sNOL', city: 'New Orleans' },
  { key: 'sMSP', city: 'St. Paul' }, { key: 'sORL', city: 'Orlando' }, { key: 'sSTL', city: 'St. Louis' }, { key: 'sPGH', city: 'Pittsburgh' },
  { key: 'sCIN', city: 'Cincinnati' }, { key: 'sPVD', city: 'Providence' }, { key: 'sRVR', city: 'Richmond' }, { key: 'sSLC', city: 'Salt Lake City' },
  { key: 'sBHM', city: 'Birmingham' }, { key: 'sGRR', city: 'Grand Rapids' }, { key: 'sHFD', city: 'Hartford' }, { key: 'sBFX', city: 'Buffalo' },
  { key: 'sROC', city: 'Rochester' }, { key: 'sGRV', city: 'Greenville' },
  // Other state capitals
  { key: 'sALB', city: 'Albany', listed: 'Rensselaer' }, { key: 'sCHW', city: 'Charleston' }, { key: 'sCLB', city: 'Columbia' }, { key: 'sHAR', city: 'Harrisburg' },
  { key: 'sJAN', city: 'Jackson' }, { key: 'sJEF', city: 'Jefferson City' }, { key: 'sLNK', city: 'Lincoln' }, { key: 'sLRK', city: 'Little Rock' },
  { key: 'sMPR', city: 'Montpelier' }, { key: 'sOLW', city: 'Olympia', listed: 'Lacey' }, { key: 's60111_1/sf', city: 'Santa Fe' }, { key: 'sSLM', city: 'Salem' },
  { key: 'sSPI', city: 'Springfield' }, { key: 'sTOP', city: 'Topeka' }, { key: 'sTRE', city: 'Trenton' },
];

// Names put right: {key, name, why}.
export const names = [
  { key: 'sNYP', name: 'New York Penn Station', why: 'The layer has "Moynihan Train Hall at Penn Sta.", one hall of it; NJ Transit\'s feed names the station New York Penn Station.' },
  { key: 'sPHL', name: 'Philadelphia 30th Street Station', why: 'The layer shortens it to "William H Gray III 30th St. Sta."; the design uses this shorter name.' },
  { key: 'sDAL', name: 'Eddie Bernice Johnson Union Station', why: 'The layer shortens Station to Sta.' },
  { key: 'sALB', name: 'Albany-Rensselaer', why: 'The name in the layer\'s StationName field; its city is Rensselaer.' },
  { key: 'sOLW', name: 'Olympia-Lacey', why: 'The name in the layer\'s StationName field; its city is Lacey.' },
];

// Stop lists put right: {entry, add?, drop?, why}. entry: the line and its type, as 'A Line (lametro)'. add, drop: lists of keys.
export const stops = [];

// Words that stay in capitals when a name written all in capitals is put right.
export const capitals = ['DDTC', 'DFW', 'EBJ', 'EVMC', 'HBLR', 'HSC', 'II', 'JJK', 'LBJ', 'MARC', 'MLK', 'MSU', 'NE', 'NJ', 'NJPAC', 'NSU', 'NW', 'NY', 'RR', 'SE', 'SMU', 'SODO', 'SW', 'TC', 'UMKC', 'UMSL', 'UNT', 'UT', 'VA', 'WWI'];
