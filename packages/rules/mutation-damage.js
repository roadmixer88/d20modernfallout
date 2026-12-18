// Apocalypse pp. 39–55, 59, 95–96 and Future pp. 204–210. Recognize
// legacy name-only records without importing the full mutation catalog.
const damaging = new Set(['Acidic Saliva', 'Claws', 'Fangs', 'Great Horns', 'Tail',
  'Prickly Pear', 'Stinger', 'Tentacle', 'Living Furnace', 'Shocker'])

export function dealsHitPointDamage(item) {
  const name = item.name ?? item
  // Venomous Bite inflicts Constitution damage. The base bite is separate.
  if (name === 'Venomous Bite' || name === 'Thick Hide' || item.dealsHitPointDamage === false) return false
  if (damaging.has(name) || item.dealsHitPointDamage === true) return true
  // An incomplete legacy record can require review, but never enables a boost.
  return undefined
}

export function damagingMutations(mutations) {
  return mutations?.filter(dealsHitPointDamage).map(item => item.name ?? item)
}
