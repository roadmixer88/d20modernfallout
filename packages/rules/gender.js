export const allGenders = 'All genders'

export function normalizeGender(value) {
  if (typeof value !== 'string') return ''
  const key = value.trim().replace(/\s+/g, ' ').toLowerCase()
  if (key === 'women') return 'woman'
  if (key === 'men') return 'man'
  return key
}

export function isCharm(talent) {
  return talent.name === 'Charm' || talent.id === 'core.talent.charm'
}

export function missingCharmIndex(character) {
  return character.talents?.findIndex(t => isCharm(t) && !normalizeGender(t.option)) ?? -1
}

// The GM determines which specific identities match without recording NPC data.
export function genderBenefits(options, fullBonus) {
  const choices = new Map()
  for (const option of options) {
    const key = normalizeGender(option)
    if (key) choices.set(key, option.trim())
  }
  const broad = choices.delete(normalizeGender(allGenders))
  const benefits = []
  if (choices.size) benefits.push({ specific: true, labels: [...choices.values()], bonus: fullBonus })
  if (broad) benefits.push({ specific: false, labels: [allGenders], bonus: Math.max(1, Math.floor(fullBonus / 2)) })
  return benefits
}
