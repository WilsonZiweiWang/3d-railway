// The approved release list: 22 main intercity corridors.
// evidence is the timetable of a recurring public train on the corridor, with the date
// for which its calls were read.
// trace names one selected service and its anchor stops, as OpenStreetMap node IDs
// in the direction of travel. The compiler gives credit only if that service's
// matched track passes them in order. A row without a trace states its gap.
// borderGaps names the only places where a corridor may leave Russia and return.
const row = (id, number, date, url, trace, gap) => ({ id, number, evidence: { date, url }, trace, gap });
const via = (serviceId, ...stops) => ({ serviceId, stops: stops.map(String) });

export const corridors = [
  row('moscow-saint-petersburg', '741У «Аврора»', '2026-12-29',
    'https://www.tutu.ru/poezda/view_d.php?np=71866e',
    via('17401662', 1987671301, 359364500, 1987608516, 2367272083)),
  row('moscow-nizhny-novgorod', '702М «Буревестник»', '2026-12-29',
    'https://www.tutu.ru/poezda/view_d.php?np=9fa374',
    via('17339609', 2016683788, 11260326403, 11232496236)),
  row('moscow-voronezh', '025Я «Воронеж»', '2026-12-29',
    'https://www.tutu.ru/poezda/view_d.php?np=d3cc8c57',
    via('2294487', 10675026534, 10611308251, 2779844896)),
  row('moscow-bryansk', '085Щ Москва – Новозыбков', '2026-12-29',
    'https://www.tutu.ru/poezda/view_d.php?np=64b077',
    via('1757300', 1165052420, 11450063018, 2036749085)),
  // 266Э does not call at Likhaya. Train 158С calls there and gives the same distances for
  // the stations they share, so both use this line. Both tables are in sources.json.
  row('moscow-rostov', '266Э Новороссийск – Москва', '2026-12-29',
    'https://www.tutu.ru/poezda/view_d.php?np=c23101',
    via('17765869', 2012751848, 3820802355, 11335990714, 1940177031, 2023211061)),
  row('moscow-yaroslavl', '015Я Архангельск – Москва', '2026-12-29',
    'https://www.tutu.ru/poezda/view_d.php?np=81b37ae1',
    via('11758128', 235792497, 2016526778, 2016683785)),
  row('moscow-kazan', '002Й «Премиум»', '2026-12-29',
    'https://www.tutu.ru/poezda/view_d.php?np=42575895',
    via('15814678', 2023211057, 4530649171, 10676704965, 4795178521)),
  row('saint-petersburg-belgorod', '030У', '2026-12-29',
    'https://www.tutu.ru/poezda/view_d.php?np=6d573d',
    via('17338632', 4682066605, 2012561266, 11293872143, 1987608521, 5675658505)),
  row('vladivostok-sovetskaya-gavan', '351Э', '2026-12-29',
    'https://www.tutu.ru/poezda/view_d.php?np=4472c8',
    via('2323848', 2013008114, 8985667568, 12901977109, 13411453297, 12901951718)),
  row('moscow-chelyabinsk', '013У «Южный Урал»', '2026-12-29',
    'https://www.tutu.ru/poezda/view_d.php?np=8e2f2264',
    via('17714601', 1198586923, 5484216079, 904558174, 2808965655, 2023211057)),
  row('khabarovsk-neryungri', '325Э', '2026-12-29',
    'https://www.tutu.ru/poezda/view_d.php?np=4915a7',
    via('composed-khabarovsk-neryungri', 1626816467, 2128031553, 3257067926, 3257814472, 8985689250)),
  row('grozny-volgograd', '301С/302С', '2026-12-31',
    'https://www.tutu.ru/poezda/view_d.php?np=d1e1d5',
    via('17560631', 2012751800, 2011442753, 2013008122, 11513872444)),
  row('vorkuta-labytnangi', '353Я', '2026-12-29',
    'https://www.tutu.ru/poezda/view_d.php?np=74368a',
    via('18539076', 12092428149, 5222962294, 12101498492, 12490656284)),
  row('moscow-adler', '102М', '2026-12-29',
    'https://www.tutu.ru/poezda/view_d.php?np=f34ae97d',
    via('17601612', 2805528583, 2012751845, 279731481, 6418280614, 6439674064)),
  row('moscow-makhachkala', '085В Москва – Дербент', '2026-12-29',
    'https://www.tutu.ru/poezda/view_d.php?np=23074b',
    // Approved by the owner on 29 December 2026 for this corridor only. The train crosses
    // Kazakhstan between Kaysatskaya and Elton, then between Elton and Verkhny Baskunchak.
    { ...via('17557654', 10675026534, 910859640, 2013008122, 893916312), borderGaps: [['11879416926','2334371567'],['2334371567','2333218188']] }),
  row('samara-adler', '337Й/338С', '2026-12-31',
    'https://www.tutu.ru/poezda/view_d.php?np=0cb5dc97',
    via('17633460', 904558174, 7294182672, 2012751845, 279731481, 6418280614, 6439674064)),
  row('kazan-adler', '385Г', '2027-01-01',
    'https://www.tutu.ru/poezda/view_d.php?np=3d18f3',
    via('composed-kazan-adler', 276763329, 1197121947, 11232478292, 2012751845, 10671708316, 6418280614, 6439674064)),
  row('samara-novy-urengoy', '144Й/143Е', '2026-12-29',
    'https://www.tutu.ru/poezda/view_d.php?np=90e56b',
    via('composed-samara-novy-urengoy', 904558141, 11837070062, 5472336530, 3219871815, 2012378563, 12038146593, 12327440780)),
  row('moscow-vladivostok', '002Э «Россия»', '2026-12-29',
    'https://www.tutu.ru/poezda/view_d.php?np=77d5d351',
    via('17275074', 2016683785, 3267387496, 2005072357, 3747172932, 8985689250, 3204162814)),
  row('moscow-murmansk', '015А/016А «Арктика»', '2026-12-29',
    'https://www.tutu.ru/poezda/view_d.php?np=11aa0eda',
    via('1186671', 11432212903, 4496885589, 9874524366, 2367272083)),
  row('moscow-labytnangi', '022Я/021Н «Полярная стрела»', '2026-12-29',
    'https://www.tutu.ru/poezda/view_d.php?np=ffb85bf9',
    via('18533603', 2016683785, 8010056290, 11576108502, 11950841303, 12101498492, 12490656284)),
  row('saint-petersburg-adler', '035А «Северная Пальмира»', '2026-12-29',
    'https://www.tutu.ru/poezda/view_d.php?np=63a5ae',
    via('17338862', 7320343269, 290720980, 7320343263, 2012751848, 1987608521, 5675658505)),
];
