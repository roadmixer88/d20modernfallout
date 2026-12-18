import { classFeats, featureIds, upgrades } from '../compendium/advanced-features.js'
import { damagingMutations } from './mutation-damage.js'
import { levelSkillOptions } from '../compendium/skills.js'
import { abilityModifier } from './character-creation.js'
import { focusOptions, focusSelections } from './advanced-focus.js'
import { startingFeatDetails } from './starting-feats.js'

// Most repeated table entries are improvements of a single feature. These
// grants instead keep independent choices, benefits or resource awards.
const cumulative = new Set([
  'core.rule.investigator-contact', 'core.rule.personality-bonus-class-skill',
  'core.rule.personality-royalty', 'core.rule.techie-mastercraft',
  'future.rule.ambassador-stipend', 'past.rule.explorer-bonus-language',
  'apocalypse.rule.evolutionary-development', 'apocalypse.rule.evolutionary-additional-mutation',
  'apocalypse.rule.lawbringer-community-support',
])

function skillNames(character, hero, classSkill) {
  return levelSkillOptions(character).filter(skill => {
    const id = skill.id.split('.').at(-1)
    const onList = hero.classSkills.some(key => key.replaceAll('.', '-') === id)
    return !skill.alwaysCrossClass && onList === classSkill
  }).map(skill => skill.name)
}

function fromRecord(record, hero, levels) {
  const { id, description, source, rulings } = record
  const name = record.name.split(' · ')[0].replace(/^Explorer (?=Track|Sweep|Endurance|Bonus Language|Uncanny Dodge|Skill Mastery|Sidekick|Trailblazing)/, '')
  return {
    id, name, classId: hero.id, classLevel: levels,
    details: [
      ['Class', hero.name + ' ' + levels], ['Benefit', description],
      ...(rulings?.length ? [['Campaign ruling', rulings.join(', ')]] : []),
      ['Source', source.file + ' · PDF ' + source.pdfPages.join(', ')],
    ],
  }
}

