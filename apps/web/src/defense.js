import { basicClasses, startingSpecies, startingTraits } from '../../../packages/compendium/character-creation.js'
import { getAbilityCheck } from '../../../packages/rules/ability-check.js'
import { conditionRows } from '../../../packages/rules/conditions.js'
import { checkModifier } from '../../../packages/rules/dice.js'
import { signedModifier } from '../../../packages/rules/skill-check.js'

function classBreakdown(classes = []) {
  return classes.flatMap(({ name, levels }) => {
    const amount = basicClasses.find(heroClass => heroClass.name === name)?.defenseByLevel[levels]
    return amount == null ? [] : [[`Class bonus (${name} ${levels})`, amount]]
  })
}

function creationBreakdown(character) {
  const dexterity = getAbilityCheck(character, 'DEX')
  const rows = [['Base', 10], ['Dexterity', dexterity.base ?? 0], ...classBreakdown(character.classes)]

  const species = startingSpecies.find(({ name }) => name === character.species)
  const naturalArmor = species?.effects.find(effect => effect.target === 'defense.natural-armor')?.value
  if (naturalArmor) rows.push([`Natural armor (${species.name})`, naturalArmor])
  const size = species?.sizeConsequences?.defense
  if (size) rows.push([`Size (${species.size})`, size])

  for (const { name } of character.specialAbilities ?? []) {
    const trait = startingTraits.find(trait => trait.name === name)
    const adjustment = trait?.effects.filter(effect => effect.op === 'add' && effect.target === 'defense.total' && !effect.scope)
      .reduce((total, effect) => total + effect.value, 0)
    if (adjustment) rows.push([name, adjustment])
  }
  return rows
}

function expandRecordedRows(rows, character, activeArmor) {
  return rows.flatMap(([label, amount, id]) => {
    if (label === 'Class bonus') {
      const classes = classBreakdown(character.classes)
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

export function defenseTotal(character, stat, activeArmor) {
  const [label, recorded, details] = stat
  const total = checkModifier(recorded)
  if (total === null) return stat

  const recordedRows = details ? expandRecordedRows(details, character) : creationBreakdown(character)
  const rows = details && activeArmor !== undefined ? expandRecordedRows(details, character, activeArmor) : recordedRows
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

  const dexterity = getAbilityCheck(character, 'DEX', activeArmor)
  rows.push(...dexterity.rows.slice(1))
  rows.push(...conditionRows(character, ['defense.total']))
  const cap = checkModifier(activeArmor?.maxDexBonus)
  if (cap !== null && dexterity.modifier !== null && dexterity.modifier > cap) {
    rows.push([`Maximum Dexterity bonus (${activeArmor.name})`, cap - dexterity.modifier])
  }
  const effective = rows.reduce((sum, [, amount]) => sum + (checkModifier(amount) ?? 0), 0)
  return [label, effective, rows.map(([name, amount, id], index) => [
    name, name === 'Base' || checkModifier(amount) === null ? amount : signedModifier(checkModifier(amount)), id ?? index,
  ])]
}
