// What was looked at and accepted by hand. Points are [lon, lat] in degrees. Every entry says why, in a sentence, and an entry that no
// longer fits the data is a problem that ../routes.mjs reports. en and type name a line of lines.mjs.

import { metres } from '../../routes/geo.mjs';

// Places where trains change over to the track beside theirs, though no mapped track joins the two (crossovers are not downloaded):
// {from, to, why}, both points of the mapped track, at most 200 m apart. Any line may go there.
export const links = [
  { from: [-118.2262921, 34.0602522], to: [-118.2261532, 34.0596157], why: 'East of Los Angeles Union Station the San Bernardino Line runs from the San Gabriel Connecting Track (OSM way 130100813) to the San Gabriel Subdivision (OSM way 561675971), which starts at the track beside it; the federal line changes over there (NARN 327902). Without the link the line would go to the crossing with the Union Pacific and turn a corner on it.' },
];

// Breaks inside the official shape of a line: {type, en, from, to, why}, a section that ends at `from`, and the spot `to` where the
// same track really goes on.
export const breaks = [];

// Loose ends of the official shape whose track is left out: {type, en, at, to?, why}, back to the first junction, or to the spot `to`.
const loop = en => ({ type: 'cr', en, at: [-80.259621, 25.849893], to: [-80.2582, 25.8546], why: 'At Miami Amtrak\'s shape goes round a loop of track past the station (MIA in the NTAD Amtrak Stations) and ends beyond it; the Floridian\'s ends at the station.' });
export const spurs = [
  loop('Silver Meteor'), loop('Silver Star'),
  { type: 'cr', en: 'Texas Eagle', at: [-118.22587, 34.02637], why: 'A section of Amtrak\'s shape that runs 4 km south, to the Metrolink River Subdivision (OSM way 827115787), and ends 3.5 km from every station of the NTAD Amtrak Stations.' },
  { type: 'cr', en: 'Southwest Chief', at: [-90.51648, 40.88938], why: 'A section of 3 km of Amtrak\'s shape along the BNSF Ottumwa Subdivision (OSM way 897203074) that ends 14 km from every station of the NTAD Amtrak Stations, while the route goes on elsewhere.' },
  { type: 'icr', en: 'RTD N Line', at: [-104.96528, 39.9286], to: [-104.96228, 39.92344], why: 'The timetable shape runs on for 0.6 km past Eastlake & 124th, the last stop near it in the National Transit Map Stops.' },
  ...[['B', [-71.116767, 42.407654]], ['C', [-71.116794, 42.407691]]].map(([l, at]) => ({ type: 'mbta', en: `Green Line ${l} Branch`, at, to: [-71.059393, 42.359338],
    why: `The ${l} Branch ends at Government Center (https://en.wikipedia.org/wiki/Government_Center_station_(MBTA)). Some runs in its timetable go on to Medford/Tufts, on the track of the E Branch.` })),
  { type: 'icr', en: 'MBTA Greenbush Line', at: [-71.001051, 42.209097], why: 'Some runs in its timetable go to Braintree, on the track of the Kingston Line. Braintree is not in the station list of https://en.wikipedia.org/wiki/Greenbush_Line.' },
  // Special or rare trips in the timetable shapes, on the track of another line.
  ...[['Red', 'Parker Road and Westmoreland'], ['Blue', 'Downtown Rowlett and UNT Dallas']].map(([l, ends]) => ({ type: 'dart', en: `${l} Line`, at: [-96.76592, 32.78206],
    why: `The ${l} Line runs between ${ends}; https://en.wikipedia.org/wiki/${l}_Line_(DART) has Fair Park under special event service only.` })),
  { type: 'houston', en: 'Purple Line', at: [-95.320165, 29.741166], why: 'The Purple Line leaves the Green Line after EaDo/Stadium; Altic/Howard Hughes is not in the station list of https://en.wikipedia.org/wiki/Purple_Line_(METRORail).' },
  { type: 'munimetro', en: 'N Judah', at: [-122.386824, 37.752895], why: 'The N Judah ends at 4th and King (https://en.wikipedia.org/wiki/N_Judah). Some runs in its timetable go on along the track of the T Third to 23rd Street.' },
];

