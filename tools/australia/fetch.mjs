import { createWriteStream } from 'node:fs';
import { access, mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const folder = path.resolve(process.argv[2] ?? 'downloads/australia');
const wa = 'https://public-services.slip.wa.gov.au/public/rest/services/SLIP_Public_Services/Transport/MapServer';
const act = 'https://services1.arcgis.com/E5n4f1VY84i0xSjy/ArcGIS/rest/services';
const ga = 'https://services.ga.gov.au/gis/rest/services/Foundation_Rail_Infrastructure/MapServer';
const exists = file => access(file).then(() => true, () => false);

async function download(file, url) {
  const destination = path.join(folder, file);
  if (await exists(destination)) return;
  const response = await fetch(url, { signal: AbortSignal.timeout(240000) });
  if (!response.ok) throw new Error(`${response.status} downloading ${file}`);
  const temporary = destination + '.part';
  await pipeline(Readable.fromWeb(response.body), createWriteStream(temporary));
  await rename(temporary, destination);
}

function query(layer, where, outFields, extra = {}) {
  return `${layer}/query?${new URLSearchParams({ where, outFields, outSR: '4326', f: 'geojson', ...extra })}`;
}

async function geospatial(file, url) {
  const destination = path.join(folder, file);
  if (await exists(destination)) {
    const cached = JSON.parse(await readFile(destination, 'utf8'));
    if (Array.isArray(cached.features)) return cached;
  }
  const response = await fetch(url, { signal: AbortSignal.timeout(120000) });
  if (!response.ok) throw new Error(`${response.status} fetching ${file}`);
  const layer = await response.json();
  if (!Array.isArray(layer.features)) throw new Error(`${file}: ${layer.error?.message ?? 'no feature collection'}`);
  await writeFile(destination + '.part', JSON.stringify(layer));
  await rename(destination + '.part', destination);
  return layer;
}

async function paginated(name, layer, where, fields) {
  for (let offset = 0; ; offset += 2000) {
    const url = query(layer, where, fields, { orderByFields: 'objectid', resultOffset: offset, resultRecordCount: 2000 });
    const page = await geospatial(`${name}-${offset}.geojson`, url);
    if (page.features.length < 2000 && !page.properties?.exceededTransferLimit) return;
  }
}

await mkdir(folder, { recursive: true });
const downloads = [
  ['nsw.zip', 'https://opendata.transport.nsw.gov.au/data/dataset/d1f68d4f-b778-44df-9823-cf2fa922e47f/resource/67974f14-01bf-47b7-bfa5-c7f2f8a950ca/download/full_greater_sydney_gtfs_static_0.zip'],
  ['vic.zip', 'https://data.ptv.vic.gov.au/downloads/gtfs.zip'],
  ['qld.zip', 'https://gtfsrt.api.translink.com.au/GTFS/SEQ_GTFS.zip'],
  ['sa.zip', 'https://gtfs.adelaidemetro.com.au/v1/static/latest/google_transit.zip'],
  ['land.geojson', 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_countries.geojson']
];
const spatial = [
  ['wa-routes.geojson', query(wa + '/15', "routetype IN ('Train','Transwa')", 'objectid,routetype,routename,servicenam,departure,destinatio')],
  ['wa-stops.geojson', query(wa + '/14', "stoptype IN ('Rail','Transwa')", 'objectid,stoptype,stopname,status')],
  ['act-routes.geojson', query(act + '/Transport_Canberra_Route/FeatureServer/0', "ROUTE_TYPE='Light Rail'", 'ROUTE_ID,ROUTE_NAME')],
  ['act-rail-stops.geojson', query(act + '/Transport_Canberra_Stop/FeatureServer/0', "STOP_TYPE='Light Rail Only'", 'STOP_ID,STOP_NAME')]
];
await Promise.all([
  ...downloads.map(([file, url]) => download(file, url)),
  ...spatial.map(([file, url]) => geospatial(file, url)),
  paginated('track', ga + '/1', "operational_status='Operational'", 'objectid,name,featuresubtype,track_gauge'),
  paginated('stations', ga + '/0', '1=1', 'objectid,name,operationalstatus,state,suburb')
]);
console.log(`Australia source files are ready in ${folder}`);
