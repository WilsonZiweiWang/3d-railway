// What was looked at and decided by hand about the official track. Points are [lon, lat] in degrees, as in the ministry's file.
// Every entry names a line of lines.mjs and says why. An entry that no longer fits the data stops the run.

// Breaks inside a line: a section that ends at `from`, and the spot `to` where the same track really goes on.
export const breaks = [
  { line: 'Sanyo Main Line', from: [131.69011, 34.0546], to: [131.69019, 34.05468], why: 'East of Tonomi the sections miss each other by 12 m.' },
  { line: 'Nippo Main Line', from: [131.53371, 33.42898], to: [131.53373, 33.42897], why: 'Near Nakayamaga the sections miss each other by 2 m.' },
  { line: 'Hakodate Main Line', from: [141.43719, 43.04715], to: [141.43881, 43.04684], why: 'The stretch at Heiwa is listed only under the Chitose Line.' },
  { line: 'Chitose Line', from: [141.44191, 43.04623], to: [141.43881, 43.04684], why: 'East of Heiwa the official file has only the Hakodate Main Line, which runs beside it.' },
  { line: 'Yamanote Line', from: [139.76668, 35.68097], to: [139.76732, 35.68122], why: 'At Tokyo the two halves of the loop end at different platforms, 60 m apart.' },
];

// Loose ends whose track is left out, back to the junction it leaves from, or to the spot `to`.
export const spurs = [
  { line: 'Tokaido Shinkansen', at: [136.84975, 35.17912], why: 'A depot track west of Nagoya.' },
  { line: 'Muroran Main Line', at: [141.73593, 42.70903], why: 'A link to the Chitose Line at Uenae that has no station and no regular passenger trains.' },
  { line: 'Keiyo Line', at: [140.08672, 35.62164], why: 'A side track near Inage-Kaigan that ends without a station.' },
  { line: 'Nippo Main Line', at: [131.85767, 33.07903], why: 'A freight track west of Tsukumi.' },
  { line: 'Kusatsu Line', at: [135.95754, 35.01731], to: [135.96146, 35.02242], why: 'Track beyond the last station, Kusatsu.' },
  { line: 'Nara Line', at: [135.75412, 34.98546], to: [135.75932, 34.98517], why: 'Track beyond the last station, Kyoto.' },
  { line: 'Sapporo Subway Namboku Line', at: [141.35797, 42.987], to: [141.35854, 42.99118], why: 'Track beyond the last station, Makomanai.' },
];

// Loose ends more than 400 m from a station of the line that are right.
export const trackEnds = [];
