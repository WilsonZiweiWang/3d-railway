// What was looked at and accepted by hand. Points are [lon, lat] in degrees. Every entry says why, in a sentence, and an entry that no
// longer fits the data is a problem that ../routes.mjs reports. en and type name a line of lines.mjs.

import { metres } from '../../routes/geo.mjs';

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

// Loose ends of the official shape that stop short of a station: {type, en, from, to, why}. The line goes on along the mapped track to `to`.
const NOL = [-90.078291, 29.946085], WAS = [-77.006422, 38.896993], TPA = [-82.450777, 27.952492], MKE = [-87.917104, 43.034518], MIA = [-80.25819, 25.8495];
const shortOf = (en, from, to, name, way) => ({ type: 'cr', en, from, to, why: `Amtrak's shape stops ${(metres(from, to) / 1000).toFixed(1)} km short of ${name} in the NTAD Amtrak Stations; mapped track goes on to it (OSM way ${way}).` });
export const extensions = [
  ...['Mardi Gras Service', 'City of New Orleans', 'Crescent', 'Sunset Limited'].map(en => shortOf(en, [-90.09684, 29.96018], NOL, 'New Orleans (NOL)', 12692790)),
  ...['Capitol Limited', 'Vermonter'].map(en => shortOf(en, [-77.00407, 38.90378], WAS, 'Washington (WAS)', 982150376)),
  ...['Floridian', 'Silver Star'].map(en => shortOf(en, [-82.44807, 27.95603], TPA, 'Tampa (TPA)', 939951898)),
  shortOf('Hiawatha', [-87.91215, 43.03327], MKE, 'Milwaukee (MKE)', 110855805),
  ...['Silver Meteor', 'Silver Star'].map(en => shortOf(en, [-80.2582, 25.8546], MIA, 'Miami (MIA), after the loop is left out,', 11106917)),
];

// Runs of the timetable shapes of a line that are wrong where they pass a spot: {type, en, near, why}. They are left out.
export const runs = [
  { type: 'icr', en: 'Altamont Corridor Express', near: [-121.9412, 37.59945], why: 'The eastbound shape lies on the Niles Canyon Railway, a heritage line (OSM way 23998442, usage=tourism); the westbound one lies along the Union Pacific track in the same canyon (OSM way 6337308).' },
];

// Lines whose official shape is wrong as a whole: {type, en, take, why}. They follow the route relations that `take` means, as in lines.mjs.
export const shapes = [
  { type: 'septa', en: 'T2', take: { name: 'SEPTA T2', ref: 'T2' }, why: 'Its timetable shapes also run for 9 km over tracks of the T4 and T5 more than 0.35 km from every stop of its route relations (OSM relations 2717636 and 10703187), and jump 1 km where there is no track.' },
];

// Breaks over 500 m in the mapped track that the official shape fills rightly although the federal network has no track there either:
// {type, en, near, why}, near being a spot in the break.
export const fills = [
  { type: 'icr', en: 'LIRR Ronkonkoma Branch', near: [-72.367, 41.0988], why: 'The last 0.7 km to Greenport: the timetable shape ends at the station of the National Transit Map Stops, the mapped track (OSM way 377806762) stops short of it, and the federal line (NARN 388640) is 0.2 km beside.' },
];

