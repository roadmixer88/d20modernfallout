import { checkModifier } from './dice.js'

// CORE-26, Core PDF pp. 59–60. Preserve unitemized bonuses in old totals.
export function precisionSkill(skill, dexterity) {
  if (skill.id !== 'core.skill.disable-device' || skill.ability !== 'INT') return
  const dex = checkModifier(dexterity)
  const intelligence = checkModifier(skill.abilityMod)
  const total = checkModifier(skill.total)
  if (dex === null || (total !== null && intelligence === null)) return
  return { ...skill, ability: 'DEX', abilityMod: dex,
    total: total === null ? undefined : total - intelligence + dex }
}

export function signedModifier(value) {
  if (value == null) return 'Not recorded'
  return value < 0 ? `−${Math.abs(value)}` : `+${value}`
}

function stackingGroup(effect) {
  if (effect.amount <= 0 || !effect.type || ['untyped', 'dodge', 'synergy'].includes(effect.type)) return null
  if (effect.type === 'circumstance') return `circumstance:${effect.circumstance ?? ''}`
  return effect.type
}

export function skillCheck(skill, manualEntries = [], adjustments = [], additionalEffects = []) {
  const ranks = Math.floor(skill.ranks)
  const ability = checkModifier(skill.abilityMod)
  const supplied = skill.modifiers ?? []
  const suppliedEffects = supplied.filter(entry => !Array.isArray(entry))
  const effects = [...suppliedEffects, ...additionalEffects]
  const highest = new Map()
  for (const effect of effects) {
    const group = stackingGroup(effect)
    if (effect.applies === false || !group) continue
    if (!highest.has(group) || highest.get(group).amount < effect.amount) highest.set(group, effect)
  }

  const rollRows = [['Ranks', ranks]]
  if (ability !== null) rollRows.push([skill.ability ? `${skill.ability} modifier` : 'Ability modifier', ability])
  const appliedEffects = []
  let base = ability === null ? null : ranks + ability
  const suppliedTotal = checkModifier(skill.total)
  if (suppliedTotal !== null && suppliedEffects.length === 0) base = suppliedTotal
  const rows = [...supplied, ...additionalEffects].map((entry, index) => {
    if (Array.isArray(entry)) {
      const amount = checkModifier(entry[1])
      if (amount !== null && (suppliedTotal === null || suppliedEffects.length === 0)) appliedEffects.push([entry[0], amount])
      if (base !== null && suppliedTotal === null) base += amount ?? 0
      return [entry[0], entry[1], `supplied-${index}`]
    }
    const group = stackingGroup(entry)
    const reason = entry.applies === false
      ? entry.reason ?? 'Does not apply to this check'
      : group && highest.get(group) !== entry ? 'Another bonus of this type applies' : null
    const amount = checkModifier(entry.amount)
    if (!reason && amount !== null) {
      appliedEffects.push([entry.source, amount])
      if (base !== null) base += amount
    }
    return [entry.source, [signedModifier(entry.amount), entry.type, reason].filter(Boolean).join(' · '), `supplied-${index}`]
  })
  if (base === null) return { ranks, total: signedModifier(null), rows, rollRows: [] }
  rollRows.push(...appliedEffects)
  const difference = base - rollRows.reduce((sum, [, amount]) => sum + (amount ?? 0), 0)
  if (difference) rollRows.push(['Other recorded modifiers', difference])
  rollRows.push(...adjustments)
  rollRows.push(...manualEntries.map(({ source, amount }) => [source, amount]))
  const total = rollRows.reduce((sum, [, amount]) => sum + (amount ?? 0), 0)
  return { ranks, total: signedModifier(total), rows, rollRows }
}
