// Reviewed 29 December 2026. Dated operator and government evidence in sources.json decides
// what runs and where it calls. Each stop is [name, OpenStreetMap ID] in timetable order.
// A plain number is a node. A string such as 'w617274280' is a way, used at its centre.
const stops = {
  'maya-palenque-cancun': [
    ['Palenque', 11902342566], ['Boca del Cerro', 12178492495], ['Tenosique', 11486161821],
    ['El Triunfo', 7416265051], ['Candelaria', 12178492496], ['Escárcega', 11486161822],
    ['Carrillo Puerto', 13872325234], ['Edzná', 11486171197], ['San Francisco Campeche', 11496027265],
    ['Tenabo', 11485045711], ['Hecelchakán', 11485636002], ['Calkiní', 11485640090], ['Maxcanú', 11565657728],
    ['Umán', 11485136864], ['Mérida Teya', 12178588286], ['Tixkokob', 11486224998], ['Izamal', 11547268352],
    ['Chichén Itzá', 11551286764], ['Valladolid', 11506578618], ['Nuevo Xcán', 11486225005],
    ['Leona Vicario', 13751131166], ['Cancún Aeropuerto', 29053163],
  ],
  'maya-cancun-chetumal': [
    ['Cancún Aeropuerto', 29053163], ['Puerto Morelos', 12178891675], ['Playa del Carmen', 12178891676],
    ['Tulum', 13872325261], ['Tulum Aeropuerto', 'w1240504327'], ['Felipe Carrillo Puerto', 'w1374275730'],
    ['Limones-Chacchoben', 'w1313270101'], ['Bacalar', 'w1168901165'], ['Chetumal Aeropuerto', 10803291280],
  ],
  // The operator's timetable names only the ends of trains 701 and 704.
  'maya-chetumal-escarcega': [
    ['Chetumal Aeropuerto', 10803291280], ['Nicolás Bravo-Kohunlich', 13534292718], ['Xpujil', 13872325262],
    ['Calakmul', 13537098926], ['Centenario', 13537364610], ['Escárcega', 11486161822],
  ],
  // La Junta is the platform beside the yard. Loreto is the unnamed station at Estación Loreto.
  // Sufragio has no station object, so it stands on the main line at the yard named after it.
  chepe: [
    ['Chihuahua', 'w139844784'], ['Cuauhtémoc', 2628797917], ['La Junta', 'w533840165'],
    ['San Juanito', 3293249602], ['Creel', 'w153592367'], ['Pitorreal', 2628888861],
    ['Divisadero', 'w153595191'], ['Posada', 2292380250], ['San Rafael', 297651385], ['Cuiteco', 2620416828],
    ['Bahuichivo', 2292367269], ['Témoris', 2270046800], ['Loreto', 2753860917], ['El Fuerte', 'w142484080'],
    ['Sufragio', 'w1381507443'], ['Los Mochis', 1883105709],
  ],
  insurgente: [
    ['Zinacantepec', 11175845666], ['Toluca Centro', 11198619290], ['Metepec', 11198619288],
    ['Lerma', 11175845664], ['Santa Fe', 12149286018], ['Vasco de Quiroga', 11065928104],
    ['Observatorio', 13577768234],
  ],
  'felipe-angeles': [
    ['Buenavista', 5049810623], ['Fortuna', 818947499], ['Tlalnepantla', 5049818293], ['San Rafael', 294095418],
    ['Lechería', 5049776836], ['Cueyamil', 'w1299933253'], ['La Loma', 'w1299933252'],
    ['Teyahualco', 'w1299933250'], ['Prados Sur', 'w1273000568'], ['Cajiga', 'w1299933251'],
    ['Xaltocan', 'w1148125784'], ['AIFA', 9606521839],
  ],
  'metro-1': [
    ['Pantitlán', 1155638860], ['Zaragoza', 1155638767], ['Gómez Farías', 1155638839],
    ['Boulevard Puerto Aéreo', 1155638703], ['Balbuena', 1155638721], ['Moctezuma', 5337596026],
    ['San Lázaro', 2266776304], ['Candelaria', 5337579689], ['Merced', 1155680835], ['Pino Suárez', 1155680867],
    ['Isabel la Católica', 1158001819], ['Salto del Agua', 13037068477], ['Balderas', 13037068478],
    ['Cuauhtémoc', 13037068470], ['Insurgentes', 13037068469], ['Sevilla', 13037068467],
    ['Chapultepec', 13037068465], ['Juanacatlán', 13037068457], ['Tacubaya', 13037068449],
    ['Observatorio', 13037068417],
  ],
  'metro-2': [
    ['Cuatro Caminos', 5339519182], ['Panteones', 4027759701], ['Tacuba', 2256109284], ['Cuitláhuac', 7918257963],
    ['Popotla', 2256109290], ['Colegio Militar', 5339543902], ['Normal', 2256109287], ['San Cosme', 61522972],
    ['Revolución', 681429480], ['Hidalgo', 30385189], ['Bellas Artes', 30385186], ['Allende', 30385183],
    ['Zócalo/Tenochtitlan', 5339555634], ['Pino Suárez', 3275515943], ['San Antonio Abad', 30385329],
    ['Chabacano', 2266157787], ['Viaducto', 30385148], ['Xola', 30385145], ['Villa de Cortés', 30385139],
    ['Nativitas', 30385133], ['Portales', 30385126], ['Ermita', 1122529285], ['General Anaya', 30384902],
    ['Tasqueña', 12736529622],
  ],
  'metro-3': [
    ['Indios Verdes', 313769098], ['Deportivo 18 de Marzo', 313769108], ['Potrero', 313771641],
    ['La Raza', 313772719], ['Tlatelolco', 4156725722], ['Guerrero', 12657165713], ['Hidalgo', 313773101],
    ['Juárez', 5335697471], ['Balderas', 5384001040], ['Niños Héroes', 34962457], ['Hospital General', 30595594],
    ['Centro Médico', 5335677420], ['Etiopía/Plaza de la Transparencia', 5335412857], ['Eugenia', 30416353],
    ['División del Norte', 30416347], ['Zapata', 5382561070], ['Coyoacán', 30416240],
    ['Viveros-Derechos Humanos', 30416230], ['Miguel Ángel de Quevedo', 30416214], ['Copilco', 30415755],
    ['Universidad', 2904051777],
  ],
  'metro-4': [
    ['Martín Carrera', 302324984], ['Talismán', 302324994], ['Bondojito', 302324997], ['Consulado', 2160084937],
    ['Canal del Norte', 2160084598], ['Morelos', 2266125610], ['Candelaria', 2266125571],
    ['Fray Servando', 2266125613], ['Jamaica', 2266125668], ['Santa Anita', 2266125605],
  ],
  'metro-5': [
    ['Politécnico', 313766852], ['Instituto del Petróleo', 313766840], ['Autobuses del Norte', 313766839],
    ['La Raza', 313766836], ['Misterios', 13094909311], ['Valle Gómez', 13094909314], ['Consulado', 2160084601],
    ['Eduardo Molina', 302325585], ['Aragón', 302325593], ['Oceanía', 3649534286], ['Terminal Aérea', 313546269],
    ['Hangares', 313547018], ['Pantitlán', 313546934],
  ],
  'metro-6': [
    ['Martín Carrera', 351115049], ['La Villa-Basílica', 351115062], ['Deportivo 18 de Marzo', 364861754],
    ['Lindavista', 351113759], ['Instituto del Petróleo', 351114028], ['Vallejo', 351114867],
    ['Norte 45', 351114820], ['Ferrería/Arena Ciudad de México', 351114805], ['UAM-Azcapotzalco', 351114595],
    ['Tezozómoc', 351114417], ['El Rosario', 13096527206],
  ],
  'metro-7': [
    ['El Rosario', 5062252573], ['Aquiles Serdán', 308564186], ['Camarones', 308564178], ['Refinería', 308562800],
    ['Tacuba', 3649280622], ['San Joaquín', 681448501], ['Polanco', 308561120], ['Auditorio', 308561119],
    ['Constituyentes', 308557541], ['Tacubaya', 308557058], ['San Pedro de los Pinos', 681454741],
    ['San Antonio', 308556308], ['Mixcoac', 308556306], ['Barranca del Muerto', 308554084],
  ],
  'metro-8': [
    ['Garibaldi/Lagunilla', 351916214], ['Bellas Artes', 5339558998], ['San Juan de Letrán', 12785180677],
    ['Salto del Agua', 3649370808], ['Doctores', 555079083], ['Obrera', 555079073], ['Chabacano', 2266157793],
    ['La Viga', 555079051], ['Santa Anita', 2266157778], ['Coyuya', 3649370809], ['Iztacalco', 555065028],
    ['Apatlaco', 555064969], ['Aculco', 555066702], ['Escuadrón 201', 555066276], ['Atlalilco', 555062097],
    ['Iztapalapa', 3692692973], ['Cerro de la Estrella', 554750099], ['UAM-I', 554754754],
    ['Constitución de 1917', 506035217],
  ],
  'metro-9': [
    ['Tacubaya', 3763596306], ['Patriotismo', 2266164095], ['Chilpancingo', 842889550],
    ['Centro Médico', 3179076843], ['Lázaro Cárdenas', 294082204], ['Chabacano', 4523950393],
    ['Jamaica', 294027872], ['Mixiuhca', 13193634225], ['Velódromo', 13092458097], ['Ciudad Deportiva', 294027195],
    ['Puebla', 294027128], ['Pantitlán', 1155521713],
  ],
  'metro-a': [
    ['La Paz', 10109849814], ['Los Reyes', 1149526786], ['Santa Marta', 10107456278], ['Acatitla', 3650571352],
    ['Peñón Viejo', 10110435609], ['Guelatao', 10110458295], ['Tepalcates', 10171433724],
    ['Canal de San Juan', 10167863661], ['Agrícola Oriental', 10110507333], ['Pantitlán', 1155521824],
  ],
  'metro-b': [
    ['Buenavista', 13094174911], ['Guerrero', 13094174909], ['Garibaldi/Lagunilla', 13094174904],
    ['Lagunilla', 13094174902], ['Tepito', 13094163498], ['Morelos', 13094163488], ['San Lázaro', 13092618732],
    ['Ricardo Flores Magón', 13092535121], ['Romero Rubio', 13092535105], ['Oceanía', 13087629075],
    ['Deportivo Oceanía', 13087629090], ['Bosque de Aragón', 13088839319], ['Villa de Aragón', 13088839318],
    ['Nezahualcóyotl', 13088933238], ['Impulsora', 13088933239], ['Río de los Remedios', 13088970141],
    ['Múzquiz', 13088970127], ['Ecatepec', 13088970109], ['Olímpica', 13089027994], ['Plaza Aragón', 13089027986],
    ['Ciudad Azteca', 13089025157],
  ],
  'metro-12': [
    ['Mixcoac', 2081866454], ['Insurgentes Sur', 2081866459], ['Hospital 20 de Noviembre', 12602265880],
    ['Zapata', 12602265874], ['Parque de los Venados', 4262943382], ['Eje Central', 2081866441],
    ['Ermita', 2081866438], ['Mexicaltzingo', 2081866456], ['Atlalilco', 2081866448], ['Culhuacán', 2081866461],
    ['San Andrés Tomatlán', 2663332312], ['Lomas Estrella', 2081866445], ['Calle 11', 2081866446],
    ['Periférico Oriente', 2663332311], ['Tezonco', 8699251898], ['Olivos', 8699251900], ['Nopalera', 11064098033],
    ['Zapotitlán', 12603540628], ['Tlaltenco', 12603540629], ['Tláhuac', 11163805215],
  ],
  'ajolote': [
    ['Tasqueña', 2302007666], ['Las Torres', 30380542], ['Ciudad Jardín', 1130113711], ['La Virgen', 30380511],
    ['Xotepingo', 1130113719], ['Nezahualpilli', 1130113765], ['Registro Federal', 1130113854],
    ['Textitlán', 1130113558], ['El Vergel', 1130113533], ['Estadio Azteca', 13829521244], ['Huipulco', 6572510417],
    ['Xomali', 30383341], ['Periférico', 30380358], ['Tepepan', 30380343], ['La Noria', 30380562],
    ['Huichapan', 3027360342], ['Francisco Goitia', 30380578], ['Xochimilco', 30380589],
  ],
  'gdl-1': [
    ['Auditorio', 9499989123], ['Periférico Norte', 9499989126], ['Dermatológico', 9499989129],
    ['Atemajac', 9499989132], ['División del Norte', 9499989135], ['Ávila Camacho', 9499989138],
    ['Mezquitán', 9499989141], ['Refugio', 9499989144], ['Juárez', 9499989145], ['Mexicaltzingo', 9499989150],
    ['Washington', 9499989153], ['Santa Filomena', 9499989156], ['Unidad Deportiva', 9499989159],
    ['Urdaneta', 9499989160], ['18 de Marzo', 9499989165], ['Isla Raza', 9499989168], ['Patria', 9499989171],
    ['España', 9499989174], ['Santuario Mártires de Cristo Rey', 9499989177], ['Periférico Sur', 9499989180],
  ],
  'gdl-2': [
    ['Juárez', 9593569984], ['Plaza Universidad', 1430300045], ['San Juan de Dios', 340135817],
    ['Belisario Domínguez', 340135816], ['Oblatos', 340135815], ['Cristóbal de Oñate', 340135813],
    ['San Andrés', 340135808], ['San Jacinto', 340135807], ['La Aurora', 340135806], ['Tetlán', 9862784266],
  ],
  'gdl-3': [
    ['Arcos de Zapopan', 9485209444], ['Periférico Belenes', 9485209436], ['Mercado del Mar', 9485209432],
    ['Zapopan Centro', 9485209429], ['Plaza Patria', 9485209424], ['Circunvalación Country', 9485209420],
    ['Ávila Camacho', 9485209418], ['La Normal', 9485144112], ['Santuario', 9485144092],
    ['Guadalajara Centro', 9485144091], ['Independencia', 9485209473], ['Plaza de la Bandera', 9485209479],
    ['CUCEI', 9485209497], ['Revolución', 9485209487], ['Río Nilo', 9485209470], ['Tlaquepaque Centro', 9485209456],
    ['Lázaro Cárdenas', 8743369016], ['Central de Autobuses', 8743227419],
  ],
  'gdl-4': [
    ['Las Juntas', 12699030494], ['Jalisco 200 Años', 12699043507], ['Real del Valle', 12699043509],
    ['Concepción del Valle', 12699043504], ['El Cuervo', 12699030496], ['Lomas del Sur', 12699030498],
    ['CUTlajo', 12699030500], ['Tlajomulco Centro', 12699043502],
  ],
  'mty-1': [
    ['Talleres', 1041993397], ['San Bernabé', 308520693], ['Unidad Modelo', 308520692], ['Aztlán', 308520684],
    ['Penitenciaría', 308520675], ['Alfonso Reyes', 308520674], ['Mitras', 308520673], ['Simón Bolívar', 308520671],
    ['Hospital', 308520670], ['Edison', 308520653], ['Central', 308516817], ['Cuauhtémoc', 7265559428],
    ['Del Golfo', 308516813], ['Félix U. Gómez', 3788005136], ['Arena Monterrey', 308521309],
    ['Y Griega', 308521303], ['Eloy Cavazos', 308521293], ['Lerdo de Tejada', 308521285], ['Exposición', 308521283],
  ],
  'mty-2': [
    ['General I. Zaragoza', 1041599589], ['Padre Mier', 1041599598], ['Fundadores', 1041599626],
    ['Alameda', 1041599630], ['Cuauhtémoc', 13920128156], ['General Anaya', 13920182199], ['Regina', 1041637024],
    ['Niños Héroes', 1041636969], ['Universidad', 1041637116], ['Anáhuac', 1041636956], ['San Nicolás', 1041637014],
    ['Santiago Tapia', 1041637107], ['Sendero', 1041636979],
  ],
  'mty-3': [
    ['General I. Zaragoza', 1041599589], ['Santa Lucía', 5108553595], ['Colonia Obrera', 3788005135],
    ['Félix U. Gómez', 4366974200], ['Metalúrgicos', 3788005137], ['Moderna', 3788005139],
    ['Ruiz Cortines', 4366974201], ['Los Ángeles', 3786396125], ['Hospital Metropolitano', 3788005141],
  ],
  'suburbano': [
    ['Buenavista', 5049810623], ['Fortuna', 818947499], ['Tlalnepantla', 5049818293], ['San Rafael', 294095418],
    ['Lechería', 5049776836], ['Tultitlán', 5051987478], ['Cuautitlán', 5049776834],
  ],
};
// Stops placed on the drawn track, because OpenStreetMap maps the yard and not the station.
export const onTrack = new Set(['w1381507443']);

