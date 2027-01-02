// What the map must have before it may be published. A row names stops that one drawn pattern of the category must call at,
// in this order or the reverse; | separates spellings and > marks a stop abroad.
const row = category => (...stops) => ({ category, stops });
const far = row('intercity'), local = row('regional');

export const corridors = [
  far('Praha hlavní nádraží', 'Pardubice hlavní nádraží', 'Olomouc hlavní nádraží', 'Ostrava hlavní nádraží', 'Bohumín'), far('Praha hlavní nádraží', 'Brno hlavní nádraží', 'Břeclav'), far('Praha hlavní nádraží', 'Ústí nad Labem hlavní nádraží', 'Děčín hlavní nádraží', '>Bad Schandau'), far('Břeclav', 'Přerov', 'Bohumín'),
  far('Praha hlavní nádraží', 'Tábor', 'České Budějovice'), far('Praha hlavní nádraží', 'Plzeň hlavní nádraží', 'Cheb'), far('Praha hlavní nádraží', 'Plzeň hlavní nádraží', 'Domažlice'), far('Praha hlavní nádraží', 'Vsetín', 'Horní Lideč'), far('Praha hlavní nádraží', 'Letohrad', 'Lichkov'),
  far('Praha hlavní nádraží', 'Hradec Králové hlavní nádraží', 'Trutnov hlavní nádraží'), far('České Budějovice', 'Jihlava', 'Brno hlavní nádraží'), far('Brno hlavní nádraží', 'Olomouc hlavní nádraží', 'Šumperk'), far('Brno', 'Přerov', 'Bohumín'), far('Pardubice', 'Liberec'), far('Liberec', 'Ústí nad Labem hlavní nádraží'), far('Praha hlavní nádraží', 'Ústí nad Labem hlavní nádraží', 'Chomutov', 'Karlovy Vary', 'Cheb'),
  far('Praha', 'Havlíčkův Brod', 'Jihlava'), far('Praha hlavní nádraží', 'Turnov', 'Tanvald'), far('Kolín', 'Rumburk'), far('Kolín', 'Ústí nad Labem'), far('Praha Masarykovo nádraží', 'Kladno', 'Rakovník'), far('Plzeň hlavní nádraží', 'Most'), far('Olomouc hlavní nádraží', 'Krnov', 'Opava východ'), far('Plzeň hlavní nádraží', 'Strakonice', 'České Budějovice'), far('Praha', 'Luhačovice'), far('České Budějovice', '>Summerau'), far('Praha hlavní nádraží', '>Kúty'), far('Praha hlavní nádraží', '>Čadca'),
  local('Jaroměř', 'Liberec'), local('Liberec', 'Tanvald', 'Harrachov'), local('Děčín hlavní nádraží', 'Liberec'), local('Děčín hlavní nádraží', 'Most', 'Kadaň'), local('Domažlice', 'Plzeň hlavní nádraží'), local('Klatovy', 'Železná Ruda'), local('Domažlice', 'Tachov'), local('České Budějovice', 'Nové Údolí'), local('Strakonice', 'Volary'), local('České Budějovice', 'České Velenice'),
  local('Hradec Králové hlavní nádraží', 'Letohrad'), local('Hradec Králové hlavní nádraží', 'Turnov'), local('Hradec Králové hlavní nádraží', 'Náchod|Starkoč'), local('Teplice nad Metují', 'Trutnov hlavní nádraží'), local('Lanškroun', 'Česká Třebová'), local('Pardubice', 'Havlíčkův Brod'), local('Havlíčkův Brod', 'Jihlava'),
  local('Kouty nad Desnou', 'Olomouc hlavní nádraží'), local('Šumperk', 'Jeseník'), local('Javorník ve Slezsku', 'Lipová Lázně'), local('Hranice na Moravě', 'Vsetín'), local('Horní Lideč', 'Bylnice'), local('Velké Karlovice', 'Vsetín'), local('Kroměříž', 'Bystřice pod Hostýnem'), local('Kojetín', 'Rožnov pod Radhoštěm'), local('Cheb', 'Karlovy Vary'), local('Karlovy Vary', 'Johanngeorgenstadt|Potůčky'), local('Cheb', 'Hranice v Čechách|Aš'), local('Mariánské Lázně', 'Karlovy Vary'),
];

const city = (type, ...names) => names.map(name => ({ type, name: String(name) }));
export const cityLines = [
  ...city('metro-prague', 'A', 'B', 'C'),
  ...city('suburban-prague', 'S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8', 'S9', 'S10', 'S11', 'S12', 'S18', 'S20', 'S21', 'S23', 'S27', 'S28', 'S30', 'S31', 'S32', 'S33', 'S34', 'S35', 'S36', 'S40', 'S43', 'S44', 'S45', 'S49', 'S50', 'S54', 'S57', 'S58', 'S59', 'S60', 'S61', 'S65', 'S70', 'S75', 'S76', 'S80', 'S82', 'S88', 'S90', 'S98', 'S99'),
  ...city('suburban-brno', 'S2', 'S3', 'S4', 'S6', 'S8', 'S9', 'S21', 'S22', 'S31', 'S41', 'S42', 'S51', 'S52', 'S61', 'S71', 'S81', 'S82', 'S91'),
  ...city('suburban-ostrava', 'S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8', 'S9', 'S10', 'S13', 'S15', 'S16', 'S17', 'S18', 'S19', 'S21', 'S31', 'S32', 'S33', 'S34'),
  ...city('tram-prague', 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 31),
  ...city('tram-brno', 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12), ...city('tram-ostrava', 1, 2, 3, 4, 5, 7, 8, 10, 11, 12, 13, 14, 15, 17, 18, 19), ...city('tram-plzen', 1, 2, 4), ...city('tram-olomouc', 1, 2, 3, 4, 5, 6, 7), ...city('tram-liberec', 2, 3, 5, 11), ...city('tram-most', 1, 2, 3, 4),
];
