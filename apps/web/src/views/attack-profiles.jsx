import React from 'react'
import { nervePinchDC } from '../../../../packages/rules/feat-actions.js'
import { hasProficiency } from '../../../../packages/rules/passives.js'
import { actsAsDisabled, pendingAttack } from '../../../../packages/rules/injury-recovery.js'
import { startingSpecies } from '../../../../packages/compendium/character-creation.js'
import { getAbilityCheck } from '../../../../packages/rules/ability-check.js'
import { conditionRows, d20ConditionRows } from '../../../../packages/rules/conditions.js'
import { vehicleAdjustments } from '../../../../packages/rules/vehicle-speed.js'
import { carrying } from '../../../../packages/rules/carrying.js'
import { checkModifier, diceFormula } from '../../../../packages/rules/dice.js'
import { signedModifier } from '../../../../packages/rules/skill-check.js'
import { combatStrengthCheck, meleeSmash } from '../../../../packages/rules/passive-combat.js'
import { grappleBonuses, mutationAttacks, mutationBonuses, mutationBoosts, unarmedProfile } from '../../../../packages/rules/unarmed.js'
import { meleePosition, meleeTrades, namedOptions, improvisedAttack } from '../../../../packages/rules/attack-options.js'
import { weaponRestriction } from '../../../../packages/rules/weapon-restrictions.js'
import { oneHanderModifier, shieldHandBlock } from '../../../../packages/rules/paired-attacks.js'
import { equipmentLoadout, withWeaponStats } from '../equipment.js'
import { eligibleWeapon } from '../../../../packages/rules/future-ammo.js'
import { NamedActions } from './attack-options.jsx'
import { PairedAttacks } from './paired-attacks.jsx'
import { DefenseContext } from './defense-context.jsx'
import { Unarmed } from './unarmed.jsx'
import { combatActionBlock, fightingDefensively } from '../../../../packages/rules/total-defense.js'

const abilityForAttack = { Melee: 'STR', Ranged: 'DEX', Grapple: 'STR' }
const sizes = ['tiny', 'small', 'medium', 'large', 'huge']

const typeTarget = (roll, type) => `${roll}.${type.toLowerCase()}.roll`
const namedTarget = (roll, id) => `${roll}.named.${id}.roll`

export function attackCheck(character, species, activeArmor, type, recorded, recordedRows, attackId) {
  const stat = character.combat.find(([label]) => label === type)
  const base = checkModifier(recorded ?? stat?.[1])
  if (base === null) return { modifier: null, rows: [] }

  const ability = abilityForAttack[type] === 'STR' ? combatStrengthCheck(character, activeArmor, true)
    : getAbilityCheck(character, abilityForAttack[type], activeArmor)
  const bab = checkModifier(character.saves.find(([label]) => label === 'Base Attack Bonus')?.[1])
  const rows = (recordedRows ?? (base === checkModifier(stat?.[1]) ? stat?.[2] : undefined))
    ?.filter(([, value]) => checkModifier(value) !== null) ?? []
  if (!rows.length && ability.base !== null && bab !== null) {
    rows.push(['Base Attack Bonus', bab], ability.rows[0])
    const size = species?.sizeConsequences?.[type === 'Grapple' ? 'grapple' : 'attack']
    if (size) rows.push(['Size modifier', size])
  }
  const unexplained = base - rows.reduce((total, [, value]) => total + checkModifier(value), 0)
  if (unexplained || !rows.length) rows.push([rows.length ? 'Other recorded attack modifiers' : 'Recorded attack modifier', unexplained])
  rows.push(...ability.rows.slice(1))
  const exploit = character.conditions?.some(row => row.kind === 'ability' && row.sourceId === 'core.exploit-weakness')
  const intelligence = exploit && getAbilityCheck(character, 'INT', activeArmor).modifier
  const substitution = exploit && intelligence != null && ability.modifier != null ? intelligence - ability.modifier : 0
  if (exploit) rows.push(['Exploit Weakness (INT instead of ' + abilityForAttack[type] + ')', substitution])
  const armorPenalty = activeArmor?.attackPenalty ?? 0
  if (armorPenalty) rows.push([`Armor attack penalty (${activeArmor.name})`, armorPenalty])
  const targets = ['stat.base-attack', 'attack.roll']
  if (type) targets.push(typeTarget('attack', type))
  if (attackId) targets.push(namedTarget('attack', attackId))
  const conditions = type === 'Grapple' ? grappleBonuses(character, targets) : d20ConditionRows(character, targets)
  conditions.push(...vehicleAdjustments(character, true))
  const load = carrying(character, activeArmor)
  if (load.overloaded) return { modifier: null, rows, targets }
  if ((type === 'Melee' || type === 'Ranged') && fightingDefensively(character)) conditions.push(['Fighting defensively', -4])
  if ((type === 'Melee' || type === 'Ranged') && character.combatChoices?.unseenAttacker) conditions.push(['Invisible attacker', 2])
  if (load.penalty) conditions.push(['Encumbrance', load.penalty])
  if (type === 'Melee') {
    const { power, expertise } = meleeTrades(character, character.combatChoices)
    conditions.push(...meleePosition(character.combatChoices))
    if (power) conditions.push(['Power Attack', -power])
    if (expertise) conditions.push(['Combat Expertise', -expertise])
  }
  rows.push(...conditions)
  return { modifier: base + (ability.adjustment ?? 0) + substitution + armorPenalty + conditions.reduce((sum, [, amount]) => sum + amount, 0), rows, targets }
}

