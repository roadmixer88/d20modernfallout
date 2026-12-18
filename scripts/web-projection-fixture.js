// This entry runs twice, directly in Node and through the production web build.
import { pl7Firearms } from '../packages/compendium/pl7-firearms.js'
import { grenadeProfiles } from '../packages/compendium/future-grenades.js'
import * as creation from '../packages/compendium/character-creation.js'
import * as gear from '../packages/compendium/starting-equipment.js'
import * as skills from '../packages/compendium/skills.js'
import { inventoryProfiles, findCampaignConsumable } from '../packages/compendium/inventory-profiles.js'
import { levelBenefits, progressionCatalog } from '../packages/compendium/advancement.js'
import { availableAbilities } from '../packages/rules/activations.js'
import { focusOptions } from '../packages/rules/advanced-focus.js'
import { rollWithTraits } from '../packages/rules/special-rolls.js'
import { loadSheet } from '../apps/web/src/character-storage.js'
import { equipmentLoadout } from '../apps/web/src/equipment.js'
import { skillTotals } from '../apps/web/src/skill-totals.js'

const inventory = inventoryProfiles()
export const catalogs = {
  pl7Firearms,
  grenadeProfiles,
  levelBenefits,
  creation: { ...creation },
  gear: { ...gear },
  inventory,
  consumables: inventory.map(item => findCampaignConsumable({ catalogId: item.id })),
  languages: [skills.languageSkills, skills.languageExamples],
}

export function options(character) {
  return {
    creation: skills.startingSkillOptions(character),
    advancement: skills.levelSkillOptions(character),
    checks: skills.skillAbilityChecks(character),
    progression: progressionCatalog(character),
    weaponFocus: [undefined, 'one-handed', 'personal'].map(restriction => focusOptions(character, restriction)),
  }
}

export function sheet(raw) {
  const { character } = loadSheet({ getItem: key => key === 'd20-modern-fallout-created-v1' ? raw : null })
  const equipment = equipmentLoadout(character)
  const checks = skills.characterSkills(character).map(skill => {
    const totals = skillTotals(character, skill, equipment.activeArmor)
    const { total, rollRows } = totals.check
    const result = rollWithTraits(character, { dice: '1d20', modifier: total, rows: rollRows }, () => 0.5)
    return { skill, totals, result }
  })
  return { character, equipment, checks, abilities: availableAbilities(character) }
}
