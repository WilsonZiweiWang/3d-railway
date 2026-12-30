// What the map must have before it may be published: one row for each corridor, line and branch of the approved design.
// A row names stops that one drawn pattern of the category must call at, in this order or the reverse; | separates spellings.
const row = (group, category) => (...stops) => ({ group, category, stops });
const nord = row('TGV and OUIGO Nord', 'highSpeed'), est = row('TGV and OUIGO Est', 'highSpeed'), west = row('TGV and OUIGO Atlantique', 'highSpeed'), south = row('TGV and OUIGO Sud-Est', 'highSpeed');
const across = row('TGV interregional', 'highSpeed'), day = row('Intercités day', 'intercity'), classic = row('OUIGO Train Classique', 'intercity'), night = row('Night trains', 'intercity'), abroad = row('International', 'highSpeed');
const fast = row('Fast regional', 'regional'), local = row('Regional and local', 'regional');

export const corridors = [
  nord('Paris Gare du Nord', 'Lille'), nord('Lille', 'Tourcoing'), nord('Paris Gare du Nord', 'Valenciennes'), nord('Paris Gare du Nord', 'Lens', 'Béthune', 'Hazebrouck', 'Dunkerque'), nord('Arras', 'Lens'),
  nord('Calais', 'Boulogne', 'Étaples', 'Rang-du-Fliers'),
  est('Paris Est', 'Champagne-Ardenne|Reims', 'Charleville', 'Sedan'), est('Paris Est', 'Châlons-en-Champagne', 'Vitry-le-François', 'Bar-le-Duc'), est('Paris Est', 'Metz', 'Thionville'), est('Paris Est', 'Nancy', 'Épinal', 'Remiremont'),
  est('Paris Est', 'Saint-Dié'), est('Paris Est', 'Strasbourg', 'Colmar'), est('Strasbourg', 'Sélestat', 'Colmar'),
  west('Paris Montparnasse', 'Le Mans', 'Laval', 'Rennes'), west('Rennes', 'Saint-Malo'), west('Rennes', 'Saint-Brieuc', 'Guingamp', 'Morlaix', 'Brest'), west('Rennes', 'Redon', 'Vannes', 'Lorient', 'Quimper'),
  west('Le Mans', 'Angers', 'Nantes'), west('Nantes', 'Saint-Nazaire', 'Le Croisic'), west('Nantes', 'La Roche-sur-Yon', 'Les Sables'), west('Paris Montparnasse', 'Saint-Pierre-des-Corps', 'Tours'), west('Poitiers', 'Niort', 'Surgères', 'La Rochelle'),
  west('Saint-Pierre-des-Corps', 'Poitiers', 'Angoulême', 'Bordeaux'), west('Bordeaux', 'Agen', 'Montauban', 'Toulouse'), west('Bordeaux', 'Dax', 'Bayonne', 'Biarritz', 'Saint-Jean-de-Luz', 'Hendaye'), west('Bordeaux', 'Dax', 'Orthez', 'Pau', 'Lourdes', 'Tarbes'),
  south('Paris Gare de Lyon', 'Le Creusot', 'Lyon Part Dieu'), south('Mâcon Loché', 'Lyon Part Dieu'), south('Lyon Part Dieu', 'Lyon Perrache'), south('Lyon Part Dieu', 'Saint-Étienne'), south('Paris Gare de Lyon', 'Besançon Viotte'),
  south('Dijon', 'Besançon Franche-Comté', 'Belfort', 'Mulhouse'), south('Paris Gare de Lyon', 'Grenoble'), south('Paris Gare de Lyon', 'Chambéry'), south('Aix-les-Bains', 'Annecy'), south('Annemasse', 'Thonon', 'Évian'), south('Chambéry', 'Modane'),
  south('Paris Gare de Lyon', 'Avignon', 'Aix-en-Provence', 'Marseille'), south('Paris Gare de Lyon', 'Valence'), south('Lyon Part Dieu', 'Valence', 'Avignon', 'Aix-en-Provence', 'Marseille'), south('Valence', 'Avignon Centre', 'Miramas'), south('Marseille', 'Toulon', 'Les Arcs', 'Saint-Raphaël', 'Cannes', 'Antibes', 'Nice'),
  south('Paris Gare de Lyon', 'Nîmes', 'Montpellier'), south('Montpellier', 'Sète', 'Agde', 'Béziers', 'Narbonne', 'Perpignan'), south('Lyon Saint-Exupéry|Lyon-Saint Exupéry|Saint-Exupéry'),
  across('Lille', 'Lyon'), across('Lille', 'Marseille'), across('Lille', 'Montpellier'), across('Lille', 'Bordeaux'), across('Lille', 'Nantes'), across('Lille', 'Rennes'), across('Strasbourg', 'Nantes'), across('Strasbourg', 'Rennes'), across('Strasbourg', 'Bordeaux'),
  across('Strasbourg', 'Lyon', 'Marseille'), across('Strasbourg', 'Montpellier'), across('Nancy|Metz', 'Lyon'), across('Rennes', 'Lyon', 'Marseille|Montpellier'), across('Nantes', 'Lyon', 'Marseille'), across('Nantes', 'Lyon', 'Montpellier'),
  across('Le Havre', 'Rouen', 'Lyon', 'Marseille'), across('Lyon', 'Montpellier', 'Toulouse'), across('Aéroport Charles de Gaulle', 'Marne-la-Vallée', 'Massy'),
  classic('Paris Austerlitz|Paris Montparnasse', 'Chartres', 'Le Mans', 'Nantes'), classic('Orléans|Les Aubrais', 'Saint-Pierre-des-Corps', 'Saumur', 'Nantes'), classic('Paris Austerlitz|Paris Montparnasse', 'Rennes'),
  classic('Les Aubrais', 'Poitiers', 'Bordeaux'), classic('Paris Gare du Nord', 'Aulnoye'),
  day('Les Aubrais', 'Vierzon', 'Châteauroux', 'Limoges', 'Brive', 'Cahors', 'Montauban', 'Toulouse'), day('Nevers', 'Moulins', 'Vichy', 'Clermont'), day('Bordeaux', 'Toulouse', 'Narbonne', 'Montpellier', 'Marseille'),
  day('Nantes', 'Angers', 'Saumur', 'Saint-Pierre-des-Corps', 'Vierzon', 'Bourges', 'Nevers', 'Roanne', 'Lyon'), day('Nantes', 'La Roche-sur-Yon', 'La Rochelle', 'Rochefort', 'Saintes', 'Bordeaux'), day('Nancy', 'Toul', 'Neufchâteau', 'Culmont', 'Dijon', 'Lyon'),
  day('Toulouse', 'Tarbes', 'Pau', 'Bayonne', 'Hendaye'), day('Clermont', 'Neussargues', 'Saint-Chély', 'Millau', 'Béziers'),
  night('Paris Austerlitz', 'Toulouse'), night('Paris Austerlitz', 'Foix', 'Ax-les-Thermes', 'Latour-de-Carol'), night('Figeac', 'Rodez', 'Albi'), night('Paris Austerlitz', 'Saint-Denis', 'Aurillac'), night('Paris Austerlitz', 'Crest', 'Die', 'Gap', 'Briançon'), night('Marseille', 'Toulon', 'Nice'),
  night('Narbonne', 'Perpignan', 'Cerbère'), night('Dax', 'Bayonne', 'Lourdes', 'Tarbes'), night('Paris Gare du Nord', 'Saint-Quentin', 'Aulnoye'),
  abroad('Paris Gare du Nord', '>St-Pancras'), abroad('Lille Europe', '>St-Pancras'), abroad('Paris Gare du Nord', '>Amsterdam'), abroad('Paris Gare du Nord', '>Köln'), abroad('Lille', '>Bruxelles'), abroad('Rennes|Nantes', '>Bruxelles'), abroad('Strasbourg', '>Bruxelles'),
  abroad('Marseille', '>Bruxelles'), abroad('Montpellier', '>Bruxelles'), abroad('Paris Gare de Lyon', '>Genève'), abroad('Paris Gare de Lyon', 'Frasne', '>Lausanne'), abroad('Mulhouse', '>Zuerich|>Zürich'), abroad('Strasbourg', '>Munich|>München'), abroad('Forbach', '>Francfort|>Frankfurt'),
  abroad('Strasbourg', '>Francfort|>Frankfurt'), abroad('Strasbourg', '>Berlin'), abroad('Marseille', 'Strasbourg', '>Francfort|>Frankfurt'), abroad('Metz', 'Thionville', '>Luxembourg'), abroad('Modane', '>Milano'), abroad('Perpignan', '>Barcelone'), abroad('Lyon', 'Montpellier', '>Barcelone'), abroad('Marseille', 'Nîmes', '>Madrid'),
  fast('Paris Saint-Lazare', 'Rouen', 'Le Havre'), fast('Paris Saint-Lazare', 'Caen', 'Cherbourg'), fast('Paris Saint-Lazare', 'Trouville'), fast('Paris Montparnasse|Vaugirard', 'Granville'), fast('Les Aubrais', 'Blois', 'Tours'), fast('Paris Montparnasse', 'Chartres', 'Le Mans'), fast('Paris Austerlitz', 'Bourges'),
  fast('Bourges', 'Montluçon'), fast('Tours', 'Nevers'), fast('Paris Gare de Lyon|Bercy', 'Laroche', 'Dijon'), fast('Dijon', 'Mâcon', 'Lyon'), fast('Paris', 'Auxerre'), fast('Dijon', 'Besançon'), fast('Besançon', 'Belfort'), fast('Paris Est', 'Troyes', 'Chaumont', 'Culmont', 'Vesoul', 'Belfort', 'Mulhouse'),
  fast('Paris Est', 'Châlons-en-Champagne', 'Saint-Dizier'), fast('Paris Est', 'Bar-le-Duc', 'Strasbourg'), fast('Strasbourg', 'Mulhouse', 'Saint-Louis'), fast('Metz', 'Thionville', '>Luxembourg'), fast('Paris Gare du Nord', 'Amiens', 'Calais|Boulogne'), fast('Paris Gare du Nord', 'Saint-Quentin', 'Maubeuge|Cambrai'),
  fast('Arras', 'Douai', 'Lille'), fast('Rennes', 'Saint-Brieuc', 'Brest'), fast('Rennes', 'Redon', 'Quimper'), fast('Nantes', 'Rennes'), fast('Nantes', 'Angers', 'Le Mans'), fast('Angers', 'Saumur', 'Tours'), fast('Bordeaux', 'Arcachon'), fast('Bordeaux', 'Hendaye'), fast('Bordeaux', 'Pau'),
  fast('Périgueux', 'Limoges'), fast('Angoulême|Poitiers', 'La Rochelle'), fast('Bordeaux', 'Bergerac', 'Sarlat'), fast('Bordeaux', 'Limoges'), fast('Toulouse', 'Narbonne'), fast('Narbonne', 'Montpellier', 'Avignon'), fast('Toulouse', 'Castelnaudary', 'Carcassonne'), fast('Toulouse', 'Brive'),
  fast('Toulouse', 'Albi'), fast('Toulouse', 'Rodez'), fast('Toulouse', 'Latour-de-Carol'), fast('Toulouse', 'Tarbes'), fast('Nîmes', 'Clermont'), fast('Lyon', 'Clermont'), fast('Lyon', 'Roanne'), fast('Lyon', 'Grenoble'), fast('Grenoble', 'Gap'), fast('Lyon', 'Chambéry'), fast('Lyon', 'Annecy'), fast('Lyon', '>Genève'),
  fast('Lyon', 'Saint-Étienne'), fast('Saint-Étienne', 'Le Puy'), fast('Lyon', 'Bourg-en-Bresse'), fast('Lyon', 'Valence'), fast('Marseille', 'Toulon', 'Nice'), fast('Nice', 'Menton', '>Ventimiglia'), fast('Marseille', 'Aix-en-Provence', 'Manosque', 'Gap', 'Briançon'), fast('Marseille', 'Miramas', 'Avignon'), fast('Marseille', 'Carry', 'Miramas'), fast('Nice', 'Breil', 'Tende'),
  local('Saint-Gervais', 'Vallorcine'), local('Villefranche', 'Font-Romeu', 'Latour'), local('Nice', 'Puget-Théniers', 'Annot', 'Saint-André-les-Alpes'), local('Salbris', 'Romorantin', 'Valençay'), local('Guingamp', 'Carhaix'), local('Guingamp', 'Paimpol'), local('Bayonne', 'Saint-Jean-Pied-de-Port'), local('Pau', 'Bedous'), local('Limoges', 'Guéret', 'Montluçon'),
  local('Lille', '>Tournai'), local('Lille', '>Courtrai|>Kortrijk'), local('Aulnoye', 'Jeumont'), local('Longwy'), local('Forbach'), local('Sarreguemines'), local('Strasbourg', 'Wissembourg'), local('Strasbourg', 'Lauterbourg'), local('Strasbourg', '>Offenburg|>Kehl'), local('Mulhouse', '>Müllheim|>Neuenburg|>Freiburg'), local('Pontarlier', 'Frasne', '>Vallorbe'),
  local('Belfort', 'Delle'), local('Frasne', '>Neuchâtel'), local('Perpignan', 'Cerbère'), local('Nantes', 'Nort-sur-Erdre', 'Châteaubriant'), local('Nantes', 'Clisson'), local('Mulhouse', 'Thann', 'Kruth'), local('Lyon Saint-Paul', 'Tassin', 'Sain-Bel|Sain Bel'), local('Lyon Saint-Paul', 'Gorge-de-Loup', 'Brignais'), local('Tassin', 'Lozanne'),
  local('Avignon', 'Carpentras'), local('Marseille', 'Aubagne'), local('Toulouse', 'Colomiers'), local('Bastia', 'Corte', 'Ajaccio'), local('Calvi', "L'Île-Rousse", 'Ponte-Leccia'), local('Bastia', 'Casamozza'), local('Ajaccio', 'Mezzana'),
];

