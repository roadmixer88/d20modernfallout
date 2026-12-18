import { startingFeats } from '../compendium/character-creation.js'
import { campaignFeatText, featCorrections } from '../compendium/feat-options.js'
import { dealsHitPointDamage } from './mutation-damage.js'
import meleeEquipment from '../../rules/converted/core-equipment-part-3.json' with { type: 'json' }
import rangedEquipment from '../../rules/converted/core-equipment-part-2.json' with { type: 'json' }

const normalize = value => value.trim().toLowerCase()
const key = value => normalize(value).replace(/[^a-z0-9]+/g, '-').replace(/-$/, '')
const featsByName = new Map(startingFeats.map(feat => [normalize(feat.name), feat]))
const namesById = new Map(startingFeats.map(feat => [feat.id, feat.name]))
const melee = meleeEquipment.records.find(record => record.id === 'core.table.melee-weapons').rows
const ranged = rangedEquipment.records.find(record => record.id === 'core.table.ranged-weapons').rows
const abilities = { strength: 'STR', dexterity: 'DEX', constitution: 'CON', intelligence: 'INT', wisdom: 'WIS', charisma: 'CHA' }

export function parseStartingFeat(value) {
  const exact = featsByName.get(normalize(value))
  if (exact) return { feat: exact, option: '' }
  const match = value.trim().match(/^(.+)\s+\(([^()]+)\)$/)
  return match ? { feat: featsByName.get(normalize(match[1])), option: normalize(match[2]) } : {}
}

// Core pp. 83–84, 90. A prerequisite may require a specific weapon or group.
// Creation stores choices in parentheses and level-up uses a separate option.
function rememberFeat(known, id, option) {
  if (!id) return
  known.add(id)
  if (option) known.add(id + ':' + normalize(option))
}

export function recordedFeatKeys(feats) {
  const known = new Set()
  for (const entry of feats) {
    const parsed = parseStartingFeat(entry.name)
    rememberFeat(known, entry.id ?? parsed.feat?.id, entry.option || parsed.option)
  }
  return known
}

export function recordedFeatParameter(feat, character) {
  return parameterFor(feat, character, recordedFeatKeys(character.feats))
}

function weaponProficiencies(known, { species, option, feat }) {
  const proficiencies = new Set()
  if (feat.id === 'core.feat.weapon-focus') {
    proficiencies.add('unarmed strike')
    proficiencies.add('grapple')
  }
  if (!option || species === 'Deathclaw') return proficiencies
  const weapon = melee.find(row => normalize(row.name) === option)
  const isFinesse = feat.id === 'core.feat.weapon-finesse'
  const size = weapon && ['Tiny', 'Small', 'Medium'].includes(weapon.size)
  const light = weapon && (species === 'Super Mutant' ? size : ['Tiny', 'Small'].includes(weapon.size))
  const wieldable = weapon && (species !== 'Super Mutant' || !['Tiny', 'Small'].includes(weapon.size))
  if (wieldable && (!isFinesse || light || ['rapier', 'chain'].includes(option))) {
    const prerequisite = { Simple: 'simple-weapons-proficiency', Archaic: 'archaic-weapons-proficiency' }[weapon.group]
    if (known.has('core.feat.' + prerequisite)
      || (weapon.group === 'Exotic' && known.has('core.feat.exotic-melee-weapon-proficiency:' + option))) {
      proficiencies.add(option)
    }
  }
  const rangedWeapon = ranged.find(row =>
    [normalize(row.weaponAsListed), normalize(row.weaponAsListed.split(' (')[0])].includes(option))
  const canUseRangedWeapon = rangedWeapon && (species !== 'Super Mutant'
    || ['Large', 'Huge', 'Gargantuan', 'Colossal'].includes(rangedWeapon.size))
  if (!isFinesse && canUseRangedWeapon && hasRangedProficiency(known, rangedWeapon.proficiency)) {
    proficiencies.add(option)
  }
  return proficiencies
}

