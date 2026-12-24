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
const layer = 'https://catalog.data.gov/dataset/amtrak-stations';
const amtrak = train => `https://www.amtrak.com/${train}-train`;
export const names = [
  { key: 'sNYP', name: 'New York Penn Station', why: `The layer (${layer}) has "Moynihan Train Hall at Penn Sta.", one hall of it; NJ Transit's stops in the National Transit Map name the station New York Penn Station.` },
  { key: 'sPHL', name: 'Philadelphia 30th Street Station', why: `The layer (${layer}) shortens it to "William H Gray III 30th St. Sta."; ${amtrak('pennsylvanian')} has 30th St. Station; the design uses this shorter name.` },
  { key: 'sDAL', name: 'Eddie Bernice Johnson Union Station', why: `The layer (${layer}) shortens Station to Sta.` },
  { key: 'sALB', name: 'Albany-Rensselaer', why: `The name in the layer's StationName field; its city is Rensselaer (${layer}).` },
  { key: 'sOLW', name: 'Olympia-Lacey', why: `The name in the layer's StationName field; its city is Lacey (${layer}).` },
  { key: 'sSEA', name: 'King Street Station', why: `The layer's own name for the station (${layer}), which Sounder also uses.` },
  { key: 'sSJC', name: 'San Jose Diridon Station', why: `The layer's name is Diridon Station, its city San Jose (${layer}).` },
  { key: 'sMET', name: 'Metropark', why: `The layer gives only the city, Iselin; the station is called Metropark (${amtrak('acela')}).` },
  { key: 'sRTE', name: 'Route 128', why: `The layer gives only the city, Westwood; the station is called Route 128 (${amtrak('acela')}).` },
  { key: 'sBWI', name: 'BWI Thurgood Marshall Airport', why: `The layer gives only the city, Baltimore; the station is at the airport (${amtrak('acela')}).` },
  { key: 'sPHN', name: 'North Philadelphia', why: 'The layer gives only the city; the stops of SEPTA in the National Transit Map have North Philadelphia Amtrak.' },
  { key: 'sLAK', name: 'Lakeland', why: `The layer's name, "To/from points north", is a note on the trains (${layer}).` },
  { key: 'sSNP', name: 'San Clemente Pier', why: 'The layer gives only the city, which has another station; Metrolink\'s stops in the National Transit Map name this one San Clemente Pier.' },
  { key: 's20080_1/38187', name: 'Secaucus Junction', why: 'The National Transit Map lists its two levels, SECAUCUS UPPER LVL and SECAUCUS LOWER LVL; OpenStreetMap names the station Secaucus Junction (node 2040668332).' },
  ...[['LKFOREST', 'Lake Forest'], ['PRAIRCROSS', 'Prairie Crossing']].map(([id, name]) => ({ key: `s50118_1/${id}`, name, why: 'The National Transit Map has a full stop after the name.' })),
  { key: 's80006_1/35362', name: '48th Ave/Brighton Blvd @ National Western Center', why: 'The National Transit Map shortens it to "Nat`L Western Ctr".' },
];

