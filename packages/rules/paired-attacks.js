import { checkModifier } from './dice.js'
import { actsAsDisabled, injuryActionBlock } from './injury-recovery.js'
import { combatStrengthCheck } from './passive-combat.js'
import { featCount, hasMutation } from './passives.js'
import { heldShield } from './shield.js'
import { conditionActive } from './conditions.js'
import { isLongarm } from './attack-options.js'

// Core PDF pp. 41, 138–139. Count attacks from the combined BAB once.
export function primaryAttacks(character) {
  const bab = checkModifier(character.saves?.find(([name]) => name === 'Base Attack Bonus')?.[1])
  return 1 + [6, 11, 16].filter(minimum => bab >= minimum).length
}

// Core PDF pp. 78, 86, 89, 139. Table 5-3 already includes feat reductions.
// CORE-21 removes the pair penalty, keeping later attacks' separate modifiers.
export function pairPenalties(character, light) {
  const advanced = featCount(character, 'Advanced Two-Weapon Fighting') > 0
  const improved = advanced || featCount(character, 'Improved Two-Weapon Fighting') > 0
  const trained = improved || featCount(character, 'Two-Weapon Fighting') > 0
  const [primary, off] = improved && light ? [0, 0]
    : trained ? (light ? [-2, -2] : [-4, -4])
    : light ? [-4, -8] : [-6, -10]
  return { primary, off, mixed: improved, offCount: advanced ? 3 : improved ? 2 : 1 }
}

const sizes = ['fine', 'diminutive', 'tiny', 'small', 'medium', 'large', 'huge', 'gargantuan', 'colossal']
// Apocalypse p. 25, Table 2-11. Keep the chosen primary end in the portable
// damage field. A custom weapon sharing only the name remains ordinary.
export const brainBuster = {
  stockUnit: 'weapon', kind: 'melee', name: 'Brain buster', size: 'Large',
  proficiency: 'Archaic Weapons Proficiency', damageType: 'Bludgeoning',
  critical: '19–20', weightLb: 8,
}

export function otherEnd(weapon) {
  if (!Object.entries(brainBuster).every(([key, value]) => weapon[key] === value)) return
  if (weapon.damage === '1d6') return '1d8'
  if (weapon.damage === '1d8') return '1d6'
}

// Core PDF pp. 99–100, 107–109, 137, 139. Legacy profiles can omit size.
export function handUse(weapon, heroSize = 'medium') {
  if (weapon.id === 'unarmed') return 'light'
  if (isLongarm(weapon)) return 'two'
  if (weapon.doubleWeapon || /^(chain|three-section staff)$/i.test(weapon.name) || otherEnd(weapon)) return 'double'
  if (weapon.twoHanded || /^crossbow$/i.test(weapon.name)) return 'two'
  const size = weapon.size ?? weapon.details?.find(([label]) => label === 'Size')?.[1]
  const index = sizes.indexOf(size?.toLowerCase())
  const hero = sizes.indexOf(heroSize.toLowerCase())
  if (index < 0 || hero < 0) return null
  return index < hero ? 'light' : index === hero ? 'one' : 'two'
}

// Apocalypse p. 27. The shield occupies one hand. Extra Arms (Future
// p. 206) leaves both ordinary hands free, without granting extra attacks.
export function shieldHandBlock(character, weapon, size, use, paired = false) {
  if (!heldShield(character) || hasMutation(character, 'Extra Arms')) return
  if (paired) return 'Improvised shield occupies one hand. Choose no off-hand weapon or release the shield in Gear.'
  if (weapon.id === 'unarmed' || weapon.id?.startsWith('natural-')) return
  const grip = handUse(weapon, size) ?? use
  if (grip === 'two' || grip === 'double') return 'Release the improvised shield in Gear to use this weapon with both hands.'
  if (grip !== 'light' && grip !== 'one') return 'Improvised shield occupies one hand. Choose weapon use in Full attack.'
}

// Fallout PDF p. 15. A light weapon needs only one hand. Unarmed strikes
// count as light for pairing, but have no weapon hand requirement.
export function oneHanderModifier(character, weapon, heroSize) {
  if (!character.specialAbilities?.some(trait => (trait.name ?? trait) === 'One Hander') ||
      weapon.id === 'unarmed' || weapon.id?.startsWith('natural-')) return 0
  const key = weapon.inventoryId ?? weapon.id
  const use = handUse(weapon, heroSize) ?? character.combatChoices?.pair?.['use-' + key]
  if (use === 'one' || use === 'light') return 1
  if (use === 'two' || use === 'double') return -1
  return null
}

