// What opened or was renamed in 2026 and is therefore not in the official list, which shows 31 December 2025.

// New lines, and new stretches of a line (then `extends` is its English name in lines.mjs). None opened between 1 January and 19 December 2026.
// {en, ja, zh, type, extends?, stations: [{ja, en, zh, at: [lon, lat]}], opened: 'YYYY-MM-DD', source}
export const openings = [];

// New stations on track that was already there. line: the English name in lines.mjs. between: its neighbours. at: from OpenStreetMap.
// group: a made-up code for the place. The codes in the official list start with 0 or 1, so these start with 9.
export const newStations = [
  { line: 'Sanyo Main Line', between: ['姫路', '英賀保'], group: '900001', ja: '手柄山平和公園', en: 'Tegarayama-Heiwakoen', zh: '手柄山和平公园', at: [134.67172, 34.82339], opened: '2026-03-14', source: 'https://tetsudo-ch.com/13018664.html' },
  { line: 'Hapi-Line Fukui Line', between: ['王子保', '武生'], group: '900002', ja: 'しきぶ', en: 'Shikibu', zh: '式部', at: [136.16616, 35.88773], opened: '2026-03-14', source: 'https://www.hapi-line.co.jp/files/uploads/2026ダイヤ改正プレス.pdf' },
];

// Stations with a new name. was: the name in the official list. at: the new place, for a station that also moved.
export const renamedStations = [
  { line: 'Kumagawa Railway Yunomae Line', was: '川村', ja: '相良十島', en: 'Sagara-Toshima', zh: '相良十岛', at: [130.78654, 32.20993], renamed: '2026-09-20', source: 'https://kumanichi.com/articles/2013812' },
  { line: 'Kumagawa Railway Yunomae Line', was: '東多良木', ja: '多良木青蓮寺', en: 'Taragi-Shorenji', zh: '多良木青莲寺', renamed: '2026-09-20', source: 'https://trafficnews.jp/post/648159' },
];
