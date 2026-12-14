import { startingFeatDetails } from './starting-feats.js'
import melee from '../../rules/converted/core-equipment-part-3.json' with { type: 'json' }
import ranged from '../../rules/converted/core-equipment-part-2.json' with { type: 'json' }

const rangedRows = ranged.records.find(row => row.id === 'core.table.ranged-weapons').rows
const meleeRows = melee.records.find(row => row.id === 'core.table.melee-weapons').rows
const normalize = name => name.trim().toLowerCase()

// Support both the creation wizard's inline specialization and later structured awards.
export function focusSelections(character) {
  const selections = new Map()
  for (const record of [...(character.feats ?? []), ...(character.specialAbilities ?? [])]) {
    const match = /^Weapon Focus(?: \((.+)\))?$/i.exec(record.name)
    const choice = record.option || match?.[1]
    if (choice && (match || record.id === 'core.feat.weapon-focus')) selections.set(normalize(choice), choice)
  }
  return [...selections.values()]
}

// Core PDF pp. 165–168 and 177–178. Smart Weapon is an independent choice.
export function focusOptions(character, restriction) {
  const { parameter } = startingFeatDetails('Weapon Focus', {
    feats: (character.feats ?? []).map(record => [record.name, 'Recorded']),
    character: { ...character, stats: { scores: {} }, purchases: [] },
    featAllowed: () => true,
  })
  const used = new Set(focusSelections(character).map(normalize))
  return parameter.options.filter(name => {
    const rangedItem = rangedRows.find(item => item.weaponAsListed.split(' (')[0] === name)
    if (restriction === 'one-handed') {
      const item = rangedItem ?? meleeRows.find(item => item.name === name)
      return !!item && ['Tiny', 'Small', 'Medium', ...(character.species === 'Super Mutant' ? ['Large'] : [])].includes(item.size)
    }
    if (used.has(normalize(name))) return false
    return restriction !== 'personal' || rangedItem?.proficiency === 'personal-firearms'
  })
}
