// Reviewed 31 December 2026. Dated operator, government and news evidence in sources.json decides
// what runs and where it calls. Each stop is [name, OpenStreetMap node] in timetable order.
const stops = {
  'mar-del-plata': [
    ['Plaza Constitución', 1863527792], ['Coronel Brandsen', 5227462919], ['Chascomús', 1550012292],
    ['Lezama', 1123371069], ['Castelli', 2334780619], ['Sevigné', 2334782517], ['Dolores', 5231887459],
    ['General Guido', 2334799558], ['Maipú', 2334811402], ['Las Armas', 2334813489], ['General Pirán', 493861770],
    ['Coronel Vidal', 493861617], ['Vivoratá', 1280179413], ['Mar del Plata', 314637765],
  ],
  'rosario': [
    ['Retiro', 9965183163], ['Campana', 1642435709], ['Zárate', 1447906364], ['Lima', 9175820217],
    ['Baradero', 679318531], ['San Pedro', 679459296], ['Gobernador Castro', 10734036123], ['Ramallo', 679461614],
    ['San Nicolás', 679464347], ['Empalme Villa Constitución', 2118570118], ['Arroyo Seco', 9095933979],
    ['Rosario Sur', 1597587267], ['Rosario Norte', 1600085002],
  ],
  'junin': [
    ['Retiro', 9965183163], ['Sáenz Peña', 1534667821], ['José C. Paz', 292671019], ['Pilar', 2812226630],
    ['Manzanares', 2848475749], ['Doctor Domingo Cabred', 2848475766], ['Cortines', 14114062402],
    ['Mercedes', 6816588524], ['Franklin', 2848477550], ['General Rivas', 2848477568], ['Castilla', 2848477567],
    ['Rawson', 2848477559], ['Cucha Cucha', 14114005000], ['Chacabuco', 2730402044], ['O\'Higgins', 6816588523],
    ['Junín', 5118503929],
  ],
  'bragado': [
    ['Once', 3448045794], ['Haedo', 2782314245], ['Luján', 2791297651],
    ['Mercedes', 493814536], ['Suipacha', 5052547723], ['Chivilcoy Sud', 778657300],
    ['Andrés Vaccarezza', 6760957363], ['Mechita', 6649009751], ['Bragado', 1089444371],
  ],
  'patagonico': [
    ['Viedma', 9125016636], ['San Antonio Oeste', 1300557113], ['Valcheta', 9128447235],
    ['Ministro Ramos Mexía', 9131008881], ['Sierra Colorada', 9130992503], ['Los Menucos', 9130992472],
    ['Maquinchao', 9134017701], ['Ingeniero Jacobacci', 9134017640], ['Clemente Onelli', 9136674278],
    ['Comallo', 9136674263], ['Pilcaniyeu', 9136674248], ['San Carlos de Bariloche', 9136661292],
  ],
  'expreso-rionegrino': [
    ['Ingeniero Jacobacci', 9134017640], ['Clemente Onelli', 9136674278], ['Comallo', 9136674263],
    ['Pilcaniyeu', 9136674248], ['Perito Moreno', 9139305180], ['Ñirihuau', 9139318444],
    ['San Carlos de Bariloche', 9136661292],
  ],
  'roca-la-plata': [
    ['Plaza Constitución', 1957896659], ['Darío Santillán y Maximiliano Kosteki', 316735667], ['Sarandí', 244466134],
    ['Villa Domínico', 1536597678], ['Wilde', 1537323266], ['Bernal', 1592710427], ['Quilmes', 5658959222],
    ['Ezpeleta', 959465348], ['Berazategui', 244466243], ['Plátanos', 244466253],
    ['Guillermo Enrique Hudson', 1538000463], ['Pereyra', 244466442], ['Villa Elisa', 244466451],
    ['City Bell', 624592654], ['Manuel B. Gonnet', 5225077081], ['Ringuelet', 244466479], ['Tolosa', 2792663733],
    ['La Plata', 3283271766],
  ],
  'roca-ezeiza': [
    ['Plaza Constitución', 1957896655], ['Darío Santillán y Maximiliano Kosteki', 2859202745], ['Gerli', 2791366345],
    ['Lanús', 1540224922], ['Remedios de Escalada', 1720061200], ['Banfield', 1720061197],
    ['Lomas de Zamora', 2309319391], ['Temperley', 1547776391], ['Turdera', 2792763696], ['Llavallol', 2792763711],
    ['Luis Guillón', 2792763728], ['Monte Grande', 2541232617], ['El Jagüel', 3372721740], ['Ezeiza', 244469121],
  ],
  'roca-canuelas': [
    ['Ezeiza', 1544129249], ['Hospital Ezeiza', 13114450589], ['Unión Ferroviaria', 1544145677],
    ['Tristán Suárez', 1360336543], ['Carlos Spegazzini', 5182675648], ['Máximo Paz', 5182675649],
    ['Vicente Casares', 3657131454], ['Alejandro Petión', 2410321415], ['Kloosterman', 3112102436],
    ['Ricardo Levene', 2822034785], ['Hospital Cuenca Alta', 11200942736], ['Cañuelas', 773923624],
  ],
  'roca-korn': [
    ['Plaza Constitución', 1957896653], ['Darío Santillán y Maximiliano Kosteki', 2859202745], ['Gerli', 2791366345],
    ['Lanús', 1540224922], ['Remedios de Escalada', 1720061200], ['Banfield', 1720061197],
    ['Lomas de Zamora', 2309319391], ['Temperley', 1720061141], ['Adrogué', 2792763721], ['Burzaco', 2894529432],
    ['Longchamps', 2894529437], ['Glew', 2894529433], ['Guernica', 2792763754], ['Alejandro Korn', 1080478825],
  ],
  'roca-temperley': [
    ['Plaza Constitución', 1978954041], ['Darío Santillán y Maximiliano Kosteki', 316735667], ['Gerli', 2791366345],
    ['Lanús', 2859206279], ['Remedios de Escalada', 1720061200], ['Banfield', 3406190813],
    ['Lomas de Zamora', 1720061169], ['Temperley', 5151035076], ['José Mármol', 2704746866],
    ['Rafael Calzada', 1537319900], ['Claypole', 5217324378], ['Ingeniero Dante Ardigó', 2703175984],
    ['Florencio Varela', 2720617134], ['Estanislao S. Zeballos', 3468273619], ['Bosques', 2840969320],
    ['Santa Sofía', 2840974745], ['Juan María Gutiérrez', 1557562644],
  ],
  'roca-quilmes': [
    ['Plaza Constitución', 1957896659], ['Darío Santillán y Maximiliano Kosteki', 316735667], ['Sarandí', 244466134],
    ['Villa Domínico', 1536597678], ['Wilde', 1537323266], ['Bernal', 1592710427], ['Quilmes', 5658959222],
    ['Ezpeleta', 959465348], ['Berazategui', 244466243], ['Villa España', 2724164366], ['Ranelagh', 2724164364],
    ['Sourigues', 2724164365], ['Bosques', 2659641533],
  ],
  'roca-haedo': [
    ['Temperley', 4076169426], ['Hospital Español', 2759531400], ['Santa Catalina', 2768483968],
    ['Juan XXIII', 2768483712], ['Kilómetro 34', 2768483753], ['Intendente Pedro P. Turner', 2768483636],
    ['Agustín De Elía', 298866433], ['La Tablada', 298866219], ['San Justo', 310389129],
    ['Ingeniero S. Brian', 310389207], ['Haedo', 298862765],
  ],
  'roca-monte': [
    ['Cañuelas', 773923624], ['La Noria', 1249291587], ['Abbott', 1169160984], ['Monte', 1103108828],
  ],
  'roca-chascomus': [
    ['Alejandro Korn', 6026404111], ['Domselaar', 6846066744], ['Coronel Brandsen', 5227462919],
    ['Jeppener', 2792663854], ['Altamirano', 5240014895], ['Gándara', 2334772340], ['Chascomús', 1550012292],
  ],
  'roca-universitario': [
    ['La Plata', 651949811], ['Arquitectura', 651949825], ['Informática', 651951747], ['Medicina', 2201627467],
    ['Periodismo', 2201627469], ['Diagonal 73', 670133100], ['Policlínico', 670132651], ['Avenida 7', 11195056261],
    ['Circunvalación', 11195056264], ['Meridiano V', 11195056266], ['Hospital San Juan de Dios', 11195056268],
  ],
  'sarmiento-moreno': [
    ['Once', 2426972563], ['Caballito', 4395753104], ['Flores', 239629296], ['Floresta', 256021435],
    ['Villa Luro', 1531591243], ['Liniers', 4241980347], ['Ciudadela', 3456036692], ['Ramos Mejía', 1529630806],
    ['Haedo', 2327822703], ['Morón', 3456076997], ['Castelar', 4395753106], ['Ituzaingó', 1531557832],
    ['San Antonio de Padua', 1531558372], ['Merlo', 4395479482], ['Paso del Rey', 477855656], ['Moreno', 1547368202],
  ],
  'sarmiento-mercedes': [
    ['Moreno', 3456062992], ['La Reja', 627621120], ['Francisco Álvarez', 627632586],
    ['Ingeniero Pablo Marín', 627632591], ['Las Malvinas', 627646516], ['General Rodríguez', 627646511],
    ['La Fraternidad', 2666638013], ['Lezica y Torrezuri', 627668829], ['Universidad de Luján', 622255336],
    ['Luján', 2791297651], ['Jáuregui', 627668825], ['Olivera', 627668824], ['Gowland', 627668821],
    ['Mercedes', 493814536],
  ],
  'sarmiento-las-heras': [
    ['Merlo', 4395479483], ['Kilómetro 34,5', 1811938394], ['Agustín Ferrari', 1825436283],
    ['Mariano Acosta', 2052774538], ['Maquinista Ricardo Cal', 10236660823], ['Marcos Paz', 1511337884],
    ['Zamudio', 1586988906], ['General Hornos', 1510262341], ['General Las Heras', 5015840338],
  ],
  'mitre-tigre': [
    ['Retiro', 11040400448], ['Lisandro de la Torre', 6802197550], ['Belgrano C', 6463425691], ['Núñez', 2809271056],
    ['Rivadavia', 3338709509], ['Vicente López', 2809271037], ['Olivos', 2809271021], ['La Lucila', 2809271009],
    ['Martínez', 2809270698], ['Acassuso', 2809270690], ['San Isidro', 3651119570], ['Beccar', 2809270670],
    ['Victoria', 2809270647], ['Virreyes', 2809270635], ['San Fernando', 3338725240], ['Carupá', 2809270617],
    ['Tigre', 31065589],
  ],
  'mitre-suarez': [
    ['Retiro', 11040400455], ['3 de Febrero', 1547493461], ['Ministro Carranza', 5085051563],
    ['Colegiales', 84556661], ['Belgrano R', 2151813707], ['Drago', 2151637401], ['General Urquiza', 2151623658],
    ['Pueyrredón', 2151543858], ['Miguelete', 337348457], ['San Martín', 337382505], ['San Andrés', 288609359],
    ['Malaver', 337382517], ['Villa Ballester', 337386105], ['Chilavert', 337386114], ['José León Suárez', 337634915],
  ],
  'mitre-mitre': [
    ['Retiro', 11040400452], ['3 de Febrero', 1547493461], ['Ministro Carranza', 5085051563],
    ['Belgrano R', 2151813707], ['Coghlan', 2151667404], ['Saavedra', 2177794158], ['Juan B. Justo', 2177794157],
    ['Florida', 2151783760], ['Cetrángolo', 2151791828], ['Bartolomé Mitre', 2151797201],
  ],
  'mitre-zarate': [
    ['Villa Ballester', 1576181005], ['Bancalari', 337634942], ['General Pacheco', 337634957],
    ['Benavídez', 3725346738], ['Ingeniero Maschwitz', 3725354736], ['Escobar', 3651278216], ['Río Luján', 337635132],
    ['Ingeniero Otamendi', 935740438], ['Campana', 1642435709], ['Kilómetro 83', 935740671], ['Zárate', 1447906364],
  ],
  'mitre-cardales': [
    ['Victoria', 300749657], ['Doctor Albert Schweitzer', 2848475762], ['El Talar', 300749691],
    ['López Camelo', 477961728], ['Garín', 477963132], ['Maquinista Savio', 477975553], ['Matheu', 477971688],
    ['Zelaya', 8674776006], ['Los Cardales', 1705220122],
  ],
  'san-martin': [
    ['Retiro', 5072732884], ['Palermo', 2152526181], ['Villa Crespo', 2152517704], ['La Paternal', 2152507928],
    ['Villa del Parque', 256249010], ['Devoto', 1534661450], ['Sáenz Peña', 1534667821],
    ['Santos Lugares', 3340044195], ['Caseros', 316442424], ['El Palomar', 316491662], ['Hurlingham', 790628772],
    ['William Morris', 244472245], ['Bella Vista', 292713935], ['Muñiz', 292642693], ['San Miguel', 3125179641],
    ['José C. Paz', 292671019], ['Sol y Verde', 2132883476], ['Presidente Derqui', 2132376509],
    ['Villa Astolfi', 244472275], ['Pilar', 2812226630], ['Manzanares', 2848475749],
    ['Doctor Domingo Cabred', 2848475766],
  ],
  'belgrano-sur-catan': [
    ['Doctor Antonio Sáenz', 7023033965], ['Villa Soldati', 235308234], ['Presidente Illia', 235308236],
    ['Villa Lugano', 244374463], ['Villa Madero', 1368174205], ['Marinos del Fournier', 244470114],
    ['Tapiales', 835203708], ['Ingeniero Castello', 488316855], ['Querandí', 1368174203], ['Laferrere', 489738718],
    ['María Eva Duarte', 2329963734], ['Independencia', 1556198961], ['González Catán', 489741236],
  ],
  'belgrano-sur-marinos': [
    ['Tapiales', 3458396960], ['Aldo Bonzi', 310389636], ['María Sánchez de Mendeville', 5134356305],
    ['José Ingenieros', 298904754], ['Justo Villegas', 310390010], ['Isidro Casanova', 310390212],
    ['Rafael Castillo', 310390329], ['Merlo Gómez', 1393206790], ['Libertad', 310390714],
    ['Marinos del Crucero General Belgrano', 4372630808],
  ],
  'belgrano-sur-lozano': [
    ['González Catán', 3464735595], ['20 de Junio', 7021066846], ['Marcos Paz', 7472509429], ['Villars', 10609223803],
    ['Lozano', 11237404416],
  ],
  'belgrano-norte': [
    ['Retiro', 4218379554], ['Saldías', 11553116505], ['Ciudad Universitaria', 5676857702],
    ['Aristóbulo del Valle', 2796206432], ['Manuel Padilla', 2796206433], ['Florida', 2796379111],
    ['Munro', 2796379112], ['Carapachay', 2798173845], ['Villa Adelina', 2798173876],
    ['Boulogne Sur Mer', 7901443604], ['Vicealmirante Montes', 250419071], ['Don Torcuato', 250419066],
    ['Adolfo Sourdeaux', 337444873], ['Villa de Mayo', 337444908], ['Los Polvorines', 1534529969],
    ['Pablo Nogués', 337444927], ['Grand Bourg', 337444935], ['Tierras Altas', 250418499],
    ['Tortuguitas', 7795885869], ['Manuel Alberti', 250420087], ['Del Viso', 250420083],
    ['Cecilia Grierson', 4085157636], ['Villa Rosa', 307328660],
  ],
  'urquiza': [
    ['Federico Lacroze', 1570058058], ['José Artigas', 1570043929], ['Pedro Arata', 1570043965],
    ['Francisco Beiró', 567929672], ['El Libertador', 2349935085], ['Antonio Devoto', 279685907],
    ['Coronel Lynch', 2703120296], ['Fernández Moreno', 2703090241], ['Lourdes', 4875379069],
    ['Tropezón', 2703090309], ['José María Bosch', 2693221085], ['Martín Coronado', 2690231519],
    ['Pablo Podestá', 2690231528], ['Jorge Newbery', 2687468270], ['Rubén Darío', 2687468344],
    ['Ejército de los Andes', 1533321301], ['Juan B. de La Salle', 1532790433], ['Sargento Barrufaldi', 1533313617],
    ['Capitán Lozano', 2672113856], ['Teniente Agneta', 1533316696], ['Campo de Mayo', 1533317637],
    ['Sargento Cabral', 3238748434], ['General Lemos', 3238748420],
  ],
  'costa': [
    ['Avenida Maipú', 256023519], ['Borges', 925962341], ['Libertador', 5122945456], ['Juan Anchorena', 1432924995],
    ['Las Barrancas', 2189091110], ['San Isidro R', 108267209], ['Punta Chica', 108260652],
    ['Marina Nueva', 1432949529], ['San Fernando R', 1432949475], ['Canal San Fernando', 1432949504],
    ['Delta', 3651107373],
  ],
  'chaco-metropolitano': [
    ['Puerto Tirol', 12743718760], ['Los Aromos', 1227302312], ['Aborigen', 3394408793], ['Anunciación', 3303417219],
    ['Cacuí', 9168763584], ['Sarmiento', 3394350322], ['Güemes', 3394356003], ['Sierras de Córdoba', 11019050479],
    ['Fotheringham', 9168763585], ['Hernandarias', 1241518857], ['Belgrano', 11019050480], ['Alberdi', 1191929295],
    ['San Martín', 11019050481], ['Resistencia', 9168769363],
  ],
  'chaco-los-amores': [
    ['Los Amores', 11019005753], ['La Sabana', 11019005751], ['Charadai', 9173790830],
    ['Desvío Kilómetro 474', 1289027591], ['Tapenagá', 9173790846], ['Cote Lai', 9173790858],
    ['General Obligado', 9173790862], ['Desvío Kilómetro 519', 9173790875], ['Desvío Kilómetro 523', 9173790876],
    ['Fortín Cardozo', 9173790890], ['General Donovan', 9173790916], ['Cacuí', 9170907218],
  ],
  'chaco-chorotis': [
    ['Presidencia Roque Sáenz Peña', 9163477729], ['Napenay', 9163605375], ['Avia Terai', 9163577009],
    ['Tierra de Luchadores', 9164008411], ['Los Hacheros', 1404423717], ['Campo Largo', 9164008382],
    ['Fortín Las Chuñas', 9164008373], ['Corzuela', 9164008348], ['Pozo del Indio', 9164008339],
    ['Las Breñas', 9165868518], ['Charata', 9165868476], ['General Pinedo', 9165868436], ['Itín', 9166129167],
    ['Hermoso Campo', 9166129142], ['Venados Grandes', 9166124889], ['Chorotis', 9166124869],
  ],
  'salta-guemes': [
    ['Güemes', 9123339281], ['Campo Santo (El Bordo)', 9123339320], ['Betania', 9123339345],
    ['Batalla de Salta', 9123339328], ['Salta', 9118967673],
  ],
  'salta-quijano': [
    ['Salta', 9118967673], ['José de San Martín', 12454479999], ['Macacha Güemes', 12454539502],
    ['Pacto de los Cerrillos', 9115700119], ['Combate de Rosario de Lerma', 1795501045],
    ['Campo Quijano', 9111847452],
  ],
  'sierras': [
    ['Córdoba', 7444010691], ['Hospital Neonatal', 9000020303], ['Rodríguez del Busto', 9000020304],
    ['La Tablada', 9000020307], ['Argüello', 9000020308], ['Tristán Narvaja', 9000020309], ['Dumesnil', 9000020310],
    ['La Calera', 6516964135], ['Casa Bamba', 9000020313], ['Cassaffousth', 9000020315], ['San Roque', 9000020316],
    ['Bialet Massé', 9000022517], ['Santa María', 9000022518], ['Cosquín', 6534396625], ['Molinari', 13712161736],
    ['Casa Grande', 9000022522], ['Valle Hermoso', 9000022530], ['La Falda', 11350152030],
    ['Huerta Grande', 11350152031], ['La Cumbre', 11350152032], ['San Esteban', 11350152035],
    ['Capilla del Monte', 11350152038],
  ],
  'santiago': [
    ['Fórum', 4401897115], ['Botánico', 4401897114], ['Nodo Tecnológico', 9161762512], ['La Banda', 6278731551],
  ],
  // Encarnación is in Paraguay and outside the Argentine extract, so this end is the last bridge node in it.
  // The build stops the line at the border and drops this stop.
  'posadas': [
    ['Posadas', 3238779267], ['Encarnación', 1039225351],
  ],
  'subte-a': [
    ['Plaza de Mayo', 256242187], ['Perú', 256242204], ['Piedras', 256245038], ['Lima', 256245064],
    ['Sáenz Peña', 256245094], ['Congreso', 256245268], ['Pasco', 3449178928], ['Alberti', 256245737], ['Plaza Miserere', 2817082901],
    ['Loria', 256246017], ['Castro Barros', 286815382], ['Río de Janeiro', 256246386], ['Acoyte', 256246690],
    ['Primera Junta', 256241752], ['Puán', 437577493], ['Carabobo', 389833455], ['San José de Flores', 1085899414],
    ['San Pedrito', 1085899397],
  ],
  'subte-b': [
    ['Leandro N. Alem', 256242279], ['Florida', 256242264], ['Carlos Pellegrini', 5267306823], ['Uruguay', 256247262],
    ['Callao', 256247213], ['Pasteur - AMIA', 256247193], ['Pueyrredón', 2193773451], ['Carlos Gardel', 256247333],
    ['Medrano - Almagro', 256247398], ['Ángel Gallardo', 256247443], ['Malabia - Osvaldo Pugliese', 256247490],
    ['Dorrego', 256247532], ['Federico Lacroze', 256247568], ['Tronador - Villa Ortúzar', 256247605],
    ['Los Incas - Parque Chas', 256247611], ['Echeverría', 3256181277], ['Juan Manuel de Rosas', 1085889718],
  ],
  'subte-c': [
    ['Retiro', 3633340473], ['General San Martín', 3633340414], ['Diagonal Norte', 3633340413],
    ['Avenida de Mayo', 3633340410], ['Moreno', 3633340420], ['San Juan', 3633340474], ['Constitución', 3633342719],
  ],
  'subte-d': [
    ['Catedral', 3475502527], ['9 de Julio', 3475502802], ['Tribunales - Teatro Colón', 3475502799],
    ['Callao - Raquel Liberman', 3475502525], ['Facultad de Medicina', 3475502529], ['Pueyrredón', 3475502541],
    ['Agüero', 3475502520], ['Bulnes', 3475502522], ['Scalabrini Ortiz', 3475502798], ['Plaza Italia', 3475502539],
    ['Palermo', 3475502537], ['Ministro Carranza', 3475502533], ['Olleros', 3475502535],
    ['José Hernández', 3475502531], ['Juramento', 3475502532], ['Congreso de Tucumán', 3475502528],
  ],
  'subte-e': [
    ['Plaza de los Virreyes - Eva Perón', 3769565488], ['Varela', 3769565521], ['Medalla Milagrosa', 3769565487],
    ['Emilio Mitre', 6365912517], ['José María Moreno', 3769671018], ['Avenida La Plata', 3769671012],
    ['Boedo', 3769671013], ['Jujuy', 3769671019], ['Pichincha', 3769671020], ['San José', 3663877620],
    ['Independencia - Santa Mama Antula', 3769703986], ['Belgrano', 3769703984], ['Bolívar', 3769703985],
    ['Correo Central', 6517436859], ['Catalinas', 6517436851], ['Retiro', 6517436845],
  ],
  'subte-h': [
    ['Facultad de Derecho - Julieta Lanteri', 5624730310], ['Las Heras', 1137462064],
    ['Santa Fe - Carlos Jáuregui', 1137462071], ['Córdoba', 1343796346], ['Corrientes', 1268373215],
    ['Once - 30 de Diciembre', 256245308], ['Venezuela', 256245337], ['Humberto I', 256242045],
    ['Inclán-Mezquita Al Ahmad', 256245516], ['Caseros', 256245718], ['Parque Patricios', 2022182764],
    ['Hospitales', 2022182747],
  ],
  'premetro-civico': [
    ['Intendente Saguier', 256207137], ['Balbastro', 3169259671], ['Mariano Acosta', 244886875],
    ['Somellera', 483031325], ['Ana María Janer', 483031326], ['Nuestra Señora de Fátima', 244886882],
    ['Fernández de la Cruz', 479178311], ['Presidente Illia', 2714458523], ['Parque de la Ciudad', 11774494034],
    ['Cecilia Grierson', 3168223873], ['Escalada', 11774614253], ['Pola', 3168223882], ['Ana Díaz', 2426019622],
    ['Centro Cívico Lugano', 1620471656],
  ],
  'premetro-savio': [
    ['Intendente Saguier', 256207137], ['Balbastro', 3169259671], ['Mariano Acosta', 244886875],
    ['Somellera', 483031325], ['Ana María Janer', 483031326], ['Nuestra Señora de Fátima', 244886882],
    ['Fernández de la Cruz', 479178311], ['Presidente Illia', 2714458523], ['Parque de la Ciudad', 11774494034],
    ['Cecilia Grierson', 3168223873], ['Escalada', 11774614253], ['Pola', 3168223882], ['Larrazábal', 3168223878],
    ['Nicolás Descalzi', 3168223880], ['Gabino Ezeiza', 3168223875], ['General Savio', 3168223876],
  ],
  'mendoza-gutierrez': [
    ['Avellaneda', 6459170092], ['Marcos Burgos', 6459170061], ['General Roca', 6459170070],
    ['Patricias Mendocinas', 6459170034], ['José María Godoy', 6459170096], ['Rubilar', 6459170036],
    ['Lugones', 6459242769], ['Coronel Moldes', 6459170098], ['Suipacha', 6459170100], ['Mendoza', 1132417153],
    ['Belgrano', 1704900397], ['Pedro Molina', 1132417122], ['25 de Mayo', 1132417089], ['Pellegrini', 1704938076],
    ['San Martín', 1704938116], ['Godoy Cruz', 675019223], ['Progreso', 2460932190], ['Independencia', 1704938100],
    ['Parque TIC', 8943042987], ['9 de Julio', 1704938079], ['Luzuriaga', 1704938108], ['Piedra Buena', 1704938085],
    ['Alta Italia', 1704938113], ['Maza', 1027974272], ['Gutiérrez', 675014220],
  ],
  'mendoza-benegas': [
    ['Mendoza', 1132417153], ['Belgrano', 1704900397], ['Pedro Molina', 1132417122], ['25 de Mayo', 1132417089],
    ['Pellegrini', 1704938076], ['Chacabuco', 13963232298], ['Rivadavia', 13975346139], ['San Vicente', 13975346141],
    ['San Martín Sur', 13975346143], ['Trapiche', 13975346145], ['Benegas', 13975346148],
  ],
};

