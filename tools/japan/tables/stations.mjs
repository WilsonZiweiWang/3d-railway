// What people decided about single stations. The key is 's' and the station's group code in official.tsv; the Japanese name is there to be read
// and to notice a key that fits no more.

const list = (rank, text) => text.trim().split(/\s+/).map(x => x.split(':')).map(([name, key]) => [key, [name, rank]]);
// How large a station's label is. All others: 2 for a Shinkansen station or one with four or more lines, else 3.
export const ranks = Object.fromEntries([
  // The main station of the largest cities. Osaka: Osaka Station, not Shin-Osaka. Kobe: Sannomiya, not Kobe Station. Naha: the one at the prefectural office.
  ...list(0, `札幌:s000227 仙台:s001177 東京:s003766 横浜:s004633 新潟:s001296 名古屋:s005451 京都:s006079 大阪:s007068 三ノ宮:s007105 岡山:s007310 広島:s008029 博多:s009033 県庁前:s010136`),
  // The main station of the other prefecture capitals.
  ...list(1, `青森:s000527 盛岡:s000792 秋田:s000783 山形:s001194 福島:s001373 水戸:s002319 宇都宮:s002113 前橋:s002297 大宮:s002914 千葉:s004173
    富山:s001925 金沢:s002093 福井:s002688 甲府:s003867 長野:s002031 岐阜:s004788 静岡:s006128 津:s006905 大津:s006000 奈良:s007210 和歌山:s008365
    鳥取:s004541 松江:s004638 山口:s008418 徳島:s008493 高松:s008163 松山:s008765 高知:s009095 佐賀:s009446 長崎:s009822 熊本:s009785 大分:s009479
    宮崎:s009957 鹿児島中央:s010047`),
  // Other large cities and junctions.
  ...list(1, `旭川:s000095 函館:s000455 帯広:s000330 釧路:s000315 八戸:s000626 郡山:s001507 いわき:s001657 長岡:s001489 松本:s002506 浜松:s007059
    豊橋:s006786 新大阪:s006911 姫路:s006509 倉敷:s007598 福山:s007862 下関:s008630 小倉:s008684 佐世保:s009556`),
]);

// Words in English names that are not romaji, reviewed: plain words, brands, and Minoh, which the city and its railways spell so.
export const plain = `
  Abt Airport and Angelland Arcade Arena Art Asmo Atomic Bay Bayside Beach Beer Bell Big Boat Bomb Bosch Botanical Bridge Bus Business Cable Campus
  Canal Castle Cathedral Center Centerpool Central Centralpark Chinatown Circuit City Civic Cosmo Costa Cross Cruise Dam Depot Disneyland DisneySea
  District Dock Dome East Elem English Entrance Esta Family Ferry Flower Fruit Fujifilm Fujitec G Gala Garden Gateway Golf Grand Grandberry Green Hall
  Harborland Harmony Heartpia High Highland Hills Hospital Hotel House Huis Industrial Inn Intec International Island Isle J JA Jatco Kyocera Laketown
  Land Live Mall Management Marine Medical Mobility Monorail Mt Museum New Newtown Norfolk North Oaks Office Park Parktown Peace Plaza Police Port
  Portopia Pref Prefectural Race Red Resort Ropeway ROYCE Sch School Science Screen Seaside Shrine Sight Site Ski Skytree Soccer Socio South Space Sports
  Square Stadium Station Sundome Telecom Teleport Temple Tennis Terminal Town Trade Tram Tunnel Univ Universal University Village Vogel Wespa West
  Woody World Yomiuriland YRP Zoological Minoh`.trim().split(/\s+/);

