import { lengthOf } from '../../routes/geo.mjs';
import { buildings } from './building.mjs';
import { changes } from './changes.mjs';
import { lines } from './lines.mjs';

export const railwaySource = 'https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2025.html';

// N02 operator name: English and simplified Chinese display names. The Japanese name is the key.
const operators = {
  北海道旅客鉄道: ['JR Hokkaido', 'JR北海道'],
  東日本旅客鉄道: ['JR East', 'JR东日本'],
  西日本旅客鉄道: ['JR West', 'JR西日本'],
  東海旅客鉄道: ['JR Central', 'JR东海'],
  九州旅客鉄道: ['JR Kyushu', 'JR九州'],
  四国旅客鉄道: ['JR Shikoku', 'JR四国'],
  札幌市: ['City of Sapporo', '札幌市'],
  仙台市: ['City of Sendai', '仙台市'],
  東京地下鉄: ['Tokyo Metro', '东京地铁'],
  東京都: ['Tokyo Metropolitan Government', '东京都'],
  横浜市: ['City of Yokohama', '横滨市'],
  名古屋市: ['City of Nagoya', '名古屋市'],
  京都市: ['City of Kyoto', '京都市'],
  大阪市高速電気軌道: ['Osaka Metro', '大阪地铁'],
  神戸市: ['City of Kobe', '神户市'],
  福岡市: ['City of Fukuoka', '福冈市'],
  一般社団法人札幌市交通事業振興公社: ['Sapporo City Transportation Promotion Corporation', '札幌市交通事业振兴公社'],
  函館市: ['City of Hakodate', '函馆市'],
  宇都宮ライトレール: ['Utsunomiya Light Rail', '宇都宫轻轨'],
  富山地方鉄道: ['Toyama Chihou Railway', '富山地方铁道'],
  万葉線: ['Manyosen', '万叶线'],
  豊橋鉄道: ['Toyohashi Railroad', '丰桥铁道'],
  京福電気鉄道: ['Keifuku Electric Railroad', '京福电气铁道'],
  阪堺電気軌道: ['Hankai Tramway', '阪堺电气轨道'],
  岡山電気軌道: ['Okayama Electric Tramway', '冈山电气轨道'],
  広島電鉄: ['Hiroshima Electric Railway', '广岛电铁'],
  伊予鉄道: ['Iyo Railway', '伊予铁道'],
  とさでん交通: ['Tosaden Kotsu', '土佐电交通'],
  長崎電気軌道: ['Nagasaki Electric Tramway', '长崎电气轨道'],
  熊本市: ['City of Kumamoto', '熊本市'],
  鹿児島市: ['City of Kagoshima', '鹿儿岛市'],
  道南いさりび鉄道: ['South Hokkaido Railway', '道南渔火铁道'],
  青い森鉄道: ['Aoimori Railway', '青之森铁道'],
  アイジーアールいわて銀河鉄道: ['IGR Iwate Galaxy Railway', 'IGR岩手银河铁道'],
  三陸鉄道: ['Sanriku Railway', '三陆铁道'],
  秋田内陸縦貫鉄道: ['Akita Nairiku Jukan Railway', '秋田内陆纵贯铁道'],
  由利高原鉄道: ['Yuri Kogen Railway', '由利高原铁道'],
  山形鉄道: ['Yamagata Railway', '山形铁道'],
  仙台空港鉄道: ['Sendai Airport Transit', '仙台机场铁道'],
  阿武隈急行: ['Abukuma Express', '阿武隈急行'],
  会津鉄道: ['Aizu Railway', '会津铁道'],
  野岩鉄道: ['Yagan Railway', '野岩铁道'],
  鹿島臨海鉄道: ['Kashima Rinkai Railway', '鹿岛临海铁道'],
  ひたちなか海浜鉄道: ['Hitachinaka Seaside Railway', '常陆那珂海滨铁道'],
  真岡鐵道: ['Mooka Railway', '真冈铁道'],
  わたらせ渓谷鐵道: ['Watarase Keikoku Railway', '渡良濑溪谷铁道'],
  首都圏新都市鉄道: ['Metropolitan Intercity Railway', '首都圈新都市铁道'],
  埼玉高速鉄道: ['Saitama Rapid Railway', '埼玉高速铁道'],
  埼玉新都市交通: ['Saitama New Urban Transit', '埼玉新都市交通'],
  北総鉄道: ['Hokuso Railway', '北总铁道'],
  芝山鉄道: ['Shibayama Railway', '芝山铁道'],
  東葉高速鉄道: ['Toyo Rapid Railway', '东叶高速铁道'],
  いすみ鉄道: ['Isumi Railway', '夷隅铁道'],
  千葉都市モノレール: ['Chiba Urban Monorail', '千叶都市单轨电车'],
  東京臨海高速鉄道: ['Tokyo Waterfront Area Rapid Transit', '东京临海高速铁道'],
  ゆりかもめ: ['Yurikamome', '百合海鸥'],
  多摩都市モノレール: ['Tama Monorail', '多摩都市单轨电车'],
  横浜高速鉄道: ['Yokohama Minatomirai Railway', '横滨高速铁道'],
  横浜シーサイドライン: ['Yokohama Seaside Line', '横滨海岸线'],
  北越急行: ['Hokuetsu Express', '北越急行'],
  えちごトキめき鉄道: ['Echigo Tokimeki Railway', '越后心跳铁道'],
  しなの鉄道: ['Shinano Railway', '信浓铁道'],
  あいの風とやま鉄道: ['Ainokaze Toyama Railway', '爱之风富山铁道'],
  IRいしかわ鉄道: ['IR Ishikawa Railway', 'IR石川铁道'],
  ハピラインふくい: ['Hapi-Line Fukui', 'Hapi-Line福井'],
  のと鉄道: ['Noto Railway', '能登铁道'],
  えちぜん鉄道: ['Echizen Railway', '越前铁道'],
  天竜浜名湖鉄道: ['Tenryu Hamanako Railroad', '天龙滨名湖铁道'],
  愛知環状鉄道: ['Aichi Loop Railway', '爱知环状铁道'],
  愛知高速交通: ['Aichi Rapid Transit', '爱知高速交通'],
  名古屋ガイドウェイバス: ['Nagoya Guideway Bus', '名古屋导向巴士'],
  名古屋臨海高速鉄道: ['Nagoya Rinkai Rapid Transit', '名古屋临海高速铁道'],
  JR東海交通事業: ['JR Central Transport Service', 'JR东海交通事业'],
  明知鉄道: ['Akechi Railway', '明知铁道'],
  長良川鉄道: ['Nagaragawa Railway', '长良川铁道'],
  樽見鉄道: ['Tarumi Railway', '樽见铁道'],
  伊勢鉄道: ['Ise Railway', '伊势铁道'],
  伊賀鉄道: ['Iga Railway', '伊贺铁道'],
  四日市あすなろう鉄道: ['Yokkaichi Asunarou Railway', '四日市明日铁道'],
  信楽高原鐵道: ['Shigaraki Kohgen Railway', '信乐高原铁道'],
  北大阪急行電鉄: ['Kita-Osaka Kyuko Railway', '北大阪急行电铁'],
  大阪モノレール: ['Osaka Monorail', '大阪单轨电车'],
  神戸新交通: ['Kobe New Transit', '神户新交通'],
  北条鉄道: ['Hojo Railway', '北条铁道'],
  'WILLER TRAINS': ['WILLER TRAINS', 'WILLER TRAINS'],
  智頭急行: ['Chizu Express', '智头急行'],
  若桜鉄道: ['Wakasa Railway', '若樱铁道'],
  井原鉄道: ['Ibara Railway', '井原铁道'],
  水島臨海鉄道: ['Mizushima Rinkai Railway', '水岛临海铁道'],
  錦川鉄道: ['Nishikigawa Railway', '锦川铁道'],
  広島高速交通: ['Hiroshima Rapid Transit', '广岛高速交通'],
  阿佐海岸鉄道: ['Asa Coast Railway', '阿佐海岸铁道'],
  土佐くろしお鉄道: ['Tosa Kuroshio Railway', '土佐黑潮铁道'],
  北九州高速鉄道: ['Kitakyushu Urban Monorail', '北九州高速铁道'],
  平成筑豊鉄道: ['Heisei Chikuho Railway', '平成筑丰铁道'],
  甘木鉄道: ['Amagi Railway', '甘木铁道'],
  松浦鉄道: ['Matsuura Railway', '松浦铁道'],
  南阿蘇鉄道: ['Minamiaso Railway', '南阿苏铁道'],
  くま川鉄道: ['Kumagawa Railway', '球磨川铁道'],
  肥薩おれんじ鉄道: ['Hisatsu Orange Railway', '肥萨橙铁道'],
  沖縄都市モノレール: ['Okinawa Urban Monorail', '冲绳都市单轨电车'],
  津軽鉄道: ['Tsugaru Railway', '津轻铁道'],
  弘南鉄道: ['Konan Railway', '弘南铁道'],
  福島交通: ['Fukushima Kotsu', '福岛交通'],
  関東鉄道: ['Kanto Railway', '关东铁道'],
  上信電鉄: ['Joshin Dentetsu', '上信电铁'],
  上毛電気鉄道: ['Jomo Electric Railway', '上毛电气铁道'],
  秩父鉄道: ['Chichibu Railway', '秩父铁道'],
  東武鉄道: ['Tobu Railway', '东武铁道'],
  西武鉄道: ['Seibu Railway', '西武铁道'],
  京成電鉄: ['Keisei Electric Railway', '京成电铁'],
  流鉄: ['Ryutetsu', '流铁'],
  銚子電気鉄道: ['Choshi Electric Railway', '铫子电气铁道'],
  小湊鐵道: ['Kominato Railway', '小凑铁道'],
  山万: ['Yamaman', '山万'],
  舞浜リゾートライン: ['Maihama Resort Line', '舞滨度假区线'],
  東京モノレール: ['Tokyo Monorail', '东京单轨电车'],
  京王電鉄: ['Keio Corporation', '京王电铁'],
  小田急電鉄: ['Odakyu Electric Railway', '小田急电铁'],
  小田急箱根: ['Odakyu Hakone', '小田急箱根'],
  東急電鉄: ['Tokyu Railways', '东急电铁'],
  京浜急行電鉄: ['Keikyu Corporation', '京滨急行电铁'],
  相模鉄道: ['Sagami Railway', '相模铁道'],
  江ノ島電鉄: ['Enoshima Electric Railway', '江之岛电铁'],
  湘南モノレール: ['Shonan Monorail', '湘南单轨电车'],
  伊豆箱根鉄道: ['Izuhakone Railway', '伊豆箱根铁道'],
  伊豆急行: ['Izukyu Corporation', '伊豆急行'],
  岳南電車: ['Gakunan Electric Train', '岳南电车'],
  静岡鉄道: ['Shizuoka Railway', '静冈铁道'],
  大井川鐵道: ['Oigawa Railway', '大井川铁道'],
  遠州鉄道: ['Enshu Railway', '远州铁道'],
  富士山麓電気鉄道: ['Fuji Sanroku Electric Railway', '富士山麓电气铁道'],
  上田電鉄: ['Ueda Electric Railway', '上田电铁'],
  アルピコ交通: ['Alpico Kotsu', 'Alpico交通'],
  長野電鉄: ['Nagano Dentetsu', '长野电铁'],
  黒部峡谷鉄道: ['Kurobe Gorge Railway', '黑部峡谷铁道'],
  北陸鉄道: ['Hokuriku Railroad', '北陆铁道'],
  福井鉄道: ['Fukui Railway', '福井铁道'],
  名古屋鉄道: ['Nagoya Railroad', '名古屋铁道'],
  養老鉄道: ['Yoro Railway', '养老铁道'],
  三岐鉄道: ['Sangi Railway', '三岐铁道'],
  近畿日本鉄道: ['Kintetsu Railway', '近畿日本铁道'],
  近江鉄道: ['Ohmi Railway', '近江铁道'],
  京阪電気鉄道: ['Keihan Electric Railway', '京阪电气铁道'],
  叡山電鉄: ['Eizan Electric Railway', '叡山电铁'],
  嵯峨野観光鉄道: ['Sagano Scenic Railway', '嵯峨野观光铁道'],
  南海電気鉄道: ['Nankai Electric Railway', '南海电气铁道'],
  水間鉄道: ['Mizuma Railway', '水间铁道'],
  和歌山電鐵: ['Wakayama Electric Railway', '和歌山电铁'],
  紀州鉄道: ['Kishu Railway', '纪州铁道'],
  阪急電鉄: ['Hankyu Railway', '阪急电铁'],
  阪神電気鉄道: ['Hanshin Electric Railway', '阪神电气铁道'],
  山陽電気鉄道: ['Sanyo Electric Railway', '山阳电气铁道'],
  神戸電鉄: ['Kobe Electric Railway', '神户电铁'],
  能勢電鉄: ['Nose Electric Railway', '能势电铁'],
  一畑電車: ['Ichibata Electric Railway', '一畑电车'],
  高松琴平電気鉄道: ['Takamatsu-Kotohira Electric Railroad', '高松琴平电气铁道'],
  筑豊電気鉄道: ['Chikuho Electric Railroad', '筑丰电气铁道'],
  西日本鉄道: ['Nishi-Nippon Railroad', '西日本铁道'],
  島原鉄道: ['Shimabara Railway', '岛原铁道'],
  熊本電気鉄道: ['Kumamoto Electric Railway', '熊本电气铁道'],
  一般財団法人青函トンネル記念館: ['Seikan Tunnel Museum', '青函隧道纪念馆'],
  筑波観光鉄道: ['Tsukuba Kanko Railway', '筑波观光铁道'],
  高尾登山電鉄: ['Takao Tozan Railway', '高尾登山电铁'],
  御岳登山鉄道: ['Mitake Tozan Railway', '御岳登山铁道'],
  大山観光電鉄: ['Oyama Kanko Railway', '大山观光电铁'],
  十国峠: ['Jukkoku Pass', '十国峠'],
  立山黒部貫光: ['Tateyama Kurobe Kanko', '立山黑部贯光'],
  比叡山鉄道: ['Hieizan Railway', '比叡山铁道'],
  鞍馬寺: ['Kuramadera Temple', '鞍马寺'],
  丹後海陸交通: ['Tango Kairiku Kotsu', '丹后海陆交通'],
  神戸六甲鉄道: ['Kobe Rokko Railway', '神户六甲铁道'],
  こうべ未来都市機構: ['Kobe Future City Organization', '神户未来都市机构'],
  四国ケーブル: ['Shikoku Cable', '四国缆车'],
  皿倉登山鉄道: ['Sarakura Tozan Railway', '皿仓登山铁道'],
  ラクテンチ: ['Rakutenchi', '乐天地'],
};

