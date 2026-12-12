import { startingFeats } from '../compendium/character-creation.js'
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
    const skillKey = ref.slice(6, -6).replaceAll('.', '-')
    const skill = character.purchases.find(skill => key(skill.name) === skillKey)
    return skill ? skill.ranks + skill.grantedRanks : 0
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

function selectionProblem(item, featAllowed, seen) {
  if (!item.feat) return 'Choose a listed feat instead of “' + item.name + '”.'
  const { feat, option } = item
  if (!featAllowed(feat.name)) return feat.name + ' is barred by your origin.'
  if (weaponFeats.has(feat.id) && !option) return feat.name + ' needs a weapon in parentheses after the feat name.'
  const maximum = feat.selection?.maxInstances ?? feat.maximumSelections ?? (feat.selection?.repeatable ? Infinity : 1)
  const distinctOption = feat.selection?.uniqueBy || feat.selection?.distinctBy
  const previous = seen.get(feat.id) ?? { count: 0, options: new Set() }
  const selected = distinctOption ? selectionOptions(option) : []
  if (previous.count >= maximum || selected.some(choice => previous.options.has(choice))) {
    return 'Choose a different feat or eligible option instead of repeating ' + item.name + '.'
  }
  seen.set(feat.id, { count: previous.count + 1, options: new Set([...previous.options, ...selected]) })
  return ''
}

function parameterProblem(item, character, known) {
  if (weaponFeats.has(item.feat.id)) return '' // Proficiency and weapon eligibility form a prerequisite.
  const parameter = parameterFor(item.feat, character, known)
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
  const known = new Set(selections.filter(item => !isSelected(item))
    .map(item => item.feat?.id).filter(Boolean))
  const seen = new Map([...known].map(id => [id, { count: 1, options: new Set() }]))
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
    known.add(feat.id)
    if (option) known.add(feat.id + ':' + option)
    pending.splice(index, 1)
  }
  return { known, seen, problems, pending }
}

function requirementsFor(item, character, known, onlyUnmet) {
  if (item.feat.id === martialArts) {
    return onlyUnmet && meetsFeat(item, character, known) ? [] : ['base attack bonus +1 or a Fast Hero level']
  }
  const rule = item.feat.prerequisites
  if (typeof rule === 'boolean') return rule ? [] : ['this feat is unavailable']
  const clauses = rule.op === 'all' ? rule.args : [rule]
  return clauses.filter(clause => !onlyUnmet || !meets(clause, character, known, item)).map(readable)
}

export function startingFeatDetails(value, options) {
  const item = { name: value, ...parseStartingFeat(value) }
  if (!item.feat) return { requirements: [], unmet: [], selectedOptions: [] }
  const { character, featAllowed } = options
  const { known, seen } = resolveSelections(options)
  const parameter = parameterFor(item.feat, character, known)
  const problem = selectionProblem(item, featAllowed, seen) || parameterProblem(item, character, known)
  return {
    feat: item.feat,
    requirements: requirementsFor(item, character, known, false),
    unmet: [...(problem ? [problem] : []), ...requirementsFor(item, character, known, true)],
    parameter,
    selectedOptions: selectionOptions(item.option),
  }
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
