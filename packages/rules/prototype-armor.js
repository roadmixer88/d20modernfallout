// Future pp. 60, 75 and Future Tech p. 22. Only a named PL 7 host
// can carry these Gravity Age gadgets in the 2277 campaign.
export function armorPrototype(value) {
  if (typeof value?.designation !== 'string' || !value.designation.trim() || value.approved !== true) return
  return { designation: value.designation.trim(), approved: true,
    model: ['Silent suit', 'Space combat suit'].includes(value.model) ? value.model : '',
    surface: value.surface === true, sealed: value.sealed === true, gravlight: value.gravlight === true }
}

export function prototypeProfile(profile, item, baseSpeed) {
  const mod = armorPrototype(item.armorPrototype)
  if (!mod || item.quantity !== 1 || profile.progressLevel !== 7) return profile
  const result = { ...profile }
  const preset = item.customEquipment && profile.name === mod.model + ' (' + mod.designation + ')'
  const silent = preset && mod.model === 'Silent suit' && profile.category === 'medium'
  const space = preset && mod.model === 'Space combat suit' && profile.category === 'powered'
  if (silent) result.silentSuit = true
  if (silent || space) result.purchaseDC = (silent ? 18 : 17) + (mod.surface ? 6 : 0) + (mod.gravlight ? 4 : 0)
  if (mod.surface) result.hideBonus = mod.sealed ? 10 : { light: 4, medium: 6, heavy: 10, powered: 10 }[profile.category]
  if (mod.gravlight) {
    result.nonproficientBonus++
    if (result.maxDexBonus != null) result.maxDexBonus++
    result.armorPenalty = Math.min(0, result.armorPenalty + 2)
    if (result.speedFeet != null && Number.isFinite(baseSpeed)) result.speedFeet = Math.min(baseSpeed, result.speedFeet + 5)
  }
  return result
}