// These are descriptions of the sections in N02, not through train services.
const shinkansen = [
  ['Hokkaido Shinkansen', 'The line links Shin-Aomori and Shin-Hakodate-Hokuto via Kikonai.', '新青森から木古内を経て新函館北斗までを結びます。', '从新青森经木古内至新函馆北斗。'],
  ['Tohoku Shinkansen', 'The line runs from Tokyo to Shin-Aomori via Sendai and Morioka.', '東京から仙台、盛岡を経て新青森までを結びます。', '从东京经仙台、盛冈至新青森。'],
  ['Joetsu Shinkansen', 'The route from Omiya to Niigata includes a branch from Echigo-Yuzawa to Gala-Yuzawa.', '大宮〜新潟間のほか、越後湯沢〜ガーラ湯沢間の支線も表示しています。', '除大宫至新潟段外，本图还标出了越后汤泽至GALA汤泽的支线。'],
  ['Hokuriku Shinkansen', 'The line runs from Takasaki to Tsuruga via Nagano and Kanazawa.', '高崎から長野、金沢を経て敦賀までを結びます。', '从高崎经长野、金泽至敦贺。'],
  ['Tokaido Shinkansen', 'The line links Tokyo and Shin-Osaka via Nagoya and Kyoto.', '東京から名古屋、京都を経て新大阪までを結びます。', '从东京经名古屋、京都至新大阪。'],
  ['Sanyo Shinkansen', 'The line links Shin-Osaka and Hakata via Okayama and Hiroshima.', '新大阪から岡山、広島を経て博多までを結びます。', '从新大阪经冈山、广岛至博多。'],
  ['Nishi Kyushu Shinkansen', 'The line links Takeo-Onsen and Nagasaki via Isahaya.', '武雄温泉から諫早を経て長崎までを結びます。', '从武雄温泉经谏早至长崎。'],
  ['Kyushu Shinkansen', 'The line links Hakata and Kagoshima-Chuo via Kumamoto.', '博多から熊本を経て鹿児島中央までを結びます。', '从博多经熊本至鹿儿岛中央。'],
];

