// The approved release list: what the map must contain, and what is left out and why.
// A corridor counts only if the matched track of the named service passes its stations in order.
const via = (id, serviceId, stops) => ({ id, serviceId, stops: stops.split('; ') });

export const corridors = [
  via('i01-main', 'fr-to-sa', 'Torino Porta Nuova; Milano Centrale; Bologna Centrale; Firenze Santa Maria Novella; Roma Termini; Napoli Centrale; Salerno'),
  via('i01-through', 'fr-to-sa-2', 'Torino Porta Susa; Milano Rogoredo; Bologna Centrale; Roma Tiburtina; Napoli Afragola; Salerno'),
  via('i02-milano-venezia', 'fr-venezia', 'Torino Porta Nuova; Brescia; Verona Porta Nuova; Vicenza; Padova; Venezia Mestre; Venezia Santa Lucia'),
  via('i02-genova', 'fr-venezia-3', 'Genova Piazza Principe; Pavia; Milano Centrale'),
  via('i02-trieste', 'fr-trieste', 'Venezia Mestre; Portogruaro - Caorle; Cervignano - Aquileia - Grado; Trieste Centrale'),
  via('i02-udine', 'fr-udine', 'Venezia Mestre; Treviso Centrale; Pordenone; Udine; Gorizia Centrale'),
  via('i03-bolzano', 'fr-bolzano', 'Bologna Centrale; Verona Porta Nuova; Rovereto; Trento; Bolzano'),
  via('i03-padova', 'fr-padova', 'Bologna Centrale; Ferrara; Rovigo; Padova; Venezia Santa Lucia'),
  via('i04-adriatic', 'ic-adriatica', 'Milano Centrale; Piacenza; Parma; Reggio Emilia; Modena; Bologna Centrale; Faenza; Rimini; Pesaro; Ancona; Pescara Centrale; Termoli; Foggia; Barletta; Bari Centrale; Brindisi Centrale; Lecce'),
  via('i04-taranto', 'ic-adriatica-2', 'Bari Centrale; Taranto'),
  via('i04-ravenna', 'ic-ravenna', 'Ravenna; Bologna Centrale'),
  via('i05-tyrrhenian', 'ic-tirrenica', 'Torino Porta Nuova; Asti; Alessandria; Genova Piazza Principe; La Spezia Centrale; Viareggio; Pisa Centrale; Livorno Centrale; Grosseto; Civitavecchia; Roma Termini; Napoli Centrale; Salerno'),
  via('i05-riviera', 'ic-ge-mi', 'Milano Centrale; Pavia; Voghera; Genova Piazza Principe; Savona; Imperia; Ventimiglia'),
  via('i05-firenze', 'fr-tirrenica-3', 'Firenze Campo di Marte; Viareggio'),
  via('i06-ancona', 'ic-ancona', 'Roma Termini; Orte; Terni; Spoleto; Foligno; Fabriano; Jesi; Falconara Marittima; Ancona'),
  via('i06-perugia', 'ic-ancona-2', 'Foligno; Perugia; Terontola-Cortona'),
  via('i06-chiusi', 'ic-triveneto', 'Trieste Centrale; Venezia Mestre; Bologna Centrale; Arezzo; Chiusi-Chianciano Terme; Orvieto; Orte; Roma Termini'),
  via('i07-bari', 'fr-caserta', 'Roma Termini; Caserta; Benevento; Foggia; Bari Centrale; Lecce'),
  via('i07-taranto', 'fr-taranto', 'Napoli Centrale; Salerno; Battipaglia; Potenza Centrale; Ferrandina Scalo-Matera; Metaponto; Taranto'),
  via('i08-calabria', 'ic-calabria', 'Roma Termini; Formia-Gaeta; Aversa; Napoli Centrale; Salerno; Sapri; Paola; Lamezia Terme Centrale; Rosarno; Villa San Giovanni; Reggio di Calabria Centrale'),
  via('i08-tropea', 'ic-calabria-2', 'Lamezia Terme Centrale; Vibo Marina; Tropea; Nicotera; Rosarno'),
  via('i08-sibari', 'fr-calabria-2', 'Paola; Sibari'),
  via('i09-ionian', 'ic-ionica', 'Taranto; Metaponto; Sibari; Crotone; Catanzaro Lido; Roccella Jonica; Reggio di Calabria Centrale'),
  via('i10-palermo', 'icn-sicilia-pa', "Messina Centrale; Milazzo; Sant'Agata di Militello; Cefalù; Palermo Centrale"),
  via('i10-siracusa', 'icn-sicilia-sr', 'Messina Centrale; Taormina-Giardini; Catania Centrale; Siracusa'),
  via('i11-france', 'ec-francia', 'Milano Porta Garibaldi; Torino Porta Susa; Oulx - Cesana - Claviere - Sestriere; Bardonecchia'),
  via('i12-simplon', 'ec-sempione', 'Milano Centrale; Arona; Domodossola'),
  via('i12-chiasso', 'ec-gottardo', 'Milano Centrale; Como San Giovanni'),
  via('i13-brennero', 'ec-brennero', 'Bologna Centrale; Verona Porta Nuova; Bolzano; Brennero'),
  via('i13-tarvisio', 'nj-austria', 'Roma Termini; Firenze Santa Maria Novella; Bologna Centrale; Venezia Mestre; Udine; Tarvisio Boscoverde'),
  via('i14-opicina', 'fvg-op', 'Trieste Centrale; Villa Opicina'),
  via('sicily-inland', 'sic-cl', 'Palermo Centrale; Caltanissetta Xirbi; Catania Centrale'),
  via('sardinia-main', 'sar-gf', 'Cagliari; Oristano; Macomer; Olbia'),
];

