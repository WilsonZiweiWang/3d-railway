// The parts of the Census state outlines that are moved next to the mainland, and the parts that are not drawn.

// Insets, by the name the page shows on their frame. states: the Census NAME of each area moved. centre: [lon, lat] of the point
// that goes to `to`, the middle of the area's kept rings; its latitude is where the inset's shape is exactly true (Alaska's is
// 0.1° from Anchorage's). to: where the centre is drawn, settled by eye: under the mainland and no wider than it, so that the
// controls on the left hide nothing of Alaska in the starting view. Alaska's frame must stay south of the Rio Grande at 99.5° W, and
// Hawaii's south of Texas's southern tip (25.84° N).
export const insets = [
  { name: 'Alaska', states: ['Alaska'], centre: [-154.6, 61.3], to: [-115, 16.6] },
  { name: 'Hawaii', states: ['Hawaii'], centre: [-157.5, 20.6], to: [-92, 20.5] },
  { name: 'Puerto Rico', states: ['Puerto Rico'], centre: [-66.6, 18.2], to: [-72, 27] },
];

// Not drawn. {name} alone is a whole area of the Census file, by its NAME. {name, box}: every ring that lies wholly inside the box
// [west, south, east, north] goes, whatever its size and even with a station.
const territory = 'Not a state; the map shows the 50 states, the District of Columbia and Puerto Rico only.';
export const leftOut = [
  { name: 'American Samoa', why: territory },
  { name: 'Guam', why: territory },
  { name: 'Commonwealth of the Northern Mariana Islands', why: territory },
  { name: 'United States Virgin Islands', why: territory },
  { name: 'Aleutian Islands west of 180°', box: [172, 51, 180, 53.5], why: 'Their longitudes are positive, so drawn with the rest of Alaska they would stretch the inset across the whole map.' },
];
