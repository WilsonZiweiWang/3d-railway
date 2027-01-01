// Draws timetable patterns on the track. Each pattern is cut where it leaves France, so nothing abroad is drawn or listed.
import { availableParallelism } from 'node:os';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import fs from 'node:fs';
import path from 'node:path';
import { borderOf } from '../germany/align.mjs';
import { buildGraph, checkRoute, route } from './graph.mjs';

// The stretches of a pattern inside France: [[stop…]], with the last stop before and the first after the border kept as a stop with `exits`.
// Of trains that call abroad twice in a row, only those between London and Brussels cross France on the way.
const THROUGH = [/St-?Pancras/i, /Bru(?:x|ss)el/i];
export function runsOf(stops, inside, exits) {
  const runs = [], abroad = stop => ({ ...stop, exits });
  let run = null;
  const home = stop => !stop.abroad && inside(stop.point);
  stops.forEach((stop, i) => {
    if (home(stop)) {
      if (!run) run = i ? [abroad(stops[i - 1])] : [];
      run.push(stop);
    } else if (run) { runs.push([...run, abroad(stop)]); run = null; }
    else if (i && !home(stops[i - 1]) && THROUGH.every(name => name.test(stops[i - 1].name + ' ' + stop.name))) runs.push([abroad(stops[i - 1]), abroad(stop)]);
  });
  if (run) runs.push(run);
  return runs.filter(list => list.length > 1);
}

// A pattern may have `via`: [{from, to, name, point}], places without a call where the train turns back or that it must pass between two stops.
// The route is found through them, then both parts count as one leg again.
function routeVia(graph, run, { profile, via }) {
  if (!via) return route(graph, { stops: run, profile });
  const stops = run.flatMap((stop, i) => [stop, ...via.filter(({ from, to }) => from === stop.name && to === run[i + 1]?.name).map(({ name, point }) => ({ id: 'via', name, point, seconds: null, departs: null }))]);
  const found = route(graph, { stops, profile }), legs = [];
  found.legs.forEach((leg, i) => {
    if (stops[i].id === 'via') { const last = legs.pop(); legs.push({ ...leg, metres: last.metres + leg.metres, seconds: last.seconds + leg.seconds, from: last.from }); } else legs.push(leg);
  });
  return { ...found, legs };
}

// {parts, stops, reversals, legs, reason}: `parts` is the drawn track, `stops` the French stops, `reason` why the pattern can't be trusted.
export function traceWith(graph, { inside, exits }, pattern, reviewed) {
  const parts = [], stops = [], reversals = [], legs = [];
  let reason = null;
  for (const run of runsOf(pattern.stops, inside, exits)) {
    const found = routeVia(graph, run, pattern);
    reason ??= checkRoute(found, run, pattern.profile, reviewed);
    for (const stop of run) if (!stop.exits) stops.push(stop.id);
    if (found.issue) continue;
    parts.push(found.points);
    reversals.push(...found.reversals);
    found.legs.forEach((leg, i) => legs.push([run[i].name, run[i + 1].name, Math.round(leg.metres), Math.round(leg.seconds), Math.round(leg.away), Math.round(leg.from)]));
  }
  return { parts, stops, reversals, legs, reason };
}

export function countryOf(folder) {
  return borderOf(JSON.parse(fs.readFileSync(path.join(folder, 'country.json'), 'utf8')).flat());
}

function load(folder) {
  const osm = JSON.parse(fs.readFileSync(path.join(folder, 'osm.json'), 'utf8')), graph = buildGraph(osm);
  return { graph, frame: { inside: countryOf(folder).inside, exits: osm.borders.filter(node => osm.nodes[node]).map(node => ({ node, point: osm.nodes[node] })) } };
}

// Traces all patterns with several workers. Returns results in the order given, whatever the number of workers.
export async function traceAll(patterns, folder, reviewed = []) {
  const results = new Array(patterns.length), size = 12, count = Math.min(6, Math.max(1, availableParallelism() - 2));
  let next = 0;
  await Promise.all(Array.from({ length: count }, () => new Promise((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: { trace: true, folder, reviewed }, resourceLimits: { maxOldGenerationSizeMb: 6000 } });
    const give = () => {
      if (next >= patterns.length) { worker.terminate(); resolve(); return; }
      const from = next;
      next += size;
      worker.postMessage({ from, list: patterns.slice(from, next) });
    };
    worker.on('message', message => { message?.list.forEach((found, i) => { results[message.from + i] = found; }); give(); });
    worker.on('error', reject);
  })));
  return results;
}

if (!isMainThread && workerData?.trace) {
  const { graph, frame } = load(workerData.folder), reviewed = new Set(workerData.reviewed);
  parentPort.on('message', ({ from, list }) => parentPort.postMessage({ from, list: list.map(pattern => traceWith(graph, frame, pattern, reviewed)) }));
  parentPort.postMessage(null);
}