function hasRangedProficiency(known, proficiency) {
  if (proficiency === null) return true
  const [type, group] = proficiency.split(':')
  if (type === 'exotic-firearms') {
    return known.has('core.feat.exotic-firearms-proficiency:' + group.replaceAll('-', ' '))
  }
  return known.has('core.feat.' + type + '-proficiency')
}

function purchaseFor(ref, character) {
  const skillKey = ref.slice(6, -6).replaceAll('.', '-')
  return character.purchases.find(skill => key(skill.name) === skillKey)
}

function resolve(ref, character, known, selection) {
  if (ref === 'character.feats') return known
  if (ref === 'character.level') return character.stats.level
  if (ref === 'attack.base') return character.stats.bab
  if (ref === 'character.race') return character.species === 'Super Mutant' ? 'mutant' : key(character.species)
  if (ref === 'character.raceTags') {
    return new Set({ Ghoul: ['ghouls'], 'Super Mutant': ['mutants', 'super-mutants'] }[character.species] ?? [])
  }
  if (ref === 'character.weaponProficiencies') return weaponProficiencies(known, { ...selection, species: character.species })
  if (ref === 'choice.weapon') return selection.option
  const [type, name] = ref.split('.')
  if (type === 'ability') return character.stats.scores[abilities[name]]
  if (type === 'skill') {
    const skill = purchaseFor(ref, character)
    return skill ? skill.ranks + (skill.grantedRanks ?? 0) : 0
  }
}

function meets(rule, character, known, selection) {
  if (typeof rule === 'boolean') return rule
  const { op, args } = rule
  if (op === 'all') return args.every(child => meets(child, character, known, selection))
  if (op === 'not') return !meets(args[0], character, known, selection)
  const [left, right] = args.map(arg => arg?.ref ? resolve(arg.ref, character, known, selection) : arg)
  switch (op) {
    case 'gte': return left >= right
    case 'lt': return left < right
    case 'eq': return left === right
    case 'has': return left instanceof Set && left.has(right)
    default: return false
  }
}

function readable(rule) {
  const [left, right] = rule.args
  if (rule.op === 'all') return rule.args.map(readable).join(', ')
  if (rule.op === 'not') {
    if (left.op === 'all' && left.args.every(clause => clause.op === 'not')) {
      return left.args.map(clause => readable(clause.args[0]).replaceAll(', ', ' and ')).join(' or ')
    }
    if (left.args[0]?.ref === 'character.raceTags') return 'unavailable to ' + left.args[1]
    return 'excluding ' + readable(left)
  }
  if (left.ref === 'character.feats') return namesById.get(right) ?? right
  if (left.ref === 'character.weaponProficiencies') return 'proficiency with a weapon eligible for this feat'
  const [, name] = left.ref.split('.')
  const label = {
    'attack.base': 'base attack bonus', 'character.level': 'character level',
    'character.race': 'species', 'character.raceTags': 'species',
  }[left.ref] ?? (abilities[name] || left.ref.slice(6, -6).replace(/[.-]/g, ' ') + ' ranks')
  return label + ({ gte: ' at least ', lt: ' below ', eq: ' ', has: ' ' }[rule.op] ?? ' ') + right
}

const martialArts = 'core.feat.combat-martial-arts'
const weaponFeats = new Set(['core.feat.weapon-focus', 'core.feat.weapon-finesse'])
const persistentChoiceLabels = {
  'aircraft-class': 'Aircraft class',
  specialties: 'Craft specialty',
  skills: 'Creative skill',
  'knowledge-skills': 'Knowledge specialty',
  'weapon-group': 'Weapon group',
  'vehicle-class': 'Vehicle class',
  weapon: 'Weapon',
}
const weaponNames = [
  'Unarmed strike', 'Grapple',
  ...melee.map(row => row.name),
  ...ranged.map(row => row.weaponAsListed.split(' (')[0]),
]

