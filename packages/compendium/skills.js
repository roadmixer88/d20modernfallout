import coreTable from '../../rules/converted/core-skill-table.json' with { type: 'json' }
import coreSkills1 from '../../rules/converted/core-skills-part-1.json' with { type: 'json' }
import coreSkills2 from '../../rules/converted/core-skills-part-2.json' with { type: 'json' }
import coreSkills3 from '../../rules/converted/core-skills-part-3.json' with { type: 'json' }
import falloutSkills from '../../rules/converted/fallout-player-perks-classes.json' with { type: 'json' }
import falloutOrigins from '../../rules/converted/fallout-character-creation.json' with { type: 'json' }

function slug(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

function sourceLabel(record) {
  const pages = record.source.pdfPages
  return `${record.sourcePdf}, PDF ${pages.length === 1 ? 'p.' : 'pp.'} ${pages.join(', ')}`
}

const coreSkills = new Map([coreSkills1, coreSkills2, coreSkills3].flatMap(bundle =>
  bundle.records.filter(record => record.kind === 'skill').map(record =>
    [record.id, { ...record, sourcePdf: bundle.sourcePdf }],
  ),
))
const coreSkillTable = { ...coreTable.records[0], sourcePdf: coreTable.sourcePdf }
export const languageSkills = ['Speak Language', 'Read/Write Language']
  .map(name => coreSkillTable.rows.find(row => row.skill === name)).map(row => ({
  id: 'core.skill.' + slug(row.skill), name: row.skill, classSkills: row.classSkills,
  language: true, trainedOnly: true, mode: row.skill === 'Speak Language' ? 'spoken' : 'literate',
}))
export const languageExamples = coreSkills3.records.find(record => record.id === 'core.table.language-groups')
  .rows.flatMap(row => row.examples.map(example => example.name)).sort()
const barter = {
  ...falloutSkills.records.find(record => record.id === 'fallout.skill.barter'),
  sourcePdf: falloutSkills.sourcePdf,
}

const untrainedUseLabels = {
  'jury-rig': 'Jury-rigging only',
  'conceal-on-body': 'Concealing an item on the body by taking 10 only',
}

function coreCatalogSkill(row) {
  const [family, specialty] = row.skill.split(': ')
  const name = specialty ? `${family} (${specialty.toLowerCase()})` : family
  const id = `core.skill.${slug(name)}`
  const record = coreSkills.get(id === 'core.skill.jump' ? 'core.skill.jump-opening' : id)
    ?? coreSkills.get(`core.skill.${slug(family)}`)
  const exception = record?.untrainedException
  const untrainedTask = exception?.task ?? exception
  const contextualArmorPenalty = record?.effects?.some(effect => effect.value?.ref === 'armor.checkPenalty')
  return {
    id,
    name,
    ability: row.ability.toUpperCase(),
    classSkills: row.classSkills,
    trainedOnly: record?.trainedOnly ?? !row.untrained,
    untrainedUse: untrainedUseLabels[untrainedTask],
    untrainedTask,
    untrainedMustTake10: exception?.mustTake10,
    armorPenalty: Boolean(record?.armorPenalty || row.armorPenaltyMarker || contextualArmorPenalty),
    armorNote: id === 'core.skill.ride' ? 'Applies to fast mount or dismount when the armor nonproficiency penalty applies' : undefined,
    source: sourceLabel(record ?? coreSkillTable),
  }
}

// Language capabilities are tracked separately. Arcane lore is reference-only
// under the approved campaign rules.
const catalog = [
  ...coreSkillTable.rows.filter(row => row.ability && row.skill !== 'Knowledge: Arcane lore')
    .map(coreCatalogSkill),
  {
    id: barter.id, name: barter.name, ability: barter.ability.slice(0, 3).toUpperCase(), classSkills: [],
    trainedOnly: !barter.untrained, armorPenalty: false, source: sourceLabel(barter),
  },
].sort((a, b) => a.name.localeCompare(b.name))

function findOrigin(kind, value) {
  if (typeof value !== 'string') return undefined
  const id = value.startsWith('fallout.trait.') ? value : `fallout.trait.${kind}-${slug(value)}`
  return falloutOrigins.records.find(record => record.id === id)
}

function characterOrigins(character) {
  return [findOrigin('species', character.species), findOrigin('background', character.background)]
    .filter(Boolean)
}

function matchesSkill(restriction, id) {
  const skill = id.replace(/^(core|fallout)\.skill\./, '')
  const name = slug(restriction)
  return skill === name || skill.startsWith(`${name}-`)
}

function isPermanentlyBarred(origins, id) {
  return origins.some(origin => origin.creation?.permanentlyBarredSkills?.some(name => matchesSkill(name, id)))
}

function isAlwaysCrossClass(origins, skill) {
  return origins.some(origin => {
    const inherited = falloutOrigins.records.find(record => record.id === origin.inherits)
    const rule = (origin.creation ?? inherited?.creation)?.alwaysCrossClass
    return Array.isArray(rule) && rule.some(name => matchesSkill(name, skill.id))
  })
}

function classContext(character, origins, skill, saved) {
  if (isAlwaysCrossClass(origins, skill)) return 'Cross-class'
  if (saved?.classContext) return saved.classContext
  const classes = (character.classes ?? []).filter(({ id, name }) => {
    const key = id?.split('.').at(-1) ?? slug(name)
    return skill.classSkills.includes(key) || skill.classSkills.includes(`${key}-hero`)
  })
  return classes.length ? `Class skill (${classes.map(({ name }) => name).join(', ')})` : 'Cross-class'
}

function abilityModifier(character, ability) {
  return character.abilities?.find(({ key }) => key === ability)?.mod
}

export function characterSkills(character) {
  const saved = new Map((character.skills ?? []).map(skill => [skill.id ?? slug(skill.name), skill]))
  const origins = characterOrigins(character)
  // D20 Future PDF p. 13. This permits checks without buying any ranks.
  const jack = character.feats?.some(feat => feat.name === 'Jack of All Trades' || feat.id === 'future.feat.jack-of-all-trades')
  return catalog.flatMap(skill => {
    if (isPermanentlyBarred(origins, skill.id)) return []
    const entry = saved.get(skill.id) ?? saved.get(slug(skill.name))
    const ranks = entry?.ranks ?? 0
    // Core PDF pp. 45–49. A half rank is progress toward training.
    const needsTraining = ranks < 1 && skill.trainedOnly
    const permitted = jack && needsTraining
    if (needsTraining && !permitted && !skill.untrainedUse) return []
    const vehicleUse = (skill.id === 'core.skill.drive' || skill.id === 'core.skill.pilot')
      && origins.some(origin => origin.id === 'fallout.trait.species-super-mutant')
    return [{
      ...entry,
      ...skill,
      ranks,
      abilityMod: entry?.abilityMod ?? abilityModifier(character, skill.ability),
      classContext: classContext(character, origins, skill, entry),
      ...(permitted && { untrainedUse: 'Jack of All Trades', untrainedTask: undefined, untrainedMustTake10: false }),
      useNote: vehicleUse ? 'Requires a suitably large vehicle' : undefined,
    }]
  })
}

// Advancement can buy trained-only skills even without existing ranks.
// Creation-only exclusions expire, permanent origin restrictions remain.
export function levelSkillOptions(character) {
  const origins = characterOrigins(character)
  return catalog.filter(skill => !isPermanentlyBarred(origins, skill.id))
    .map(skill => ({ ...skill, alwaysCrossClass: isAlwaysCrossClass(origins, skill) }))
}

export function startingSkillOptions(character) {
  const origins = characterOrigins(character)
  const restrictions = origins.flatMap(origin => {
    const inherited = falloutOrigins.records.find(record => record.id === origin.inherits)
    const creation = origin.creation ?? inherited?.creation
    return [...(creation?.firstLevelBarredSkills ?? []), ...(creation?.permanentlyBarredSkills ?? [])]
  })
  return catalog.filter(skill => !restrictions.some(name => matchesSkill(name, skill.id)))
    .map(skill => ({ ...skill, classContext: classContext(character, origins, skill), alwaysCrossClass: isAlwaysCrossClass(origins, skill) }))
}

export function skillAbilityChecks(character) {
  const handleAnimal = coreSkills.get('core.skill.handle-animal')
  const knowledge = coreSkills.get('core.skill.knowledge')
  return [
    {
      id: handleAnimal.id,
      name: handleAnimal.name,
      ability: 'CHA',
      abilityMod: abilityModifier(character, 'CHA'),
      use: 'Handle or push an animal with a Charisma check.',
      source: sourceLabel(handleAnimal),
    },
    {
      id: knowledge.id,
      name: knowledge.name,
      ability: 'INT',
      abilityMod: abilityModifier(character, 'INT'),
      use: 'Recall common knowledge with an Intelligence check.',
      source: sourceLabel(knowledge),
    },
  ]
}