export function advancedFeatures(character, state, option, draft = {}) {
  const { hero, levels } = option
  const result = { features: [], choices: [], errors: [], feats: [], talents: [], languages: [], replaces: [] }
  if (hero.basic) return result
  const previous = character.specialAbilities ?? []
  const hasTalent = name => character.talents?.some(item => item.name === name)
  const owned = (id, name) => character.feats?.some(item => item.id === id || item.name === name || item.name.startsWith(name + ' ('))
  const values = draft.features ?? {}
  function choose(key, label, options, count = 1) {
    if (count <= 0) return ''
    result.choices.push({ key, label, options, count })
    const raw = count > 1 ? values[key] : [values[key]]
    const choices = Array.isArray(raw) ? raw.map(value => typeof value === 'string' ? value.trim() : '') : []
    if (choices.length !== count || new Set(choices).size !== count ||
        choices.some(value => !value || (options && !options.includes(value)))) {
      result.errors.push(options && options.length < count ? 'No eligible selection for ' + label + '.' :
        'Choose ' + (count > 1 ? count + ' different options for ' : '') + label + '.')
      return ''
    }
    return choices.join(', ')
  }

  const ids = featureIds(option)
  // d20 Apocalypse PDF p. 85, APOCALYPSE-02. Subsequent levels grant
  // another requisition only if the required allegiance has been kept.
  if (hero.id === 'apocalypse.class.lawbringer' && levels > 1 &&
      choose('community-support', 'Community Support allegiance', ['Retained', 'Lost']) === 'Retained') {
    ids.push('apocalypse.rule.lawbringer-community-support')
  }
  for (const id of ids) {
    const record = hero.featureRecords?.get(id)
    if (!record?.description) {
      result.errors.push('Missing class feature record for ' + id + '. Reload the rules catalog.')
      continue
    }
    const feature = fromRecord(record, hero, levels)
    const prior = previous.filter(item => item.id === id)
    const details = [['Source', hero.name + ' ' + levels], ['Feature', feature.name]]
    const grantFeat = (id, name, option) => result.feats.push({ id, name, option, details })
    for (const [featId, name] of classFeats[id] ?? []) {
      if (!owned(featId, name)) grantFeat(featId, name)
    }
    if (upgrades[id]) result.replaces.push(upgrades[id])
    if (prior.length && !cumulative.has(id)) result.replaces.push(id)

    // Core PDF pp. 166–172, 177–178, 185 and Past PDF pp. 35–36.
    switch (id) {
      case 'core.rule.soldier-weapon-focus':
      case 'core.rule.gunslinger-weapon-focus': {
        const restriction = hero.id === 'core.class.gunslinger' ? 'personal' : undefined
        feature.option = choose(id, 'Weapon Focus', focusOptions(character, restriction))
        if (feature.option) grantFeat('core.feat.weapon-focus', 'Weapon Focus', feature.option)
        break
      }
      case 'core.rule.soldier-weapon-specialization':
        feature.option = choose(id, 'Weapon Specialization', focusSelections(character))
        break
      case 'core.rule.soldier-improved-critical':
      case 'core.rule.soldier-greater-weapon-specialization':
      case 'core.rule.soldier-critical-strike':
        feature.option = previous.find(item => item.id === 'core.rule.soldier-weapon-specialization')?.option ??
          choose(id, 'Previous Soldier specialization', focusSelections(character))
        break
      case 'core.rule.gunslinger-greater-weapon-focus':
      case 'core.rule.gunslinger-bullseye':
        feature.option = previous.find(item => item.id === 'core.rule.gunslinger-weapon-focus')?.option ??
          choose(id, 'Previous Gunslinger focus', focusSelections(character))
        break
      case 'core.rule.field-scientist-smart-weapon':
        feature.option = choose(id, 'Smart Weapon', focusOptions(character, 'one-handed'))
        break
      case 'core.rule.infiltrator-skill-mastery':
      case 'core.rule.field-scientist-skill-mastery':
      case 'past.rule.explorer-skill-mastery': {
        const score = character.abilities.find(a => a.key === 'INT')?.score
        if (!Number.isInteger(score)) result.errors.push('Skill Mastery requires a recorded Intelligence score.')
        else feature.option = choose(id, 'Skill Mastery', skillNames(character, hero, true), 3 + abilityModifier(score))
        break
      }
      case 'core.rule.field-scientist-minor-breakthrough':
        feature.option = choose(id, 'Minor Breakthrough', skillNames(character, hero, true).filter(n => n.startsWith('Knowledge (')))
        break
      case 'core.rule.personality-bonus-class-skill':
        feature.option = choose(id, 'Bonus Class Skill', skillNames(character, hero, false).filter(name =>
          !prior.some(item => item.option === name) &&
          !character.skills?.some(s => s.name === name && /occupation|Smarty Pants/.test(s.classContext))))
        break
      case 'core.rule.investigator-contact':
        feature.option = ({ 2: 'Low-level', 5: 'Mid-level', 8: 'High-level' })[levels]
        break
      case 'core.rule.techie-mastercraft': {
        // Core PDF p. 180. Level 10 must improve a previously picked branch.
        const skills = ['Craft (electronic)', 'Craft (mechanical)']
        feature.option = choose(id, 'Mastercraft', levels === 10 ? skills.filter(s => prior.some(item => item.option === s)) : skills)
        feature.bonus = 1 + prior.filter(item => item.option === feature.option).length
        feature.details.push(['Mastercraft bonus', '+' + feature.bonus])
        break
      }
      case 'past.rule.explorer-bonus-language': {
        const name = choose(id, 'Bonus language')
        const writing = choose(id + '-writing', 'Written form', ['Has a written form', 'Spoken only'])
        if (name && character.languages?.some(l => l.spoken !== false && (l.name ?? l).trim().toLowerCase() === name.toLowerCase())) {
          result.errors.push('Choose a language you do not already speak.')
        } else if (name && writing) result.languages.push({ name, literate: writing === 'Has a written form' })
        feature.option = name
        break
      }
      case 'past.rule.explorer-uncanny-dodge': {
        const tier = hasTalent('Uncanny Dodge 1') ? 2 : 1
        feature.option = 'Uncanny Dodge ' + tier
        if (!hasTalent(feature.option)) result.talents.push({ id: 'core.talent.uncanny-dodge-' + tier, name: feature.option, details })
        break
      }
      // D20 Future PDF pp. 22–26 and 34–36.
      case 'future.rule.explorer-evasion':
        feature.option = hasTalent('Evasion') || previous.some(f => f.name === 'Improved Evasion') ? 'Improved Evasion' : 'Evasion'
        break
      case 'future.rule.engineer-builder': {
        const { parameter } = startingFeatDetails('Builder', {
          feats: character.feats.map(f => [f.name, 'Recorded']),
          character: { ...character, stats: { scores: {} }, purchases: [] }, featAllowed: () => true,
        })
        const previousChoices = character.feats.filter(f => /^Builder( |$)/.test(f.name))
          .map(f => (f.option || f.name).toLowerCase())
        const choices = parameter.options.filter(skill => !previousChoices.some(s => s.includes(skill.toLowerCase())))
        if (choices.length >= parameter.count) {
          feature.option = choose(id, 'Builder specialties', choices, parameter.count)
          if (feature.option) grantFeat('core.feat.builder', 'Builder', feature.option)
        }
        break
      }
      case 'future.rule.engineer-craft-xp-reserve':
        if (owned('future.feat.mastercrafter', 'Mastercrafter')) {
          feature.craftXp = 100 * levels
          feature.option = feature.craftXp + ' crafting XP'
        }
        break
      case 'future.rule.technosavant-technocant':
        if (!character.languages?.some(l => l.name === 'Technocant' && l.literate)) {
          result.languages.push({ name: 'Technocant', literate: true })
        }
        break
      case 'future.rule.tracer-target-species':
        feature.option = choose(id, 'GM-approved species previously encountered')
        break
      case 'apocalypse.rule.lawbringer-community-support':
        feature.tradeGoodsTU = levels === 1 ? 10 : 5 * levels
        feature.option = feature.tradeGoodsTU + ' TU of goods'
        break
      case 'apocalypse.rule.evolutionary-additional-mutation':
        feature.mutationPoints = 4
        feature.option = '+4 MP'
        break
      case 'apocalypse.rule.evolutionary-development':
        development(feature, character, prior, hero.featureRecords, choose)
        break
    }
    result.features.push(feature)
  }
  return result
}