function title(value) {
  return value[0].toUpperCase() + value.slice(1).replaceAll('-', ' ')
}

function parameterFor(feat, character, known) {
  const choice = feat.choices?.find(item => Object.hasOwn(persistentChoiceLabels, item.id))
  if (!choice) return
  let options
  if (weaponFeats.has(feat.id)) {
    options = weaponNames.filter(name => {
      const option = normalize(name)
      return weaponProficiencies(known, { feat, species: character.species, option }).has(option)
    })
  } else if (choice.id === 'weapon') {
    options = melee.filter(row => row.group === 'Exotic').map(row => row.name)
  } else {
    options = choice.options.filter(option => option !== 'spacecraft' && option !== 'knowledge.arcane-lore')
      .map(option => option.split('.').map(title).join(' '))
  }
  return { label: persistentChoiceLabels[choice.id], options: [...new Set(options)], count: choice.count }
}

function selectionOptions(option) {
  return option ? option.split(',').map(normalize) : []
}

function meetsFeat(item, character, known) {
  return (item.feat.id === martialArts && character.className === 'Fast')
    || meets(item.feat.prerequisites, character, known, item)
}

export function featLimit(feat) {
  return feat.selection?.maxInstances ?? feat.maximumSelections ?? (feat.selection?.repeatable ? Infinity : 1)
}

export function featSpecialization(feat) {
  return feat.choices?.map(choice => persistentChoiceLabels[choice.id]).find(Boolean)
}

function selectionProblem(item, featAllowed, seen) {
  if (!item.feat) return 'Choose a listed feat instead of “' + item.name + '”.'
  const { feat, option } = item
  if (!featAllowed(feat.name)) return feat.name + ' is barred by your origin.'
  if (weaponFeats.has(feat.id) && !option) return feat.name + ' needs a weapon in parentheses after the feat name.'
  const maximum = featLimit(feat)
  const distinctOption = feat.selection?.uniqueBy || feat.selection?.distinctBy
  const previous = seen.get(feat.id) ?? { count: 0, options: new Set() }
  const selected = distinctOption ? selectionOptions(option) : []
  if (previous.count >= maximum || selected.some(choice => previous.options.has(choice))) {
    return 'Choose a different feat or eligible option instead of repeating ' + item.name + '.'
  }
  seen.set(feat.id, { count: previous.count + 1, options: new Set([...previous.options, ...selected]) })
  return ''
}

function parameterProblem(item, character, known, parameter) {
  if (weaponFeats.has(item.feat.id)) return '' // Proficiency and weapon eligibility form a prerequisite.
  parameter ??= parameterFor(item.feat, character, known)
  if (!parameter) return ''
  const selected = selectionOptions(item.option)
  if (selected.length !== parameter.count || new Set(selected).size !== selected.length
    || selected.some(option => !parameter.options.some(name => normalize(name) === option))) {
    return 'Choose ' + parameter.count + ' eligible ' + parameter.label.toLowerCase()
      + (parameter.count === 1 ? '' : ' options') + ' for ' + item.feat.name + '.'
  }
  return ''
}

function resolveSelections({ feats, occupation, character, featAllowed, excludeIndex }) {
  const selections = feats.flatMap(([name, source], index) => index === excludeIndex
    ? [] : [{ name, source, ...parseStartingFeat(name) }])
  const isSelected = item => ['Starting feat', 'Good Natured', occupation].includes(item.source)
  const known = new Set()
  const seen = new Map()
  for (const item of selections) {
    if (isSelected(item) || !item.feat) continue
    rememberFeat(known, item.feat.id, item.option)
    const previous = seen.get(item.feat.id) ?? { count: 0, options: new Set() }
    previous.count++
    if (item.option) previous.options.add(item.option)
    seen.set(item.feat.id, previous)
  }
  const problems = []
  const pending = selections.filter(item => {
    if (!isSelected(item)) return false
    const problem = selectionProblem(item, featAllowed, seen)
      || parameterProblem(item, character, known)
    if (problem) problems.push(problem)
    return !problem
  })
  // Only independently qualified selections can unlock another choice at this level.
  while (pending.length) {
    const index = pending.findIndex(item => meetsFeat(item, character, known))
    if (index === -1) break
    const { feat, option } = pending[index]
    rememberFeat(known, feat.id, option)
    pending.splice(index, 1)
  }
  return { known, seen, problems, pending }
}

