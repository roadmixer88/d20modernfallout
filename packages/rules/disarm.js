// Core PDF pp. 85, 151 (Table 5-8), 153. Supply adjusted rolls before
// the size, grip and security bonuses calculated here.
import { featCount } from './passives.js'
import { objectSizes } from './weapon-restrictions.js'

export const sizes = ['Fine', 'Diminutive', ...objectSizes]
const baseDefense = [13, 9, 7, 6, 5, 4, 3, 1, -3]
const whole = value => value !== '' && Number.isSafeInteger(Number(value))

export function disarm(character, fields) {
  const { mode, actor, target, weapon, item, grip, unarmed, security, damage,
    attack, opposing, dex, classes, natural } = fields
  const provokes = !featCount(character, 'Improved Disarm')
  const counter = mode === 'melee' && provokes
  const outcome = mode === 'worn' ? 'Take the item.' : unarmed ? 'Take the weapon.' : 'Weapon falls at the target’s feet.'
  if (mode === 'ranged') {
    const base = baseDefense[sizes.indexOf(item)] + 5 + (grip ? 2 : 0)
    if (!whole(dex) || !whole(classes)) return { provokes, message: 'Enter the holder’s Dexterity and class Defense contributions.' }
    const defense = base + Number(dex) + Number(classes)
    const hit = natural ? natural === 'hit' : whole(attack) ? Number(attack) >= defense : null
    return { provokes, defense, message: hit == null ? 'Enter a melee attack total.' : hit ? outcome : 'Miss. No counter-disarm.' }
  }
  if (mode === 'worn' && provokes && damage) return { provokes, message: 'Damage before the grab defeats the attempt.' }
  const body = 4 * (sizes.indexOf(actor) - sizes.indexOf(target))
  const gear = 4 * (sizes.indexOf(weapon) - sizes.indexOf(item))
  const bonus = Math.max(body, 0) + Math.max(gear, 0) + (mode === 'worn' && security === 'loose' ? 4 : 0)
  const opposingBonus = Math.max(-body, 0) + Math.max(-gear, 0) + ((mode === 'worn' ? security === 'secure' : grip) ? 4 : 0)
  const result = { provokes, bonus, opposingBonus }
  if (!whole(attack) || !whole(opposing)) return { ...result, message: 'Enter both attack totals.' }
  const left = Number(attack) + bonus
  const right = Number(opposing) + opposingBonus
  const failure = counter ? 'Target may counter-disarm once without provoking.' : 'No counter-disarm.'
  return { ...result, message: left + ' vs ' + right + ' · ' + (left > right ? outcome : failure) }
}
