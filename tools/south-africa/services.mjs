// Reviewed 29 December 2026. Dated operator and government evidence in sources.json decides
// what runs and where it calls. Stops are OpenStreetMap node IDs in timetable order.
// A number is the route relation that supplies candidate track. A list holds reviewed way IDs.
const systems = [
  ['gautrain', 'Gautrain'],
  ['gauteng', 'Metrorail Gauteng'],
  ['western-cape', 'Metrorail Western Cape'],
  ['kwazulu-natal', 'Metrorail KwaZulu-Natal'],
  ['eastern-cape', 'Metrorail Eastern Cape'],
];

// OSM has no route relation for either line. Trains reach Duff's Road via Greenwood Park
// while the direct track via Effingham is closed.
const greenwoodPark = [
  739888168, 31334964, 679039159, 679039152, 1500221245, 61241526, 679031234, 1321574049,
  1321574051, 1321565230, 1321565234, 679031249, 31334057, 147775989, 147776009, 147766835,
  1321571395, 31334022, 147775974, 147775942, 31334023, 31334024, 147775992, 147775939, 31334025,
  147775977, 147775934, 31334026, 147775961, 147775944, 31334027, 129700106, 129700104, 147775955,
  147776008, 31334028, 31334029, 147766826, 147766828, 69784134, 69784124, 43887146, 43887145,
  990167993, 145417411, 31334785, 31334345, 31334067, 147777359, 147777360
];
const bridgeCity = [
  31334003, 31334007, 908126756, 147775990, 908126770, 908126758, 908126759, 908126760, 908126761,
  908126766, 392477935, 392477934, 80224933, 1253282238, 1253282239, 1253282237, 1253282236,
  1253282234, 1253282235, 80224888
];

