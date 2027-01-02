// The Sources panel and the coverage page, which every country made with these tools words the same way.
export const LANGUAGES = ['en', 'zh', 'ja'];
const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
const percent = ({ eligible, represented }) => (Math.floor(represented / eligible * 1000) / 10).toFixed(1) + '%';
const link = (href, text) => `<a href="${href}">${text}</a>`;
const LICENCES = {
  'ODbL 1.0': 'https://opendatacommons.org/licenses/odbl/1-0/', 'CC0 1.0': 'https://creativecommons.org/publicdomain/zero/1.0/', 'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/',
};
const COMMON = {
  categories: {
    intercity: ['Long-distance trains', '长途列车', '長距離列車'], regional: ['Regional trains', '区域列车', '地域列車'], suburban: ['Suburban rail', '市郊铁路', '近郊鉄道'],
    metro: ['Metro', '地铁', '地下鉄'], tram: ['Tram', '有轨电车', 'トラム'], highSpeed: ['High-speed trains', '高速列车', '高速列車'],
  },
  figures: {
    long: ['Long-distance route length', '长途列车线路长度', '長距離列車の路線延長'], regional: ['Regional route length', '区域列车线路长度', '地域列車の路線延長'],
    suburban: ['Suburban route length', '市郊铁路线路长度', '近郊鉄道の路線延長'], urban: ['Metro and tram route length', '地铁和有轨电车线路长度', '地下鉄・トラムの路線延長'],
    length: ['Route length on this map', '本图线路长度', '地図上の路線延長'], lines: ['Lines on this map', '本图线路数', '地図上の路線数'], stations: ['Stations and stops on this map', '本图车站数', '地図上の駅・停留所数'],
  },
  operator: ['Operator: ', '运营方：', '運行事業者：'],
};

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const dated = (day, lang) => { const [y, m, d] = [day.slice(0, 4), +day.slice(4, 6), +day.slice(6)]; return lang === 'en' ? `${d} ${MONTHS[m - 1]} ${y}` : `${y}年${m}月${d}日`; };

/**
 * own: a country's words, each [English, Chinese, Japanese]: title, subtitle, asOf, areaWords, layers, about, footer, and for the Sources panel
 * scope, inside ("inside Poland"), gaps (what is left out), notes (more paragraphs) and data ("the Poland map data").
 * Where not every train comes from a timetable: measured(lang, {start, end}), on what coverage is measured against, and drawn, on how routes are drawn.
 * licences: other licences that its timetables have, {name: address}.
 */
export function wordsOf(own, licences = {}) {
  const words = { ...COMMON, ...own }, known = { ...LICENCES, ...licences };
  const sourcesFor = (lang, report, downloads) => {
    const pick = list => list[LANGUAGES.indexOf(lang)], say = (...list) => pick(list), stop = say('.', '。', '。'), { start, end } = report.snapshot;
    const rows = Object.entries(report.categories).filter(([, count]) => count.eligible).map(([key, count]) => `<li>${pick(words.categories[key])}${say(': ', '：', '：')}${percent(count)} (${count.represented} / ${count.eligible})</li>`).join('');
    const missing = [...new Set(report.unmatched.map(({ name, system }) => system ? `${name} (${pick(words.cityName(system))})` : name))].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
    const feeds = downloads.filter(({ use }) => use === 'timetable'), used = [...new Set(feeds.map(({ licence }) => licence))];
    const credit = used.map(licence => { if (!known[licence]) throw new Error('No address for the licence ' + licence); return `<li>${feeds.filter(source => source.licence === licence).map(({ producer, page, updated }) => link(page, escape(producer)) + ` (${updated})`).join(say(', ', '、', '、'))} — ${link(known[licence], licence)}</li>`; }).join('');
    return [
      `<h3>${say('Coverage', '覆盖范围', '収録範囲')}</h3>`, `<p>${pick(words.scope)}</p>`,
      `<p>${words.measured?.(lang, report.snapshot) ?? say(`Coverage is measured against operators’ timetables for ${dated(start, lang)} to ${dated(end, lang)}. A pattern is one line with one sequence of stops; both directions count once. Share of patterns drawn in full ${words.inside[0]}:`,
        `覆盖率以各运营方${dated(start, lang)}至${dated(end, lang)}的时刻表为基准。同一线路、同一停站顺序算作一种运行模式，往返只计一次。${words.inside[1]}完整绘出的运行模式比例：`,
        `収録率は${dated(start, lang)}から${dated(end, lang)}までの各事業者の時刻表を基準とします。同じ路線・同じ停車順を1パターンとし、往復は1つと数えます。${words.inside[2]}の全区間を描けたパターンの割合：`)}</p><ul>${rows}</ul>`,
      `<h3>${say('Known gaps', '已知缺漏', '既知の欠落')}</h3>`, `<p>${pick(words.gaps)}</p>`,
      missing.length ? `<p>${say('Some stopping patterns of these lines could not be placed on the track with certainty and are not drawn separately; their lines are shown by their other patterns: ',
        '以下线路的部分停站模式无法可靠地对应到轨道，未单独绘出，线路由其他模式表示：', '次の路線では、一部の停車パターンを線路に確実に対応させられず、個別には描いていません。路線は他のパターンで示しています：')}${escape(missing.join(say(', ', '、', '、')))}${stop}</p>` : '',
      `<h3>${say('How routes are drawn', '线路绘制方式', '経路の描き方')}</h3>`,
      `<p>${words.drawn ? pick(words.drawn) : say('Each route is the quickest one over mapped track between the timetable’s stops, checked for detours and against the scheduled time. Where a train could take more than one track, the drawn one is likely but not confirmed by the operator. Tracks side by side are drawn as one line and slightly simplified. Stops sit on the drawn line. Station names are those of the timetable.',
        '每条线路是时刻表各站之间沿已测绘轨道的最快路径，并检查了绕行和运行时间。列车可能经由多条轨道时，图中为最可能的一条，未经运营方确认。并行轨道合并为一条线并略作简化。车站标在绘出的线路上，站名按时刻表显示。',
        '各経路は、時刻表の停車駅の間を地図上の線路で結ぶ最速の経路で、遠回りと所要時間を確認しています。複数の線路を通りうる場合は可能性の高いものを描いており、事業者の確認は得ていません。並行する線路は1本にまとめ、少し簡略化しています。駅は描いた線の上に置き、駅名は時刻表どおりです。')}</p>`,
      ...words.notes.map(note => `<p>${pick(note)}</p>`),
      `<h3>${say('Credits', '数据来源', '出典')}</h3>`,
      `<ul>${credit}<li>${say('Track, borders, regions and some stops: © ', '轨道、国界、地区和部分车站：© ', '線路・国境・地域・一部の停留所：© ')}${link('https://www.openstreetmap.org/copyright', 'OpenStreetMap')} contributors, ${link(LICENCES['ODbL 1.0'], 'ODbL 1.0')}</li>`
        + `<li>${say('Outlines of neighbouring countries: ', '邻国轮廓：', '隣国の輪郭：')}${link('https://www.naturalearthdata.com/', 'Natural Earth')}${say(', public domain', '，公有领域', '、パブリックドメイン')}</li></ul>`,
      `<p>${say('The dates are those of the timetable files. The timetables were filtered, regrouped and matched to track. ', '括号内为时刻表文件的日期。时刻表经筛选、重新归类并与轨道匹配。', '括弧内は時刻表ファイルの日付です。時刻表は抽出・再分類し、線路に対応させました。')}${pick(words.data)}${say(' is available under ', '按以下许可提供：', 'の利用条件：')}${link(LICENCES['ODbL 1.0'], 'ODbL 1.0')}${stop}</p>`,
    ].join('');
  };
  return { ...words, sourcesFor };
}

