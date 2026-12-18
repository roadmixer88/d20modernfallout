import { combatActionBlock } from './total-defense.js'
import { actsAsDisabled, finishDisabledAction, pendingAttack } from './injury-recovery.js'
import { carrying } from './carrying.js'
import { shieldHandBlock } from './paired-attacks.js'

export const gaussId = 'future-tech.equipment.gauss-rifle'
export const plasmaId = 'future-tech.equipment.plasma-grenade'

export function prototypeBlock(character, armor, item) {
  return combatActionBlock(character) ||
    (pendingAttack(character) && 'Finish the pending attack first.') ||
    (item.carryStatus === 'stored' && 'Retrieve this item first.') ||
    (!item.quantity && 'None remaining.') ||
    (carrying(character, armor).overloaded && 'Reduce the carried load before attacking.') ||
    (item.catalogId === gaussId && shieldHandBlock(character, { weaponGroup: 'longarm' })) ||
    (item.catalogId === gaussId && item.loaded === 0 && 'Record loaded rounds before firing.')
}

// Future Tech pp. 19–21, FUTURE-27/28. Resolve the confirmed attack at
// the table. Target saves, HP and shutdown belong to the other creature.
export function resolvePrototype(character, armor, item, outcome, roll) {
  const error = prototypeBlock(character, armor, item)
  if (error) return { error }
  const disabled = actsAsDisabled(character)
  const changes = disabled ? finishDisabledAction(character, 'strenuous').updated : {}
  if (disabled && !changes) return { error: 'No disabled action available.' }
  if (item.catalogId === plasmaId) {
    // Core pp. 149–150. One damage roll, then a separate save for each target.
    const damage = roll({ label: 'Prototype plasma grenade · 5 ft burst', dice: '8d6' })
    return { changes, row: { ...item, quantity: item.quantity - 1 },
      message: damage + ' energy damage. Each target that saves takes ' + Math.floor(damage / 2) + '.' }
  }
  if (item.catalogId !== gaussId || !['miss', 'ordinary', 'armor', 'robot', 'mecha'].includes(outcome?.target)) {
    return { error: 'Select a ranged touch result.' }
  }
  const { target, saved } = outcome
  const row = item.loaded == null ? item : { ...item, loaded: item.loaded - 1 }
  if (target === 'miss') return { changes, row, message: 'Miss. One round spent.' }
  const machine = target === 'robot' || target === 'mecha'
  if ((machine || target === 'armor') && typeof saved !== 'boolean') return { error: 'Select the Fortitude result.' }
  // Core damage multiplication rolls base damage once per multiple.
  const damage = roll({ label: machine ? 'Gauss rifle · double damage to ' + target : 'Gauss rifle', dice: machine ? '4d6' : '2d6' })
  let message = damage + ' damage.'
  if (machine || target === 'armor') {
    const subject = machine ? 'Target' : 'Powered armor'
    if (saved) message += ' ' + subject + ' remains operational.'
    else {
      const rounds = roll({ label: 'Gauss rifle · shutdown rounds', dice: '1d3' })
      message += ' ' + subject + ' shuts down for ' + rounds + (rounds === 1 ? ' round.' : ' rounds.')
    }
  }
  return { changes, row, message }
}
