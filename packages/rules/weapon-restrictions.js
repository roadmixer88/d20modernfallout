export const objectSizes = ['Tiny', 'Small', 'Medium', 'Large', 'Huge', 'Gargantuan', 'Colossal']

function sizeIndex(value) {
  return objectSizes.findIndex(size => size.toLowerCase() === value?.toLowerCase())
}

// Fallout d20 Rules PDF pp. 9, 13–14. Natural attacks are separate from weapons.
export function weaponRestriction(species, profile) {
  const limits = species?.weaponsAllowed
  if (limits === false) return 'This species cannot use weapons.'
  if (!limits) return

  // Older saved attacks store both the attack type and size as detail rows.
  const detail = label => profile.details?.find(([key]) => key === label)?.[1]
  const melee = (profile.attackType ?? detail('Range')) === 'Melee'
  const minimum = melee ? limits.minimumMeleeSize : limits.minimumRangedSize
  if (minimum && sizeIndex(profile.size ?? detail('Size')) < sizeIndex(minimum)) {
    return `Requires a ${objectSizes[sizeIndex(minimum)]} or larger ${melee ? 'melee' : 'ranged'} weapon.`
  }
}
