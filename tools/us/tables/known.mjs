// What was looked at and accepted by hand. Points are [lon, lat] in degrees. Every entry says why, in a sentence, and an entry that no
// longer fits the data is a problem that ../routes.mjs reports. en and type name a line of lines.mjs.

// Breaks inside the official shape of a line: {type, en, from, to, why}, a section that ends at `from`, and the spot `to` where the
// same track really goes on.
export const breaks = [];

// Loose ends of the official shape whose track is left out: {type, en, at, to?, why}, back to the first junction, or to the spot `to`.
export const spurs = [];

// Straight sections over 2 km: {near, why}, near being a spot on the section, away from its ends.
export const straight = [];

// Track ends over 400 m from a station that are right: {type, en, at, why}.
export const trackEnds = [];

// Stations off the land of the state outlines: {at, why}.
export const offLand = [];

// Stretches where one source is plainly wrong: {near, use: 'osm' | 'official', why, layer?}. near is a spot on the stretch, away from
// its ends; it counts for the nearest stretch of every layer that has one there, or only for `layer`. The official source is the federal
// rail network, or the timetable shape for a metro or tram.
export const sources = [];