const lines = (type, ...names) => names.map(name => ({ type, name }));
export const cityLines = [
  ...lines('metro-paris', ...Array.from({ length: 14 }, (_, i) => 'M' + (i + 1)), 'M3bis', 'M7bis', 'Orlyval', 'CDGVAL'), ...lines('suburban-paris', ...'ABCDE'.split('').map(x => 'RER ' + x), ...'HJKLNPRUV'.split('').map(x => 'Transilien ' + x)),
  ...lines('tram-paris', 'T1', 'T2', 'T3a', 'T3b', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12', 'T13', 'T14'), ...lines('suburban-leman', 'L1', 'L2', 'L3', 'L4', 'L6', 'L7'),
  ...lines('metro-lille', 'M1', 'M2'), ...lines('tram-lille', 'Roubaix', 'Tourcoing'), ...lines('metro-lyon', 'A', 'B', 'C', 'D'), ...lines('tram-lyon', 'T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'Rhônexpress'), ...lines('metro-marseille', 'M1', 'M2'),
  ...lines('tram-marseille', 'T1', 'T2', 'T3'), ...lines('tram-aubagne', 'T'), ...lines('metro-rennes', 'a', 'b'), ...lines('metro-toulouse', 'A', 'B'), ...lines('tram-toulouse', 'T1'), ...lines('tram-strasbourg', 'A', 'B', 'C', 'D', 'E', 'F'),
  ...lines('tram-mulhouse', '1', '2', '3', 'Tram-train'), ...lines('tram-basel', '3', '10'), ...lines('tram-geneva', '17'), ...lines('tram-saarbahn', 'S1'), ...lines('tram-nantes', '1', '2', '3'), ...lines('tram-bordeaux', 'A', 'B', 'C', 'D', 'E', 'F'),
  ...lines('tram-angers', 'A', 'B', 'C'), ...lines('tram-brest', 'A', 'B'), ...lines('tram-caen', 'T1', 'T2', 'T3'), ...lines('tram-lehavre', 'A', 'B'), ...lines('tram-lemans', 'T1', 'T2'), ...lines('tram-tours', 'A'), ...lines('tram-orleans', 'A', 'B'), ...lines('tram-reims', 'T1', 'T2'), ...lines('tram-rouen', 'Métro'),
  ...lines('tram-besancon', 'T1', 'T2'), ...lines('tram-dijon', 'T1', 'T2'), ...lines('tram-clermont', 'A'), ...lines('tram-grenoble', 'A', 'B', 'C', 'D', 'E'), ...lines('tram-saintetienne', 'T1', 'T2', 'T3'), ...lines('tram-montpellier', '1', '2', '3', '4', '5'), ...lines('tram-nice', 'L1', 'L2', 'L3'),
  ...lines('tram-avignon', 'T1'), ...lines('tram-valenciennes', 'T1', 'T2'),
];
// Branches that a line's name alone doesn't prove: a drawn pattern of the line must call at each of these ends.
export const branches = [
  ['metro-paris', 'M7', "Mairie d'Ivry"], ['metro-paris', 'M7', 'Villejuif'], ['metro-paris', 'M13', 'Courtilles'], ['metro-paris', 'M13', 'Saint-Denis'], ['metro-paris', 'M14', 'Pleyel'], ['metro-paris', 'M14', 'Orly'], ['metro-paris', 'M11', 'Rosny'], ['tram-paris', 'T4', 'Montfermeil'], ['tram-paris', 'T8', 'Villetaneuse'],
  ['suburban-paris', 'RER E', 'Nanterre'], ['suburban-paris', 'RER A', 'Cergy'], ['suburban-paris', 'RER A', 'Poissy'], ['suburban-paris', 'RER A', 'Saint-Germain'], ['suburban-paris', 'RER A', 'Boissy'], ['suburban-paris', 'RER A', 'Chessy'], ['suburban-paris', 'RER B', 'Robinson'], ['suburban-paris', 'RER B', 'Rémy'], ['suburban-paris', 'RER B', 'Mitry'], ['suburban-paris', 'RER B', 'Charles de Gaulle 2|Terminal 2'],
  ['tram-rouen', 'Métro', 'Technop'], ['tram-rouen', 'Métro', 'Georges Braque'], ['tram-lyon', 'T3', 'Meyzieu'], ['tram-lyon', 'T5', 'Eurexpo'], ['tram-lyon', 'T6', 'Doua'], ['tram-marseille', 'T3', 'Gèze'], ['tram-marseille', 'T3', 'Gaye'], ['tram-bordeaux', 'A', 'Le Haillan'], ['tram-bordeaux', 'F', 'Aéroport'], ['tram-nice', 'L2', 'Aéroport'], ['tram-nice', 'L3', 'CADAM|Saint-Isidore'], ['tram-nantes', '1', 'Ranzay'],
];

export const plain = name => name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/œ/g, 'oe').replace(/\bst(e?)\b/g, 'saint$1').replace(/[^a-z0-9]/g, '');
const calls = (stop, want) => want.split('|').some(text => text.startsWith('>') ? stop.abroad && plain(stop.name).includes(plain(text.slice(1))) : !stop.abroad && plain(stop.name).includes(plain(text)));
const inOrder = (stops, wanted) => { let i = 0; for (const stop of stops) if (i < wanted.length && calls(stop, wanted[i])) i++; return i === wanted.length; };

// patterns: drawn in full, with every stop, {category, stops: [{name, abroad}]}. drawn: [{type, name, stops: [name]}]. Returns the rows with nothing to show for them.
export function missingFrom(patterns, drawn) {
  const missing = corridors.filter(({ category, stops: wanted }) => !patterns.some(p => p.category === category && (inOrder(p.stops, wanted) || inOrder(p.stops.toReversed(), wanted)))).map(({ group, stops }) => `${group}: ${stops.join(' – ')}`);
  const byKey = new Map(drawn.map(line => [line.type + ' ' + line.name, line]));
  for (const { type, name } of cityLines) if (!byKey.has(type + ' ' + name)) missing.push(`${type} ${name}`);
  for (const [type, name, end] of branches) if (!byKey.get(type + ' ' + name)?.stops.some(stop => calls({ name: stop, abroad: false }, end))) missing.push(`${type} ${name}: ${end}`);
  return missing;
}
