// Fallout PDF pp. 75–77, Table 5-20. Limb columns are [single, matching pair].
export const areas = ['Head', 'Torso', 'Left arm', 'Right arm', 'Left leg', 'Right leg']
const light = { group: 'Light', arms: [1, 1], legs: [1, 1], torso: 1 }
const medium = { group: 'Medium', arms: [1, 2], legs: [1, 2], torso: 2 }
const heavy = { group: 'Heavy', arms: [1, 3], legs: [1, 3], torso: 4 }
export const materials = {
  'Soft Wood': { ...light, effect: 'Fire attack · breaks on d20 ≤ 5' },
  'Soft Plastic': light,
  Bone: { ...light, effect: 'Critical hit · breaks on d20 ≤ 5' },
  Rubber: { ...light, effect: 'DR 2 against bludgeoning' },
  'Soft Metal': { ...light, torso: 2 },
  'Hard Wood': { ...medium, effect: 'Fire attack · breaks on d20 ≤ 2' },
  'Hard Plastic': medium,
  Metal: { ...medium, torso: 3 },
  'Thick Rubber': { ...medium, effect: 'DR 4 against bludgeoning' },
  'Thick Bone': { ...medium, effect: 'Critical hit · breaks on d20 ≤ 2' },
  'Heavy Metal': { ...heavy, legs: [2, 3], torso: 3, penalty: -1 },
  'Polymer Metal': { ...heavy, effect: 'Reduce a movement penalty by 5 ft, minimum penalty 5 ft' },
  'Ceramic Plate': { ...heavy, arms: [2, 3], legs: [2, 4], penalty: -2, effect: 'DR 4 against fire' },
}

export const qualities = {
  Poor: { dc: 10, threshold: 2, reduction: 10, upkeep: 'About two weeks without proper care' },
  Average: { dc: 15, threshold: 3, reduction: 5, upkeep: 'About a month below 3 hours of care per week' },
  Excellent: { dc: 20, threshold: 4, reduction: 0, upkeep: 'About two months below 2 hours of care per week' },
}

function limbs(pieces, kind, left, right) {
  const a = pieces[left]?.material
  const b = pieces[right]?.material
  if (a && a === b) return materials[a][kind][1]
  return (materials[a]?.[kind][0] ?? 0) + (materials[b]?.[kind][0] ?? 0)
}

// FALLOUT-16. A matching pair shares a Defense value but is still two pieces.
export function scratchArmor(pieces) {
  const worn = areas.filter(area => pieces[area]?.material)
  if (!worn.length) return
  const counts = { Light: 0, Medium: 0, Heavy: 0 }
  const effects = new Set()
  const penalties = new Set()
  for (const area of worn) {
    const { material } = pieces[area]
    const row = materials[material]
    counts[row.group]++
    if (row.penalty) penalties.add(material)
    if (row.effect) effects.add(material + ' · ' + row.effect)
  }
  const worst = Object.keys(qualities).find(q => worn.some(area => pieces[area].quality === q))
  const { reduction, threshold, upkeep } = qualities[worst]
  const defense = Number(!!pieces.Head?.material) + (materials[pieces.Torso?.material]?.torso ?? 0) +
    limbs(pieces, 'arms', 'Left arm', 'Right arm') + limbs(pieces, 'legs', 'Left leg', 'Right leg')
  const proficiency = counts.Heavy ? 'Heavy' : counts.Medium ? 'Medium' : 'Light'
  const cap = counts.Heavy >= 3 ? 20 : counts.Medium >= 3 ? 25 : null
  const group = (counts.Light === areas.length ? -1 : 0) - Math.max(0, counts.Medium - 1) - 2 * Math.max(0, counts.Heavy - 1)
  const quality = Math.min(0, 2 * (threshold - worn.length))
  // FALLOUT-57. Count each material-specific penalty once per suit.
  const special = [...penalties].reduce((total, material) => total + materials[material].penalty, 0)
  return { counts, defense, againstGunsOrEnergy: defense - 2, proficiency, cap, worst, reduction, upkeep,
    group, quality, special, penalty: group + quality + special, effects: [...effects] }
}