// Kana in OpenStreetMap that is wrong, has more in it than the name, or is another operator's reading.
export const misread = {
  新今宮: 'しんいまいみや', 笹木野: 'ささのき', 小田林: 'おだばやし', 笠上黒生: 'かさがみくろはね', 下井草: 'しもぐさ', 幕張本郷: 'けいせいまくはりほんごう', 川越富洲原: 'とみすはら',
  越中国分: 'えっちゅうこくぶん', 木幡: 'こはた', 湯野: 'ゆお', 貞光: 'さがみつ', 植木: 'う', 笹貫: 'ささぬきていりゅう', 鹿児島駅前: 'かごしま', JR総持寺: 'じぇいあーるそうじじ',
};

// Operators that write -mae without a hyphen: Tokyo Metro, Toei, Keio and the Kobe subway.
export const joined = ['東京地下鉄', '東京都', '京王電鉄', '神戸市'];

// English names by hand: where OpenStreetMap has none, a misspelt one, or a translation that isn't the station's name. By Japanese name, for
// every station called that. Operators that show translations themselves (Nagasaki, Kumamoto, Matsuyama, Naha, Utsunomiya) keep them.
export const english = {
  // Hokkaido and Tohoku
  羽後飯塚: 'Ugo-Iizuka', 荒谷前: 'Arayamae', 川前: 'Kawamae', 矢田前: 'Yadamae', 田んぼアート: 'Tambo Art', 万石浦: 'Mangoku-ura', 小野新町: 'Ono-Niimachi',
  名寄高校: 'Nayoro-Koko', 渡島沼尻: 'Oshima-Numajiri', 藻琴: 'Mokoto', ゆだ錦秋湖: 'Yuda-Kinshuko', 鶯野: 'Uguisuno', 手ノ子: 'Tenoko', 天童南: 'Tendo-Minami',
  柴宿: 'Shibajuku', 林崎: 'Hayashizaki', 西米沢: 'Nishi-Yonezawa', 東北福祉大前: 'Tohoku-Fukushidai-mae', 陸中宇部: 'Rikuchu-Ube', 陸中野田: 'Rikuchu-Noda', 田老: 'Taro', 西明寺: 'Saimyoji',
  ウェスパ椿山: 'Wespa-Tsubakiyama', 弘前学院大前: 'Hirosaki-Gakuindai-mae', 青函トンネル記念館: 'Seikan Tunnel Museum', 体験坑道: 'Taiken-Kodo',
  羽後中里: 'Ugo-Nakazato', 北大石田: 'Kita-Oishida',
  北12条: 'Kita-Juni-jo', 北18条: 'Kita-Juhachi-jo', 北24条: 'Kita-Nijuyo-jo', 北34条: 'Kita-Sanjuyo-jo', 北13条東: 'Kita-Jusanjo-Higashi', 円山公園: 'Maruyama-koen',
  西4丁目: 'Nishi-Yonchome', 西8丁目: 'Nishi-Hatchome', 西11丁目: 'Nishi-Juitchome', 西15丁目: 'Nishi-Jugochome', 西18丁目: 'Nishi-Juhatchome', 西28丁目: 'Nishi-Nijuhatchome',
  南郷7丁目: 'Nango-Nanachome', 南郷13丁目: 'Nango-Jusanchome', 南郷18丁目: 'Nango-Juhatchome', 新道東: 'Shindo-Higashi', 環状通東: 'Kanjodori-Higashi',
  東区役所前: 'Higashi-Kuyakusho-mae', 中央区役所前: 'Chuo-Kuyakusho-mae', 豊平公園: 'Toyohira-koen', 中央病院前: 'Chuo-Byoin-mae', 函館どつく前: 'Hakodate-Dock-mae',
  // Kanto and Koshin'etsu
  飯倉: 'Iigura', 下神明: 'Shimo-Shimmei', 北真岡: 'Kita-Mooka', 広尾: 'Hiro-o', 田園調布: 'Den-en-chofu', 天矢場: 'Ten-yaba', 海浜幕張: 'Kaihin-Makuhari', 大前: 'Omae', 山前: 'Yamamae', 石神前: 'Ishigamimae',
  群馬藤岡: 'Gumma-Fujioka', 群馬八幡: 'Gumma-Yawata', 群馬原町: 'Gumma-Haramachi', 群馬大津: 'Gumma-Otsu',
  自治医大: 'Jichi-Idai',   羽沢横浜国大: 'Hazawa-Yokohama-Kokudai', 空港第2ビル: 'Narita Airport Terminal 2/3', 幕張: 'Makuhari', 幕張本郷: 'Makuhari-Hongo', 船橋: 'Funabashi',
  長者ヶ浜潮騒はまなす公園前: 'Chojagahama-Shiosai-Hamanasu-koen-mae',
  新宿: 'Shinjuku', 浜松町: 'Hamamatsucho', 本八幡: 'Moto-Yawata', 成田: 'Narita', 上大岡: 'Kamiooka', 工機前: 'Koki-mae', 上熊谷: 'Kami-Kumagaya', ソシオ流通センター: 'Socio Ryutsu Center',
  武州日野: 'Bushu-Hino', 武州中川: 'Bushu-Nakagawa', とうきょうスカイツリー: 'Tokyo Skytree', 地区センター: 'Chiku Center', 産業振興センター: 'Sangyo-Shinko Center',
  'ベイサイド・ステーション': 'Bayside', '東京ディズニーシー・ステーション': 'Tokyo DisneySea', '東京ディズニーランド・ステーション': 'Tokyo Disneyland', 京王多摩センター: 'Keio Tama Center', 相武台前: 'Sobudai-mae', '逗子・葉山': 'Zushi-Hayama', '中央大学・明星大学': 'Chuo-Daigaku/Meisei-Daigaku',
  '大塚・帝京大学': 'Otsuka/Teikyo-Daigaku', 御岳山: 'Mitakesan', 阿夫利神社: 'Afuri-Jinja', 大山ケーブル: 'Oyama Cable', 富士山: 'Mt. Fuji', 三つ峠: 'Mitsutoge', 清里: 'Kiyosato',
  勝沼ぶどう郷: 'Katsunuma-Budokyo', テクノさかき: 'Tekuno-Sakaki', 東光寺: 'Tokoji', 東三条: 'Higashi-Sanjo', 魚沼中条: 'Uonuma-Nakajo', 洗足池: 'Senzoku-ike', '北新・松本大学前': 'Kitanii/Matsumoto Univ.',
  // Chubu
  越中国分: 'Etchu-Kokubu', 地鉄ビル前: 'Chitetsu-Biru-mae', 電気ビル前: 'Denki-Biru-mae', 上本町: 'Kamihommachi', 西町: 'Nishicho', 荒町: 'Aramachi', 諏訪川原: 'Suwanokawara', 堀川小泉: 'Horikawa-Koizumi',
  西中野: 'Nishi-Nakano', 広貫堂前: 'Kokando-mae', 南富山駅前: 'Minami-Toyama-ekimae', '中町（西町北）': 'Nakamachi', 大手モール: 'Ote Mall', グランドプラザ前: 'Grand Plaza-mae', 富山: 'Toyama', 富山駅: 'Toyama Station', 高岡駅: 'Takaoka Station',
  オークスカナルパークホテル富山前: 'Oaks Canal Park Hotel Toyama-mae', '龍谷富山高校前（永楽町）': 'Ryukoku-Toyama-Koko-mae', '電鉄富山駅・エスタ前': 'Dentetsu-Toyama-eki/Esta-mae',
  国際会議場前: 'Kokusai-Kaigijo-mae', 六渡寺: 'Rokudoji', 米島口: 'Yonejimaguchi', 志貴野中学校前: 'Shikino-Chugakko-mae', 急患医療センター前: 'Kyukan-Iryo Center-mae', 新吉久: 'Shin-Yoshihisa',
  坂下町: 'Sakashitamachi', 市民病院前: 'Shimin-Byoin-mae', 吉久: 'Yoshihisa', 新能町: 'Shin-Nomachi', 荻布: 'Ogino', 江尻: 'Ejiri', 能町口: 'Nomachiguchi', 中伏木: 'Naka-Fushiki', 越ノ潟: 'Koshinokata',
  新町口: 'Shinmachiguchi', 第一イン新湊クロスベイ前: 'Daiichi Inn Shinminato Cross Bay-mae', 東新湊: 'Higashi-Shinminato', 海王丸: 'Kaiomaru', 中新湊: 'Naka-Shinminato', 庄川口: 'Shogawaguchi',
  福井駅: 'Fukui Station', 大池: 'Oike', 向ヶ丘: 'Mukogaoka', スポーツ公園: 'Sports Koen', 清明: 'Seimei', 本荘: 'Honjo', 福井城址大名町: 'Fukuijoshi-Daimyomachi', 道法寺: 'Dohoji', 合格: 'Gokaku', 天竜二俣: 'Tenryu-Futamata', 浜北: 'Hamakita', 東八町: 'Higashi-Hatcho',
  十国峠山麓: 'Jukkokutoge-Sanroku', 十国峠山頂: 'Jukkokutoge-Sancho', 西尾口: 'Nishioguchi', 吉良吉田: 'Kira-Yoshida', 知立: 'Chiryu', 福地: 'Fukuchi', 上挙母: 'Uwagoromo', 定光寺: 'Jokoji', 野跡: 'Noseki',
  平針: 'Hirabari', ささしまライブ: 'Sasashima-Live', 神明: 'Shimmei', 豊田本町: 'Toyoda-Hommachi', アスモ前: 'Asmo-mae', 第一通り: 'Dai-ichi-dori',
  白沢渓谷: 'Shirasawa-Keikoku', 小幡緑地: 'Obata-Ryokuchi', 川宮: 'Kawamiya', 金屋: 'Kanaya', 月ヶ瀬口: 'Tsukigaseguchi', 新正: 'Shinsho', 南日永: 'Minami-Hinaga', 青山町: 'Aoyamacho', 伊賀上津: 'Iga-Kozu',
  大羽根園: 'Obane-en', 中之郷: 'Nakanogo', 船津: 'Funatsu',
  // Kansai
  '茶山・京都芸術大学': 'Chayama/Kyoto-Geijutsu-Daigaku', 新大宮: 'Shin-Omiya', 汐ノ宮: 'Shionomiya', 林間田園都市: 'Rinkan-Denen-Toshi', 寺地町: 'Terajicho', 神明町: 'Shimmeicho', 寺前: 'Teramae', 宮前: 'Miyamae',
  新今宮: 'Shin-Imamiya', 今宮戎: 'Imamiyaebisu', 松尾寺: 'Matsunoodera', 穴太: 'Ano', おごと温泉: 'Ogoto-Onsen', ファミリー公園前: 'Family-koen-mae',
  大鳥羽: 'Otoba', 西院: 'Saiin', 太郎坊宮前: 'Tarobogu-mae', 五箇荘: 'Gokasho', 南森町: 'Minami-Morimachi', 天神橋筋六丁目: 'Tenjimbashisuji 6-chome', 恵美須町: 'Ebisucho', 南茨木: 'Minami-Ibaraki',
  箕面船場阪大前: 'Minoh-Semba-Handai-mae', 諏訪ノ森: 'Suwanomori', 浜寺公園: 'Hamadera-koen', 高石: 'Takaishi', 川西能勢口: 'Kawanishi-Noseguchi', 天王寺駅前: 'Tennoji-ekimae', 神戸三宮: 'Kobe-Sannomiya',
  虹: 'Niji', トロッコ亀岡: 'Torokko-Kameoka', トロッコ保津峡: 'Torokko-Hozukyo', ケーブル八幡宮口: 'Cable Hachimangu-guchi', ケーブル八幡宮山上: 'Cable Hachimangu-Sanjo', もたて山: 'Motateyama',
  // Chugoku and Shikoku
  新南陽: 'Shin-Nanyo', 西富井: 'Nishi-Tomii', 牛渕団地前: 'Ushibuchi-Danchi-mae', 西観音町: 'Nishi-Kan-on-machi', 舟入本町: 'Funairi-Hommachi', 新市: 'Shin-ichi',
  デンテツターミナルビル前: 'Dentetsu-Terminal-Biru-mae',
  宮本武蔵: 'Miyamoto-Musashi', 平福: 'Hirafuku', 新山口: 'Shin-Yamaguchi', 子守唄の里高屋: 'Komoriutanosato-Takaya', 守内かさ神: 'Shuchi-Kasagami', 県庁通り: 'Kencho-dori', 西川緑道公園: 'Nishigawa-Ryokudo-koen',
  '西大寺町・岡山芸術創造劇場ハレノワ前': 'Saidaijicho/Harenowa-mae', '東山・おかでんミュージアム': 'Higashiyama/Okaden Museum', 元宇品口: 'Moto-Ujina-guchi', 広大附属学校前: 'Hirodai-Fuzoku-Gakko-mae',
  修大協創中高前: 'Shudai-Kyoso-Chuko-mae', 山陽女学園前: 'Sanyo-Jogakuen-mae', '廿日市市役所前（平良）': 'Hatsukaichi-Shiyakusho-mae', 宮島ボートレース場: 'Miyajima Boat Race-jo', JA広島病院前: 'JA Hiroshima-Byoin-mae',
  広島駅: 'Hiroshima Station', 横川駅: 'Yokogawa Station', 道後公園: 'Dogo Park', 大津町: 'Otsumachi', 遥堪: 'Yokan', 出雲科学館パークタウン前: 'Izumo Science Center Parktown', 松山市駅: 'Matsuyama City Station', 警察署前: 'Police Station', 大手町駅前: 'Otemachi Station',
  田辺島通: 'Tabeshima-dori', あき総合病院前: 'Aki-Sogo-Byoin-mae', 甲浦: 'Kannoura', 後免町: 'Gomenmachi', 木太東口: 'Kita-Higashiguchi', 池戸: 'Ikenobe', 平木: 'Hiragi', 西前田: 'Nishi-Maeda', 学園通り: 'Gakuen-dori',
  農学部前: 'Nogakubu-mae', 林道: 'Hayashimichi', 井戸: 'Ido', 八栗登山口: 'Yakuri-Tozanguchi', 八栗山上: 'Yakuri-Sanjo', 新西大寺町筋: 'Shin-Saidaijicho-suji', 金蔵寺: 'Konzoji',
  // Kyushu and Okinawa
  引治: 'Hikiji', 道ノ尾: 'Michinoo', 糒: 'Hoshii', いのつき: 'Inotsuki', 慶徳校前: 'Keitokuko-mae', 脇田: 'Wakida', 西鉄柳川: 'Nishitetsu-Yanagawa', 西鉄五条: 'Nishitetsu-Gojo', 仙巌園: 'Sengan-en',
  雁ノ巣: 'Gannosu', 箱崎宮前: 'Hakozaki-Miyamae', 香椎宮前: 'Kashii-Miyamae', 湯前: 'Yunomae',
  新玉名: 'Shin-Tamana', 田原坂: 'Tabaruzaka', 新大牟田: 'Shin-Omuta', 博多南: 'Hakata-Minami', 福岡空港: 'Fukuoka Airport', 香椎神宮: 'Kashii-Jingu', 須恵中央: 'Sue-Chuo', 大村車両基地: 'Omura-Sharyokichi', 鹿家: 'Shikaka', 下ノ江: 'Shitanoe',
  大塔: 'Daito', 虹ノ松原: 'Nijinomatsubara', 豊後国分: 'Bungo-Kokubu', 日向庄内: 'Hyuga-Shonai', いこいの村: 'Ikoinomura', 上熊本: 'Kami-Kumamoto', 宝珠山: 'Hoshuyama', 大鶴: 'Otsuru', 大行司: 'Daigyoji', 彦山: 'Hikosan',
  筑前岩屋: 'Chikuzen-Iwaya', 豊前桝田: 'Buzen-Masuda', 今山: 'Imayama', 歓遊舎ひこさん: "Kan'yusha-Hikosan", 希望が丘高校前: 'Kibogaoka-Koko-mae', 田川市立病院: 'Tagawa-Shiritsu-Byoin', ふれあい生力: 'Fureai-Shoriki',
  源じいの森: 'Genjiinomori', ノーフォーク広場: 'Norfolk-Hiroba', 西太刀洗: 'Nishi-Tachiarai', 学校前: 'Gakko-mae', 聖マリア病院前: 'Sei-Maria-Byoin-mae', '西鉄福岡（天神）': 'Nishitetsu-Fukuoka (Tenjin)',
  北方: 'Kitagata', 西有田: 'Nishi-Arita', 浜町アーケード: 'Hamanomachi Arcade', 阿蘇下田城: 'Aso-Shimodajo', 再春医療センター前: 'Saishun-Iryo Center-mae',
  相知: 'Ochi', 西相知: 'Nishi-Ochi', 大川野: 'Okawano', 大木: 'Ogi', 大草: 'Okusa', 大三東: 'Omisaki', 大城: 'Oki', 大板井: 'Oitai', 天道: 'Tento', 泉福寺: 'Senpukuji',
  医王寺前: 'Ioji-mae', 陣原: 'Jinnoharu', 九郎原: 'Kurobaru', 古賀茶屋: 'Koganchaya',
  佐世保中央: 'Sasebo-Chuo', 清峰高校前: 'Seiho-Koko-mae', 蔵宿: 'Zoshuku', 諫早東高校: 'Isahaya-Higashi-Koko', 阿母崎: 'Abozaki', 島原港: 'Shimabarako', 八千代町: 'Yachiyomachi', 大浦海岸通: 'Oura-Kaigan-dori',
  新水前寺駅前: 'Shin-Suizenji-ekimae', 西辛島町: 'Nishi-Karashimacho', 八丁馬場: 'Hatchobaba', 動植物園入口: 'Zoological and Botanical Garden', 天文館通: 'Tenmonkan-dori', 宇宿一丁目: 'Usuki-Itchome',
  日奈久温泉: 'Hinagu-Onsen', 野田郷: 'Nodago', 雲泉寺: 'Unsenji', 乙原: 'Otobaru', 山麓: 'Sanroku', 山上: 'Sanjo',
};

