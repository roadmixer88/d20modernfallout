import { checkModifier, diceFormula } from './dice.js'
import { featCount } from './passives.js'
import { firePlan } from './firearms.js'
import { classRollEffects } from './class-effects.js'
import { getAbilityCheck } from './ability-check.js'
import { combatStrengthCheck } from './passive-combat.js'
import { objectSizes, weaponRestriction } from './weapon-restrictions.js'

const owns = (hero, name) => featCount(hero, name) > 0
const feature = (hero, name) => hero.specialAbilities?.some(item => item.name === name)
const levels = (hero, name) => hero.classes?.find(c => c.name === name)?.levels ?? 0
const matches = (items, label, name) => items?.some(item =>
  (item.name === label ? item.option : item.name?.startsWith(label + ' (') ? item.name.slice(label.length + 2, -1) : '')
    ?.trim().toLowerCase() === name?.trim().toLowerCase())

// Core PDF pp. 82, 87. Recheck the caps when the roster or level changes.
export function meleeTrades(hero, choices = {}) {
  const bab = Math.max(0, checkModifier(hero.saves.find(([name]) => name === 'Base Attack Bonus')?.[1]) ?? 0)
  const maxPower = owns(hero, 'Power Attack') ? bab : 0
  const maxExpertise = owns(hero, 'Combat Expertise') ? Math.min(5, bab) : 0
  const cap = (value, max) => Math.min(max, Math.max(0, Math.trunc(Number(value)) || 0))
  return { maxPower, maxExpertise, power: cap(choices.power, maxPower), expertise: cap(choices.expertise, maxExpertise) }
}

// Core Table 4-8, PDF p. 110. Infiltrator changes only the damage size
// (p. 172). Fight with Anything removes only the penalty (Apocalypse p. 59).
export { objectSizes }
export function improvisedAttack(hero, species, size, thrown = false) {
  const index = objectSizes.indexOf(size)
  const actor = objectSizes.findIndex(label => label.toLowerCase() === (species?.size ?? 'medium').toLowerCase())
  const attackType = thrown ? 'Ranged' : 'Melee'
  if (index < 0 || index > actor + 1 || weaponRestriction(species, { size, attackType })) return null
  const dice = ['1d2', '1d3', '1d4', '1d6', '1d8', '2d6', '2d8']
  const damage = dice[Math.min(dice.length - 1, index + Number(levels(hero, 'Infiltrator') >= 7))]
  return { id: 'improvised-' + size + (thrown ? '-thrown' : ''), name: 'Improvised (' + size + ')',
    size, improvised: true, damage, attackType, thrown,
    damageAbility: 'STR', twoHanded: index > actor, rangeIncrementFeet: thrown ? [10, 10, 10, 15, 30, 60, 120][actor] : undefined,
    details: [['Damage', damage], ['Break chance', '50% on qualifying impact']], source: 'Core PDF p. 110' }
}

export function isLongarm(item) {
  return item.weaponGroup === 'longarm' || item.weaponGroup === 'shotgun'
}

// FALLOUT-14 uses adjacency. Distance gives the usual grid default, but
// the player can override it for larger creatures and unusual positions.
export function adjacentTarget(choices) {
  const distance = choices.distance
  return choices.adjacent ?? (distance != null && distance !== '' && distance >= 0 && distance <= 5)
}

// Core pp. 145–148, Fallout p. 46, FALLOUT-14. These are outgoing
// melee modifiers, separate from the position of an incoming target.
export function meleePosition(choices = {}) {
  const rows = []
  if (choices.prone) rows.push(['Attacking prone', -4])
  if (choices.flanking) rows.push(['Flanking', 2])
  if (choices.higherGround) rows.push(['Higher ground', 1])
  return rows
}