// Sections in scope of the design without passenger trains in the timetable of 13 December 2026: [English, Chinese, Japanese].
// Buses run on them, or nothing does. A line is drawn up to the last station with trains.
export const closed = {
  works: [
    ['Pont-Saint-Martin – Aosta', 'Primolano – Bassano del Grappa', 'Como – Lecco', 'Bra – Cavallermaggiore', 'Bozzolo – Mantova', 'Ponte San Pietro – Bergamo', 'Triuggio – Villasanta (S7)', 'Laveno-Mombello – Sesto Calende', 'Maniago – Gemona', 'Bologna – Budrio',
      'Codigoro – Ferrara', 'Lugo – Lavezzola', 'Cecina – Saline di Volterra', 'Città di Castello – Sansepolcro', 'Perugia Ponte San Giovanni – Todi – Terni',
      'Montebello – Catalano (Roma – Viterbo)', 'Fossanova – Terracina', 'Termoli – Campobasso', 'Sulmona – Carpinone', 'Mercato San Severino – Avellino – Benevento',
      'Cancello – Benevento (EAV)', 'Napoli – Casoria Arpino-Volla · Pomigliano – Acerra (EAV)', 'Benevento – Foggia (local trains)', 'Foggia – Melfi', 'Barletta – Spinazzola', 'Sicignano – Lagonegro', 'Andria Sud – Barletta', 'Avigliano – Altamura (FAL)', 'Gioia del Colle – Altamura – Spinazzola', 'Gioia Tauro – Palmi · Cinquefrondi', 'Catanzaro Città – Soveria Mannelli',
      'Caltagirone – Gela', 'Linguaglossa – Riposto (Circumetnea)', 'Decimomannu – Iglesias · Carbonia', 'Monserrato – Senorbì'],
    ['Trains did not run when checked, or buses replaced them', '核查时无列车运行或由巴士替代', '確認時に列車の運行がない、またはバス代行の区間'],
  ],
  systems: [
    ['Tram Messina', 'Tram Roma 5 · 14 · 19 (Porta Maggiore – Gerani)', 'Tram Torino 10 (Statuto – Massari) · 18', 'Roma Termini – Centocelle'],
    ['City lines without trains or trams when checked', '核查时没有列车或电车运行的城市线路', '確認時に運行していなかった都市の路線'],
  ],
  building: [
    ['Tram Bologna', 'Bergamo T2', 'Padova SIR2 · SIR3', 'Napoli Tribunale (Linea 1)'],
    ['Not yet open', '尚未开通', '未開業'],
  ],
};

// The stations of these sections, where the timetable has buses only. check.mjs does not expect trains there.
export const withoutTrains = [
  'Châtillon-Saint-Vincent', 'Verrès', 'Nus', 'Hône-Bard', 'Donnas', 'Aosta / Aoste',
  'San Marino', 'Carpanè - Valstagna', 'Cismon del Grappa', 'San Nazario', 'Solagna',
  'Bergamo Ospedale', 'Marcaria', 'San Michele in Bosco', 'Ospitaletto Mantovano', 'Castellucchio',
  'Fanna - Cavasso', 'Meduno', 'Bologna Via Larga', 'Bologna Zanolini', 'Bologna Roveri', "Ca' dell'Orbo", 'Castenaso Stellina', 'Castenaso',
  'Todi Ponte Rio', 'Avellino', 'Montecalvo-Buonalbergo-Casalbore', 'Savignano-Greci', 'Montaguto-Panni', 'Orsara di Puglia', 'Bovino-Deliceto',
  'Ordona', 'Ascoli Satriano', "Candela-Sant'Agata di Puglia", "Ripabottoni-Sant'Elia", 'Casacalenda-Guardialfiera', 'Larino',
  'Siliqua', 'Villamassargia-Domusnovas', 'Carbonia Serbariu', 'Iglesias',
];
