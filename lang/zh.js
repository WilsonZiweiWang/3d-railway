// Chinese (simplified): number and sorting rules, and the text used on every map.
// Text that belongs to one map is in that map's folder, for example data/china/zh.js.
RailMaps.addLanguage('zh', {
  // Language tag for the page, and the locale used for sorting.
  html: 'zh-Hans',
  locale: 'zh-Hans-CN',

  // Rewrites the units in a key figure, such as "909 km".
  value: text => text.replace(/ km$/, ' 公里').replace(' trains/day', ' 列/日').replace(/^([\d,]+)\/day$/, '$1 人次/日'),

  lineCount: n => n + ' 条',
  systemCount: n => n + ' 个系统',

  // Sorts names that start with 长 (as in 长沙) under "chang", not "zhang".
  sortKey: text => String(text).replace(/^长/, '常'),

  // 'English text': 'Chinese text'. Also holds the names in the map list.
  ui: {
    'Layers': '图层',
    'High-speed rail': '高速铁路',
    'Intercity & suburban rail': '城际与市域铁路',
    'Fast & conventional rail': '快速及普速铁路',
    'Under construction': '在建线路',
    'Metro & tram (all cities)': '地铁与有轨电车（全部城市）',
    'By city': '按城市',
    'All': '全选',
    'None': '全不选',
    'Animated trains': '列车动画',
    'Pull layers apart': '图层分离',
    'Fly to': '飞往',
    'Region': '区域',
    'Whole map': '全图',
    'City': '城市',
    'Angle': '视角',
    'Side view of layers': '图层侧视',
    'Lines': '线路',
    '· pick one to fly to it': '· 点击即可飞往该线路',
    'Key figures': '关键数据',
    'Map controls': '地图控制',
    'Loading the 3D map…': '正在加载3D地图…',
    'This map could not load. Check your connection and reload the page.': '地图数据无法加载，请检查网络连接后重新加载页面。',
    'This language could not load. Check your connection and try again.': '该语言无法加载，请检查网络连接后重试。',
    'Intercity lines': '城际铁路',
    'Suburban rail': '市域（郊）铁路',
    'Fast railways (200 km/h)': '快速铁路（时速200公里）',
    'Conventional lines': '普速铁路',
    'Intercity railway': '城际铁路',
    'Fast railways': '快速铁路',
    'City…': '城市…',
    'new': '新',
    'and {n} more': '另有{n}条线路',
    'Schematic map, positions approximate.': '示意图，位置仅供参考。',
    'About this map': '关于本图',
    'Sources': '资料来源',
    'Drag to orbit · scroll to zoom · right-drag to pan · double-click to centre · hover a line for details': '拖动旋转 · 滚轮缩放 · 右键拖动平移 · 双击居中 · 悬停线路查看详情',
    'Suburban railway': '市域（郊）铁路',
    'Fast railway (200 km/h, shared with freight)': '快速铁路（时速200公里，客货共线）',
    'Conventional railway': '普速铁路',
    'Metro': '地铁',
    'Under construction · future ': '在建 · 建成后为',
    'Hide controls': '隐藏控制面板',
    'Close': '关闭',
    'Fly to a city': '飞往城市',
    'Layer separation': '图层间距',
    'Interactive 3D rail map': '交互式3D铁路地图',
    'Language': '语言',
    'Zoom': '缩放',
    'All layers': '全部图层',
    'Map': '地图',
    'Press Enter to open this map.': '按回车键打开此地图。',
    'Mainland China, Hong Kong, Macau and Taiwan': '中国大陆、香港、澳门和台湾',
    'Greater China': '两岸四地',
    'Japan': '日本',
    'Australia': '澳大利亚',
    'United States': '美国',
    'Russia': '俄罗斯',
    'Canada': '加拿大'
  }
});
