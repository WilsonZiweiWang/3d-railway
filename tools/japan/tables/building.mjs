// Construction routes present in the downloaded OpenStreetMap ways.
// Name selectors use only ways tagged as construction; explicit IDs may include test track.
export const buildings = [
  {
    en: 'Hokkaido Shinkansen',
    ja: '北海道新幹線（新函館北斗〜札幌）',
    zh: '北海道新干线（新函馆北斗—札幌）',
    color: '#34d399',
    kind: 'Shinkansen',
    short: 'Hokkaido Shinkansen',
    becomes: 'hsr',
    ways: [{ name: '北海道新幹線' }],
    note: 'Extension from Shin-Hakodate-Hokuto to Sapporo; the current estimate is the end of fiscal 2038.',
    source: 'https://www.mlit.go.jp/tetudo/content/002026415.pdf'
  },
  {
    en: 'Chuo Shinkansen',
    ja: '中央新幹線',
    zh: '中央新干线',
    color: '#e5e7eb',
    kind: 'Maglev railway',
    short: 'Chuo Shinkansen',
    becomes: 'hsr',
    ways: [
      { name: '中央新幹線', except: ['回送線', '引上線', '保守線'] },
      { ids: [996160527, 996160528, 1229804648, 188412570, 188412568, 188412565, 188412586, 188412581, 188412579, 188412587, 188412577, 188412572, 188412576, 849363907] }
    ],
    note: 'Superconducting maglev between Shinagawa and Nagoya; no opening date is confirmed.',
    source: 'https://company.jr-central.co.jp/chuoshinkansen/'
  },
  {
    en: 'Naniwasuji Line',
    ja: 'なにわ筋線',
    zh: '浪速筋线',
    color: '#c084fc',
    kind: 'Railway',
    short: 'Naniwasuji Line',
    becomes: 'cr',
    ways: [{ name: 'なにわ筋線' }],
    note: 'New line connecting Osaka Station with JR Namba and Nankai Shin-Imamiya; planned to open in spring 2031.',
    source: 'https://www.westjr.co.jp/railroad/project/project16/'
  },
  {
    en: 'Haneda Airport Access Line',
    ja: '羽田空港アクセス線',
    zh: '羽田机场接入线',
    color: '#fb923c',
    kind: 'JR line',
    short: 'Haneda Access Line',
    becomes: 'cr',
    ways: [{ name: '羽田空港アクセス線', exceptIds: [1377768168, 1377768169, 1377768170] }],
    between: [{
      from: [139.75637, 35.61069],
      to: [139.74618, 35.64452],
      why: 'OpenStreetMap has no route for the old Oshio freight line between these two pieces.'
    }],
    note: 'The route is shown in two pieces because OpenStreetMap has no route for the old Oshio freight line; the Higashi-Yamanote route targets fiscal 2031.',
    source: 'https://newswitch.jp/p/50845'
  },
  {
    en: 'Yurakucho Line extension',
    ja: '有楽町線延伸（豊洲〜住吉）',
    zh: '有乐町线延伸（丰洲—住吉）',
    color: '#fde047',
    kind: 'Metro',
    short: 'Yurakucho Line',
    becomes: 'met',
    ways: [{ name: '有楽町線豊洲〜住吉延伸' }],
    note: 'Extension from Toyosu to Sumiyoshi via Toyocho; planned to open in the mid-2030s.',
    source: 'https://www.tokyometro-newline.jp/yurakucho/'
  },
  {
    en: 'Namboku Line extension',
    ja: '南北線延伸（白金高輪〜品川）',
    zh: '南北线延伸（白金高轮—品川）',
    color: '#4ade80',
    kind: 'Metro',
    short: 'Namboku Line',
    becomes: 'met',
    ways: [{ name: '東京メトロ南北線分岐線' }],
    note: 'Extension from Shirokane-takanawa to Shinagawa; planned to open in the mid-2030s.',
    source: 'https://www.tokyometro-newline.jp/namboku/'
  },
  {
    en: 'Osaka Monorail extension',
    ja: '大阪モノレール延伸（門真市〜瓜生堂）',
    zh: '大阪单轨电车延伸（门真市—瓜生堂）',
    color: '#60a5fa',
    kind: 'Monorail',
    short: 'Osaka Monorail',
    becomes: 'icr',
    ways: [{ name: '大阪モノレール本線' }],
    note: 'Extension from Kadoma-shi to Uryudo; the prefecture targets fiscal 2033 for opening.',
    source: 'https://www.pref.osaka.lg.jp/documents/3298/1documents3298monorail_pnf.pdf'
  },
  {
    en: 'Tama Monorail extension',
    ja: '多摩モノレール延伸（上北台〜箱根ケ崎）',
    zh: '多摩单轨电车延伸（上北台—箱根崎）',
    color: '#f97316',
    kind: 'Monorail',
    short: 'Tama Monorail',
    becomes: 'icr',
    ways: [{ name: '多摩都市モノレール' }],
    note: 'Extension from Kamikitadai toward JR Hakonegasaki; Tokyo began the project in November 2025.',
    source: 'https://www.kensetsu.metro.tokyo.lg.jp/road/kensetsu/tamamono'
  },
  {
    en: 'Okayama tram extension',
    ja: '岡山電気軌道岡山駅前延伸',
    zh: '冈山电气轨道冈山站前延伸',
    color: '#5eead4',
    kind: 'Tramway',
    short: 'Okayama tram',
    becomes: 'met',
    ways: [{ name: '東山本線' }],
    note: 'About 100 m of track into Okayama Station plaza; operation is planned by the end of fiscal 2026.',
    source: 'https://www.city.okayama.jp/0000035766.html'
  }
];