// [pattern, line, line name, track, stops, evidence when it differs from the system's]
const rows = {
  gautrain: [
    ['gautrain-north-south', 'gautrain-north-south', 'Gautrain · Park – Hatfield', 1021770,
      [30406214, 276987737, 326005871, 9168725824, 5220316770, 5219811919, 326085019, 799418476]],
    ['gautrain-east-west', 'gautrain-east-west', 'Gautrain · Sandton – Rhodesfield', 1694561,
      [326005871, 7046074683, 6983349356]],
    ['gautrain-airport', 'gautrain-airport', 'Gautrain · Sandton – O. R. Tambo Airport', 457029,
      [326005871, 7046074683, 5221585033]],
  ],
  gauteng: [
    ['naledi', 'naledi', 'Johannesburg – Naledi', 1112287,
      [4331573947, 9165523948, 7504052784, 9165523947, 8151881976, 9165976945, 9165976946,
       1499441711, 54994239, 8132680337, 4331465566, 9166544908, 4331499768, 247644664, 9166544906,
       9166544904]],
    ['midway', 'midway', 'Johannesburg – Midway', 1112482,
      [9165861765, 9165523948, 7504052784, 9165523947, 8151881976, 9165976945, 9165976946,
       8175197410, 9165976947, 4331158532, 247646903, 54974737, 247644815, 247644763]],
    ['roodepoort', 'randfontein', 'Langlaagte – Randfontein', 1112483,
      [8151881976, 9165523946, 247644842, 247644575, 247644712, 247644859, 247644643, 247644649,
       243997767, 8192228497], 'gauteng-notice'],
    ['randfontein', 'randfontein', 'Langlaagte – Randfontein', 1112483,
      [8192228497, 247644803, 247644717, 247644702, 247644776]],
    ['germiston', 'germiston', 'Johannesburg – Germiston', 1112480,
      [7124278764, 9165674005, 4332262496, 2806204585]],
    ['kwesine', 'kwesine', 'Germiston – Kwesine', 1112305,
      [247644634, 1488962271, 247644682, 247644740, 783223811, 247644699]],
    ['elandsfontein', 'elandsfontein', 'Pretoria – Elandsfontein', 10671046,
      [5203282660, 8867473407, 247644715, 7821373211, 247644757, 247644758, 247644678, 7798710136,
       9168944951]],
    ['leralla', 'leralla', 'Leralla – Germiston', 10671047,
      [247644742, 247644736, 247644818, 247644678, 7798710136, 9168944952, 247644634]],
    ['mabopane', 'mabopane', 'Pretoria – Mabopane', 1112367,
      [7059609602, 5204363080, 5207229588, 247703154, 247644801, 247644847, 247644853, 247644565,
       7299886395, 7057641130], 'mabopane'],
    ['belle-ombre', 'belle-ombre', 'Belle Ombre – Mabopane', 1112366,
      [247644582, 5207229588, 247703154, 247644801, 247644847, 247644853, 247644565, 7299886395,
       7057641130], 'mabopane'],
    ['rosslyn', 'de-wildt', 'Pretoria – De Wildt', 10649225,
      [7059609602, 5204363080, 5207229588, 247703154, 9169149816, 247644847, 9169165217, 7873444053]],
    ['de-wildt', 'de-wildt', 'Pretoria – De Wildt', 10649225,
      [7873444053, 7168841189, 7168841206, 7168841291]],
    ['saulsville', 'saulsville', 'Pretoria – Saulsville', 1112363,
      [7059609603, 5203428924, 5203421376, 5204363080, 5206184545, 7059609611, 5216580642,
       5217253816, 7059609617, 5217129824]],
    ['koedoespoort', 'koedoespoort', 'Pretoria – Koedoespoort', 1112364,
      [5203242206, 247644761, 247644601, 247644865, 247644719, 247644786, 247644674, 8870208987], 'gauteng-notice'],
    ['hercules', 'hercules', 'Hercules – Koedoespoort', 1112362,
      [5207367928, 8870208987], 'gauteng-notice'],
  ],
  'western-cape': [
    ['southern', 'southern', "Cape Town – Simon's Town", 948941,
      [6629401913, 4265475439, 6661376688, 6627880540, 7388561611, 4280290098, 4279313661,
       4279314060, 4279314105, 6661376695, 7388561610, 4279314231, 614988252, 7388510313,
       7388510311, 614712956, 614712887, 6628609260, 6665216223, 6665216220, 6665216218, 6627880539,
       6665216216, 592431679, 6665216213, 26116708, 4664987350, 4664977386]],
    ['cape-flats', 'cape-flats', 'Cape Town – Retreat via Athlone', 952458,
      [6629401926, 4265475413, 4267071588, 6629401930, 6629401927, 814527264, 814527258, 814853291,
       6628609246, 6628609249, 822138044, 6628609252, 6628609251, 6628609254, 614712887, 6628609260]],
    ['chris-hani', 'chris-hani', 'Cape Town – Chris Hani', 952471,
      [6629401904, 6665216207, 6637164075, 1509127923, 6665216206, 6665216203, 339370354,
       7301429674, 7301446788, 7035268819, 125366195, 125367184, 125367019, 7035268824, 7035268832,
       7035268830, 6637164041], 'western-central'],
    ['nolungile', 'nolungile', 'Cape Town – Nolungile via Pinelands', 1112509,
      [6629401926, 4265475413, 4267071588, 6629401930, 6629401927, 7401035572, 4236721882,
       6665216205, 6665216203, 339370354, 7301429674, 7301446788, 7035268819,
       125366195, 125367184, 125367019]],
    ['kapteinsklip', 'kapteinsklip', 'Cape Town – Kapteinsklip', 952470,
      [6629401926, 4265475413, 4267071588, 6629401930, 6629401927, 7401035572, 4236721882,
       6665216205, 6665216203, 339370354, 7301429674, 7301446788, 7035268819,
       125365367, 125365006, 125365555], 'western-central'],
    ['lavistown', 'lavistown', 'Mutual – Bellville via Lavistown', 952469,
      [6637164044, 1514583879, 6665216203, 56364140, 56332055, 56332050, 56332043, 7334761215,
       1509277928]],
    ['wellington', 'wellington', 'Cape Town – Wellington', 956850,
      [6629401926, 4265475413, 4267071588, 6629401930, 6683214967, 7334141862, 6683214968,
       7332264530, 7334170826, 1509203093, 7334432695, 7334551703, 7346156382, 7378611471,
       6637164061, 6637164058, 6637164056, 6637164052, 6683214976, 6683214972, 129790281, 129791851,
       228578459, 228578978, 228579894]],
    ['strand', 'strand', 'Cape Town – Strand', 13296360,
      [6629401926, 4265475413, 4267071588, 6629401930, 6683214967, 7334141861, 6683214969,
       288681975, 768092874, 1509203108, 34232955, 1646286246, 7346156383, 2776534586, 56214185,
       56213365, 56213353, 33184145, 56372271, 56372315, 128184821, 128185939, 271737065]],
    ['muldersvlei', 'muldersvlei', 'Cape Town – Muldersvlei via Stellenbosch', 956847,
      [6629401926, 4265475413, 4267071588, 6629401930, 6683214967, 7334141861, 6683214969,
       288681975, 768092874, 1509203108, 34232955, 1646286246, 7346156383, 2776534586, 56214185,
       56213365, 56213353, 33184145, 33184105, 33184082, 33085339, 33085350, 33153921, 7393259165]],
    ['monte-vista', 'monte-vista', 'Cape Town – Bellville via Monte Vista', 957035,
      [6629401904, 800593968, 6637164078, 6637181686, 455894227, 4264343021, 6637164072, 6637164071,
       6637164066, 6637164068, 7376091348]],
  ],
  'kwazulu-natal': [
    ['kwamashu', 'kwamashu', 'Berea Road – KwaMashu via Greenwood Park', greenwoodPark,
      [348979100, 7051410153, 348955040, 348954949, 348952787, 348952874, 348952951, 348953277,
       348951203, 1430377454, 348955522], 'kwamashu'],
    ['bridge-city', 'bridge-city', "Duff's Road – Bridge City", bridgeCity,
      [8432394040, 936278144], 'kwamashu'],
    ['south-coast', 'south-coast', 'Durban – Winklespruit', 1112787,
      [7051410153, 348979100, 348979076, 348972119, 348972162, 348957655, 8492999077, 348988952,
       348990471, 348990669, 348990687, 348990757, 348991012, 348968760, 348968950, 348968983,
       348969020, 348969059]],
    ['new-main', 'new-main', 'Durban – Cato Ridge', 1994637,
      [7051410153, 348979100, 348979076, 348972119, 348972162, 348957655, 348989528, 348961955,
       348961831, 348976243, 7968406116, 7306201558, 348960901, 348960595, 348969650, 348962568,
       348962775, 348969897, 348970100, 348970431, 7968406114, 7968406113, 4288715965]],
    ['old-main', 'old-main', 'Durban – Pinetown', 1959553,
      [7051410153, 348979100, 348979076, 348972119, 348972162, 348957655, 9143904175, 348960489,
       348960363, 348960291, 348960219, 348960086, 9143855823, 1583414531, 348959800, 6988710793,
       270845197], 'old-main'],
  ],
  'eastern-cape': [
    ['berlin', 'berlin', 'KuGompo City (East London) – Berlin', 952426,
      [247326273, 247326428, 247326331, 247326032, 247326531, 765870775, 247326117, 247326121,
       356776698, 356772234, 247325948, 247326279, 766144560, 247326295, 247326246, 247326081,
       247326209, 247325966]],
  ],
};

