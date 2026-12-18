import { getAbilityCheck } from './ability-check.js'
import { heldShield } from './shield.js'
import { carrying } from './carrying.js'
import { baseDefenseRows } from './character-creation.js'
import { conditionEffects, conditionActive } from './conditions.js'
import { checkModifier } from './dice.js'
import { signedModifier } from './skill-check.js'
import { featCount, hasMutation } from './passives.js'
import { meleeTrades } from './attack-options.js'
import { defensiveDodge, fightingDefensively, isDefending, masterDefenderBonus } from './total-defense.js'

// Apocalypse PDF p. 44 and Future pp. 205–206. Ignore all of these on touch.
const hideBonuses = new Map([['Thick Hide', 2], ['Very Thick Hide', 4], ['Scaly Armor', 2], ['Exoskeleton', 3]])

// Fallout d20 Rules PDF pp. 17, 20. These bonuses are independent of armor.
export function passiveDefenseRows(character) {
  const rows = []
  if (featCount(character, 'Dodger')) rows.push(['Dodger', 2])
  if (featCount(character, 'Tough Hide')) rows.push(['Tough Hide', 7])
  for (const [name, bonus] of hideBonuses) {
    if (hasMutation(character, name)) rows.push([name, bonus])
  }
  return rows
}

function expandRecordedRows(rows, character, classes, activeArmor) {
  return rows.flatMap(([label, amount, id]) => {
    if (label === 'Class bonus') {
      if (classes.length && classes.reduce((sum, [, bonus]) => sum + bonus, 0) === checkModifier(amount)) return classes
    }
    if (label !== 'Equipment bonus' || checkModifier(amount) === null) return [[label, amount, id]]
    const matching = (character.armor ?? []).filter(item => {
      const value = item.defenseBonus ?? item.summary?.match(/^([+−-]?\d+) equipment bonus$/i)?.[1]
      return checkModifier(value) === checkModifier(amount)
    })
    if (activeArmor !== undefined && matching.length) return []
    return [[matching.length === 1 ? `Equipment bonus (${matching[0].name})` : label, amount, id]]
  })
}

// Core PDF pp. 24, 133, 145. Fallout PDF p. 46, FALLOUT-14/15.
// Each entry is [melee, ranged, denies Dexterity]. Keep opponent modifiers
// separate because they affect the incoming roll, never the hero's Defense.
const positions = {
  'Sitting or kneeling': [-2, 2, false],
  Prone: [-4, 4, false],
  'Stunned or cowering': [-2, -2, true],
  Climbing: [-2, -2, true],
  Running: [0, 2, true],
  'Grappling someone else': [0, 0, true],
  Immobilized: [0, 0, true],
  Pinned: [-4, 0, true],
  Helpless: [0, 0, true],
}
export const defensePositions = Object.keys(positions)

export function defenseSituation(character, context = {}) {
  const talent = name => character.talents?.some(entry => entry.name === name)
  const unflankable = talent('Uncanny Dodge 2')
  const uncanny = unflankable || talent('Uncanny Dodge 1')
  const [melee, ranged, denied] = positions[context.position] ?? [0, 0, false]
  const surprised = context.flatFooted || context.hidden || context.invisible
  const losesDex = denied || Boolean(surprised && !uncanny)
  const fortune = character.conditions?.some(condition =>
    condition.sourceId === 'future.rule.swindler-fortunes-favor' && conditionActive(condition))
  const adjustments = []
  const attack = []
  // Core p. 145. Uncanny Dodge preserves Dexterity but does not cancel the attack bonus.
  if (context.invisible) attack.push(['Invisible attacker', 2])
  if (context.ranged ? ranged : melee) adjustments.push([context.position, context.ranged ? ranged : melee])
  // Core PDF pp. 82–83, 87, 89–90. Future PDF p. 31, FUTURE-19.
  if (!losesDex) {
    if (context.dodge && !fortune && featCount(character, 'Dodge')) adjustments.push(['Dodge', 1])
    if (context.vehicle && featCount(character, 'Vehicle Dodge')) adjustments.push(['Vehicle Dodge', 1])
    if (!context.ranged && featCount(character, 'Defensive Martial Arts')) adjustments.push(['Defensive Martial Arts', 1])
    if (context.moving && !context.ranged && featCount(character, 'Mobility')) adjustments.push(['Mobility', 4])
    if (fightingDefensively(character)) adjustments.push(['Fighting defensively', defensiveDodge(character)])
    if (context.expertise > 0 && !isDefending(character)) {
      const { expertise } = meleeTrades(character, context)
      if (expertise) adjustments.push(['Combat Expertise', expertise])
    }
  }
  if (context.position === 'Helpless' && context.ranged && context.fullRoundDistance) {
    attack.push(['Full-round nonadjacent ranged attack', 5])
  }
  if (!context.ranged && context.flanked) attack.push([unflankable ? 'Uncanny Dodge 2 prevents flanking' : 'Flanking', unflankable ? 0 : 2])
  if (context.ranged && context.engaged) {
    if (!context.precise && !context.clearShot) attack.push(['Firing into melee', -4])
    if (featCount(character, 'Elusive Target')) attack.push(['Elusive Target', -4])
  }
  if (context.unbalance && featCount(character, 'Unbalance Opponent')) {
    const strength = checkModifier(context.strength)
    if (strength > 0) attack.push(['Unbalance Opponent', -strength])
  }
  return { losesDex, retained: Boolean(surprised && !losesDex), fortune, adjustments, attack }
}

