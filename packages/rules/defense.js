import { getAbilityCheck } from './ability-check.js'
import { baseDefenseRows } from './character-creation.js'
import { conditionRows } from './conditions.js'
import { checkModifier } from './dice.js'
import { signedModifier } from './skill-check.js'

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

export function resolveDefense(character, stat, activeArmor, classes, origin) {
  const [label, recorded, details] = stat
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