// A missing record is unknown, especially for the negative prerequisite
// on Mutation Immunity (d20 Apocalypse PDF p. 59).
function campaignCheck(rule, { allegiances, mutations }) {
  if (rule.ref === 'character.hasDeclaredAllegiance') {
    return { text: 'a declared allegiance', met: allegiances?.some(name => name.trim()) }
  }
  if (rule.op === 'not' && rule.args[0].op === 'present' && rule.args[0].args[0].ref === 'character.mutations') {
    return { text: 'no mutations', met: mutations == null ? undefined : mutations.length === 0 }
  }
  if (rule.op === 'present' && rule.args[0].ref === 'mutation.dealsHitPointDamage') {
    const met = mutations?.some(dealsHitPointDamage)
    const unknown = mutations?.some(mutation => dealsHitPointDamage(mutation) == null)
    return { text: 'a mutation that deals hit point damage', met: !met && unknown ? undefined : met }
  }
}

export function prerequisiteChecks(item, character, known) {
  if (item.feat.id === martialArts) {
    return [{ text: 'base attack bonus +1 or a Fast Hero level', met: meetsFeat(item, character, known) }]
  }
  const rule = item.feat.prerequisites
  if (typeof rule === 'boolean') return rule ? [] : [{ text: 'this feat is unavailable', met: false }]
  const clauses = rule.op === 'all' ? rule.args : [rule]
  return clauses.map(rule => {
    const campaign = campaignCheck(rule, character)
    if (campaign) return campaign
    if (!['all', 'not', 'gte', 'lt', 'eq', 'has'].includes(rule.op)) {
      return { text: 'a prerequisite the preview cannot check', reviewKind: 'implementation' }
    }
    const [left, value] = rule.args
    const ref = left.ref ?? left.args?.[0]?.ref ?? ''
    const ability = ref.startsWith('ability.') ? abilities[ref.split('.')[1]] : undefined
    return { ref, value, ability, text: readable(rule), met: meets(rule, character, known, item) }
  })
}

function requirementsFor(item, character, known, onlyUnmet) {
  return prerequisiteChecks(item, character, known).filter(check => !onlyUnmet || !check.met).map(check => check.text)
}

function inspectStartingFeat(value, options) {
  const item = { name: value, ...parseStartingFeat(value) }
  if (!item.feat) return { details: { requirements: [], unmet: [], selectedOptions: [] } }
  const { character, featAllowed } = options
  const { known, seen } = resolveSelections(options)
  const previous = seen.get(item.feat.id)
  const parameter = parameterFor(item.feat, character, known)
  if (parameter && previous?.options.size) {
    parameter.options = parameter.options.filter(name => !previous.options.has(normalize(name)))
  }
  const problem = selectionProblem(item, featAllowed, seen) || parameterProblem(item, character, known, parameter)
  const checks = prerequisiteChecks(item, character, known)
  const details = {
    feat: item.feat,
    requirements: checks.map(check => check.text),
    unmet: [...(problem ? [problem] : []), ...checks.filter(check => !check.met).map(check => check.text)],
    parameter,
    selectedOptions: selectionOptions(item.option),
  }
  return { details, previous, checks, known, problem }
}

export function startingFeatDetails(value, options) {
  return inspectStartingFeat(value, options).details
}