const systems = {
  maya: ['Tren Maya', 'icr', 'intercity', 'Tren Maya'],
  chepe: ['Chepe Regional', 'icr', 'intercity', 'Ferromex'],
  insurgente: ['El Insurgente', 'cr', 'regional', 'Tren El Insurgente'],
  suburbano: ['Tren Suburbano', 'cr', 'commuter', 'Ferrocarriles Suburbanos'],
  'felipe-angeles': ['Tren Felipe Ángeles', 'cr', 'commuter', 'Tren Felipe Ángeles'],
  metro: ['Mexico City Metro', 'metro', 'metro', 'Sistema de Transporte Colectivo'],
  ajolote: ['Tren Ligero El Ajolote', 'ajolote', 'light_rail', 'Servicio de Transportes Eléctricos'],
  gdl: ['Mi Tren', 'gdl', 'light_rail', 'SITEUR'],
  mty: ['Metrorrey', 'mty', 'metro', 'Metrorrey'],
};

const ends = id => stops[id][0][0] + ' – ' + stops[id].at(-1)[0];
export const patterns = Object.keys(stops).map(id => {
  const system = Object.hasOwn(systems, id) ? id : id.split('-')[0];
  const [title, layer, mode, operator] = systems[system];
  const label = ['metro', 'gdl', 'mty'].includes(system) ? 'Line ' + id.split('-')[1].toUpperCase() : title;
  return { id, lineId: id, name: label + ' · ' + ends(id), system, layer, mode, operator,
    evidenceId: system, inventoryIds: [system + '-system', id], stops: stops[id] };
});

