// What was looked at and decided by hand about the official track. Points are [lon, lat] in degrees, as in the ministry's file.
// Every entry names a line of lines.mjs and says why. An entry that no longer fits the data stops the run.

// Breaks inside a line: a section that ends at `from`, and the spot `to` where the same track really goes on.
export const breaks = [
  { line: 'Sanyo Main Line', from: [131.69011, 34.0546], to: [131.69019, 34.05468], why: 'East of Tonomi the sections miss each other by 12 m.' },
  { line: 'Nippo Main Line', from: [131.53371, 33.42898], to: [131.53373, 33.42897], why: 'Near Nakayamaga the sections miss each other by 2 m.' },
  { line: 'Hakodate Main Line', from: [141.43719, 43.04715], to: [141.43881, 43.04684], why: 'The stretch at Heiwa is listed only under the Chitose Line.' },
  { line: 'Chitose Line', from: [141.44191, 43.04623], to: [141.43881, 43.04684], why: 'East of Heiwa the official file has only the Hakodate Main Line, which runs beside it.' },
  { line: 'Yamanote Line', from: [139.76668, 35.68097], to: [139.76732, 35.68122], why: 'At Tokyo the two halves of the loop end at different platforms, 60 m apart.' },
];

// Loose ends whose track is left out, back to the junction it leaves from, or to the spot `to`.
export const spurs = [
  { line: 'Tokaido Shinkansen', at: [136.84975, 35.17912], why: 'A branch of 2 km that ends 3 km west of Nagoya, without a station.' },
  { line: 'Muroran Main Line', at: [141.73593, 42.70903], why: 'A link to the Chitose Line south of Uenae, without a station.' },
  { line: 'Keiyo Line', at: [140.08672, 35.62164], why: 'A side track southeast of Inage-Kaigan that ends without a station.' },
  { line: 'Nippo Main Line', at: [131.85767, 33.07903], why: 'A side track that ends 0.9 km northwest of Tsukumi, without a station.' },
  { line: 'Kusatsu Line', at: [135.95754, 35.01731], to: [135.96146, 35.02242], why: 'Track beyond the last station, Kusatsu.' },
  { line: 'Nara Line', at: [135.75412, 34.98546], to: [135.75932, 34.98517], why: 'Track beyond the last station, Kyoto.' },
  { line: 'Sapporo Subway Namboku Line', at: [141.35797, 42.987], to: [141.35854, 42.99118], why: 'Track beyond the last station, Makomanai.' },
  { line: 'JR Yumesaki Line', at: [135.43209, 34.66188], to: [135.43236, 34.66223], why: 'A hook of 24 m at the very end, beyond Sakurajima.' },
];

// Short dead ends that stay, because trains turn back there.
export const tips = [
  { line: 'Hisatsu Line', at: [130.72989, 32.07516], why: 'The dead end at Masaki Station, part of a switchback.' },
  { line: 'Hisatsu Line', at: [130.72619, 32.06956], why: 'A dead end of the switchback at Masaki, southwest of the station.' },
];