// Ends of the official shape over 1.5 km past the last station, which are cut there: {type, en, at, why}, at being the end.
const past = (type, en, at, station, spot) => ({ type, en, at, why: `Amtrak's shape runs on past ${station} in the NTAD Amtrak Stations to an end ${(metres(at, spot) / 1000).toFixed(1)} km from it, and farther from every other station there.` });
export const overruns = [
  past('hsr', 'Acela', [-77.021004, 38.885487], 'Washington (WAS)', [-77.006422, 38.896993]),
  past('cr', 'Auto Train', [-77.193658, 38.726885], 'Lorton (LOR)', [-77.220942, 38.708143]),
  past('cr', 'Auto Train', [-81.317699, 28.758929], 'Sanford (SFA)', [-81.291274, 28.808544]),
  past('cr', 'Keystone Service', [-76.893841, 40.306624], 'Harrisburg (HAR)', [-76.878256, 40.26205]),
  past('cr', 'Northeast Regional', [-76.502212, 37.104224], 'Newport News (NPN)', [-76.517023, 37.122325]),
  past('cr', 'Texas Eagle', [-98.44361, 29.435173], 'San Antonio (SAS)', [-98.478143, 29.41935]),
];

// Loose ends of the official shape that stop short of a station, or of the rest of the line: {type, en, from, to, why}. The line goes on along the mapped track to `to`.
const NOL = [-90.078291, 29.946085], WAS = [-77.006422, 38.896993], TPA = [-82.450777, 27.952492], MKE = [-87.917104, 43.034518], MIA = [-80.25819, 25.8495];
const shortOf = (en, from, to, name, way) => ({ type: 'cr', en, from, to, why: `Amtrak's shape stops ${(metres(from, to) / 1000).toFixed(1)} km short of ${name} in the NTAD Amtrak Stations; mapped track goes on to it (OSM way ${way}).` });
export const extensions = [
  ...['Mardi Gras Service', 'City of New Orleans', 'Crescent', 'Sunset Limited'].map(en => shortOf(en, [-90.09684, 29.96018], NOL, 'New Orleans (NOL)', 12692790)),
  ...['Capitol Limited', 'Vermonter'].map(en => shortOf(en, [-77.00407, 38.90378], WAS, 'Washington (WAS)', 982150376)),
  ...['Floridian', 'Silver Star'].map(en => shortOf(en, [-82.44807, 27.95603], TPA, 'Tampa (TPA)', 939951898)),
  shortOf('Hiawatha', [-87.91215, 43.03327], MKE, 'Milwaukee (MKE)', 110855805),
  ...['Silver Meteor', 'Silver Star'].map(en => shortOf(en, [-80.2582, 25.8546], MIA, 'Miami (MIA), after the loop is left out,', 11106917)),
  { type: 'littlerock', en: 'Blue Line', from: [-92.267726, 34.755104], to: [-92.2677044, 34.7558572], why: 'The timetable shapes are in short parts that leave out 0.1 km of Main Street in Little Rock; the track goes on there (OSM way 908941335).' },
  { type: 'stlouis', en: 'Red Line', from: [-89.87912, 38.53892], to: [-89.81254, 38.54881],
    why: 'The timetable shape is older than the extension to MidAmerica St. Louis Airport of 30 November 2026 (changes.mjs); its track is mapped from Shiloh-Scott to the end of OSM way 1461815406.' },
];

// Runs of the timetable shapes of a line, or sections of Amtrak's shape, that are left out, being old, wrong or special trips:
// {type, en, near, why}, near being a spot they pass.
export const runs = [
  { type: 'cr', en: 'Texas Eagle', near: [-97.06467, 32.74277], why: 'Amtrak\'s shape has two ways between Dallas and Fort Worth. The train has used the northern one, the Trinity Railway Express, since December 2015: https://www.rtands.com/passenger/intercity/amtrak-texas-eagle-moves-to-tre-corridor/.' },
  { type: 'denver', en: 'E Line', near: [-104.99296, 39.67733], why: 'Some runs in its timetable go to Evans, on the track of the C Line. Evans is not in the station list of https://en.wikipedia.org/wiki/E_Line_(RTD).' },
  ...[['Buckner', [-96.68387, 32.717579]], ['Fair Park', [-96.76626, 32.781149]]].map(([end, near]) => ({ type: 'dart', en: 'Orange Line', near,
    why: `The Orange Line ends at Parker Road or LBJ/Central. Its runs to ${end} use the Green Line east of downtown, where https://en.wikipedia.org/wiki/Orange_Line_(DART) has special event service only.` })),
  { type: 'icr', en: 'Altamont Corridor Express', near: [-121.9412, 37.59945], why: 'The eastbound shape lies on the Niles Canyon Railway, a heritage line (OSM way 23998442, usage=tourism); the westbound one lies along the Union Pacific track in the same canyon (OSM way 6337308).' },
];

