export function fixture() {
  const places = Object.fromEntries(Object.entries({
    a: [0, 0], b: [.00899, 0], c: [.0088, 0], d: [20, 20], e: [21, 20],
  }).map(([name, point]) => [name, { name, point }]));
  const services = [
    ['slow', 'cr', 'open', 'acb'], ['fast', 'icr', 'open', 'ba'],
    ['future', 'cr', 'construction', 'de'], ['paused', 'cr', 'suspended', 'de'],
  ].map(([id, layer, status, stops]) => ({
    id, name: id, layer, status, mode: 'rail', publicYearRound: true, inventoryIds: [id],
    operator: 'Test', officialRef: 'Test timetable',
    stops: [...stops].map(key => ({ id: key === 'a' ? id + key : key, stationId: key, point: places[key].point })),
  }));
  const ways = [
    [1, ['slow', 'fast'], 'rail', 'ab'], [2, ['future'], 'construction', 'de'], [3, ['paused'], 'rail', 'de'],
  ].map(([id, serviceIds, railway, keys]) => ({
    id, serviceIds, tags: { railway }, points: [...keys].map(key => places[key].point),
  }));
  return {
    id: 'test', services, ways, places, rules: {}, omissions: {},
    expected: services.map(({id, status}) => ({ id, kind: status === 'construction' ? status : 'corridor' })),
    regions: [{ id: 'west', name: 'West', at: [0, 0], distance: 100, tilt: .5,
      polygons: [[[[-1,-1],[.0045,-1],[.0045,1],[-1,1],[-1,-1]]]] }],
    insets: [{ name: 'Island', box: [19,19,22,21], offset: [-10,-10] }],
    credits: 'Test attribution', asOf: '2026-12-26',
    text: Object.fromEntries(['en','zh','ja'].map(lang => [lang, {
      title: lang + ' Test', subtitle: lang + ' Network', about: lang + ' Coverage',
      sources: lang + ' Sources', footer: lang + ' Footer', ui: { West: lang + ' West', Island: lang + ' Island' },
    }])),
  };
}
