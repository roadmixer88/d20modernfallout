import { passiveStatRows, withoutPassiveDuplicates } from './passives.js'
import { conditionRows, d20ConditionRows } from './conditions.js'
import { checkModifier } from './dice.js'
import { signedModifier } from './skill-check.js'

const whole = value => Number.isSafeInteger(value) && value >= 0
export const wealthBonus = character => checkModifier(character.saves.find(row => row[0] === 'Wealth')?.[1])

export function availableWealth(character) {
  const recorded = wealthBonus(character)
  if (!whole(recorded)) return null
  const rows = withoutPassiveDuplicates(conditionRows(character, ['stat.wealth']), passiveStatRows(character, 'Wealth'))
  const total = rows.reduce((sum, [, value]) => sum + value, recorded)
  return Number.isSafeInteger(total) ? Math.max(0, total) : null
}

export function wealthCheck(character, adjustment = 0) {
  const wealth = availableWealth(character)
  if (!whole(wealth)) return
  const rows = [['Wealth', wealth], ...d20ConditionRows(character)]
  if (adjustment) rows.push([adjustment === -10 ? 'On hand' : 'Helper', adjustment])
  const modifier = rows.reduce((sum, [, value]) => sum + value, 0)
  if (Number.isSafeInteger(modifier) && Number.isSafeInteger(modifier + 20)) return { modifier, rows }
}

// Core PDF pp. 92–95. Both purchases and sales use the same loss bands.
// A helper changes the check only. Automatic success can still cost Wealth.
export function wealthChange(wealth, value) {
  const gap = value - wealth
  const dice = gap > 15 ? '2d6' : gap > 10 ? '1d6' : null
  const fixed = Number(value >= 15) + Number(!dice && gap > 0)
  return { dice, fixed, formula: dice ? dice + (fixed ? ' + 1' : '') : String(fixed) }
}

export function purchase(wealth, dc, check = { modifier: wealth }) {
  if (!whole(wealth) || !whole(dc)) return
  const automatic = dc <= wealth
  const modifier = automatic ? wealth : check.modifier
  if (!Number.isSafeInteger(modifier + 20)) return
  return { automatic, blocked: !wealth && dc >= 10, canTake: wealth > 0 && !automatic,
    modifier, needed: dc - modifier, change: wealthChange(wealth, dc) }
}

export function sale(wealth, dc, illegal) {
  if (!whole(wealth) || !whole(dc)) return
  const value = dc - (illegal ? 6 : 3)
  return { value, change: wealthChange(wealth, value) }
}

export function adjustWealth(character, amount, reason) {
  const wealth = wealthBonus(character)
  const next = Math.max(0, wealth + amount)
  if (!whole(wealth) || !Number.isSafeInteger(amount) || !whole(next)) return
  const saves = character.saves.map(row => row[0] !== 'Wealth' ? row :
    ['Wealth', signedModifier(next), [...(row[2] ?? [['Previous Wealth', row[1]]]), [reason, signedModifier(next - wealth)]]])
  return { ...character, saves }
}

// Core PDF p. 205, Table 7-3. CORE-29 applies to combined encounter levels.
export function reward(level, count, combined) {
  if (!whole(level) || !whole(count) || !count) return
  const lookup = combined ? Math.max(1, Math.floor(level / 2)) : level
  if (lookup < 1 || lookup > 20) return
  const total = lookup + 3
  return { lookup, total, share: Math.floor(total / count), remainder: total % count }
}

// Local currency stays outside Wealth. Keep the agreed precision.
export function localPrice(price, quantity) {
  if (!whole(quantity) || quantity < 1 || typeof price !== 'string' || !/^\d+(?:\.\d+)?$/.test(price)) return
  const [units, fraction = ''] = price.split('.')
  const digits = String(BigInt(units + fraction) * BigInt(quantity)).padStart(fraction.length + 1, '0')
  return fraction ? digits.slice(0, -fraction.length) + '.' + digits.slice(-fraction.length) : digits
}

// Core PDF pp. 39 and 205. The level comparison is descriptive only.
const typical = [7, 5, 6, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 16]
const brackets = [[0, 'Impoverished or in debt'], [4, 'Struggling'], [10, 'Middle class'],
  [15, 'Affluent'], [20, 'Wealthy'], [30, 'Rich'], [Infinity, 'Very rich']]

export function wealthReference(wealth, level) {
  if (!whole(wealth)) return
  return { condition: brackets.find(([max]) => wealth <= max)[1], typical: whole(level) ? typical[level - 1] : undefined }
}
