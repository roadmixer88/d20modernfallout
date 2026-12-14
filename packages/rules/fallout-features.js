import { falloutUpgrades, followerLevels, trainingFeats } from '../compendium/fallout-features.js'
import { levelSkillOptions } from '../compendium/skills.js'
import { abilityModifier } from './character-creation.js'
import { focusOptions, focusSelections } from './advanced-focus.js'
import { previewFeats } from './feat-preview.js'

function arrangements(total, largest = total) {
  if (!total) return [[]]
  const choices = []
  for (let size = Math.min(largest, total); size > 0; size--) {
    for (const rest of arrangements(total - size, size)) choices.push([size, ...rest])
  }
  return choices
}

// The level row establishes which feature is earned. The published rules
// supply campaign corrections, citation and any retained earlier mechanics.
export function falloutFeatures(character, state, option, draft = {}) {
  const result = { features: [], choices: [], errors: [], feats: [], languages: [], replaces: [] }
  const { hero, levels, row } = option
  if (!hero.id.startsWith('fallout.class.') || !row.feature || /^bonus feat$/i.test(row.feature)) return result
  const key = hero.id.split('.').at(-1)
  const peacekeeper = key === 'peacekeeper'
  const table = peacekeeper ? 'vault-security-officer' : key
  const ruleId = (slug, level) => 'fallout.rule.' + slug + '-level-' + level
  const rule = level => hero.featureRecords?.get(ruleId(table, level))
  const current = rule(levels)
  if (!current?.description) {
    result.errors.push('Reload the class rules to resolve ' + row.feature + '.')
    return result
  }

  const source = hero.name + ' ' + levels
  const previous = falloutUpgrades[table]?.[levels] ?? []
  const details = [['Class', source]]
  const text = description => peacekeeper
    ? description.replaceAll('vault workers', 'residents of the protected town').replaceAll('Vault Security Officer', 'Peacekeeper')
    : description
  for (const level of previous) {
    const prior = rule(level)
    result.replaces.push(ruleId(key, level))
    if (prior?.description) details.push(['Earlier benefit · level ' + level, text(prior.description)])
  }
  details.push(['Benefit', text(current.description)])
  const pages = [...new Set([...current.source.pdfPages, ...(peacekeeper ? [43] : [])])]
  const reference = [current.source.file, 'PDF ' + pages.join(', '), ...current.rulings].join(' · ')
  details.push(['Reference', reference])
  const feature = {
    id: ruleId(key, levels), name: row.feature === 'Weapon Spec.' ? 'Weapon Specialization' : row.feature,
    classId: hero.id, classLevel: levels, details,
  }

  function select(key, label, options, count = 1) {
    if (count <= 0) return
    result.choices.push({ key, label, options, count })
    const value = draft.features?.[key]
    const selected = count === 1 ? [value] : value
    if (options.length < count) {
      result.errors.push('Not enough eligible choices for ' + feature.name + '.')
    } else if (!Array.isArray(selected) || selected.length !== count || new Set(selected).size !== count ||
      selected.some(choice => !options.includes(choice))) {
      result.errors.push('Choose ' + (count > 1 ? count + ' distinct options for ' : 'an option for ') + label + '.')
    } else {
      feature.option = selected.join(', ')
      return feature.option
    }
  }

  function grant(id, name, choice) {
    if (!choice && character.feats?.some(f => f.id === id || f.name === name)) return
    result.feats.push({ id, name, ...(choice ? { option: choice } : {}),
      details: [['Source', source], ['Reference', reference]] })
  }

  const followerCount = followerLevels[table]?.[levels]
  if (followerCount) {
    select('followers', feature.name + ' · follower levels', arrangements(followerCount)
      .map(groups => groups.map(level => 'Level ' + level).join(' + ')))
  }

  switch (feature.name) {
    case 'Weapons Training': {
      // Knight 1 uses its own six-item list and requires qualification.
      const { general } = previewFeats(character, { ...state, next: { ...state.next, featNumbers: [1] } }, option)
      const available = general.filter(item => item.status === 'available' && trainingFeats.includes(item.name))
      const selected = select('trainingFeat', feature.name, available.map(item => item.name))
      if (selected) grant(available.find(item => item.name === selected).id, selected)
      break
    }
    case 'Weapon Focus': {
      const selected = select('focus', feature.name, focusOptions(character))
      if (selected) grant('core.feat.weapon-focus', feature.name, selected)
      break
    }
    case 'Weapon Specialization':
      select('specialization', feature.name, focusSelections(character))
      break
    case 'Exotic Weapon (energy)':
      grant('fallout.feat.exotic-weapon-proficiency-energy-weapons', 'Exotic Weapon Proficiency (Energy Weapons)')
      break
    case 'Power Armor Feat':
      grant('fallout.feat.armor-proficiency-powered', 'Armor Proficiency (powered)')
      break
    case 'Skill Mastery':
    case 'Skill Specialization': {
      // Core PDF p. 40 grants class features before the optional ability increase.
      const intelligence = character.abilities?.find(a => a.key === 'INT')?.score
      const mastery = feature.name === 'Skill Mastery'
      if (mastery && !Number.isInteger(intelligence)) {
        result.errors.push('Record Intelligence to determine the Skill Mastery choices.')
        break
      }
      const skills = levelSkillOptions(character).filter(skill => !skill.alwaysCrossClass &&
        hero.classSkills.some(id => id.replaceAll('.', '-') === skill.id.split('.').at(-1)))
      select('skill', feature.name, skills.map(skill => skill.name), mastery ? 3 + abilityModifier(intelligence) : 1)
      break
    }
    case 'Trickster':
      select('performSkill', 'Trickster · Perform skill', levelSkillOptions(character)
        .filter(skill => skill.name.startsWith('Perform (')).map(skill => skill.name))
      break
    case 'Intelligence Boost': {
      // FALLOUT-34, Fallout PDF p. 45. These are skill unlocks, not feat awards.
      const roll = select('intelligenceRoll', 'Intelligence Boost · d4 result', ['1', '2', '3', '4'])
      if (roll) {
        result.intelligenceGain = Number(roll) + 1
        feature.option = '+' + result.intelligenceGain + ' INT'
        result.nativeLiteracy = true
        if (!character.languages?.some(language => language.name === 'Deathclaw')) {
          result.languages.push({ name: 'Deathclaw', literate: true })
        }
      }
      break
    }
  }
  // The draft shows the rule while a choice is pending. levelUp blocks saving on errors.
  result.features.push(feature)
  return result
}
