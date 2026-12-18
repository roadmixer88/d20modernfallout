// Future p. 14. The choice can be recorded in the label on imported heroes.
export function oathName(feat) {
  return feat.name === 'Oathbound' ? feat.option : /^Oathbound \((.+)\)$/.exec(feat.name)?.[1]
}

export function activeOath(character) {
  return character.feats?.filter(f => !f.oathBroken).map(oathName)
    .find(name => name && character.allegiances?.includes(name))
}

// Core pp. 29, 149 and Future p. 14. Oathbound replaces the base bonus.
export function aidBonus(character, sharedOath) {
  const improved = character.talents?.filter(t => t.name === 'Improved Aid Another' ||
    t.id === 'core.talent.improved-aid-another').length ?? 0
  return (sharedOath && activeOath(character) ? 3 : 2) + improved
}

export function updateOaths(character, allegiances, breakOath = false) {
  const primary = activeOath(character)
  const broken = primary && (breakOath || !allegiances.includes(primary))
  const next = { ...character, allegiances }
  if (broken) {
    next.feats = character.feats.map(feat => oathName(feat) === primary ? { ...feat, oathBroken: true } : feat)
    if (character.conditions) next.conditions = character.conditions.filter(row => row.sourceId !== 'future.feat.oathbound-attack')
  }
  const oath = activeOath(next)
  if (oath) next.allegiances = [oath, ...allegiances.filter(name => name !== oath)]
  return next
}

// Core PDF pp. 38–39. Order records priority. Only a new pledge needs the
// ability check, so a later score loss never prevents abandoning an allegiance.
export function reviewAllegiances(text, scores, existing) {
  const names = [...new Set(text.split('\n').map(line => line.trim()).filter(Boolean))]
  const added = names.filter(name => !existing?.includes(name))
  if (names.length > 3) return { error: 'Choose at most three allegiances.' }
  if (existing && added.length > 1) return { error: 'You can pledge only one new allegiance per level.' }
  if (added.length && !(scores?.INT >= 3 && scores?.WIS >= 3)) {
    return { error: 'Pledging an allegiance requires Intelligence and Wisdom of at least 3.' }
  }
  return { names }
}