// Core PDF pp. 81–83, 87–90, 96–98, 131–132, 167, 177, 184. Fallout PDF pp. 15, 19–20.
export function namedOptions(hero, armor, item, type, dice, choices = {}, reach = 5) {
  const has = name => owns(hero, name)
  const melee = type === 'Melee'
  const ranged = type === 'Ranged'
  const thrown = item.thrown || item.category === 'thrown'
  const proneBlocked = ranged && choices.prone && (thrown || /^(?:(?:compound |short |long )?bow|longbow|shortbow|sling|throwing knife)$/i.test(item.name))
  const { attack, damage } = classRollEffects(hero, item.name)
  if (item.improvised && levels(hero, 'Infiltrator') < 2 && !has('Fight with Anything')) attack.push(['Improvised', -4])
  const focused = attack.some(([name]) => name === 'Greater Weapon Focus')
  const soldier = matches(hero.specialAbilities, 'Weapon Specialization', item.name) ||
    matches(hero.specialAbilities, 'Weapon Spec.', item.name)
  const improved = soldier && levels(hero, 'Soldier') >= 5
  // Fallout PDF pp. 31–32, 40–42, 45.
  const enhanced = melee && levels(hero, 'Enclave Enhanced Deathclaw') >= 5
  const braced = has('Steady Arm') || levels(hero, 'Scourge of the Wastes') >= 7
  if (levels(hero, 'Hunter/Warrior') >= 10 && (!armor || armor.category === 'light') &&
      /^simple(?: weapons? proficiency)?$/i.test(item.proficiency)) attack.push(['Warrior’s Heart', 3])
  const rates = String(item.rateOfFire ?? '').split(/[,/ ]+/)
  const firearm = ranged && !!(item.ammunition || /firearm/i.test(item.proficiency) || rates.some(r => ['S', 'A'].includes(r)))
  const automatic = soldier && levels(hero, 'Soldier') >= 10 ? 'Critical Strike'
    : firearm && has('Sniper') ? 'Sniper' : null
  const printed = item.critical ?? item.details?.find(([k]) => k === 'Critical threat')?.[1] ??
    item.summary?.match(/\b(1\d|20)(?:[–-]20)?\s+critical/i)?.[1]
  const finesse = feature(hero, 'Finesse')
  const threat = (parseInt(printed, 10) || 20) - Number(!!improved) - Number(enhanced) - Number(!!finesse)
  const heavy = feature(hero, 'Heavy Handed')
  const formula = diceFormula(dice)
  const modes = []
  if (!item.gravityModel && firearm && rates.includes('S') && has('Double Tap')) modes.push('Double Tap')
  if (firearm && rates.includes('A') && has('Burst Fire')) modes.push('Burst Fire')
  const round = ranged && item.futureLoad?.type
  if (!item.gravityModel && ranged && formula?.count > 1 && (has('Skip Shot') || round === 'Deflecting')) modes.push('Skip Shot')
  const gun = ranged && (item.kind === 'firearm' || isLongarm(item) || item.weaponGroup === 'handgun' ||
    (!item.kind && firearm))
  const shot = !item.gravityModel && (gun || (ranged && (item.magazineCapacity || item.capacity || rates.includes('A') || rates.includes('S'))))
    ? firePlan(item, rates, has, choices, modes) : undefined
  const mode = modes.includes(choices.mode) && choices.item === item.id ? choices.mode : ''
  if (round === 'Seeker' && shot && !shot.suppress) attack.push(['Seeker ammunition', 1])
  const bonusDice = mode === 'Double Tap' ? 1 : mode === 'Burst Fire' ? 2 : 0
  if (bonusDice || mode === 'Skip Shot') attack.push([mode, mode === 'Burst Fire' && !braced ? -4 : -2])
  if (shot?.area && !has('Advanced Firearms Proficiency')) attack.push(['Autofire without advanced proficiency', -4])
  if (mode === 'Skip Shot') dice = dice.replace(/^\d+/, String(formula.count - 1))
  const extraDice = bonusDice && formula ? bonusDice + 'd' + formula.sides : undefined
  const distance = choices.distance === '' ? NaN : Number(choices.distance)
  const increment = Number(item.rangeIncrementFeet) * (has('Far Shot') ? thrown ? 2 : 1.5 : 1)
  if (ranged && isLongarm(item) && adjacentTarget(choices)) attack.push(['Adjacent longarm attack', -4])
  let beyond = melee && item.reachFeet != null && distance > item.reachFeet
  if (ranged && distance >= 0) {
    if (distance <= 30 && has('Point Blank Shot')) {
      attack.push(['Point Blank Shot', 1])
      damage.push(['Point Blank Shot', 1])
    }
    if (increment > 0) {
      const steps = Math.floor(distance / increment)
      beyond = distance > increment * (thrown ? 5 : 10)
      if (steps) attack.push(['Range penalty', -2 * steps])
      if (steps && item.weaponGroup === 'shotgun') damage.push(['Shotgun range', -steps])
      // FALLOUT-43 (Fallout PDF p. 19). Ammunition and rate alone do not establish weapon group.
      if (steps > 5 && !thrown && (item.weaponGroup === 'handgun' || isLongarm(item)) && has('Sharpshooter')) {
        attack.push(['Sharpshooter', steps - 5])
      }
    }
  }
  if (ranged && choices.intoMelee && !choices.clearShot && !shot?.area) attack.push(has('Precise Shot') ? ['Precise Shot', 0] : ['Target in melee', -4])
  const substitutions = []
  if (!hero.conditions?.some(row => row.sourceId === 'core.exploit-weakness')) {
    const base = melee ? combatStrengthCheck(hero, armor, true).modifier : getAbilityCheck(hero, 'DEX', armor).modifier
    for (const [label, key, eligible] of [
      ['Smart Weapon', 'INT', matches(hero.specialAbilities, 'Smart Weapon', item.name)],
      ['Weapon Finesse', 'DEX', melee && matches(hero.feats, 'Weapon Finesse', item.name)],
    ]) {
      if (!eligible || base == null) continue
      const value = getAbilityCheck(hero, key, armor).modifier
      if (value != null) substitutions.push([label + ' (' + key + ')', value - base])
    }
    const best = substitutions.reduce((a, b) => b[1] > a[1] ? b : a, ['', 0])
    const chosen = choices.ability == null ? best : substitutions.find(([key]) => choices.ability === key)
    if (chosen?.[0]) attack.push(chosen)
  }
  if (melee && choices.nonlethal) attack.push(levels(hero, 'Investigator') >= 4 ?
    ['Nonlethal Force', 0] : ['Nonlethal attack', -4])
  // Fallout PDF p. 15. Fast Shot bars a firearm shot at a held item,
  // even without Sunder. A carried item need not be in the target's hands.
  const fastShot = gun && !!feature(hero, 'Fast Shot')
  const heldBlocked = fastShot && choices.object === 'held'
  // Core p. 140 and Fallout p. 15. Keep the extra shot separate from the
  // ordinary melee pool. Distance also drives the weapon's normal penalties.
  const fastShotBlock = hero.abilityUses?.['round:fast-shot'] ? 'Fast Shot used this round.' :
    choices.object ? 'Fast Shot requires a provoking opponent.' :
    !(distance >= 0 && distance <= reach) ? 'Set distance within melee reach (' + reach + ' ft).' : undefined
  const sunder = !heldBlocked && has('Sunder') && ['held', 'carried', 'object'].includes(choices.object)
  if (sunder && choices.object !== 'object') attack.push(['Sunder', 4])
  return { attack, damage, dice, substitutions, automatic, threat, heavy, finesse, focused, modes, mode, extraDice, shot,
    beyond, increment, sunder, heldBlocked, proneBlocked, fastShot, fastShotBlock, melee, ranged, increased: melee && levels(hero, 'Glowing One') >= 5 }
}

// Fallout PDF p. 16, FALLOUT-08. The player confirms a kill and the next
// foe's reach. Recompute the highest attack with the current hand penalties.
export function rabidAttack(character, highest) {
  if (character.species !== 'Deathclaw' || character.combatChoices?.object || highest?.modifier == null ||
      !character.specialAbilities?.some(item => (item.name ?? item) === 'Rabid')) return null
  return { ...highest, label: 'Rabid', dice: '1d20', cleave: false, scourge: false }
}
