// English: number and sorting rules. The English text itself is in index.html and in each map's map.js.
RailMaps.addLanguage('en', {
  // Language tag for the page, and the locale used for sorting.
  html: 'en',
  locale: 'en',

  // Rewrites the units in a key figure, such as "909 km".
  value: text => text,

  lineCount: n => n + (n === 1 ? ' line' : ' lines'),
  systemCount: n => n + (n === 1 ? ' system' : ' systems'),

  ui: { 'Russia': 'Russia', 'Canada': 'Canada', 'South Africa': 'South Africa', 'Mexico': 'Mexico', 'Brazil': 'Brazil', 'India': 'India' }
});
