// What was looked at and accepted by hand. Points are [lon, lat] in degrees. Every entry says why, in a sentence, and an entry that no
// longer fits the data is a problem that ../routes.mjs reports. en and type name a line of lines.mjs.

import { metres } from '../../routes/geo.mjs';

// Breaks inside the official shape of a line: {type, en, from, to, why}, a section that ends at `from`, and the spot `to` where the
// same track really goes on.
export const breaks = [];

// Loose ends of the official shape whose track is left out: {type, en, at, to?, why}, back to the first junction, or to the spot `to`.
export const spurs = [
  { type: 'cr', en: 'Texas Eagle', at: [-118.22587, 34.02637], why: 'A section of Amtrak\'s shape that runs 4 km south from the junction outside Los Angeles Union Station, where the train ends.' },
  { type: 'cr', en: 'Southwest Chief', at: [-90.51648, 40.88938], why: 'A section of 3 km of Amtrak\'s shape west of Galesburg that leads off the route to no station.' },
  { type: 'icr', en: 'RTD N Line', at: [-104.96528, 39.9286], to: [-104.96228, 39.92344], why: 'The shape runs 0.6 km on past the last station, Eastlake & 124th.' },
];

// Loose ends of the official shape that stop short of a station: {type, en, from, to, why}. The line goes on along the mapped track to `to`.
const NOL = [-90.078291, 29.946085], WAS = [-77.006422, 38.896993], TPA = [-82.450777, 27.952492], MKE = [-87.917104, 43.034518];
const shortOf = (en, from, to, name) => ({ type: 'cr', en, from, to, why: `Amtrak's shape stops ${Math.round(metres(from, to) / 100) / 10} km short of ${name}, where the train starts and ends.` });
export const extensions = [
  ...['Mardi Gras Service', 'City of New Orleans', 'Crescent', 'Sunset Limited'].map(en => shortOf(en, [-90.09684, 29.96018], NOL, 'New Orleans Union Passenger Terminal')),
  ...['Capitol Limited', 'Vermonter'].map(en => shortOf(en, [-77.00407, 38.90378], WAS, 'Washington Union Station')),
  ...['Floridian', 'Silver Star'].map(en => shortOf(en, [-82.44807, 27.95603], TPA, 'Tampa Union Station')),
  shortOf('Hiawatha', [-87.91215, 43.03327], MKE, 'Milwaukee Intermodal Station'),
];

// Runs of the timetable shapes of a line that are wrong where they pass a spot: {type, en, near, why}. They are left out.
export const runs = [
  { type: 'icr', en: 'Altamont Corridor Express', near: [-121.9412, 37.59945], why: 'The eastbound shape lies on the Niles Canyon Railway, a heritage line; the westbound one is on the Union Pacific track through the same canyon.' },
];

// Lines whose official shape is wrong as a whole: {type, en, take, why}. They follow the route relations that `take` means, as in lines.mjs.
export const shapes = [
  { type: 'septa', en: 'T2', take: { name: 'SEPTA T2', ref: 'T2' }, why: 'Its timetable shapes hold runs to the depot over the tracks of the T4 and T5, and jump 1 km where there is no track.' },
];

// Breaks over 500 m in the mapped track that the official shape fills rightly although the federal network has no track there either:
// {type, en, near, why}, near being a spot in the break.
export const fills = [
  { type: 'icr', en: 'LIRR Ronkonkoma Branch', near: [-72.367, 41.0988], why: 'The last 0.7 km to Greenport station: the timetable shape ends at the station, the federal line is 0.2 km beside it.' },
];

// Straight sections over 2 km: {near, why}, near being a spot on the section, away from its ends.
export const straight = [
  { near: [-122.21476, 37.86199], why: 'The Berkeley Hills Tunnel of BART, 4.7 km long; the timetable shape bends by only 11 m.' },
  { near: [-118.35679, 34.11873], why: 'The tunnel of the Los Angeles B Line under the Hollywood Hills, which OpenStreetMap draws as one straight section and calls approximate; the timetable shape has only one point in it, 0.14 km beside.' },
];

// Track ends over 400 m from a station that are right: {type, en, at, why}.
export const trackEnds = [];

// Stations off the land of the state outlines: {at, why}.
export const offLand = [];

// Stretches where one source is plainly wrong: {near, use: 'osm' | 'official', why, layer?}. near is a spot on the stretch, away from
// its ends; it counts for the nearest stretch of every layer that has one there, or only for `layer`. The official source is the federal
// rail network, or the timetable shape for a metro or tram.
export const sources = [];