function adjusted(roll, changes) {
  const value = checkModifier(roll.modifier)
  return { ...roll, rows: [...(roll.rows ?? []), ...changes],
    modifier: value === null ? null : changes.reduce((sum, [, amount]) => sum + amount, value) }
}

function hand(profile, label, count, penalty, strength) {
  const attacks = Array.from({ length: count }, (_, index) => {
    const rows = penalty == null ? [] : [['Two-Weapon Fighting · ' + label, penalty]]
    if (index) rows.push([label + ' attack ' + (index + 1), -5 * index])
    return adjusted(profile.attack, rows)
  })
  // Core PDF pp. 131–132. Halve only a positive Strength bonus, rounding down.
  const damageRows = []
  if (strength != null) {
    const extra = profile.damageRoll.rows?.find(([name]) => name === 'Two-handed Strength bonus')
    if (extra?.[1]) damageRows.push(['Remove two-handed bonus', -extra[1]])
    if (label === 'Off hand' && strength > 0) damageRows.push(['Off-hand Strength', -Math.ceil(strength / 2)])
  }
  return { label, profile, attacks, damageRoll: adjusted(profile.damageRoll, damageRows) }
}

// Core PDF pp. 169–170. The active ability already contributes the round's
// penalty to every attack. Copy the highest eligible roll without doubling it.
function withExtraAttack(character, hands, armor) {
  const active = id => character.conditions?.some(condition =>
    conditionActive(condition) && condition.sourceId === 'core.' + id)
  const primary = hands[0]
  const notices = []
  function add(hand, name) {
    hand.attacks.splice(1, 0, adjusted(hand.attacks[0], [[name + ' extra attack', 0]]))
    hand.extra = name
  }
  if (active('flurry-of-blows')) {
    if (armor || primary.profile.weapon.id !== 'unarmed' || hands.length > 1) {
      notices.push('Flurry of Blows requires unarmored, unarmed attacks only.')
    } else add(primary, 'Flurry of Blows')
  }
  if (active('lightning-shot')) {
    const eligible = hands.find(({ profile }) => profile.type === 'Ranged' &&
      profile.weapon.proficiency === 'Personal Firearms Proficiency')
    if (eligible) add(eligible, 'Lightning Shot')
    else notices.push('Lightning Shot requires a qualifying ranged attack.')
  }
  return { hands, notices }
}

export function fullAttack(character, primary, off, armor, size) {
  const blocked = injuryActionBlock(character)
  if (blocked || actsAsDisabled(character)) return { error: blocked || 'No full attack while disabled.' }
  const conflict = shieldHandBlock(character, primary.weapon, size, primary.use, !!off)
  if (conflict) return { error: conflict }
  // FALLOUT-54 applies even when an imported hand choice says otherwise.
  if (off && (isLongarm(primary.weapon) || isLongarm(off.weapon))) {
    return { error: 'Longarms and shotguns require both hands. Use one as the primary weapon with no off-hand weapon.' }
  }
  if (primary.options?.chooseHands || off?.options?.chooseHands) {
    return { error: 'Choose how you hold the weapon to apply One Hander.' }
  }
  const count = primaryAttacks(character)
  if (!off) return withExtraAttack(character, [hand(primary, 'Primary', count)], armor)
  if (!primary.use || !off.use) return { error: 'Confirm how each item is held to calculate the penalties.' }
  // Core PDF p. 168. Living Weapon is never an off-hand strike.
  if (off.weapon.id === 'unarmed' && character.classes?.some(hero => hero.name === 'Martial Artist' && hero.levels > 0)) {
    return { error: 'Living Weapon requires the unarmed strike to be primary.' }
  }
  const same = primary.key === off.key
  const double = same && primary.use === 'double'
  if (same && !double && !(primary.weapon.quantity >= 2) && primary.weapon.id !== 'unarmed') {
    return { error: 'Select a different off-hand item or equip a second copy.' }
  }
  if (!double && [primary.use, off.use].some(use => use === 'two' || use === 'double')) {
    return { error: 'This pairing requires more than two hands.' }
  }
  const penalty = pairPenalties(character, double || off.use === 'light')
  if (primary.type !== off.type && !penalty.mixed) {
    return { error: 'Mixing melee and ranged attacks requires Improved Two-Weapon Fighting.' }
  }
  const strength = combatStrengthCheck(character, armor).modifier
  const secondDie = double && otherEnd(primary.weapon)
  return withExtraAttack(character, [
    hand(primary, 'Primary', count, penalty.primary, double ? strength : undefined),
    hand(secondDie ? { ...off, damage: secondDie } : off, 'Off hand', penalty.offCount, penalty.off,
      off.weapon.damageAbility === 'STR' || off.type === 'Melee' ? strength : undefined),
  ], armor)
}