function inventoryAttacks(weapons, species) {
  return weapons.filter(entry => !entry.blocked).map(({ item, profile, legacyId }) => {
    const { attackType = 'Ranged', damage, damageType, proficiency, critical, size } = profile
    const weaponSize = sizes.indexOf(size?.toLowerCase())
    const characterSize = sizes.indexOf(species?.size ?? 'medium')
    const twoHanded = attackType === 'Melee' && weaponSize > characterSize
    return {
      attackType, damage, proficiency,
      damageAbility: attackType === 'Melee' ? 'STR' : undefined, twoHanded,
      summary: profile.model === 'Gravity snare' ? 'Reflex DC 13' : damage ? `${damage} base damage` : 'Damage unavailable',
      details: [['Attack type', attackType], ...(profile.model === 'Gravity snare' ? [['Effect', 'Reflex DC 13']] :
        [['Base damage', damage], ['Damage type', damageType], ['Critical threat', critical]]), ['Proficiency', proficiency]],
      ...profile, inventoryId: item.id, quantity: item.quantity, capacity: item.capacity, apocalypse: item.apocalypse,
      gravityModel: item.prototypeWeapon?.model, designation: item.prototypeWeapon?.designation ?? item.pl7Weapon?.designation,
      futureLoad: item.loaded > 0 && item.futureLoad && eligibleWeapon(item, profile) ? item.futureLoad : undefined,
      id: legacyId ?? item.equipment ?? `inventory-${item.id}`, name: item.name, source: sourceLabel(profile.source),
    }
  })
}

export function sourceLabel(source) {
  if (!source || typeof source === 'string') return source
  return source.pdfPages?.length ? `${source.file} · PDF p. ${source.pdfPages.join(', ')}` : source.file
}

function naturalAttacks(species) {
  return (species?.naturalAttacks ?? []).map(({ form, damage, threatRange }) => ({
    id: `natural-${form.replaceAll(' ', '-')}`, name: form[0].toUpperCase() + form.slice(1), attackType: 'Melee',
    damage, damageAbility: 'STR', summary: `${damage} base damage`,
    details: [['Attack type', 'Natural melee'], ['Critical threat', threatRange.join('–')]],
    source: `${species.sourcePdf} · PDF p. ${species.source.pdfPages.join(', ')}`,
  }))
}

export function damageCheck(character, activeArmor, weapon, type, damage) {
  const ability = weapon.damageAbility === 'STR' ? combatStrengthCheck(character, activeArmor)
    : weapon.damageAbility && getAbilityCheck(character, weapon.damageAbility, activeArmor)
  const legacyStrength = !weapon.damage && type === 'Melee' ? combatStrengthCheck(character, activeArmor) : undefined
  const rows = ability ? [...ability.rows] : legacyStrength?.rows.slice(1) ?? []
  let modifier = ability ? ability.modifier : legacyStrength?.adjustment ?? 0
  if (weapon.twoHanded && modifier > 0) {
    const bonus = Math.floor(modifier / 2)
    rows.push(['Two-handed Strength bonus', bonus])
    modifier += bonus
  }
  if (type === 'Melee' && character.specialAbilities?.some(({ name }) => name === 'Heavy Handed')) {
    rows.push(['Heavy Handed', 2])
    if (modifier !== null) modifier += 2
  }
  const smash = type === 'Melee' && meleeSmash(character)
  if (smash) {
    rows.push(['Melee Smash', smash])
    if (modifier !== null) modifier += smash
  }
  const targets = ['roll.all', 'damage.roll', namedTarget('damage', weapon.id)]
  if (type) targets.push(typeTarget('damage', type))
  const conditions = conditionRows(character, targets)
  const { power } = meleeTrades(character, character.combatChoices)
  if (type === 'Melee' && power) conditions.push(['Power Attack', power])
  if (diceFormula(damage)?.sides === 20) {
    const custom = character.conditions?.filter(condition => condition.kind === 'custom')
    conditions.push(...conditionRows({ conditions: custom }, ['roll.d20']))
  }
  rows.push(...conditions)
  if (modifier !== null) modifier += conditions.reduce((sum, [, amount]) => sum + amount, 0)
  return { modifier, rows, targets }
}