// Keyed by date and the first line of the notice, so reordering changes.mjs cannot swap translations.
const changeText = {
  '2017-07 Hitahikosan Line': [
    '2017年の豪雨で添田〜夜明間は運休し、2023年8月からバスが運行しています。鉄道の正式な廃止はまだです。',
    '添田至夜明段因2017年暴雨停运，2023年8月起改由巴士接替，铁路尚未正式废止。'],
  '2020-07 Hisatsu Line': [
    '2020年7月の豪雨で八代〜吉松間は運休中です。八代〜人吉間は2033年度までの再開を目指しています。',
    '八代至吉松段自2020年7月暴雨后停运，八代至人吉段力争在2033财年结束前恢复通车。'],
  '2022-08 Tsugaru Line': [
    '2022年8月の大雨で蟹田〜三厩間は運休中で、2027年4月1日に廃止予定です。',
    '蟹田至三厩段自2022年8月暴雨后停运，计划于2027年4月1日废止。'],
  '2022-08 Yonesaka Line': [
    '2022年8月の大雨で今泉〜坂町間は運休し、バスが代行しています。',
    '今泉至坂町段自2022年8月暴雨后停运，由巴士代运。'],
  '2022-09 Oigawa Railway Main Line': [
    '2022年9月の台風で川根温泉笹間渡〜千頭間は運休中で、全線再開は2029年春の見込みです。',
    '川根温泉笹间渡至千头段自2022年9月台风过后停运，预计2029年春全线恢复通车。'],
  '2023-07 Mine Line': [
    '2023年の豪雨で全線が運休し、バスが代行しています。BRTによる復旧を検討中です。',
    '2023年暴雨后全线停运，由巴士代运，正研究改为快速公交系统（BRT）。',
    'Buses have replaced trains since heavy rain in 2023. A bus rapid transit service is under consideration.'],
  '2024-10 Isumi Line': [
    '2024年10月の脱線事故で全線が運休中で、大原〜大多喜間は2027年秋の再開を目指しています。',
    '2024年10月发生脱轨事故后全线停运，大原至大多喜段力争于2027年秋恢复通车。'],
  '2026-09-21 Kominato Railway Line': [
    '台風25号で上総牛久以南が被災し、2026年11月21日に五井〜高滝間が運転を再開しました。高滝〜上総中野間は再開時期未定です。',
    '第25号台风损坏了上总牛久以南的线路。五井至高泷段于2026年11月21日恢复通车，高泷至上总中野段仍停运，复运日期未定。',
    'After Typhoon 25, trains resumed between Goi and Takataki on 21 November 2026. Takataki to Kazusa-Nakano remains suspended with no reopening date set.'],
  '2026-09-20 Kururi Line': [
    '台風で被災した久留里〜上総亀山間は鉄道での復旧を断念し、2027年4月1日に廃止予定です。',
    '久留里至上总龟山段因台风受损，已决定不再恢复铁路运营，计划于2027年4月1日废止。',
    'Trains will not return to the typhoon-damaged section between Kururi and Kazusa-Kameyama, due to close on 1 April 2027.'],
  '2026-12-07 Kamaishi Line': [
    '2026年12月7日の斜面崩壊で花巻〜遠野間は運休中です。',
    '花卷至远野段因2026年12月7日发生山体滑坡而停运。'],
  '2026-01-16 Rikuu West Line': [
    '道路トンネル工事のため2022年5月から運休していましたが、2026年1月16日に運転を再開しました。',
    '因公路隧道施工于2022年5月停运，2026年1月16日恢复通车。'],
  '2026-04-11 Rokko Cable': [
    '約3か月の改修工事を終え、2026年4月11日に運転を再開しました。',
    '经过约3个月的翻新工程，2026年4月11日恢复运营。'],
  '2026-07-12 Hisatsu Line': [
    '吉松〜隼人間は大雨による約11か月の運休を経て、2026年7月に運転を再開しました。',
    '吉松至隼人段因暴雨停运约11个月后，于2026年7月恢复通车。'],
  "2026-12-12 Ban'etsu West Line": [
    '落石のおそれで一時運休した津川〜馬下間は、2026年12月12日に通常運転に戻りました。',
    '津川至马下段因有落石危险一度停运，2026年12月12日恢复正常运行。',
    'Normal service resumed on 12 December 2026 after a temporary suspension between Tsugawa and Maoroshi due to the risk of falling rocks.'],
  '2026-09-18 Kyushu Shinkansen': [
    '2026年7月の地震で運休した熊本〜新水俣間は、9月18日に運転を再開しました。',
    '熊本至新水俣段因2026年7月地震停运，9月18日恢复通车。'],
  '2026-09-20 Kumagawa Railway Yunomae Line': [
    '2020年7月の豪雨から6年ぶりに、2026年9月20日に全線で運転を再開しました。',
    '2020年7月暴雨过后，时隔6年于2026年9月20日全线恢复通车。'],
  '2026-10-01 Kurobe Gorge Railway': [
    '2026年10月1日、3シーズンぶりに欅平までの全線で運転を再開しました。',
    '2026年10月1日，时隔三个运营季恢复了至榉平的全线运营。'],
  '2026-10-10 Kagoshima Main Line': [
    '2026年7月の地震で運休した宇土〜八代間は、10月10日に運転を再開しました。',
    '宇土至八代段因2026年7月地震停运，10月10日恢复通车。'],
  '2026-10-13 Hisatsu Orange Railway Line': [
    '地震から77日後の2026年10月13日に全線で運転を再開しました。',
    '地震发生77天后，于2026年10月13日全线恢复通车。'],
  '2025-01-19 Osaka Metro Chuo Line': [
    '2025年1月19日にコスモスクエアから夢洲まで延伸しました。',
    '2025年1月19日从宇宙广场延伸至梦洲。'],
  '2025-04-01 Keisei Matsudo Line': [
    '2025年4月1日の京成電鉄との合併で、新京成線から松戸線に改称しました。',
    '原为新京成线，2025年4月1日运营公司并入京成电铁后改名为松户线。'],
  '2025-04-01 Nankai Semboku Line': [
    '2025年4月1日の南海電鉄との合併で、泉北高速鉄道線から泉北線に改称しました。',
    '原为泉北高速铁道线，2025年4月1日运营公司并入南海电铁后改名为泉北线。'],
  '2025-08-03 Hiroden City Lines': [
    '2025年8月3日に広島駅へ乗り入れる駅前大橋ルートが開業しました。',
    '通往广岛站的站前大桥新线路于2025年8月3日开通。'],
  '2026-03-28 Hiroden City Lines': [
    '2026年3月28日に循環線の運行が始まり、的場町と段原一丁目の両電停が営業を再開しました。',
    '2026年3月28日环线开通，的场町和段原一丁目两站恢复运营。'],
  '2026-04-01 Nankai Main Line': [
    '2026年4月1日、NANKAIに社名を変更した親会社から、新しい南海電気鉄道が鉄道事業を引き継ぎました。',
    '2026年4月1日，新的南海电气铁道公司从更名为NANKAI的母公司接手铁路业务。'],
  '2026-07-01 Oigawa Railway Ikawa Line': [
    '2026年7月1日から座席指定制の観光鉄道として運行しています。',
    '自2026年7月1日起作为实行对号入座的观光铁路运营。'],
  '2027 Jukkoku Pass Cable Car': [
    '2027年夏にスロープカーに置き換わる予定です。',
    '计划于2027年夏改用斜行电梯。'],
  '2028-04-01 Konan Railway Owani Line': [
    '2028年4月1日から運行を休止する予定です。',
    '计划自2028年4月1日起暂停运营。'],
  '2029-04-01 Meitetsu Hiromi Line': [
    '新可児〜御嵩間は2029年4月1日に廃止予定です。',
    '新可儿至御嵩段计划于2029年4月1日废止。'],
  'Heisei Chikuho Railway Ita Line': [
    '2026年3月に地元の協議会がバスへの転換を決めました。廃止日は未定です。',
    '当地协议会于2026年3月决定改用巴士，铁路停运日期未定。'],
};