// d20 Apocalypse PDF pp. 95–96. The full mutation history can be absent on
// imported sheets. Never offer the same mutation for Focus twice.
function development(feature, character, prior, records, choose) {
  const mutations = character.mutations
  const focused = prior.filter(f => f.development === 'Focus Mutation').map(f => f.mutation)
  const available = mutations?.map(m => m.name ?? m).filter(name => !focused.includes(name))
  const damaging = damagingMutations(mutations)
  const options = ['Conceal Mutations', 'Damaging Mutation', 'Focus Mutation', 'Re-Evolution'].filter(name => {
    if (name === 'Re-Evolution') return prior.at(-1)?.development !== name
    if (name === 'Focus Mutation') return !available || available.length
    if (name === 'Damaging Mutation') return !damaging || damaging.length
    return !prior.some(f => f.development === name)
  })
  const selected = choose(feature.id, 'Development', options)
  if (!selected) return
  feature.development = selected
  const id = 'apocalypse.rule.evolutionary-' + selected.toLowerCase().replaceAll(' ', '-')
  const record = records.get(id)
  if (record) feature.details.push([selected, record.description])
  if (selected === 'Damaging Mutation' || selected === 'Focus Mutation') {
    feature.mutation = choose(id, selected, selected === 'Damaging Mutation' ? damaging : available)
  }
  feature.option = [selected, feature.mutation].filter(Boolean).join(' · ')
}
