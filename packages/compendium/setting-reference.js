import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// Read the reviewed campaign documents once on the server. Never publish raw conversion bundles.
function document(name) {
  return readFileSync(resolve(import.meta.dirname, '../../docs', name + '.md'), 'utf8').split(/\r?\n/)
}

function plain(text) {
  return text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\*\*|\*(\S[^*]*?)\*/g, '$1').trim()
}

const cells = line => line.slice(1, -1).split('|').map(plain)
const slug = name => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '')

const groups = {
  'Campaign technology and faction access': 'setting',
  'Character creation at a glance': 'character-creation',
  'Character options': 'character-options',
  'Starting equipment': 'starting-equipment',
  'Equipment availability': 'availability',
  'Encounter procedures': 'encounter',
  'Rules precedence and encounter exceptions': 'setting',
}

function chapters() {
  const entries = []
  let kind, current, header
  const startingSources = []
  for (const line of document('fallout-ruleset')) {
    if (line === '## Detailed rules and adjudication record') break
    if (!line) continue
    const heading = /^(#{2,3}) (.+)/.exec(line)
    if (heading) {
      const [, depth, name] = heading
      if (depth.length === 2) kind = groups[name]
      if (!kind) throw new Error('Unclassified campaign chapter: ' + name)
      header = null
      current = { id: 'campaign.guide.' + slug(name), name, kind, entries: [], notes: [], citations: [] }
      entries.push(current)
      continue
    }
    if (!current || line.startsWith('#### ')) continue
    if (line.includes('[Adjudication log]') && (current.name === 'Sources' || line.startsWith('['))) continue
    if (current.name === 'Sources') {
      startingSources.push(plain(line.slice(2)))
    } else if (line.startsWith('|')) {
      const values = cells(line)
      if (!header) header = values
      else if (!line.startsWith('| ---')) {
        if (header.length !== values.length) throw new Error('Invalid campaign row: ' + line)
        const [label, ...rest] = values
        const text = rest.map((value, index) => {
          if (values.length === 2) return value
          const key = header[index + 1]
          if (header[0] === 'Score') return `Score ${key} costs ${value}`
          if (key === 'Access in play' || key === 'Starting access') return value
          return (key.includes('PL') ? 'PL' : key) + ' ' + value
        }).join(' · ')
        current.entries.push([header[0] === 'Campaign PL' ? 'PL ' + label : label, text])
      }
    } else {
      header = null
      if (/^(\*[^*]+\*|Source:|Sources for)/.test(line)) {
        current.citations.push(plain(line.split(/ \[/)[0]))
      } else {
        current.notes.push(plain(line.replace(/^- /, '')))
      }
    }
  }

  return entries.filter(entry => entry.entries.length || entry.notes.length).map(entry => {
    const { name, entries, notes, citations, kind } = entry
    if (kind === 'starting-equipment') citations.push(...startingSources)
    const description = entries.length ? entries[0][0] + ' · ' + entries[0][1] : notes.shift()
    return {
      id: entry.id, name, kind, eligibility: 'campaign-procedure', description,
      entries: entries.slice(1), notes,
      source: { file: 'Fallout campaign ruleset', section: name, citations },
    }
  })
}

export const settingRules = chapters()
export const availability = settingRules.filter(entry => entry.kind === 'availability').map(entry => ({
  ...entry, id: entry.id.replace('guide', 'availability'), stockUnit: 'reference',
}))
