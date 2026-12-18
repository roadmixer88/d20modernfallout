import { getAbilityCheck } from './ability-check.js'
import { featCount, hasMutation } from './passives.js'

// Future p. 14. Only the attacker's level and current Strength enter this DC.
export function nervePinchDC(character, armor) {
  if (!featCount(character, 'Nerve Pinch')) return
  const strength = getAbilityCheck(character, 'STR', armor).modifier
  if (strength != null && Number.isInteger(character.level)) return 10 + Math.floor(character.level / 2) + strength
}

// Fallout pp. 46–47, Future pp. 81–82, Apocalypse pp. 39–55 and 59.
// The player supplies the degree after any cover or equipment adjustment.
export const radiationDegrees = ['None', 'Mild', 'Low', 'Moderate', 'High', 'Severe']
export function exposureAfterFeats(character, degree) {
  const steps = hasMutation(character, 'Radiation Resistance') ? 2 : Number(!!featCount(character, 'Rad Soaker'))
  const index = Math.max(0, radiationDegrees.indexOf(degree) - steps)
  const immune = index === 0 || (index <= 3 && (character.species === 'Ghoul' || hasMutation(character, 'Radioactive')))
  return { degree: radiationDegrees[index], immune, dc: immune ? null : 9 + index * 3 }
}

// Future p. 16. Preserve the base score and use the ordinary editable,
// removable condition workflow for recovery of temporary ability damage.
export function convertedDrain(character, key, amount) {
  const ability = character.abilities?.find(row => row.key === key)
  if (!ability || !Number.isSafeInteger(amount) || amount <= 0 ||
    !(featCount(character, 'Ultra Immune System') || hasMutation(character, 'Ultra Immune System'))) return
  return {
    name: 'Temporary ' + ability.name + ' damage',
    description: 'Ultra Immune System converted permanent drain. Reduce the penalty during recovery.',
    effects: [{ op: 'add', target: 'ability.' + ability.name.toLowerCase() + '.score', value: -amount }],
  }
}
