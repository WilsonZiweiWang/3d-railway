import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { classify, tidyName } from '../tools/france/classify.mjs';
import { readFeed } from '../tools/france/gtfs.mjs';

const snapshot = { start: '20261229', end: '20270124' };
function feed(tables) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'france-gtfs-'));
  for (const [name, text] of Object.entries(tables)) fs.writeFileSync(path.join(folder, name + '.txt'), text.trim().split('\n').map(line => line.trim()).join('\r\n'));
  return folder;
}
const at = (name, platform = '', id = name) => ({ id, name, platform });
const train = (kind, ...names) => names.map(name => at(name, `StopPoint:OCE${kind}-87000000`));
const sncf = { id: '83582' }, route = (code, name, type = '2') => ({ route_short_name: code, route_long_name: name, route_type: type, agency: 'SNCF VOYAGEURS' });

test('counts both directions once, applies calendar exceptions and reads quoted fields', () => {
  const folder = feed({
    agency: 'agency_id,agency_name\n1,Irigo', routes: 'route_id,agency_id,route_short_name,route_long_name,route_type\nA,1,A,"Roseraie, Ardenne",0\nX,1,X,Bus,3',
    calendar: 'service_id,monday,tuesday,wednesday,thursday,friday,saturday,sunday,start_date,end_date\nweek,1,1,1,1,1,0,0,20261101,20270301\nold,1,1,1,1,1,1,1,20260101,20260601',
    calendar_dates: 'service_id,date,exception_type\nweek,20270101,2\nold,20270102,1',
    trips: 'route_id,service_id,trip_id\nA,week,out\nA,week,back\nA,old,short\nX,week,bus',
    stops: 'stop_id,stop_name,stop_lon,stop_lat,parent_station\np1,"Un, quai 1",0.1,47,P\nP,"Un",0.1,47,\nb,Deux,0.2,47,\nc,Trois,0.3,47,',
    stop_times: `trip_id,arrival_time,departure_time,stop_id,stop_sequence,pickup_type,drop_off_type
      out,08:00:00,08:00:00,p1,1,0,0\nout,08:02:00,08:03:00,b,2,0,0\nout,08:05:00,08:05:00,c,10,0,0
      back,09:05:00,09:05:00,p1,3,0,0\nback,09:02:00,09:02:00,b,2,0,0\nback,09:00:00,09:00:00,c,1,0,0
      short,24:10:00,24:10:00,b,1,0,0\nshort,24:12:00,24:12:00,c,2,0,0\nbus,1:00:00,1:00:00,b,1,0,0\nbus,1:10:00,1:10:00,c,2,0,0`,
  });
  const { patterns } = readFeed(folder, { id: '80036', producer: 'Angers' }, snapshot);
  assert.equal(patterns.length, 2);
  const long = patterns.find(({ stops }) => stops.length === 3), short = patterns.find(({ stops }) => stops.length === 2);
  assert.equal(long.trips, 2 * 18);
  assert.equal(short.trips, 1);
  assert.deepEqual(long.stops.map(({ name }) => name).sort(), ['Deux', 'Trois', 'Un']);
  assert.deepEqual([long.category, long.system, long.name], ['tram', 'angers', 'A']);
  const [, two] = long.stops;
  assert.equal(two.departs - two.seconds, 60);
  fs.rmSync(folder, { recursive: true });
});

test('leaves out coaches filed as trains, ski trains and trains filed twice', () => {
  assert.equal(classify(sncf, route('C5', 'A - B'), '', train('Car TER', 'A', 'B')).excluded, 'Coach');
  assert.equal(classify(sncf, route('633H', 'x'), '', train('OUIGO', 'Paris', 'Bourg-Saint-Maurice')).excluded, 'Winter ski train');
  assert.match(classify(sncf, route('T14', 'x', '0'), '', train('TramTrain', 'Mulhouse', 'Thann')).excluded, /own timetable/);
  assert.match(classify({ id: '67595' }, route('TER', 'x'), '', train('', 'A', 'B')).excluded, /national/);
  assert.match(classify({ id: '82199' }, route('', 'x'), '', [at('Bruxelles-Midi'), at('Amsterdam-Centraal')]).excluded, /outside/);
});

test('sorts trains into categories with the track they may use', () => {
  const kind = (...args) => { const { category, name, profile } = classify(...args); return [category, name, profile]; };
  assert.deepEqual(kind(sncf, route('401D', 'x'), '', train('TGV INOUI', 'Paris', 'Rennes')), ['highSpeed', 'TGV INOUI Paris – Rennes – Saint-Malo', 'highSpeed']);
  assert.deepEqual(kind(sncf, route('434A', 'x'), '', train('Train', 'Paris', 'Nantes')), ['intercity', 'OUIGO Train Classique Paris – Nantes', 'train']);
  assert.deepEqual(kind(sncf, route('INCONNU', '-'), '', train('INTERCITES de nuit', 'Paris Austerlitz', 'Cerbère')), ['intercity', 'Intercités de nuit Paris – Perpignan – Cerbère', 'train']);
  assert.deepEqual(kind(sncf, route('K4', 'PARIS - ARGENTAN - GRANVILLE'), '', train('Train TER', 'Paris', 'Granville')), ['regional', 'K4 Paris – Argentan – Granville', 'train']);
  assert.deepEqual(kind(sncf, route('K92+', 'Calais-Frethun - Lille Europe - Arras Tergv'), '', train('Train TER', 'Calais', 'Lille'))[2], 'highSpeed');
  assert.deepEqual(kind(sncf, route('L4', 'ANNEMASSE - COPPET'), '', train('Train TER', 'Annemasse', 'Coppet')).slice(0, 2), ['suburban', 'L4']);
  assert.deepEqual(kind(sncf, route('L4', '4. Limoges - Brive'), '', train('Train TER', 'Limoges', 'Brive')).slice(0, 2), ['regional', 'L4 Limoges – Brive']);
  assert.deepEqual(kind({ id: '67595' }, { ...route('E', 'E'), agency: 'RER' }, '', [at('A'), at('B')]).slice(0, 2), ['suburban', 'RER E']);
  assert.deepEqual(kind({ id: '81678', producer: 'Tisséo' }, route('A', 'x', '1'), '', [at('A'), at('B')]), ['metro', 'A', 'metro']);
  assert.throws(() => classify({ id: '80921' }, route('1', '1', '1'), '', [at('A'), at('B')]), /No rule/);
});

test('writes route names as a reader would', () => {
  assert.equal(tidyName('51. Bordeaux - Dax - Bayonne - Hendaye'), 'Bordeaux – Dax – Bayonne – Hendaye');
  assert.equal(tidyName('STRASBOURG - SAINT-DIE DES VOSGES'), 'Strasbourg – Saint-Die des Vosges');
  assert.equal(tidyName('CA TGV'), 'Ca Tgv');
  assert.equal(tidyName('Rennes - Redon (Vers Nantes Via Rdn)'), 'Rennes – Redon');
});
