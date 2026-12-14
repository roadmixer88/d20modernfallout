import { levelSkillOptions } from '../compendium/skills.js'
import { checkModifier } from './dice.js'
import { signedModifier } from './skill-check.js'

function includesSkill(hero, skill) {
  if (hero.basic) return skill.classSkills.includes(hero.id.split('.').at(-1))
  const key = skill.id.split('.').at(-1)
  return hero.classSkills?.some(entry => entry.replaceAll('.', '-') === key || entry === key + '.*')
}

// Core PDF pp. 19, 41–42. The new class sets the price. Any held class
// can supply the higher cap, including the one taken for the first time.
export function levelTraining(character, state, option, budget, purchases = {}) {
  const classes = state.held.map(entry => entry.hero)
  if (!option.continuing) classes.push(option.hero)
  const errors = []
  const skills = [...(character.skills ?? [])]
  const smarty = character.talents?.find(t => t.name === 'Smarty Pants 1')?.option
  // Core PDF p. 185. The reduced price only applies on Personality levels.
  const personality = new Set(character.specialAbilities?.filter(f => f.name === 'Bonus Class Skill').map(f => f.option))
  const classSkill = (hero, skill) => includesSkill(hero, skill) ||
    (hero.id === 'core.class.personality' && personality.has(skill.name))
  const options = levelSkillOptions(character)
  // Fallout PDF p. 45, FALLOUT-34. Keep these skills out of the d20 check catalog.
  if (classes.some(hero => hero.id === 'fallout.class.enclave-enhanced-deathclaw')) {
    for (const name of ['Speak Language', 'Read/Write Language']) {
      options.push({ name, id: 'core.skill.' + name.toLowerCase().replace(/[ /]/g, '-'),
        language: true, trainedOnly: true, classSkills: classes.filter(h => h.basic).map(h => h.id.split('.').at(-1)) })
    }
  }
  const unknown = Object.keys(purchases).filter(id => !options.some(skill => skill.id === id))
  if (unknown.length) errors.push('Remove unavailable skill purchases.')
  if (classes.some(hero => !hero.basic && !hero.classSkills)) errors.push('Reload the advanced class skill lists.')
  let spent = 0
  const rows = options.map(skill => {
    const { id, name, ability, alwaysCrossClass } = skill
    const index = skills.findIndex(s => s.id ? s.id === id : s.name === name)
    const saved = skills[index]
    const before = saved?.ranks ?? 0
    const permanent = saved?.classContext === 'Class skill (occupation)' || saved?.classContext === 'Class skill (Smarty Pants)'
    const matches = classes.filter(hero => classSkill(hero, skill))
    const classContext = alwaysCrossClass ? 'Cross-class'
      : permanent ? saved.classContext
      : smarty === name ? 'Class skill (Smarty Pants)'
      : matches.length ? 'Class skill (' + matches.map(hero => hero.name).join(', ') + ')' : 'Cross-class'
    const cap = classContext === 'Cross-class' ? state.next.crossClassSkillMaxRanks : state.next.classSkillMaxRanks
    const cost = !alwaysCrossClass && (permanent || smarty === name || classSkill(option.hero, skill)) ? 1 : 2
    const points = Object.hasOwn(purchases, id) ? purchases[id] : 0
    const valid = Number.isSafeInteger(points) && points >= 0
    const ranks = before + (valid ? points / cost : 0)
    const invalid = !valid || (points > 0 && ranks > cap)
    if (invalid) errors.push('Adjust the allocation for ' + name + '.')
    else {
      spent += points
      // The offline Skills tab only has the basic class tables.
      if (saved || points || smarty === name || matches.some(hero => !hero.basic)) {
        const updated = { ...saved, id, name, ability, classContext, ranks }
        if (points) {
          updated.grantedRanks = saved?.grantedRanks ?? 0
          updated.purchasedRanks = ranks - updated.grantedRanks
          const total = checkModifier(saved?.total)
          if (total !== null) updated.total = signedModifier(total + Math.floor(ranks) - Math.floor(before))
        }
        if (saved) skills[index] = updated
        else skills.push(updated)
      }
    }
    return { ...skill, classContext, cost, cap, before, ranks, points, invalid }
  })
  const remaining = Number.isSafeInteger(budget) ? budget - spent : null
  if (remaining === null) errors.push('Confirm the skill point award.')
  else if (remaining < 0) errors.push('Refund excess skill points.')
  else if (remaining > 0) errors.push('Spend all remaining skill points.')
  return { skills, rows, spent, remaining, errors }
}
