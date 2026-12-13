import { creationContext, featWarnings, stepProblem } from './character-creation.js'
import { skillPurchaseLimit } from '../../../packages/rules/character-creation.js'

// The wizard can calculate provisional stats even for an untouched point buy
// or before the Super Mutant Intelligence result (Fallout PDF pp. 13–14).
export function speciesStats(draft, context) {
  if (draft.species === 'Human' && !draft.background) return null
  return stepProblem(1, draft, context) ? null : context.stats
}

function activeChoices(draft, context, includeBackground) {
  const choices = []
  if (includeBackground && draft.species === 'Human' && draft.background) choices.push(draft.background + ' background')
  if (context.occupation) choices.push(context.occupation.name + ' occupation')
  if (draft.talentOption && context.talentSkills.some(skill => skill.name === draft.talentOption)) {
    choices.push(draft.talent + ' (' + draft.talentOption + ')')
  }
  for (const trait of context.activeTraits) choices.push(trait.option ? trait.name + ' (' + trait.option + ')' : trait.name)
  if (context.extraFeat && draft.featThree) choices.push(draft.featThree + ' (extra feat)')
  if (draft.startingGear && context.startingGear.packageName === draft.startingGear.packageName) {
    choices.push(draft.startingGear.packageName + ' starting package')
  }
  return choices
}

function grants(context) {
  return [
    ...context.feats.filter(([, source]) => source !== 'Starting feat' && (source !== 'Class' || context.heroClass))
      .map(([name, source]) => source === context.species.name ? name : name + ' (' + source + ')'),
    ...context.purchases.filter(skill => skill.grantedRanks).map(skill => skill.name + ' +' + skill.grantedRanks + ' ranks'),
  ]
}

export function speciesChange(draft, context, species) {
  return originChange(draft, context, 'species', species)
}

export function backgroundChange(draft, context, background) {
  return originChange(draft, context, 'background', background)
}

function originChange(draft, context, field, value) {
  const previous = speciesStats(draft, context)
  const warnings = []
  const changingSpecies = field === 'species'
  if (draft[field] === value || (!changingSpecies && draft.species !== 'Human')) {
    return { previous, proposed: previous, warnings }
  }
  const candidate = { ...draft, [field]: value }
  const next = creationContext(candidate)
  const proposed = speciesStats(candidate, next)

  if (candidate.species === 'Human' && candidate.background === 'Reaver'
    && !next.purchases.some(skill => skill.name === candidate.reaverSkill && skill.ability === 'INT')) {
    warnings.push('Choose an Intelligence skill in Starting choices to receive 3 Reaver ranks.')
  }
  if (changingSpecies) {
    const scoreProblem = stepProblem(1, candidate, next)
    if (candidate.species === 'Human' && !draft.background) warnings.push('Choose a Human background.')
    if (candidate.species === 'Super Mutant' && !draft.mutantIntelligence) {
      warnings.push('Enter Intelligence after applying the Super Mutant roll on Ability scores.')
    } else if (scoreProblem && next.heroClass) {
      warnings.push(scoreProblem)
    }
    if (!next.heroClass) warnings.push('Complete Ability scores and First class for level-one totals.')
  } else if (!draft.background && !context.heroClass) {
    // The initial background rows already describe their grants.
    return { previous, proposed, warnings }
  }

  function compare(before, after, lost, gained) {
    const removed = before.filter(name => !after.includes(name))
    const added = after.filter(name => !before.includes(name))
    if (removed.length) warnings.push(lost + ' · ' + removed.join(', ') + '.')
    if (added.length) warnings.push(gained + ' · ' + added.join(', ') + '.')
  }
  compare(activeChoices(draft, context, changingSpecies), activeChoices(candidate, next, changingSpecies), 'Inactive', 'Restored')
  compare(context.activeOccupationSkills, next.activeOccupationSkills, 'Inactive occupation skills', 'Restored occupation skills')
  if (context.occupation && next.occupation) {
    const { name, skillCount } = next.occupation
    if (context.activeOccupationSkills.length > next.activeOccupationSkills.length) {
      warnings.push(name + ' remains eligible. Replace missing skills (' + next.activeOccupationSkills.length + ' of ' + skillCount + ' selected).')
    }
    if (context.activeOccupationFeat && !next.activeOccupationFeat) {
      warnings.push('Choose a replacement for ' + context.activeOccupationFeat + ' in ' + name + '.')
    }
  }
  compare(grants(context), grants(next), 'Lose', 'Gain')
  const purchased = skill => skill.name + ' (' + skill.ranks + ')'
  compare(context.unavailableRanks.map(purchased), next.unavailableRanks.map(purchased),
    'Restored purchased ranks', 'Unavailable purchased ranks')

  const oldSkills = new Map(context.purchases.map(skill => [skill.id, skill]))
  for (const skill of next.purchases) {
    const old = oldSkills.get(skill.id)
    if (!skill.ranks) continue
    if (old && (old.cost !== skill.cost || old.cap !== skill.cap)) {
      warnings.push(skill.name + ' · Rank cost ' + old.cost + ' → ' + skill.cost + ', cap ' + old.cap + ' → ' + skill.cap + '.')
    }
    if (old?.grantedRanks !== skill.grantedRanks && (old?.grantedRanks || skill.grantedRanks)) {
      const limit = skillPurchaseLimit(skill)
      warnings.push(skill.name + ' · ' + skill.ranks + ' purchased, maximum ' + limit + ' after grants.'
        + (skill.ranks > limit ? ' Reduce purchased ranks.' : ''))
    }
  }
  if (proposed) {
    if ((context.skillSpent || next.skillSpent) && next.skillSpent !== proposed.skillPoints) {
      warnings.push('Review spending · ' + next.skillSpent + ' of ' + proposed.skillPoints + ' skill points.')
    }
    warnings.push(...featWarnings(candidate, next))
  }
  if (draft.startingGear && draft.startingGear.packageName !== next.startingGear.packageName) {
    const replacement = next.startingGear.packageName || 'new'
    warnings.push('Open Starting Gear to apply the ' + replacement + ' package or remove the previous package. Applying replaces the saved package.')
  }
  return { previous, proposed, warnings }
}