// Lines whose official shape is wrong as a whole: {type, en, take, why}. They follow the route relations that `take` means, as in lines.mjs.
export const shapes = [
  { type: 'cr', en: 'Pennsylvanian', take: { name: 'Pennsylvanian' }, why: 'Amtrak\'s shape passes Philadelphia 2.3 km from 30th Street Station (PHL in the NTAD Amtrak Stations), where its trains stop (https://www.amtrak.com/pennsylvanian-train); its route relations (OSM relations 4044002 and 11913832) go into the station.' },
  { type: 'septa', en: 'T2', take: { name: 'SEPTA T2', ref: 'T2' }, why: 'Its timetable shapes also run for 9 km over tracks of the T4 and T5 more than 0.35 km from every stop of its route relations (OSM relations 2717636 and 10703187), and jump 1 km where there is no track.' },
];

// Breaks over 500 m in the mapped track that the official shape fills rightly although the federal network has no track there either:
// {type, en, near, why}, near being a spot in the break.
export const fills = [
  { type: 'icr', en: 'LIRR Ronkonkoma Branch', near: [-72.367, 41.0988], why: 'The last 0.7 km to Greenport: the timetable shape ends at the station of the National Transit Map Stops, the mapped track (OSM way 377806762) stops short of it, and the federal line (NARN 388640) is 0.2 km beside.' },
];

// Where a line stays as it is drawn although that is over 200 m from its own official shape, or although the shape lies on other mapped
// track: {type, en, near, most, why}, near being a spot on the line or on the shape in that part and most the greatest distance in metres that
// is accepted there, or `whole` instead of the two for a shape that is wrong all along. Mostly the line is right; `Not settled` marks where
// the data does not say which of the two is.
const off = (type, en, spots, why) => spots.map(([near, most]) => ({ type, en, near, most, why }));
const harlem = 'The timetable shape cuts across here; the federal line and the mapped Harlem Line (OSM way 184252702 and those after it) lie on each other.';
const pomona = 'Not settled: Amtrak\'s shape follows a federal line (NARN 344359) from which the nearest mapped track is up to 0.6 km away; the line drawn is on the Union Pacific\'s Alhambra Subdivision (OSM way 178088580), beside which there is a federal line, too (NARN 335894).';
export const moved = [
  { type: 'icr', en: 'Metro-North Waterbury Branch', whole: true, why: 'The timetable shape has only 8 points and leaves the track by up to 2.3 km; the line drawn is within 21 m of both the federal line and OpenStreetMap (ruling R37).' },
  ...off('icr', 'Metro-North Harlem Line', [[[-73.5719, 41.64583], 320], [[-73.57437, 41.69514], 1220], [[-73.56644, 41.76228], 380], [[-73.55949, 41.79145], 610], [[-73.61785, 41.44363], 230]], harlem),
  ...off('icr', 'NJ Transit Port Jervis Line', [[[-74.14621, 41.28415], 250]], 'The timetable shape cuts a bend; the federal line and the mapped Southern Tier Line (OSM way 96005764) lie within 2 m of each other.'),
  ...off('icr', 'RTD A Line', [[[-104.73348, 39.83559], 270], [[-104.73545, 39.83746], 270]], 'The timetable shape cuts the bend at the airport; the federal line and the mapped RTD A Line (OSM way 220697502) lie within 2 m of each other.'),
  ...off('cr', 'California Zephyr', [[[-96.71181, 40.81547], 220]], 'At Lincoln the nearest mapped track is up to 0.2 km from the federal line that Amtrak\'s shape follows; the line drawn is on the mapped main tracks (such as OSM way 896831113) and passes 0.09 km from the station (LNK), the federal line 0.12 km.'),
  ...off('cr', 'Empire Builder', [[[-93.2138, 44.97811], 250], [[-93.21495, 44.97608], 260]], 'In Minneapolis the nearest mapped track is up to 0.25 km from the federal line that Amtrak\'s shape follows; the line drawn is on the BNSF Midway Subdivision (OSM way 360131250).'),
  ...['Sunset Limited', 'Texas Eagle'].flatMap(en => off('cr', en, [[[-117.80579, 34.04707], 620], [[-117.80671, 34.05478], 620]], pomona)),
  ...['Sunset Limited', 'Texas Eagle'].flatMap(en => off('cr', en, [[[-106.46788, 31.77345], 110]], 'At El Paso Amtrak\'s shape takes the International Industrial Lead (OSM way 102652589) for 0.6 km; the line drawn stays on the Union Pacific\'s main line, the Lordsburg Subdivision (OSM way 326663980, tagged 79 mph), on which the shape is before and after.')),
  ...off('icr', 'Metrolink Antelope Valley Line', [[[-118.45132, 34.40802], 200]], 'Between Via Princessa and Vista Canyon the timetable shape takes the track beside the main track (OSM way 643031861, tagged 25 mph); the federal line lies on the main track (OSM way 643031840, tagged 79 mph).'),
];

