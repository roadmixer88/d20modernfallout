// Fallout d20 Rules PDF p. 75. Fit is a property of an individual suit,
// never a property of the shared equipment catalog or a legacy armor link.
export const armorFits = ['resized', 'purpose-built']

// Fallout Tables 5-18 and 5-19, pp. 74–75. Resolve the catalog ID before
// the loadout replaces it with the individual inventory row ID.
export function armorProtection(profile) {
  if (profile?.id === 'fallout.armor.environmental-armor') return { helmetBonus: 6, avoidance: 60 }
  if (profile?.id === 'fallout.armor.environmental-armor-mkii') return { helmetBonus: 7, avoidance: 90 }
  if (profile?.id === 'fallout.armor.tesla-armor') return { electricalBonus: 10 }
  if (profile?.category === 'powered' && profile.id?.startsWith('fallout.armor.')) return { helmetBonus: 5 }
  return {}
}

export function armorFitting(species, profile, item) {
  const deathclaw = species === 'Deathclaw'
  if (!deathclaw && species !== 'Super Mutant') return {}
  if (deathclaw && profile.category !== 'light') {
    return { blocked: 'Deathclaws can wear only GM-approved fitted light armor.' }
  }
  const fit = item.armorFit
  const verified = fit?.species === species && fit.category === profile.category && armorFits.includes(fit.type)
  const type = verified ? fit.type : ''
  const approved = verified && fit.approved === true
  const blocked = !type ? 'Record how this suit was fitted before equipping it.'
    : deathclaw && !approved ? 'GM approval is required for this suit.' : undefined
  const stripped = !deathclaw && type === 'resized' && profile.category === 'powered'
  return { blocked, fitting: { species, category: profile.category, type, approved, deathclaw, stripped } }
}
