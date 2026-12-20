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
