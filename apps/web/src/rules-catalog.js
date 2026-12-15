import { fetchCatalog } from './catalog.js'

export function fetchRulesCatalog(signal) {
  return fetchCatalog('/api/compendium/rules', signal, validRule, 'no-store')
}

function text(value) {
  return typeof value === 'string' && value.trim()
}

function validClass(item) {
  const bonus = item?.featureChoiceLists?.bonusFeat
  const rows = item.progression?.rows
  return text(item.hitDie) && Array.isArray(rows) && rows.length && rows.every(row =>
    Number.isInteger(row?.level) && Array.isArray(row.effects) && row.effects.every(effect => text(effect?.target)))
    && (bonus == null || Array.isArray(bonus.levels) && bonus.levels.every(Number.isInteger)
      && Array.isArray(bonus.options) && bonus.options.every(text))
}

function validContent(item) {
  if (item.kind === 'table') {
    return Array.isArray(item.columns) && item.columns.length && item.columns.every(text)
      && Array.isArray(item.rows) && item.rows.length && item.rows.every(row => row && typeof row === 'object')
  }
  if (item.kind === 'class') return validClass(item)
  if (item.unlock === 'wild-talent') {
    return Number.isInteger(item.uses?.maximum) && Number.isInteger(item.uses.windowHours)
      && Number.isInteger(item.choices?.[0]?.powerLevel)
  }
  return item.description || item.rulesText || item.notes?.length
}

function validRule(item) {
  return text(item?.id) && text(item.name) && text(item.kind) && text(item.eligibility)
    && [item.rulesText, item.description, item.trigger, item.classRef, item.source?.file, item.source?.section]
      .every(value => value == null || text(value))
    && [item.rulings, item.notes, item.footnotes].every(list => list == null || Array.isArray(list) && list.every(text))
    && (item.source?.pdfPages == null || Array.isArray(item.source.pdfPages) && item.source.pdfPages.every(Number.isInteger))
    && (item.classLevel == null || Number.isInteger(item.classLevel))
    && (!item.classRef || item.classLevel != null)
    && (item.kind === 'table' || item.rows == null && item.columns == null)
    && (item.kind === 'class' || item.progression == null && item.featureChoiceLists == null)
    && validContent(item)
}