// Places without a station where a line doubles back, and is left so: {type, en, near, why}.
export const turns = [
  { type: 'icr', en: 'Metrolink Ventura County Line', near: [-119.19965, 34.25121], why: 'Not settled: the last station, East Ventura, is on the western leg of a triangle of track (OSM way 641766396), and the line comes from Oxnard, so trains turn back on one side of it or on the other; it is drawn over the eastern leg (OSM way 641766395), and neither source gives the way the trains take.' },
];

// Straight sections over 2 km: {near, why}, near being a spot on the section, away from its ends.
export const straight = [
  { near: [-122.21476, 37.86199], why: 'The Berkeley Hills Tunnel (OSM ways 154650336 and 154666459, each 5.13 km), of which 4.7 km are drawn without a point; the timetable shape bends by only 11 m there.' },
  { near: [-118.35679, 34.11873], why: 'A tunnel of the Los Angeles B Line that OpenStreetMap draws as one straight section of 3.1 km and calls approximate (OSM way 1547790104); the timetable shape has only one point in it, 0.14 km beside.' },
];

// Sections over 2 km without a point on the finished map: {type, en, near, why}, near being a spot on the section, away from its ends. The
// build does not need them, tests/us-map.test.mjs does.
const highSpeed = (near, ways, km) => ({ type: 'uc', en: 'California High-Speed Rail', near, why: `Not a break: the track being built is straight here, and OpenStreetMap has no point on it for ${km} km (OSM ways ${ways}).` });
export const gaps = [
  highSpeed([-119.75064, 36.63755], '335854749', 3.3),
  highSpeed([-119.3318, 35.63222], '893035257 and 1035847744', 2.8),
  highSpeed([-119.50324, 36.02422], '1035840197 and 1035840198', 2.6),
  highSpeed([-119.5915, 36.3017], '698063100 and 699092241', 2.3),
];

// Track ends over 400 m from a station that are right: {type, en, at, why}.
export const trackEnds = [
  { type: 'stlouis', en: 'Red Line', at: [-89.81254, 38.54881], why: 'MidAmerica St. Louis Airport, opened on 30 November 2026 (changes.mjs), is not yet in the National Transit Map Stops; its station comes from OpenStreetMap (node 14437384849).' },
];

// Stations off the land of the state outlines: {at, why}.
export const offLand = [];

