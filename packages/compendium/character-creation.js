import { charmBenefit } from './gender.js'
import { classTalents } from './talent-options.js'
import corePilot from '../../rules/core-pilot.json' with { type: 'json' }
import classFeatures from '../../rules/converted/core-basic-class-features.json' with { type: 'json' }
import coreOccupations from '../../rules/converted/core-occupations.json' with { type: 'json' }
import futureOccupations from '../../rules/converted/future-starting-occupations.json' with { type: 'json' }
import coreSkillTable from '../../rules/converted/core-skill-table.json' with { type: 'json' }
import falloutOrigins from '../../rules/converted/fallout-character-creation.json' with { type: 'json' }
import earlyTraits from '../../rules/converted/fallout-traits.json' with { type: 'json' }
import playerTraits from '../../rules/converted/fallout-player-traits.json' with { type: 'json' }
import coreFeats1 from '../../rules/converted/core-feats-part-1.json' with { type: 'json' }
import coreFeats2 from '../../rules/converted/core-feats-part-2.json' with { type: 'json' }
import falloutPerks from '../../rules/converted/fallout-player-perks-classes.json' with { type: 'json' }

function recordsOf(kind, ...bundles) {
  return bundles.flatMap(({ records, sourcePdf }) =>
    records.filter(record => record.kind === kind).map(record => ({ ...record, sourcePdf })),
  )
}

const skillEntries = coreSkillTable.records[0].rows.map(({ skill, ability }) => {
  const [family, specialty] = skill.split(': ')
  const id = [family, specialty].filter(Boolean)
    .map(part => part.toLowerCase().replace(/[^a-z0-9]+/g, '-')).join('.')
  const name = specialty ? family + ' (' + specialty.toLowerCase() + ')' : family
  return { id, name, ability: ability?.toUpperCase() }
})
const skillLabels = new Map(skillEntries.map(({ id, name }) => [id, name]))

function skillName(id) {
  return skillLabels.get(id.replace(/\.\*$/, ''))
}

export const creationSkills = [
  ...skillEntries.filter(({ ability, id }) => ability && id !== 'knowledge.arcane-lore'),
  { id: 'barter', name: 'Barter', ability: 'CHA' },
].sort((a, b) => a.name.localeCompare(b.name))

const firstLevelSkillPoints = { Strong: 3, Fast: 5, Tough: 3, Smart: 9, Dedicated: 5, Charismatic: 7 }
const talents = new Map(recordsOf('talent', corePilot, classFeatures, falloutPerks).map(record => [record.id, record]))
const charm = talents.get('core.talent.charm')
talents.set(charm.id, { ...charm, description: charmBenefit, selection: { repeatable: true } })
export const startingFeats = recordsOf('feat', corePilot, coreFeats1, coreFeats2, falloutPerks)
  .sort((a, b) => a.name.localeCompare(b.name))

