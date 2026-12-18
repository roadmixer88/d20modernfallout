import { featCount, hasMutation } from './passives.js'

// Core PDF pp. 145–147, Fallout pp. 46–47, 91. FALLOUT-15 keeps
// physical protection independent from the highest visibility penalty.
export const degrees = ['None', 'One-quarter', 'One-half', 'Three-quarters', 'Nine-tenths', 'Total']
const defenses = [0, 2, 4, 7, 10, null]
const reflex = [0, 1, 2, 3, 4, null]

export function coverCheck({ cover, concealment, defense, attack, natural, located, creature, intervening, dodged }) {
  const bonus = defenses[cover]
  const chance = concealment * 10
  const facts = { bonus, reflex: reflex[cover], chance }
  if (bonus === null) return { ...facts, message: 'Total cover blocks direct attacks.' }
  if (!Number.isSafeInteger(defense) || !Number.isSafeInteger(defense + bonus)) {
    return { ...facts, message: 'Enter whole target Defense before cover.' }
  }
  facts.adjusted = defense + bonus
  if (chance === 50 && !located) return { ...facts, message: 'Guess the target location and confirm it before resolving the hit.' }
  if (natural === 'miss') return { ...facts, message: 'Automatic miss.' }
  if (natural !== 'hit') {
    if (!Number.isSafeInteger(attack)) return { ...facts, message: 'Enter the final whole attack total.' }
    if (attack < defense) return { ...facts, message: 'Miss even without cover.' }
    if (attack < facts.adjusted) {
      if (!creature) return { ...facts, message: 'Attack strikes the cover.' }
      if (!Number.isSafeInteger(intervening)) return { ...facts, message: 'Enter the covering creature’s Defense.' }
      if (attack > intervening) return { ...facts, message: 'Covering creature takes the hit.' }
      if (!dodged) return { ...facts, message: 'Miss. Check whether Dexterity or dodge alone protected the creature.' }
    }
  }
  return { ...facts, reaches: true, message: chance ? 'Check concealment.' : 'Target hit.' }
}

export function mayRetry(character, melee, chance, result) {
  return melee && result > 0 && result <= chance &&
    (featCount(character, 'Blind-Fight') > 0 || hasMutation(character, 'Hypersensitivity'))
}
