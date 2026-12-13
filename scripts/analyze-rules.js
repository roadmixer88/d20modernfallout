import { parseArgs } from 'node:util'
import { buildIndex, search, summarize, topics } from '../packages/compendium/analysis/index.js'

const strings = ['collection', 'subject', 'mechanic', 'topic', 'target', 'trigger', 'kind', 'related', 'id', 'ruling',
  'operation', 'modifier', 'stacking']
const flags = ['published', 'uncertain', 'reviewed', 'pilot', 'json', 'summary', 'help']
const { values } = parseArgs({
  options: Object.fromEntries([...strings, ...flags].map(key => [key, { type: flags.includes(key) ? 'boolean' : 'string' }])),
})
if (values.help) {
  console.log('node scripts/analyze-rules.js [filters] [--summary] [--json]')
  console.log('Mechanics:', Object.keys(topics).join(', '))
  console.log('--collection source (default), rules or equipment. --pilot restricts results to curated pilot facts. --reviewed shows resolved flags.')
  console.log('Exact filters:', strings.map(key => '--' + key + ' VALUE').join(' '))
  console.log('--uncertain shows flagged evidence. --published requires an exact campaign ID match, independent of eligibility.')
  console.log('--ruling matches decisions explicitly attached to a pilot fact. --kind uses source kinds.')
  console.log('Use --related ID for incoming and outgoing source links. Use --json for evidence and campaign details.')
  process.exit(0)
}
if (values.mechanic && !Object.hasOwn(topics, values.mechanic)) {
  console.error('Choose a mechanic from', Object.keys(topics).join(', '))
  process.exit(1)
}

const index = buildIndex(values.collection)
const results = search(index, values)
const summary = values.summary || Object.keys(values).length === 0

function describe(f) {
  const detail = [f.mechanic, f.target, f.trigger]
  if (f.base != null) detail.push('base ' + f.base + ' + floor(character level / 2)')
  if (f.hitDie) detail.push(f.hitDie)
  if (f.firstLevelMaximum) detail.push('first level ' + f.firstLevelMaximum)
  if (f.minimum) detail.push('minimum ' + f.minimum)
  if (f.cap) detail.push('cap ' + f.cap)
  if (f.levels) detail.push('levels ' + f.levels.join(', '))
  if (f.options) detail.push(Array.isArray(f.options) ? f.options.length + ' choices' : 'see list text')
  if (f.requiresPrerequisites) detail.push('prerequisites required')
  if (f.feet) detail.push(f.feet + ' ft')
  if (f.feetByClassLevel) detail.push('feet by level ' + JSON.stringify(f.feetByClassLevel))
  if (f.bonus != null) detail.push(typeof f.bonus === 'number' ? '+' + f.bonus : JSON.stringify(f.bonus))
  detail.push(f.type, f.condition, f.stacking, f.duration, f.frequency, f.cost, f.encoding,
    f.operation, f.sourceTarget, f.rulings?.join(', '), f.campaignNote, f.path, f.uncertainty, f.review?.basis)
  return detail.filter(Boolean).join(' · ')
}

if (values.json || summary) {
  console.log(JSON.stringify(summary ? summarize(results) : results, null, 2))
} else {
  console.log(results.length + ' records in ' + (values.collection ?? 'source') + '. Campaign matches use exact IDs only.')
  for (const entry of results) {
    const { id, name, kind, sourcePdf, source, publications, facts, links } = entry
    const status = publications.map(p => [p.collection, p.name, p.eligibility, ...p.rulings].filter(Boolean).join(' / '))
    console.log([id, name, kind, entry.classification.topic, entry.classification.subject, sourcePdf,
      source?.pdfPages?.length ? 'PDF ' + source.pdfPages.join(', ') : entry.file, source?.section,
      status.join(', ') || 'no exact campaign match'].join(' | '))
    for (const fact of facts) console.log('  ' + describe(fact))
    for (const effect of entry.effects) console.log('  ' + describe(effect))
    if (values.id || values.related) {
      for (const link of links.filter(l => !values.related || l.id === values.related)) {
        console.log('  ' + (link.reverse ? '<- ' : '-> ') + link.relation + ' ' + link.id)
      }
    }
  }
}
