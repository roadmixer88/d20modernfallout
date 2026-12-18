import { savingThrow } from './character-totals.js'
import { hasMutation, withoutPassiveDuplicates } from './passives.js'

// Core PDF pp. 75, 214 and CORE-59. Only the severe weather benefit is shareable.
export function weatherSave(character, { activeArmor, total, movement, temperature, extremeCold, shared }) {
  const save = savingThrow(character, 'Fortitude', { activeArmor })
  const passed = Number.isInteger(total) && total >= 15
  const shareBonus = passed ? ({ stationary: 4, half: 2 }[movement] ?? 0) : 0
  const shareCount = shareBonus ? total - 15 : 0
  const personal = passed && (temperature || extremeCold) ? 4 : 0
  // Future p. 209. Only the wearer receives this protection.
  const coat = extremeCold && hasMutation(character, 'Thick Fur Coat')
    ? withoutPassiveDuplicates([['Thick Fur Coat', 4]], save.rows) : []
  const bonus = Math.max(personal, shareBonus, [2, 4].includes(shared) ? shared : 0)
  const label = personal === bonus ? 'Heat or cold' : shareBonus === bonus ? 'Severe weather' : 'Shared protection'
  return {
    shareBonus, shareCount, bonus,
    modifier: save.modifier === null ? null : save.modifier + bonus + (coat[0]?.[1] ?? 0),
    rows: [...save.rows, ...coat, ...(bonus ? [['Survival · ' + label, bonus]] : [])],
    targets: ['save.all', 'save.fortitude'],
  }
}
