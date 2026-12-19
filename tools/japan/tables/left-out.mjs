// Official lines, stretches and stations that the map leaves out, and why.
// {operator, line} alone is a whole line, with from and to (and via) a part of it, and with stations only those stops.
export const leftOut = [
  { operator: '北海道旅客鉄道', line: '留萌線', why: 'The last part, Fukagawa to Ishikari-Numata, has closed. The last trains ran on 31 March 2026.', source: 'https://trafficnews.jp/post/653310' },
  { operator: '北海道旅客鉄道', line: '海峡線', why: 'No regular passenger trains since March 2016, only freight and cruise trains. Most of the track is shared with the Hokkaido Shinkansen, which draws it.', source: 'https://wwwtb.mlit.go.jp/tohoku/content/000370531.pdf' },
  { operator: '北海道旅客鉄道', line: '函館線', stations: ['仁山', '二股'], why: 'Both stations closed on 14 March 2026.', source: 'https://www.hokkaido-np.co.jp/article/1286459/' },
  { operator: '筑豊電気鉄道', line: '筑豊電気鉄道線', stations: ['西黒崎'], why: 'Closed at the end of July 2026. Trains had not stopped there since October 2021.', source: 'https://trafficnews.jp/post/671358' },
];
