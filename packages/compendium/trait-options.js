import { startingTraits, startingSpecies } from './character-creation.js'

// Shared by the published compendium and the offline starting-trait picker.
// The early records for Fast Metabolism, Kamikaze and Small Frame only have effects.
export const traitCorrections = {
  Bruiser: ['FALLOUT-03', 'Gain +1 Strength in combat. Act after all other combatants. Resolve order among Bruisers by initiative result, then initiative modifier, then reroll ties.'],
  Finesse: ['FALLOUT-04', 'Extend the threat range by one natural result after other modifiers. On confirmation, roll twice the critical damage dice and keep the lowest half. Multiply flat modifiers and apply single-roll extra dice normally.'],
  'Heavy Handed': ['FALLOUT-04', 'Gain +2 melee damage. Confirm a critical twice with the same modifiers. If either roll fails, deal normal damage including the +2.'],
  Jinxed: ['FALLOUT-05', 'You and everyone within 30 feet automatically fail attacks, confirmations and skill checks on a natural 1 or 2. Apply ordinary failure consequences.'],
  'Chemical Reliant': ['FALLOUT-06', 'Double addiction chance up to 100%. Halve timed adverse effects including fixed withdrawal. Round whole rounds down to at least one. Leave beneficial and immediate effects and recovery-based end conditions unchanged.'],
  'Glowing One': ['FALLOUT-07', 'Ghoul only. Gain +2 against radiation. Others within 10 feet count time near you toward their normal 24-hour mild radiation exposure tally.'],
  'Vat Skin': ['FALLOUT-07', 'Super Mutant only. Gain +5 Defense and −2 Charisma. Each other creature starting its turn within 30 feet makes a DC 10 Constitution check or takes −2 on all rolls until its next turn.'],
  Rabid: ['FALLOUT-08', 'Deathclaw only. Each kill can grant another attack at your highest modifier against a foe already in reach. Choose only one bonus attack from Rabid, Cleave or Great Cleave per hit. Chemicals including chemical healing have no effect.'],
  'Fast Metabolism': ['FALLOUT-46', 'Multiply natural healing by 1.5. Take −4 on Fortitude saves against poison and radiation.'],
  'Fast Shot': ['FALLOUT-47', 'Once per round, take one extra firearm attack of opportunity against a provoking foe within normal melee reach. Apply normal ranged modifiers. Ordinary opportunities stay melee-only. A firearm cannot target an item or weapon held by the target.'],
  'One Hander': ['FALLOUT-48', 'Gain +1 to hit with light and one-handed weapons. Take −1 with two-handed weapons, including every longarm and shotgun regardless of size. Unarmed strikes and natural attacks are unaffected.'],
  Kamikaze: [null, '+2 initiative and −2 Defense.'],
  'Small Frame': [null, '+1 Dexterity. Reduce carrying capacity by 20%.'],
}

const summaries = {
  Bruiser: '+1 combat Strength, act last.',
  'Chemical Reliant': 'Double addiction risk, shorter adverse effects.',
  'Chemical Resistance': 'Half duration and half addiction risk.',
  Domesticated: '+1 Intelligence, −4 unarmed damage.',
  'Fast Metabolism': 'Faster healing, weaker poison and radiation saves.',
  'Fast Shot': 'Extra attack of opportunity, restricted targeting.',
  'Fear the Reaper': 'Extra starting feat and a future GM complication.',
  Finesse: 'More critical threats, lower critical damage.',
  'Glowing One': 'Radiation protection, nearby characters exposed.',
  'Good Natured': 'Optional exchange of Simple Weapons Proficiency for a listed feat.',
  'Ham Fisted': 'Gain Brawl, −4 to Computer Use, Craft and Disable Device.',
  'Heavy Handed': '+2 melee damage, harder critical confirmations.',
  Jinxed: 'Everyone nearby, including you, botches on 1 or 2.',
  Kamikaze: '+2 initiative, −2 Defense.',
  'Night Person': '+1 to attacks and skill checks at night, −1 by day.',
  'One Hander': 'Bonus for one-handed attacks, penalty for two-handed attacks.',
  Rabid: 'Extra attack after a kill, chemicals have no effect.',
  'Small Frame': '+1 Dexterity, −20% carrying capacity.',
  'Tech Wizard': '+2 to a chosen technical skill, impaired distance vision.',
  'Vat Skin': '+5 Defense, −2 Charisma and a hazard for others nearby.',
}

const speciesNames = new Map(startingSpecies.map(item => [item.id.split('species-')[1], item.name]))

// Fallout d20 Rules PDF pp. 15–16. Only player traits belong here.
export function startingTraitOptions(species) {
  return startingTraits.map(({ id, name, prerequisites, description, sourcePdf, source }) => {
    const required = prerequisites && speciesNames.get(prerequisites.args[1])
    const blocked = required && required !== species
    const [ruling, replacement] = traitCorrections[name] ?? []
    return {
      id, name, status: blocked ? 'blocked' : 'available',
      reason: blocked ? 'Requires ' + required + '.' : '',
      requirements: required ? required + ' only' : 'Any playable species',
      summary: name === 'Good Natured' && species === 'Deathclaw'
        ? 'No starting proficiency to exchange.' : summaries[name],
      benefit: replacement ?? description,
      source: [sourcePdf, 'PDF ' + source.pdfPages.join(', '), ruling].filter(Boolean).join(' · '),
    }
  })
}