// Which source a stretch takes where the two are far apart: {near, use: 'osm' | 'official', why, most?, layer?, cuts?}, cuts being
// spots where a long stretch is cut so that the entry counts only between them. Where they are over 100 m apart there
// must be an entry, most being the greatest distance in metres that is accepted. near is a spot on the stretch, away from
// its ends; it counts for the nearest stretch of every layer that has one there, or only for `layer`. The official source is the federal
// rail network, or the timetable shape for a metro or tram.
const both = (near, layer, most, why) => ({ near, use: 'official', layer, most, why: `${why} The federal line lies on that track.` });
const mapped = (near, layer, most, place, away, track, way) => ({ near, use: 'osm', layer, most, why: `${place}: the nearest mapped railway of that kind is ${away} m from the federal line; the line is drawn on it (${track}, OSM way ${way}).` });
const named = (near, layer, most, why) => ({ near, use: 'osm', layer, most, why });
export const sources = [
  // The federal line lies on no mapped railway.
  ...['hsr', 'cr'].map(layer => named([-73.95417, 40.74102], layer, 140, 'Queens end of the East River Tunnels: the nearest mapped railway of that kind is 117 m from the federal line (New York Terminal District, OSM way 46746658); the line stays in its own tunnel, 21 m beside that one (OSM way 46493330, and 46746657 which goes on from it).')),
  mapped([-121.4987, 38.58622], 'cr', 210, 'Sacramento, California Zephyr, Capitol Corridor and Gold Runner', 202, 'Martinez Subdivision', 334074280),
  mapped([-121.49884, 38.58662], 'cr', 250, 'Sacramento, Coast Starlight', 202, 'Martinez Subdivision, on the track beside that one', 201659794),
  mapped([-148.90106, 63.72314], 'cr', 130, 'Alaska Railroad at 63.72 degrees north', 123, 'Mountain Subdivision', 1157777005),
  mapped([-149.79182, 62.71564], 'cr', 200, 'Alaska Railroad at 62.72 degrees north', 187, 'Mountain Subdivision', 767402936),
  mapped([-149.89582, 62.66491], 'cr', 140, 'Alaska Railroad at 62.66 degrees north', 136, 'Mountain Subdivision', 192711981),
  mapped([-122.18371, 48.00473], 'cr', 190, 'Everett, 3.4 km from the station (EVR)', 186, 'BNSF Bellingham Subdivision', 92408078),
  mapped([-96.71428, 40.8145], 'cr', 210, 'Lincoln', 196, 'BNSF Creston Subdivision, on the track beside that one', 896831113),
  mapped([-93.21343, 44.97807], 'cr', 260, 'Minneapolis', 246, 'BNSF Midway Subdivision, on the track beside that one', 360131250),
  ...['cr', 'icr'].map(layer => mapped([-122.33042, 47.58587], layer, 130, 'Seattle, 1.4 km from King Street (SEA)', 120, 'BNSF Seattle Subdivision', 345635570)),
  mapped([-83.53987, 41.63644], 'cr', 160, 'Toledo', 153, 'NS Chicago Line, on the track beside that one', 258715964),
  ...['cr', 'icr'].map(layer => mapped([-77.00594, 38.89189], layer, 130, 'Washington, south of Union Station', 123, 'Washington Terminal District', 682843632)),
  mapped([-79.37681, 36.08551], 'cr', 140, 'Burlington, 5 km from the station (BNC)', 137, 'NS Danville District H Line', 97400184),
  mapped([-95.34727, 29.77529], 'cr', 160, 'Houston', 153, 'Union Pacific Railroad', 513402802),
  // The federal line is that of another railway.
  named([-111.71295, 40.26417], 'icr', 150, 'At Orem, 2 km from Orem Central, the FrontRunner has its own track (OSM way 762329402, FrontRunner South Line); the federal line lies on the Union Pacific\'s Provo Subdivision (OSM way 298119542).'),
  named([-73.95104, 40.74132], 'icr', undefined, 'At Long Island City the federal line lies on the C Secondary, a freight track (OSM way 759507738, tagged 10 mph), over 50 m from the tracks into the East River Tunnels, which are mapped (OSM ways 46493328, 46746657, 46746659 and 46746660, tagged 60 mph), and the timetable shape of eight of the lines lies on them.'),
  // City lines on the mapped track of their own name, and the timetable shape that leaves it.
  named([-76.597, 39.293], 'baltimoremetro', 200, 'The timetable shape cuts the bend; the line drawn is on the Metro SubwayLink\'s own track (OSM way 834843615), within 16 m of the Shot Tower and Johns Hopkins stations of the National Transit Map Stops.'),
  named([-93.21406, 44.87643], 'minneapolis', 160, 'The timetable shape cuts the bend; the line drawn is on the Blue Line\'s own track (OSM way 22927797), within 11 m of the stops of Terminal 1 and Terminal 2 of the National Transit Map Stops.'),
  named([-80.04384, 40.38609], 'pittsburgh', 130, 'The timetable shape cuts the bend; the line drawn is in the Mt. Lebanon Tunnel (OSM way 424832311), and within 11 m of the stops Dormont Junction and Mount Lebanon of the National Transit Map Stops.'),
  named([-121.44502, 38.60534], 'sacramento', 110, 'The timetable shape cuts the bend; the line drawn is on the Blue Line\'s own track (OSM way 37108531), within 8 m of the stops Royal Oaks and Swanston of the National Transit Map Stops.'),
  // Undecided.
  named([-118.34873, 34.10378], 'lametro', 170, 'Not settled: the tunnel of the B Line 1 km from Hollywood/Highland is approximate in OpenStreetMap (OSM way 1547790106 and those after it), and the timetable shape has too few points there to say better.'),
  { near: [-117.80257, 34.05034], use: 'osm', layer: 'cr', most: 620, why: pomona },
  // The federal line lies on mapped track, and the trace had taken the track beside it.
  both([-81.03581, 33.98827], 'cr', 130, 'At Columbia Amtrak\'s shape follows the CSX Columbia Subdivision (OSM way 1374152622), not the line 0.12 km east of it (OSM way 158973918).'),
  both([-97.32208, 32.75028], 'cr', 120, 'At Fort Worth Amtrak\'s shape follows the BNSF Fort Worth Subdivision (OSM way 102653691), not the Duncan Subdivision (OSM way 102656213).'),
  both([-111.98517, 41.20989], 'icr', 220, 'At Ogden the FrontRunner has its own track (OSM way 1034900214, FrontRunner North Line), not the Evanston Subdivision (OSM way 10208196).'),
  both([-118.45167, 34.40798], 'icr', 190, 'The main track (OSM way 643031840, tagged 79 mph), not the track beside it (OSM way 643031861, tagged 25 mph).'),
  { near: [-95.35212, 29.81974], use: 'official', layer: 'cr', most: 160, cuts: [[-95.34973, 29.81032], [-95.34253, 29.81984]], why: 'At Houston Amtrak\'s shape and the federal line (NARN 444136) take a curve from the Union Pacific\'s West Belt (OSM way 103242317) to its East Belt (OSM way 103033205) that OpenStreetMap lacks; the mapped tracks only cross there, at a right angle.' },
];