function damageFormula(damage, modifier) {
  const formula = diceFormula(damage)
  if (!formula || modifier === null) return 'unavailable'
  const total = formula.adjustment + modifier
  return `${formula.count}d${formula.sides}${total ? signedModifier(total) : ''}`
}

export function weaponProfile(character, species, activeArmor, weapon) {
  const range = weapon.details?.find(([label]) => label === 'Range')?.[1]
  const type = weapon.attackType ?? (range === 'Melee' || range === 'Ranged' ? range : undefined)
  const summary = weapon.summary ?? ''
  const attackBonus = weapon.attackModifier ?? summary.match(/([+−-]?\d+)\s+attack\b/i)?.[1]
  let damage = weapon.damage ?? summary.match(/(\d*d\d+(?:\s*[+−-]\s*\d+)?)\s+damage\b/i)?.[1]
  const attack = attackCheck(character, species, activeArmor, type, attackBonus, weapon.attackRows, weapon.id)
  if (weapon.proficiency && character.created && !character.sampleOrigin && !hasProficiency(character, weapon.proficiency)) {
    attack.rows.push(['Weapon nonproficiency', -4])
    if (attack.modifier !== null) attack.modifier -= 4
  }
  const damageRoll = damageCheck(character, activeArmor, weapon, type, damage)
  const choices = character.combatChoices
  const effects = namedOptions(character, activeArmor, weapon, type, damage,
    { ...choices, ability: choices?.abilities?.[weapon.id] }, species?.reachFeet)
  const hands = oneHanderModifier(character, weapon, species?.size)
  if (effects.proneBlocked) attack.modifier = damageRoll.modifier = null
  if (weapon.apocalypse?.model === 'Tire shredder') effects.attack.push(['Tire shredder', 2])
  if (weapon.repeatableNatural || weapon.id === 'natural-bite') {
    const bite = weapon.name === 'Fangs' || weapon.id === 'natural-bite'
    const { focus, bonus, injury } = mutationBonuses(character, weapon.name, bite)
    effects.boosts = mutationBoosts(character).filter(row => row.name === weapon.name ||
      (bite && row.name === 'Acidic Saliva'))
    if (injury) effects.injury = injury
    if (focus) effects.attack.push(['Focus Mutation', 1])
    if (bonus.length) effects.mutationDice = bonus
    if (weapon.name === 'Tail' || weapon.name === 'Stinger') {
      const other = weapon.name === 'Tail' ? 'Stinger' : 'Tail'
      if (character.abilityUses?.['round:' + other]) {
        effects.mutationBlock = other + ' already used this round.'
        attack.modifier = damageRoll.modifier = null
      } else attack.mutationUse = weapon.name
    }
  }
  if (hands && !attack.rows.some(([name, amount]) => name === 'One Hander' && checkModifier(amount) === hands)) {
    effects.attack.push(['One Hander', hands])
  }
  if (hands === null) {
    effects.chooseHands = true
    attack.modifier = null
  }
  const grip = choices?.pair?.['use-' + (weapon.inventoryId ?? weapon.id)]
  effects.shieldBlock = shieldHandBlock(character, weapon, species?.size, grip)
  if (effects.shieldBlock) attack.modifier = damageRoll.modifier = null
  const size = weapon.size ?? weapon.details?.find(([key]) => key === 'Size')?.[1]
  const rank = sizes.indexOf(size?.toLowerCase())
  effects.light = rank >= 0 && rank < sizes.indexOf(species?.size ?? 'medium')
  if (effects.focused && type === 'Ranged') damageRoll.targets.push('damage.focused.roll')
  damage = effects.dice
  for (const [roll, bonuses] of [[attack, effects.attack], [damageRoll, effects.damage]]) {
    for (const [label, amount] of bonuses) {
      roll.rows.push([label, amount])
      if (roll.modifier !== null) roll.modifier += amount
    }
  }
  return { weapon, type, attack, damageRoll, damage, options: effects }
}

