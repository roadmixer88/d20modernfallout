import { classRollEffects } from './class-effects.js'
import { damagingMutations } from './mutation-damage.js'
import { conditionEffects } from './conditions.js'
import { featCount, hasMutation } from './passives.js'
import { checkModifier } from './dice.js'
import { getAbilityCheck } from './ability-check.js'

// D20 Future PDF pp. 204–210. Each attack can repeat on a full attack.
const naturalMutations = [
  ['Fangs', 'Bite', 'Piercing', 206],
  ['Tail', 'Slam', 'Bludgeoning', 209],
  ['Tentacle', 'Slam', 'Bludgeoning', 209],
  ['Claws', 'Claw', 'Slashing', 205],
  ['Great Horns', 'Gore', 'Piercing', 207],
  ['Stinger', 'Sting', 'Piercing', 209],
]

// Apocalypse p. 59. Each selected mutation has its own daily allowance.
export function mutationBoosts(character) {
  const selected = new Set()
  for (const feat of character.feats ?? []) {
    const name = feat.name === 'Mutation Damage Boost' ? feat.option : /^Mutation Damage Boost \((.+)\)$/.exec(feat.name)?.[1]
    if (name && damagingMutations(character.mutations)?.includes(name)) selected.add(name)
  }
  if (!selected.size) return []
  const con = getAbilityCheck(character, 'CON').modifier
  const limit = con == null ? 0 : 1 + Math.max(0, con)
  return [...selected].map(name => {
    const id = 'mutation-boost:' + name
    const key = 'day:' + id
    const used = character.abilityUses?.[key] ?? 0
    const manual = !naturalMutations.some(([attack]) => attack === name) && name !== 'Acidic Saliva'
    return { name, id, key, used, limit, manual, remaining: Math.max(0, limit - used) }
  })
}

// Apocalypse pp. 95–96. Extra dice are separate damage, never multiplied.
export function mutationBonuses(character, name, bite) {
  const has = (development, mutation) => character.specialAbilities?.some(row =>
    row.development === development && row.mutation === mutation)
  const bonus = []
  if (has('Damaging Mutation', name)) bonus.push({ name: 'Damaging Mutation', extra: '1d6' })
  if (bite && hasMutation(character, 'Acidic Saliva')) {
    bonus.push({ name: 'Acidic Saliva', extra: '1d4' })
    if (has('Damaging Mutation', 'Acidic Saliva')) bonus.push({ name: 'Damaging Mutation · Acidic Saliva', extra: '1d6' })
  }
  let injury
  // Future pp. 209–210, Core Table 2-5. Target saves belong to the GM.
  if (name === 'Stinger') {
    const dc = 13 + Number(has('Focus Mutation', name))
    injury = `Injury poison · Fortitude DC ${dc} · 1d6 Strength, then paralysis for 2d6 minutes.`
  }
  if (bite && hasMutation(character, 'Venomous Bite')) {
    const con = getAbilityCheck(character, 'CON').modifier
    const dc = Number.isInteger(character.level) && con != null
      ? 10 + Math.floor(character.level / 2) + con + Number(has('Focus Mutation', 'Venomous Bite'))
      : '10 + half level + Constitution modifier'
    injury = `Venomous Bite · Fortitude DC ${dc} · 1d4 Constitution initially and again on a failed secondary save.`
  }
  return { focus: has('Focus Mutation', name), bonus, injury }
}

export function mutationAttacks(character, species) {
  const damage = { small: '1d4', large: '1d8' }[species?.size] ?? '1d6'
  return naturalMutations.filter(([name]) => hasMutation(character, name)).map(([name, form, type, page]) => {
    const reachFeet = name === 'Tentacle' ? 10 : species?.reachFeet ?? 5
    if (name === 'Great Horns' && character.mutations.some(m => m.name === name && m.option === 'Curved')) type = 'Bludgeoning'
    return {
      id: 'natural-' + name.toLowerCase().replaceAll(' ', '-'), name, attackType: 'Melee', damage, damageAbility: 'STR',
      reachFeet, repeatableNatural: true, source: 'D20 Future.pdf · PDF p. ' + page,
      details: [['Natural attack', form], ['Damage type', type], ['Reach', reachFeet + ' ft'],
        ['Provokes an attack of opportunity', 'No']],
    }
  })
}

export function grappleBonuses(character, targets = ['attack.roll', 'attack.grapple.roll']) {
  const bonuses = classRollEffects(character, 'Grapple').attack
  // Future PDF pp. 205–206, 209. Earlier sheets may have a manual Grapple bonus.
  const sources = ['Extra Arms', 'Tentacle'].filter(name => hasMutation(character, name))
  const effects = conditionEffects(character, ['roll.all', 'roll.d20', ...targets])
  let mutation = sources.length ? [sources[0], 4] : null
  for (const { source, value, bonusType } of effects) {
    if (value === 4 && sources.some(name => source?.trim().toLowerCase() === name.toLowerCase())) continue
    if (bonusType === 'mutation' && value > 0) {
      if (!mutation || value > mutation[1]) mutation = [source, value]
    } else bonuses.push([source, value])
  }
  if (mutation) bonuses.push(mutation)
  return bonuses
}