// The same for one station only, where others with this name are called something else or have the right name already.
export const englishAt = {
  s007082: ['上道', 'Joto'], s009732: ['高田', 'Koda'], s008275: ['高田', 'Takata'], s009449: ['神田', 'Koda'], s009525: ['黒川', 'Kurogo'], s007369: ['田町', 'Tamachi'], s000454: ['千歳町', 'Chitosecho'],
  s010036: ['市役所前', 'Shiyakusho-mae'], s001948: ['県庁前', 'Kencho-mae'], s001953: ['丸の内', 'Marunouchi'], s001985: ['大町', 'Omachi'], s001978: ['小泉町', 'Koizumicho'], s001864: ['片原町', 'Kataharamachi'],
  s009502: ['大町', 'Omachi'], s001851: ['広小路', 'Hirokoji'], s001834: ['旭ヶ丘', 'Asahigaoka'], s001866: ['末広町', 'Suehirocho'], s005738: ['石井', 'Ishii'], s008307: ['白山', 'Shirayama'], s008204: ['花園', 'Hanazono'], s001936: ['新富町', 'Shintomicho'],
  s001950: ['桜橋', 'Sakurabashi'], s007505: ['平野', 'Hirano'], s005314: ['川村', 'Kawamura'], s005360: ['守山', 'Moriyama'], s004743: ['大山寺', 'Oyama-dera'],
  s008041: ['観音町', 'Kan-on-machi'],
  s006254: ['木幡', 'Kohata'], s006247: ['木幡', 'Kowata'],      // JR and Keihan read the name differently
};
