import { checkModifier } from './dice.js'
import { signedModifier } from './skill-check.js'

// Existing saves can store a specialization in the label or as a separate option.
export function hasProficiency(character, proficiency) {
  const required = proficiency?.trim().toLowerCase()
  return Boolean(required && character.feats?.some(({ name, option }) =>
    name?.trim().toLowerCase() === required ||
    (option && (name + ' (' + option + ')').trim().toLowerCase() === required)))
}

export const hasMutation = (character, name) =>
  character.mutations?.some(item => (item.name ?? item) === name) ?? false

// D20 Future PDF pp. 16, 206–210. These penalties disappear on drawback removal.
export const immuneHazards = ['poison', 'radiation', 'airborne', 'disease']
const saveDrawbacks = [
  { name: 'Weak Immune System', save: 'Fortitude', incompatible: 'Ultra Immune System', hazards: immuneHazards },
  { name: 'Frailty', save: 'Fortitude', incompatible: 'Great Fortitude' },
  { name: 'Lethargy', save: 'Reflex', incompatible: 'Lightning Reflexes' },
  { name: 'Mindslave', save: 'Will', incompatible: 'Iron Will' },
]

export function activeSaveDrawbacks(character) {
  return saveDrawbacks.filter(({ name }) => character.drawbacks?.some(item => (item.name ?? item) === name))
}

// Creation merges identical picks into one record. Advancement appends a
// record for each award. Never count commas in a specialization as sources.
export function featCount(character, name) {
  return (character.feats ?? []).reduce((sum, feat) => {
    if (feat.name !== name) return sum
    const source = feat.details?.find(([key]) => key === 'Source')?.[1]
    return sum + (typeof source === 'string' ? source.split(',').filter(s => s.trim()).length || 1 : 1)
  }, 0)
}

// Core Rulebook PDF pp. 85–88, 90. These bonuses were already credited
// to level-up awards, but older creation builds omitted the starting copies.
const bonuses = [
  ['Fortitude', 'Great Fortitude', 2], ['Reflex', 'Lightning Reflexes', 2],
  ['Will', 'Iron Will', 2], ['Reputation', 'Renown', 3],
  ['Reputation', 'Low Profile', -3], ['Wealth', 'Windfall', 3],
]

export function passiveStatRows(character, stat) {
  return bonuses.flatMap(([target, name, value]) => {
    const amount = target === stat ? value * featCount(character, name) : 0
    return amount ? [[name, amount]] : []
  })
}

export function withoutPassiveDuplicates(rows, credited) {
  return rows.filter(([name, amount]) => !credited.some(([source, value]) =>
    name?.trim().toLowerCase() === source.toLowerCase() && checkModifier(value) === amount))
}

export function passiveStatBonus(character, stat) {
  return passiveStatRows(character, stat).reduce((sum, [, value]) => sum + value, 0)
}

// Core PDF p. 92. Later purchases cannot establish the starting rank count.
export const professionWealth = ranks => Number(ranks >= 1 && ranks <= 4)

// The stored totals are used by advancement and prerequisites as well as play.
// Keep an explicit breakdown when crediting a new award, leaving the original
// recorded amount (including any personal adjustments) intact.
export function creditStats(saves, awards, profession = 0, included = false) {
  return saves.map(stat => {
    const [label, recorded, details] = stat
    const base = checkModifier(recorded)
    if (base === null) return stat
    const rows = passiveStatRows(awards, label)
    if (label === 'Wealth' && profession) rows.push(['Starting Profession', profession])
    if (!rows.length) return stat
    const delta = rows.reduce((n, [, amount]) => n + amount, 0)
    const entries = details?.slice() ?? [['Recorded ' + label, signedModifier(base - (included ? delta : 0))]]
    for (const [source, amount] of rows) {
      const index = entries.findIndex(([key, value]) => key === source && checkModifier(value) != null)
      if (index < 0) entries.push([source, signedModifier(amount)])
      else entries[index] = [source, signedModifier(checkModifier(entries[index][1]) + amount)]
    }
    return [label, included ? recorded : signedModifier(base + delta), entries]
  })
}

export function livingAnatomyGrant(character, skill) {
  return Number(skill.name === 'Treat Injury' && !skill.grantedRanks && skill.ranks >= 4 &&
    featCount(character, 'Living Anatomy') > 0)
}

// Fallout PDF p. 18. A free rank counts for later prerequisites but must
// never qualify a player for the very feat which grants it.
export function livingAnatomyRanks(character) {
  if (!featCount(character, 'Living Anatomy')) return character.skills
  return character.skills.map(skill => {
    if (!livingAnatomyGrant(character, skill)) return skill
    const total = checkModifier(skill.total)
    return { ...skill, purchasedRanks: skill.purchasedRanks ?? skill.ranks, grantedRanks: 1,
      ranks: skill.ranks + 1, ...(total === null ? {} : { total: signedModifier(total + 1) }) }
  })
}

export function restorePassives(character) {
  if (!character.created || character.sampleOrigin || character.passiveVersion || !Array.isArray(character.saves) ||
      !Array.isArray(character.skills)) return character
  // Old level awards already changed their totals. A label in a hand-maintained
  // breakdown also takes precedence over inferred missing starting credit.
  const named = new Set(character.saves.flatMap(([, , rows]) => Array.isArray(rows) ? rows.map(row => String(row?.[0]).trim().toLowerCase()) : []))
  const feats = (character.feats ?? []).filter(feat => feat?.name && !named.has(String(feat.name).toLowerCase()) &&
    !feat.details?.some(([key, value]) => key === 'Source' && /· Level \d+/.test(value)))
  const profession = character.level === 1 && !named.has('starting profession')
    ? professionWealth(character.skills.find(s => s.name === 'Profession')?.ranks) : 0
  const saves = creditStats(character.saves, { feats }, profession)
  const skills = livingAnatomyRanks(character)
  return { ...character, saves, skills, passiveVersion: 1 }
}
