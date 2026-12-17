import { startingFeats, startingSpecies, startingBackgrounds } from './character-creation.js'

// Shared by campaign publication and the offline level preview.
export const featCorrections = {
  Psychotic: ['FALLOUT-52', 'Psycho grants +6 Strength and Dexterity, −6 Intelligence and DR 10. Withdrawal gives −1 Strength and Dexterity. Timing and addiction chance are unchanged.'],
  'Flower Child': ['FALLOUT-49', 'Halve addiction risk and timed aftereffect durations. Multiply with chemical traits before capping at 100% and rounding the chance down.'],
  Mutate: ['FALLOUT-51', 'Replace one owned starting trait with another eligible trait. Reverse the old benefits and penalties, apply the new ones and preserve prerequisites.'],
  'Brutish Hulk': ['FALLOUT-38', 'On future level gains, double the Hit Die result, then add Constitution and other HP bonuses once.'],
  'Die Hard': ['FALLOUT-39', 'Gain +5 on all saving throws while at or below 20% of maximum HP.'],
  Flexible: ['FALLOUT-25', 'Stand and move up to 10 feet as one move action, subject to speed and attacks of opportunity.'],
  'Hit the Deck': ['FALLOUT-25', 'On a successful Reflex save that normally halves area damage, take one-quarter damage instead, rounded down.'],
  'Way of the Fruit': ['FALLOUT-26', 'Eat an entire fruit and roll 1d12 once. Apply the corresponding result.'],
  Bonsai: ['FALLOUT-36'],
  'Armor Proficiency (powered)': ['FALLOUT-35'],
  'Aircraft Operation': ['PAST-03', 'Requires 4 Pilot ranks. Choose heavy aircraft, helicopters or jet fighters to remove the −4 penalty on Pilot checks and aircraft attacks for that category. Repeat for another eligible category. Spacecraft remain reference only.'],
  'Weapon Focus': [null, 'Requires base attack bonus +1 and proficiency with the chosen weapon. Gain +1 on attack rolls with that type. Repeat for a different type.'],
  Cleave: ['CORE-11'], Confident: ['CORE-12'], 'Far Shot': ['CORE-14'], Run: ['CORE-14'], 'Dead Aim': ['CORE-17'],
  'Combat Martial Arts': ['CORE-13'],
  'Two-Weapon Fighting': ['CORE-21'],
  'Improved Two-Weapon Fighting': ['CORE-21'],
}

export function campaignFeatText(record) {
  const text = record.rulesText ?? record.description
  if (record.id === 'core.feat.combat-martial-arts') return text.replace('Requires base attack bonus +1.', 'Requires base attack bonus +1 or one Fast Hero level.')
  if (record.id === 'core.feat.two-weapon-fighting') return 'Use the penalties in Core Table 5-3 once. The off hand can make an extra attack, and both weapons must be melee or both ranged.'
  if (record.id === 'core.feat.improved-two-weapon-fighting') return text + ' With a light off-hand weapon, the primary- and off-hand two-weapon fighting penalties are both 0. The second off-hand attack still takes its separate −5 modifier.'
  return featCorrections[record.name]?.[1] ?? text
}

// Compact references avoid loading the full campaign just to preview a general feat.
export const generalFeats = [
  ...startingFeats.map(feat => ({ ...feat, benefit: campaignFeatText(feat), ruling: featCorrections[feat.name]?.[0] })),
  {
    id: 'apocalypse.feat.expert-scrounger', name: 'Expert Scrounger', ruling: 'APOCALYPSE-06',
    sourcePdf: 'd20_Apocalypse.pdf', source: { pdfPages: [59] },
    prerequisites: { op: 'gte', args: [{ ref: 'skill.search.ranks' }, 8] },
    benefit: 'Requires 8 Search ranks. Gain +5 on Search checks for scavenging.',
  },
  {
    id: 'core.feat.wild-talent', name: 'Wild Talent', ruling: 'CORE-34',
    sourcePdf: 'D20 Modern - Core Rulebook.pdf', source: { pdfPages: [363] },
    prerequisites: true, restriction: 'Confirm the progression unlock and eligible power with the GM.',
    benefit: 'Select one unlocked level 0 psionic power. Use it up to three times per 24 hours.',
  },
].sort((a, b) => a.name.localeCompare(b.name))

export function permanentRestrictions(character) {
  const species = startingSpecies.find(s => s.name === character.species)
  const background = character.species === 'Human' && startingBackgrounds.find(b => b.name === character.background)
  const origin = background?.creation ?? startingBackgrounds.find(b => b.id === background?.inherits)?.creation
  return new Set([...(species?.creation?.permanentlyBarredFeats ?? []), ...(origin?.permanentlyBarredFeats ?? [])])
}