// Rough expected lengths, to catch a path on the wrong track. Quoted lengths often include track past the terminals.
export const expectedKm = {
  'maya-palenque-cancun': 890, 'maya-cancun-chetumal': 375, 'maya-chetumal-escarcega': 287, chepe: 653,
  insurgente: 57, suburbano: 26, 'felipe-angeles': 41, ajolote: 12.8,
  'metro-1': 16.7, 'metro-2': 20.7, 'metro-3': 21.3, 'metro-4': 9.4, 'metro-5': 14.4, 'metro-6': 11.4,
  'metro-7': 17, 'metro-8': 17.7, 'metro-9': 13, 'metro-a': 14.9, 'metro-b': 20.3, 'metro-12': 24.1,
  'gdl-1': 16.5, 'gdl-2': 8.7, 'gdl-3': 21, 'gdl-4': 20, 'mty-1': 18.8, 'mty-2': 13.7, 'mty-3': 7.5,
};

const suspended = 'Passenger trains were suspended and no restart was confirmed on 28 December 2026.';
const excluded = [
  ['fit-z', 'Interoceanic Line Z (Coatzacoalcos – Salina Cruz)', 'fit', suspended],
  ['fit-fa', 'Interoceanic Line FA (Coatzacoalcos – Palenque)', 'fit', suspended],
  ['fit-k', 'Interoceanic Line K (Ixtepec – Tonalá)', 'fit', suspended],
  ['tehuanito', 'Tehuanito', 'fit', suspended],
  ['chepe-express', 'Chepe Express', 'chepe', 'Tourist train.'],
  ['tequila', 'Guadalajara – Tequila', 'census', 'Tourist trains.'],
  ['tijuana-tecate', 'Tijuana – Tecate', 'tecate', 'Tourist train.'],
  ['puebla-cholula', 'Puebla – Cholula', 'census', 'Closed in 2021.'],
  ['mty-4-6', 'Metrorrey Lines 4 and 6', 'mty', 'Test trips only when checked.'],
  ['metro-12-extension', 'Metro Line 12, Mixcoac – Observatorio', 'metro', 'Under construction.'],
  ['aifa-pachuca', 'AIFA – Pachuca', 'census', 'Under construction.'],
];
export const inventory = [
  ...Object.entries(systems).map(([id, [name]]) => ({ id: id + '-system', kind: 'system', name, status: 'open', evidenceId: id })),
  ...patterns.map(({ id, name, evidenceId }) => ({ id, kind: 'corridor', name, status: 'open', evidenceId })),
  ...excluded.map(([id, name, evidenceId, reason]) => ({ id, kind: 'corridor', name, status: 'excluded', evidenceId, reason })),
];

// Two terminals stand on track that OpenStreetMap tags as yard or siding. All other yards stay unusable.
const platform = 'Terminal platform track reviewed in services.mjs';
export const rules = { stopToleranceMetres: 150, exceptions: {
  chepe: { evidence: platform, allowWayIds: [47977323] },
  'metro-2': { evidence: platform, allowWayIds: [1375582336, 1418714973] },
} };
