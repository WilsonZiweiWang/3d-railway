// Hand-kept corrections to OpenStreetMap's National Rail route relations of 31 December 2026.

// Relations whose stops are incomplete or out of order, and whose stations other relations serve; and tourist trains.
export const leftOut = new Set([
  282109, 11040447, 138858, 173240, 173244, 285805, 289382, 289383, 289384, 917536, 1075201, 2755789, 4148120, 4231792, 6416291, 8607834, 9107253, 9775375, 9892127, 9897219, 10013394, 10013395, 11227361, 20750281, 20961932, 21501987,
  3224915, 3224917,       // The Jacobite, a steam train for tourists
]);

// Lines that end where they begin, or that have a name of their own.
export const renamed = {
  294987: 'ScotRail Cathcart Circle', 20047223: 'ScotRail Cathcart Circle', 20044083: 'ScotRail Fife Circle', 8863908: 'South Western Railway Kingston loop', 8863909: 'South Western Railway Kingston loop',
};

// Stations that the mapped trains skip or that a relation lacks: [relations, station, its neighbours]. With one neighbour the station goes after that end.
// Each is on that line and has the same kind of train on OpenStreetMap, but a single train need not call at all of them.
const rows = [
  [[22091344, 22091345], 'Clifton', 'Salford Crescent', 'Bolton'],
  [[7606212], 'Bempton', 'Bridlington', 'Filey'], [[7606212], 'Hunmanby', 'Bempton', 'Filey'],
  [[6386362], 'Mirfield', 'Brighouse', 'Dewsbury'], [[6386362], 'Ravensthorpe', 'Mirfield', 'Dewsbury'],
  [[6386362], 'Rochdale', 'Castleton', 'Todmorden'], [[6386362], 'Smithy Bridge', 'Rochdale', 'Todmorden'], [[6386362], 'Littleborough', 'Smithy Bridge', 'Todmorden'], [[6386362], 'Walsden', 'Littleborough', 'Todmorden'],
  [[6386361, 6386362], 'Hebden Bridge', 'Todmorden', 'Mytholmroyd'], [[6386361], 'Low Moor', 'Halifax', 'Bradford Interchange'],
  [[6384191], 'Church Fenton', 'Micklefield', 'York'],
  [[2313358, 10865338], 'Foxfield', 'Kirkby-in-Furness', 'Green Road'], [[2313358, 10865338], 'Silecroft', 'Millom', 'Bootle'], [[2313358, 10865338], 'Drigg', 'Ravenglass', 'Seascale'],
  [[22139489, 22139490], 'Stanlow and Thornton', 'Ellesmere Port', 'Ince and Elton'],
  [[9388690], 'Ardwick', 'Manchester Piccadilly', 'Reddish North'], [[9388690], 'Belle Vue', 'Ardwick', 'Reddish North'], [[9388690], 'Ryder Brow', 'Belle Vue', 'Reddish North'],
  [[9388690], 'Strines', 'Marple', 'Edale'], [[9388690], 'New Mills Central', 'Strines', 'Edale'], [[9388690], 'Chinley', 'New Mills Central', 'Edale'], [[9388690], 'Bamford', 'Hope', 'Hathersage'],
  [[22133349], 'Halewood', 'Liverpool South Parkway', 'Hough Green'], [[22133348, 22133349], 'Widnes', 'Hough Green', 'Warrington West'], [[22133348, 22133349], 'Sankey for Penketh', 'Widnes', 'Warrington West'],
  [[9837230, 9837231], 'Willington', 'Burton-on-Trent', 'Derby'], [[9837230, 9837231], 'Wilnecote', 'Tamworth', 'Birmingham New Street'], [[6409013, 20686452], 'Polesworth', 'Atherstone', 'Tamworth'],
  [[20154886, 20154887], 'Bordesley', 'Birmingham Moor Street', 'Small Heath'],
  [[571753, 20656435], 'Saunderton', 'Princes Risborough', 'High Wycombe'], [[571753, 20656435], 'Sudbury & Harrow Road', 'Northolt Park', 'Wembley Stadium'],
  [[20670490, 20670491], 'Freshford', 'Bath Spa', 'Bradford-on-Avon'], [[20670490, 20670491], 'Avoncliff', 'Freshford', 'Bradford-on-Avon'],
  [[125414, 9774000], 'Ivybridge', 'Totnes', 'Plymouth'], [[20675709, 20675710], 'Pilning', 'Severn Tunnel Junction', 'Patchway'],
  [[9897351, 9897352], 'West Dulwich', 'Herne Hill', 'Sydenham Hill'], [[9897351, 9897352], 'Brixton', 'Herne Hill'], [[9897351, 9897352], 'London Victoria', 'Brixton'],
  [[9940827, 9940828], 'Shippea Hill', 'Ely', 'Brandon'], [[9940827, 9940828], 'Harling Road', 'Thetford', 'Eccles Road'], [[9940827, 9940828], 'Spooner Row', 'Attleborough', 'Wymondham'],
  [[19877919, 19877924], 'Golf Street', 'Carnoustie', 'Monifieth'], [[19877919, 19877924], 'Barry Links', 'Golf Street', 'Monifieth'], [[19877919, 19877924], 'Balmossie', 'Monifieth', 'Broughty Ferry'],
  [[8646997, 8646998], 'Chessington North', 'Tolworth'], [[8646997, 8646998], 'Chessington South', 'Chessington North'], [[8863160, 8863161], 'Weybridge', 'Addlestone'],
  [[8607835], 'Ashtead', 'Epsom', 'Effingham Junction'], [[8607835], 'Leatherhead', 'Ashtead', 'Effingham Junction'], [[8607835], 'Bookham', 'Leatherhead', 'Effingham Junction'],
  [[14094029, 14094293, 12660300, 12660354], 'Headbolt Lane', 'Rainford'], [[237386, 4234434], 'Cleethorpes', 'Grimsby Town'],
  [[6357828], 'Greenfield', 'Mossley', 'Slaithwaite'], [[6357828], 'Marsden', 'Greenfield', 'Slaithwaite'], [[6357828], 'Deighton', 'Huddersfield', 'Dewsbury'],
];
export const added = new Map();
for (const [relations, ...row] of rows) for (const id of relations) added.set(id, [...added.get(id) ?? [], row]);

