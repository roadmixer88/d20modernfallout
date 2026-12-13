import { listCampaignRules } from '../campaign-rules.js'
import { listCampaignEquipment } from '../campaign-equipment.js'
import { sourceRecords } from './sources.js'
import { annotations } from './annotations.js'
import { progression } from './progression.js'
import { bonusFeats } from './bonus-feats.js'
import { applyReview } from './review.js'
import { classify } from './domains.js'
import { extract } from './extract.js'
import { normalizeEffect } from './vocabulary.js'

export const topics = {
  effect: [],
  'action-points': ['advancement', 'resources'],
  'hit-points': ['health', 'statistics'],
  'bonus-feats': ['advancement', 'character-options'],
  'skill-bonuses': ['skills', 'modifiers'],
  darkvision: ['senses', 'character-options'],
}

function publication(item, collection) {
  return {
    collection, name: item.name, kind: item.kind, eligibility: item.eligibility,
    rulings: item.rulings ?? [], description: item.description,
  }
}

// Only an exact ID produces a campaign match. Never infer eligibility from a source or name.
export function buildIndex(collection = 'source') {
  const catalogs = { rules: listCampaignRules(), equipment: listCampaignEquipment() }
  if (collection !== 'source' && !Object.hasOwn(catalogs, collection)) throw new Error('Unknown collection ' + collection)
  const inputs = collection === 'source' ? sourceRecords() : catalogs[collection].map(record => ({
    file: 'campaign/' + collection, sourcePdf: record.source?.file, record,
  }))
  const records = new Map()
  const entries = new Map()
  for (const { file, sourcePdf, record } of inputs) {
    const { id, name, kind, source } = record
    if (!id || records.has(id)) throw new Error('Missing or duplicate source ID ' + id)
    records.set(id, record)
    const classification = classify(record, file)
    entries.set(id, { id, name, kind, file, sourcePdf, source, classification, publications: [], facts: [], links: [] })
  }
  for (const [name, items] of Object.entries(catalogs)) {
    for (const item of items) entries.get(item.id)?.publications.push(publication(item, name))
  }
  for (const id of collection === 'source' ? Object.keys(annotations) : []) {
    if (!records.has(id)) throw new Error('Missing annotated record ' + id)
  }

  function connect(entry, relation, id, { mechanic, path }) {
    const other = entries.get(id)
    if (!other) throw new Error('Broken link from ' + entry.id + ' to ' + id)
    if (other === entry || entry.links.some(l => l.id === id && l.relation === relation && l.path === path)) return
    entry.links.push({ relation, id, mechanic, path })
    other.links.push({ relation, id: entry.id, mechanic, path, reverse: true })
  }

  for (const [id, record] of records) {
    const entry = entries.get(id)
    const { effects, links: references } = extract(record, records)
    for (const ref of references) connect(entry, ref.relation, ref.id, { mechanic: 'reference', path: ref.path })
    entry.effects = effects.map(effect => ({
      ...normalizeEffect(effect, record.kind), mechanic: 'effect', categories: [entry.classification.topic],
    }))
    if (collection !== 'source') continue
    const facts = [...progression(record), ...bonusFeats(record, records), ...(annotations[id] ?? [])]
    for (const { links, related, ...fact } of facts) {
      const link = (relation, other) => connect(entry, relation, other, fact)
      const evidence = fact.path.split('.').reduce((value, key) => value?.[key], record)
      if (evidence === undefined || !topics[fact.mechanic]) throw new Error('Invalid annotation ' + id + ' ' + fact.path)
      for (const [relation, ids] of Object.entries(links ?? {})) {
        for (const other of ids) link(relation, other)
      }
      for (const other of related ?? []) link('related', other)
      if (fact.stackingRef) link('references', fact.stackingRef)
      if (fact.skillRef) link('modifies', fact.skillRef)
      if (fact.mechanic === 'hit-points' && record.kind === 'class') link('references', 'core.rule.level-up-hit-points')
      const categories = [...topics[fact.mechanic]]
      if (fact.mechanic === 'hit-points') categories.push(fact.trigger === 'level-gained' ? 'advancement' :
        fact.target === 'hit-points.current' ? 'recovery' : 'character-options')
      entry.facts.push({ ...applyReview(record, fact), categories, evidence })
    }
  }
  return entries
}

// Match filters against the same fact so a class's HP trigger cannot satisfy a feat query.
export function search(index, filters = {}) {
  const { mechanic, target, trigger, topic, kind, id, related, published, ruling, uncertain, subject, reviewed, pilot } = filters
  const results = []
  for (const entry of index.values()) {
    if (id && id !== entry.id || kind && kind !== entry.kind) continue
    if (subject && entry.classification.subject !== subject) continue
    const links = entry.links.filter(l => (!related || l.id === related) && (!mechanic || mechanic === l.mechanic))
    if (related && !links.length) continue
    if (published && !entry.publications.length) continue
    const match = f =>
      (!filters.operation || filters.operation === f.operation) &&
      (!filters.modifier || filters.modifier === f.type) &&
      (!filters.stacking || filters.stacking === f.stacking) &&
      (!related || links.some(l => l.mechanic === f.mechanic && !l.reverse && l.path === f.path)) &&
      (!mechanic || f.mechanic === mechanic) && (!topic || entry.classification.topic === topic || f.categories.includes(topic)) &&
      (!target || f.target === target) && (!trigger || f.trigger === trigger) &&
      (!uncertain || f.uncertainty) && (!reviewed || f.review) &&
      (!ruling || f.rulings?.includes(ruling))
    const facts = entry.facts.filter(match)
    const effects = pilot ? [] : entry.effects.filter(match)
    const requireFact = pilot || filters.operation || filters.modifier || filters.stacking ||
      (mechanic && !related) || target || trigger || uncertain || reviewed || ruling ||
      (topic && entry.classification.topic !== topic)
    if (requireFact && !facts.length && !effects.length) continue
    results.push({ ...entry, facts, effects, links })
  }
  return results
}

export function summarize(results) {
  const groups = {}
  const domains = {}
  const subjects = {}
  let effects = 0
  const vocabulary = { trigger: {}, type: {}, stacking: {}, operation: {} }
  for (const entry of results) {
    const { topic } = entry.classification
    domains[topic] = (domains[topic] ?? 0) + 1
    const key = topic + '/' + entry.classification.subject
    subjects[key] = (subjects[key] ?? 0) + 1
    effects += entry.effects.length
    for (const effect of entry.effects) {
      for (const [field, counts] of Object.entries(vocabulary)) {
        counts[effect[field]] = (counts[effect[field]] ?? 0) + 1
      }
    }
    const seen = new Set()
    for (const fact of entry.facts) {
      const group = groups[fact.mechanic] ??= { records: 0, facts: 0, flagged: 0, reviewed: 0, patterns: {} }
      if (fact.review) group.reviewed++
      if (!seen.has(fact.mechanic)) group.records++
      seen.add(fact.mechanic)
      group.facts++
      if (fact.uncertainty) group.flagged++
      const pattern = {
        'action-points': 'base ' + (fact.base ?? 'unknown'),
        'hit-points': fact.encoding ?? fact.trigger,
        'bonus-feats': entry.kind,
        'skill-bonuses': fact.target,
        darkvision: entry.kind,
      }[fact.mechanic]
      group.patterns[pattern] = (group.patterns[pattern] ?? 0) + 1
    }
  }
  return { records: results.length, domains, subjects, effects, vocabulary, groups }
}