// Stop lists put right: {entry, add?, drop?, why}. entry: the line and its type, as 'A Line (lametro)'. add, drop: lists of keys.
const nyc = ids => ids.split(' ').map(id => `s20008_6/${id}`), lirr = ids => ids.split(' ').map(id => `s20100_1/${id}`), mnr = ids => ids.split(' ').map(id => `s20078_2/${id}`);
const mta = line => `Its relation in OpenStreetMap names only a part of its stations; these are in the operator's list, https://www.mta.info/maps/subway-line-maps/${line}-line.`;
const branches = 'https://en.wikipedia.org/wiki/List_of_Long_Island_Rail_Road_stations';
const passes = (entry, keys, why) => ({ entry, drop: keys, why });
const njt = ids => ids.split(' ').map(id => `s20080_1/${id}`), mbta = ids => ids.split(' ').map(id => `s10003_1/place-${id}`), muni = ids => ids.split(' ').map(id => `s90015_1/${id}`);
// Stops of the F on Market Street, less than 150 m from the subway stations under it.
const surface = '5639 5645 5676 5682 5685', street = 'Stops of the F on the street above; the line runs in the subway (https://en.wikipedia.org/wiki/List_of_Muni_Metro_stations).';
export const stops = [
  { entry: 'A train (nycsubway)', add: nyc('A09 A12 A15 A24 A27 A28 A31 A32 A34 A36 A38 A40 A41 A42 A46 A48 A51 H04 H12 H13 H14'), why: mta('a') },
  { entry: '5 train (nycsubway)', add: nyc('205 206 207 208 209 210 211 212 214 215 216 217 218 219 220 221 222 416 621 626 629 631 635 640 418 419 420 423 234 235 239 241 242 243 244 245 246'),
    why: `${mta('5')} Those in Brooklyn are in the transfers of https://www.mta.info/maps/subway-line-maps/2-line, to the 5 on weekdays.` },
  { entry: 'M train (nycsubway)', add: nyc('G09 G10 G11 G12 G13 G14 G15 G16 G18 G19 G20 B04 B06 B08 B10 D15 D16 D17 D18 D19 A32 D21 F15 M16 M14 M13 M12'), why: mta('m') },
  { entry: 'W train (nycsubway)', add: nyc('R01 R28 R29 R30 R31 R32 R33 R34 R35 R36 R39 R40 R41 N02 N03 N04 B19 B20 N08 N09'),
    why: 'Its timetable shape goes on to 86 St in Brooklyn, and https://www.mta.info/maps/subway-line-maps/2-line has limited rush hour service of the W at Atlantic Av-Barclays Ctr; the W is a local train. Its relation in OpenStreetMap ends at Whitehall St.' },
  { entry: 'F train (nycsubway)', add: nyc('D43'), why: mta('f') },
  { entry: 'Sunset Limited (cr)', add: ['sHOS'], why: `Houston is on Amtrak's list, ${amtrak('sunset-limited')}; the relation in OpenStreetMap lacks it.` },
  { entry: 'Vermonter (cr)', add: ['sSPG', 'sWNL'], drop: ['sosm/7103750413'], why: `Springfield and Windsor Locks are on Amtrak's list, ${amtrak('vermonter')}; OpenStreetMap has Windsor Locks 2.2 km from where the Amtrak Stations layer of October 2026 has it.` },
  passes('1 train (nycsubway)', nyc('R26'), 'The Rector St of the R and W, 49 m from its own.'),
  ...['N', 'R', 'W'].map(l => passes(`${l} train (nycsubway)`, nyc('139'), 'The Rector St of the 1, 49 m from its own.')),
  { entry: 'Acela (hsr)', drop: ['sTRE'], why: `Trenton is not on Amtrak's list, ${amtrak('acela')}.` },
  { entry: 'LIRR Hempstead Branch (icr)', add: lirr('359'), why: `Elmont-UBS Arena is a station of the Hempstead Branch (${branches}); the relation in OpenStreetMap lacks it.` },
  { entry: 'Metro-North Harlem Line (icr)', add: mnr('94'), why: 'Southeast is on the Harlem Line between Brewster and Patterson (https://en.wikipedia.org/wiki/Harlem_Line); its spot in the National Transit Map is over 50 m from the track.' },
  // Branch trains that run through on a trunk line.
  ...['Montauk', 'Oyster Bay', 'Port Jefferson', 'Ronkonkoma'].map(b => passes(`LIRR ${b} Branch (icr)`, lirr('175 23 63 89 359'), `Hollis, Queens Village, Elmont-UBS Arena, Bellerose and Floral Park are stations of the Hempstead Branch (${branches}).`)),
  passes('LIRR Ronkonkoma Branch (icr)', lirr('127 152 39'), `Merillon Avenue, New Hyde Park and Carle Place are stations of the Port Jefferson Branch (${branches}).`),
  passes('LIRR Montauk Branch (icr)', lirr('127 132 152 39 92 20 184 180 125 183 225 64 226 16 187 136 135 8 38 117 213 215'), `Stations of the Port Jefferson, Ronkonkoma, West Hempstead, Far Rockaway, Long Beach and Babylon branches (${branches}).`),
  passes('Metro-North New Canaan Branch (icr)', [...mnr('54 55 56 57 58 59 105 106 110 111 112 114 115 118 120 121'), 'sNRO'], 'Between Harlem-125 St and Stamford its through trains stop only at Greenwich (https://en.wikipedia.org/wiki/New_Canaan_Branch).'),
  passes('Metro-North Danbury Branch (icr)', [...mnr('54 55 56 57 58 59 105 106 110 111 112 114 115 116 118 120 121'), 'sNRO'], 'Its through trains do not stop between Harlem-125 St and Stamford (https://en.wikipedia.org/wiki/Danbury_Branch).'),
  passes('Metro-North Waterbury Branch (icr)', mnr('131 127 128 129 133 134 136 137 138 188'), 'On the New Haven Line its trains stop at Stratford and Bridgeport (https://en.wikipedia.org/wiki/Waterbury_Branch); its timetable shape goes on to Stamford.'),
  // Stations that the relation of a line lacks, which other lines serve.
  { entry: 'Metro-North New Haven Line (icr)', add: mnr('190'), why: 'West Haven is on the New Haven Line between Milford and New Haven (https://en.wikipedia.org/wiki/New_Haven_Line); the relation in OpenStreetMap lacks it.' },
  { entry: 'Metra Electric Line (icr)', add: ['s50118_1/MILLENNIUM'], why: 'Millennium Station is its terminus in Chicago (https://en.wikipedia.org/wiki/Metra_Electric_District); the relation in OpenStreetMap ends at Van Buren St.' },
  { entry: 'NJ Transit Pascack Valley Line (icr)', add: njt('38187'), why: 'Secaucus Junction is in the station list of https://en.wikipedia.org/wiki/Pascack_Valley_Line; the relation in OpenStreetMap lacks it.' },
  { entry: 'NJ Transit Port Jervis Line (icr)', add: njt('38187 38417 78'), why: 'Its trains stop at Secaucus Junction and Ramsey Route 17, and some at Mahwah (https://en.wikipedia.org/wiki/Port_Jervis_Line); the relation in OpenStreetMap lacks them.' },
  { entry: 'NJ Transit Gladstone Branch (icr)', add: njt('145 87 61 37'), why: 'Summit, Millburn, Highland Avenue and East Orange are in the station list of https://en.wikipedia.org/wiki/Gladstone_Branch; the relation in OpenStreetMap lacks them.' },
  { entry: 'R Line (denver)', add: ['s80006_1/35243', 's80006_1/35244'], why: 'Its trains go on past Lincoln to RidgeGate Parkway for the time being, by way of Sky Ridge and Lone Tree City Center (https://en.wikipedia.org/wiki/R_Line_(RTD)).' },
  // Trains that pass on a shared track, in a tunnel under it or on the street above.
  passes('MBTA Providence/Stoughton Line (icr)', mbta('DB-2205 DB-2222 DB-2230 DB-2240 DB-2249 DB-2258 DB-2265'), 'Stations of the Fairmount Line, not in the station list of https://en.wikipedia.org/wiki/Providence/Stoughton_Line. At least one weekday Stoughton train does stop there (https://api-v3.mbta.com/schedules, 28 December 2026).'),
  ...['J Church', 'N Judah'].map(l => passes(`${l} (munimetro)`, muni(surface), street)),
  ...['K Ingleside', 'L Taraval', 'M Ocean View'].map(l => passes(`${l} (munimetro)`, muni(`${surface} 3311 5661`), street)),
  passes('F Market & Wharves (munistreetcar)', muni('5731 5417 5419'), 'It runs on the street, above these subway stations (https://en.wikipedia.org/wiki/F_Market_%26_Wharves).'),
];

