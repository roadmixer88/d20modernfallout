import { diceFormula } from './dice.js'
import { actsAsDisabled, pendingAttack } from './injury-recovery.js'
import { combatActionBlock } from './total-defense.js'

// Core pp. 131–134, 148. Helpless Defense already includes the Dexterity penalty.
export const knockoutSizes = { Fine: 8, Diminutive: 4, Tiny: 2, Small: 1, Medium: 0,
  Large: -1, Huge: -2, Gargantuan: -4, Colossal: -8 }

export function knockoutBlock(character) {
  return combatActionBlock(character) || (pendingAttack(character) && 'Finish the pending attack first.') ||
    (actsAsDisabled(character) && 'No full-round actions while disabled.')
}

// Core p. 108. Sap damage is nonlethal and a tonfa can convert freely.
export function convertsWeapon(weapon) {
  return !/^(sap|tonfa)$/i.test(weapon.name) && !/nonlethal/i.test(weapon.damageType ?? '')
}

// Core pp. 132, 148. Only the base damage and static modifiers multiply.
export function knockoutDamage({ weapon, damage, damageRoll, options, attack }) {
  const formula = diceFormula(damage)
  if (!formula || damageRoll.modifier == null) return
  const copies = options.criticalFactor ?? 2
  const modifier = damageRoll.modifier + formula.adjustment
  const rows = [...damageRoll.rows]
  if (formula.adjustment) rows.push(['Formula modifier', formula.adjustment])
  rows.push(['Critical ×' + copies, (copies - 1) * modifier])
  return { ...damageRoll, rows, modifier: copies * modifier, dice: copies * formula.count + 'd' + formula.sides,
    gravityModel: weapon.gravityModel, minimum: 1, critical: true, copies, strengthDamage: weapon.damageAbility === 'STR',
    multiplier: options.increased ? 1.5 : undefined, mutationDice: options.mutationDice, mutationUse: attack.mutationUse }
}
