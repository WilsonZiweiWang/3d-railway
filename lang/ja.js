// Japanese: number and sorting rules, and the text used on every map.
// Text that belongs to one map is in that map's folder, for example data/china/ja.js.
RailMaps.addLanguage('ja', {
  // Language tag for the page, and the locale used for sorting.
  html: 'ja',
  locale: 'ja',

  // Rewrites the units in a key figure, such as "327 trains/day". Distances stay in "km".
  value: text => text.replace(' trains/day', ' 本/日').replace(/^([\d,]+)\/day$/, '$1 人/日'),

  lineCount: n => n + '路線',
  systemCount: n => n + '都市',

  // 'English text': 'Japanese text'. Also holds the names in the map list.
  ui: {
    'Layers': '表示する層',
    'High-speed rail': '高速鉄道',
    'Intercity & suburban rail': '都市間・近郊鉄道',
    'Fast & conventional rail': '快速鉄道・在来線',
    'Under construction': '建設中',
    'Metro & tram (all cities)': '地下鉄・路面電車（全都市）',
    'By city': '都市別',
    'All': 'すべて選択',
    'None': 'すべて解除',
    'Animated trains': '列車を動かす',
    'Pull layers apart': '層の間隔を広げる',
    'Fly to': '移動先',
    'Region': '地域',
    'Whole map': '全体',
    'City': '都市',
    'Angle': '視点',
    'Side view of layers': '層を横から見る',
    'Lines': '路線',
    '· pick one to fly to it': '· 選ぶとその路線へ移動',
    'Key figures': '主な数字',
    'Map controls': '地図の操作',
    'Loading the 3D map…': '3D地図を読み込んでいます…',
    'This map could not load. Check your connection and reload the page.': '地図を読み込めませんでした。接続を確認して、ページを再読み込みしてください。',
    'This language could not load. Check your connection and try again.': 'この言語を読み込めませんでした。接続を確認して、もう一度お試しください。',
    'Intercity lines': '都市間鉄道',
    'Suburban rail': '近郊鉄道',
    'Fast railways (200 km/h)': '快速鉄道（時速200km）',
    'Conventional lines': '在来線',
    'Intercity railway': '都市間鉄道',
    'Fast railways': '快速鉄道',
    'City…': '都市…',
    'new': '新規',
    'Schematic map, positions approximate.': '模式図のため、位置はおおよそです。',
    'About this map': 'この地図について',
    'Sources': '出典',
    'Drag to orbit · scroll to zoom · right-drag to pan · double-click to centre · hover a line for details': 'ドラッグで回転 · スクロールで拡大・縮小 · 右ドラッグで移動 · ダブルクリックで中央へ · 路線にカーソルを合わせると詳細を表示',
    'Suburban railway': '近郊鉄道',
    'Fast railway (200 km/h, shared with freight)': '快速鉄道（時速200km、貨客共用）',
    'Conventional railway': '在来線',
    'Metro': '地下鉄',
    'Under construction · future ': '建設中 · 開業後は',
    'Hide controls': '操作パネルを隠す',
    'Close': '閉じる',
    'Fly to a city': '都市へ移動',
    'Layer separation': '層の間隔',
    'Interactive 3D rail map': '操作できる3D鉄道地図',
    'Language': '言語',
    'Zoom': '拡大・縮小',
    'All layers': 'すべての層',
    'Map': '地図',
    'Mainland China, Hong Kong, Macau and Taiwan': '中国本土・香港・マカオ・台湾',
    'Greater China': '中華圏'
  }
});
