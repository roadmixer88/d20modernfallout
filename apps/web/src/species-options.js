import { startingBackgrounds, startingSpecies } from '../../../packages/compendium/character-creation.js'
import { originModifiers } from '../../../packages/rules/character-creation.js'
import { signedModifier as signed } from '../../../packages/rules/skill-check.js'

// Fallout PDF pp. 6–14. Keep the brief campaign explanations here and let
// the wizard's existing skill, feat and equipment pickers list every option.
const capitalize = name => name.charAt(0).toUpperCase() + name.slice(1)

function speciesNotes(species, origin) {
  switch (species.name) {
    case 'Human':
      return {
        summary: 'Choose a background',
        notes: [['Human background', startingBackgrounds.map(item => item.name).join(', ')]],
        gear: 'Your background determines the starting package.',
      }
    case 'Ghoul':
      return {
        summary: 'Toughness · Limited radiation immunity',
        notes: [
          ['Immunity', 'Unaffected by ' + species.immuneRadiationDegrees.slice(0, -1).join(', ')
            + ' and ' + species.immuneRadiationDegrees.at(-1) + ' radiation.'],
          ['Restrictions', 'Knowledge (arcane lore) is unavailable.'],
        ],
        gear: 'Worn outfit, local equipment, utility knife, water and a week of food.',
      }
    case 'Super Mutant':
      return {
        summary: 'Intelligence roll required',
        notes: [
          ['Intelligence', 'Enter the result after the species roll on Ability scores.'],
          ['Starting restrictions', 'No Drive or Pilot. Some feats are restricted. Unavailable occupations include '
            + species.creation.barredOccupations.map(capitalize).join(', ') + '.'],
        ],
        gear: 'Includes water, a week of rations and a stimpak. Complete the equipment choice in Starting Gear.',
      }
    case 'Deathclaw':
      return {
        summary: 'No occupation · Toughness · ' + species.startingFeatChoices + ' feat choices',
        notes: [
          ['Defense and health', 'Natural armor ' + signed(origin.naturalDefense) + ' · d' + origin.hitDie + ' Hit Die for every class'],
          ['Vulnerability', 'Fire deals an extra 1d6 damage.'],
          ['Restrictions', 'No occupation. Limited starting skills and feats. Starts speaking Deathclaw without literacy.'],
        ],
        gear: capitalize(species.creation.startingEquipment.map(item => item.item).join(', ')) + '.',
      }
  }
}

export function speciesOptions() {
  return startingSpecies.map(species => {
    const origin = originModifiers(species)
    const { summary, notes, gear } = speciesNotes(species, origin)
    const size = capitalize(origin.size ?? 'medium')
    const changes = Object.entries(origin.abilityAdjustments)
      .filter(([, value]) => value).map(([key, value]) => key + ' ' + signed(value))
    const saves = species.effects.filter(effect => effect.target === 'save.fortitude.roll')
      .map(effect => signed(effect.value) + ' against ' + effect.scope.condition)
    const details = [
      ['Ability adjustments', changes.join(' · ') || 'No species ability adjustments'],
      ['Level adjustment', signed(origin.levelAdjustment)],
      ['Size and speed', size + ' · ' + (origin.speed ?? 30) + ' ft.'
        + (species.reachFeet ? ' · Reach ' + species.reachFeet + ' ft.' : '')],
    ]
    const sizeEffects = species.sizeConsequences
    if (sizeEffects) details.push(['Size modifiers', Object.entries(sizeEffects)
      .map(([name, value]) => capitalize(name) + ' ' + signed(value)).join(' · ')])
    if (species.bonusFeats) details.push(['Bonus feat', species.bonusFeats.map(capitalize).join(', ')])
    if (saves.length) details.push(['Fortitude', saves.join(' · ')])
    details.push(...notes, ['Starting equipment', gear])
    const pages = [...species.relatedSources.flatMap(source => source.pdfPages), ...species.source.pdfPages]
    return {
      id: species.id, name: species.name, status: 'available',
      summary: 'Effective level ' + (1 + origin.levelAdjustment) + ' · ' + size + ' · ' + summary,
      details, source: species.sourcePdf + ' · PDF ' + pages.join(', '),
    }
  })
}
