// National Rail trains in Great Britain, from OpenStreetMap's route relations. The operators' timetable files may not be republished, so nothing here comes from one.
import { metres } from '../routes/geo.mjs';
import { plain } from '../france/inventory.mjs';
import { added, abroad, broken, extras, leftOut, renamed } from './national-tables.mjs';

// Operators by the words of a relation's operator and name, first match first: [test, category, brand, operator, more].
const rule = (test, category, brand, operator, more) => ({ test, category, brand, operator, ...more });
const RULES = [
  rule(/High Speed: |London St Pancras - Margate|Margate => London St Pancras/, 'highSpeed', 'Southeastern High Speed', 'Southeastern', { profile: 'highSpeed' }),
  rule(/Avanti/, 'intercity', 'Avanti West Coast', 'Avanti West Coast'),
  rule(/London North Eastern|Virgin Trains East Coast/, 'intercity', 'LNER', 'London North Eastern Railway'),
  rule(/Lumo/, 'intercity', 'Lumo', 'Lumo'),
  rule(/Grand Central/, 'intercity', 'Grand Central', 'Grand Central'),
  rule(/Caledonian Sleeper/, 'intercity', 'Caledonian Sleeper', 'Caledonian Sleeper'),
  rule(/Cross ?Country/, 'intercity', 'CrossCountry', 'CrossCountry'),
  rule(/Trans ?Pennine|TransPennine/i, 'intercity', 'TransPennine Express', 'TransPennine Express'),
  rule(/Midland Main Line|EMR: |Liverpool => Norwich|Norwich → Liverpool/, 'intercity', 'East Midlands Railway', 'East Midlands Railway'),
  rule(/GWR: .*London Paddington/, 'intercity', 'GWR', 'Great Western Railway'),
  rule(/London => Norwich|Norwich => London/, 'intercity', 'Greater Anglia', 'Greater Anglia'),
  rule(/Elizabeth line/, 'suburban', 'Elizabeth line', 'Transport for London', { system: 'london' }),
  rule(/(Liberty|Lioness|Mildmay|Suffragette|Weaver|Windrush) Line/, 'suburban', null, 'London Overground', { system: 'london' }),
  rule(/Merseyrail.*Northern Line/, 'suburban', 'Northern Line', 'Merseyrail', { system: 'liverpool' }),
  rule(/Merseyrail.*Wirral Line/, 'suburban', 'Wirral Line', 'Merseyrail', { system: 'liverpool' }),
  rule(/Heathrow Express/, 'regional', 'Heathrow Express', 'Heathrow Express'),
  rule(/Gatwick Express/, 'regional', 'Gatwick Express', 'Govia Thameslink Railway'),
  rule(/Stansted Express/, 'regional', 'Stansted Express', 'Greater Anglia'),
  rule(/Thameslink: /, 'regional', 'Thameslink', 'Govia Thameslink Railway'),
  rule(/Great Northern: /, 'regional', 'Great Northern', 'Govia Thameslink Railway'),
  rule(/Southern/, 'regional', 'Southern', 'Govia Thameslink Railway'),
  rule(/Southeastern/, 'regional', 'Southeastern', 'Southeastern'),
  rule(/c2c/, 'regional', 'c2c', 'c2c'),
  rule(/Chiltern/, 'regional', 'Chiltern', 'Chiltern Railways'),
  rule(/East Midlands/, 'regional', 'East Midlands Railway', 'East Midlands Railway'),
  rule(/Greater Anglia/, 'regional', 'Greater Anglia', 'Greater Anglia'),
  rule(/Great Western/, 'regional', 'GWR', 'Great Western Railway'),
  rule(/South Western|Lymington Flyer/, 'regional', 'South Western Railway', 'South Western Railway'),
  rule(/Island Line/, 'regional', 'Island Line', 'South Western Railway'),
  rule(/LNWR/, 'regional', 'London Northwestern', 'West Midlands Trains'),
  rule(/West Midlands/, 'regional', 'West Midlands Railway', 'West Midlands Trains'),
  rule(/Trafnidiaeth Cymru|Transport for Wales/, 'regional', 'Transport for Wales', 'Transport for Wales'),
  rule(/ScotRail/, 'regional', 'ScotRail', 'ScotRail'),
  rule(/Northern|Arriva (Rail|Trains) North|Headbolt Lane to Wigan|Wigan Wallgate to Headbolt/, 'regional', 'Northern', 'Northern'),
];
export const ruleFor = ({ operator = '', name = '' }) => RULES.find(({ test }) => test.test(`${operator} ${name}`));

const bare = name => plain(name.replace(/\s*\((High|Low) Level\)/, ''));
// National Rail's own name where the map has a shorter one.
const NAMES = { 'St Pancras International': 'London St Pancras', 'Charing Cross': 'London Charing Cross', 'Charing Cross (Glasgow)': 'Charing Cross' };
const NEAR = 900;                       // metres between a stop on the track and its station