// id: [English, Chinese and Japanese line name, layer, mode, operator, evidence]
const SOFSE = 'Trenes Argentinos Operaciones';
const long = ['icr', 'intercity'], local = ['cr', 'commuter'], regional = ['cr', 'regional'];
const roca = ['Roca Line', '罗卡线', 'ロカ線'], sarmiento = ['Sarmiento Line', '萨缅托线', 'サルミエント線'];
const mitre = ['Mitre Line', '米特雷线', 'ミトレ線'], sur = ['Belgrano Sur Line', '南贝尔格拉诺线', 'ベルグラーノ・スル線'];
const subte = letter => ['Subte Line ' + letter, '地铁 ' + letter + ' 线', '地下鉄' + letter + '線'];
const chaco = ['Chaco trains', '查科列车', 'チャコの列車'], salta = ['Salta regional train', '萨尔塔区域列车', 'サルタ地域列車'];
const patagonia = 'Tren Patagónico S.A.', emova = 'Emova';
const info = {
  'mar-del-plata': [['Mar del Plata train', '马德普拉塔列车', 'マル・デル・プラタ行き列車'], ...long, SOFSE, 'mar-del-plata'],
  rosario: [['Rosario train', '罗萨里奥列车', 'ロサリオ行き列車'], ...long, SOFSE, 'rosario'],
  junin: [['Junín train', '胡宁列车', 'フニン行き列車'], ...long, SOFSE, 'junin'],
  bragado: [['Bragado train', '布拉加多列车', 'ブラガド行き列車'], ...long, SOFSE, 'bragado'],
  patagonico: [['Tren Patagónico', '巴塔哥尼亚列车', 'パタゴニア鉄道'], ...long, patagonia, 'patagonico'],
  'expreso-rionegrino': [['Expreso Rionegrino', '内格罗河快车', 'エクスプレソ・リオネグリーノ'], ...long, patagonia, 'expreso'],
  'roca-la-plata': [roca, ...local, SOFSE, 'roca-la-plata'],
  'roca-ezeiza': [roca, ...local, SOFSE, 'roca-ezeiza'],
  'roca-canuelas': [roca, ...local, SOFSE, 'roca-ezeiza'],
  'roca-korn': [roca, ...local, SOFSE, 'roca-korn'],
  'roca-temperley': [roca, ...local, SOFSE, 'roca-bosques'],
  'roca-quilmes': [roca, ...local, SOFSE, 'roca-bosques'],
  'roca-haedo': [roca, ...local, SOFSE, 'roca-haedo'],
  'roca-monte': [roca, ...local, SOFSE, 'roca-monte'],
  'roca-chascomus': [roca, ...local, SOFSE, 'roca-chascomus'],
  'roca-universitario': [['Tren Universitario', '大学列车', '大学列車'], ...local, SOFSE, 'roca-universitario'],
  'sarmiento-moreno': [sarmiento, ...local, SOFSE, 'sarmiento-moreno'],
  'sarmiento-mercedes': [sarmiento, ...local, SOFSE, 'sarmiento-mercedes'],
  'sarmiento-las-heras': [sarmiento, ...local, SOFSE, 'sarmiento-lobos'],
  'mitre-tigre': [mitre, ...local, SOFSE, 'mitre-tigre'],
  'mitre-suarez': [mitre, ...local, SOFSE, 'mitre-suarez'],
  'mitre-mitre': [mitre, ...local, SOFSE, 'mitre-suarez'],
  'mitre-zarate': [mitre, ...local, SOFSE, 'mitre-zarate'],
  'mitre-cardales': [mitre, ...local, SOFSE, 'mitre-capilla'],
  'san-martin': [['San Martín Line', '圣马丁线', 'サン・マルティン線'], ...local, SOFSE, 'san-martin'],
  'belgrano-sur-catan': [sur, ...local, SOFSE, 'belgrano-sur'],
  'belgrano-sur-marinos': [sur, ...local, SOFSE, 'belgrano-sur'],
  'belgrano-sur-lozano': [sur, ...local, SOFSE, 'belgrano-sur-lozano'],
  'belgrano-norte': [['Belgrano Norte Line', '北贝尔格拉诺线', 'ベルグラーノ・ノルテ線'], ...local, 'Ferrovías', 'belgrano-norte'],
  urquiza: [['Urquiza Line', '乌尔基萨线', 'ウルキサ線'], ...local, 'Metrovías', 'urquiza'],
  costa: [['Tren de la Costa', '海岸列车', 'トレン・デ・ラ・コスタ'], ...local, SOFSE, 'costa'],
  'chaco-metropolitano': [chaco, ...regional, SOFSE, 'chaco-metropolitano'],
  'chaco-los-amores': [chaco, ...regional, SOFSE, 'chaco-los-amores'],
  'chaco-chorotis': [chaco, ...regional, SOFSE, 'chaco-chorotis'],
  'salta-guemes': [salta, ...regional, SOFSE, 'salta'],
  'salta-quijano': [salta, ...regional, SOFSE, 'salta'],
  sierras: [['Tren de las Sierras', '山地列车', 'トレン・デ・ラス・シエラス'], ...regional, SOFSE, 'sierras'],
  santiago: [['Tren al Desarrollo', '发展列车', 'トレン・アル・デサロージョ'], ...regional, 'Tren al Desarrollo', 'santiago'],
  posadas: [['Posadas – Encarnación train', '波萨达斯—恩卡纳西翁列车', 'ポサダス～エンカルナシオン列車'], ...regional, 'Casimiro Zbikoski S.A.', 'posadas'],
  ...Object.fromEntries([...'ABCDEH'].map(letter =>
    ['subte-' + letter.toLowerCase(), [subte(letter), 'subte', 'metro', emova, 'subte']])),
  'premetro-civico': [['Premetro', '轻轨 Premetro', 'プレメトロ'], 'subte', 'tram', emova, 'subte'],
  'premetro-savio': [['Premetro', '轻轨 Premetro', 'プレメトロ'], 'subte', 'tram', emova, 'subte'],
  'mendoza-gutierrez': [['Metrotranvía', '门多萨轻轨', 'メトロトランビア'], 'mendoza', 'light_rail', 'Sociedad de Transporte de Mendoza', 'mendoza'],
  'mendoza-benegas': [['Metrotranvía', '门多萨轻轨', 'メトロトランビア'], 'mendoza', 'light_rail', 'Sociedad de Transporte de Mendoza', 'mendoza'],
};

