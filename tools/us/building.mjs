// Selects the OpenStreetMap ways of the lines being built and makes their routes. Points are [lon, lat] in degrees.
import { buildingRoutes as routesOf } from '../japan/building.mjs';

export { gapProblems } from '../japan/building.mjs';

const isConstruction = ({ tags: t }) => t.railway === 'construction' || !!t.construction || !!t['construction:railway'];

// The ways an entry of tables/building.mjs takes, each once, in the order of `ways`. A selector {within?, name?, except?, exceptIds?,
// mappedAsOpen?} takes ways under construction: those that lie wholly in the box [west, south, east, north] and whose name holds `name` but
// none of `except`, less those with an id in `exceptIds`. US line names repeat from city to city, so most need the box.
// mappedAsOpen: also ways that OpenStreetMap has as open track.
export function waysForBuilding(entry, ways) {
  for (const s of entry.ways) if (!s.name && (s.mappedAsOpen || !s.within)) throw new Error(`${entry.en}: a selector needs a name${s.mappedAsOpen ? '' : ' or a box'}`);
  const takes = ({ within, name = '', except = [], exceptIds = [], mappedAsOpen }, way) => {
    const called = way.tags.name ?? '';
    return (mappedAsOpen || isConstruction(way)) && called.includes(name) && !except.some(part => called.includes(part)) && !exceptIds.includes(way.id)
      && (!within || way.points.every(([x, y]) => x >= within[0] && x <= within[2] && y >= within[1] && y <= within[3]));
  };
  return ways.filter(way => entry.ways.some(selector => takes(selector, way)));
}

export const buildingRoutes = (entries, ways) => routesOf(entries, ways, waysForBuilding);