const buildingText = {
  'Hokkaido Shinkansen': ['新函館北斗〜札幌間の延伸で、開業は2038年度末ごろの見込みです。', '从新函馆北斗延伸至札幌，预计2038财年末前后开通。'],
  'Chuo Shinkansen': ['品川〜名古屋間の超電導リニアで、開業時期は未定です。', '品川至名古屋段采用超导磁悬浮技术，开通日期未定。'],
  'Naniwasuji Line': ['大阪駅とJR難波・南海新今宮の両駅を結ぶ新線で、2031年春に開業予定です。', '连接大阪站与JR难波、南海新今宫两站，计划于2031年春开通。'],
  'Haneda Airport Access Line': ['OpenStreetMapに旧大汐線の経路がないため、2区間に分けて表示しています。東山手ルートは2031年度の開業を目指しています。', '因OpenStreetMap缺少原大汐货运线的走向，本图分两段显示。东山手路线力争于2031财年开通。'],
  'Yurakucho Line extension': ['豊洲から東陽町を経て住吉まで延伸し、2030年代半ばに開業予定です。', '从丰洲经东阳町延伸至住吉，计划于2030年代中期开通。'],
  'Namboku Line extension': ['白金高輪から品川まで延伸し、2030年代半ばに開業予定です。', '从白金高轮延伸至品川，计划于2030年代中期开通。'],
  'Osaka Monorail extension': ['門真市〜瓜生堂間の延伸で、大阪府は2033年度の開業を目指しています。', '从门真市延伸至瓜生堂，大阪府力争于2033财年开通。'],
  'Tama Monorail extension': ['上北台からJR箱根ケ崎駅方面への延伸で、東京都が2025年11月に事業に着手しました。', '从上北台向JR箱根崎站方向延伸，东京都于2025年11月启动项目。'],
  'Okayama tram extension': ['岡山駅前広場へ約100 m延伸し、2026年度末までに運行開始予定です。', '向冈山站前广场延伸约100米，计划于2026财年末前投入运营。'],
};