// Two branches end at the same pair of places, so their names say which way they go.
const via = { 'roca-temperley': [' via Temperley', '（经 Temperley）', '（Temperley 経由）'],
  'roca-quilmes': [' via Quilmes', '（经 Quilmes）', '（Quilmes 経由）'] };
export const patterns = Object.entries(info).map(([id, [title, layer, mode, operator, evidenceId]]) => {
  const ends = id === 'posadas' ? '' : ' · ' + stops[id][0][0] + ' – ' + stops[id].at(-1)[0];
  const names = title.map((name, i) => name + ends + (via[id]?.[i] ?? ''));
  return { id, lineId: id, name: names[0], names, layer, mode, operator, evidenceId, inventoryIds: [id], stops: stops[id] };
});

// Services on the operators' lists or maps that are not drawn, and why.
const works = 'Suspended for track works.', stopped = 'Listed by the operator as interrupted.', tourist = 'Tourist train.';
const excluded = [
  ['lobos-sarmiento', 'Sarmiento Line, General Las Heras – Lobos', 'sarmiento-lobos', works],
  ['lobos-roca', 'Roca Line, Cañuelas – Lobos', 'roca-monte', works],
  ['capilla-del-senor', 'Mitre Line, Los Cardales – Capilla del Señor', 'mitre-capilla', 'No train calls there in the works timetable.'],
  ['tomas-jofre', 'Belgrano Sur Line, Tomás Jofré – Mercedes', 'tomas-jofre', stopped],
  ['cordoba', 'Retiro – Córdoba', 'long-distance', stopped],
  ['tucuman', 'Retiro – Tucumán', 'long-distance', stopped],
  ['justo-daract', 'Retiro – Justo Daract', 'long-distance', stopped],
  ['pinamar', 'General Guido – Divisadero de Pinamar', 'long-distance', stopped],
  ['canada-de-gomez', 'Rosario – Cañada de Gómez', 'regional', stopped],
  ['villa-maria', 'Villa María – Córdoba', 'regional', stopped],
  ['parana', 'Paraná – Enrique Berduc – Jorge Méndez', 'regional', stopped],
  ['tren-del-valle', 'Tren del Valle (Cipolletti – Neuquén – Plottier)', 'valle',
    'Suspended on 16 November 2026 while Río Negro takes it over. No restart was confirmed.'],
  ['trochita', 'La Trochita (Esquel and El Maitén)', 'trochita', tourist],
  ['perito-moreno', 'Bariloche – Perito Moreno tourist railcar', 'patagonico', 'Tourist train, suspended for maintenance.'],
  ['nubes', 'Tren a las Nubes', 'osm', tourist],
  ['quebrada', 'Tren Solar de la Quebrada', 'osm', tourist],
  ['fin-del-mundo', 'Tren del Fin del Mundo', 'osm', tourist],
  ['ecologico', 'Tren Ecológico de la Selva (Iguazú National Park)', 'osm', 'Park train.'],
  ['mendoza-airport', 'Metrotranvía to the airport and Luján de Cuyo', 'mendoza', 'Under construction.'],
];
export const inventory = [
  ...patterns.map(({ id, name, evidenceId }) => ({ id, kind: 'corridor', name, status: 'open', evidenceId })),
  ...excluded.map(([id, name, evidenceId, reason]) => ({ id, kind: 'corridor', name, status: 'excluded', evidenceId, reason })),
];