function addRows(roll, rows) {
  const base = checkModifier(roll.modifier)
  return { ...roll, rows: [...roll.rows, ...rows],
    modifier: base === null ? null : base + rows.reduce((sum, [, value]) => sum + value, 0) }
}

// Core PDF pp. 78, 81–82, 85–86, 90, 137, 166–169. Keep the sheet's
// live melee roll (including temporary effects) and adjust only the strike.
export function unarmedProfile(character, attack, damage, choices = {}) {
  const feat = name => featCount(character, name) > 0
  const feature = name => character.specialAbilities?.some(row => row.name === name)
  const selected = name => character.specialAbilities?.some(row =>
    row.name === name && row.option?.toLowerCase() === 'unarmed strike')
  const levels = name => character.classes?.find(hero => hero.name === name)?.levels ?? 0
  const artist = levels('Martial Artist')
  const trained = !!artist || feat('Combat Martial Arts')
  const brawl = feat('Improved Brawl') ? 2 : feat('Brawl') ? 1 : 0
  const knockout = feat('Improved Knockout Punch') ? 3 : feat('Knockout Punch') ? 2 : 0
  const forceCritical = !!knockout && !!choices.knockout
  const lethal = !forceCritical && !!choices.lethal
  const living = artist >= 8 ? 10 : artist >= 4 ? 8 : artist >= 1 ? 6 : 0
  // Brawl grants its larger damage die only for nonlethal damage.
  const sides = Math.max(living, trained ? 4 : 3, lethal || !brawl ? 0 : brawl === 2 ? 8 : 6)
  const bonuses = classRollEffects(character, 'Unarmed strike')
  if (brawl) {
    const active = conditionEffects(character, ['roll.all', 'roll.d20', ...(attack.targets ?? [])])
    const competence = Math.max(0, ...active.filter(row => row.bonusType === 'competence').map(row => row.value))
    if (brawl > competence) bonuses.attack.push([brawl === 2 ? 'Improved Brawl' : 'Brawl', brawl - competence])
  }
  if (lethal && !trained) bonuses.attack.push(['Lethal unarmed attack', -4])
  // Fallout PDF pp. 15–20 and 30–31. FALLOUT-04 applies after other expansions.
  if (feat('Drunken Master') && choices.alcohol) bonuses.attack.push(['Drunken Master', 2])
  if (feature('Domesticated')) bonuses.damage.push(['Domesticated', -4])
  const specialized = selected('Weapon Specialization') || selected('Weapon Spec.')
  const improved = selected('Improved Critical') || (specialized && levels('Soldier') >= 5)
  const automatic = feat('Slayer') || selected('Critical Strike') || (specialized && levels('Soldier') >= 10)
  const threat = 20 - Number(feat('Improved Combat Martial Arts')) - Number(improved) -
    Number(levels('Enclave Enhanced Deathclaw') >= 5) - Number(!!feature('Finesse'))
  return {
    attack: addRows(attack, bonuses.attack), damage: addRows(damage, bonuses.damage),
    sides, lethal, trained, threat, automatic, forceCritical,
    criticalFactor: feat('Advanced Combat Martial Arts') || (forceCritical && knockout === 3) ? 3 : 2,
    confirmations: automatic ? 0 : feature('Heavy Handed') ? 2 : 1,
    increased: levels('Glowing One') >= 5,
    silent: feat('Silent Death') && !!choices.silent,
    options: { knockout: !!knockout, alcohol: feat('Drunken Master'), silent: feat('Silent Death'),
      street: feat('Streetfighting') || feat('Street Fighting') },
  }
}

// Core PDF p. 132. Confirm with the original attack modifiers, even if the
// first roll consumed an effect. A repeated More Criticals perk caps at +3.
export function unarmedConfirmation(character, attack) {
  const extra = Math.min(3, featCount(character, 'More Criticals'))
  const applied = attack.rows.some(([name]) => name === 'More Criticals')
  return addRows(attack, extra && !applied ? [['More Criticals', extra]] : [])
}

// Core pp. 37, 131–132. AP and Action Trust change the total, never the natural die.
export function unarmedHit(die, modifier, defense, total = die + modifier) {
  if (die === 1) return false
  if (die === 20) return true
  const target = checkModifier(defense)
  return target === null ? null : total >= target
}

export function unarmedDamage(profile, critical, street = false) {
  const { damage, sides, increased, silent, lethal, criticalFactor } = profile
  const copies = (critical ? criticalFactor : 1) + Number(silent)
  const rows = [...damage.rows]
  if (critical) rows.push(['Critical ×' + criticalFactor, (criticalFactor - 1) * damage.modifier])
  if (silent) rows.push(['Silent Death', damage.modifier])
  return {
    ...damage, label: 'Unarmed ' + (critical ? 'critical ' : '') + 'damage · ' + (lethal ? 'lethal' : 'nonlethal'),
    rows, dice: copies + 'd' + sides, modifier: damage.modifier == null ? null : damage.modifier * copies,
    critical, minimum: 1, copies, ...(increased && { multiplier: 1.5 }),
    ...(street && profile.options.street && { extraDice: '1d4' }),
  }
}
