// Reads the curated China map, outside a browser, for the offline route tools.
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

export const defaultMapFile = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../data/china/map.js');

// Runs the classic script in an isolated context and returns the record it registers through RailMaps.add.
export function readChinaMap(file = defaultMapFile) {
  let record = null;
  const context = vm.createContext({ RailMaps: { add: r => { record = r; } } });
  vm.runInContext(fs.readFileSync(file, 'utf8'), context, { filename: file });
  if (!record) throw new Error(`${file} did not register a map with RailMaps.add`);
  return record;
}