// Words that stay in capitals when a name written all in capitals is put right.
export const capitals = ['DDTC', 'DFW', 'EBJ', 'EVMC', 'HBLR', 'HSC', 'II', 'JJK', 'LBJ', 'MARC', 'MLK', 'MSU', 'NE', 'NJ', 'NJPAC', 'NSU', 'NW', 'NY', 'RR', 'SE', 'SMU', 'SODO', 'SW', 'TC', 'UMKC', 'UMSL', 'UNT', 'UT', 'VA', 'WWI'];

// Stations of one name less than 300 m from each other that stay separate: {keys, why}.
const noTransfer = (ids, lines, page) => ({ keys: nyc(ids), why: `No transfer between the ${lines}: https://www.mta.info/maps/subway-line-maps/${page}-line lists none.` });
export const apart = [
  noTransfer('126 A25', '1 and the C and E at 50 St', '1'), noTransfer('128 A28', '1, 2 and 3 and the A, C and E at 34 St-Penn Station', '1'),
  noTransfer('130 A30 D18', '1, the C and E, and the F and M at 23 St', '1'), noTransfer('135 A34', '1 and the A, C and E at Canal St', '1'),
  noTransfer('137 A36', '1, 2 and 3 and the A and C at Chambers St', '1'), noTransfer('139 R26', '1 and the R and W at Rector St', '1'),
  noTransfer('230 419', '2 and 3 and the 4 and 5 at Wall St', '4'), noTransfer('A11 D12', 'C and the B and D at 155 St', 'c'),
  { keys: ['s20100_1/148', 's20008_6/A46'], why: 'The Long Island Rail Road\'s Nostrand Avenue and the A and C train\'s Nostrand Av are two stations: https://www.mta.info/maps/subway-line-maps/c-line lists no transfer to the railroad.' },
];

