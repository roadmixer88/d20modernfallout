// Search source records on disk so results include local changes and need no index.
import { sourceRecords } from '../packages/compendium/analysis/sources.js'
import { parseArgs } from 'node:util'

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    kind: { type: 'string' },
    text: { type: 'boolean' },
    json: { type: 'boolean' },
    help: { type: 'boolean' },
  },
})
const query = positionals.join(' ').trim().toLowerCase()
if (values.help || (!query && !values.kind)) {
  console.log('node scripts/find-rule.js [name or ID fragment] [--kind exact-kind] [--text] [--json]')
  console.log('Use --text to include record contents and --json for full matches. Source records only.')
  process.exit(values.help ? 0 : 1)
}

const matches = []
for (const entry of sourceRecords()) {
  const { record } = entry
  if (values.kind && values.kind !== record.kind) continue
  const searchable = values.text ? JSON.stringify(record) : [record.name, record.id].join('\n')
  if (searchable.toLowerCase().includes(query)) matches.push(entry)
}

if (values.json) {
  console.log(JSON.stringify(matches, null, 2))
} else {
  console.log(matches.length + ' matching source records before campaign rulings and eligibility checks')
  for (const { file, sourcePdf, record } of matches) {
    const { name, id, kind, source } = record
    console.log([name, id, kind, sourcePdf, 'PDF ' + source.pdfPages.join(', '), source.section, file].join(' | '))
  }
}