// Lengths in kilometres of the OpenStreetMap route relations, or of the part still served. They catch
// detours; they are not operator figures.
export const expectedKm = {
  'mar-del-plata': 400, rosario: 314.1, junin: 254.6, bragado: 209, patagonico: 831, 'expreso-rionegrino': 194,
  'roca-la-plata': 52.6, 'roca-ezeiza': 32.4, 'roca-canuelas': 31.7, 'roca-korn': 39.5, 'roca-temperley': 37.9,
  'roca-quilmes': 32, 'roca-haedo': 25.7, 'roca-monte': 43, 'roca-chascomus': 77.5, 'roca-universitario': 7.9,
  'sarmiento-moreno': 36.3, 'sarmiento-mercedes': 61.7, 'sarmiento-las-heras': 36.2, 'mitre-tigre': 28,
  'mitre-suarez': 22.5, 'mitre-mitre': 16.9, 'mitre-zarate': 72.4, 'mitre-cardales': 45.2, 'san-martin': 72.1,
  'belgrano-sur-catan': 28, 'belgrano-sur-marinos': 22, 'belgrano-sur-lozano': 40.5, 'belgrano-norte': 51.9,
  urquiza: 25.6, costa: 15.1, 'chaco-metropolitano': 15.7, 'chaco-los-amores': 144.3, 'chaco-chorotis': 188.8,
  'salta-guemes': 46.4, 'salta-quijano': 40.6, sierras: 110.8, santiago: 8.4, posadas: 3, 'subte-a': 9.7,
  'subte-b': 11.8, 'subte-c': 4.4, 'subte-d': 10.4, 'subte-e': 11.9, 'subte-h': 8.1, 'premetro-civico': 6.2,
  'premetro-savio': 7.2, 'mendoza-gutierrez': 16.6, 'mendoza-benegas': 8,
};

export const rules = { stopToleranceMetres: 150, exceptions: {
  patagonico: { evidence: 'San Antonio Oeste is on a short branch off the main line, so the train enters and leaves the same way',
    reverseAtStopIds: ['1300557113'] },
} };
