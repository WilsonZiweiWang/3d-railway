// Official services that the map leaves out, and why: tourist, heritage and seasonal services, services that run only for events,
// people movers wholly inside an airport, a feature that is no service, and lines that closed. {agency} alone is all the agency's services.
// official: false marks a line that the federal data lacks, listed so that it is not taken from OpenStreetMap either.
const event = 'Runs only for events; regular trains serve its stations.';

export const leftOut = [
  // Seasonal, tourist and heritage
  { agency: 'Amtrak', route: 'Winter Park Express', why: 'A ski train: Thursdays to Sundays in winter only (8 January to 29 March 2026, plus holiday runs).', source: 'https://media.amtrak.com/2025/11/winter-park-express-continues-its-success-for-winter-2025-26-kicks-off-on-december-19/' },
  { agency: 'Loop Trolley Transportation Development District', why: 'Runs Thursday to Sunday from 30 April to 31 October only.', source: 'https://looptrolley.com/' },
  { agency: 'Massachusetts Bay Transportation Authority', route: 'CapeFLYER', why: 'Runs on summer weekends only, from Memorial Day to Labor Day.', source: 'https://www.wbur.org/news/2026/05/22/capeflyer-train-boston-cape-cod-schedule-fare-food-dogs' },
  { agency: 'San Diego Metropolitan Transit System', route: 'Silver', why: 'A vintage trolley that runs only on selected holidays.', source: 'https://www.sdmts.com/transit-services/vintage-trolley' },
  ...['Coastal Classic', 'Glacier Discovery'].map(route => ({ agency: 'Alaska Railroad', route, official: false, why: 'Runs in summer only (mid-May to mid-September).', source: 'https://www.alaskarailroad.com/ride-a-train/schedules' })),
  { agency: 'Cambria County Transit Authority', route: 'Inclined Plane', why: 'Closes each winter; passenger service is suspended until spring 2027.', source: 'https://www.inclinedplane.org/' },

  // Only for events
  { agency: 'Massachusetts Bay Transportation Authority', route: 'Foxboro Event Service', why: 'Runs only for events at Gillette Stadium.', source: 'https://www.patriots.com/news/mbta-commuter-rail-and-keolis-to-run-special-event-train-service-to-new-england-patriots-home-games-all-season-long' },
  { agency: 'New Jersey Transit Corporation', route: 'MRL', why: 'The Meadowlands Rail Line runs only for major events at MetLife Stadium.', source: 'https://en.wikipedia.org/wiki/Meadowlands_Rail_Line' },
  ...['Event-Blue', 'Event-Green', 'Event-Orange', 'Event-Special'].map(route => ({ agency: 'Santa Clara Valley Transportation Authority', route, why: event, source: 'https://www.vta.org/go/event-service/levis' })),
  { agency: 'San Diego Metropolitan Transit System', route: 'MTG Event Line', why: 'Runs only during Comic-Con, between Balboa Avenue and 12th & Imperial.', source: 'https://www.sdmts.com/inside-mts/media-center/news-releases/fans-can-summon-their-ride-comic-con-magic-gathering-event' },

  // People movers wholly inside an airport (ruling R20: those that link an airport with a public rail station outside it are in)
  { agency: 'Hillsborough Area Regional Transit Authority', route: 'Sky', why: 'SkyConnect, the airport\'s people mover between its terminal, economy garage and rental car center.', source: 'https://news.tampaairport.com/tampa-international-dedicates-skyconnect-new-rental-car-center/' },

  // Not a service
  { agency: 'Amtrak', route: 'Lincol Service Missouri River Runner', why: 'A feature of the Amtrak Routes layer covering the routes of the Lincoln Service and the Missouri River Runner together; both are on the map.', source: 'https://services.arcgis.com/xOi1kZaI0eWDREZv/arcgis/rest/services/NTAD_Amtrak_Routes/FeatureServer/0' },

  // Closed
  { agency: 'Denver Regional Transportation District', route: 'D', why: 'The D Line is not running, and RTD discontinues it for good once the Downtown Rail Reconstruction Project is complete.', source: 'https://www.rtd-denver.com/service-changes/final-september-2026-service-changes' },
  { agency: 'Metro Transit', route: 'Northstar', official: false, why: 'The Northstar commuter line closed; the last trains ran on 4 January 2026.', source: 'https://www.cbsnews.com/minnesota/news/northstar-commuter-rail-farewell-ride/' },
  { agency: 'District Department of Transportation', route: 'DC Streetcar', official: false, why: 'The DC Streetcar closed; its last day was 31 March 2026.', source: 'https://wtop.com/dc/2026/03/tuesday-is-your-last-chance-to-take-a-ride-on-the-dc-streetcar/' },
];