export function resolveDefense(character, stat, activeArmor, classes, origin, context) {
  const [label, recorded, details] = stat
  // Core PDF pp. 145–147. Helpless replaces ordinary Defense, including
  // class and armor. Pinned still uses the ordinary total with Dexterity 0.
  if (context?.position === 'Helpless') {
    const size = origin.defenseSize ?? origin.sizeModifier ?? 0
    return [label, 5 + size, [['Helpless', 5], ['Size', signedModifier(size)]]]
  }
  const total = checkModifier(recorded)
  if (total === null) return stat

  const dexterity = getAbilityCheck(character, 'DEX', activeArmor)
  // Account for recorded equipment before replacing it, so the removed armor
  // cannot return as an unexplained part of the saved total.
  const recordedRows = details ? expandRecordedRows(details, character, classes)
    : baseDefenseRows(dexterity.base ?? 0, classes, origin)
  const rows = details && activeArmor !== undefined ? expandRecordedRows(details, character, classes, activeArmor) : recordedRows
  const accountedFor = recordedRows.reduce((sum, [, amount]) => sum + (checkModifier(amount) ?? 0), 0)
  if (total !== accountedFor) rows.push(['Other recorded Defense modifiers', total - accountedFor])
  const armorBonus = checkModifier(activeArmor?.equipmentBonus)
  const otherEquipment = rows.find(([name]) => name.startsWith('Equipment bonus'))
  if (armorBonus !== null && (checkModifier(otherEquipment?.[1]) ?? -Infinity) < armorBonus) {
    if (otherEquipment) rows.splice(rows.indexOf(otherEquipment), 1)
    const proficiency = activeArmor.proficient === false ? ', nonproficient' : ''
    rows.push([`Equipment bonus (${activeArmor.name}${proficiency})`, armorBonus])
  }
  if (!rows.some(([name]) => name.startsWith('Equipment bonus'))) rows.push(['Equipment bonus', 0])
  const shield = heldShield(character)
  if (shield) rows.push(['Equipment bonus (Improvised shield)', shield.shieldProficient === true ? 2 : 1])

  const { losesDex, adjustments } = context ? defenseSituation(character, context) : { losesDex: false, adjustments: [] }
  const bonuses = passiveDefenseRows(character).concat(adjustments)
  if ((isDefending(character) || (context && fightingDefensively(character))) && ['medium', 'heavy', 'powered'].includes(activeArmor?.category)) {
    const dread = character.classes?.find(c => c.id ? c.id === 'future.class.dreadnought' : c.name === 'Dreadnought')
    const bonus = masterDefenderBonus(dread?.levels)
    if (bonus) bonuses.push(['Master Defender', bonus])
  }
  const matches = ([source, value], [name, amount]) =>
    source?.trim().toLowerCase() === name.toLowerCase() && checkModifier(value) === amount
  for (const bonus of bonuses) {
    if (!rows.some(row => matches(row, bonus))) rows.push(bonus)
  }
  rows.push(...dexterity.rows.slice(1))
  // Earlier sheets could use a custom condition as a workaround. Keep the
  // saved condition but suppress its exact duplicate contribution at play.
  rows.push(...conditionEffects(character, ['defense.total'])
    .filter(effect => !(losesDex && effect.bonusType === 'dodge' && effect.value > 0))
    .map(({ source, value }) => [source, value])
    .filter(row => !bonuses.some(bonus => matches(row, bonus))))
  const armorCap = checkModifier(activeArmor?.maxDexBonus) ?? Infinity
  const cap = Math.min(armorCap, carrying(character, activeArmor).dexCap ?? Infinity)
  if (dexterity.modifier !== null && dexterity.modifier > cap) {
    rows.push([`Maximum Dexterity bonus (${cap < armorCap ? 'Encumbrance' : activeArmor.name})`, cap - dexterity.modifier])
  }
  if (losesDex && dexterity.modifier !== null) {
    const applied = Math.min(cap ?? Infinity, dexterity.modifier)
    const pinned = context.position === 'Pinned'
    const delta = pinned ? -5 - applied : -Math.max(0, applied)
    if (delta) rows.push([pinned ? 'Pinned (Dexterity 0)' : 'Dexterity bonus denied', delta])
  }
  // Core PDF p. 177. Advancement already includes permanent Smart Defense.
  if (character.classes?.some(hero => hero.name === 'Field Scientist' && hero.levels > 0)) {
    const intelligence = getAbilityCheck(character, 'INT', activeArmor)
    const delta = (losesDex ? 0 : Math.max(0, intelligence.modifier)) - Math.max(0, intelligence.base)
    if (delta) rows.push([losesDex ? 'Smart Defense denied' : 'Smart Defense adjustment', delta])
  }
  if (context?.touch) {
    const armor = rows.reduce((sum, [name, value]) => sum + (/^(Equipment bonus|Natural armor)/.test(name) || hideBonuses.has(name)
      ? checkModifier(value) ?? 0 : 0), 0)
    if (armor) rows.push(['Touch attack ignores armor', -armor])
  }
  const effective = rows.reduce((sum, [, amount]) => sum + (checkModifier(amount) ?? 0), 0)
  return [label, effective, rows.map(([name, amount, id], index) => [
    name, name === 'Base' || checkModifier(amount) === null ? amount : signedModifier(checkModifier(amount)), id ?? index,
  ])]
}