// Trains without a usable relation. Those of Hull Trains and Grand Central call where the operators' own leaflets say; the others are local lines, with the stations on them in order.
const train = (category, brand, operator, ...names) => ({ category, brand, operator, names });
export const extras = [
  train('intercity', 'Hull Trains', 'Hull Trains', "London King's Cross", 'Grantham', 'Retford', 'Doncaster', 'Selby', 'Howden', 'Brough', 'Hull Paragon Interchange', 'Cottingham', 'Beverley'),
  train('intercity', 'Grand Central', 'Grand Central', "London King's Cross", 'Peterborough', 'Doncaster', 'Pontefract Monkhill', 'Wakefield Kirkgate', 'Mirfield', 'Brighouse', 'Halifax', 'Low Moor', 'Bradford Interchange'),
  train('regional', 'Northern', 'Northern', 'Leeds', 'Cross Gates', 'Garforth', 'East Garforth', 'Micklefield', 'South Milford', 'Selby', 'Howden', 'Gilberdyke', 'Brough', 'Hull Paragon Interchange'),
  train('regional', 'Northern', 'Northern', 'York', 'Selby', 'Wressle', 'Howden', 'Eastrington', 'Gilberdyke', 'Broomfleet', 'Brough', 'Ferriby', 'Hessle', 'Hull Paragon Interchange'),
  train('regional', 'Northern', 'Northern', 'Sheffield', 'Meadowhall Interchange', 'Doncaster', 'Hatfield & Stainforth', 'Thorne North', 'Goole', 'Saltmarshe', 'Gilberdyke', 'Brough', 'Hull Paragon Interchange'),
  train('regional', 'Northern', 'Northern', 'Liverpool Lime Street', 'Edge Hill', 'Wavertree Technology Park', 'Broad Green', 'Roby', 'Huyton', 'Prescot', 'Eccleston Park', 'Thatto Heath', 'St Helens Central', 'Garswood', 'Bryn', 'Wigan North Western'),
  train('regional', 'East Midlands Railway', 'East Midlands Railway', 'Crewe', 'Alsager', 'Kidsgrove', 'Longport', 'Stoke-on-Trent', 'Longton', 'Blythe Bridge', 'Uttoxeter', 'Tutbury and Hatton', 'Peartree', 'Derby'),
  train('regional', 'GWR', 'Great Western Railway', 'Oxford', 'Tackley', 'Heyford', "King's Sutton", 'Banbury'),
  train('regional', 'Greater Anglia', 'Greater Anglia', 'Ipswich', 'Stowmarket', 'Bury St Edmunds', 'Soham', 'Ely', 'Manea', 'March', 'Whittlesea', 'Peterborough'),
  train('regional', 'West Midlands Railway', 'West Midlands Trains', 'Stourbridge Junction', 'Stourbridge Town'),
];

// Eurostar calls nowhere else in Britain.
const eurostar = (name, point) => ({ category: 'highSpeed', brand: 'Eurostar', operator: 'Eurostar', profile: 'highSpeed', end: { name, point } });
export const abroad = [eurostar('Paris Gare du Nord', [2.3553, 48.8809]), eurostar('Bruxelles-Midi', [4.3366, 50.8357]), eurostar('Amsterdam Centraal', [4.9003, 52.3791])];

// Whitehaven Tunnel has been shut since July 2025 and no date is set for it to reopen; buses run between these two stations.
export const broken = [['Corkickle', 'Whitehaven']];
