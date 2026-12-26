const inventoryKinds = new Set(['corridor', 'system', 'branch', 'stop', 'construction']);
const passengerStatuses = new Set(['open', 'suspended', 'construction']);
const passengerModes = new Set([
  'rail', 'train', 'high_speed', 'intercity', 'regional', 'commuter', 'suburban',
  'metro', 'subway', 'light_rail', 'tram', 'streetcar', 'monorail', 'funicular',
  'cable', 'people_mover', 'narrow_gauge'
]);

function hasText(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

// Adapters must first exclude seasonal, heritage-only, tourist-only and internal
// airport-only shuttles. Mode and publicYearRound cannot identify those by themselves.
export function isPassenger({ status, publicYearRound, mode }) {
  return publicYearRound === true && passengerStatuses.has(status) && passengerModes.has(mode);
}

// The caller supplies only services that matched track. For suspended services
// and construction, publicYearRound describes the intended passenger service.
export function audit(expected, services, omissions = {}) {
  const inventory = new Map();
  const covered = new Set();
  const errors = [];

  for (const { id, kind } of expected) {
    if (!hasText(id) || !inventoryKinds.has(kind)) {
      errors.push(`Invalid inventory row: ${id} (${kind})`);
      continue;
    }
    if (inventory.has(id)) {
      errors.push(`Duplicate inventory ID: ${id}`);
      continue;
    }
    inventory.set(id, kind);
  }

  for (const service of services) {
    const { inventoryIds, status, officialRef } = service;
    if (!isPassenger(service)) continue;
    if (!Array.isArray(inventoryIds) || inventoryIds.length === 0) {
      errors.push('Mapped service has no inventory IDs');
      continue;
    }
    if (!hasText(officialRef)) {
      errors.push(`Missing official evidence for mapped service: ${inventoryIds.join(', ')}`);
      continue;
    }
    for (const id of inventoryIds) {
      const kind = inventory.get(id);
      if (!kind) {
        errors.push(`Unknown inventory ID on mapped service: ${id}`);
        continue;
      }
      if ((status === 'construction') === (kind === 'construction')) covered.add(id);
    }
  }

  const missing = [];
  for (const [id, kind] of inventory) {
    if (covered.has(id)) continue;
    missing.push(id);
    if (kind === 'corridor' || kind === 'system') errors.push(`Missing ${kind}: ${id}`);
    if (!Object.hasOwn(omissions, id) || !hasText(omissions[id])) {
      errors.push(`Undocumented omission: ${id}`);
    }
  }

  return { eligible: errors.length === 0, missing, errors };
}
