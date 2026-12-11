export function signedModifier(value) {
  if (value == null) return 'Not recorded'
  return value < 0 ? `−${Math.abs(value)}` : `+${value}`
}

function numericModifier(value) {
  if (value == null || String(value).trim() === '') return null
  const number = Number(String(value).replace('−', '-'))
  return Number.isSafeInteger(number) ? number : null
}

function stackingGroup(effect) {
  if (effect.amount <= 0 || !effect.type || ['untyped', 'dodge', 'synergy'].includes(effect.type)) return null
  if (effect.type === 'circumstance') return `circumstance:${effect.circumstance ?? ''}`
  return effect.type
}

export function skillCheck(skill, manualEntries = []) {
  const ranks = Math.floor(skill.ranks)
  const ability = numericModifier(skill.abilityMod)
  const supplied = skill.modifiers ?? []
  const effects = supplied.filter(entry => !Array.isArray(entry))
  const highest = new Map()
  for (const effect of effects) {
    const group = stackingGroup(effect)
    if (effect.applies === false || !group) continue
    if (!highest.has(group) || highest.get(group).amount < effect.amount) highest.set(group, effect)
  }

  let base = ability === null ? null : ranks + ability
  const suppliedTotal = numericModifier(skill.total)
  if (suppliedTotal !== null && effects.length === 0) base = suppliedTotal
  const rows = supplied.map((entry, index) => {
    if (Array.isArray(entry)) {
      if (base !== null && suppliedTotal === null) base += numericModifier(entry[1]) ?? 0
      return [entry[0], entry[1], `supplied-${index}`]
    }
    const group = stackingGroup(entry)
    const reason = entry.applies === false
      ? entry.reason ?? 'Does not apply to this check'
      : group && highest.get(group) !== entry ? 'Another bonus of this type applies' : null
    if (!reason && base !== null) base += numericModifier(entry.amount) ?? 0
    return [entry.source, [signedModifier(entry.amount), entry.type, reason].filter(Boolean).join(' · '), `supplied-${index}`]
  })
  const total = base === null ? null : manualEntries.reduce((value, entry) => value + entry.amount, base)
  return { ranks, total: signedModifier(total), rows }
}