const table = (head, rows) => [head, head.map(() => '---'), ...rows].map(row => `| ${row.join(' | ')} |`).join('\n'), count = n => n.toLocaleString('en-US');
export function coverageText({ name, scope, basis = 'Timetables', inventory, cities, categories }, report) {
  const missing = new Set(report.missing), systems = new Map(), kinds = { suburban: '', metro: 'Metro ', tram: 'Tram ' };
  for (const { type, name: line } of inventory.cityLines) {
    const [kind, city] = [type.slice(0, type.indexOf('-')), type.slice(type.indexOf('-') + 1)], key = cities[city][0];
    if (!systems.has(key)) systems.set(key, []);
    systems.get(key).push(kinds[kind] + line + (missing.has(`${type} ${line}`) ? ' (**not drawn**)' : ''));
  }
  const dropped = Object.entries(report.excluded).filter(([, reasons]) => Object.keys(reasons).length).map(([source, reasons]) => `- ${source}: ${Object.entries(reasons).map(([reason, trips]) => `${reason.toLowerCase()} (${count(trips)} trips)`).join(', ')}`);
  const rows = category => inventory.corridors.filter(row => row.category === category).map(({ stops }) => `- ${stops.map(stop => stop.split('|')[0].replace('>', '→ ')).join(' – ')}${missing.has(`${category}: ${stops.join(' – ')}`) ? ' (**not drawn**)' : ''}`).join('\n');
  return `# ${name} passenger rail coverage

Generated by the build; do not edit. ${basis} for ${dated(report.snapshot.start, 'en')} to ${dated(report.snapshot.end, 'en')}. ${scope}

## Stopping patterns

A pattern is one line with one sequence of stops; both directions count once. It counts as represented if its whole part
inside the country is drawn on mapped track and passes the detour and running-time checks. The build publishes nothing if
a category is under 95%, a row of the inventory below is missing, or a stop is served only by patterns that are not drawn.

${table(['Category', 'Eligible', 'Represented', 'Share', 'Lines'], Object.entries(report.categories).map(([key, { eligible, represented }]) => [COMMON.categories[key][0], count(eligible), count(represented), (represented / eligible * 100).toFixed(2) + '%', count(report.lines[key])]))}

${count(report.stations)} stations and stops. ${report.unmatched.length ? 'Patterns that are not drawn:' : 'No pattern is left undrawn.'}
${report.unmatched.map(({ id, name: line, system, ends, reason }) => `\n- \`${id}\` ${line}${system ? ` (${cities[system][0]})` : ''}, ${ends.join(' – ')}: ${reason}`).join('')}

## Regions

${table(['Region', 'Stations and stops'], Object.entries(report.areas).map(([region, n]) => [region, count(n)]))}

## Inventory

Each row names stops that one drawn train calls at, in that order or the reverse. An arrow marks a stop abroad.
${categories.filter(key => rows(key)).map(key => `\n### ${COMMON.categories[key][0]}\n\n${rows(key)}\n`).join('')}
### City networks

${[...systems].map(([city, lines]) => `- **${city}**: ${lines.join(', ')}`).join('\n')}

## Left out of the timetables

${dropped.length ? dropped.join('\n') : 'Nothing.'}
`;
}