// Report the rank clauses independently. Meeting one does not imply that
// the character meets the feat's other prerequisites (Core PDF pp. 77–78).
export function startingFeatRankChecks(options) {
  const { feats, occupation, character } = options
  const { known } = resolveSelections(options)
  return feats.flatMap(([name, source]) => {
    if (!['Starting feat', 'Good Natured', occupation].includes(source)) return []
    const item = parseStartingFeat(name)
    if (!item.feat) return []
    return prerequisiteChecks(item, character, known)
      .filter(check => check.ref?.startsWith('skill.'))
      .map(check => ({ ...check, feat: name, skill: purchaseFor(check.ref, character) }))
  })
}

// Core PDF pp. 77–78. Another starting feat or a later skill purchase can
// satisfy a prerequisite, but the completed selection must pass startingFeatProblem.
function canComplete(checks, options, known, pending = new Set()) {
  const { character, featAllowed, slotCount = 2 } = options
  return checks.every(({ met, ref, value }) => {
    if (met) return true
    if (ref?.startsWith('skill.')) {
      const skill = purchaseFor(ref, character)
      return skill && value <= skill.cap
    }
    if (ref !== 'character.feats') return false
    if (pending.has(value)) return true
    const name = namesById.get(value)
    if (!name || !featAllowed(name) || pending.size >= slotCount - 1) return false
    pending.add(value)
    const item = parseStartingFeat(name)
    return canComplete(prerequisiteChecks(item, character, known), options, known, pending)
  })
}

export function startingFeatOption(value, options) {
  const { details, checks, previous, known, problem } = inspectStartingFeat(value, options)
  const { feat, parameter } = details
  if (!feat) return
  const { id, name, sourcePdf, source } = feat
  const result = {
    id, name, details, requirements: details.requirements.join(', ') || 'None listed',
    benefit: campaignFeatText(feat),
    source: [sourcePdf, 'PDF ' + source.pdfPages.join(', '), featCorrections[name]?.[0]].filter(Boolean).join(' · '),
  }
  const status = (status, reason, canApply = false) => ({ ...result, status, reason, canApply })
  if (!options.featAllowed(name)) return status('blocked', problem)
  if (previous && previous.count >= featLimit(feat)) return status('owned', 'Already granted or chosen in another slot.')
  if (parameter && parameter.options.length < parameter.count) {
    return status('blocked', 'Too few eligible choices for ' + parameter.label.toLowerCase() + '.')
  }
  // The parameter picker shows only proficient choices. Missing specialization
  // is a prompt to choose one, never a reason to disable the entire entry.
  const missing = checks.filter(check => !check.met && check.ref !== 'character.weaponProficiencies')
  const needs = missing.length ? 'Needs ' + missing.map(check => check.text).join(', ') + '.' : ''
  if (missing.length) {
    // Count the whole chain against the number of other slots. A granted
    // prerequisite is free, while a prerequisite in another starting slot is not.
    const granted = new Set(known)
    for (const [choice, source] of options.feats) {
      if (source === 'Starting feat') granted.delete(parseStartingFeat(choice).feat?.id)
    }
    const required = prerequisiteChecks(parseStartingFeat(value), options.character, granted)
      .filter(check => check.ref !== 'character.weaponProficiencies')
    if (!canComplete(required, options, granted)) return status('blocked', needs)
  }
  const incomplete = parameter && (problem || checks.some(check => !check.met && check.ref === 'character.weaponProficiencies'))
  const prompt = incomplete ? 'Choose ' + parameter.count + ' eligible ' + parameter.label.toLowerCase()
    + (parameter.count > 1 ? ' options.' : '.') : ''
  return status(missing.length ? 'conditional' : 'available', [needs, prompt].filter(Boolean).join(' '), !incomplete)
}

export function startingFeatProblem(options) {
  const { character, occupation } = options
  const { known, problems, pending } = resolveSelections(options)
  if (problems.length) return problems[0]
  if (!pending.length) return ''
  const item = pending[0]
  return item.name + ' requires ' + requirementsFor(item, character, known, true).join(', ') + '.'
    + (item.source === occupation ? ' Go back to Occupation to change its bonus feat.' : '')
}