// Track missing from the route relations, checked piece by piece against the same extract.
// Trains that reach Langa via Pinelands cross to the Chris Hani line's track there.
const langaNyanga = [
  138166181, 931023413, 138169732, 138166187, 138166186, 151167648, 790315394, 138169730, 138169737,
  30689015, 791643340, 424577051, 424577048, 26348904, 151171602, 791643335, 435072290,
];
const nyangaPhilippi = [688202113, 688202112, 424559320, 424559382, 424559400];
const connectors = {
  elandsfontein: [537301844, 537301845, 1435680437, 537300914, 542185481, 840261373, 833962222],
  mabopane: [1435651342],
  'chris-hani': [...nyangaPhilippi, 990876817, 430059472, 61350097, 791637465, 430059477, 430059473],
  nolungile: [...langaNyanga, ...nyangaPhilippi],
  kapteinsklip: [...langaNyanga, ...nyangaPhilippi,
    990876817, 430059472, 61350097, 791637465, 430059477, 430059476],
};

// Passenger platform and loop tracks that OpenStreetMap tags as sidings or yard track.
// Every other siding stays unusable, even when a route relation includes it.
const pretoriaWest = [537306094, 542185486, 755846244, 755846259, 1231569956, 1435620386, 1435620394, 1435651342];
export const stationTracks = {
  midway: [875560128],
  randfontein: [61239784],
  elandsfontein: [542185482, 537301844, 1435680437, 537300914, 542185481],
  mabopane: pretoriaWest,
  rosslyn: pretoriaWest,
  saulsville: [537306095, 537307122, 755846259, 1435620386, 1435620394, 1435623350, 1435651342],
  koedoespoort: [542185483, 688736175],
  'new-main': [31334241, 31334243, 31334248, 31334250, 31334253, 31334256, 31334268, 31334272,
    31334676, 31334679, 31334683],
};
// Both Gautrain platforms at Pretoria are dead ends. Trains leave the way they came.
export const reversals = { 'gautrain-north-south': [326085019] };