// Stations with different names or agencies that are one: {keys, why}. The first gives the key, and the name if ../stations.mjs has no other.
const twice = 'The sources list it twice, under two agencies or names, at nearly the same spot on the track.';
const hub = 'Its light rail or metro platforms are listed apart, under other names, less than 150 m from the trains.';
const platforms = 'The two directions of one subway station, listed under two names.';
export const same = [
  { keys: ['s90015_1/5419', 's90015_1/6996'], why: platforms }, { keys: ['s90015_1/5730', 's90015_1/6993'], why: platforms },
  { keys: ['sNYP', 's20080_1/105'], why: twice }, { keys: ['sWAS', 's30073_1/00000000000000000000000000000001'], why: twice },
  { keys: ['s20080_1/38187', 's20080_1/38174'], why: 'The two levels of one station.' },
  { keys: ['sNWK', 's20098_1/781718', 's20080_1/26326', 's20080_1/42545'], why: hub }, { keys: ['s20080_1/106', 's20080_1/39130'], why: hub },
  { keys: ['s20080_1/43298', 's20080_1/43288'], why: hub },
  { keys: ['s20080_1/37953', 'sosm/103716200'], why: twice },
  { keys: ['s60007_1/28', 's60056_1/28252'], why: twice }, { keys: ['s60007_1/15', 's60056_1/33473'], why: twice }, { keys: ['s60007_1/4156', 's60056_1/33474'], why: twice },
  { keys: ['s20008_6/112', 's20008_6/A09'], why: 'One station with a transfer, listed under two names: https://www.mta.info/maps/subway-line-maps/1-line.' },
  { keys: ['s50118_1/55-56-57TH', 's50104_1/s5'], why: twice },
  { keys: ['s50118_1/143RD-SWS', 'sosm/5991057611'], why: twice }, { keys: ['s90030_1/28102', 's90030_1/28002'], why: twice },
  { keys: ['s90019_1/7095', 'sosm/4989190043'], why: twice },
  { keys: ['s70271_1/1811', 's70271_1/1620'], why: twice }, { keys: ['s00008_1/station-135', 's00008_1/14641'], why: twice },
];

// Entries of the National Transit Map or OpenStreetMap where no passenger gets on or off: {key, why}.
const works = 'By its name a place for the railway\'s own work, not a stop for passengers.';
export const notStops = [
  ...['s20078_2/184', 's20078_2/651', 's20100_1/86', 's30034_4/7649', 's60056_1/32376', 's60056_1/32834', 's60056_1/32835', 's80001_1/23092', 's80001_1/24020', 's80001_1/24144',
    's90013_1/5866', 's90019_1/7004', 's90019_1/7045', 's20080_1/40337', 's20080_1/41551'].map(key => ({ key, why: works })),
  ...['sosm/4024161648', 'sosm/5319797500', 'sosm/5319797505', 'sosm/5898651724'].map(key => ({ key, why: 'A platform where passengers change between two trains of the Yellow Line, without a way out (OpenStreetMap: Pittsburg/Bay Point Transfer); the station is Pittsburg / Bay Point.' })),
];

// Stations that no source lists, at the ends of lines that have none otherwise: {key, name, entry, at, why}.
const incline = 'The ends of its mapped track; OpenStreetMap and the National Transit Map have no stops for it.';
export const extra = [
  { key: 'xmonincline/lower', name: 'Monongahela Incline Lower Station', entry: 'Monongahela Incline (monincline)', at: [-80.00495, 40.43244], why: incline },
  { key: 'xmonincline/upper', name: 'Monongahela Incline Upper Station', entry: 'Monongahela Incline (monincline)', at: [-80.0059, 40.43139], why: incline },
  { key: 'xduquesneincline/lower', name: 'Duquesne Incline Lower Station', entry: 'Duquesne Incline (duquesneincline)', at: [-80.01762, 40.43983], why: incline },
  { key: 'xduquesneincline/upper', name: 'Duquesne Incline Upper Station', entry: 'Duquesne Incline (duquesneincline)', at: [-80.01872, 40.43834], why: incline },
];

// Breaks in the drawn track of a line, where it does not end: {entry, at, why}.
export const breaks = [
  { entry: 'Crescent (cr)', at: [-75.15804, 39.99614], why: 'A gap of about 0.1 km in its track near North Philadelphia, where the train does not stop (https://www.amtrak.com/crescent-train).' },
];
