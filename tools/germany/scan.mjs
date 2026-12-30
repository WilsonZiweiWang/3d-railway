// Reads the rows wanted from one very large GTFS table, splitting the file between worker threads.
// It reads plain rows only: a quoted field is an error, as a quoted line break could span two parts.
import { closeSync, fstatSync, openSync, readSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';

const CHUNK = 1 << 24, SMALL = 1 << 22, NEWLINE = 10, QUOTE = 34;

function header(file) {
  const fd = openSync(file, 'r');
  try {
    const buffer = Buffer.alloc(65536), size = readSync(fd, buffer, 0, buffer.length, 0);
    const end = buffer.subarray(0, size).indexOf(NEWLINE);
    if (end < 0) throw new Error('No header row in ' + file);
    const columns = buffer.toString('utf8', 0, end).replace(/^\uFEFF/, '').replace(/\r$/, '').split(',');
    return { columns, body: end + 1, size: fstatSync(fd).size };
  } finally {
    closeSync(fd);
  }
}

// A part owns each row that starts inside [from, to). It skips the row under way at its start, unless
// a row begins there, and finishes the last row past its end.
function readPart({ file, from, to, body, count, key, picks, wanted, numeric }) {
  const fd = openSync(file, 'r'), found = [];
  try {
    let position = from === body ? from : from - 1, rest = Buffer.alloc(0), skip = from !== body;
    for (;;) {
      const buffer = Buffer.allocUnsafe(rest.length + CHUNK);
      rest.copy(buffer);
      const read = readSync(fd, buffer, rest.length, CHUNK, position + rest.length);
      const data = buffer.subarray(0, rest.length + read);
      let start = 0, lastKey, lastWanted = false;
      while (skip || position + start < to) {
        let end = data.indexOf(NEWLINE, start);
        if (end < 0) {
          if (read || start === data.length) break;
          end = data.length;
        }
        if (skip) skip = false;
        else if (end > start) {
          const line = data.toString('utf8', start, data[end - 1] === 13 ? end - 1 : end);
          if (line.includes('"')) throw new Error('Unexpected quoted field in ' + file);
          let a = 0;
          for (let i = 0; i < key; i++) a = line.indexOf(',', a) + 1;
          const b = line.indexOf(',', a), id = b < 0 ? line.slice(a) : line.slice(a, b);
          if (id !== lastKey) { lastKey = id; lastWanted = wanted.has(id); }
          if (lastWanted) {
            const values = line.split(',');
            if (values.length !== count) throw new Error('Wrong field count in ' + file);
            if (!numeric) found.push([id, ...picks.map(i => values[i])]);
            else {
              if (found.at(-1)?.id !== id) found.push({ id, values: [] });
              for (const i of picks) {
                const value = values[i] === '' ? NaN : Number(values[i]);
                if (!Number.isFinite(value)) throw new Error('Expected a number in ' + file + ': ' + line);
                found.at(-1).values.push(value);
              }
            }
          }
        }
        start = end + 1;
      }
      if (!read || !skip && position + start >= to) return found;
      rest = data.subarray(start);
      position += start;
    }
  } finally {
    closeSync(fd);
  }
}

async function readAll(file, key, wanted, columns, parts, numeric) {
  const { columns: names, body, size } = header(file);
  const at = name => {
    const index = names.indexOf(name);
    if (index < 0) throw new Error('Missing column ' + name + ' in ' + file);
    return index;
  };
  const job = { file, body, count: names.length, key: at(key), picks: columns.map(at), wanted, numeric };
  parts ??= size < SMALL ? 1 : Math.min(12, availableParallelism());
  const edge = i => body + Math.floor((size - body) * i / parts);
  const jobs = Array.from({ length: parts }, (_, i) => ({ ...job, from: edge(i), to: edge(i + 1) }))
    .filter(({ from, to }) => to > from);
  if (jobs.length < 2) return jobs.flatMap(readPart);
  const results = await Promise.all(jobs.map(workerData => new Promise((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url), { workerData });
    worker.once('message', resolve);
    worker.once('error', reject);
    worker.once('exit', code => reject(new Error('Reader stopped with code ' + code)));
  })));
  return results.flat();
}

// Rows whose `key` column is in `wanted`, as [key, ...values of columns], in file order.
export const scan = (file, key, wanted, columns, parts) => readAll(file, key, wanted, columns, parts, false);

// The same for number columns, as Map(key -> [first row's columns, second row's columns, ...] in one flat list).
export async function scanNumbers(file, key, wanted, columns, parts) {
  const found = new Map();
  for (const { id, values } of await readAll(file, key, wanted, columns, parts, true)) {
    const before = found.get(id);
    found.set(id, before ? before.concat(values) : values);
  }
  return found;
}

if (!isMainThread && workerData?.picks) parentPort.postMessage(readPart(workerData));