export const patterns = systems.flatMap(([system]) =>
  rows[system].map(([id, lineId, name, track, stops, evidenceId = system]) => ({
    id, lineId, name, evidenceId, stops, inventoryIds: [system, lineId],
    ...(Array.isArray(track) ? { wayIds: track } : { relationId: track }),
    ...(connectors[id] ? { connectorIds: connectors[id] } : {}),
    operator: system === 'gautrain' ? 'Gautrain' : 'PRASA Metrorail',
    mode: 'commuter', layer: system === 'gautrain' ? 'icr' : 'cr',
  })));

const lines = [...new Map(patterns.map(p => [p.lineId, p])).values()];
const unresolved = [
  ['kariega', 'corridor', 'Gqeberha – Kariega', 'kariega',
    'Three trains a day are reported, but no current timetable or list of stops served was found.'],
  ['crossmoor', 'corridor', 'Durban – Crossmoor (Chatsworth)', 'crossmoor',
    'Trains run on one track beyond Merebank, but no current timetable or list of stops served was found.'],
  ['lenasia', 'corridor', 'Midway – Lenasia', 'lenasia',
    'A limited service resumed in May 2026, but PRASA has published no timetable for it.'],
  ['mitchellstraat', 'stop', 'Mitchellstraat', 'gauteng',
    'The Saulsville timetable lists this stop. OpenStreetMap has no location for it.'],
];
const excluded = [
  ['intercity', 'system', 'Regular public intercity service', 'intercity', 'No regular public intercity train was running.'],
  ['shosholoza-meyl', 'corridor', 'Shosholoza Meyl', 'intercity', 'Not running. PRASA plans a limited return in 2027.'],
  ['reunion-umlazi', 'corridor', 'Reunion – Umlazi', 'umlazi', 'Suspended from 1 December 2026 for embankment repairs. Trains still run Durban – Reunion.'],
  ['umgeni-effingham-duffs-road', 'corridor', "Umgeni – Duff's Road via Effingham", 'kwamashu', 'Closed since the 2022 floods. KwaMashu trains run via Greenwood Park.'],
  ['north-coast', 'corridor', "Duff's Road – Stanger (North Coast Line)", 'kwamashu', "No trains run north of Duff's Road."],
  ['winklespruit-kelso', 'corridor', 'Winklespruit – Kelso', 'durban', 'Closed beyond Winklespruit since the 2022 floods.'],
  ['bluff', 'corridor', 'Durban – Bluff (West Line)', 'durban', 'Not running.'],
  ['koedoespoort-pienaarspoort', 'corridor', 'Koedoespoort – Pienaarspoort', 'gauteng-notice', 'Suspended from 26 November 2026 after storm damage.'],
  ['springs', 'corridor', 'Germiston – Springs', 'gauteng', 'Not running since 2020.'],
  ['daveyton', 'corridor', 'Germiston – Daveyton', 'gauteng', 'Not running since 2020.'],
  ['lawley-vereeniging', 'corridor', 'Lenasia – Vereeniging via Lawley', 'gauteng', 'Not running.'],
  ['kliprivier-vereeniging', 'corridor', 'Germiston – Vereeniging via Kliprivier', 'gauteng', 'Suspended since April 2024.'],
  ['nigel-oberholzer-crown', 'corridor', 'Nigel, Oberholzer, Rayton and Crown branches', 'gauteng', 'No timetable and no report of regular trains since 2020.'],
  ['malmesbury', 'corridor', 'Kraaifontein – Malmesbury', 'western-timetable', 'Named in a timetable heading, but no train is listed.'],
  ['worcester', 'corridor', 'Wellington – Worcester', 'western-timetable', 'No train is listed in the current timetable.'],
];
const row = status => ([id, kind, name, evidenceId, reason]) => ({ id, kind, name, evidenceId, status, reason });

export const inventory = [
  ...systems.map(([id, name]) => ({ id, name, evidenceId: id, kind: 'system', status: 'open' })),
  ...lines.map(({ lineId: id, name, evidenceId }) => ({ id, name, evidenceId, kind: 'corridor', status: 'open' })),
  ...unresolved.map(row('unresolved')),
  ...excluded.map(row('excluded')),
];