export function weaponRolls(profile, character, onRoll, onChange, showTotals = false) {
  const { attack, damage, damageRoll, options } = profile
  if (options.shieldBlock) return { actions: <small>{options.shieldBlock}</small>, summary: 'Shield hand occupied' }
  const attackTotal = options.chooseHands ? 'pending' : signedModifier(attack.modifier)
  const damageTotal = damageFormula(damage, damageRoll.modifier) + (options.extraDice ? ' + ' + options.extraDice : '') +
    (options.mutationDice ?? []).map(die => ' + ' + die.extra).join('')
  const actions = onRoll && <>
    {profile.weapon.repeatableNatural && <small>{profile.weapon.reachFeet} ft reach · Does not provoke</small>}
    {options.chooseHands && <small>One Hander pending. Select this weapon in Full attack and choose its use.</small>}
    <NamedActions {...{ profile, character, onRoll, onChange, showTotals, attackTotal, damageTotal }} />
  </>
  const critical = profile.weapon.summary?.split(' · ').find(part => part.includes('critical'))
  const attackSummary = options.chooseHands ? 'Attack pending' : `${attackTotal} attack`
  const effect = profile.weapon.gravityModel === 'Gravity snare' ? 'Reflex DC 13' : `Damage ${damageTotal}`
  return { actions, summary: [attackSummary, effect, critical].filter(Boolean).join(' · ') }
}

export function namedAttacks(character, species, weapons, includeUnequipped = false) {
  const linkedIds = new Set(weapons.flatMap(({ item, profile }) => [item.equipment, profile.id]).filter(Boolean))
  const standalone = character.attacks.filter(attack => !linkedIds.has(attack.id) && !attack.inventoryId && !attack.catalogId)
    .map(withWeaponStats)
    .filter(weapon => !weaponRestriction(species, weapon))
  const selected = includeUnequipped ? weapons : weapons.filter(entry => entry.equipped)
  const choices = character.combatChoices
  const improvised = improvisedAttack(character, species, choices?.size, choices?.thrown)
  return [...(improvised ? [improvised] : []), ...standalone, ...naturalAttacks(species),
    ...mutationAttacks(character, species), ...inventoryAttacks(selected, species)]
}

export function combatConditionTargets(character, equipment = equipmentLoadout(character)) {
  const species = startingSpecies.find(species => species.name === character.species)
  // Retain options for owned items even while unequipped. Rolls still use only the active loadout.
  const attacks = namedAttacks(character, species, equipment.weapons, true)
  const targets = character.combat.flatMap(([type]) => [
    { group: 'Combat', label: `${type} attacks`, target: typeTarget('attack', type) },
    ...(type === 'Grapple' ? [] : [{ group: 'Combat', label: `${type} damage`, target: typeTarget('damage', type) }]),
  ])
  for (const { id, name } of attacks) {
    const label = attacks.some(other => other.name === name && other.id !== id) ? `${name} (${id})` : name
    for (const roll of ['attack', 'damage']) {
      targets.push({ group: 'Individual attacks', label: `${label} ${roll}`, target: namedTarget(roll, id) })
    }
  }
  return targets
}

export function Strike({ character, species, activeArmor, onRoll, onCombatChange, profiles }) {
  const context = character.combatChoices ?? {}
  if (combatActionBlock(character)) {
    return <DefenseContext character={character} activeArmor={activeArmor} context={context.defense}
      onChange={onCombatChange && (defense => onCombatChange({ ...context, defense }))} />
  }
  const attack = attackCheck(character, species, activeArmor, 'Melee', undefined, undefined, 'unarmed')
  const damage = damageCheck(character, activeArmor, { id: 'unarmed', damageAbility: 'STR' }, 'Melee', '1d3')
  const strike = unarmedProfile(character, attack, damage, context.unarmed?.choices)
  const unarmed = { weapon: { id: 'unarmed', name: 'Unarmed strike', damageAbility: 'STR' },
    type: 'Melee', options: { ...strike, pinchDC: nervePinchDC(character, activeArmor), automatic: strike.automatic ? 'Automatic' : null, heavy: strike.confirmations === 2,
      melee: true, light: true, substitutions: [], modes: [] }, attack: strike.attack, damageRoll: strike.damage, damage: '1d' + strike.sides }
  return <>
    {onRoll && !actsAsDisabled(character) && !pendingAttack(character) && <PairedAttacks {...{ character, activeArmor, onRoll, onCombatChange }} profiles={[...profiles.filter(p => !p.options.beyond && !p.options.heldBlocked && !p.options.proneBlocked), unarmed]}
      context={context.pair} onChange={pair => onCombatChange({ ...context, pair, last: null })} />}
    <DefenseContext character={character} activeArmor={activeArmor} expertise={meleeTrades(character, context).expertise}
      context={context.defense} onChange={onCombatChange && (defense => onCombatChange({ ...context, defense }))} />
    <Unarmed unarmedState={context.unarmed} onUnarmedChange={onCombatChange && (unarmed => onCombatChange({ ...context, unarmed }))} character={character} activeArmor={activeArmor} onRoll={onRoll}
    streetSpent={!!character.abilityUses?.['round:streetfighting']}
    attack={attack} damage={damage} />
  </>
}
