import { readFileSync, readdirSync } from 'node:fs'

// Keep the pilot and conversions in the same search space without importing them into Vite.
export function* sourceRecords() {
  const root = new URL('../../../rules/', import.meta.url)
  const files = readdirSync(new URL('converted/', root))
    .filter(name => name.endsWith('.json') && !name.endsWith('.schema.json'))
    .sort()
    .map(name => 'converted/' + name)
  for (const file of ['core-pilot.json', ...files]) {
    const { sourcePdf, records } = JSON.parse(readFileSync(new URL(file, root), 'utf8'))
    for (const record of records) yield { file: 'rules/' + file, sourcePdf, record }
  }
}
