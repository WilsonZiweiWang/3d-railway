// Extensions and suspensions that the sources don't show, up to 22 December 2026, for the notes. Lines that closed are in left-out.mjs;
// changes that the sources have are in notes.mjs. The sources' dates: National Transit Map compiled 23 September 2026 (from agencies'
// timetables of earlier dates), Amtrak Routes updated 12 May 2026. Lines suspended but not formally ended stay on the map, with the
// suspension here.
// en and type: a line of lines.mjs. kind: 'extended' (the source lacks the extension) or 'suspended' (no regular trains now, not formally
// ended). what: one sentence for the note. date: when it happened, as far as the source gives it ('' if it gives none).
export const changes = [
  {
    en: 'Red Line', type: 'stlouis', kind: 'extended', date: '2026-11-30', source: 'https://www.smartcitiesdive.com/news/st-louis-light-rail-extension-red-line/885998/',
    what: { en: 'Extended 5.2 miles to MidAmerica St. Louis Airport in Illinois on 30 November 2026.', zh: '2026年11月30日延伸约8.4公里，至伊利诺伊州的MidAmerica St. Louis Airport。', ja: '2026年11月30日、イリノイ州のMidAmerica St. Louis Airportまで約8.4 km延伸しました。' },
  },
  {
    en: 'Skyway', type: 'jacksonville', kind: 'suspended', date: '2026-10-30', source: 'https://www.actionnewsjax.com/news/local/jta-shuts-down-skyway-earlier-than-planned-over-staffing-issues-no-reopening-date-announced/3JKR5AEACZCT5BOOYU3L6RO6OY/',
    what: { en: 'No trains since the morning of 30 October 2026, when a staff shortage stopped the Skyway a few hours before a pause already planned over budget problems; no date to reopen is set.', zh: '原定因预算问题暂停运营，但在此前数小时，即2026年10月30日上午，已因人手不足提前停运；恢复日期未定。', ja: '予算の問題による運休の予定より数時間早く、2026年10月30日の朝に人員不足で運行を止めました。再開日は決まっていません。' },
  },
  {
    en: 'Capitol Limited', type: 'cr', kind: 'suspended', date: '2024-11-10', source: 'https://media.amtrak.com/2024/09/amtrak-launching-the-floridian-with-daily-service-between-chicago-and-miami/',
    what: { en: 'Since 10 November 2024 Amtrak has combined it with the Silver Star as the Floridian, for a limited time.', zh: '自2024年11月10日起，美铁将其与银星号列车临时合并为佛罗里达人号。', ja: '2024年11月10日から、アムトラックが期間を限ってシルバー・スターと統合し、Floridianとして運行しています。' },
  },
  {
    en: 'Silver Star', type: 'cr', kind: 'suspended', date: '2024-11-10', source: 'https://media.amtrak.com/2024/09/amtrak-launching-the-floridian-with-daily-service-between-chicago-and-miami/',
    what: { en: 'Since 10 November 2024 Amtrak has combined it with the Capitol Limited as the Floridian, for a limited time.', zh: '自2024年11月10日起，美铁将其与首都特快临时合并为佛罗里达人号。', ja: '2024年11月10日から、アムトラックが期間を限ってキャピトル・リミテッドと統合し、Floridianとして運行しています。' },
  },
  {
    en: 'C Line', type: 'denver', kind: 'suspended', date: '', source: 'https://www.rtd-denver.com/service-changes/final-september-2026-service-changes',
    what: { en: 'Not running now; RTD reinstates the C Line for good once the Downtown Rail Reconstruction Project is complete.', zh: '目前停运；RTD将在Downtown Rail Reconstruction Project工程完工后正式恢复C线。', ja: '現在は運休中です。RTDはDowntown Rail Reconstruction Projectの完了後にC線を本格的に復活させます。' },
  },
  {
    en: 'L Line', type: 'denver', kind: 'suspended', date: '', source: 'https://www.rtd-denver.com/service-changes/final-september-2026-service-changes',
    what: { en: 'Suspended until the Downtown Rail Reconstruction Project is complete in 2027.', zh: '停运至Downtown Rail Reconstruction Project工程于2027年完工为止。', ja: 'Downtown Rail Reconstruction Projectが2027年に完了するまで運休します。' },
  },
  {
    en: 'Waterfront Line', type: 'cleveland', kind: 'suspended', date: '2025-12-07', source: 'https://www.riderta.com/riders-alerts/waterfront-line-service-browns-games-only',
    what: { en: 'Since 7 December 2025, and until further notice, it runs only for major events at Huntington Bank Field, during work on Tower City station\'s east portals.', zh: '自2025年12月7日起，因Tower City站东侧隧道口施工，仅在Huntington Bank Field举办大型活动时运行，恢复时间另行通知。', ja: '2025年12月7日から当面の間、Tower City駅の東側坑口の工事のため、Huntington Bank Fieldで大きな催しがあるときだけ運行します。' },
  },
  {
    en: 'Main Street Line', type: 'memphis', kind: 'suspended', date: '2024-08', source: 'https://en.wikipedia.org/wiki/MATA_Trolley',
    what: { en: 'No rail trolleys since August 2024 (temporary rubber-tired trolleys have run along Main Street since June 2025); the return planned for 2026 was postponed in December 2026 with no new date.', zh: '自2024年8月起没有轨道电车运行（2025年6月起由轮胎式仿古电车临时行驶于Main Street）；原定2026年恢复，2026年12月宣布推迟，新日期未定。', ja: '2024年8月から路面電車は走っていません（2025年6月からはMain Streetをゴムタイヤの車両が臨時に走っています）。2026年に予定していた再開は同年12月に延期され、新しい時期は決まっていません。' },
  },
  {
    en: 'Riverfront Loop', type: 'memphis', kind: 'suspended', date: '2014-06', source: 'https://en.wikipedia.org/wiki/MATA_Trolley',
    what: { en: 'No trolleys since June 2014.', zh: '自2014年6月起停运。', ja: '2014年6月から運休しています。' },
  },
  {
    en: 'Madison Avenue Line', type: 'memphis', kind: 'suspended', date: '2014', source: 'https://en.wikipedia.org/wiki/MATA_Trolley',
    what: { en: 'No trolleys since 2014, when electrical fires stopped the service.', zh: '2014年因电气火灾停运至今。', ja: '電気火災のため2014年に運行を止め、以来運休しています。' },
  },
  {
    en: 'AirTrain Newark', type: 'airtrainnewark', kind: 'suspended', date: '2026-09-30', source: 'https://en.wikipedia.org/wiki/AirTrain_Newark',
    what: { en: 'Shuttle buses are to run in its place from 30 September 2026 to 15 January 2027 while its replacement is being built; the new system is due in 2030.', zh: '因建设替代系统，2026年9月30日至2027年1月15日计划由接驳巴士代替运行；新系统预计2030年开通。', ja: '後継の交通システムを建設するため、2026年9月30日から2027年1月15日まではシャトルバスが代行する予定です。新しいシステムは2030年に開業する見込みです。' },
  },
];