// Loose ends more than 400 m from a station of the line that are right.
export const trackEnds = [
  { line: 'Joetsu Shinkansen', at: [139.62452, 35.97526], why: 'Leaves the Tohoku Shinkansen north of Omiya.' },
  { line: 'Hokuriku Shinkansen', at: [138.99996, 36.3548], why: 'Leaves the Joetsu Shinkansen north of Takasaki.' },
  { line: 'Hidaka Main Line', at: [141.67107, 42.66457], why: 'Leaves the Muroran Main Line east of Tomakomai.' },
  { line: 'Sekisho Line', at: [141.8089, 42.88403], why: 'Leaves the Muroran Main Line north of Oiwake.' },
  { line: 'Sekisho Line', at: [141.81685, 42.85605], why: 'Joins the Muroran Main Line south of Oiwake.' },
  { line: 'Saikyo Line', at: [139.70915, 35.72618], why: 'Joins the Yamanote Line southwest of Ikebukuro.' },
  { line: 'Yokosuka Line', at: [139.6771, 35.51197], why: 'Joins the Tokaido Line north of Tsurumi.' },
  { line: 'Yokosuka Line', at: [139.73762, 35.62049], why: 'Joins the Tokaido Line south of Shinagawa.' },
  { line: 'Yokosuka Line', at: [139.53605, 35.41219], why: 'Joins the Tokaido Line north of Totsuka.' },
  { line: 'Yokosuka Line', at: [139.57961, 35.44699], why: 'Joins the Tokaido Line west of Hodogaya.' },
  { line: 'Yokosuka Line', at: [139.66112, 35.49077], why: 'Joins the Tokaido Line northeast of Yokohama.' },
  { line: 'Yokosuka Line', at: [139.66723, 35.49607], why: 'Joins the Tokaido Line southwest of Tsurumi.' },
  { line: 'Musashino Line', at: [139.63864, 35.88514], why: 'A link that joins the Utsunomiya Line at Yono.' },
  { line: 'Hakushin Line', at: [139.08217, 37.9073], why: "Leaves the Shin'etsu Main Line east of Niigata." },
  { line: 'Rikuu East Line', at: [140.31473, 38.71609], why: 'Leaves the Ou Main Line south of Minami-Shinjo.' },
  { line: 'Osaka Higashi Line', at: [135.56793, 34.68798], why: 'Leaves the Gakkentoshi Line east of Hanaten.' },
  { line: 'Chikuhi Line', at: [130.00394, 33.36476], why: 'Leaves the Karatsu Line southeast of Yamamoto.' },
  { line: 'Osaka Higashi Line', at: [135.4858, 34.69679], why: 'Joins the Osaka Loop Line at Fukushima.' },
  { line: 'Seto-Ohashi Line', at: [133.82565, 34.31357], why: 'A curve that joins the Yosan Line between Utazu and Sakaide.' },
  { line: 'Kisuki Line', at: [133.11315, 35.10831], why: 'A dead end of the switchback at Izumo-Sakane.' },
  { line: 'Hakata-Minami Line', at: [130.43394, 33.52659], why: 'Leaves the Kyushu Shinkansen north of Hakata-Minami.' },
  { line: 'Hohi Main Line', at: [130.9523, 32.87836], why: 'A dead end of the switchback at Tateno.' },
  { line: 'Hisatsu Line', at: [130.72619, 32.06956], why: 'A dead end of the switchback at Masaki, southwest of the station.' },
  { line: 'Abukuma Express Line', at: [140.46668, 37.78926], why: 'Leaves the Tohoku Main Line southwest of Oroshimachi.' },
  { line: 'Abukuma Express Line', at: [140.80231, 38.06681], why: 'Joins the Tohoku Main Line southwest of Tsukinoki.' },
  { line: 'Ibara Railway Line', at: [133.73243, 34.63716], why: 'Joins the Hakubi Line south of Kiyone.' },
  { line: 'Tosa Kuroshio Railway Nakamura Line', at: [133.09589, 33.15744], why: 'Joins the Yodo Line south of Wakai.' },
  { line: 'Keisei Main Line', at: [140.38449, 35.77733], why: 'Joins the Narita Line northwest of Narita Airport Terminal 2 and 3.' },
  { line: 'Keisei Higashi-Narita Line', at: [140.37806, 35.77581], why: 'Leaves the Keisei Main Line northwest of Higashi-Narita.' },
  { line: 'Narita Sky Access Line', at: [140.32547, 35.79628], why: 'Joins the Narita Line east of Narita-Yukawa.' },
  { line: 'Hakone Tozan Line', at: [139.08819, 35.23237], why: 'A dead end of the switchback southwest of Tonosawa.' },
  { line: 'Hakone Tozan Line', at: [139.07596, 35.23505], why: 'A dead end of the switchback southeast of Ohiradai.' },
  { line: 'Meitetsu Nagoya Main Line', at: [137.36253, 34.79286], why: 'Joins the Iida Line southeast of Ina.' },
  { line: 'Meitetsu Inuyama Line', at: [136.86901, 35.19415], why: 'Joins the Meitetsu Nagoya Main Line south of Shimo-Otai.' },
  { line: 'Nankai Airport Line', at: [135.30472, 34.40714], why: 'Joins the Kansai Airport Line southeast of Rinku Town.' },
];

// Stations more than 300 m outside the land as it is drawn. station: the key of the place.
export const offLand = [
  { station: 's007203', ja: 'ポートターミナル', why: "On Kobe's Pier 4, which the ministry's outlines don't have." },
];
