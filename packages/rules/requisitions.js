import { getAbilityCheck } from './ability-check.js'
import { d20ConditionRows } from './conditions.js'

// Core PDF pp. 94–95, Tables 4-1 and 4-2.
export const restrictions = {
  Unrestricted: { issue: 0 },
  Licensed: { license: 10, premium: 1, days: 1, issue: -2 },
  Restricted: { license: 15, premium: 2, days: 2, issue: -4 },
  Military: { license: 20, premium: 3, days: 3, issue: -6 },
  Illegal: { license: 25, premium: 4, days: 4, issue: -8 },
}
export const purposes = { Necessary: 6, Obvious: 4, Peripheral: 2, 'No obvious use': -2 }
const whole = n => Number.isSafeInteger(n) && n >= 0

export function marketPurchase(restriction, dc, cut) {
  const rule = restrictions[restriction]
  if (!rule?.days || !whole(dc) || !whole(cut) || cut >= rule.days) return
  const price = dc + rule.premium + cut
  if (whole(price)) return { price, days: rule.days - cut }
}

// CORE-15. The example's +5 includes Charisma, before adding actual level.
export function requisition(character, { dc, authorized, stock, restriction, purpose, rare, proficient, returned }) {
  const charisma = getAbilityCheck(character, 'CHA').modifier
  if (!authorized || !stock || !whole(dc) || !whole(character.level) || !Number.isSafeInteger(charisma)
      || !Object.hasOwn(restrictions, restriction) || !Object.hasOwn(purposes, purpose)) return
  const targets = ['level.check']
  const rows = [
    ['Character level', character.level], ['Charisma', charisma], [purpose, purposes[purpose]],
    [restriction, restrictions[restriction].issue], ['Rare', rare ? -2 : 0],
    ['Skilled or proficient', proficient ? 2 : 0], ['Returned undamaged', returned ? 2 : 0],
    ...d20ConditionRows(character, targets),
  ].filter(([, value]) => value !== 0)
  const modifier = rows.reduce((total, [, value]) => total + value, 0)
  if (Number.isSafeInteger(modifier)) return { rows, targets, modifier, dc }
}

export function issueDelivery(check, total, common) {
  if (!check || !Number.isSafeInteger(total)) return
  if (total < check.dc) return 'Not issued'
  return common || total - check.dc >= 5 ? '1d4 hours' : '24 hours'
}