// Track that a layer draws twice, one drawing exactly on the other, so that only pointing at it shows it: it names the lines of one of
// the two. {type, lines, near, within, why}: all the lines of both drawings, and a spot with the distance in metres that the track there stays within. The build
// does not need them, tests/us-map.test.mjs does.
const double = why => (type, near, within, lines) => ({ type, lines, near, within, why });
const federal = double('The lines are on two stretches of the route network here, and both take their points from the same federal rail line.');
const mappedTwice = double('The lines are on two stretches of the route network here, and both take their points from the same OpenStreetMap track.');
export const twice = [
  federal('cr', [-72.59519, 42.10481], 150, ['Amtrak Hartford Line', 'Northeast Regional', 'Valley Flyer']),
  federal('cr', [-73.94617, 41.38576], 130, ['Adirondack', 'Empire Service', 'Ethan Allen Express', 'Lake Shore Limited', 'Maple Leaf']),
  federal('cr', [-75.18141, 39.95909], 90, ['Cardinal', 'Carolinian', 'Crescent', 'Keystone Service', 'Northeast Regional', 'Palmetto', 'Silver Meteor', 'Silver Star', 'Vermonter']),
  federal('cr', [-79.96388, 40.46048], 460, ['Capitol Limited', 'Floridian', 'Pennsylvanian']),
  federal('cr', [-77.95927, 35.66588], 170, ['Auto Train', 'Carolinian', 'Floridian', 'Palmetto', 'Silver Meteor', 'Silver Star']),
  federal('cr', [-81.0372, 33.98766], 160, ['Floridian', 'Silver Star']),
  federal('cr', [-81.79579, 28.05879], 130, ['Silver Meteor', 'Silver Star']),
  federal('cr', [-77.47337, 37.57863], 120, ['Auto Train', 'Carolinian', 'Floridian', 'Northeast Regional', 'Palmetto', 'Silver Meteor', 'Silver Star']),
  federal('cr', [-79.78829, 36.06834], 160, ['Carolinian', 'Crescent', 'Piedmont']),
  federal('cr', [-75.193, 39.96749], 210, ['Cardinal', 'Carolinian', 'Crescent', 'Keystone Service', 'Northeast Regional', 'Palmetto', 'Pennsylvanian', 'Silver Meteor', 'Silver Star', 'Vermonter']),
  federal('cr', [-75.19417, 39.96812], 100, ['Cardinal', 'Carolinian', 'Crescent', 'Keystone Service', 'Northeast Regional', 'Palmetto', 'Pennsylvanian', 'Silver Meteor', 'Silver Star', 'Vermonter']),
  federal('icr', [-71.05662, 42.34848], 70, ['MBTA Framingham/Worcester Line', 'MBTA Franklin/Foxboro Line', 'MBTA Needham Line', 'MBTA Providence/Stoughton Line']),
  federal('icr', [-73.86129, 40.89743], 220, ['Metro-North Danbury Branch', 'Metro-North Harlem Line', 'Metro-North New Canaan Branch', 'Metro-North New Haven Line']),
  federal('icr', [-73.92295, 40.82049], 30, ['Metro-North Danbury Branch', 'Metro-North Harlem Line', 'Metro-North New Canaan Branch', 'Metro-North New Haven Line']),
  federal('icr', [-74.12758, 40.74361], 20, ['NJ Transit Gladstone Branch', 'NJ Transit Montclair-Boonton Line', 'NJ Transit Morris & Essex Line', 'NJ Transit North Jersey Coast Line', 'NJ Transit Northeast Corridor Line', 'NJ Transit Raritan Valley Line']),
  federal('icr', [-75.22309, 39.93077], 30, ['SEPTA Airport Line', 'SEPTA Wilmington/Newark Line']),
  federal('icr', [-73.69824, 40.65979], 150, ['LIRR Babylon Branch', 'LIRR Long Beach Branch', 'LIRR Montauk Branch', 'LIRR West Hempstead Branch']),
  federal('icr', [-73.90676, 40.74908], 110, ['LIRR Babylon Branch', 'LIRR City Terminal Zone', 'LIRR Far Rockaway Branch', 'LIRR Hempstead Branch', 'LIRR Long Beach Branch', 'LIRR Montauk Branch', 'LIRR Oyster Bay Branch', 'LIRR Port Jefferson Branch', 'LIRR Port Washington Branch', 'LIRR Ronkonkoma Branch', 'LIRR West Hempstead Branch']),
  federal('icr', [-118.2282, 34.06207], 30, ['Metrolink 91/Perris Valley Line', 'Metrolink Orange County Line', 'Metrolink Riverside Line', 'Metrolink San Bernardino Line']),
  federal('icr', [-71.06015, 42.34132], 30, ['MBTA Fairmount Line', 'MBTA Fall River/New Bedford Line', 'MBTA Franklin/Foxboro Line', 'MBTA Greenbush Line', 'MBTA Kingston Line', 'MBTA Providence/Stoughton Line']),
  federal('icr', [-71.07071, 42.37287], 80, ['MBTA Fitchburg Line', 'MBTA Haverhill Line', 'MBTA Lowell Line', 'MBTA Newburyport/Rockport Line']),
  federal('icr', [-71.07129, 42.37338], 50, ['MBTA Fitchburg Line', 'MBTA Haverhill Line', 'MBTA Lowell Line', 'MBTA Newburyport/Rockport Line']),
  mappedTwice('icr', [-73.63754, 40.74118], 20, ['LIRR Montauk Branch', 'LIRR Oyster Bay Branch', 'LIRR Port Jefferson Branch', 'LIRR Ronkonkoma Branch']),
  federal('icr', [-75.18407, 39.95691], 40, ['SEPTA Airport Line', 'SEPTA Chestnut Hill West Line', 'SEPTA Cynwyd Line', 'SEPTA Media/Wawa Line', 'SEPTA Paoli/Thorndale Line', 'SEPTA Trenton Line', 'SEPTA Wilmington/Newark Line']),
  mappedTwice('icr', [-74.12847, 40.74377], 60, ['NJ Transit Gladstone Branch', 'NJ Transit Montclair-Boonton Line', 'NJ Transit Morris & Essex Line']),
  mappedTwice('max', [-122.67061, 45.52689], 30, ['MAX Blue Line', 'MAX Orange Line', 'MAX Red Line', 'MAX Yellow Line']),
  mappedTwice('nycsubway', [-73.96936, 40.67326], 20, ['2 train', '3 train', '4 train', '5 train', 'B train', 'Q train']),
  mappedTwice('nycsubway', [-73.97674, 40.68318], 20, ['2 train', '3 train', '4 train', '5 train', 'B train', 'Q train']),
  mappedTwice('nycsubway', [-73.99491, 40.71501], 10, ['B train', 'D train', 'N train', 'Q train']),
  mappedTwice('nycsubway', [-73.99189, 40.72388], 20, ['B train', 'D train', 'F train', 'M train']),
];