/** Stations of the National Rail network in stops.json, and the one that a stop on the track belongs to. */
export function stationsOf(stops) {
  const list = Object.entries(stops).filter(([, { tags }]) => ['station', 'halt'].includes(tags.railway) && (/National Rail|Overground|Elizabeth/i.test(tags.network ?? '') || tags.name === 'St Pancras International') && tags.name && tags.name !== 'London St. Pancras International')
    .map(([node, { point, tags }]) => ({ id: 'n' + node, name: NAMES[tags.name] ?? tags.name.replace(/\s*\(.*\)$/, ''), point, operator: tags.operator ?? '' })).sort((a, b) => a.id < b.id ? -1 : 1);
  const cells = Map.groupBy(list, ({ point: [x, y] }) => Math.round(x * 20) + ',' + Math.round(y * 20));
  const near = ([x, y]) => [-1, 0, 1].flatMap(i => [-1, 0, 1].flatMap(j => cells.get((Math.round(x * 20) + i) + ',' + (Math.round(y * 20) + j)) ?? []));
  const stationOf = ({ point, tags }) => {
    const around = near(point).map(station => ({ station, away: metres(station.point, point) })).filter(({ away }) => away < NEAR).sort((a, b) => a.away - b.away), name = tags.name && bare(tags.name);
    return (name && around.find(({ station }) => bare(station.name) === name) || name && around.find(({ station }) => [bare(station.name), name].some((text, i, both) => text.includes(both[1 - i]))) || around.find(({ away }) => away < 250))?.station;
  };
  const named = name => { const found = list.filter(station => station.name === name); if (found.length !== 1) throw new Error(`${found.length} stations called ${name}`); return found[0]; };
  return { list, stationOf, named };
}

const callAt = (station, node, point = station.point) => ({ id: 'osm:' + station.id, name: station.name, point, platform: node, seconds: null, departs: null });

/** The trains as patterns, like those of a timetable; both directions together. `unknown` lists stops that belong to no station. */
export function nationalPatterns(routes, stops) {
  const { stationOf, named, list } = stationsOf(stops), found = new Map(), unknown = new Set(), skipped = [];
  const add = (own, calls) => {
    const names = calls.map(({ id }) => id), key = [names.join('|'), names.toReversed().join('|')].sort()[0];
    const id = JSON.stringify(['national', own.category, own.brand, own.label ?? '', key]);
    if (!found.has(id)) found.set(id, { id, category: own.category, system: own.system, key: own.brand, label: own.label ?? own.brand, name: own.label ?? own.brand, byEnds: !own.system && !own.label, operator: own.operator, profile: own.profile ?? 'train', feed: 'osm', trips: 1, stops: calls, relations: [] });
    if (own.relation) found.get(id).relations.push(own.relation);
  };
  for (const { id, tags, members } of routes) {
    if (tags.route !== 'train' || leftOut.has(id)) continue;
    const own = ruleFor(tags);
    if (!own) { skipped.push([id, tags.operator ?? '', tags.name ?? '']); continue; }
    const calls = [];
    for (const [kind, ref, role] of members) {
      if (kind !== 'n' || !/^stop/.test(role) || !stops[ref]) continue;
      const station = stationOf(stops[ref]);
      if (!station) { unknown.add(`${stops[ref].tags.name} (${ref})`); continue; }
      if (calls.at(-1)?.id !== 'osm:' + station.id) calls.push(callAt(station, String(ref), stops[ref].point));
    }
    for (const [name, a, b] of added.get(id) ?? []) {
      const old = calls.findIndex(stop => stop.name === name);
      if (old >= 0) calls.splice(old, 1);
      const i = calls.findIndex((stop, n) => b ? n && [stop.name, calls[n - 1].name].sort().join() === [a, b].sort().join() : stop.name === a && (n === 0 || n === calls.length - 1));
      if (i < 0) throw new Error(`Relation ${id}: no place for ${name} at ${a} and ${b ?? 'the end'}`);
      calls.splice(b ? i : i && i + 1, 0, callAt(named(name), 'n'));
    }
    if (calls.length < 2) { skipped.push([id, tags.operator ?? '', tags.name ?? '']); continue; }
    const label = renamed[id] ?? (own.system ? own.brand ?? /(\w+) Line/.exec(tags.name)[0].replace('Line', 'line') : undefined);
    const cut = calls.findIndex((stop, i) => i && broken.some(pair => pair.includes(stop.name) && pair.includes(calls[i - 1].name)));
    for (const part of cut < 0 ? [calls] : [calls.slice(0, cut), calls.slice(cut)]) if (part.length > 1) add({ ...own, label, relation: id }, part);
  }
  for (const { names, ...own } of extras) add(own, names.map(name => callAt(named(name), 'n')));
  for (const { end, ...own } of abroad) add(own, [callAt(named('London St Pancras'), 'n'), { id: 'abroad:' + end.name, platform: end.name, seconds: null, departs: null, abroad: true, ...end }]);
  const served = new Set([...found.values()].flatMap(({ stops: calls }) => calls.map(({ id }) => id)));
  return { patterns: [...found.values()], unknown: [...unknown], skipped, unserved: list.filter(({ id }) => !served.has('osm:' + id)) };
}
