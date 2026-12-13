import { basicClasses } from '../../../packages/compendium/character-creation.js'
import { startingSkillOptions } from '../../../packages/compendium/skills.js'
import { ABILITY_KEYS, abilityNames } from '../../../packages/rules/character-creation.js'
import { signedModifier } from '../../../packages/rules/skill-check.js'
import { creationContext, featWarnings } from './character-creation.js'

function classPatch(className) {
  return { className, talent: '', talentOption: '', membershipConfirmed: false }
}

// Core PDF pp. 21–32 and Fallout PDF pp. 21–22. Compare the same character
// before the starting talent, including when reviewing the current class.
export function classOptions(draft) {
  return basicClasses.map(hero => {
    const { id, name: className, keyAbility, advancement } = hero
    const abilityName = abilityNames[ABILITY_KEYS.indexOf(keyAbility)]
    const { stats, talentOptions } = creationContext({ ...draft, ...classPatch(className) })
    // Occupation benefits may change the price of ranks but do not belong to this list.
    const skills = startingSkillOptions({
      species: draft.species, background: draft.species === 'Human' ? draft.background : undefined,
      classes: [{ name: className }],
    }).filter(skill => skill.classContext !== 'Cross-class').map(skill => skill.name)
    const talents = hero.talents
    const conditionalTalents = talentOptions.filter(t => t.status === 'conditional').map(t => t.name)
    const trees = [...new Set(advancement.talents.map(t => t.tree))]
    const fallout = advancement.talents.find(t => t.id.startsWith('fallout.')).source
    const summary = stats
      ? [keyAbility, stats.maxHP + ' HP', stats.skillPoints + ' skill points', 'Defense ' + stats.defense,
        'BAB ' + signedModifier(stats.bab)].join(' · ')
      : keyAbility + ' · Complete ability scores for level-one totals.'
    return {
      id, name: className + ' Hero', className, status: 'available', keyAbility, abilityName,
      stats, summary, skills, talents, conditionalTalents, trees, classReputation: hero.reputation,
      source: hero.sourcePdf + ' · PDF ' + hero.source.pdfPages.join(', ') + ' · ' + fallout.file + ' · PDF ' + fallout.pdfPages.join(', '),
      searchTerms: [keyAbility, abilityName, ...skills, ...talents, ...trees],
    }
  })
}

function skillWarnings(current, next) {
  const previous = new Map(current.purchases.map(skill => [skill.id, skill]))
  const changes = new Map()
  function add(change, name) {
    if (!changes.has(change)) changes.set(change, [])
    changes.get(change).push(name)
  }
  for (const skill of next.purchases) {
    const old = previous.get(skill.id)
    if (!old) continue
    if (old.occupationBonus !== skill.occupationBonus) {
      add(skill.occupationBonus ? 'Gain +1 occupation bonus' : 'Lose +1 occupation bonus', skill.name)
    }
    if (skill.ranks && (old.cost !== skill.cost || old.cap !== skill.cap)) {
      add('Rank cost ' + old.cost + ' → ' + skill.cost + ', cap ' + old.cap + ' → ' + skill.cap, skill.name)
    }
  }
  const warnings = Array.from(changes, ([change, names]) => change + ' · ' + names.join(', ') + '.')
  if (next.skillSpent && next.skillSpent !== next.stats.skillPoints) {
    warnings.push('Review spending · ' + next.skillSpent + ' of ' + next.stats.skillPoints + ' skill points.')
  }
  return warnings
}

export function classChange(draft, context, option) {
  if (option.className === draft.className) return { patch: {}, warnings: [] }
  const patch = classPatch(option.className)
  const warnings = []
  if (!draft.className) return { patch, warnings }
  if (draft.membershipConfirmed) warnings.push('This change clears the starting talent’s membership confirmation.')
  if (draft.talent) warnings.push('Replace ' + draft.talent + (draft.talentOption ? ' (' + draft.talentOption + ')' : '') + ' with a new starting talent.')
  const proposed = { ...draft, ...patch }
  const next = creationContext(proposed)
  if (context.occupation && !next.occupation) warnings.push('Choose a replacement for ' + context.occupation.name + '.')
  if (context.activeOccupationFeat && !next.activeOccupationFeat) {
    warnings.push('Occupation feat no longer eligible · ' + context.activeOccupationFeat + '.')
  }
  if (next.stats) warnings.push(...skillWarnings(context, next), ...featWarnings(proposed, next))
  return { patch, warnings }
}