// Sources are links in the Sources dialog, not markup in a line's plain-text tooltip.
export const notes = [
  ...shinkansen.map(([line, en, ja, zh]) => ({ lines: [line], kind: 'route', source: railwaySource, en, ja, zh })),
  ...changes.map(({ lines, kind, date, source, text }) => {
    const key = `${date} ${lines[0]}`.trim();
    if (!changeText[key]) throw new Error(`Missing translations for ${key}`);
    const [ja, zh, en = text] = changeText[key];
    return { lines, kind, date, source, en, ja, zh };
  }),
  ...buildings.map(({ en: line, note: en, source }) => {
    if (!buildingText[line]) throw new Error(`Missing construction translations for ${line}`);
    const [ja, zh] = buildingText[line];
    return { lines: [line], kind: 'building', source, en, ja, zh };
  }),
];

const names = new Map(lines.map(l => [l.en, l]));
export const isBuilding = line => line.type === 'uc' || !!line.becomes;
export const isRecent = line => !isBuilding(line) && changes.some(c => c.kind === 'opened' && /^202[56]-/.test(c.date) && c.lines.includes(line.en));
export const metresFor = line => line.stats?.length ?? line.length ?? line.pieces?.reduce((total, p) => total + lengthOf(p), 0);

// Pass a lines.mjs entry with its route length (metres) and placesFor stops, or a buildingRoutes entry.
// Construction and existing track can have the same English name (Hokkaido Shinkansen).
export function noteFor(line) {
  const building = isBuilding(line), metres = metresFor(line), km = Number.isFinite(metres) ? (metres / 1000).toFixed(1) : null;
  const parts = [];
  if (building) {
    if (km) parts.push({ en: `${km} km shown.`, ja: `地図上の延長は${km} kmです。`, zh: `本图所示长度为${km}公里。` });
  } else {
    const { take, alsoCalled, services, shares } = line.take ? line : names.get(line.en);
    const companies = [...new Set(take.filter(t => !t.trackOnly).map(t => t.operator.normalize('NFKC')))];
    const en = companies.map(c => operators[c][0]).join(' and '), ja = companies.join('・'), zh = companies.map(c => operators[c][1]).join('、');
    const count = line.stops?.length;
    parts.push(km && count !== undefined ? {
      en: `${en}; ${km} km, ${count} ${count === 1 ? 'station' : 'stations'}.`,
      ja: `${ja}。${km} km、${count}駅。`,
      zh: `${zh}，${km}公里，${count}站。`,
    } : { en: `${en}.`, ja: `${ja}。`, zh: `${zh}。` });
    if (alsoCalled) parts.push({ en: `Also called the ${alsoCalled.en}.`, ja: `別名は${alsoCalled.ja}です。`, zh: `又称${alsoCalled.zh}。` });
    if (services) parts.push({ en: `Other services on this track: ${services.en}.`, ja: `この区間を走る列車：${services.ja}。`, zh: `也使用本线的列车：${services.zh}。` });
    if (shares) parts.push({
      en: `Shared track is drawn under the ${shares.join(' and ')}.`,
      ja: `共用区間は${shares.map(n => names.get(n).ja).join('・')}に表示しています。`,
      zh: `共用路段绘在${shares.map(n => names.get(n).zh).join('、')}上。`,
    });
  }
  parts.push(...notes.filter(n => (n.kind === 'building') === building && n.lines.includes(line.en)));
  return { en: parts.map(p => p.en).join(' '), ja: parts.map(p => p.ja).join(''), zh: parts.map(p => p.zh).join('') };
}
