// Corsica's winter services. The open timetable of March 2026 has only the parts that ran beside that month's works, so it gives the stops and
// their positions, and the operator's own timetable of 4 January to 21 March 2027 says which trains call where:
// https://cf-corse.corsica/horaires/ (GL-horaires-Hiver-27-V2.pdf and the three "périurbain" sheets, read on 29 December 2026).
const NAMES = {
  Aiacciu: 'Ajaccio', Corti: 'Corte', 'U Ponte à a Leccia': 'Ponte-Leccia', "L'ISULA ROSSA": "L'Île-Rousse", Mezana: 'Mezzana', 'Bucugnà': 'Bocognano', Vivariu: 'Vivario',
  Aucciani: 'Ucciani', "L'Algaghjola": 'Algajola', 'Ponte Novu': 'Ponte-Novo', 'U Borgu': 'Borgo', Ricantu: 'Ricanto', 'U Fiumeseccu Alzeta': 'Fiume Secco',
};
export const nameOf = name => { const plain = name.replace(/ \(PL\)$/, ''); return NAMES[plain] ?? plain; };

// Stops by their display names. A star marks request stops that only the slower trains of the line serve.
const suburbs = ['Bastia', 'Lupino', 'Bassanese', 'Montesoro', 'Erbajolo', 'Polyclinique', 'Furiani', '*Saltatojo', 'Ceppe', 'Casatorra', 'Biguglia', 'Tragone', 'Purettone', "Borgo - Maison d'arrêt", 'Borgo', 'Lucciana-Olivella', '*Lucciana Pôle Sportif', 'Casamozza'];
const north = ['Barchetta', 'Ponte-Novo', 'Ponte-Leccia', 'Francardo', 'Soveria', 'Corte'];
const south = ['Poggio-Riventosa', 'Venaco', 'Vivario', 'Camping Savaggio', 'Tattone', 'Vizzavona', 'Bocognano', 'Tavera'];
const ajaccio = ['Mezzana', 'Effrico', 'Caldaniccia', 'Cavone', 'Ricanto', 'Les Salines', 'Ajaccio'];
const balagne = ['Calvi', 'Lido', 'Balagne-Orizontenovo', 'Tennis-Club', '*Club Olympique', 'Fiume Secco', '*Sainte-Restitude', "Lumio-L'Arinella", '*Giorgio', 'Club-Med Cocody', 'Sant\'Ambroggio', 'Algajola', 'Aregno', 'Marine de Davia', 'Bodri', "L'Île-Rousse"];
const all = list => list.map(name => name.replace('*', '')), fast = list => list.filter(name => !name.startsWith('*'));
export const services = [
  { line: 'Bastia – Corte – Ajaccio', trains: '1, 3, 5, 7', stops: [...fast(suburbs), ...north, ...south, 'Ucciani', 'Carbuccia', ...ajaccio] },
  { line: 'Bastia – Corte – Ajaccio', trains: '51', stops: [...fast(suburbs), ...north] },
  { line: 'Bastia – Corte – Ajaccio', trains: '791, 793', stops: ['Ucciani', 'Carbuccia', ...ajaccio] },
  { line: 'Bastia – Casamozza', trains: '201–231', stops: all(suburbs) },
  { line: 'Ajaccio – Mezzana', trains: '702–716', stops: ajaccio },
  { line: "Calvi – L'Île-Rousse", trains: '300–305', stops: all(balagne) },
  { line: "Calvi – L'Île-Rousse – Ponte-Leccia", trains: '150–153', stops: [...fast(balagne), 'Camping Monticello', 'Le Regino', 'Belgodere', 'PK 79+800', 'Palasca', 'Novella', 'Ponte-Leccia'] },
];

// patterns: those of the open timetable. Returns the winter patterns with its stops.
export function corsicaPatterns(patterns) {
  const stops = new Map();
  for (const pattern of patterns) for (const stop of pattern.stops) if (!stops.has(nameOf(stop.name))) stops.set(nameOf(stop.name), { ...stop, name: nameOf(stop.name), seconds: null, departs: null });
  return services.map(({ line, trains, stops: names }) => ({ id: JSON.stringify(['corsica', line, trains]), category: 'regional', key: line, label: 'CFC', name: 'CFC ' + line, operator: 'Chemins de fer de la Corse', profile: 'train', feed: '83882', trips: 1,
    stops: names.map(name => { if (!stops.has(name)) throw new Error('No position for ' + name + ' in Corsica'); return { ...stops.get(name) }; }) }));
}