// Where a line is right although it is over 200 m from its own official shape: {type, en, near, why}, near being a spot on the line or on
// the shape in that part, or `whole` instead of near for a shape that is wrong all along.
const off = (type, en, spots, why) => spots.map(near => ({ type, en, near, why }));
const harlem = 'The timetable shape cuts across here; the federal line and the mapped Harlem Line (OSM way 184252702 and those after it) lie on each other.';
const pomona = 'Not settled: Amtrak\'s shape follows a federal line (NARN 344359) from which the nearest mapped track is up to 0.6 km away; the line drawn is on the Union Pacific\'s Alhambra Subdivision (OSM way 178088580), beside which there is a federal line, too (NARN 335894).';
export const moved = [
  { type: 'icr', en: 'Metro-North Waterbury Branch', whole: true, why: 'The timetable shape has only 8 points and leaves the track by up to 2.3 km; the line drawn is within 21 m of both the federal line and OpenStreetMap (ruling R37).' },
  ...off('icr', 'Metro-North Harlem Line', [[-73.5719, 41.64583], [-73.57437, 41.69514], [-73.56644, 41.76228], [-73.55949, 41.79145], [-73.61785, 41.44363]], harlem),
  ...off('icr', 'NJ Transit Port Jervis Line', [[-74.14621, 41.28415]], 'The timetable shape cuts a bend; the federal line and the mapped Southern Tier Line (OSM way 96005764) lie within 2 m of each other.'),
  ...off('icr', 'RTD A Line', [[-104.73348, 39.83559], [-104.73545, 39.83746]], 'The timetable shape cuts the bend at the airport; the federal line and the mapped RTD A Line (OSM way 220697502) lie within 2 m of each other.'),
  ...off('icr', 'TEXRail', [[-97.04593, 32.92256]], 'The timetable shape cuts the bend; the federal line and the mapped TEXRail track (OSM way 384135063) lie within 1 m of each other.'),
  ...off('cr', 'California Zephyr', [[-96.71181, 40.81547]], 'At Lincoln the nearest mapped track is up to 0.2 km from the federal line that Amtrak\'s shape follows; the line drawn is on the mapped main tracks (such as OSM way 896831113) and passes 0.09 km from the station (LNK), the federal line 0.12 km.'),
  ...off('cr', 'Empire Builder', [[-93.2138, 44.97811], [-93.21495, 44.97608]], 'In Minneapolis the nearest mapped track is up to 0.25 km from the federal line that Amtrak\'s shape follows; the line drawn is on the BNSF Midway Subdivision (OSM way 360131250).'),
  ...['Sunset Limited', 'Texas Eagle'].flatMap(en => off('cr', en, [[-117.80579, 34.04707], [-117.80671, 34.05478]], pomona)),
];

// Straight sections over 2 km: {near, why}, near being a spot on the section, away from its ends.
export const straight = [
  { near: [-122.21476, 37.86199], why: 'The Berkeley Hills Tunnel (OSM ways 154650336 and 154666459, each 5.13 km), of which 4.7 km are drawn without a point; the timetable shape bends by only 11 m there.' },
  { near: [-118.35679, 34.11873], why: 'A tunnel of the Los Angeles B Line that OpenStreetMap draws as one straight section of 3.1 km and calls approximate (OSM way 1547790104); the timetable shape has only one point in it, 0.14 km beside.' },
];

// Track ends over 400 m from a station that are right: {type, en, at, why}.
export const trackEnds = [];

// Stations off the land of the state outlines: {at, why}.
export const offLand = [];

// Stretches where one source is plainly wrong: {near, use: 'osm' | 'official', why, layer?}. near is a spot on the stretch, away from
// its ends; it counts for the nearest stretch of every layer that has one there, or only for `layer`. The official source is the federal
// rail network, or the timetable shape for a metro or tram.
const both = (near, layer, why) => ({ near, use: 'official', layer, why: `${why} The federal line lies on that track.` });
export const sources = [
  both([-113.32153, 35.51278], 'cr', 'Two main tracks 0.25 km apart: Amtrak\'s shape follows OSM way 1059274671, not OSM way 16978048.'),
  both([-81.03581, 33.98827], 'cr', 'At Columbia Amtrak\'s shape follows the CSX Columbia Subdivision (OSM way 1374152622), not the line 0.12 km east of it (OSM way 158973918).'),
  both([-90.20995, 38.62366], 'cr', 'At St. Louis Amtrak\'s shape follows the Merchants Subdivision (OSM way 338518231), not the Jefferson City Subdivision (OSM way 338518236).'),
  both([-97.32208, 32.75028], 'cr', 'At Fort Worth Amtrak\'s shape follows the BNSF Fort Worth Subdivision (OSM way 102653691), not the Duncan Subdivision (OSM way 102656213).'),
  both([-111.98517, 41.20989], 'icr', 'At Ogden the FrontRunner has its own track (OSM way 1034900214, FrontRunner North Line), not the Evanston Subdivision (OSM way 10208196).'),
  both([-118.45167, 34.40798], 'icr', 'The main track (OSM way 643031840, tagged 79 mph), not the track beside it (OSM way 643031861, tagged 25 mph).'),
];