export const basicClasses = recordsOf('class', corePilot, classFeatures).map(record => {
  const name = record.name.replace(/ Hero$/, '')
  const progression = structuredClone(record.progression)
  // CORE-02, Core PDF p. 23. Keep the source table unchanged.
  if (record.id === 'core.class.fast-hero') {
    progression.rows.find(row => row.level === 7).effects.find(effect => effect.target === 'defense.class').value = 6
  }
  const firstLevel = progression.rows.find(row => row.level === 1)
  const bonuses = Object.fromEntries(firstLevel.effects.map(({ target, value }) => [target, value]))
  const talentChoices = record.featureChoiceLists.talent
  const bonus = record.featureChoiceLists.bonusFeat ?? record.featureChoiceLists['bonus-feat']
  const bonusFeats = bonus.options.map(option => {
    const id = option.startsWith('core.feat.') ? option : 'core.feat.' + option
    return { id, name: startingFeats.find(feat => feat.id === id).name }
  })
  const talentOptions = (talentChoices.firstLevelOptions ?? talentChoices.options)
    .map(id => talents.get(id))
    .filter(talent => talentChoices.firstLevelOptions || !talent.prerequisites)
  for (const talent of talents.values()) {
    if (talent.classRef !== record.id || talent.tier !== 1) continue
    talentOptions.push(talent.id === 'fallout.talent.smarty-pants-1'
      ? { ...talent, choices: [{ id: 'skill', count: 1 }] } : talent)
  }
  return {
    id: record.id,
    name,
    keyAbility: record.keyAbility.slice(0, 3).toUpperCase(),
    hitDie: Number(record.hitDie.slice(2)),
    skillPoints: firstLevelSkillPoints[name],
    progression,
    // Core PDF pp. 20–32, 41 and CORE-03. Later levels use the unmultiplied base.
    advancement: { actionBase: 5, skillBase: firstLevelSkillPoints[name], bonusFeats, talents: classTalents(record, talents) },
    bab: bonuses['attack.base'],
    fortitude: bonuses['save.fortitude.base'],
    reflex: bonuses['save.reflex.base'],
    will: bonuses['save.will.base'],
    defense: bonuses['defense.class'],
    defenseByLevel: Object.fromEntries(progression.rows.map(row => [
      row.level, row.effects.find(effect => effect.target === 'defense.class')?.value,
    ])),
    reputation: bonuses['reputation.base'],
    talents: talentOptions.map(talent => talent.name),
    talentOptions,
    skills: record.classSkills.map(skillName),
    skillIds: record.classSkills,
    source: record.source,
    sourcePdf: record.sourcePdf,
  }
})

const availableFutureOccupations = new Set(['Drifter', 'Gladiator', 'Outcast', 'Scavenger', 'Transporter'])
const featLabels = new Map(startingFeats.map(record => [record.id.split('.').at(-1), record.name]))
featLabels.set('light-armor-proficiency', 'Armor Proficiency (light)')

export const startingOccupations = [
  ...recordsOf('occupation', corePilot, coreOccupations),
  ...recordsOf('occupation', futureOccupations).filter(record => availableFutureOccupations.has(record.name)),
].map(record => {
  const skillChoice = record.choices.find(choice => choice.id === 'skills')
  const featChoice = record.choices.find(choice => choice.id === 'bonus-feat')
  const skillIds = skillChoice.options.map(option => typeof option === 'string' ? option : option.skill)
    .filter(id => id !== 'knowledge.arcane-lore')
  const featIds = (featChoice?.options ?? []).filter(id => id !== 'spacer')
  const minimumAge = record.prerequisites.args[0]?.ref === 'character.ageYears' ? record.prerequisites.args[1] : undefined
  const minimumAthleteAbility = record.name === 'Athlete' ? 13 : undefined
  const prerequisite = record.name === 'Transporter'
    ? 'Age 18+, ground transport origin, and eligible for Vehicle Expert'
    : minimumAthleteAbility ? 'Strength 13+ or Dexterity 13+' : 'Age ' + minimumAge + '+'
  return {
    id: record.id.split('.').at(-1),
    name: record.name,
    prerequisite,
    minimumAge,
    minimumAthleteAbility,
    skills: skillIds.map(skillName),
    skillIds,
    skillCount: skillChoice.count,
    feats: featIds.map(id => featLabels.get(id)),
    featIds,
    featCount: featChoice?.count ?? 0,
    wealth: record.onSelect.find(effect => effect.target === 'wealth.current')?.value ?? 0,
    reputation: record.onSelect.find(effect => effect.target === 'reputation.bonus')?.value ?? 0,
    source: record.source,
    sourcePdf: record.sourcePdf,
  }
}).sort((a, b) => a.name.localeCompare(b.name))

const origins = recordsOf('trait', falloutOrigins)
export const startingSpecies = origins.filter(record => record.id.startsWith('fallout.trait.species-'))
export const startingBackgrounds = origins.filter(record => record.id.startsWith('fallout.trait.background-'))
export const startingTraits = recordsOf('trait', earlyTraits, playerTraits)
  .sort((a, b) => a.name.localeCompare(b.name))
