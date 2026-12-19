// Reads the land ministry's list of railway lines and stations (N02) and writes the compact list official.tsv.
// Points are [lon, lat] in degrees.
import fs from 'node:fs';
import path from 'node:path';
import { lengthOf, metres } from '../routes/geo.mjs';

export const FOLDER = 'N02-25_GML/UTF-8';

const readGeoJson = file => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')).features;

// The spot halfway along a line.
function middle(points) {
  const half = lengthOf(points) / 2;
  let before = 0;
  for (let i = 1; i < points.length; i++) {
    const d = metres(points[i - 1], points[i]);
    if (before + d >= half && d > 0) {
      const t = (half - before) / d, a = points[i - 1], b = points[i];
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    }
    before += d;
  }
  return points[0];
}

// `folder` holds the unpacked N02 zip. kind is the railway class (N02_001) and owner the operator class (N02_002), both as in the file.
// sections: {operator, line, kind, owner, points}. stations: {operator, line, name, code, group, at}, where `at` is the middle of the platform line.
export function readOfficial(folder) {
  const dir = path.join(folder, FOLDER);
  const sections = readGeoJson(path.join(dir, 'N02-25_RailroadSection.geojson')).map(({ properties: p, geometry }) => ({
    operator: p.N02_004, line: p.N02_003, kind: p.N02_001, owner: p.N02_002, points: geometry.coordinates,
  }));
  const stations = readGeoJson(path.join(dir, 'N02-25_Station.geojson')).map(({ properties: p, geometry }) => ({
    operator: p.N02_004, line: p.N02_003, name: p.N02_005, code: p.N02_005c, group: p.N02_005g, at: middle(geometry.coordinates),
  }));
  return { sections, stations };
}

// Compares by code point (the same as comparing UTF-8 bytes), so that the order is the same on every computer.
const byCodePoint = (a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b));

// The rows of official.tsv, sorted: operator, line, group, station name, with tabs between. One row per station record.
export function officialRows(stations) {
  return stations.map(s => [s.operator, s.line, s.group, s.name].join('\t')).sort(byCodePoint);
}

// UTF-8, LF line endings, no byte order mark.
export function writeOfficialList(stations, file) {
  fs.writeFileSync(file, officialRows(stations).map(r => r + '\n').join(''));
}
