// Lists of maps and languages, plus pure helpers shared by the page and its tests.
// Classic script: defines the global RailMaps. No DOM access.
const RailMaps = (() => {
  const maps = [
    { id: 'china', name: 'Mainland China, Hong Kong, Macau and Taiwan', short: 'Greater China', folder: 'data/china', routeFile: 'data/china/routes.js', languages: ['zh', 'ja'] },
    { id: 'japan', name: 'Japan', short: 'Japan', folder: 'data/japan', languages: ['ja', 'zh'] },
    { id: 'us', name: 'United States', short: 'United States', folder: 'data/us', languages: ['zh', 'ja'] },
    { id: 'russia', name: 'Russia', short: 'Russia', folder: 'data/russia', languages: ['zh', 'ja'] },
    { id: 'australia', name: 'Australia', short: 'Australia', folder: 'data/australia', languages: ['ja', 'zh'] },
    { id: 'canada', name: 'Canada', short: 'Canada', folder: 'data/canada', languages: ['zh', 'ja'] },
    { id: 'germany', name: 'Germany', short: 'Germany', folder: 'data/germany', languages: ['zh', 'ja'] },
    { id: 'france', name: 'France', short: 'France', folder: 'data/france', languages: ['zh', 'ja'] },
    { id: 'italy', name: 'Italy', short: 'Italy', folder: 'data/italy', languages: ['zh', 'ja'] },
    { id: 'south-africa', name: 'South Africa', short: 'South Africa', folder: 'data/south-africa', languages: ['zh', 'ja'] },
    { id: 'mexico', name: 'Mexico', short: 'Mexico', folder: 'data/mexico', languages: ['zh', 'ja'] },
    { id: 'poland', name: 'Poland', short: 'Poland', folder: 'data/poland', languages: ['zh', 'ja'] },
    { id: 'argentina', name: 'Argentina', short: 'Argentina', folder: 'data/argentina', languages: ['zh', 'ja'] },
    { id: 'kazakhstan', name: 'Kazakhstan', short: 'Kazakhstan', folder: 'data/kazakhstan', languages: ['zh', 'ja'] },
    { id: 'spain', name: 'Spain', short: 'Spain', folder: 'data/spain', languages: ['zh', 'ja'] },
    { id: 'sweden', name: 'Sweden', short: 'Sweden', folder: 'data/sweden', languages: ['zh', 'ja'] },
    { id: 'romania', name: 'Romania', short: 'Romania', folder: 'data/romania', languages: ['zh', 'ja'] },
    { id: 'czechia', name: 'Czechia', short: 'Czechia', folder: 'data/czechia', languages: ['zh', 'ja'] },
    { id: 'brazil', name: 'Brazil', short: 'Brazil', folder: 'data/brazil', languages: ['zh', 'ja'], preview: true, listed: true },
    { id: 'india', name: 'India', short: 'India', folder: 'data/india', languages: ['zh', 'ja'], preview: true, listed: true },
    { id: 'iran', name: 'Iran', short: 'Iran', folder: 'data/iran', languages: ['zh', 'ja'], preview: true, listed: true },
    { id: 'united-kingdom', name: 'United Kingdom', short: 'United Kingdom', folder: 'data/united-kingdom', languages: ['zh', 'ja'], preview: true, listed: true },
    { id: 'turkey', name: 'Turkey', short: 'Turkey', folder: 'data/turkey', languages: ['zh', 'ja'], preview: true, listed: true }
  ];
  const languages = [
    { id: 'en', name: 'English' },
    { id: 'zh', name: '中文' },
    { id: 'ja', name: '日本語' }
  ];

  // Registries are Maps so that names like "constructor" or "__proto__" are never found by accident.
  const countries = new Map(), records = new Map(), texts = new Map();
  const routed = new Set();
  const add = country => { countries.set(country.id, country); routed.delete(country.id); };
  const get = id => countries.get(id);
  const hasRoutes = id => routed.has(id);
  const addLanguage = (id, record) => { records.set(id, record); };
  const language = id => records.get(id);
  const addText = (mapId, languageId, tables) => { texts.set(mapId + '\n' + languageId, tables); };
  const text = (mapId, languageId) => texts.get(mapId + '\n' + languageId);

  // The listed map named by ?map=, else the first one.
  const choose = (search, list = maps) => {
    const id = new URLSearchParams(search).get('map');
    return list.find(m => m.id === id) || list[0];
  };

  // Keep previews out of the selector unless they are listed or the visitor is already viewing one.
  const visibleMaps = (list, currentId) => list.filter(m => m.preview !== true || m.listed === true || m.id === currentId);

  // The language named by ?lang=, or null.
  const languageIn = search => new URLSearchParams(search).get('lang') || null;

  // A link to a map, in a language if one is given.
  const mapLink = (id, languageId) => '?map=' + encodeURIComponent(id) + (languageId ? '&lang=' + encodeURIComponent(languageId) : '');

  // The saved language if listed, else the longest listed id that starts the browser's language, else the first.
  const chooseLanguage = (saved, browser, list = languages) => {
    const listed = list.find(l => l.id === saved);
    if (listed) return listed.id;
    const b = String(browser || '').toLowerCase().replace('_', '-');
    let best;
    for (const l of list) {
      const id = l.id.toLowerCase();
      if ((b === id || b.startsWith(id + '-')) && (!best || id.length > best.id.length)) best = { id, listed: l.id };
    }
    return best ? best.listed : list[0].id;
  };

  // Language scripts needed beyond lang/en.js.
  const filesFor = (map, languageId) => {
    if (languageId === 'en') return [];
    const files = ['lang/' + languageId + '.js'];
    if (map.languages.includes(languageId)) files.push(map.folder + '/' + languageId + '.js');
    return files;
  };

  // Sums whole-number steps and divides once at the end, so rounding error does not build up.
  const decode = (s, unit) => {
    const a = s.split(',').map(Number), out = [];
    let x = 0, y = 0;
    for (let i = 0; i + 1 < a.length; i += 2) { x += a[i]; y += a[i + 1]; out.push([x / unit, y / unit]); }
    return out;
  };
  const decodeBorder = (s, unit = 100) => decode(s, unit);
  const decodePath = s => decode(s, 1e5);

  // Check one encoded path piece before decoding it for drawing.
  const pathError = piece => {
    if (typeof piece !== 'string') return 'is not text';
    const parts = piece.split(',');
    if (!parts.every(s => /^-?\d+$/.test(s))) return 'must be whole numbers separated by commas';
    if (parts.length % 2) return 'has an odd count of numbers (' + parts.length + ')';
    const pts = decodePath(piece);
    if (!pts.some(([x, y]) => x !== pts[0][0] || y !== pts[0][1])) return 'needs at least two different points';
    if (!pts.every(([x, y]) => Math.abs(x) <= 180 && Math.abs(y) <= 90)) return 'has a point out of range';
    return null;
  };

  // Validate the entire file before replacing any of the hand-drawn guides.
  const addRoutes = (mapId, overrides) => {
    const country = get(mapId);
    if (!country) throw new Error('Routes for unknown map "' + mapId + '"');
    if (!overrides || typeof overrides !== 'object' || Array.isArray(overrides)) throw new Error(mapId + ': expected route overrides by line name');
    const lines = new Map(country.lines.map(line => [line.name, line]));
    const changes = [];
    for (const [name, route] of Object.entries(overrides)) {
      const line = lines.get(name), label = mapId + ' route "' + name + '": ';
      if (!line) throw new Error(label + 'unknown line');
      if (line.path !== undefined || !Array.isArray(line.points) || line.points.length < 2)
        throw new Error(label + 'expected a guide with at least two points and no path');
      for (const p of line.points) {
        if (typeof p === 'string') continue;
        if (!Array.isArray(p) || p.length !== 2 || !Number.isFinite(p[0]) || !Number.isFinite(p[1]) || Math.abs(p[0]) > 180 || Math.abs(p[1]) > 90)
          throw new Error(label + 'invalid guide point ' + JSON.stringify(p));
      }
      const { path, stops } = route || {};
      const pieces = Array.isArray(path) ? path : [path];
      if (!pieces.length) throw new Error(label + 'empty path');
      for (const piece of pieces) {
        const error = pathError(piece);
        if (error) throw new Error(label + 'path ' + error);
      }
      const keys = stopsOf(line);
      if (!Array.isArray(stops) || stops.length !== keys.length || keys.some((key, i) => stops[i] !== key))
        throw new Error(label + 'stops must match the place keys in points');
      changes.push({ line, path, stops });
    }
    for (const { line, path, stops } of changes) {
      delete line.points;
      line.path = path;
      line.stops = stops;
    }
    routed.add(mapId);
  };

  // A polyline measured by length. lengths: the running length at each point. at(u): position at fraction u (0-1) of the length. even(n): n + 1 evenly spaced positions.
  const makeTrack = (points, closed = false) => {
    const pts = points.slice();
    if (closed && pts.length) {
      const f = pts[0], l = pts[pts.length - 1];
      if (f[0] !== l[0] || f[1] !== l[1]) pts.push(f);
    }
    const run = [0];                       // running length at each point
    for (let i = 1; i < pts.length; i++) run.push(run[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const length = run[run.length - 1] || 0;
    const at = u => {
      if (pts.length < 2 || length === 0) return pts[0].slice();
      const d = Math.min(Math.max(u, 0), 1) * length;
      let lo = 1, hi = pts.length - 1;     // first index whose running length reaches d
      while (lo < hi) { const mid = (lo + hi) >> 1; if (run[mid] >= d) hi = mid; else lo = mid + 1; }
      const a = pts[lo - 1], b = pts[lo], seg = run[lo] - run[lo - 1];
      if (seg === 0) return b.slice();
      const t = (d - run[lo - 1]) / seg;
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    };
    const even = n => Array.from({ length: n + 1 }, (_, i) => at(n > 0 ? i / n : 0));
    return { points: pts, lengths: run, length, at, even };
  };

  // The pieces of a path as lists of [lon, lat]. null for a line given by points.
  // A whole number in a path list is an index into map.tracks, so a line with numbers needs its map.
  const piecesOf = (line, map) => line.path === undefined ? null : (Array.isArray(line.path) ? line.path : [line.path]).map(p => decodePath(typeof p === 'number' ? map.tracks[p] : p));

  // The shared tracks a line uses, and the indexes in map.lines of the lines of one type that use a track.
  const trackIndexes = line => Array.isArray(line.path) ? line.path.filter(p => typeof p === 'number') : [];
  const linesOnTrack = (map, type, index) => map.lines.flatMap((l, i) => l.type === type && trackIndexes(l).includes(index) ? [i] : []);

  // The place keys a line serves. A stop is a key, or [key, lon, lat].
  const stopsOf = line => line.path !== undefined ? (line.stops || []).map(s => Array.isArray(s) ? s[0] : s) : line.points.filter(p => typeof p === 'string');

  // Where a stop is: its own [key, lon, lat] position, else the place.
  const stopAt = (stop, places) => Array.isArray(stop) ? [stop[1], stop[2]] : [places[stop][0], places[stop][1]];

  // A line is new when its note names 2025 or 2026, unless the line says so itself.
  const isRecent = line => typeof line.recent === 'boolean' ? line.recent : /202[56]/.test(line.note);

  // Whether two [x0, z0, x1, z1] boxes overlap or touch, or are no more than margin apart in x and in z.
  const boxesTouch = (a, b, margin = 0) => a[0] <= b[2] + margin && b[0] <= a[2] + margin && a[1] <= b[3] + margin && b[1] <= a[3] + margin;

  // At the 45° field of view, reserve the control panel and bottom figures
  // before fitting a wide map. The start and whole-map cameras must agree.
  function frame(view, width, height, panel = width > 640 ? 302 : 0) {
    if (!view.mobileSpan || !width || !height) return view;
    if (panel >= width) return view;
    const focal = height / (2 * Math.tan(Math.PI / 8));
    const fit = view.mobileSpan * focal / (width - panel);
    const west = view.mobileSpan / 2 + (view.whole.at[0] - view.origin[0]) * view.scale[0];
    const left = width / 2 - west * focal / view.whole.distance;
    if (fit <= view.whole.distance && width > 900 && left > panel) return view;
    const tilt = view.whole.tilt;
    const distance = Math.max(view.mobileMinDistance ?? 12000, fit);
    const [lon, lat] = view.origin;
    const at = [lon - panel * distance / (2 * focal * view.scale[0]),
      lat - 85 * distance / focal / view.scale[1] / Math.cos(tilt)];
    return { ...view, whole: { at, distance, tilt },
      start: { height: distance * Math.cos(tilt), back: distance * Math.sin(tilt) } };
  }

  return { maps, languages, add, get, addRoutes, hasRoutes, addLanguage, language, addText, text, choose, visibleMaps, chooseLanguage, filesFor, mapLink, languageIn, decodeBorder, decodePath, pathError, makeTrack, piecesOf, trackIndexes, linesOnTrack, stopsOf, stopAt, isRecent, boxesTouch, frame };
})();
