// Legs between stops, "from|to", that are far longer by rail than in a straight line and were checked by hand on 29 December 2026.
// For each the drawn length is close to the shortest possible one over any track (in km below), and the timetable allows it.
export const reviewed = [
  'Brest|Quimper',                                        // 103, shortest 102: by Landerneau and Châteaulin
  'Chazay - Marcilly|Lyon Vaise',                         // 23, shortest 21: by Saint-Germain-au-Mont-d'Or
  'Clermont-Ferrand|Lyon Part Dieu',                      // 222, shortest 217: by Saint-Germain-des-Fossés and Roanne
  'Dijon|Dijon Porte Neuve',                              // 8, shortest 7: the line to Is-sur-Tille leaves southwards and goes round the city
  'Groisy - Thorens - La Caille|La Roche-sur-Foron',      // 23, shortest 21: the climb over Évires
  "Lachaud-Curmilhac|Saint-Georges-d'Aurac",              // 19, shortest 19: a winding mountain line
  'Limoges Bénédictins|Limoges Montjovis',                // 5, shortest 4: round the north of the city
  'Luçon|La Rochelle',                                    // 66, shortest 64: by Velluire and Marans
  'Marvejols|Mende',                                      // 35, shortest 34: by Le Monastier
  'Pont de Dore|Thiers',                                  // 12, shortest 10
  'Provenchères-sur-Fave|Saales',                         // 11, shortest 10
  'Voiron|La Tour-du-Pin',                                // 48, shortest 46: by Rives and Saint-André-le-Gaz
];
